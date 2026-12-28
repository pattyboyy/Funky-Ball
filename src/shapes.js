// Building blocks for the course: a mesh builder, paths, and the shapes swept along them. No rendering in here.

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- mesh builder
export class Builder {
  constructor(group = 'static') { this.group = group; this.parts = []; this.tris = []; this.mats = []; }

  // A rows x cols grid of quads. `out` is a hint for which way the surface faces.
  patch({ mat, rows, cols, at, uv, out, solid = true, draw = true }) {
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
      pos.push(at(i, j));
      uvs.push(...(uv ? uv(i, j) : [j / cols, i / rows]));
    }
    const mi = rows >> 1, mj = cols >> 1, id = (i, j) => i * (cols + 1) + j;
    const a = pos[id(mi, mj)], b = pos[id(mi, mj + 1)], c = pos[id(mi + 1, mj)], d = pos[id(mi + 1, mj + 1)];
    const n = add(cross(sub(c, a), sub(b, a)), cross(sub(d, b), sub(c, d)), 1);
    const o = typeof out === 'function' ? out(mi, mj) : out;
    const flip = dot(cross(sub(c, a), sub(d, a)), o) + dot(n, o) * 1e-6 < 0;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const q = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
      if (flip) q.reverse();
      for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
        const [p0, p1, p2] = t.map((k) => pos[k]), m = cross(sub(p1, p0), sub(p2, p0));
        if (dot(m, m) < 1e-10) continue;
        idx.push(...t);
        if (solid) { this.tris.push(...p0, ...p1, ...p2); this.mats.push(mat); }
      }
    }
    if (draw) this.parts.push({ mat, group: this.group, pos: pos.flat(), uv: uvs, idx });
  }
}

// ---------------------------------------------------------------- paths
// A frame is { p, f, r, u, s }: point, forward, right, up, distance along the path.
export function framesFrom(points, bank = () => 0) {
  const out = [];
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    if (i) s += Math.hypot(...sub(points[i], points[i - 1]));
    const f = norm(sub(b, a)), r0 = norm(cross(f, [0, 1, 0])), u0 = cross(r0, f), k = bank(i);
    out.push({
      p: points[i], f, s,
      r: add(add([0, 0, 0], r0, Math.cos(k)), u0, -Math.sin(k)),
      u: add(add([0, 0, 0], u0, Math.cos(k)), r0, Math.sin(k)),
    });
  }
  return out;
}
export const straight = (x, z0, z1, y, n) => framesFrom(Array.from({ length: n + 1 }, (_, i) => {
  const k = i / n, z = z0 + (z1 - z0) * k;
  return [x, y(k, Math.abs(z - z0)), z];
}));

export function spline(pts, spacing) {
  const P = [add(pts[0], sub(pts[1], pts[0]), -1), ...pts, add(pts.at(-1), sub(pts.at(-1), pts.at(-2)))];
  const fine = [];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 60; k++) {
    const t = k / 60, t2 = t * t, t3 = t2 * t;
    fine.push([0, 1, 2].map((a) => 0.5 * (2 * P[i][a] + (P[i + 1][a] - P[i - 1][a]) * t
      + (2 * P[i - 1][a] - 5 * P[i][a] + 4 * P[i + 1][a] - P[i + 2][a]) * t2
      + (3 * P[i][a] - P[i - 1][a] - 3 * P[i + 1][a] + P[i + 2][a]) * t3)));
  }
  fine.push(pts.at(-1));
  const len = [0];
  for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(...sub(fine[i], fine[i - 1])));
  const n = Math.round(len.at(-1) / spacing), out = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const s = (len.at(-1) * i) / n;
    while (k < len.length - 2 && len[k + 1] < s) k++;
    out.push(add(fine[k], sub(fine[k + 1], fine[k]), (s - len[k]) / (len[k + 1] - len[k])));
  }
  return out;
}

