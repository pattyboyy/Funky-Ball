// What only the Milky Way does to a ball: low gravity, a tractor beam, a black hole, currents and conveyor belts.
import { Game as Shared } from '../../core.js';
import { onPath, indexAt } from '../../shapes.js';

export const JACKPOT = 12, LAPS = 4, DUNKS = 5; // bumps in one go, times round the hole in one go, biscuits crumbled
const CRUMBLE = 6.5, KNOCK = 2.2, LIFT = 5;    // how hard to hit a biscuit or an outlaw, and how fast the beam takes you up

export class Game extends Shared {
  renew() {
    this.jackpot = false; this.shot = this.level.zones.noon.gang.map(() => false); this.swept = false; this.lapped = false;
    this.dunked = 0; this.broken = []; this.nodes = this.level.zones.bull.stars.map(() => false); this.zapped = 0; this.moons = this.level.zones.hops.list.map(() => false);
  }
  arrive() { this.bumps = 0; this.laps = 0; this.turn = null; this.bounced = null; this.inBeam = 0; this.herd = 0; this.jumped = 0; }

  get feats() { return this.jackpot + this.shot.every(Boolean) + this.swept + this.lapped + (this.dunked >= DUNKS) + this.nodes.every(Boolean); }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }

  forces(dt) {
    const { ball: { p, v }, level: { zones: Z } } = this; this.lifting = false;
    if (this.state !== 'play') return;
    if (this.on('hops', 6, 1) && p[1] > this.footing - 2.5) {
      this.heft = Z.hops.low;
      for (const m of Z.hops.list) { const x = m.c[0] - p[0], z = m.c[2] - p[2], d = Math.hypot(x, z); if (d < 5.6 && d > 0.05) { const k = Math.min(3, d * 1.1) / d; this.push = [x * k, 0, z * k]; } } // every little moon has a little pull of its own
    }
    const B = Z.beam, dx = p[0] - B.c[0], dz = p[2] - B.c[2], d = Math.hypot(dx, dz), h = p[1] - B.c[1];
    if (d < B.R && h > -0.2 && h < B.H + 3) { // taken up; near the top it hands you over to the platform
      const over = h > B.H - 1.2, up = over ? (B.H + 0.4 - h) * 2 : LIFT; this.lifting = true; this.heft = 0; this.push = [-v[0] * 1.1, (up - v[1]) * 4, -v[2] * 1.1]; this.footing = Math.max(this.footing, p[1] - 6);
      if (over) for (const i of [0, 2]) this.push[i] += B.dir[i] * 9; else if (d > 3.3) { const k = ((d - 3.3) * 24) / d; this.push[0] -= dx * k; this.push[2] -= dz * k; }
    }
    if (this.on('milk', 10) && this.ball.air < 0.2) { const L = this.level.line, a = L[this.mile].p, b = L[Math.min(L.length - 1, this.mile + 2)].p, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; this.push = [((b[0] - a[0]) / l) * 1.8, 0, ((b[2] - a[2]) / l) * 1.8]; }
    if (this.on('ship') && this.ball.air < 0.2) { const { fr, belts } = Z.ship, o = fr[0], s = (p[0] - o.p[0]) * o.f[0] + (p[2] - o.p[2]) * o.f[2], x = (p[0] - o.p[0]) * o.r[0] + (p[2] - o.p[2]) * o.r[2]; for (const q of belts) if (s > q.a && s < q.b && x > q.x0 && x < q.x1) this.push = [o.f[0] * (q.push - 0.5 * v[2] * 0), 0, o.f[2] * q.push]; }
  }

  rules(dt, events, from, was) {
    const { ball, world, level: { zones: Z, warp } } = this, { p, v } = ball, { t } = world;
    this.weather(dt, events);
    for (const e of events.slice(from)) if (e.type === 'hit' && e.body) this.touch(e, events, was);
    this.broken = this.broken.filter((b) => { if (t < b.till) return true; world.restore(b.body); return false; });
    // the beam: catch the whole herd in one lift
    if (this.lifting) { if (!this.inBeam) events.push({ type: 'beam' }); this.inBeam = 1; } else if (this.inBeam && p[1] < Z.beam.c[1] + 1) this.inBeam = 0;
    if (!this.swept && Z.beam.herd.every((i) => this.got[i])) { this.swept = true; events.push({ type: 'swept', p: [...p] }); }
    // the black hole: count the laps, and drop out of the other end
    const h = Z.hole, x = p[0] - h.c[0], z = p[2] - h.c[2], r = Math.hypot(x, z);
    if (r < h.R && p[1] < h.c[1] + 1.4 && p[1] > h.c[1] - 9) {
      const a = Math.atan2(z, x); if (this.turn !== null) { this.laps += Math.atan2(Math.sin(a - this.turn), Math.cos(a - this.turn)) / (Math.PI * 2); const n = Math.floor(Math.abs(this.laps)); if (n > (this.lapN ?? 0)) { this.lapN = n; events.push({ type: 'lap', n, of: LAPS }); if (n >= LAPS && !this.lapped) { this.lapped = true; events.push({ type: 'lapped' }); } } } else this.lapN = 0;
      this.turn = a;
    } else if (this.turn !== null && r > h.R + 3) { this.turn = null; this.laps = 0; }
    if (r < warp.r && p[1] < warp.y && p[1] > warp.y - 8) {
      events.push({ type: 'warp', from: [...p], to: warp.to, yaw: warp.yaw }); for (let i = 0; i < 3; i++) { p[i] = warp.to[i]; v[i] = warp.v[i]; } this.prev = [...p]; this.footing = warp.to[1] - 1.4; this.flying = 1; this.aloft = 0; world.look = 0; this.turn = null; this.laps = 0; this.locate(this.level.sections.find((q) => q.name === Z.comet.name).at - 7);
    }
    // the constellation
    if (this.on('bull')) Z.bull.stars.forEach((q, i) => { if (this.nodes[i] || ball.air > 0 || Math.hypot(p[0] - q[0], p[2] - q[2]) > 1.6 || Math.abs(p[1] - q[1]) > 1.2) return; this.nodes[i] = true; events.push({ type: 'node', i, p: q, n: this.nodes.filter(Boolean).length, of: this.nodes.length }); });
    if (!this.on('pinball', -2, 2)) this.bumps = 0;
  }

  touch(e, events, was) {
    const { world, ball: { v } } = this, { tag, name } = e.body, force = -(was[0] * e.n[0] + was[1] * e.n[1] + was[2] * e.n[2]), go = (k) => { for (let i = 0; i < 3; i++) v[i] = was[i] * k; };
    if (tag === 'spring') { const i = +name.slice(4), fresh = !this.moons[i]; this.moons[i] = true; this.bounced = name; events.push({ type: 'boing', p: e.p, name, fresh, n: this.moons.filter(Boolean).length, of: this.moons.length }); }
    else if (tag === 'bump') { events.push({ type: 'bumped', name, p: e.p, n: ++this.bumps, of: JACKPOT }); if (this.bumps >= JACKPOT && !this.jackpot) { this.jackpot = true; events.push({ type: 'jackpot', p: e.p }); } }
    else if (tag === 'bolt' && this.hot <= 0) { this.hot = 0.9; this.singed++; this.zapped++; events.push({ type: 'zap', p: e.p }); }
    else if (tag === 'outlaw' && !world.gone.has(e.body) && force > KNOCK) { const i = +name.slice(6); world.remove(e.body); go(0.85); this.shot[i] = true; events.push({ type: 'outlaw', i, p: e.body.now.p, v: [...was], n: this.shot.filter(Boolean).length, of: this.shot.length }); }
    else if (tag === 'biscuit' && !world.gone.has(e.body)) {
      if (force < CRUMBLE) { events.push({ type: 'nudge', p: e.p }); return; }
      world.remove(e.body); this.broken.push({ body: e.body, till: world.t + 7 }); go(0.85); this.dunked++; events.push({ type: 'dunk', p: [...e.body.now.p], v: [...was], n: this.dunked, of: DUNKS });
    }
  }
}
export { onPath, indexAt };
