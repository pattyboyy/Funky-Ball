// Rules every level shares: tilt, clock, things to collect, checkpoints, wind, fire, falling, goal. No rendering in here.
// A level adds its own by extending Game: `forces` before each step, `rules` after it, and `renew`/`arrive` to reset.

import { World, newBall, BALL_R, GRAVITY, STEP } from './physics.js';

export const MAX_TILT = (23 * Math.PI) / 180;
const TILT_RATE = 10;    // how quickly the stage follows the stick
const BOOST = 8, BOOST_TOP = 23; // speed added by a chevron, and the most it will push you to
export const FLIGHT = 1.1, BLAST = 1.75; // seconds a thrown charge is in the air, and how far its bang reaches
const FALL_DEPTH = 13;   // how far below the last footing counts as a fall
export const PEACH = 100, GOLD = 1000, PER_SECOND = 20, FALL_COST = 500, FEAT = 1000, AGAIN_COST = 1000;

const mod = (a, n) => ((a % n) + n) % n;
// How hard a gust blows, whether a jet is burning, and how close it is to lighting.
export const gust = (w, t) => { const u = mod(t + w.off, w.P); return u < w.on ? Math.min(1, u / 0.35, (w.on - u) / 0.35) : 0; };
export const lit = (f, t) => mod(t + f.off, f.P) < f.on;
export const soon = (f, t) => { const u = f.P - mod(t + f.off, f.P); return u < f.warn ? 1 - u / f.warn : 0; };

export class Game {
  constructor(level) {
    this.level = level;
    this.world = new World(level.bodies);
    this.reset();
  }

  // ---- what a level may add
  renew() {}                     // a new run starts
  arrive() {}                    // the ball is put down
  forces() {}                    // before a step: set this.heft (share of gravity) and this.push (extra acceleration)
  rules(dt, events) { this.weather(dt, events); } // after a step
  get feats() { return 0; }

  reset() {
    this.world.setTime(0);
    this.world.restore();
    this.practice = false;
    this.tilt = [0, 0];
    this.time = this.level.timeLimit; // counts down, and each checkpoint adds to it
    this.elapsed = 0;
    this.again = 0;   // times carried on after the clock ran out
    this.got = this.level.peaches.map(() => false);
    this.count = 0;
    this.gold = 0;
    this.falls = 0;
    this.checkpoint = -1;
    this.section = -1;
    this.topSpeed = 0;
    this.acc = 0;
    this.beat = 0;
    this.boosted = 0;
    this.singed = 0;  // times burnt, blown up or zapped
    this.renew();
    this.spawn();
  }

  spawn() {
    const from = this.checkpoint < 0 ? this.level.start : this.level.checkpoints[this.checkpoint], at = from.p;
    this.yaw = from.yaw;
    this.ball = newBall([at[0], at[1] + 5, at[2]]);
    this.prev = [...this.ball.p];
    this.footing = at[1];
    this.tilt = [0, 0];
    this.state = 'ready';
    this.clock = 0;
    this.bombs = [];
    this.flying = 0;  // seconds left of a great flight
    this.hot = 0;     // just hurt: a moment's mercy
    this.under = 0;   // seconds spent standing somewhere beneath the road
    this.world.rate = 1;
    this.locate(from.s ?? 0);
    this.arrive();
  }

  // Practise from a flag. Nothing done from here counts for scores or seals.
  startAt(i) { this.reset(); this.practice = true; this.checkpoint = i; this.spawn(); }

  // How far along the course the ball is: the nearest point of the centre line, not far from the last one.
  locate(s) {
    const L = this.level.line, { p } = this.ball; let lo, hi, best = 1e9;
    if (s !== undefined) { lo = L.findIndex((q) => q.s >= s - 8); hi = lo + 14; } else { lo = this.mile - 30; hi = this.mile + 50; }
    for (let i = Math.max(0, lo); i <= Math.min(L.length - 1, hi); i++) { const q = L[i].p, d = (p[0] - q[0]) ** 2 + 2 * (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < best) { best = d; this.mile = i; } }
    this.at = L[this.mile].s;
  }

  // The clock ran out, but not the nerve: back to the last flag with some time in hand.
  carryOn() { this.again++; this.time = this.level.timeLimit; this.spawn(); }