// The piece of a path that distance s falls in. Points are nearly even, so the first guess is close.
export function indexAt(frames, s) {
  const n = frames.length - 2; let i = clamp(Math.floor((s / frames[n + 1].s) * (n + 1)) || 0, 0, n);
  while (i < n && frames[i + 1].s < s) i++;
  while (i > 0 && frames[i].s > s) i--;
  return i;
}
// Point at distance s along a path, x to the right, lifted off the surface. The sideways and upward directions are blended from one point to the next:
// taken from the nearer one, whatever rolls along beside the middle of a bend would jerk at every point, and throw whoever it touches.
export function onPath(frames, s, x = 0, lift = 0) {
  const i = indexAt(frames, s);
  const a = frames[i], b = frames[i + 1], k = clamp((s - a.s) / (b.s - a.s), 0, 1);
  const out = add(a.p, sub(b.p, a.p), k); if (x || lift) for (let j = 0; j < 3; j++) out[j] += (a.r[j] + (b.r[j] - a.r[j]) * k) * x + (a.u[j] + (b.u[j] - a.u[j]) * k) * lift; return out;
}

// ---------------------------------------------------------------- shapes
const TILE = 3; // world units per texture repeat

// A slab swept along a path: patterned top, inlaid border, gold lip, lacquer sides.
export function slab(B, frames, { w, thick = 0.7, mat = 'tile', side = 'lacquer', border = 0.32, ends = true, lip = 0.16, edge = 'border', map, cols = 1 }) { // `cols`: more of them for a road that twists, or every piece of it would have a crease down the middle
  const n = frames.length - 1, h = w / 2;
  const P = (i, x, y) => add(add(frames[i].p, frames[i].r, x), frames[i].u, y);
  const top = (m, x0, x1, cols, scale) => B.patch({
    mat: m, rows: n, cols, at: (i, j) => P(i, x0 + ((x1 - x0) * j) / cols, 0),
    uv: map && m === mat ? (i, j) => map(j / cols, frames[i].s) : (i, j) => [(x0 + ((x1 - x0) * j) / cols) / scale, frames[i].s / scale], out: frames[n >> 1].u,
  });
  top(mat, -h + border, h - border, cols, TILE);
  top(edge, -h, -h + border, 1, 1);
  top(edge, h - border, h, 1, 1);
  for (const x of [-h, h]) for (const [m, y0, y1] of [['gold', 0, -lip], [side, -lip, -thick]])
    B.patch({ mat: m, rows: n, cols: 1, at: (i, j) => P(i, x, j ? y1 : y0), uv: (i, j) => [frames[i].s / 2, j], out: add([0, 0, 0], frames[n >> 1].r, x) });
  B.patch({ mat: side, rows: n, cols: 1, at: (i, j) => P(i, j ? h : -h, -thick), out: add([0, 0, 0], frames[n >> 1].u, -1) });
  if (ends) for (const e of [0, n]) for (const [m, y0, y1] of [['gold', 0, -lip], [side, -lip, -thick]])
    B.patch({ mat: m, rows: 1, cols: 1, at: (i, j) => P(e, j ? h : -h, i ? y1 : y0), uv: (i, j) => [(j * w) / 2, i], out: add([0, 0, 0], frames[e].f, e ? 1 : -1) });
}

// Low solid wall along a path at sideways offset x.
export function kerb(B, frames, x, { h = 0.35, t = 0.3, mat = 'lacquer', draw = true }) {
  const n = frames.length - 1, P = (i, dx, y) => add(add(frames[i].p, frames[i].r, x + dx), frames[i].u, y);
  const o = { rows: n, cols: 1, draw, uv: (i, j) => [frames[i].s / 2, j] }, m = frames[n >> 1];
  B.patch({ ...o, mat: 'gilt', at: (i, j) => P(i, j ? t / 2 : -t / 2, h), out: m.u });
  for (const k of [-1, 1]) B.patch({ ...o, mat, at: (i, j) => P(i, (k * t) / 2, j ? h : 0), out: add([0, 0, 0], m.r, k) });
  for (const e of [0, n]) B.patch({ ...o, rows: 1, uv: undefined, mat, at: (i, j) => P(e, j ? t / 2 : -t / 2, i ? h : 0), out: add([0, 0, 0], frames[e].f, e ? 1 : -1) });
}

export function lathe(B, { mat, profile, segs = 28, uv, solid = true, draw = true, at = [0, 0, 0], out, turn = (q) => q }) {
  B.patch({
    mat, solid, draw, rows: profile.length - 1, cols: segs, uv,
    at: (i, j) => { const a = (j / segs) * Math.PI * 2, [r, y] = profile[i]; return add(at, turn([r * Math.cos(a), y, r * Math.sin(a)])); },
    out: out ?? ((i, j) => { const a = ((j + 0.5) / segs) * Math.PI * 2; return turn([Math.cos(a), 0, Math.sin(a)]); }),
  });
}


