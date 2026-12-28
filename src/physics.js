// Sphere-vs-triangle physics. No rendering code in here, so it also runs in Node for tests.

export const BALL_R = 0.5;
export const GRAVITY = 22;
export const STEP = 1 / 240;

const CELL = 2;
const key = (ix, iz) => (ix + 4096) * 8192 + (iz + 4096);

// ---------------------------------------------------------------- quaternions
export const quatAxis = (x, y, z, a) => {
  const s = Math.sin(a / 2);
  return [x * s, y * s, z * s, Math.cos(a / 2)];
};
export const quatMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export function quatRotate(q, x, y, z, out) {
  const [qx, qy, qz, qw] = q;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  out[0] = x + qw * tx + qy * tz - qz * ty;
  out[1] = y + qw * ty + qz * tx - qx * tz;
  out[2] = z + qw * tz + qx * ty - qy * tx;
  return out;
}

// ---------------------------------------------------------------- bodies
// A body is a triangle soup. Static bodies have no pose. Moving bodies give pose(t) -> {p, q},
// a pure function of time, so a run is always repeatable. A pose may also give k, how large the body is just then.
// `give` makes a floor that sags while it is stood on: { sag, k, c } is how far, how stiff and how sluggish; with `group` and
// `reach` its neighbours in a row go down with it, less and less with distance, and if their spacing `len` is given they tip to meet each other;
// with `level` they all go down as one.
// `nod` lets it lean towards whatever stands on it, turning about its origin: { per, max, k, c } is how far for each metre off the middle, the most,
// how stiff and how sluggish. With `along` (a direction, [x, z]) it only tips that way and back, like a hinge or a seesaw, and with `rest` it lies tipped by that much while empty.
// `drop` makes it let go: { after, rest, deep } is how long after the first touch, how long it stays away, and how far down it goes before it comes back up.
// `mate` is another floor that rises as this one sinks, like the other pan of a pair of scales.
// `plate` makes it a switch: a function that lists the bodies it sets off. Those have a `cue`: { pose(u), T, stay, gone(u) } is where they are u seconds after
// they were set off, how long that goes on, whether they then stay like that (or go back to waiting), and when nobody should meet them.
// `glide` is a floor that slides along where it is leant on: { L, pose(s), dir(s), per, top, acc, home } is how far it can go, where it is after s metres and which way it
// goes there, how much speed for each metre off the middle, the most, how fast it gets there, and how fast it drifts back to its start when left alone.
// `roam` is how much further a body may wander than its pose says while nobody has set it off.
export class Body {
  constructor({ name, tris, mats, pose = null, bounce = 0.25, kick = 0, sides = 0, grip = 0, core = 0, tag = '', give = null, roam = 0, absent = null }) {
    this.absent = absent; this.away = false; // when it is only on its way back to where it starts, and nobody should meet it
    this.give = give; this.dip = 0; this.tip = 0; this.sinking = 0; this.laden = 0; this.share = 1; this.lean = [0, 0]; this.sway = [0, 0]; this.off = [0, 0]; this.lit = null; // when a floor that lets go was first stood on
    this.run = { s: 0, v: 0, idle: 9 }; // for a floor that slides
    this.core = core;     // for lumps that roll about: a ball whose middle gets this close to theirs is pushed out, never swallowed
    this.mats = mats;     // what each triangle is made of, for sound and dust
    this.name = name;
    this.tag = tag;
    this.tris = Float64Array.from(tris);
    this.pose = pose;
    this.bounce = bounce; // restitution on hard hits
    this.kick = kick;     // minimum speed the ball leaves with (bumpers)
    this.sides = sides;   // only off its sides, below this height: its top is for standing on
    this.grip = grip;     // how strongly a moving surface drags the ball along
    this.now = null;
    this.before = null;
    this.grid = new Map();
    const T = this.tris;
    let reach = 0;
    for (let i = 0; i < T.length; i += 9) {
      const x0 = Math.min(T[i], T[i + 3], T[i + 6]), x1 = Math.max(T[i], T[i + 3], T[i + 6]);
      const z0 = Math.min(T[i + 2], T[i + 5], T[i + 8]), z1 = Math.max(T[i + 2], T[i + 5], T[i + 8]);
      for (let ix = Math.floor(x0 / CELL); ix <= Math.floor(x1 / CELL); ix++)
        for (let iz = Math.floor(z0 / CELL); iz <= Math.floor(z1 / CELL); iz++) {
          const k = key(ix, iz);
          let list = this.grid.get(k);
          if (!list) this.grid.set(k, (list = []));
          list.push(i);
        }
      for (let j = 0; j < 9; j += 3) reach = Math.max(reach, Math.hypot(T[i + j], T[i + j + 1], T[i + j + 2]));
    }
    this.reach = reach;
    if (pose) { // a sphere that holds everywhere it ever goes, so that it can be left alone while the ball is far away
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let most = 1;
      for (let t = 0; t < 60; t += 0.23) { const { p, k = 1 } = pose(t); most = Math.max(most, k); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } }
      this.home = lo.map((v, i) => (v + hi[i]) / 2); this.range = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + reach * most + 1 + roam + (give?.drop?.deep ?? 0) + (give ? Math.abs(give.sag ?? 0) * 2 : 0); if (!Number.isFinite(this.range + this.home[0] + this.home[1] + this.home[2])) throw new Error(`${name} is nowhere at some moment, so nothing could ever touch it`);
    }
  }
}

