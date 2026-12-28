// The rules only Peach Heist has: sleepy guards, seven drums, a pearl to chase, bells, a general, wine jars and stars.

import { onPath } from './level.js';
import { BALL_R } from './physics.js';
import { Game as Shared, FLIGHT, BLAST } from './core.js';
export * from './core.js';

const FIRST = 1.75, EVERY = 1, SHOVE = 7; // first throw after waking, time between throws, strength of the bang
export const PEARL_START = 17;
const PEARL_SPEED = 12.8; // how far down the dragon the pearl waits, and how fast it flees

export const SMASH = 7, JARS = 4; // how hard you must run into a wine jar to break it, and how many make a feat
const NUDGE = 2.5, STAR = 1.35;   // how hard to hit the general, and how near a star must be to catch it
const NEAR = 2.6, SHAVE = 0.75; // how far either side of a bell counts as passing it, and the gap that counts as a close shave

export class Game extends Shared {
  renew() {
    this.alarm = -1;  // seconds since the guards woke, or -1
    this.thrown = 0;
    this.struck = this.level.drums.map(() => false); // strike every drum and the storm answers
    this.thunder = false;
    this.pearl = null;
    this.pearled = false;
    this.shaves = this.level.bells.map(() => false); // bells slipped past by a whisker
    this.mated = null;  // where and how the general left the board
    this.jars = 0;      // wine jars smashed
    this.broken = [];
    this.stars = this.level.zones.river.stars.map(() => false);
  }

  arrive() {
    this.cool = 0.5;
    this.pearl = null;
    this.gap = this.level.bells.map(() => Infinity); // nearest each bell has come on this pass; -1 once it has hit you
  }

  get feats() { return this.thunder + this.pearled + this.shaves.every(Boolean) + !!this.mated + (this.jars >= JARS) + this.stars.every(Boolean); }

  rules(dt, events, from, was) {
    const { level } = this;
    this.guards(dt, events);
    this.weather(dt, events);
    this.chase(dt, events);
    this.pass(events, from);
    this.dare(events, from, was);
    for (const e of events.slice(from)) if (e.type === 'hit' && e.body.tag === 'drum') {
      const i = level.drums.findIndex((d) => d.body === e.body.name);
      if (this.struck[i]) continue;
      this.struck[i] = true;
      const n = this.struck.filter(Boolean).length;
      events.push({ type: 'struck', i, n, of: level.drums.length });
      if (n === level.drums.length) { this.thunder = true; events.push({ type: 'thunder' }); }
    }
  }

