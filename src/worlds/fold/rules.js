// What only the paper world does to a ball: whoever is in it is refolded on the way. A frog hops by itself, a plane glides, a helmet is heavy and goes through paper
// screens, and a boat floats. Also pages that slam down flat, scissors that come after you, and water, which is no good for paper.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { GRAVITY } from '../../physics.js';
import { Flows, nearest } from '../../flows.js';
import { FROG, PLANE } from './course.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const BUMPS = { cone: 'poke', wad: 'crumple', popup: 'pop', sail: 'whirl', doll: 'curtsy', peak: 'snap', card: 'thump', die: 'die', stamp: 'stamp', rock: 'knock', swan: 'swan', lockgate: null };

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.round = this.target = this.slams = this.lead = this.dance = this.tissue = false; }
  arrive() {
    this.flows.reset(); this.sat = 0; this.jump = 0; this.away = 0; this.hops = 0; this.wet = 0; this.cutAt = null; this.board = null; this.torn = 0; this.clean = null; this.bulls = this.bulls && this.checkpoint >= 0 && this.level.checkpoints[this.checkpoint].s > this.level.zones.plane.a + 20 ? this.bulls : 0; this.read = 0; this.inRing = 0; this.hurdle = null; this.was = new Map();
    this.world.restore(); this.form = this.formAt(); // the screens are whole again
  }
  get feats() { return this.round + this.target + this.slams + this.lead + this.dance + this.tissue; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  along(fr) { const i = nearest(fr, this.ball.p), f = fr[i], d = this.ball.p.map((v, k) => v - f.p[k]), n = Math.hypot(...f.r); return { s: f.s + d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2], x: (d[0] * f.r[0] + d[2] * f.r[2]) / n, y: d[1] }; }
  lose(events, why) { if (this.state !== 'play') return; this.state = 'fall'; this.clock = 0; this.falls++; events.push({ type: 'fall', why, p: [...this.ball.p] }); }
  won(events, what) { if (this[what]) return; this[what] = true; events.push({ type: 'feat', what, p: [...this.ball.p] }); }
  formAt() { let f = 'crane'; for (const q of this.level.forms) if (q.at <= this.at + 0.4) f = q.form; return f; }

  forces(dt, events) {
    const { ball: b, state } = this; if (state === 'play') this.flows.act(this, dt, events);
    if (state !== 'play') return;
    if (this.form === 'frog') { // sits for a moment, and leaps again
      if (b.air < 0.02) { if (this.away > 0.25) { b.v[0] *= 0.2; b.v[2] *= 0.2; this.sat = 0; } this.away = 0; this.sat += dt; if (this.sat > FROG.wait) { const v = Math.hypot(b.v[0], b.v[2]), k = v > FROG.top ? FROG.top / v : 1; b.v[0] *= k; b.v[2] *= k; b.v[1] = FROG.v; b.air = 0.03; this.sat = 0; this.hops++; events.push({ type: 'hop', p: [...b.p], n: this.hops }); } } else this.away += dt;
    } else if (this.form === 'plane' && b.air > 0.06) { // sinks slowly, and flies the way it is pointing
      const v = Math.hypot(b.v[0], b.v[2]) || 1, on = (PLANE.v - v) * 1.1; this.heft = 0; this.push[1] += Math.max(-GRAVITY * 0.7, Math.min(24, (-PLANE.sink - b.v[1]) * 3.2)); this.push[0] += (b.v[0] / v) * on; this.push[2] += (b.v[2] / v) * on; if (!this.gliding && b.air > 0.3) { this.gliding = true; events.push({ type: 'glide', p: [...b.p] }); } if (this.on('plane') || this.on('last')) this.footing = Math.max(this.footing - 4 * dt, b.p[1] - 6);
    } else if (this.form === 'helm') { this.heft = 1.25; }
    if (this.gliding && b.air < 0.02) this.gliding = false;
  }

  rules(dt, events, first, was) {
    const { ball, world, level: { zones: Z } } = this, { t } = world, { p, v } = ball, ground = ball.air === 0 ? ball.ground : null, tag = ground?.tag;
    this.weather(dt, events); const now = this.formAt(); if (now !== this.form) { this.form = now; this.sat = 0; events.push({ type: 'refold', form: now, p: [...p] }); }
    for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events, was);
    // water, and paper
    const soak = this.on('leap', 30, 0) && p[1] < Z.leap.pond ? 'pond' : null; if (soak) return this.lose(events, 'wet');
    // five hurdles without touching one
    if (this.on('leap')) { const { fr, hurdles, w } = Z.leap, me = this.along(fr); if (Math.abs(me.x) < w / 2 && me.s < hurdles[0].s - 1) this.hurdle ??= 0; if (this.hurdle !== null && me.s > hurdles.at(-1).s + 1.4 && me.s < 33.5) { if (this.hurdle === 0) this.won(events, 'round'); this.hurdle = null; } }
    // down in the middle of all three targets
    if (this.on('plane')) for (const [i, d] of Z.plane.decks.entries()) { const key = `deck${i}`; if (this.was.get(key) || !ground || flat(p, d.mark) > 11 || Math.abs(p[1] - 0.5 - d.mark[1]) > 0.6) continue; this.was.set(key, true); const off = flat(p, d.mark); events.push({ type: 'touchdown', p: [...p], off, i }); if (off < 2.6) { this.bulls = (this.bulls ?? 0) + 1; if (this.bulls === 3) this.won(events, 'target'); } }
    // pages
    if (this.on('holes')) for (const q of Z.holes.pages) { const n = Math.floor((t + q.off) / q.P), key = `page${q.i}`, had = this.was.get(key); this.was.set(key, n); if (had === undefined || had === n) continue; const me = this.along(q.fr), s = me.s - q.s, near = s > -0.2 && s < q.long + 0.1 && Math.abs(me.x) < q.w / 2 && p[1] - 0.5 < q.hole(0)[1] + 1.2; events.push({ type: 'slam', p: q.hole(0), i: q.i, near }); if (!near) continue; const k = q.holes.findIndex(([x, a, r]) => Math.hypot(me.x - x, s - a) < r + 0.2); if (k < 0) return this.lose(events, 'flat'); this.read++; events.push({ type: 'through', p: [...p], n: this.read }); if (this.read === 6) this.won(events, 'slams'); }
    // the scissors
    if (this.on('cut', -4, 1)) { const { cut, fr, L } = Z.cut, me = this.along(fr); if (this.cutAt === null && me.s > cut.start && me.s < 40 && Math.abs(me.y - 0.5) < 1) { this.cutAt = t; events.push({ type: 'snip', p: [...p] }); } if (this.cutAt !== null) { const s = cut.s(t - this.cutAt); this.gap = me.s - s; if (s < cut.end + 1 && this.gap < 0.4) return this.lose(events, 'cut'); if (me.s > L - 2 && this.gap > 24) this.won(events, 'lead'); } } else this.gap = null;
    // once round with the dolls
    if (this.on('dolls')) { const { ring } = Z.dolls; if (flat(p, ring.c) < ring.r - 0.4 && Math.abs(p[1] - ring.c[1]) < 2) { this.inRing += dt; if (this.inRing > (Math.PI * 2) / ring.om / 2) this.won(events, 'dance'); } else this.inRing = 0; }
    // nothing but tissue: a helmet goes through it however slowly it comes
    if (this.form === 'helm') for (const b of world.near) if (b.tag === 'tissue' && !world.gone.has(b) && b.now && flat(p, b.now.p) < 1.9) { const [, sy, , cy] = b.now.q, a = 2 * Math.atan2(sy, cy), d = (p[0] - b.now.p[0]) * -Math.sin(a) + (p[2] - b.now.p[2]) * -Math.cos(a), x = (p[0] - b.now.p[0]) * Math.cos(a) - (p[2] - b.now.p[2]) * Math.sin(a); if (Math.abs(d) < 0.66 && (Math.abs(x) < 1.1 || this.on('last')) && (v[0] * -Math.sin(a) + v[2] * -Math.cos(a)) * -Math.sign(d) > 0.2) this.rip(b, events, v); }
    if (this.on('tiger')) { const { rows, fr } = Z.tiger, me = this.along(fr); if (me.s < rows[0].s - 2) this.clean ??= true; if (this.clean && this.torn >= rows.length && me.s > rows.at(-1).s + 0.6) this.won(events, 'tissue'); }
    // what you are standing on
    if (tag && ground.name !== this.board) { const kind = tag.replace(/\d*_?\d*$/, ''), say = { bellow: 'bellow', pad: 'pad', leg: 'leg', fan: 'fan', pool: 'pool', mail: 'mail', lift: 'lift', wick: 'wick' }[kind]; if (say) events.push({ type: say, p: [...p], name: ground.name }); this.board = ground.name; } else if (ground && !tag) this.board = null;
    if (ball.on === 'river') { if (!this.wet) events.push({ type: 'splash', p: [...p] }); this.wet = 0.4; } else this.wet = Math.max(0, this.wet - dt);
  }

  rip(b, events, v) { this.world.remove(b); this.ball.v = v.map((x) => x * 0.9); this.torn++; events.push({ type: 'rip', name: b.name, p: [...this.ball.p], v: [...v] }); }
  touch(e, events, was) {
    const { tag, name } = e.body;
    if (tag === 'tissue') { if (this.form === 'helm') this.rip(e.body, events, was); else events.push({ type: 'bump', p: e.p }); return; }
    if (tag === 'card') this.clean = false; if (this.hurdle !== null && this.on('leap') && !tag && Math.abs(e.n[1]) < 0.6) this.hurdle++;
    const type = BUMPS[tag]; if (type && this.hot <= 0) { this.hot = 0.5; events.push({ type, tag, name, p: e.p, speed: e.speed }); }
  }
}
export { MAX_TILT };
