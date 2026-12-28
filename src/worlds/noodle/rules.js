// What only the kitchen does to a ball: soup that softens whatever floats in it, oil and pepper, woks that toss it on, and a noodle so tangled that falling off one bit of it may land you on quite another.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { Flows, nearest } from '../../flows.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const BUMPS = { cleaver: 'chop', radish: 'thud', rope: 'twang', whisk: 'whir', pin: 'pin', mill: 'mill', pot: 'clink', door: null };
export const SOUP = 0.55; // how far the soup lies below the tops of the things floating in it
export const HOT = 90, COLD = 38; // the soup, in degrees, when the clock is full and when it has run out
export const heatOf = (time, full) => COLD + (HOT - COLD) * Math.min(1, time / full);

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.lap = this.clean = this.toss = this.both = this.bells = this.skim = false; }
  arrive() { this.flows.reset(); this.astray = 0; this.soggy = 0; this.wet = null; this.dish = null; this.cut = null; this.mids = 0; this.faces = new Map(); this.rung = new Set(); this.light = null; this.board = null; }
  get feats() { return this.lap + this.clean + this.toss + this.both + this.bells + this.skim; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  forces(dt, events) { this.flows.act(this, dt, events); }
  along(fr) { const i = nearest(fr, this.ball.p), f = fr[i], d = this.ball.p.map((v, k) => v - f.p[k]); return { s: f.s + d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2], x: d[0] * f.r[0] + d[2] * f.r[2], y: d[1] }; }
  lose(events, why) { if (this.state !== 'play') return; this.state = 'fall'; this.clock = 0; this.falls++; events.push({ type: 'fall', why, p: [...this.ball.p] }); }
  won(events, what) { if (this[what]) return; this[what] = true; events.push({ type: 'feat', what, p: [...this.ball.p] }); }
  // Has it dropped onto a bit of the noodle that is not the one it was on? Things that move know which land they belong to; the rest is told by its height.
  strayed(ground) { const id = ground.zone, q = this.level.line[this.mile].p, { p } = this.ball; if (id) { const z = this.level.zones[id]; return this.at < z.a - 9 || this.at > z.b + 9; } return this.level.line[this.mile].open ? p[1] - 0.5 < q[1] - 9 : Math.abs(p[1] - 0.5 - q[1]) > 3.4 || flat(p, q) > 17; }

  rules(dt, events, first) {
    const { ball, world: { t }, level: { zones: Z } } = this, { p } = ball, ground = ball.air === 0 ? ball.ground : null, tag = ground?.tag;
    this.weather(dt, events);
    for (const e of events.slice(first)) { if (e.type === 'hit' && e.body) this.touch(e, events); if (e.type === 'toss') { this.mids = e.off < 1 ? this.mids + 1 : 0; if (this.mids === 3) this.won(events, 'toss'); } }
    // the wrong bit of the noodle
    this.astray = ground && this.strayed(ground) ? this.astray + dt : 0; if (this.astray > 0.12) return this.lose(events, 'wrong');
    // in the soup, or in the sink
    if (this.on('soup', 40)) { const y = Z.soup.tops[0].p[1] - SOUP; if (p[1] < y - 0.3 && ball.air > 0.1 && Z.soup.wide(p)) return this.lose(events, 'soup'); }
    if (this.on('sink', 30)) { const { F, o } = Z.sink, y = o(0, -0.4 - F.rise * (1 - F.level(t)), 0)[1]; if (p[1] < y - 0.2 && ball.air > 0.1 && Z.sink.wide(p)) return this.lose(events, 'sink'); }
    // toppings go soft and sink under you; so does a wet sponge
    if (tag === 'topping') { if (this.board !== ground.name) { this.board = ground.name; events.push({ type: 'topping', kind: Z.soup.tops[+ground.name.slice(7)].kind, i: +ground.name.slice(7), p: [...p] }); } const k = +ground.name.slice(7); if (k === 0 && this.light === null) this.light = true; if (ground.dip > 0.86) this.light = false; } else if (ground && !ground.zone && this.light && flat(p, Z.soup.tops.at(-1).p) < 5) { this.won(events, 'skim'); this.light = false; }
    const deep = tag === 'topping' && ground.dip > 1.3; if (deep && !this.wet) events.push({ type: 'soggy', p: [...p] }); this.wet = deep; this.soggy = deep ? this.soggy + dt : 0; if (this.soggy > 0.9) return this.lose(events, 'soup');
    // floating in the sink
    if (tag === 'suds' && this.board !== ground.name) { this.board = ground.name; events.push({ type: 'suds', kind: Z.sink.F.list[+ground.name.slice(4)].kind, p: [...p] }); }
    // once right round the sushi belt, on one and the same dish
    if (tag === 'dish' || tag === 'dash') { const car = tag === 'dish' ? Z.belt.A : Z.belt.B; if (this.dish?.name !== ground.name) { if (!this.dish || t - this.dish.last > 0.6 || this.dish.name.slice(0, 4) !== ground.name.slice(0, 4)) events.push({ type: 'dish', p: [...p] }); this.dish = { name: ground.name, t, last: t }; } else { this.dish.last = t; if ((t - this.dish.t) * car.v > car.L) this.won(events, 'lap'); } } else if (ground) this.dish = null;
    // across the board without a scratch
    if (this.on('chop')) { const me = this.along(Z.chop.fr); if (me.s > 1 && me.s < 5 && Math.abs(me.y) < 2) this.cut ??= false; if (this.cut === false && me.s > Z.chop.L - 2) { this.cut = true; this.won(events, 'clean'); } } else if (!this.on('chop', -9, 9)) this.cut = null;
    // a pancake, rolled on while it lay on one side and again on the other
    if (tag?.startsWith('cake')) { const c = Z.grill.sets.flat().find((q) => q.name === ground.name), n = Math.floor((t + c.off) / Z.grill.P); if (this.board !== ground.name) { this.board = ground.name; events.push({ type: 'cake', p: [...p] }); } const f = this.faces.get(c.name); if (f === undefined) this.faces.set(c.name, n); else if (f % 2 !== n % 2 && c.safe(t) > 0) this.won(events, 'both'); }
    // the waiters' trays, and the lazy Susans
    if (tag?.startsWith('tray') && this.board !== ground.name) { this.board = ground.name; events.push({ type: 'tray', p: [...p] }); }
    if (tag?.startsWith('ring') && this.board !== ground.name) { this.board = ground.name; events.push({ type: 'susan', p: [...p] }); }
    if (this.on('susan')) for (const q of Z.susan.bells) if (!this.rung.has(q.name) && flat(p, q.at(t)) < 1.05 && Math.abs(p[1] - q.at(t)[1]) < 1.4) this.ring(q, events);
    if (tag === 'door' && this.board !== 'door') { this.board = 'door'; events.push({ type: 'door', p: [...p] }); } if (ground && ground.zone === undefined) this.board = null;
  }

  ring(q, events) { this.rung.add(q.name); const n = this.rung.size; events.push({ type: 'ding', n, name: q.name, p: q.at(this.world.t) }); if (n === this.level.zones.susan.bells.length) this.won(events, 'bells'); }
  touch(e, events) { const { tag, name } = e.body; if (tag === 'cleaver' || tag === 'radish') this.cut = true; if (tag === 'bell') { const q = this.level.zones.susan.bells.find((o) => o.name === name); if (q && !this.rung.has(name)) this.ring(q, events); return; } const type = BUMPS[tag]; if (type && this.hot <= 0) { this.hot = 0.6; events.push({ type, tag, name, p: e.p, speed: e.speed }); } }
}
export { MAX_TILT };