  // Every dragon has its pearl. This one runs away down the dragon's back as soon as you set foot on it.
  chase(dt, events) {
    if (this.pearled) return;
    const { ball: { p }, level: { paths: { dragon: D } } } = this;
    if (!this.pearl) {
      if (Math.abs(p[0]) < 5 && p[2] < -93.5 && p[2] > -101 && p[1] < -6) { this.pearl = { s: PEARL_START, p: onPath(D, PEARL_START, 0, 0.8), gone: false }; events.push({ type: 'pearl', p: this.pearl.p }); }
      return;
    }
    const q = this.pearl; if (q.gone) return;
    q.s += PEARL_SPEED * dt; q.p = onPath(D, q.s, 1.1 * Math.sin((q.s - PEARL_START) * 0.16), 0.95);
    if (Math.hypot(p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2]) < 1.3) { this.pearled = true; events.push({ type: 'pearled', p: q.p }); }
    else if (q.s > D.at(-1).s - 4) { q.gone = true; events.push({ type: 'lost', p: q.p }); }
  }

  // Slip past a swinging bell with next to no room, and it counts. Dare it at all three for a feat.
  pass(events, from) {
    const { ball: { p }, level: { bells }, gap, shaves } = this;
    if (p[0] < 50 || p[2] > bells[0].pivot[2] + NEAR || p[2] < bells.at(-1).pivot[2] - NEAR - 2) return;
    bells.forEach((b, i) => {
      const d = p[2] - b.pivot[2], m = b.mouth(this.world.t);
      if (Math.abs(d) < NEAR) {
        if (events.slice(from).some((e) => e.type === 'hit' && e.body.name === `bell${i}`)) gap[i] = -1;
        gap[i] = Math.min(gap[i], Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) - 1.2 - BALL_R);
        return;
      }
      if (d < 0 && gap[i] < Infinity) this.lastGap = gap[i];
      if (d < 0 && gap[i] >= 0 && gap[i] < SHAVE && !shaves[i]) { shaves[i] = true; events.push({ type: 'shave', i, n: shaves.filter(Boolean).length, of: bells.length, gap: gap[i], p: m }); }
      gap[i] = Infinity;
    });
  }

  // Take the general, smash the wine jars, light the Dipper: the feats of the middle lands.
  dare(events, from, was) {
    const { world, world: { t }, ball: { p, v }, level: { zones: { chess, wall, river } } } = this;
    this.broken = this.broken.filter((b) => { if (t < b.till) return true; world.restore(b.body); return false; }); // a fresh jar from the tower
    for (const e of events.slice(from)) {
      if (e.type !== 'hit' || world.gone.has(e.body)) continue;
      const force = -(was[0] * e.n[0] + was[1] * e.n[1] + was[2] * e.n[2]), go = (k) => { for (let i = 0; i < 3; i++) v[i] = was[i] * k; }; // your own charge, not the push you were given
      if (e.body.name === chess.general && force > NUDGE) { this.mated = { p: [...e.body.now.p], v: [...was] }; world.remove(e.body); go(0.7); events.push({ type: 'mate', p: this.mated.p }); }
      else if (e.body.tag === 'jar') {
        if (force < SMASH) { events.push({ type: 'thud', force }); continue; }
        world.remove(e.body); this.broken.push({ body: e.body, till: wall.jars[+e.body.name.slice(3)].back(t) }); go(0.82); this.jars++; events.push({ type: 'smash', p: [...e.body.now.p], v: was, n: this.jars, of: JARS });
      }
    }
    if (this.section >= 0 && river.stars[0][2] + 60 > p[2]) river.stars.forEach((q, i) => {
      if (this.stars[i] || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > STAR) return;
      this.stars[i] = true; events.push({ type: 'star', i, p: q, n: this.stars.filter(Boolean).length, of: river.stars.length });
    });
  }

  // Firecrackers land where you are heading, so changing speed or stepping aside always works.
  guards(dt, events) {
    const { ball: { p, v, air }, level: { ambush: A } } = this;
    if (this.alarm < 0) { if (p[2] < A.wake[1] && p[2] > A.wake[0] && p[0] > -9) { this.alarm = 0; events.push({ type: 'alarm' }); } return; }
    this.alarm += dt; this.cool -= dt;
    if (this.alarm > FIRST && this.cool <= 0 && air < 0.4 && p[2] > A.bridge[0] && p[2] < A.bridge[1]) {
      const lead = FLIGHT * [1, 0.7, 1.15][this.thrown % 3], who = this.thrown++ % 2, hold = (x, a, b) => Math.min(b, Math.max(a, x));
      const x = hold(p[0] + v[0] * lead, -A.half, A.half), z = p[2] + v[2] * lead, q = A.posts[who];
      if (z > A.bridge[0]) { // too late if you are nearly across
        const b = { id: this.thrown, who, t: 0, from: [q[0] * 0.86, q[1] + 1.9, q[2] + 0.4], to: [x, A.floor(Math.min(z, A.bridge[1])), Math.min(z, A.bridge[1])] };
        this.bombs.push(b); this.cool = EVERY; events.push({ type: 'throw', bomb: b });
      }
    }
    for (const b of this.bombs) if ((b.t += dt) >= FLIGHT) {
      const d = [p[0] - b.to[0], p[1] - b.to[1], p[2] - b.to[2]], far = Math.hypot(...d), hit = far < BLAST + 0.35;
      if (hit) { // thrown clear, mostly sideways: the rails will catch you
        const k = SHOVE * (1.15 - 0.5 * far / BLAST), flat = Math.hypot(d[0], d[2]) || 1;
        v[0] += (d[0] / flat) * k; v[2] += (d[2] / flat) * k; v[1] += 2.6; this.singed++;
      }
      events.push({ type: 'bang', p: b.to, hit, who: b.who });
    }
    this.bombs = this.bombs.filter((b) => b.t < FLIGHT);
  }
}
