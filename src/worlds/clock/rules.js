// What only the clock does to a ball: there are buttons that stop it, and two more that make it go slow or fast. Also a comb of steel teeth that plays whatever is
// rolled along it, planets to ride, bells that go off when they are run into, and mousetraps.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { nearest } from '../../flows.js';
import { TICK } from './course.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), ease = (x) => x * x * (3 - 2 * x), unit = (x) => Math.max(0, Math.min(1, x));
const BUMPS = { key: 'clank', bob: 'gong', plumb: 'thud', ram: 'thud', pallet: 'clank', ruby: 'clink', bird: 'cuckoo', jack: 'clank', link: 'clank', paw: 'paw', quick: 'clank' };
const RIDES = { weight: 'lift', pan: 'board', cogA: 'cog', cogB: 'cog', winder: 'wind', balance: 'cog', tongs: 'board', planet: 'planet', sun: 'lift', hand: 'hand', tram: 'board' };
export const STOP_IN = 0.3, STOP_OUT = 0.7; // seconds the works take to stand still, and to get going again

export class Game extends Shared {
  renew() { this.song = this.escaped = this.spare = this.tour = this.peal = this.cheese = false; }
  arrive() {
    this.hush = null; this.world.rate = 1; this.pressed = null; this.board = null; this.tooth = -1; this.first = null; this.off = 0; this.step1 = null; this.passed = 0; this.seen = new Set(); this.rung = new Set(); this.sprung = new Map(); this.eaten = new Set(); this.caught = false; this.frozen = null; this.gates = new Map();
  }
  get feats() { return this.song + this.escaped + this.spare + this.tour + this.peal + this.cheese; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  along(fr) { const i = nearest(fr, this.ball.p), f = fr[i], d = this.ball.p.map((v, k) => v - f.p[k]), n = Math.hypot(...f.r); return { s: f.s + d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2], x: (d[0] * f.r[0] + d[2] * f.r[2]) / n, y: d[1] }; }
  won(events, what) { if (this[what]) return; this[what] = true; events.push({ type: 'feat', what, p: [...this.ball.p] }); }

  // How fast everything but the ball is going, and how much longer it will: 0 while the clock is stopped, other than 1 while it runs slow or fast.
  get left() { return this.hush ? Math.max(0, this.hush.T - this.hush.u) : 0; }
  pace(dt, events) {
    const h = this.hush; if (!h) return; h.u += dt; const to = h.rate ?? 0, k = h.u < STOP_IN ? ease(h.u / STOP_IN) : h.u > h.T - STOP_OUT ? ease(unit((h.T - h.u) / STOP_OUT)) : 1, from = h.u < STOP_IN ? h.was : 1;
    this.world.rate = from + (to - from) * k; if (to < 1) this.time += dt * (1 - this.world.rate); // the clock against you is this clock
    const s = Math.ceil(h.T - h.u); if (s !== h.s) { h.s = s; if (s > 0 && s <= 3) events.push({ type: 'last', n: s }); }
    if (h.u >= h.T) { this.hush = null; this.world.rate = 1; events.push({ type: 'again', rate: to }); }
  }