  get score() {
    return Math.max(0, this.count * PEACH + this.gold * GOLD + this.feats * FEAT - this.falls * FALL_COST - this.again * AGAIN_COST + (this.state === 'goal' ? Math.floor(this.time * PER_SECOND) : 0));
  }

  // want = [x, z], the direction and strength the player is leaning, each within the unit circle.
  update(dt, want, events) {
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) { this.acc -= STEP; this.tick(want, events); }
    return this.acc / STEP;
  }

  tick(want, events) {
    const { ball, world, level } = this, dt = STEP;
    this.clock += dt;
    this.prev = [...ball.p];
    const free = this.state === 'play';
    const wx = free ? want[0] : 0, wz = free ? want[1] : 0, f = 1 - Math.exp(-TILT_RATE * dt), hold = this.flying > 0 ? MAX_TILT * 0.2 : MAX_TILT; // little say in the matter while flying
    this.tilt[0] += (wx * hold - this.tilt[0]) * f;
    this.tilt[1] += (wz * hold - this.tilt[1]) * f;

    if (this.state === 'goal') { // lifted through the gate, to hover in triumph
      world.setTime(world.t + dt);
      const g = level.goal, to = [g.p[0], g.p[1] + 3.1 + 0.22 * Math.sin(this.clock * 2.2), g.p[2] - 4], k = 2.8;
      for (let i = 0; i < 3; i++) { ball.v[i] += ((to[i] - ball.p[i]) * k * k - 2 * k * ball.v[i]) * dt; ball.p[i] += ball.v[i] * dt; }
      return;
    }

    const a = Math.hypot(this.tilt[0], this.tilt[1]), s = a > 1e-6 ? (Math.sin(a) / a) * GRAVITY : 0;
    const from = events.length, was = [...ball.v];
    if (this.state === 'ready') { ball.v[0] *= 0.88; ball.v[2] *= 0.88; } // held on the spot until the off, even on a slope
    this.heft = 1; this.push = [0, 0, 0]; this.forces(dt, events); world.hold = this.flows?.held?.f.u ?? null; // what counts as down, where something holds on to the ball
    world.step(ball, [this.tilt[0] * s + this.push[0], -Math.cos(a) * GRAVITY * this.heft + this.push[1], this.tilt[1] * s + this.push[2]], dt, events, Math.hypot(wx, wz) < 0.05);

    if (this.state === 'ready') {
      if (this.clock > 1.5) { this.state = 'play'; events.push({ type: 'go' }); }
      return;
    }
    if (this.state === 'fall') {
      if (this.clock > 1.25) { this.spawn(); events.push({ type: 'respawn' }); }
      return;
    }
    if (this.state !== 'play') return;

    this.time -= dt; this.elapsed += dt;
    this.topSpeed = Math.max(this.topSpeed, Math.hypot(...ball.v));
    if (ball.air === 0) this.footing = ball.p[1] - BALL_R;

    if (++this.beat % 8 === 0 && ball.p[1] > this.footing - 5) this.locate(); // no use asking where on the course it is while it drops into the depths
    const mid = level.line[this.mile].p; // squeezed in under the road, or right into it (`buried`: how far below the line that is, for worlds without dips): there is no way out of there, so call it a fall
    this.under = ball.air === 0 && !level.line[this.mile].open && ball.p[1] < mid[1] - (level.buried && ball.ground && !ball.ground.pose && !ball.ground.give ? level.buried : 0.9) && Math.hypot(ball.p[0] - mid[0], ball.p[2] - mid[2]) < 2.2 ? this.under + dt : 0;
    this.rules(dt, events, from, was);

    this.boosted = Math.max(0, this.boosted - dt);
    if (ball.air === 0 && !this.boosted) for (const { p, dir, r, half, long } of level.boosts) {
      const d = [ball.p[0] - p[0], ball.p[1] - p[1], ball.p[2] - p[2]], on = (a) => Math.abs(d[0] * a[0] + d[1] * a[1] + d[2] * a[2]);
      if (Math.abs(d[1]) > 2 || on(dir) > long || on(r) > half) continue;
      const v = ball.v, along = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2], add = Math.min(BOOST, BOOST_TOP - along);
      if (along < 0.5 || add <= 0) continue; // only when rolling the right way
      for (let i = 0; i < 3; i++) v[i] += dir[i] * add;
      this.boosted = 0.6;
      events.push({ type: 'boost', p: [...ball.p], dir });
    }

    level.peaches.forEach(({ p, gold }, i) => {
      if (this.got[i]) return;
      const r = gold ? 1.15 : 1;
      if ((p[0] - ball.p[0]) ** 2 + (p[1] - ball.p[1]) ** 2 + (p[2] - ball.p[2]) ** 2 > r * r) return;
      this.got[i] = true;
      if (gold) this.gold++; else this.count++;
      events.push({ type: 'peach', gold, p, i });
    });
    if (ball.air === 0) for (let i = this.checkpoint + 1; i < level.checkpoints.length; i++) {
      const { p, yaw, half } = level.checkpoints[i], dx = ball.p[0] - p[0], dz = ball.p[2] - p[2]; if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || Math.abs(ball.p[1] - p[1]) > 2) continue;
      const s = Math.sin(yaw), c = Math.cos(yaw); if (Math.abs(dx * c - dz * s) > half[0] || Math.abs(dx * s + dz * c) > half[1]) continue;
      let bonus = 0; for (let k = this.checkpoint + 1; k <= i; k++) bonus += level.checkpoints[k].bonus;
      this.checkpoint = i; this.time += bonus; events.push({ type: 'checkpoint', i, bonus });
    }
    let sec = level.sections.findIndex((q) => q.inside?.(...ball.p));
    if (sec < 0) level.sections.forEach((q, i) => { if (q.at !== undefined && q.at <= this.at + 0.8) sec = i; });
    if (sec > this.section) { this.section = sec; events.push({ type: 'section', name: level.sections[sec].name }); }

    const g = level.goal;
    if (this.prev[2] > g.p[2] !== ball.p[2] > g.p[2] && Math.hypot(ball.p[0] - g.p[0], ball.p[1] - g.p[1] - g.r + 0.3) < g.r) {
      this.state = 'goal'; this.clock = 0; events.push({ type: 'goal' });
    } else if (this.time <= 0) {
      this.time = 0; this.state = 'timeup'; this.clock = 0; events.push({ type: 'timeup' });
    } else if (ball.p[1] < this.footing - FALL_DEPTH || this.under > 0.8) {
      this.state = 'fall'; this.clock = 0; this.falls++; events.push({ type: 'fall' });
    }
  }

  // Wind across the road, jets of fire, and whatever throws you into the sky.
  weather(dt, events) {
    const { ball, level, world: { t } } = this, { p, v } = ball;
    this.hot -= dt; this.wind = 0;
    for (const w of level.winds) if (this.at > w.at0 + w.a - 1 && this.at < w.at0 + w.b + 1 && ball.air < 0.8) { const k = gust(w, t); this.wind = k; for (let i = 0; i < 3; i++) v[i] += w.dir[i] * w.force * k * dt; }
    if (this.hot <= 0) for (const f of level.flames) {
      if (Math.abs(f.at0 + f.s - this.at) > 5 || !lit(f, t)) continue;
      const d = [p[0] - f.p[0], p[1] - f.p[1], p[2] - f.p[2]], h = d[0] * f.u[0] + d[1] * f.u[1] + d[2] * f.u[2]; if (h < 0 || h > f.h) continue;
      const o = d.map((x, i) => x - f.u[i] * h), r = Math.hypot(...o); if (r > f.r + 0.28) continue;
      const a = r > 0.15 ? o.map((x) => x / r) : f.f.map((x) => -x); // away from the jet
      for (let i = 0; i < 3; i++) v[i] = v[i] * 0.1 + a[i] * 4.6; v[1] += 1.6;
      this.hot = 0.9; this.singed++; events.push({ type: 'burn', p: [...p] }); break;
    }
    if (this.flying > 0) { this.flying -= dt; if (ball.air === 0 && this.aloft > 0.4) { this.flying = 0; events.push({ type: 'land', p: [...p] }); } this.aloft += dt; }
    else for (const g of level.flings) if (ball.air === 0 && Math.hypot(p[0] - g.p[0], p[2] - g.p[2]) < g.r && Math.abs(p[1] - g.p[1]) < 1.5) { for (let i = 0; i < 3; i++) v[i] = g.v[i]; ball.air = 0.01; this.flying = g.T + 1; this.aloft = 0; events.push({ type: 'fling', p: [...p], v: g.v }); }
  }
}