const cp = [0, 0, 0];
// Closest point on triangle (Ericson, Real-Time Collision Detection 5.1.5)
function closest(T, i, px, py, pz) {
  const ax = T[i], ay = T[i + 1], az = T[i + 2], bx = T[i + 3], by = T[i + 4], bz = T[i + 5], cx = T[i + 6], cy = T[i + 7], cz = T[i + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) { cp[0] = ax; cp[1] = ay; cp[2] = az; return; }
  const bpx = px - bx, bpy = py - by, bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) { cp[0] = bx; cp[1] = by; cp[2] = bz; return; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    cp[0] = ax + v * abx; cp[1] = ay + v * aby; cp[2] = az + v * abz; return;
  }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) { cp[0] = cx; cp[1] = cy; cp[2] = cz; return; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    cp[0] = ax + w * acx; cp[1] = ay + w * acy; cp[2] = az + w * acz; return;
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    cp[0] = bx + w * (cx - bx); cp[1] = by + w * (cy - by); cp[2] = bz + w * (cz - bz); return;
  }
  const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn;
  cp[0] = ax + abx * v + acx * w; cp[1] = ay + aby * v + acy * w; cp[2] = az + abz * v + acz * w;
}

const L = [0, 0, 0], N = [0, 0, 0], A = [0, 0, 0], B = [0, 0, 0];
// Deepest contact of a sphere with one body, or null.
function deepest(body, x, y, z, r, best) {
  let lx = x, ly = y, lz = z, k = 1;
  const at = body.now;
  if (at) {
    const dx = x - at.p[0], dy = y - at.p[1], dz = z - at.p[2];
    k = at.k ?? 1; const far = dx * dx + dy * dy + dz * dz; if (far > (body.reach * k + r) ** 2) return best;
    const q = at.q;
    quatRotate([-q[0], -q[1], -q[2], q[3]], dx, dy, dz, L);
    lx = L[0] / k; ly = L[1] / k; lz = L[2] / k; r /= k; // in the body's own measure
    if (far < (body.core * k) ** 2 && far > 1e-8) { const d = Math.sqrt(far) / k, q = body.core / d; return { body, i: 0, d: (d - body.core) * k, nx: lx / d, ny: ly / d, nz: lz / d, cx: lx * q, cy: ly * q, cz: lz * q }; }
  }
  for (let ix = Math.floor((lx - r) / CELL); ix <= Math.floor((lx + r) / CELL); ix++)
    for (let iz = Math.floor((lz - r) / CELL); iz <= Math.floor((lz + r) / CELL); iz++) {
      const list = body.grid.get(key(ix, iz));
      if (!list) continue;
      for (const i of list) {
        closest(body.tris, i, lx, ly, lz);
        const dx = lx - cp[0], dy = ly - cp[1], dz = lz - cp[2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= r * r || d2 < 1e-12) continue;
        const d = Math.sqrt(d2);
        if (best && d * k >= best.d) continue;
        best = { body, i, d: d * k, nx: dx / d, ny: dy / d, nz: dz / d, cx: cp[0], cy: cp[1], cz: cp[2] };
      }
    }
  return best;
}