  rules(dt, events, first) {
    const { ball, world, level: { zones: Z, stops, paces } } = this, { t } = world, { p } = ball, ground = ball.air === 0 ? ball.ground : null, tag = ground?.tag;
    this.weather(dt, events); this.pace(dt, events); for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events);
    // the buttons
    const b = [...stops, ...paces].find((q) => flat(p, q.p) < q.r - 0.1 && Math.abs(p[1] - 0.5 - q.p[1]) < 0.6 && ball.air < 0.1);
    if (b && b !== this.pressed) { this.hush = { u: 0, T: b.T, rate: b.rate ?? 0, was: world.rate, s: 99, q: b }; events.push({ type: b.rate ? (b.rate > 1 ? 'fast' : 'slow') : 'stop', p: [...b.p], T: b.T }); if (b === Z.stop.one) this.frozen = t; } this.pressed = b ?? (this.pressed && flat(p, this.pressed.p) < this.pressed.r + 0.3 ? this.pressed : null);
    if (this.on('stop')) { const me = this.along(Z.stop.fr); if (this.frozen !== null && me.s > Z.stop.rams.at(-1).s + 1.4 && me.s < 39.5 && Math.abs(me.x) < 3.2 && this.hush?.q === Z.stop.one) { if (this.left > 2.6) this.won(events, 'spare'); this.frozen = null; } }
    // a tick for every step
    if (this.on('escape')) { const { fr, blades, P } = Z.escape, me = this.along(fr); if (Math.abs(me.x) < 2.6 && Math.abs(me.y) < 2) { if (me.s < blades[0].s) { this.step1 = null; this.passed = 0; } while (this.passed < blades.length && me.s > blades[this.passed].s + 0.3) { this.passed++; this.step1 ??= t; events.push({ type: 'step', n: this.passed, p: [...p] }); if (this.passed === blades.length && t - this.step1 < (blades.length - 1) * (P / 2) + 0.5) this.won(events, 'escaped'); } } }
    // the music box: each tooth has its note, and the tune wants two of them to a tick
    if (tag === 'tooth' || tag === 'pluck') { const i = +ground.name.slice(5), { teeth } = Z.box; if (ground.name !== this.tooth) { this.tooth = ground.name; events.push({ type: tag === 'tooth' ? 'note' : 'pluck', i, p: [...p] }); if (tag === 'tooth') { if (i === 0) { this.first = t; this.off = 0; this.next = 1; } else if (this.first !== null) { if (i !== this.next) { if (i > this.next + 1 || i < this.next - 1) this.first = null; } else this.next = i + 1; if (this.first !== null) { this.off = t - this.first - (i * TICK) / 2; if (i % 10 === 0 && i) events.push({ type: 'beat', i, off: this.off }); if (Math.abs(this.off) > 1.3) { events.push({ type: 'offbeat', off: this.off }); this.first = null; } else if (i === teeth.length - 1) { this.won(events, 'song'); this.first = null; } } } } } }
    // five worlds in one visit
    if (tag === 'planet') { this.under = 0; if (!this.seen.has(ground.name)) { this.seen.add(ground.name); events.push({ type: 'world', n: this.seen.size, p: [...p], kind: +ground.name.slice(6) }); if (this.seen.size === 5) this.won(events, 'tour'); } } else if (tag === 'sun') this.seen.clear();
    // traps
    if (this.on('dock')) { for (const q of Z.dock.traps) { const u = q.set(t), was = this.sprung.get(q.name) ?? -1; this.sprung.set(q.name, u); if (u >= 0 && (was < 0 || was > u)) { this.eaten.add(q.name); events.push({ type: 'bait', p: [...q.p], n: this.eaten.size }); } if (u >= q.after + 0.1 && was >= 0 && was < q.after + 0.1) events.push({ type: 'snap', p: [...q.p], near: flat(p, q.p) < 4 }); } if (this.eaten.size === Z.dock.traps.length && !this.caught && this.along(Z.dock.fr).s > Z.dock.traps.at(-1).s + 3.6) this.won(events, 'cheese'); }
    // what you are standing on
    if (tag && ground.name !== this.board) { const type = RIDES[tag]; if (type) events.push({ type, p: [...p], name: ground.name }); this.board = ground.name; } else if (ground && !tag) this.board = null;
  }

  touch(e, events) {
    const { tag, name } = e.body, { v } = this.ball, fast = Math.hypot(...v); if (fast > 13 && (tag === 'trapbar' || BUMPS[tag])) for (let i = 0; i < 3; i++) v[i] *= 13 / fast; // however hard a machine comes down, that is all it gets
    if (tag === 'bell') { const i = +name.slice(4), again = this.rung.has(i); if ((this.bellAt ?? -9) > this.elapsed - 0.12 && this.lastBell === i) return; this.bellAt = this.elapsed; this.lastBell = i; this.rung.add(i); events.push({ type: 'ring', i, again, n: this.rung.size, p: e.p }); if (this.rung.size === this.level.zones.alarm.bells.length) this.won(events, 'peal'); return; }
    if (tag === 'trapbar') { if (e.speed > 2) this.caught = true; if (this.hot <= 0) { this.hot = 0.5; events.push({ type: 'caught', p: e.p }); } return; }
    const type = BUMPS[tag]; if (type && this.hot <= 0) { this.hot = 0.5; events.push({ type, tag, name, p: e.p, speed: e.speed }); }
  }
}
export { MAX_TILT };