// Follows the racing line. Used by the tests and by the demo behind the title.
export class Bot {
  constructor(level, pace = 1) { this.route = level.route; this.pace = pace; this.go(0, 0); }
  go(i, t) {
    const { p, flip, move } = this.route[i];
    this.i = i;
    this.at = move ? move(t) : flip && flip(t) ? [-p[0], p[1], p[2]] : p;
    this.since = t;
  }
  restart(ball, t) { // rejoin the line at the nearest waypoint
    let best = 1e9, at = 0; const y = ball.p[1] - (ball.ground ? 0 : 4.5); // fresh balls are dropped in from above
    this.route.forEach(({ p }, i) => { const d = Math.hypot(p[0] - ball.p[0], p[2] - ball.p[2], p[1] ? 2 * (p[1] - y) : 0); if (d < best) { best = d; at = i; } });
    this.go(at, t);
  }
  steer(game) {
    const { world: { t } } = game, last = this.route.length - 1, ball = game.flows?.held ? { ...game.ball, ...game.flows.held.as } : game.ball;
    if (t - this.since > (this.route[this.i].stay ?? 5)) this.restart(ball, t); // knocked off the line
    const w = this.route[this.i], hold = w.hop ? game.bounced !== w.hop : w.wait && !w.wait(t, game); // `hop`: stay over it until you have bounced on it
    if (w.move) this.at = w.move(t, ball);
    let dx = this.at[0] - ball.p[0], dz = this.at[2] - ball.p[2];
    const next = (this.route[this.i].side ? this.route[Math.min(this.i + 1, last)] : this.route.find((q, j) => j > this.i && !q.side) ?? this.route[last]).p, px = next[0] - this.at[0], pz = next[2] - this.at[2];
    const passed = -(dx * px + dz * pz) / (Math.hypot(px, pz) || 1) > -(w.r ?? 1.2);
    if ((w.hop || (passed && Math.hypot(dx, dz) < 4 && (!w.here || w.here(ball.p)))) && this.i < last && !hold) { let j = this.i + 1; if (!w.side) while (j < last && this.route[j].side) j++; /* a way round for those who fell off the main one */ this.go(j, t); dx = this.at[0] - ball.p[0]; dz = this.at[2] - ball.p[2]; }
    const d = Math.hypot(dx, dz) || 1, top = this.route[this.i].speed * this.pace; let v = hold ? Math.min(top, d * 1.6) : top;
    for (const b of game.bombs) { // brake short of a firecracker, or hurry past it
      const left = FLIGHT - b.t, ahead = ((b.to[0] - ball.p[0]) * dx + (b.to[2] - ball.p[2]) * dz) / d, there = Math.hypot(ball.v[0], ball.v[2]) * left;
      if (b.t > (this.nerve ?? 0.15) && Math.abs(there - ahead) < BLAST + 0.8) v = there < ahead + 0.3 ? Math.max(0, (ahead - BLAST - 0.9) / Math.max(left, 0.1)) : top * 1.5;
    }
    const c = w.with?.(t, ball).map((v) => v * game.world.rate) ?? [0, 0, 0]; // riding on something: match its speed
    let ax = ((dx / d) * v + c[0] - ball.v[0]) * 0.55, az = ((dz / d) * v + c[2] - ball.v[2]) * 0.55;
    const m = Math.hypot(ax, az);
    if (m > 1) { ax /= m; az /= m; }
    this.still = !hold && game.state === 'play' && Math.hypot(ball.v[0], ball.v[2]) < 0.4 ? (this.still ?? 0) + STEP : 0;
    if (this.still > 1.2) this.dodge = t + 0.6;
    return t < (this.dodge ?? 0) && this.dodge - t < 1 ? [az, -ax] : [ax, az]; // nose against a post: step round it
  }
}