// Where something that gives really is: a little lower than its pose says, and tipped towards whichever neighbour is lower.
export const settled = (s, dip, tip, lean) => { let q = tip ? quatMul(s.q, quatAxis(1, 0, 0, tip)) : s.q; const a = lean ? Math.hypot(lean[0], lean[1]) : 0; if (a > 1e-6) q = quatMul(quatAxis(lean[1] / a, 0, -lean[0] / a, a), q); return { ...s, p: [s.p[0], s.p[1] - dip, s.p[2]], q }; };
export class World {
  constructor(bodies) {
    this.bodies = bodies;
    this.near = bodies; // the ones worth checking
    this.look = 0;
    this.t = 0;
    this.rate = 1; // how fast the clock behind the moving pieces runs: 0 stops them all where they are, the ball excepted
    this.gone = new Set(); // bodies smashed or captured, until they are put back
  }

  remove(body) { this.gone.add(body); this.look = 0; }
  restore(body) { if (body) this.gone.delete(body); else this.gone.clear(); this.look = 0; }

  setTime(t, dt = STEP) {
    this.t = t; this.rest();
    for (const b of this.bodies) if (b.pose) { b.now = b.pose(t); b.before = b.pose(t - dt); }
  }

  // Floors that give are level again.
  rest() { for (const b of this.soft ??= this.bodies.filter((q) => q.give)) { b.run = { s: 0, v: 0, idle: 9 }; b.dip = b.tip = b.sinking = b.laden = 0; b.lit = null; const n = b.give.nod; b.lean = n?.rest ? [n.along[0] * n.rest, n.along[1] * n.rest] : [0, 0]; b.sway = [0, 0]; } }
  sag(b, dt) {
    if (b.give.cue) { const c = b.give.cue; b.laden -= dt; dt *= this.rate; if (b.lit !== null && !c.stay && this.t - b.lit > c.T) b.lit = null; const u = b.lit === null ? -1 : this.t - b.lit; b.now = c.pose(Math.max(0, Math.min(c.T, u))); b.before = c.pose(Math.max(0, Math.min(c.T, u) - dt)); b.away = c.gone?.(u) ?? false; return; }
    if (b.give.glide) return this.slide(b, b.give.glide, dt);
    if (b.give.drop) { const was = b.dip; this.letGo(b, b.give.drop); b.away = b.dip > 5; b.now = settled(b.now, b.dip, 0); b.before = settled(b.before, was, 0); return; }
    const { sag = 0, c = 9, nod } = b.give, k = b.laden > 0 ? b.give.k ?? 60 : b.give.up ?? b.give.k ?? 60, was = b.dip, old = b.lean; b.laden -= dt; if (nod) this.nod(b, nod, dt); b.sinking += (k * ((b.laden > 0 ? sag * b.share : 0) - was) - c * b.sinking) * dt; b.dip = was + b.sinking * dt;
    const { group: G, len } = b.give, lean = b.tip; if (len) { const i = G.indexOf(b); b.tip = ((G[i - 1]?.dip ?? 0) - (G[i + 1]?.dip ?? 0)) / (2 * len); }
    b.now = settled(b.now, b.dip, b.tip, b.lean); b.before = settled(b.before, was, lean, old);
  }
  slide(b, { L, pose, dir, per, top, acc = 5, home = 4, wait = 2.5 }, dt) {
    const r = b.run, was = r.s, on = b.laden > 0; b.laden -= dt; r.idle = on ? 0 : r.idle + dt; const d = dir(r.s), want = on ? Math.max(-top * 0.6, Math.min(top, (b.off[0] * d[0] + b.off[1] * d[1]) * per)) : r.idle > wait && r.s < L - 0.1 ? -home : 0;
    r.v += Math.max(-acc * dt, Math.min(acc * dt, want - r.v)); r.s += r.v * dt; if (r.s <= 0 || r.s >= L) { r.s = Math.max(0, Math.min(L, r.s)); r.v = 0; } b.now = pose(r.s); b.before = pose(was);
  }
  // Where a body is just then, whatever sets it going.
  where(b, t) { const g = b.give; if (g?.cue) return g.cue.pose(b.lit === null || (!g.cue.stay && t - b.lit > g.cue.T) ? 0 : Math.max(0, Math.min(g.cue.T, t - b.lit))); return g?.glide ? g.glide.pose(b.run.s) : b.pose(t); }
  strike(b, fresh) { for (const o of b.give.plate()) if (o.lit === null) { o.lit = this.t; this.look = 0; } if (fresh) this.sprung?.(b); }
  letGo(b, { after, rest, deep }) { const u = b.lit === null ? -1 : this.t - b.lit; if (u < 0) { b.dip = 0; return; } const f = u - after, back = 0.7; if (f > rest + back) { b.lit = null; b.dip = 0; } else b.dip = f < 0 ? 0.04 * Math.min(1, u / 0.12) : f < rest ? Math.min(deep, 0.04 + 9 * f * f) : deep * (1 - (f - rest) / back) ** 2; }
  nod(b, { per, max, k = 40, c = 7, along, rest = 0 }, dt) {
    let x = 0, z = 0; if (b.laden > 0) { [x, z] = b.off; if (along) { const d = x * along[0] + z * along[1]; x = along[0] * d; z = along[1] * d; } const a = Math.hypot(x, z) * per, m = a > max ? (per * max) / a : per; x *= m; z *= m; } else if (rest) { x = along[0] * rest; z = along[1] * rest; }
    const s = b.sway = [b.sway[0] + (k * (x - b.lean[0]) - c * b.sway[0]) * dt, b.sway[1] + (k * (z - b.lean[1]) - c * b.sway[1]) * dt]; b.lean = [b.lean[0] + s[0] * dt, b.lean[1] + s[1] * dt];
  }
  press(b, p) { if (b.give.drop) { if (b.lit === null) { b.lit = this.t; this.sprung?.(b); } return; } const { group, reach = 3, mate, plate, glide } = b.give; if (plate) this.strike(b, !(b.laden > 0)); if (glide) { b.off = [p[0] - b.now.p[0], p[2] - b.now.p[2]]; b.laden = 0.35; return; } if (mate) { mate.laden = 0.08; mate.share = -1; } b.off = [p[0] - b.now.p[0], p[2] - b.now.p[2]]; b.laden = 0.08; b.share = 1; if (group) { const j = group.indexOf(b); group.forEach((o, i) => { const s = 1 - Math.abs(i - j) / (reach + 1); if (o !== b && s > 0) { o.laden = 0.08; o.share = s; if (b.give.level) { o.dip = b.dip; o.sinking = b.sinking; } } }); } }

