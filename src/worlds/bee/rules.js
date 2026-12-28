// What only a garden does to a ball: honey that holds on to it, sprinklers that wash it away, rain that knocks it about, and bells to ring on the way past.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { Flows, sprayAt } from '../../flows.js';
import { TAU } from '../../pieces.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));
const BUMPS = { ant: 'ant', spider: 'spider', lick: 'lick', mower: 'mown', drone: 'buzz', bumble: 'buzz', guard: 'guard', apple: 'apple', door: null };
export const HOUSE = 40; // cells to drop in one dance, to bring the house down

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.world.sprung = (b) => { if (b.tag?.startsWith('cell')) this.dropped++; this.sprung.push(b); }; this.bells = this.level.zones.sun.bells.map(() => false); this.rung = this.dry = this.dizzy = this.shave = this.hump = this.floor = false; }
  arrive() { this.flows.reset(); this.sprung = []; this.dropped = 0; this.wet = true; this.lap = 0; this.on3 = null; this.brush = null; this.bounced = null; this.bells.fill(false); this.arched = 0; this.drenched = 0; this.stood = null; }

  get feats() { return this.rung + this.dry + this.dizzy + this.shave + this.hump + this.floor; }
  // Whether the ball is in one of the lands, `a` metres past its start and `b` past its end.
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  forces(dt, events) { this.flows.act(this, dt, events); }

  rules(dt, events, first, was) {
    const { ball, world: { t }, level: { zones: Z } } = this, { p } = ball, ground = ball.air === 0 ? ball.ground : null;
    this.weather(dt, events);
    for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events, was);
    for (const b of this.sprung) events.push({ type: 'cell', name: b.name, tag: b.tag, p: [...p] }); this.sprung.length = 0;
    if (ground && ground !== this.stood) { if (/^(leaf|brown|lily|seed|snail|pot)/.test(ground.tag)) events.push({ type: 'step', tag: ground.tag, name: ground.name, p: [...p] }); this.stood = ground; }
    // eight bluebells over the first leaf
    if (this.on('sun', -2, 2)) Z.sun.bells.forEach((q, i) => { if (!this.bells[i] && dist(p, q.p) < 1.05) { this.bells[i] = true; const n = this.bells.filter(Boolean).length; events.push({ type: 'bell', i, n, p: q.p }); if (n === this.bells.length && !this.rung) { this.rung = true; events.push({ type: 'rung', p: [...p] }); } } });
    // through the sprinklers without a drop
    if (this.on('spray', 0, 1)) { const L = Z.spray.lawns, lawn = L.find((q) => flat(p, q.c) < q.R - 1); if (lawn === L[0] && this.lawn !== lawn && flat(p, L[0].c) > 5) this.wet = false; this.lawn = lawn; if (this.flows.spray?.k > 0.2 && !this.drenched) { this.drenched = 1; events.push({ type: 'spray', fresh: !this.wet, p: [...p] }); this.wet = true; } else if (!this.flows.spray) this.drenched = Math.max(0, this.drenched - dt * 2); if (!this.wet && !this.dry && L[2].fr && flat(p, L[2].P(L[2].out, L[2].R)) < 1.6) { this.dry = true; events.push({ type: 'dry', p: [...p] }); } } else this.lawn = null;
    // round and round on a flower pot
    const pot = ground?.tag === 'pot' ? Z.glass.pots.find((q) => q.name === ground.name) : null; if (pot) { const a = Math.atan2(p[2] - pot.c[2], p[0] - pot.c[0]); if (this.on3?.pot === pot) { this.lap += turn(a - this.on3.a); if (Math.abs(this.lap) > TAU * 2 && !this.dizzy) { this.dizzy = true; events.push({ type: 'dizzy', p: [...p] }); } } else this.lap = 0; this.on3 = { pot, a }; } else if (ball.air === 0) this.on3 = null;
    // letting the mower go by with a whisker to spare
    if (this.on('mow')) for (const m of Z.mow.mowers) { if (m.gone(t)) continue; const pose = this.level.bodies.find((b) => b.name === `mower${Z.mow.mowers.indexOf(m)}`).pose(t), dx = p[0] - pose.p[0], dz = p[2] - pose.p[2], r = Math.hypot(dx, dz); if (r < 4.6 && Math.abs(p[1] - pose.p[1]) < 2) { const yaw = 2 * Math.atan2(pose.q[1], pose.q[3]), side = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)), ahead = -(dx * Math.sin(yaw) + dz * Math.cos(yaw)); if (Math.abs(ahead + 1.8) < 1.2 && side > 2.6 && side < 3.55 && this.hot <= 0) this.brush = { m, t }; } if (this.brush && t - this.brush.t > 0.5 && this.hot <= 0) { this.brush = null; const fresh = !this.shave; this.shave = true; events.push({ type: 'shave', fresh, p: [...p] }); } }
    // over the top of a looper at full stretch upwards
    if (this.on('worm', -1, 1)) for (const w of Z.worm.worms) { const top = w.at(0.5, t); if (w.hump(t) > 2.7 && flat(p, top) < 1.2 && p[1] > top[1]) { if (!this.hump) { this.hump = true; events.push({ type: 'hump', p: [...p] }); } } }
    if (!this.floor && this.dropped >= HOUSE) { this.floor = true; events.push({ type: 'floor', p: [...p] }); }
  }

  touch(e, events) {
    const { tag, name } = e.body;
    if (tag === 'cap') { this.bounced = name; events.push({ type: 'boing', name, p: e.p }); return; }
    if (tag === 'pot' && Math.abs(e.n[1]) < 0.6) { if (this.hot <= 0) { this.hot = 0.4; events.push({ type: 'prick', name, p: e.p }); } return; }
    if (tag === 'web') { events.push({ type: 'twang', name, p: e.p, speed: e.speed }); return; }
    if (BUMPS[tag] && this.hot <= 0) { this.hot = 0.6; if (tag === 'mower') this.brush = null; events.push({ type: BUMPS[tag], tag, name, p: e.p }); }
  }
}
export { MAX_TILT, sprayAt };
