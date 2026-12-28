// What only a body does to a ball: blood that comes in surges, a knee that kicks, sparks that run along a nerve, acid, a floor to be learnt by heart, and in the end a sneeze.
// Everything goes by the heart: one beat every 1.2 seconds, and a breath every five of them.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { Flows, nearest } from '../../flows.js';
import { BEAT, BREATH } from './course.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n;
const BUMPS = { lump: 'squish', valve: 'flap', cell: 'bloop', villus: 'tickle', ring: 'squish', pea: 'pea', muscle: 'thump', frogtongue: 'lick', uvula: 'gag', bite: 'bite', lid: 'blink', nosehair: 'tickle', pimple: 'squish' };
const RIDES = { clot: 'knit', joint: 'joint', tablet: 'fizz', food: 'food', rib: 'rib', bag: 'puff', cord: 'hum', ossicle: 'bone', iris: 'iris', pad: 'squish', spine: 'bone' };
export const ACID = 1.35; // how far down the acid lies below the edge of the stomach
// How hard the blood pushes at so many metres along the vein: from -1, draining back, to 1.
export const surge = (P, s, t) => { const u = mod(t - s / P.v, P.P); return u < P.on ? Math.min(1, u / 0.15, (P.on - u) / 0.15) : -0.35; };
export const rate = (g) => 50 + 50 * clamp(Math.hypot(...g.ball.v) / 14, 0, 1.6); // beats a minute, as the gauge has it

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.flow = this.whole = this.spark = this.heartfelt = this.tasty = this.drummed = false; this.zaps = 0; this.trod = -9; }
  arrive() { this.flows.reset(); this.astray = 0; this.board = null; this.tap = this.flight = null; this.shut = null; this.gone = 0; this.dose = null; this.run = null; this.tile = null; this.wrong = false; this.learnt = 0; this.taste = 0; this.lastTaste = -1; this.beats = 0; this.sick = false; this.draught = false; }
  get feats() { return this.flow + this.whole + this.spark + this.heartfelt + this.tasty + this.drummed; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  along(fr) { const i = nearest(fr, this.ball.p), f = fr[i], d = this.ball.p.map((v, k) => v - f.p[k]), n = Math.hypot(...f.r); return { s: f.s + d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2], x: (d[0] * f.r[0] + d[2] * f.r[2]) / n, y: d[1], f }; }
  won(events, what) { if (this[what]) return; this[what] = true; events.push({ type: 'feat', what, p: [...this.ball.p] }); }
  lose(events, why) { if (this.state !== 'play') return; this.state = 'fall'; this.clock = 0; this.falls++; events.push({ type: 'fall', why, p: [...this.ball.p] }); }

  forces(dt, events) {
    this.flows.act(this, dt, events); const { ball, world: { t }, level: { pulse: P } } = this; this.surging = 0;
    if (this.on('vein', 1, 1)) { const me = this.along(P.fr); if (Math.abs(me.x) < P.half && me.y < 3 && me.s > 0 && me.s < P.L) { const k = surge(P, me.s, t), { f } = me.f, v = ball.v[0] * f[0] + ball.v[1] * f[1] + ball.v[2] * f[2], a = k > 0 ? clamp((11.5 - v) * 1.7, 0, 9) * k : clamp((-1.5 - v) * 0.6, -2.6, 0); this.surging = k; for (let n = 0; n < 3; n++) this.push[n] += f[n] * a; } }
    // tapped below the kneecap, or tickled for the last time: a moment to think it over, and off
    const q = this.tap; if (q) { q.u += dt; for (const i of [0, 2]) this.push[i] += (q.at.p[i] - ball.p[i]) * 5 - ball.v[i] * 1.5; if (flat(ball.p, q.at.p) > q.at.r + 1 || Math.abs(ball.p[1] - 0.5 - q.at.p[1]) > 1.2) { this.tap = null; if (q.at === this.level.reflex) events.push({ type: 'kick', p: [...q.at.p], missed: true }); } else if (q.u >= q.at.wait) { const { T, to } = q.at; for (const i of [0, 2]) ball.v[i] = (to[i] - ball.p[i]) / T; ball.v[1] = (to[1] + 0.5 - ball.p[1]) / T + 11 * T; ball.air = 0.01; this.flying = T * 0.92; this.tap = null; this.gone = t; this.flight = { to, end: t + T }; events.push({ type: q.at === this.level.sneeze ? 'choo' : 'kick', p: [...ball.p] }); } }
    if (this.flight) { const { to, end } = this.flight, left = end - t; if (left < -1) this.flight = null; else if (left > 0.12) for (const i of [0, 2]) ball.v[i] += ((to[i] - ball.p[i]) / left - ball.v[i]) * Math.min(1, 5 * dt); }
    if (this.flying > 0) this.footing = Math.min(this.footing, ball.p[1] - 0.5);
  }

  // Dropped on to some other part of her? Things that move know where they belong; the rest is told by its height.
  strayed(ground) { const id = ground.zone, q = this.level.line[this.mile].p, { p } = this.ball; if (id) { const z = this.level.zones[id]; return this.at < z.a - 9 || this.at > z.b + 9; } return this.level.line[this.mile].open ? p[1] - 0.5 < q[1] - 9 : Math.abs(p[1] - 0.5 - q[1]) > 3.6 || flat(p, q) > 17; }

  rules(dt, events, first) {
    const { ball, world: { t }, level: { zones: Z, reflex, sneeze } } = this, { p } = ball, ground = ball.air === 0 ? ball.ground : null, tag = ground?.tag;
    this.weather(dt, events); for (const e of events.slice(first)) { if (e.type === 'hit' && e.body) this.touch(e, events); if (e.type === 'toss') { const i = +e.w.name?.slice(4); events.push({ type: 'beat', i, p: e.p }); } }
    this.astray = ground && this.strayed(ground) ? this.astray + dt : 0; if (this.astray > 0.12) return this.lose(events, 'astray');
    if (this.on('stomach')) { const { lake } = Z.stomach; if (p[1] < lake.y - 0.1 && flat(p, lake.c) < lake.R + 4) return this.lose(events, 'acid'); }
    if (this.flight && ground && t - this.gone > 0.5) { this.flight = null; this.flying = 0; for (const i of [0, 2]) ball.v[i] *= 0.32; ball.v[1] = Math.min(ball.v[1], 2.5); events.push({ type: 'plump', p: [...p] }); } // it is soft there, and takes most of the speed off
    // the two places that send you flying
    if (!this.tap && this.flying <= 0 && ball.air < 0.05) for (const q of [reflex, sneeze]) if (flat(p, q.p) < q.r && Math.abs(p[1] - 0.5 - q.p[1]) < 0.6 && t - this.gone > 1) { this.tap = { at: q, u: 0 }; events.push({ type: q === reflex ? 'tap' : 'ah', p: [...q.p], T: q.wait }); }
    // four valves on four beats
    if (this.on('vein')) { const { valves, fr } = Z.vein, me = this.along(fr); if (me.s < valves[0].s - 1) this.shut = null; valves.forEach((q, i) => { if (Math.abs(me.s - q.s - 0.6) < 0.4 && (this.shut?.i ?? -1) === i - 1) { this.shut = { i, t, from: i ? this.shut.from : t }; events.push({ type: 'valve', n: i, p: [...p] }); if (i === valves.length - 1 && t - this.shut.from < (i * q.P + (q.s - valves[0].s) / 40) + 0.9) this.won(events, 'flow'); } }); }
    // over the tablets while there is something left of them
    if (tag === 'tablet') { const q = Z.stomach.tabs[+ground.name.slice(6)]; if (q.i === 0 && this.dose === null) this.dose = 0; if (this.dose !== null) this.dose = q.size(t) < 0.62 ? null : Math.max(this.dose, q.i); } else if (tag === 'button') { if (this.dose === Z.stomach.tabs.length - 1) this.won(events, 'whole'); this.dose = null; } else if (ground) this.dose = null;
    // sparks
    if (this.on('arm')) { const { N, fr } = Z.arm, me = this.along(fr), j = Math.round((me.s - N.nodes[0]) / (N.nodes[1] - N.nodes[0])); if (me.s < N.nodes[0] - 1) { this.run = null; } if (ground && !tag && me.s < fr.at(-1).s && N.nodes[j] !== undefined && Math.abs(me.s - N.nodes[j]) < N.half) { if (this.run === null && j === 0) this.run = { t, ok: true }; if (N.live(j, t) && this.hot <= 0) this.zap(me.f, events); if (j === N.nodes.length - 1 && this.run?.ok && me.s > N.nodes[j] && t - this.run.t < 14) this.won(events, 'spark'); } }
    // the draught over the back of her hand
    if (this.on('hand')) { const me = this.along(Z.hand.fr), u = mod(t - me.s / 12, BREATH), cold = u < 0.5; if (cold && !this.draught) events.push({ type: 'draught', p: [...p] }); this.draught = cold; }
    // what she can taste
    if (this.on('mouth')) { for (const q of Z.mouth.tastes) if (flat(p, q.p) < q.r && Math.abs(p[1] - 0.5 - q.p[1]) < 0.7) { if (this.lastTaste !== q.i) { this.taste = q.i === this.taste ? this.taste + 1 : q.i === 0 ? 1 : 0; this.lastTaste = q.i; events.push({ type: 'taste', i: q.i, n: this.taste, p: [...q.p] }); if (this.taste === Z.mouth.tastes.length) this.won(events, 'tasty'); } } } else { this.taste = 0; this.lastTaste = -1; }
    if (ground && ground.name !== 'eardrum') this.beats = 0;
    // learnt by heart: both floors, and never a wrong square
    if (this.on('brain')) { if (tag?.startsWith('tile')) { if (this.tile !== ground.name) { this.tile = ground.name; const safe = tag.endsWith('safe'); events.push({ type: safe ? 'right' : 'wrong', p: [...p], name: ground.name }); if (!safe) this.wrong = true; else { const k = +tag[4], c = Z.brain.floors[k].cells[+ground.name.split('_')[1]]; if (c.i === 0 && k === 0) this.wrong = false; if (c.i === Z.brain.floors[k].path.length - 1 && !this.wrong) { this.learnt |= 1 << k; if (this.learnt === 3) this.won(events, 'heartfelt'); } } } } else if (ground) this.tile = null; }
    // what you are standing on
    if (tag && ground.name !== this.board) { const type = RIDES[tag]; if (type && this.elapsed - (this.trod ?? -9) > 0.28) { this.trod = this.elapsed; events.push({ type, p: [...p], name: ground.name }); } this.board = ground.name; } else if (ground && !tag) this.board = null;
  }

  zap(f, events) { const { v } = this.ball, on = v[0] * f.f[0] + v[2] * f.f[2]; for (const i of [0, 2]) v[i] += f.f[i] * (-3.6 - on * 0.9); v[1] = 4.6; this.ball.air = 0.01; this.hot = 0.9; this.singed++; this.zaps++; if (this.run) this.run.ok = false; events.push({ type: 'zap', p: [...this.ball.p] }); }
  touch(e, events) {
    const { tag, name } = e.body, { v } = this.ball, fast = Math.hypot(...v); if (fast > 13 && BUMPS[tag]) for (let i = 0; i < 3; i++) v[i] *= 13 / fast;
    if (tag === 'drum') { this.beats++; events.push({ type: 'boing', name, p: e.p, n: this.beats }); if (this.beats === 3) this.won(events, 'drummed'); return; }
    const type = BUMPS[tag]; if (type && this.hot <= 0) { this.hot = 0.5; events.push({ type, tag, name, p: e.p, speed: e.speed }); }
  }
}
export { MAX_TILT, BEAT, BREATH };