  // Choose the moving bodies within reach of the ball for the next few steps.
  choose(p, v) {
    const far = 3 + Math.hypot(...v) * 0.1;
    this.near = this.bodies.filter((b) => !this.gone.has(b) && (!b.pose || Math.hypot(p[0] - b.home[0], p[1] - b.home[1], p[2] - b.home[2]) < b.range + far));
    this.look = 12;
  }

  // Height of the first surface under a point, used for the landing shadow.
  groundBelow(x, y, z, max = 30) {
    for (let d = 0; d < max; d += 0.4) {
      let hit = null;
      for (const b of this.near) hit = deepest(b, x, y - d, z, 0.42, hit);
      if (hit) return y - d - hit.d * Math.max(hit.ny, 0);
    }
    return null;
  }

  // Advance the ball by dt. g is the gravity vector as seen from the tilted stage.
  step(ball, g, dt, events, coast = false) {
    const p = ball.p, v = ball.v;
    if (this.was !== ball) this.rest();
    if (--this.look <= 0 || this.was !== ball) { this.choose(p, v); this.was = ball; }
    const tick = dt * this.rate; this.t += tick;
    for (const b of this.near) if (b.pose) { b.now = b.pose(this.t); b.before = tick ? b.pose(this.t - tick) : b.now; if (b.absent) b.away = b.absent(this.t); if (b.give) this.sag(b, dt); }
    for (let i = 0; i < 3; i++) { v[i] += g[i] * dt; p[i] += v[i] * dt; }
    ball.air += dt;
    for (let iter = 0; iter < 6; iter++) {
      let c = null;
      for (const b of this.near) if (!b.away) c = deepest(b, p[0], p[1], p[2], BALL_R, c);
      if (!c) break;
      const b = c.body;
      let sx = 0, sy = 0, sz = 0;
      N[0] = c.nx; N[1] = c.ny; N[2] = c.nz;
      if (b.now) {
        quatRotate(b.now.q, c.nx, c.ny, c.nz, N);
        quatRotate(b.now.q, c.cx, c.cy, c.cz, A);
        quatRotate(b.before.q, c.cx, c.cy, c.cz, B);
        const k = b.now.k ?? 1, o = b.before.k ?? 1;
        sx = (A[0] * k + b.now.p[0] - B[0] * o - b.before.p[0]) / dt;
        sy = (A[1] * k + b.now.p[1] - B[1] * o - b.before.p[1]) / dt;
        sz = (A[2] * k + b.now.p[2] - B[2] * o - b.before.p[2]) / dt;
        if (sx * sx + sy * sy + sz * sz > 3600) sx = sy = sz = 0; // it was put back to its start, not moved there
      }
      let [nx, ny, nz] = N, push = BALL_R - c.d + 1e-5;
      if (b.now && ny < 0 && ball.air < 0.2) { // a moving thing may shove the ball along, but never down through the ground it stands on
        const h = Math.hypot(nx, nz), dx = p[0] - b.now.p[0], dz = p[2] - b.now.p[2], d = Math.hypot(dx, dz);
        if (h > 0.2) { nx /= h; nz /= h; push /= h; } else { nx = d > 0.01 ? dx / d : 1; nz = d > 0.01 ? dz / d : 0; push = 0.05; } ny = 0;
      }
      p[0] += nx * push; p[1] += ny * push; p[2] += nz * push;
      let rx = v[0] - sx, ry = v[1] - sy, rz = v[2] - sz;
      const vn = rx * nx + ry * ny + rz * nz;
      if (vn < 0) {
        const hard = -vn > 2.5;
        let out = hard ? -vn * b.bounce : 0;
        const kick = b.sides && (ny > 0.7 || p[1] - ny * BALL_R - b.now.p[1] > b.sides) ? 0 : b.kick;
        if (kick) out = Math.max(out, kick);
        rx += nx * (out - vn); ry += ny * (out - vn); rz += nz * (out - vn);
        if (hard || kick) events.push({ type: 'hit', speed: -vn, body: b, n: [nx, ny, nz], p: [p[0] - nx * BALL_R, p[1] - ny * BALL_R, p[2] - nz * BALL_R] });
      }
      // Rolling drag, applied relative to the surface so moving floors carry the ball.
      const rn = rx * nx + ry * ny + rz * nz;
      const k = Math.exp(-(0.3 + (coast ? 0.5 : 0) + b.grip) * dt);
      const tx = (rx - nx * rn) * k, ty = (ry - ny * rn) * k, tz = (rz - nz * rn) * k;
      v[0] = tx + nx * rn + sx; v[1] = ty + ny * rn + sy; v[2] = tz + nz * rn + sz;
      if (ny > 0.35 || (this.hold && nx * this.hold[0] + ny * this.hold[1] + nz * this.hold[2] > 0.5)) { if (b.give) this.press(b, p); ball.air = 0; ball.ground = b; ball.on = b.mats?.[c.i / 9] ?? b.tag; ball.n = [nx, ny, nz]; }
      // Spin is visual only: roll without slipping, w = n x v / r.
      const w = ball.w, f = Math.min(1, 40 * dt);
      w[0] += ((ny * tz - nz * ty) / BALL_R - w[0]) * f;
      w[1] += ((nz * tx - nx * tz) / BALL_R - w[1]) * f;
      w[2] += ((nx * ty - ny * tx) / BALL_R - w[2]) * f;
    }
    // Integrate orientation.
    const w = ball.w, wl = Math.hypot(w[0], w[1], w[2]);
    if (wl > 1e-6) {
      const q = quatMul(quatAxis(w[0] / wl, w[1] / wl, w[2] / wl, wl * dt), ball.q), n = Math.hypot(...q);
      for (let i = 0; i < 4; i++) ball.q[i] = q[i] / n;
    }
  }
}

export const newBall = (p) => ({ p: [...p], v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], n: [0, 1, 0], air: 0, ground: null, on: null });
