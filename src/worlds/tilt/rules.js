// What only a pinball machine does to a ball: a spring that shoots it, bats that swat it, holes that hand it on, magnets, and somebody outside who leans on the glass.
// On the way there is the usual business of such a table: a lit lane to aim for, targets to knock down, bumpers to visit, and eight letters to light.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { Flows, nearest } from '../../flows.js';
import { BEAT, LETTERS } from './course.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const BUMPS = { coin: 'clink', popper: 'bump', sling: 'twang', spinner: 'whirr', nail: 'ping', cam: 'clunk', solenoid: 'thunk', steel: 'clack', bob: 'bong', flipper: 'tap', liftramp: 'clunk', steelball: 'clack' };
const RIDES = { reel: 'ratchet', chime: 'bar', liftramp: 'plate' };
const ALL = (1 << LETTERS.length) - 1;

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.letters = 0; this.skill = this.spelled = this.swept = this.spun = this.steady = this.bumped = false; this.trod = -9; this.pinged = -9; }
  arrive() { this.flows.reset(); this.astray = 0; this.board = null; this.lane = null; this.banks = 0; this.round = new Set(); this.whirl = null; this.calm = null; this.dark = 0; this.sent = null; }
  get feats() { return this.skill + this.spelled + this.swept + this.spun + this.steady + this.bumped; }
  get lit() { let n = 0; for (let i = 0; i < LETTERS.length; i++) n += (this.letters >> i) & 1; return n; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  along(fr) { const i = nearest(fr, this.ball.p), f = fr[i], d = this.ball.p.map((v, k) => v - f.p[k]), n = Math.hypot(...f.r); return { s: f.s + d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2], x: (d[0] * f.r[0] + d[2] * f.r[2]) / n, y: d[1], f }; }
  won(events, what) { if (this[what]) return; this[what] = true; events.push({ type: 'feat', what, p: [...this.ball.p] }); }
  lose(events, why) { if (this.state !== 'play') return; this.state = 'fall'; this.clock = 0; this.falls++; events.push({ type: 'fall', why, p: [...this.ball.p] }); }
  body(name) { return (this.named ??= new Map(this.world.bodies.map((b) => [b.name, b]))).get(name); }

  forces(dt, events) {
    const from = events.length; this.flows.act(this, dt, events); const { t } = this.world;
    for (const e of events.slice(from)) { if (e.type === 'load' && e.tag === 'plunger') this.level.pull.body.lit = t; if (e.type === 'launch' && e.L.bat) { this.level.bats[e.L.bat].lit = t; this.sent = e.name; } }
    if (this.flying > 0) this.footing = Math.min(this.footing, this.ball.p[1] - 0.5);
  }

  // Dropped on to some other road of the table? Things that move know where they belong; the rest is told by its height.
  strayed(ground) { const id = ground.zone, q = this.level.line[this.mile].p, { p } = this.ball; if (id) { const z = this.level.zones[id]; return this.at < z.a - 9 || this.at > z.b + 9; } return this.level.line[this.mile].open ? p[1] - 0.5 < q[1] - 9 : Math.abs(p[1] - 0.5 - q[1]) > 3.6 || flat(p, q) > 19; }

  rules(dt, events, first) {
    const { ball, world: { t }, level: { zones: Z, letters } } = this, { p } = ball, ground = ball.air === 0 ? ball.ground : null, tag = ground?.tag;
    this.weather(dt, events); this.dark = Math.max(0, this.dark - dt); let touched = false;
    for (const e of events.slice(first)) if (e.type === 'hit') { if (e.speed > 1) touched = true; if (e.body) this.touch(e, events); }
    this.astray = ground && !this.flows.flight && this.strayed(ground) ? this.astray + dt : 0; if (this.astray > 0.12) return this.lose(events, 'astray');
    // the letters of its name
    for (const q of letters) if (!((this.letters >> q.i) & 1) && flat(p, q.p) < 1.35 && Math.abs(p[1] - 0.5 - q.p[1]) < 1.2) { this.letters |= 1 << q.i; events.push({ type: 'letter', i: q.i, ch: q.ch, n: this.lit, p: [...q.p] }); if (this.letters === ALL) this.won(events, 'spelled'); }
    // four lanes, and the light that wanders between them
    if (this.on('skill')) { const { fr, xs, s, lit } = Z.skill, me = this.along(fr); if (me.s < s - 1) this.lane = null; else if (this.lane === null && me.s < s + 2 && ground) { this.lane = xs.reduce((b, x, i) => (Math.abs(x - me.x) < Math.abs(xs[b] - me.x) ? i : b), 0); const good = this.lane === lit(t); events.push({ type: 'lane', i: this.lane, good, p: [...p] }); if (good) this.won(events, 'skill'); } }
    // past all the spinners without a scratch
    if (this.on('spin')) { const { fr, list } = Z.spin, me = this.along(fr); if (me.s < list[0].s - 1.5) this.whirl = true; if (me.s > list.at(-1).s + 1.6 && this.whirl) { this.whirl = null; this.won(events, 'spun'); } }
    // through the shaking without a touch
    if (this.on('tilt')) { const { fr, fr2 } = Z.tilt, a = this.along(fr); if (a.s < 3 && flat(p, fr[0].p) < 6) this.calm = true; else if (touched) { if (this.calm) events.push({ type: 'spoilt', p: [...p] }); this.calm = false; } if (this.calm && flat(p, fr2.at(-1).p) < 2.5) this.won(events, 'steady'); } else this.calm = null;
    // what you are standing on
    if (tag && ground.name !== this.board) { const type = RIDES[tag]; if (type && this.elapsed - this.trod > 0.25) { this.trod = this.elapsed; events.push({ type, p: [...p], name: ground.name }); } this.board = ground.name; } else if (ground && !tag) this.board = null;
  }

  touch(e, events) {
    const { tag, name } = e.body, { v } = this.ball, { t } = this.world, fast = Math.hypot(...v); if (fast > 13 && BUMPS[tag]) for (let i = 0; i < 3; i++) v[i] *= 13 / fast;
    if (tag === 'target') { if (e.body.lit !== null) return; e.body.lit = t; const bank = this.level.zones.drop.banks[+name[4]], left = bank.list.filter((q) => q.body.lit === null).length; events.push({ type: 'target', name, bank: bank.i, left, p: e.p }); if (!left) { this.banks |= 1 << bank.i; events.push({ type: 'bank', i: bank.i, p: onTop(bank) }); if (this.banks === 7) this.won(events, 'swept'); } return; }
    if (tag === 'spinner') this.whirl = null; if (tag === 'popper' && name.startsWith('pop')) { const n = this.round.size; this.round.add(name); if (this.round.size > n) events.push({ type: 'visit', n: n + 1, p: e.p }); if (this.round.size === this.level.zones.crop.pops.length) this.won(events, 'bumped'); }
    if (tag === 'bob' && this.dark <= 0) { this.dark = 2.2; events.push({ type: 'tilt', p: e.p }); }
    const type = BUMPS[tag]; if (type && t - this.pinged > (tag === 'nail' ? 0.12 : 0.3)) { this.pinged = t; events.push({ type, tag, name, p: e.p, speed: e.speed, i: tag === 'nail' ? this.level.zones.pins.nails.at(this.ball.p) : undefined }); }
  }
}
const onTop = (bank) => { const c = [0, 1, 2].map((k) => (bank.list[0].p[k] + bank.list.at(-1).p[k]) / 2); c[1] += 1.6; return c; };
export { MAX_TILT, BEAT, LETTERS, nearest };