// ---------------------------------------------------------------- laying out a long course
// A cursor walks through the world: it knows where it is and which way it faces (positive yaw turns left).
export class Cursor {
  constructor(p, yaw = 0) { this.p = [...p]; this.yaw = yaw; }
  // From "right, up, forward" as seen by the cursor to the world.
  at(x, y, ahead) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.p[0] + x * c - ahead * s, this.p[1] + y, this.p[2] - x * s - ahead * c]; }
  // The same, but fixed to where the cursor stands now: spot(x, y, ahead), with spot.f forward and spot.r right.
  spot() { const o = new Cursor(this.p, this.yaw), w = (x, y, ahead) => o.at(x, y, ahead); w.f = [-Math.sin(o.yaw), 0, -Math.cos(o.yaw)]; w.r = [Math.cos(o.yaw), 0, -Math.sin(o.yaw)]; return w; }
  move(x, y, ahead) { this.p = this.at(x, y, ahead); return this; }
  // Lay a path of legs, each [length, degrees turned to the left, rise], with the joins eased; ends up at its far end.
  go(legs, { gap = 0.8, soft = 9, lean = 0, most = 0.45 } = {}) {
    const turn = [], rise = [];
    for (const [len, deg, dy] of legs) { const n = Math.max(1, Math.round(len / gap)); for (let i = 0; i < n; i++) { turn.push((deg * Math.PI) / 180 / n); rise.push(dy / n); } }
    const w = Math.round(soft / gap / 2), ease = (a) => a.map((_, i) => { let s = 0; for (let k = -w; k <= w; k++) s += a[i + k] ?? 0; return s / (2 * w + 1); });
    const T = ease(turn), R = ease(rise), pts = [[...this.p]]; let [x, y, z] = this.p, yaw = this.yaw;
    T.forEach((t, i) => { yaw += t / 2; x -= Math.sin(yaw) * gap; z -= Math.cos(yaw) * gap; y += R[i]; yaw += t / 2; pts.push([x, y, z]); });
    this.p = [x, y, z]; this.yaw = yaw;
    const L = ease(T);
    return framesFrom(pts, (i) => clamp((-(L[Math.min(i, L.length - 1)]) / gap) * lean, -most, most));
  }
}
export const yawOf = (f) => Math.atan2(-f[0], -f[2]);

// A ribbon whose edges curl up. `rise(u, s)` is the height of the surface at u, from -1 to 1 across. Its half width W may change along the way.
export function ribbon(B, frames, { W: wide, mat, rise, cols = 14, map, rim = 'gold', skin = 'under', thick = 0.35, ends = [true, true] }) {
  const n = frames.length - 1, P = (i, x, y) => add(add(frames[i].p, frames[i].r, x), frames[i].u, y), m = frames[n >> 1], W = typeof wide === 'function' ? wide : () => wide;
  B.patch({ mat, rows: n, cols, at: (i, j) => { const u = -1 + (2 * j) / cols; return P(i, u * W(frames[i].s), rise(u, frames[i].s)); }, uv: (i, j) => map(j / cols, frames[i].s), out: m.u });
  for (const k of [-1, 1]) B.patch({ mat: rim, rows: n, cols: 2, at: (i, j) => P(i, k * (W(frames[i].s) + [0, 0.22, 0.22][j]), rise(k, frames[i].s) - [0, 0.02, thick][j]), uv: (i, j) => [j, frames[i].s / 2], out: add([0, 0, 0], m.r, k) });
  B.patch({ mat: skin, rows: n, cols: 8, at: (i, j) => { const u = -1 + j / 4; return P(i, u * (W(frames[i].s) + 0.22), rise(u, frames[i].s) - thick); }, uv: (i, j) => [j / 8, frames[i].s / 6], out: add([0, 0, 0], m.u, -1) });
  for (const e of [0, n]) if (ends[e ? 1 : 0]) B.patch({ mat: rim, rows: 1, cols, at: (i, j) => { const u = -1 + (2 * j) / cols; return P(e, u * W(frames[e].s), rise(u, frames[e].s) - i * thick); }, out: add([0, 0, 0], frames[e].f, e ? 1 : -1) });
}
