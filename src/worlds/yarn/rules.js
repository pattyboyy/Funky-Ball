// What only the knitted Arctic does to a ball: a scarf that comes undone, slippery felt, loops, skittles and a long glide.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { GRAVITY } from '../../physics.js';
import { GLIDE } from './course.js';

export const FAR = 60, HURRY = 14, STRIKE = 3; // metres of a proper ski jump, seconds for all three loops, seconds for a strike
const CHASE = 4.9, LEASH = 11;                 // how fast the scarf unravels, and how far behind you it can fall
const SLIP = 0.42, WHIRL = 10.5;               // how little a tilt does on ice, and the speed that carries you into a loop

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], from = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export class Game extends Shared {
  renew() {
    const Z = this.level.zones; this.pins = Z.pins.pins.map(() => false); this.strike = false; this.booped = false; this.caught = false; this.hooped = false; this.leap = 0; this.pricked = 0; this.poised = false; this.jostled = false;
    this.body = Object.fromEntries(this.world.bodies.filter((b) => ['row', 'puffin'].includes(b.tag)).map((b) => [b.name, b]));
  }
  arrive() { // the scarf is whole again, the puffins are back on their feet
    this.front = this.level.zones.scarf.parts.map(() => null); this.undone = this.front.map(() => 0); this.whirl = null; this.loops = []; this.gliding = null; this.stood();
    for (const n in this.body ?? {}) if (n.startsWith('row')) this.world.restore(this.body[n]);
  }
  stood() { this.down = this.level.zones.bowl.birds.map(() => false); this.topple = []; this.roll = null; for (const n in this.body ?? {}) if (n.startsWith('puffin')) this.world.restore(this.body[n]); }

  get feats() { return this.pins.every(Boolean) + this.strike + this.booped + this.caught + this.hooped + (this.leap >= FAR); }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }

  forces(dt) {
    const { ball, ball: { p, v }, level: { zones: Z } } = this; if (this.state !== 'play') return;
    if (this.on('pond', 0, 3) && ball.air < 0.2 && ball.on === 'ice') { const a = Math.hypot(...this.tilt), s = a > 1e-6 ? (Math.sin(a) / a) * GRAVITY : 0; this.push = [-this.tilt[0] * s * SLIP, 0, -this.tilt[1] * s * SLIP]; }
    if (this.on('loops', 0, 2)) this.loopTheLoop(ball, Z.loops.list);
    const J = Z.jump; if (this.on('jump', 40)) { // over the lip he spreads his wings; it helps that he thinks it does
      const q = from(p, J.lip), d = dot(q, J.f), x = dot(q, J.r); this.gliding = d > 0.3 && d < J.hill && ball.air > 0.05 && Math.abs(x) < J.W2 ? this.gliding ?? (d < 5 ? { t: 0 } : null) : ball.air === 0 ? null : this.gliding;
      if (this.gliding && Math.abs(x) < J.W2) { this.gliding.t += dt; const sail = 1 - smooth((d - 46) / 14), run = dot(v, J.f), drag = Math.max(0, run - 17) * 0.55; if (v[1] < 0) this.heft = 1.35 + (GLIDE - 1.35) * sail; this.push = [0, 1, 2].map((i) => (i === 1 ? 0 : -this.tilt[i / 2] * GRAVITY * 0.42 * sail - J.f[i] * drag)); /* wings tire towards the foot of the hill */ this.footing = J.lip[1] + J.y(Math.min(J.hill, Math.max(0, d))) + 3; }
    }
  }

  // Once you are in a loop at a good speed, the stitch pulls you round; too slow, and you roll back down for another go.
  loopTheLoop(ball, list) {
    const { p, v } = ball; let here = null;
    list.forEach(({ o, R, k, aside }, i) => { const q = from(p, o.p), a = dot(q, o.f), x = dot(q, o.r), h = R - q[1]; if (Math.abs(x - (k * aside) / 2) < aside / 2 + 1.6 && Math.hypot(a, h) < R + 0.4 && q[1] > -0.2) here = { i, o, x, aside: k * aside, ang: (Math.atan2(a, h) + Math.PI * 2) % (Math.PI * 2), r: Math.hypot(a, h) }; });
    if (!here || here.r < list[here.i].R - 1.3) { this.whirl = null; return; } // fallen off the inside
    const { i, o, ang, x } = here, q = ang / (Math.PI * 2), off = x - here.aside * q * q * (3 - 2 * q), drift = dot(v, o.r) - (here.aside * 6 * q * (1 - q) * 15) / (2 * Math.PI * 3.8), hold = -off * 60 - drift * 13, tan = [o.f[0] * Math.cos(ang), Math.sin(ang), o.f[2] * Math.cos(ang)], speed = dot(v, tan);
    if (!this.whirl && ang > 0.05 && ang < 0.9 && speed > WHIRL && Math.abs(x) < 1.6) this.whirl = { i, top: 0 };
    if (this.whirl?.i !== i) return;
    if (ang < 6.12 || this.whirl.top < 3) { this.whirl.top = Math.max(this.whirl.top, ang < 6.2 ? ang : 0); const pull = Math.min(46, Math.max(0, (15.5 - speed) * 9)); this.push = tan.map((t, n) => t * pull + (n === 1 ? 0 : -(this.tilt[n ? 1 : 0] * GRAVITY) * 0.85) + o.r[n] * hold); }
    else { this.whirl = null; this.loops.push({ i, t: this.elapsed }); this.news = { type: 'loop', i, n: this.loops.length, of: list.length, p: [...p] }; }
  }

  rules(dt, events, first, was) {
    const { ball, world, level: { zones: Z } } = this, { p } = ball, { t } = world;
    this.weather(dt, events);
    for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events, was);
    if (this.news) { events.push(this.news); this.news = null; const L = this.loops, a = L.at(-3); if (!this.hooped && L.length >= 3 && L.at(-1).i === 2 && a.i === 0 && L.at(-1).t - a.t < HURRY) { this.hooped = true; events.push({ type: 'hooped', p: [...p] }); } }
    // the scarf
    if (ball.air === 0 && ball.ground?.tag === 'row') { const [h, i] = ball.ground.name.slice(3).split('_').map(Number), q = Z.scarf.parts[h]; if (this.front[h] === null) { this.front[h] = q.a - 3; events.push({ type: 'snag', h }); } this.front[h] = Math.max(this.front[h], q.a + i * q.len - LEASH); }
    this.front.forEach((s, h) => {
      if (s === null) return; const q = Z.scarf.parts[h]; this.front[h] += CHASE * dt;
      while (this.undone[h] < q.n && q.a + (this.undone[h] + 1) * q.len < this.front[h]) { const i = this.undone[h]++; world.remove(this.body[`row${h}_${i}`]); events.push({ type: 'unpick', h, i, p: q.rows[i].pose().p }); }
    });
    // the waltz: right across the pond without so much as brushing a skater
    const dancing = this.on('pond', 8, 0); if (dancing && !this.waltzing) this.jostled = false; if (this.waltzing && !dancing && this.at >= Z.loops.a && !this.jostled && !this.poised) { this.poised = true; events.push({ type: 'poised', p: [...p] }); } this.waltzing = dancing;
    // the puffins, each of which may take others along
    for (const k of this.topple) if (!k.done && t >= k.at) { k.done = true; this.fell(k.i, k.v, events); }
    if (this.roll !== null && t - this.roll > 6 && !Z.bowl.birds.some((b) => flat(b.p, p) < 2.5)) { if (!this.down.every(Boolean)) events.push({ type: 'reset' }); this.stood(); }
    // the ski jump
    if (this.gliding && ball.air === 0) { const d = dot(from(p, Z.jump.lip), Z.jump.f); if (d > 8) { const best = d > this.leap; if (best) this.leap = d; events.push({ type: 'leap', d, best, far: d >= FAR, p: [...p] }); } this.gliding = null; }
  }

  fell(i, v, events) {
    if (this.down[i]) return; const { birds } = this.level.zones.bowl, b = birds[i], t = this.world.t; this.down[i] = true; this.roll ??= t; this.world.remove(this.body[b.name]);
    const n = this.down.filter(Boolean).length, speed = Math.hypot(v[0], v[2]); events.push({ type: 'puffin', i, p: b.p, v, n, of: birds.length });
    if (n === birds.length && !this.strike && t - this.roll < STRIKE) { this.strike = true; events.push({ type: 'strike', p: b.p }); }
    if (speed > 2.4) birds.forEach((o, j) => { if (this.down[j]) return; const d = [o.p[0] - b.p[0], 0, o.p[2] - b.p[2]], l = Math.hypot(...d); if (l < 2.1 && (d[0] * v[0] + d[2] * v[2]) / (l * speed) > 0.35) this.topple.push({ i: j, at: t + l / speed, v: [(d[0] / l) * speed * 0.74, 0, (d[2] / l) * speed * 0.74] }); });
  }

  touch(e, events, was) {
    const { world, ball: { v } } = this, { tag, name } = e.body;
    if (tag === 'pin') { const i = +name.slice(3), fresh = !this.pins[i]; this.pins[i] = true; events.push({ type: 'pin', i, p: e.p, fresh, n: this.pins.filter(Boolean).length, of: this.pins.length }); }
    else if (tag === 'skater') { this.jostled = true; events.push({ type: 'jostle', p: e.p, name }); }
    else if (tag === 'spring') events.push({ type: 'boing', p: e.p, name });
    else if (tag === 'puffin' && !world.gone.has(e.body)) { this.fell(+name.slice(6), [...was], events); for (let i = 0; i < 3; i++) v[i] = was[i] * 0.93; }
    else if (tag === 'nose') { if (!(this.sneeze > world.t - 2)) events.push({ type: 'boop', p: e.p, fresh: !this.booped }); this.booped = true; this.sneeze = world.t; }
    else if (tag === 'fox' && !this.caught) { this.caught = true; events.push({ type: 'fox', p: [...e.body.now.p] }); }
    else if (['needle', 'snip', 'knit'].includes(tag) && this.hot <= 0) { this.hot = 0.7; if (tag !== 'knit') { this.pricked++; this.singed++; } events.push({ type: 'prick', tag, name, p: e.p }); }
  }
}
export { MAX_TILT };
