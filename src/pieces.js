// A growing box of course pieces beyond plain roads. Each world adds the ones its theme calls for, and later worlds may borrow them.
// Pure geometry and motion: every moving piece is a function of time, so runs can be repeated exactly.
import { quatAxis, quatMul } from './physics.js';
import { add, clamp, onPath, indexAt, kerb, lathe, framesFrom, ribbon, slab as slabOf, smooth, yawOf } from './shapes.js';

export const TAU = Math.PI * 2, STILL = [0, 0, 0, 1];
export const mod = (a, n) => ((a % n) + n) % n;

// The same path, moved sideways: for roads that split into lanes.
export const shift = (fr, x) => fr.map((f) => ({ ...f, p: add(f.p, f.r, x) }));
// The part of a path between two distances.
export const stretch = (fr, a, b) => fr.slice(indexAt(fr, a), indexAt(fr, b) + 2);
export const frameAt = (fr, s) => fr[indexAt(fr, s)];
// The same, cut at exactly those places: for floors that have to meet something else without a gap.
export const cutOut = (fr, a, b) => [between(fr, a), ...fr.filter((f) => f.s > a + 0.05 && f.s < b - 0.05), between(fr, b)];

// A round floor. `profile` is [radius, height] from the middle out; the picture is laid flat across it.
export function disc(B, { at = [0, 0, 0], profile, mat, rim = 'gold', skin = 'under', segs = 48, thick = 0.5, taper = 0.3 }) {
  const R = profile.at(-1)[0], y = profile.at(-1)[1];
  lathe(B, { mat, at, segs, profile, out: [0, 1, 0], uv: (i, j) => { const k = (profile[i][0] / R) * 0.5, q = (j / segs) * TAU; return [0.5 + k * Math.cos(q), 0.5 + k * Math.sin(q)]; } });
  lathe(B, { mat: rim, at, segs, profile: [[R, y], [R + 0.05, y - 0.08], [R, y - 0.18]] });
  if (skin) lathe(B, { mat: skin, at, segs, profile: [[R, y - 0.18], [R - taper, y - thick], [R * 0.4, -thick - 0.25]] });
}

// A road with round holes in it. `hole(row, col)` gives a radius, or 0 for solid ground.
export function holed(B, fr, { w, cols, rowLen, hole, mat, wall = mat, side = 'under', thick = 1.2, tile = 3 }) {
  const L = fr.at(-1).s, rows = Math.round(L / rowLen), len = L / rows, cw = w / cols, up = fr[fr.length >> 1].u, P = (x, s, y = 0) => onPath(fr, clamp(s, 0, L - 1e-4), x, y), found = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x0 = -w / 2 + (c + 0.5) * cw, s0 = (r + 0.5) * len, R = hole(r, c);
    if (!R) { B.patch({ mat, rows: 3, cols: 1, at: (i, j) => P(x0 + (j - 0.5) * cw, s0 + (i / 3 - 0.5) * len), uv: (i, j) => [(x0 + (j - 0.5) * cw) / tile, (s0 + (i / 3 - 0.5) * len) / tile], out: up }); continue; }
    found.push({ p: P(x0, s0), r: R, s: s0, x: x0, row: r, col: c });
    const n = 32, edge = (j) => { const k = mod(j, n) / 8, q = Math.floor(k), f = (k - q) * 2 - 1; return [[f, -1], [1, f], [-f, 1], [-1, -f]][q]; }; // walk round the square
    const at = (i, j, y = 0) => { const [ex, es] = edge(j), l = Math.hypot(ex * cw, es * len), k = i / 2; return [x0 + (R * ex * cw / l) * (1 - k) + (ex * cw / 2) * k, s0 + (R * es * len / l) * (1 - k) + (es * len / 2) * k, y]; };
    B.patch({ mat, rows: 2, cols: n, at: (i, j) => P(...at(i, j)), uv: (i, j) => { const [x, s] = at(i, j); return [x / tile, s / tile]; }, out: up });
    B.patch({ mat: wall, rows: 1, cols: n, at: (i, j) => P(...at(0, j, -i * thick)), uv: (i, j) => [j / 8, i * 0.4], out: (i, j) => { const [ex, es] = edge(j + 0.5), f = frameAt(fr, s0); return add(add([0, 0, 0], f.r, -ex), f.f, -es); } });
  }
  for (const k of [-1, 1]) B.patch({ mat: side, rows: fr.length - 1, cols: 1, at: (i, j) => onPath(fr, fr[i].s, (k * w) / 2, -j * thick), out: add([0, 0, 0], fr[fr.length >> 1].r, k) });
  B.patch({ mat: side, rows: fr.length - 1, cols: 1, solid: false, at: (i, j) => onPath(fr, fr[i].s, (j - 0.5) * w, -thick), out: add([0, 0, 0], up, -1) });
  for (const [e, k] of [[0, -1], [L, 1]]) B.patch({ mat: side, rows: 1, cols: 1, at: (i, j) => onPath(fr, e, (j - 0.5) * w, -i * thick), out: add([0, 0, 0], frameAt(fr, e).f, k) });
  return found;
}

// A tunnel that turns about its own length, lying along -z from its origin. `open(k, j)` leaves out panel j of ring k.
export function barrel(B, { R, len, rings = 4, staves = 12, open = () => false, mat, mat2 = mat, skin = 'under', rim = 'gold', thick = 0.22 }) {
  const P = (r, a, z) => [r * Math.sin(a), -r * Math.cos(a), -z], S = 3;
  for (let k = 0; k < rings; k++) for (let j = 0; j < staves; j++) {
    if (open(k, j)) continue;
    const a0 = (j / staves) * TAU, da = TAU / staves, z0 = (k / rings) * len, dz = len / rings, am = a0 + da / 2, into = [-Math.sin(am), Math.cos(am), 0];
    B.patch({ mat: (j + k) % 2 ? mat : mat2, rows: 1, cols: S, at: (i, q) => P(R, a0 + (q / S) * da, z0 + i * dz), uv: (i, q) => [q / S, i * 1.5], out: into });
    B.patch({ mat: skin, rows: 1, cols: S, solid: false, at: (i, q) => P(R + thick, a0 + (q / S) * da, z0 + i * dz), out: into.map((v) => -v) });
    for (const [on, z, d] of [[k === 0 || open(k - 1, j), z0, 1], [k === rings - 1 || open(k + 1, j), z0 + dz, -1]]) if (on) B.patch({ mat: rim, rows: 1, cols: S, at: (i, q) => P(R + i * thick, a0 + (q / S) * da, z), out: [0, 0, d] });
    for (const [n, a, d] of [[mod(j - 1, staves), a0, -1], [mod(j + 1, staves), a0 + da, 1]]) if (open(k, n)) B.patch({ mat: rim, rows: 1, cols: 1, at: (i, q) => P(R + i * thick, a, z0 + q * dz), out: [d * Math.cos(a), d * Math.sin(a), 0] });
  }
}
// The lower part of a pipe, standing still: a place to rest between turning barrels.
export function gutter(B, fr, { R, spread = 1.2, mat, skin = 'under', rim = 'gold', thick = 0.22, cols = 12 }) {
  const n = fr.length - 1, P = (i, j, r) => { const a = -spread + (2 * spread * j) / cols; return add(add(fr[i].p, fr[i].r, r * Math.sin(a)), fr[i].u, R - r * Math.cos(a)); }, u = fr[n >> 1].u;
  B.patch({ mat, rows: n, cols, at: (i, j) => P(i, j, R), uv: (i, j) => [j / 3, fr[i].s / 3], out: u }); B.patch({ mat: skin, rows: n, cols, at: (i, j) => P(i, j, R + thick), out: u.map((v) => -v) });
  for (const [e, k] of [[0, -1], [n, 1]]) B.patch({ mat: rim, rows: 1, cols, at: (i, j) => P(e, j, R + i * thick), out: fr[e].f.map((v) => v * k) });
  for (const [e, k] of [[0, -1], [cols, 1]]) B.patch({ mat: rim, rows: n, cols: 1, at: (i, j) => P(i, e, R + j * thick), out: add([0, 0, 0], add([0, 0, 0], fr[n >> 1].r, k), 1) });
}

// A gravity well. Its slope is k/r, so one speed, the square root of g times k, circles it at any distance.
export const wellDepth = (r, R, k) => k * Math.log(r / R);
export function well(B, { at, R, r0, k, mat, rim = 'gold', segs = 72, rows = 26, wall = 1.1 }) {
  const prof = Array.from({ length: rows + 1 }, (_, i) => { const r = r0 * (R / r0) ** (i / rows); return [r, wellDepth(r, R, k)]; });
  lathe(B, { mat, at, segs, profile: prof, out: [0, 1, 0], uv: (i, j) => [j / segs, i / rows] });
  lathe(B, { mat: rim, at, segs, profile: [[R, 0], [R + 0.12, wall]], out: (i, j) => { const a = ((j + 0.5) / segs) * TAU; return [-Math.cos(a), 0.1, -Math.sin(a)]; } });
  lathe(B, { mat: rim, at, segs, profile: [[R + 0.12, wall], [R + 0.5, wall]], out: [0, 1, 0] }); lathe(B, { mat: rim, at, segs, profile: [[R + 0.5, wall], [R + 0.3, -0.5]] });
}

// A bar on a hinge: `len` along +x (or -x for side 1), swinging forward from straight across. Angles in radians, measured forward.
export function gate(K, name, fr, s, { side = -1, x, len, from = 0.15, to = 1.6, w = 1.3, off = 0, h = 0.72, t = 0.16, mat = 'fence', y = 0.12, bounce = 0.3, tag = 'gate' }) {
  const f = frameAt(fr, s), p = onPath(fr, s, x), yaw = yawOf(f.f), ang = (time) => (from + to) / 2 + ((to - from) / 2) * Math.sin(w * time + off);
  return K.moving(name, tag, { bounce, pose: (time) => ({ p, q: quatAxis(0, 1, 0, yaw - side * ang(time)) }) }, (B) => kerb(B, framesFrom([[0, y, 0], [-side * len, y, 0]]), 0, { h, t, mat }));
}

// Something that goes to and fro across the road, turning as it rolls.
export function roller(K, name, tag, fr, s, { R, reach, P, off = 0, kick = 3, bounce = 0.6, make }) {
  const f = frameAt(fr, s), yaw = yawOf(f.f), x = (t) => reach * (2 / Math.PI) * Math.asin(0.985 * Math.sin((t / P) * TAU + off));
  K.moving(name, tag, { bounce, kick, core: R * 0.8, pose: (t) => ({ p: onPath(fr, s, x(t), R), q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(0, 0, 1, -x(t) / R)) }) }, make);
  return { name, s, x, R, yaw };
}

// Ferries on a loop: wait at the dock, ride the path, wait at the far end, and slip back underneath. `where(i, t)` tells what ferry i is doing.
export function ferries(K, tag, fr, { n, ride: time, hold = 2.2, rest = 1.8, back = 1.6, y = 0, dip = 30, soft = 0.14, face = false, opts = {}, make }) { // `face`: they turn the way they go
  const L = fr.at(-1).s, T = hold + time + rest + back, a = soft, ease = (k) => { const v = 1 / (1 - a); return k < a ? (0.5 * v * k * k) / a : k > 1 - a ? 1 - (0.5 * v * (1 - k) ** 2) / a : v * (k - a / 2); };
  const where = (i, t) => { const u = mod(t + (i / n) * T, T); return u < hold ? { s: 0, dock: hold - u } : u < hold + time ? { s: L * ease((u - hold) / time) } : u < T - back ? { s: L, done: T - back - u } : { s: 0, under: (u - T + back) / back }; };
  const pos = (i, t) => { const w = where(i, t); if (w.under === undefined) return onPath(fr, w.s, 0, y); const A = onPath(fr, L, 0, y), B = onPath(fr, 0, 0, y), k = w.under; return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k - dip * Math.max(0, Math.sin(Math.PI * k)) ** 0.6, A[2] + (B[2] - A[2]) * k]; };
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { ...opts, absent: (t) => where(i, t).under !== undefined, pose: (t) => ({ p: pos(i, t), q: face ? quatAxis(0, 1, 0, ride(fr, where(i, t).s).yaw) : STILL }) }, (B) => make(B, i));
  return { fr, n, T, where, pos, pose: (i, t) => ({ p: pos(i, t), q: face ? quatAxis(0, 1, 0, ride(fr, where(i, t).s).yaw) : STILL }) };
}

// Things shot across the road: visible for `on` seconds out of every P, crossing from one side to the other.
export function bolts(K, tag, fr, list, { P, on, reach, y = 0.55, make, opts = {} }) {
  return list.map(({ s, side, off }, i) => {
    const f = frameAt(fr, s), yaw = yawOf(f.f), away = add(onPath(fr, s), [0, -40, 0]), at = (t) => { const u = mod(t + off, P); return u < on ? side * reach * (1 - (2 * u) / on) : null; };
    K.moving(`${tag}${i}`, tag, { ...opts, pose: (t) => { const x = at(t); return { p: x === null ? away : onPath(fr, s, x, y), q: quatAxis(0, 1, 0, yaw) }; } }, make);
    return { s, side, off, at, P, on, soon: (t) => { const u = P - mod(t + off, P); return u < 0.7 ? 1 - u / 0.7 : 0; }, from: onPath(fr, s, side * reach, y) };
  });
}

// Two leaves that slide shut but always leave a slit a ball can just get through.
export function slidingDoors(K, name, fr, s, { w, slit = 1.3, P = 4, off = 0, drift = 0, h = 2.4, t = 0.5, mat = 'fence' }) {
  const yaw = yawOf(frameAt(fr, s).f), gap = (time) => slit + (w * 0.72 - slit) * (0.5 + 0.5 * Math.tanh(2.4 * Math.sin((time / P) * TAU + off)) / Math.tanh(2.4)), mid = (time) => drift * Math.sin((time / P) * Math.PI + off);
  for (const k of [-1, 1]) K.moving(`${name}${k < 0 ? 'l' : 'r'}`, 'door', { bounce: 0.2, pose: (time) => ({ p: onPath(fr, s, mid(time) + (k * gap(time)) / 2), q: quatAxis(0, 1, 0, yaw) }) }, (B) => kerb(B, framesFrom([[0, 0.03, 0], [k * w * 0.62, 0.03, 0]]), 0, { h, t, mat }));
  return { s, gap, mid };
}

// A plate that rocks: it leans by `lean` radians, back and forth, and the way it leans creeps round.
export const rocking = (c, { lean, w, turn = 0.35, off = 0 }) => (t) => { const a = turn * t + off; return { p: c, q: quatAxis(Math.cos(a), 0, Math.sin(a), lean * Math.sin(w * t + off * 2)) }; };
// A plate that wobbles like a coin settling, while it spins.
export const wobbling = (c, { lean, w, spin = 0, off = 0 }) => (t) => { const a = w * t + off; return { p: c, q: quatMul(quatAxis(Math.cos(a), 0, Math.sin(a), lean), quatAxis(0, 1, 0, spin * t)) }; };

// ---- Added for world 3, the knitted Arctic ----
const UP = [0, 1, 0], scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k], ease01 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// Two rods side by side. The ball rides in the groove between them and stays there, unless a bend is taken too fast.
export function rods(B, path, { half = 0.42, r = 0.18, mat, sides = 8, low = 0.04, sink = 1.6, deep = 0.36 }) {
  const more = (f, k) => [0.35, 0.7, 1].map((q) => ({ ...f, p: add(f.p, f.f, k * q * sink), s: f.s + k * q * sink })), fr = [...more(path[0], -1).reverse(), ...path, ...more(path.at(-1), 1)].map((f) => ({ ...f, s: f.s + sink }));
  const n = fr.length - 1, L = fr[n].s, y = (s) => -low - deep * (1 - ease01(Math.min(s, L - s) / sink)); // the ends dive under the floor, so nothing sticks out to trip on
  for (const k of [-1, 1]) B.patch({ mat, rows: n, cols: sides, at: (i, j) => { const a = (j / sides) * TAU; return add(add(fr[i].p, fr[i].r, k * half + r * Math.cos(a)), fr[i].u, y(fr[i].s) + r * Math.sin(a)); }, uv: (i, j) => [j / sides, fr[i].s / 1.2], out: (i, j) => { const a = ((j + 0.5) / sides) * TAU; return add(scale(fr[i].r, Math.cos(a)), fr[i].u, Math.sin(a)); } });
}

// The frames of a loop-the-loop that starts and ends at the same spot, `aside` metres apart so that it does not run into itself.
export function loopFrames(o, { R, aside, n = 64 }) {
  const out = []; let s = 0;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, p = add(add(add(o.p, o.f, R * Math.sin(a)), UP, R * (1 - Math.cos(a))), o.r, aside * ease01(i / n));
    if (i) s += Math.hypot(...p.map((v, k) => v - out[i - 1].p[k]));
    out.push({ p, s, a, f: add(scale(o.f, Math.cos(a)), UP, Math.sin(a)), u: add(scale(UP, Math.cos(a)), o.f, -Math.sin(a)), r: o.r });
  }
  return out;
}
// A plain band along any frames, however steep: smooth where the ball rolls (`fine`), lighter where it is only looked at.
export function band(B, fr, { w, thick = 0.3, mat, side, edge = side, border = 0.18, fine = fr, tile = 3 }) {
  const h = w / 2, P = (f, x, y) => add(add(f.p, f.r, x), f.u, y), sheet = (F, m, x0, y0, x1, y1, out, o = {}) => B.patch({ mat: m, rows: F.length - 1, cols: 1, at: (i, j) => P(F[i], j ? x1 : x0, j ? y1 : y0), uv: (i, j) => [(j ? x1 : x0) / tile, F[i].s / tile], out: (i) => out(F[i]), ...o });
  sheet(fine, mat, -h, 0, h, 0, (f) => f.u, { draw: false });
  sheet(fr, mat, -h + border, 0, h - border, 0, (f) => f.u, { solid: false }); for (const k of [-1, 1]) { sheet(fr, edge, k * h, 0, k * (h - border), 0, (f) => f.u, { solid: false, uv: (i, j) => [j, fr[i].s] }); sheet(fr, side, k * h, 0, k * h, -thick, (f) => scale(f.r, k), { uv: (i, j) => [j, fr[i].s] }); }
  sheet(fr, side, -h, -thick, h, -thick, (f) => scale(f.u, -1));
}

// A big button: flat in the middle, a raised rim, and two or four holes a ball can drop through.
export function button(B, { R, holes = 4, from = 1.45, r = 0.82, lip = 0.3, thick = 0.55, mat, rim = mat, skin = mat }) {
  const rb = 2.75, half = Math.PI / holes, uv = (x, z) => [0.5 + x / (2 * R), 0.5 + z / (2 * R)];
  for (let h = 0; h < holes; h++) {
    const a = (h / holes) * TAU, c = [from * Math.cos(a), from * Math.sin(a)], turn = (x, z) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
    const reach = (q) => { const dx = Math.cos(q), dz = Math.sin(q), b = from * dx, far = -b + Math.sqrt(b * b - from * from + rb * rb); let d = far; if (half < Math.PI / 2 - 1e-6) for (const k of [-1, 1]) { const nx = Math.sin(half), nz = -k * Math.cos(half), v = dx * nx + dz * nz; if (v < -1e-9) d = Math.min(d, (from * nx) / -v); } else if (dx < -1e-9) d = Math.min(d, from / -dx); return d; };
    const corner = half < Math.PI / 2 - 1e-6 ? [Math.atan2(rb * Math.sin(half), rb * Math.cos(half) - from), Math.atan2(-rb * Math.sin(half), rb * Math.cos(half) - from), Math.PI] : [Math.atan2(rb, -from), Math.atan2(-rb, -from), Math.PI], dirs = [...Array.from({ length: 28 }, (_, i) => -Math.PI + 0.001 + (i / 28) * TAU), ...corner].map((q) => mod(q, TAU)).sort((x, y) => x - y); dirs.push(dirs[0] + TAU);
    const at = (i, j) => { const q = dirs[j], d = r + (reach(q) - r) * (i / 2), [x, z] = turn(d * Math.cos(q), d * Math.sin(q)); return [c[0] + x, c[1] + z]; };
    B.patch({ mat, rows: 2, cols: dirs.length - 1, at: (i, j) => { const [x, z] = at(i, j); return [x, 0, z]; }, uv: (i, j) => uv(...at(i, j)), out: UP });
    B.patch({ mat: rim, rows: 1, cols: 24, at: (i, j) => { const q = (j / 24) * TAU, [x, z] = turn(r * Math.cos(q), r * Math.sin(q)); return [c[0] + x, -i * thick, c[1] + z]; }, out: (i, j) => { const q = ((j + 0.5) / 24) * TAU, [x, z] = turn(Math.cos(q), Math.sin(q)); return [-x, 0, -z]; } });
  }
  lathe(B, { mat, segs: 56, out: UP, profile: [[rb - 0.08, -0.004], [R - 1.5, 0], [R - 0.9, lip * 0.5], [R - 0.4, lip * 0.95], [R - 0.12, lip]], uv: (i, j) => { const k = [rb - 0.08, R - 1.5, R - 0.9, R - 0.4, R - 0.12][i], q = (j / 56) * TAU; return uv(k * Math.cos(q), k * Math.sin(q)); } });
  lathe(B, { mat: rim, segs: 56, profile: [[R - 0.12, lip], [R, lip - 0.12], [R - 0.05, -0.2], [R - 0.5, -thick]] }); lathe(B, { mat: skin, segs: 40, profile: [[R - 0.5, -thick], [rb * 0.9, -thick]], out: [0, -1, 0] });
}

// A zip: two rows of teeth that a slider pulls shut on its way out, and open again on its way back. Behind the slider there is a road.
export function zip(K, name, fr, { w, pitch = 1.3, v = 6, back = 11, hold = 1, rest = 1, wide = 2.5, off = 0, skip = () => 0, make, slider }) {
  const L = fr.at(-1).s, n = Math.floor(L / pitch), len = L / n, T = L / v + hold + L / back + rest;
  const S = (t) => { const u = mod(t + off, T); return u < rest ? 0 : u < rest + L / v ? (u - rest) * v : u < T - L / back ? L : L - (u - T + L / back) * back; }, open = (s, t) => ease01((s - S(t)) / 2.4 + 0.15);
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const s = (i + 0.5) * len; if (skip(s) === k) continue; const f = frameAt(fr, s), q = quatAxis(0, 1, 0, yawOf(f.f)); K.moving(`${name}${k < 0 ? 'l' : 'r'}${i}`, 'tooth', { pose: (t) => ({ p: onPath(fr, s, k * (w / 4 + wide * open(s, t))), q }), grip: 0.1 }, (B) => make(B, k, len)).side = k; }
  K.moving(`${name}pull`, 'slider', { bounce: 0.1, pose: (t) => { const s = S(t); return { p: onPath(fr, Math.min(s, L - 0.05), 0, 2.7 * ease01((s - L + 3) / 3)), q: quatAxis(0, 1, 0, yawOf(frameAt(fr, s).f)) }; } }, slider);
  return { fr, w, L, T, S, open, off, going: (t) => { const u = mod(t + off, T); return u > rest && u < rest + L / v ? u - rest : -1; } };
}

// A tray hung on ropes, swinging along the road. Whatever stands on it stays put, however far it swings.
export function swing(K, name, tag, { pivot, f, face = f, L, A, off, opts = {}, make }) { // swings along f, and is built facing `face`
  const r = [-f[2], 0, f[0]], yaw = yawOf(face), w = Math.sqrt(22 / L), ang = (t) => A * Math.sin(w * t + off), at = (t) => { const a = ang(t); return add(add(pivot, f, L * Math.sin(a)), UP, -L * Math.cos(a)); };
  K.moving(name, tag, { grip: 0.7, bounce: 0.05, ...opts, pose: (t) => ({ p: at(t), q: quatMul(quatAxis(r[0], r[1], r[2], ang(t)), quatAxis(0, 1, 0, yaw)) }) }, make);
  return { pivot, L, A, w, off, at, ang, name };
}

// Something heavy that stabs straight down, waits a moment, and goes up again. `down` says how far down it is, from 0 to 1.
export function stab(K, name, tag, p, { P, off = 0, on = 0.4, high = 3.4, fall = 0.14, opts = {}, make }) {
  const down = (t) => { const u = mod(t + off, P); return u < fall ? ease01(u / fall) : u < fall + on ? 1 : 1 - ease01((u - fall - on) / 0.4); };
  K.moving(name, tag, { ...opts, pose: (t) => ({ p: [p[0], p[1] + high * (1 - down(t)), p[2]], q: STILL }) }, make);
  return { p, P, off, on, down, clear: (t, d = 0.5) => { for (let k = 0; k <= d; k += 0.1) if (down(t + k) > 0.55) return false; return true; } };
}

// An arm hinged at the roadside that drops across the road and lifts again: a blade, a barrier, a giant needle.
export function arm(K, name, tag, fr, s, { side = 1, x, y = 0.1, up = 1, P, on = 0.6, off = 0, opts = {}, make }) {
  const f = frameAt(fr, s), p = onPath(fr, s, side * x, y), yaw = yawOf(f.f), down = (t) => { const u = mod(t + off, P); return u < 0.16 ? ease01(u / 0.16) : u < 0.16 + on ? 1 : 1 - ease01((u - 0.16 - on) / 0.55); };
  K.moving(name, tag, { bounce: 0.2, ...opts, pose: (t) => ({ p, q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(0, 0, 1, -side * up * (1 - down(t)))) }) }, (B) => make(B, side)); // built lying across the road, towards -side
  return { s, side, p, P, off, on, down, clear: (t, d = 0.7) => { for (let k = 0; k <= d; k += 0.1) if (down(t + k) > 0.3) return false; return true; } };
}

// A strip that shoots out across a gap from under the floor, waits, and snaps back in.
export function tongue(K, name, tag, a, b, { P, off = 0, move = 0.8, inside = 1.6, spare = 1.5, opts = {}, make }) {
  const d = [b[0] - a[0], 0, b[2] - a[2]], gap = Math.hypot(d[0], d[2]), f = scale(d, 1 / gap), len = gap + spare, q = quatAxis(0, 1, 0, yawOf(f)), out = (t) => { const u = mod(t + off, P); return u < move ? ease01(u / move) : u < P - inside - move ? 1 : u < P - inside ? 1 - ease01((u - P + inside + move) / move) : 0; };
  K.moving(name, tag, { grip: 0.6, ...opts, pose: (t) => ({ p: add(a, f, gap / 2 - (gap + 1.6) * (1 - out(t))), q }) }, (B) => make(B, len));
  return { a, b, f, gap, len, out, P, off, safe: (t, need) => { for (let k = 0; k <= need; k += 0.15) if (out(t + k) < 0.97) return false; return true; } };
}

// Big balls rolling along a road one after another, always the way you are going.
export function convoy(K, tag, fr, { n, v, R, x, lift = 0, opts = {}, make }) {
  const L = fr.at(-1).s, gap = (L + 8) / n, T = n * gap, s = (i, t) => mod(v * t + i * gap, T), pos = (i, t) => { const q = s(i, t); return q > L ? add(onPath(fr, 0, x(i, 0), R), [0, 0, 0].map((_, k) => (k === 1 ? 5 * clamp((T - q) / 4, 0, 1) + (q < T - 4 ? 60 : 0) : 0))) : add(onPath(fr, q, x(i, q), R + lift), [0, -7 * ease01((q - L + 3) / 3), 0]); }; // dropped in at the top, and gone through a hatch at the bottom
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { bounce: 0.3, core: R * 0.8, ...opts, pose: (t) => { const q = Math.min(L, s(i, t)); return { p: pos(i, t), q: quatMul(quatAxis(0, 1, 0, ride(fr, q).yaw), quatAxis(1, 0, 0, -q / R)) }; } }, (B) => make(B, i));
  return { n, v, R, L, T, s, x, pos };
}

// A lump under a cloth: a bell that lies flush at its foot, so the floor seems to swell where it goes.
export const swell = (B, { R, h, mat, segs = 40, rings = 12, foot = 0.05 }) => lathe(B, { mat, segs, out: UP, profile: Array.from({ length: rings + 1 }, (_, i) => { const k = i / rings; return [Math.max(0.001, R * k), (h * (1 + Math.cos(Math.PI * k))) / 2 - foot]; }), uv: (i, j) => [((i / rings) * R * Math.cos((j / segs) * TAU)) / 3, ((i / rings) * R * Math.sin((j / segs) * TAU)) / 3] });
// A round thing to run into, standing on its foot: skittles, posts, pins.
export const post = (B, { mat, profile, segs = 14, draw = false }) => lathe(B, { mat, segs, profile, draw });
export const ball = (B, { R, mat, segs = 14, draw = false }) => lathe(B, { mat, segs, draw, profile: Array.from({ length: 9 }, (_, k) => { const a = -Math.PI / 2 + (k / 8) * Math.PI; return [Math.max(0.001, R * Math.cos(a)), R * Math.sin(a)]; }) });

// ---- Added for world 4, the city that keeps time ----
// Counts up by one every P seconds: it moves for the first `move` seconds of each, then rests.
export const steps = (t, P, move, off = 0) => { const u = (t + off) / P, n = Math.floor(u); return n + ease01(((u - n) * P) / move); };
// Up and down between 0 and 1, resting at each end: down for the first half of P, up for the second.
export const updown = (t, P, move, off = 0) => { const n = steps(t, P / 2, move, off), k = Math.floor(n), f = n - k; return mod(k, 2) ? f : 1 - f; };
// Where a path is at distance s, and which way it faces there, without the little jumps from frame to frame.
export function ride(fr, s, x = 0, y = 0) {
  s = clamp(s, 0, fr.at(-1).s); const i = indexAt(fr, s), a = fr[i], b = fr[i + 1], k = clamp((s - a.s) / (b.s - a.s || 1), 0, 1), f = add(scale(a.f, 1 - k), b.f, k), yaw = yawOf(f), r = [Math.cos(yaw), 0, -Math.sin(yaw)];
  return { p: add(add(add(scale(a.p, 1 - k), b.p, k), r, x), UP, y), yaw };
}

// A square street corner: in at the bottom, out at the left (dir 1) or right (dir -1).
export function corner(K, w, dir, { walls, gap = 0, tight = false, ...o } = {}) { // `tight`: whoever follows the line goes right to the middle before turning
  const { C } = K, W = C.spot(), a = [...C.p], mid = W(0, 0, w / 2), end = W(-dir * w / 2, 0, w / 2);
  slabOf(K.Z, framesFrom([a, W(0, 0, w)]), { w, thick: 1, ...o }); K.lay(framesFrom([a, mid, end]), w, 'a'); K.way(mid, 5, { r: 0.8, ...(tight ? { here: (p) => Math.hypot(p[0] - mid[0], p[2] - mid[2]) < w * 0.22 } : {}) });
  if (walls) { const e = w / 2 - 0.2; K.wall(W(-e, 0, w - 0.2), W(e, 0, w - 0.2), walls); if (gap) { K.wall(W(dir * e, 0, 0), W(dir * e, 0, (w - gap) / 2), walls); K.wall(W(dir * e, 0, (w + gap) / 2), W(dir * e, 0, w), walls); } else K.wall(W(dir * e, 0, 0), W(dir * e, 0, w), walls); }
  C.p = end; C.yaw += (dir * Math.PI) / 2; return { mid, W, w };
}

// Real steps, down (or up) from one point to another.
export function stairs(B, a, b, { n, w, mat, side, under = side, thick = 0.5 }) {
  const d = [b[0] - a[0], 0, b[2] - a[2]], L = Math.hypot(d[0], d[2]), f = scale(d, 1 / L), r = [-f[2], 0, f[0]], h = (b[1] - a[1]) / n, up = h > 0, P = (s, y, x) => add(add(add(a, f, s), UP, y), r, x), at = (i) => { const k = i >> 1, odd = i % 2; return [((k + (odd && !up ? 1 : 0)) * L) / n, (k + (odd && up ? 1 : 0)) * h]; };
  // Down: tread, then riser. Up: riser, then tread.
  B.patch({ mat, rows: 2 * n, cols: 1, at: (i, j) => { const [s, y] = at(i); return P(Math.min(s, L), y, (j - 0.5) * w); }, uv: (i, j) => [(j * w) / 3, i / 2], out: add(UP, f, up ? -0.4 : 0.4) });
  for (const k of [-1, 1]) B.patch({ mat: side, rows: 1, cols: 1, at: (i, j) => P(i * L, i * (b[1] - a[1]) + (j ? -thick : 0.12), (k * w) / 2), out: scale(r, k) });
  B.patch({ mat: under, rows: 1, cols: 1, at: (i, j) => P(i * L, i * (b[1] - a[1]) - thick, (j - 0.5) * w), out: [0, -1, 0] });
  return { a, b, f, r, L, n, h };
}

// Traffic across the road. Each lane lies `d` metres ahead and has its cars at fixed beats, so the whole street repeats every P seconds.
export function traffic(K, tag, W, lanes, { half = 24, P, opts = {}, make }) {
  const all = [], yaw = yawOf(W.r);
  lanes.forEach(({ d, dir, v, at, len = 4.4, kind = 'cab', high = 0 }, l) => { const wave = v * P, n = Math.ceil((2 * half + 10) / wave); at.forEach((beat, b) => { for (let i = 0; i < n; i++) {
    const x = (t) => dir * (-half - 5 + mod(v * (t - beat) + i * wave, n * wave)), c = { l, d, dir, v, len, kind, x, name: `${tag}${all.length}` }; all.push(c);
    K.moving(c.name, tag, { bounce: 0.4, kick: 5, ...opts, sides: high, pose: (t) => { const q = x(t); return { p: add(W(q, 0, d), UP, Math.abs(q) > half + 1 ? -Math.min(6, (Math.abs(q) - half - 1) * 2) : 0), q: quatAxis(0, 1, 0, yaw + (dir < 0 ? Math.PI : 0)) }; } }, (B) => make(B, c)); // built facing -z, which is the way it drives
  } }); });
  // Could a ball that starts from rest at `s0` at time t, and works up to speed v, get across at x without being hit?
  const run = (tau, v, a = 7) => (tau < v / a ? 0.5 * a * tau * tau : (0.5 * v * v) / a + v * (tau - v / a)), clear = (t, s0, v, x = 0, spare = 0.35) => { const end = Math.max(...lanes.map((q) => q.d)) + 2; for (let tau = 0; ; tau += 0.05) { const s = s0 + run(tau, v); if (s > end) return true; for (const c of all) if (Math.abs(s - c.d) < 1.5 + spare && Math.abs(c.x(t + tau) - x) < c.len / 2 + 0.5 + spare) return false; } };
  return { all, lanes, half, P, clear, W };
}

// Trains that wait at one platform, run to the next with whoever is on the roof, and slip back underneath.
export function trains(K, tag, fr, { n, cars, len, gap = 0.12, hold, run, rest, back, soft = 0.3, dip = 9, y = 0, opts = {}, make }) {
  const T = hold + run + rest + back, whole = cars * len + (cars - 1) * gap, D = fr.at(-1).s - whole, ease = (k) => { const v = 1 / (1 - soft); return k < soft ? (0.5 * v * k * k) / soft : k > 1 - soft ? 1 - (0.5 * v * (1 - k) ** 2) / soft : v * (k - soft / 2); };
  const where = (i, t) => { const u = mod(t + (i / n) * T, T); return u < hold ? { S: 0, dock: hold - u } : u < hold + run ? { S: D * ease((u - hold) / run) } : u < T - back ? { S: D, done: T - back - u } : { S: D * (1 - (u - T + back) / back), under: (u - T + back) / back }; };
  for (let i = 0; i < n; i++) for (let c = 0; c < cars; c++) K.moving(`${tag}${i}_${c}`, tag, { grip: 1.1, bounce: 0.1, ...opts, pose: (t) => { const w = where(i, t), q = ride(fr, w.S + c * (len + gap) + len / 2, 0, y - (w.under === undefined ? 0 : dip * Math.min(1, 8 * w.under, 8 * (1 - w.under)))); return { p: q.p, q: quatAxis(0, 1, 0, q.yaw) }; } }, (B) => make(B, c, cars));
  return { fr, n, T, D, len, cars, gap, whole, where, tag };
}

// Moving stairs. Steps rise (or sink) along a slope, level out at both ends and go round underneath.
export function escalator(K, tag, a, b, { w, v, deep = 0.8, opts = {}, make }) { // v > 0 carries you from a to b
  const d = [b[0] - a[0], 0, b[2] - a[2]], L = Math.hypot(d[0], d[2]), f = scale(d, 1 / L), H = b[1] - a[1], flat = 1.6, n = Math.ceil((L + 1.6) / deep), loop = n * deep, q = quatAxis(0, 1, 0, yawOf(f)), m = (s) => clamp((s - flat) / (L - 2 * flat), 0, 1);
  const y = (s) => H * m(s), pos = (i, t) => { const s = mod(v * t + i * deep, loop) - 0.8, sink = Math.max(0, -s, s - L) * 1.6; return add(add(a, f, s), UP, y(s) - 0.02 - sink); };
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { grip: 0.8, bounce: 0.05, ...opts, pose: (t) => ({ p: pos(i, t), q }) }, (B) => make(B, deep, i));
  return { a, b, f, L, H, n, v, w, deep, y, pos };
}

// A revolving door: four wings in a drum that is open in front and behind. It moves on a quarter turn, then waits.
export function revolving(K, name, c, yaw, { R = 2.9, P, move, off = 0, dir = 1, h = 2.2, mat = 'glass', opts = {} }) {
  const ang = (t) => dir * (steps(t, P, move, off) + 0.5) * (Math.PI / 2);
  K.moving(name, 'wing', { bounce: 0.05, ...opts, pose: (t) => ({ p: c, q: quatAxis(0, 1, 0, yaw + ang(t)) }) }, (B) => { kerb(B, framesFrom([[-R + 0.12, 0.05, 0], [R - 0.12, 0.05, 0]]), 0, { h, t: 0.14, mat }); kerb(B, framesFrom([[0, 0.05, -R + 0.12], [0, 0.05, R - 0.12]]), 0, { h, t: 0.14, mat }); });
  for (const k of [-1, 1]) { const arc = framesFrom(Array.from({ length: 13 }, (_, i) => { const a = yaw + k * (Math.PI / 2) + (i / 12 - 0.5) * 1.62; return [c[0] - R * Math.sin(a), c[1], c[2] - R * Math.cos(a)]; })); kerb(K.Z, arc, 0, { h: h + 0.25, t: 0.2, mat }); }
  return { c, R, P, move, off, dir, ang, name, h };
}

// A lift that never stops: floors come up through the bottom one after another, and whoever stands there goes up with them.
export function paternoster(K, tag, c, yaw, { size, rise, v, apart, over = 3.4, below = apart + 1, opts = {}, make }) {
  const H = rise + over + below, n = Math.ceil(H / apart), loop = n * apart, y = (i, t) => mod(v * t + i * apart, loop) - below, q = quatAxis(0, 1, 0, yaw);
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { grip: 0.6, bounce: 0.02, ...opts, pose: (t) => { const h = y(i, t); return { p: [c[0], c[1] + (h > rise + over ? -below - 6 : h), c[2]], q }; } }, (B) => make(B, size, i));
  return { c, size, rise, v, apart, n, y, loop, below };
}

// A beam on a pivot that turns a quarter at a time: get on at one end, get off round the corner.
export function swivel(K, name, tag, c, yaw, { P, move, off = 0, dir = 1, opts = {}, make }) {
  const n = (t) => steps(t, P, move, off), ang = (t) => yaw + dir * n(t) * (Math.PI / 2);
  K.moving(name, tag, { grip: 0.7, bounce: 0.05, ...opts, pose: (t) => ({ p: c, q: quatAxis(0, 1, 0, ang(t)) }) }, make);
  // Seconds it will still lie the way it was built (0) or crossways (1); 0 if it does not, or is on the move.
  return { name, c, P, move, ang, n, rests: (t, way = 0) => { const u = mod(t + off, P), k = Math.floor((t + off) / P); return u < move || mod(k + 1, 2) !== way ? 0 : P - u; } };
}

// Floors that are only there while they are lit. `lit(t)` says so; the dressing may ask how soon that changes.
export function lamps(K, tag, list, { opts = {}, make }) {
  const gone = [0, -45, 0]; return list.map((q, i) => { K.moving(`${tag}${i}`, tag, { grip: 0.1, ...opts, pose: (t) => ({ p: q.lit(t) ? q.p : add(q.p, gone), q: quatAxis(0, 1, 0, q.yaw) }) }, (B) => make(B, q, i)); return { ...q, name: `${tag}${i}` }; });
}

// Pistons that pass you up from one to the next: when one is at the top of its stroke, its neighbour is at the bottom of its own.
export function pistons(K, tag, spots, { P, move, stroke, opts = {}, make }) {
  return spots.map((p, i) => { const up = (t) => updown(t, P, move, i % 2 ? P / 2 : 0); K.moving(`${tag}${i}`, tag, { grip: 0.5, bounce: 0.02, ...opts, pose: (t) => ({ p: add(p, UP, stroke * up(t)), q: STILL }) }, (B) => make(B, i)); return { p, up, name: `${tag}${i}` }; });
}

// A page of music: raised lines with a shallow groove between each pair, and edges that curl up. A ball settles into one groove and can be leant over into the next.
export function stave(B, fr, { lines = 5, gap = 0.95, high = 0.09, over = 0.85, curl = 0.5, mat, back, rim, thick = 0.12, per = 8 }) {
  const n = fr.length - 1, half = ((lines - 1) / 2) * gap, W = half + over, cols = Math.round((2 * W * per) / gap), X = (j) => -W + (2 * W * j) / cols, L = fr[n].s;
  const y = (x, s) => { const a = Math.abs(x), k = Math.min(1, s / 3, (L - s) / 3); return (a < half ? (high / 2) * (Math.cos(((x + half) / gap) * TAU) - 1) + high : high) * k - high * k + high * 0 + curl * Math.max(0, (a - half - 0.12) / (over - 0.12)) ** 2; };
  const P = (i, x, h = 0) => add(add(fr[i].p, fr[i].r, x), fr[i].u, y(x, fr[i].s) + h), m = fr[n >> 1];
  B.patch({ mat, rows: n, cols, at: (i, j) => P(i, X(j)), uv: (i, j) => [(X(j) + W) / (2 * W), fr[i].s / (4 * gap)], out: m.u });
  B.patch({ mat: back, rows: n, cols: 10, at: (i, j) => P(i, -W + (2 * W * j) / 10, -thick), uv: (i, j) => [j / 10, fr[i].s / 6], out: scale(m.u, -1) });
  for (const k of [-1, 1]) B.patch({ mat: rim, rows: n, cols: 1, at: (i, j) => P(i, k * W, -j * thick), uv: (i, j) => [fr[i].s / 2, j], out: scale(m.r, k) });
  for (const e of [0, n]) B.patch({ mat: rim, rows: 1, cols: 10, at: (i, j) => P(e, -W + (2 * W * j) / 10, -i * thick), out: scale(fr[e].f, e ? 1 : -1) });
  return { W, half, y, grooves: Array.from({ length: lines - 1 }, (_, l) => (l - (lines - 2) / 2) * gap) };
}

// A leg hung from above that kicks forward and up, and comes down again.
export function kicker(K, name, tag, p, yaw, { P, off = 0, on, len, high = 1.75, opts = {}, make }) {
  const up = (t) => { const u = mod(t + off, P); return u < 0.22 ? ease01(u / 0.22) : u < 0.22 + on ? 1 : 1 - ease01((u - 0.22 - on) / 0.35); };
  K.moving(name, tag, { bounce: 0.3, ...opts, pose: (t) => ({ p, q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, high * up(t))) }) }, make); // built hanging down from its hip
  return { name, p, len, up, P, off, on, clear: (t, d) => { for (let k = 0; k <= d; k += 0.08) if (up(t + k) < 0.62) return false; return true; } };
}

// A springy canvas, a little hollow, or turned up at the sides by `high`, so that it hands you back towards the middle.
export const canvas = (B, { w, l, sag, mat, side = mat, n = 8, high = 0 }) => { const Y = (u, v) => high * u * u * Math.abs(u) - sag * (1 - u * u) * (1 - v * v); B.patch({ mat, rows: n, cols: n, at: (i, j) => { const u = (2 * j) / n - 1, v = (2 * i) / n - 1; return [(u * w) / 2, Y(u, v), (-v * l) / 2]; }, uv: (i, j) => [j / n, i / n], out: UP }); B.patch({ mat: side, rows: n, cols: n, solid: false, at: (i, j) => { const u = (2 * j) / n - 1, v = (2 * i) / n - 1; return [(u * w) / 2, Y(u, v) - 0.05, (-v * l) / 2]; }, uv: (i, j) => [j / n, i / n], out: [0, -1, 0] }); };

// A low barrier at an edge that sinks into the floor while it is safe to go on. `open(t)` runs from 0 to 1.
export function barrier(K, name, a, b, open, { h = 0.45, t = 0.16, mat = 'rail', opts = {} } = {}) {
  const f = scale(add(b, a, -1), 0.5), mid = add(a, f); K.moving(name, 'barrier', { bounce: 0.1, ...opts, pose: (u) => ({ p: add(mid, UP, -(h + 0.06) * clamp(open(u), 0, 1)), q: STILL }) }, (B) => kerb(B, framesFrom([scale(f, -1), f]), 0, { h, t, mat })); return { name, open };
}

// ---- Added for world 5, the sea ----
const turned = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
// Something that rides on something else: cargo on a rolling deck. Both are poses; `local` is seen from the deck.
export const aboard = (deck, local) => (t) => { const D = deck(t), l = local(t); return { p: add(D.p, turned(D.q, l.p)), q: quatMul(D.q, l.q) }; };

// The frame of a path at exactly s, blended between its neighbours, for things that swim along it.
export function between(fr, s) { s = clamp(s, 0, fr.at(-1).s); const i = indexAt(fr, s), a = fr[i], b = fr[i + 1], k = clamp((s - a.s) / (b.s - a.s || 1), 0, 1), mix = (x, y) => add(scale(x, 1 - k), y, k); return { s, p: mix(a.p, b.p), f: mix(a.f, b.f), r: mix(a.r, b.r), u: mix(a.u, b.u) }; }

// A closed pipe along a path that runs over its floor. The ball rolls inside, and with speed far up the walls.
export function tunnel(B, fr, { R, mat, segs = 20, rim, thick = 0.2, solid = true }) {
  const n = fr.length - 1, P = (i, j, r) => { const a = (j / segs) * TAU; return add(add(fr[i].p, fr[i].r, r * Math.sin(a)), fr[i].u, R - r * Math.cos(a)); }, into = (i, j) => { const a = ((j + 0.5) / segs) * TAU, f = fr[Math.min(i, n)]; return add(scale(f.r, -Math.sin(a)), f.u, Math.cos(a)); };
  B.patch({ mat, rows: n, cols: segs, at: (i, j) => P(i, j, R), uv: (i, j) => [j / segs, fr[i].s / (TAU * R)], out: into, solid });
  if (rim) for (const [e, k] of [[0, -1], [n, 1]]) B.patch({ mat: rim, rows: 1, cols: segs, at: (i, j) => P(e, j, R + i * thick), out: scale(fr[e].f, k) });
}

// The way into a pipe: a floor that starts flat, `dip` below and `lead` in front of it, and curls up until it is the pipe. Without one, a ball that comes in
// off the middle runs in under the rim and sticks there. Returns the path that is left for the tunnel itself.
export function funnel(B, fr, { R, len = 4, W = R * 0.84, lead = 0.8, dip = 0, mat, rim = mat }) {
  const f0 = fr[0], F = [{ ...f0, p: add(add(f0.p, f0.f, -lead), f0.u, -dip), s: f0.s - lead }, ...stretch(fr, 0, len)], L = F.at(-1).s;
  ribbon(B, F, { W, mat, rim, skin: rim, thick: 0.4, cols: 16, rise: (u, s) => 0.015 + smooth(clamp(s / L, 0, 1)) * (R - Math.sqrt(R * R - (u * W) ** 2)), map: (a, s) => [(a * W) / 2, s / 4] }); return fr.slice(indexAt(fr, len) + 1);
}

// A maze from a drawing. '+' are corners, '-' and '|' are walls, the last line is nearest. It finds its own way from `from` to `to`, both [column, row from the front].
export function labyrinth(K, o, art, { cell, h = 0.8, t = 0.6, mat, from, to, floor }) {
  const rows = (art.length - 1) / 2, cols = (art[0].length - 1) / 2, P = (x, y) => o((x - cols / 2) * cell, 0, y * cell), line = (j) => art[art.length - 1 - j], wall = (x, y, dx, dy) => (dy ? line(2 * y + 1)[2 * x + (dx > 0 ? 2 : 0)] !== ' ' : line(2 * y + (dx > 0 ? 2 : 0))[2 * x + 1] !== ' ');
  if (floor) slabOf(K.Z, framesFrom([P(cols / 2, 0), P(cols / 2, rows)]), { w: cols * cell + t, ...floor });
  const runs = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < cols; i++) if (line(2 * j)[2 * i + 1] !== ' ') { let e = i; while (e + 1 < cols && line(2 * j)[2 * e + 3] !== ' ') e++; runs.push([P(i, j), P(e + 1, j)]); i = e; }
  for (let i = 0; i <= cols; i++) for (let j = 0; j < rows; j++) if (line(2 * j + 1)[2 * i] !== ' ') { let e = j; while (e + 1 < rows && line(2 * e + 3)[2 * i] !== ' ') e++; runs.push([P(i, j), P(i, e + 1)]); j = e; }
  for (const [a, b] of runs) K.wall(a, b, { h, t, mat });
  const mid = ([i, j]) => P(i + 0.5, j + 0.5), id = ([i, j]) => j * cols + i, was = new Map([[id(from), null]]), open = [from]; // a flood from the way in
  while (open.length) { const [i, j] = open.shift(); for (const [q, shut] of [[[i, j + 1], () => wall(i, j, 1, 0)], [[i, j - 1], () => wall(i, j, -1, 0)], [[i + 1, j], () => wall(i, j, 1, 1)], [[i - 1, j], () => wall(i, j, -1, 1)]]) if (q[0] >= 0 && q[0] < cols && q[1] >= 0 && q[1] < rows && !was.has(id(q)) && !shut()) { was.set(id(q), [i, j]); open.push(q); } }
  const way = []; for (let q = to; q; q = was.get(id(q))) way.unshift(q); if (id(way[0]) !== id(from)) throw new Error('the maze has no way through');
  const O = P(0, 0), X = scale(add(P(1, 0), O, -1), 1 / cell ** 2), Y = scale(add(P(0, 1), O, -1), 1 / cell ** 2), dot = (a, b) => a[0] * b[0] + a[2] * b[2], where = (p) => { const d = add(p, O, -1); return [clamp(Math.floor(dot(d, X)), 0, cols - 1), clamp(Math.floor(dot(d, Y)), 0, rows - 1)]; }; // the square a point is in
  const toward = (p, to) => { const a = where(p); let q = to; if (id(a) === id(to)) return mid(to); for (let up = was.get(id(q)); up; q = up, up = was.get(id(q))) if (id(up) === id(a)) return mid(q); return mid(was.get(id(a)) ?? to); }; // the next square on the way to another
  return { P, mid, way, rows, cols, cell, runs, where, toward, here: (q) => (p) => id(where(p)) === id(q), wrong: (p) => { let d = 1e9; for (const q of way) { const c = mid(q); d = Math.min(d, Math.max(Math.abs(p[0] - c[0]), Math.abs(p[2] - c[2]))); } return d > cell * 0.85; } };
}

// A shell across the road that opens and shuts. Whoever is caught inside sits safely in the dark until it opens again.
export function clam(K, name, fr, s, { side = 1, R = 2.5, high = 1.9, wide = 1.2, P, shut = 1.4, move = 0.45, off = 0, x = 0, mat = 'clam', opts = {}, make }) {
  const f = frameAt(fr, s), yaw = yawOf(f.f), hinge = onPath(fr, s, x + side * (R + 0.15), 0.06), open = (t) => { const u = mod(t + off, P); return u < move ? 1 - ease01(u / move) : u < move + shut ? 0 : u < move * 2 + shut ? ease01((u - move - shut) / move) : 1; };
  K.moving(name, 'clam', { bounce: 0.05, ...opts, pose: (t) => ({ p: hinge, q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(0, 0, 1, -side * wide * open(t))) }) }, make ?? ((B) => { const n = 10, m = 40, at = (i, j) => { const a = (j / m) * TAU, b = (i / n) * Math.PI / 2, w = 1 + 0.035 * Math.cos(a * 14) * Math.cos(b); return [-side * (R + 0.15) + R * w * Math.cos(b) * Math.cos(a), high * Math.sin(b), R * w * Math.cos(b) * Math.sin(a)]; }; B.patch({ mat, rows: n, cols: m, at, uv: (i, j) => [j / m, i / n], out: (i, j) => { const a = ((j + 0.5) / m) * TAU; return [Math.cos(a), 0.6, Math.sin(a)]; } }); }));
  const c = onPath(fr, s, x); return { name, s, side, c, R, high, P, off, open, inside: (p, t) => open(t) < 0.15 && Math.hypot(p[0] - c[0], p[2] - c[2]) < R - 0.3 && p[1] > c[1] - 0.2 && p[1] < c[1] + high, clear: (t, d) => { for (let k = 0; k <= d; k += 0.08) if (open(t + k) < 0.8) return false; return true; } };
}

// Something that shoots out of a hole beside the road, waits, and slips back. It shows its nose first.
export function dart(K, name, tag, fr, s, { side, w, reach, P, on = 0.7, off = 0, warn = 0.8, y = 0.55, opts = {}, make }) {
  const yaw = yawOf(frameAt(fr, s).f), home = side * (w / 2 + reach + 0.3), out = (t) => { const u = mod(t + off, P); return u < warn ? 0.09 * ease01(u / 0.3) : u < warn + 0.16 ? 0.09 + 0.91 * ease01((u - warn) / 0.16) : u < warn + 0.16 + on ? 1 : 1 - ease01((u - warn - 0.16 - on) / 0.5); };
  K.moving(name, tag, { bounce: 0.3, ...opts, pose: (t) => ({ p: onPath(fr, s, home - side * reach * out(t), y), q: quatAxis(0, 1, 0, yaw) }) }, (B) => make(B, side, reach)); // built with its nose at the origin and its body trailing off towards `side`
  return { name, s, side, P, off, out, warn, p: onPath(fr, s, side * (w / 2 + 0.2), y), clear: (t, d) => { for (let k = 0; k <= d; k += 0.08) if (out(t + k) > 0.15) return false; return true; } };
}

// Sideways across the road and back, with a rest at each end.
export function scuttle(K, name, tag, fr, s, { reach, P, rest = 0.3, off = 0, y = 0, opts = {}, make }) {
  const yaw = yawOf(frameAt(fr, s).f), x = (t) => reach * (2 * updown(t, P, (P / 2) * (1 - rest), off) - 1); K.moving(name, tag, { bounce: 0.5, ...opts, pose: (t) => ({ p: onPath(fr, s, x(t), y), q: quatAxis(0, 1, 0, yaw) }) }, make); return { name, s, x, reach, P };
}

// A bridge of loose planks on two ropes. It hangs, and where you stand on it it hangs lower.
export function hanging(K, tag, a, b, { n, w, sag = 0.8, give = 0.4, stiff = 70, mat, side = mat, thick = 0.16, rail = 'rail', make }) {
  const d = [b[0] - a[0], 0, b[2] - a[2]], L = Math.hypot(d[0], d[2]), f = scale(d, 1 / L), q = quatAxis(0, 1, 0, yawOf(f)), y = (k) => a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), at = (k) => add([a[0], y(k), a[2]], f, L * k), group = [], len = L / n;
  for (const e of [0, 1]) slabOf(K.Z, framesFrom((e ? [1.4, 0.7, -0.05] : [-0.05, 0.7, 1.4]).map((m) => add(at(e ? 1 - m / L : m / L), [0, -0.02 - 0.07 * Math.max(0, m), 0]))), { w: w - 0.34, mat: side, side, edge: side, thick: 0.14 }); // a sill inside the last planks: without it they sink under a ball and leave it at the foot of a step
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, p = at(k), rise = (y(Math.min(1, k + 0.5 / n)) - y(Math.max(0, k - 0.5 / n))) / 2; group.push(K.moving(`${tag}${i}`, tag, { grip: 0.3, bounce: 0.05, give: { sag: give * Math.min(1, 3 * Math.min(k, 1 - k) + 0.1), k: stiff, c: 9, group, reach: 4, len }, pose: () => ({ p, q }) }, (B) => { const F = framesFrom([[0, -rise * 1.1, len * 0.55], [0, rise * 1.1, -len * 0.55]]); slabOf(B, F, { w, mat, side, edge: mat, thick, border: 0.1, lip: 0.03 }); for (const e of [-1, 1]) kerb(B, F, e * (w / 2 - 0.07), { h: 0.4, t: 0.14, mat: rail }); if (make) make(B, i, len); })); }
  return { a, b, f, L, n, w, at, group, len };
}

// Something that puffs itself up now and then. `size(t)` runs from `small` to 1.
export function puffer(K, name, tag, p, { R, small = 0.42, P, on = 1.2, off = 0, yaw = 0, bob = 0.12, opts = {}, make }) {
  const size = (t) => { const u = mod(t + off, P); return small + (1 - small) * (u < 0.35 ? ease01(u / 0.35) : u < 0.35 + on ? 1 : 1 - ease01((u - 0.35 - on) / 0.9)); }, q = quatAxis(0, 1, 0, yaw);
  K.moving(name, tag, { bounce: 0.4, core: R * 0.7, ...opts, pose: (t) => ({ p: [p[0], p[1] + bob * Math.sin(t * 1.7 + off), p[2]], q, k: size(t) }) }, make);
  return { name, p, R, P, off, size, clear: (t, d) => { for (let k = 0; k <= d; k += 0.1) if (size(t + k) > small + 0.2) return false; return true; } };
}

// Soft round stepping stones that go down under whoever stands on them.
export function cushions(K, tag, spots, { R, sag = 1.2, k = 14, c = 5, bob = 0.25, P = 4, profile, mat, skin = mat, opts = {}, make }) {
  return spots.map((p, i) => { K.moving(`${tag}${i}`, tag, { grip: 0.5, bounce: 0.05, give: { sag, k, c }, ...opts, pose: (t) => ({ p: [p[0], p[1] + bob * Math.sin((t / P) * TAU + i * 1.7), p[2]], q: STILL }) }, (B) => { lathe(B, { mat, segs: 32, out: UP, profile: profile ?? [[0.001, -0.08], [R * 0.6, -0.04], [R * 0.86, 0.05], [R, 0]], uv: (a, j) => { const r = (profile ?? [[0], [R * 0.6], [R * 0.86], [R]])[a][0] / R / 2; return [0.5 + r * Math.cos((j / 32) * TAU), 0.5 + r * Math.sin((j / 32) * TAU)]; } }); const lip = profile?.at(-1)[1] ?? 0; lathe(B, { mat: skin, segs: 32, profile: [[R, lip], [R * 0.94, lip - 0.35], [R * 0.7, lip - 0.7]] }); make?.(B, i); }); return { p, name: `${tag}${i}` }; });
}

// ---- Added for world 6, the garden ----
// Where a pose puts a point of its body.
export const placed = ({ p, q }, v) => add(p, turned(q, v));

// A leaf, or a petal: hollow along the middle, narrow at the stalk, pointed at the tip. It lies along -z with its stalk at the origin. `droop` is how far the tip hangs.
export function blade(B, { len, w, cup = 0.3, droop = 0.5, neck = 0.5, full = 0.45, blunt = 0.12, mat, skin = mat, rows = 14, cols = 8, thick = 0.1, solid = true, put = (v) => v }) {
  const W = (k) => (w / 2) * (k < full ? neck + (1 - neck) * Math.sin(((k / full) * Math.PI) / 2) : blunt + (1 - blunt) * Math.cos((((k - full) / (1 - full)) * Math.PI) / 2) ** 0.8), at = (i, j, y = 0) => { const k = i / rows, u = -1 + (2 * j) / cols, h = W(k); return [u * h, cup * u * u * (h / (w / 2)) - droop * k * k - y, -len * k]; }, set = (i, j, y) => put(at(i, j, y));
  B.patch({ mat, rows, cols, at: set, uv: (i, j) => { const h = W(i / rows) / (w / 2); return [0.5 + (j / cols - 0.5) * h, i / rows]; }, out: UP, solid }); B.patch({ mat: skin, rows, cols, solid: false, at: (i, j) => set(i, j, thick), uv: (i, j) => [j / cols, i / rows], out: [0, -1, 0] });
  for (const e of [0, cols]) B.patch({ mat: skin, rows, cols: 1, solid: false, at: (i, j) => set(i, e, j * thick), out: add(put([e ? 1 : -1, 0, 0]), put([0, 0, 0]), -1) }); return W;
}
// Leaves on a stalk, each hinged where it grows: the further out you go the further it bends, until it lets you down onto the next.
export function boughs(K, tag, spots, { len, w, per = 0.055, max = 0.42, k = 30, c = 6, opts = {}, make, ...leaf }) {
  return spots.map(({ p, yaw }, i) => { const q = quatAxis(0, 1, 0, yaw), name = `${tag}${i}`; const body = K.moving(name, tag, { grip: 0.25, bounce: 0.05, give: { nod: { per, max, k, c, along: [-Math.sin(yaw), -Math.cos(yaw)] } }, ...opts, pose: () => ({ p, q }) }, (B) => { blade(B, { len, w, ...leaf }); make?.(B, i); }); return { p, yaw, name, body, at: (x, z) => add(p, turned(q, [x, 0, -z])) }; });
}

// A spider's web lying flat: spokes and rings to walk along, holes between them, and a hollow towards the middle. `rings` are radii; `cut(ring, sector)` leaves a strand out, and `broken` lists [spoke, from, to]: bits of spoke that have gone.
export function web(K, name, tag, c, { rings, spokes, w = 1.25, hub = 1.8, out = 1.6, sag = 0.7, turn = 0, cut = () => false, broken = [], mat, opts = {} }) {
  const R = rings.at(-1) + out, low = (r) => -sag * (1 - (r / R) ** 2), A = (i) => turn + (i / spokes) * TAU, P = (r, a) => [r * Math.sin(a), low(r), -r * Math.cos(a)], ringAt = (n, a) => { const u = mod((a - turn) / TAU, 1) * spokes, k = u - Math.floor(u); return rings[n] * (1 - 0.09 * Math.sin(Math.PI * k)); }; // strands sag inwards between the spokes
  const body = K.moving(name, tag, { bounce: 0.45, ...opts, pose: () => ({ p: c, q: STILL }) }, (B) => {
    lathe(B, { mat, segs: 32, out: UP, profile: [[0.001, low(0)], [hub * 0.5, low(hub * 0.5)], [hub, low(hub)]], uv: (i, j) => [j / 4, i * 0.5] });
    for (let i = 0; i < spokes; i++) { const a = A(i), n = 10, f = [Math.sin(a), 0, -Math.cos(a)], r = [Math.cos(a), 0, Math.sin(a)]; let from = hub * 0.8; for (const [d0, d1] of [...broken.filter((q) => q[0] === i).map((q) => [q[1], q[2]]), [R, R]]) { const e0 = from, e1 = d0; from = d1; if (e1 - e0 > 0.1) B.patch({ mat, rows: n, cols: 1, at: (k, j) => { const d = e0 + ((e1 - e0) * k) / n; return add([f[0] * d, low(d), f[2] * d], r, (j - 0.5) * w); }, uv: (k, j) => [j, (e0 + ((e1 - e0) * k) / n) * 0.4], out: UP }); } }
    rings.forEach((_, n) => { for (let i = 0; i < spokes; i++) { if (cut(n, i)) continue; const m = 8; B.patch({ mat, rows: m, cols: 1, at: (k, j) => { const a = A(i + k / m), q = ringAt(n, k === m ? A(i) : a) + (j - 0.5) * w; return P(q, a); }, uv: (k, j) => [j, (i + k / m) * rings[n] * (TAU / spokes) * 0.4], out: UP }); } });
  });
  return { name, body, c, rings, spokes, w, hub, R, A, low, ringAt, broken, at: (r, a, y = 0) => add(add(c, P(r, a)), UP, y), knot: (n, i, y = 0) => add(add(c, P(rings[n], A(i))), UP, y), cut };
}

// A floor of six-sided cells that let go a moment after they are first stood on, and grow back. It is cut from one flat honeycomb: the cells that lie within
// half of `w` of the path. `keep(p, s)` says which ones stay put.
export function combs(K, tag, fr, { a = 1.2, w, after = 0.75, rest = 4.5, deep = 12, gap = 0.05, mat, stay = mat, thick = 0.5, from = 0, to = fr.at(-1).s, keep = () => false, opts = {} }) {
  const y = fr[0].p[1], dx = Math.sqrt(3) * a, dz = 1.5 * a, F = stretch(fr, from, to), lo = [1e9, 1e9], hi = [-1e9, -1e9], cells = []; for (const { p } of F) { lo[0] = Math.min(lo[0], p[0] - w); hi[0] = Math.max(hi[0], p[0] + w); lo[1] = Math.min(lo[1], p[2] - w); hi[1] = Math.max(hi[1], p[2] + w); }
  const hex = (B, m) => { lathe(B, { mat: m, segs: 6, out: UP, turn: (q) => [q[2], q[1], q[0]], profile: [[0.001, 0], [(a - gap) * 0.98, 0]], uv: (i, j) => [0.5 + i * 0.5 * Math.cos((j / 6) * TAU), 0.5 + i * 0.5 * Math.sin((j / 6) * TAU)] }); lathe(B, { mat: m, segs: 6, turn: (q) => [q[2], q[1], q[0]], profile: [[(a - gap) * 0.98, 0], [a - gap, -0.05], [(a - gap) * 0.96, -thick]], uv: (i, j) => [j / 6, i] }); };
  const O = F[0].p; for (let j = Math.floor((lo[1] - O[2]) / dz); j <= (hi[1] - O[2]) / dz; j++) for (let i = Math.floor((lo[0] - O[0]) / dx) - 1; i <= (hi[0] - O[0]) / dx; i++) { const p = [O[0] + (i + (mod(j, 2) ? 0.5 : 0)) * dx, y, O[2] + j * dz]; let d = 1e9, at = F[0]; for (const f of F) { const e = Math.hypot(f.p[0] - p[0], f.p[2] - p[2]); if (e < d) { d = e; at = f; } } const s = at.s, past = ((p[0] - at.p[0]) * at.f[0] + (p[2] - at.p[2]) * at.f[2]) * (at === F[0] ? -1 : at === F.at(-1) ? 1 : 0); if (d > w / 2 || past > a * 0.5) continue; /* and none beyond its ends */ cells.push({ p, s, d }); }
  cells.sort((q, r) => q.s - r.s); cells.forEach((q, i) => { q.name = `${tag}${i}`; q.safe = keep(q.p, q.s); q.body = K.moving(q.name, q.safe ? `${tag}-stay` : tag, { bounce: 0.05, grip: 0.1, ...(q.safe ? {} : { give: { drop: { after, rest, deep } } }), ...opts, pose: () => ({ p: q.p, q: STILL }) }, (B) => { hex(B, q.safe ? stay : mat); for (const o of B.parts) o.skip = true; }); }); return { cells, a, dx, dz, hex };
}

// A floor of slats, like the vents of a greenhouse. They stand up on edge one after another in a wave; `v` is how fast it runs along the road, and which way; `x` sets them to one side of the middle. `left(s, t)`: how long the one at s stays shut.
export function louvres(K, tag, fr, { from, to, w, x = 0, pitch = 1.5, P, on = 1.1, v = 5, turn = 1.35, off = 0, thick = 0.1, mat, side = mat, opts = {}, make }) {
  const n = Math.round((to - from) / pitch), len = (to - from) / n, S = (i) => from + (i + 0.5) * len, up = (s, t) => { const u = mod(t + off - s / v, P); return u < 0.3 ? ease01(u / 0.3) : u < 0.3 + on ? 1 : 1 - ease01((u - 0.3 - on) / 0.35); }, slats = [];
  for (let i = 0; i < n; i++) { const s = S(i), f = between(fr, s), yaw = yawOf(f.f), q0 = quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, Math.asin(clamp(f.f[1], -1, 1)))), p = add(add(f.p, f.r, x), f.u, -thick / 2); slats.push({ s, name: `${tag}${i}` }); K.moving(`${tag}${i}`, tag, { bounce: 0.1, grip: 0.1, ...opts, pose: (t) => ({ p, q: quatMul(q0, quatAxis(1, 0, 0, turn * up(s, t))) }) }, (B) => { const F = framesFrom([[0, thick / 2, len / 2 - 0.02], [0, thick / 2, -len / 2 + 0.02]]); slabOf(B, F, { w, mat, side, edge: side, thick, border: 0.14, lip: 0.03 }); make?.(B, i, len); }); }
  return { from, to, n, len, P, v, x, slats, up, left: (s, t) => { for (let k = 0; k < P; k += 0.1) if (up(s, t + k) > 0.02) return k; return P; }, clear: (s, t, speed = 6, a = 6.5) => { for (let d = 0; s + d <= to + 0.4; d += 0.6) { if (s + d < from - 0.6) continue; const ramp = (speed * speed) / 2 / a, T = t + (d < ramp ? Math.sqrt((2 * d) / a) : speed / a + (d - ramp) / speed); for (const e of [-0.2, 0, 0.3]) if (up(clamp(s + d, from, to), T + e) > 0.03) return false; } return true; }, shut: (s, t, d = 0.4) => { for (let k = 0; k <= d; k += 0.08) if (up(s, t + k) > 0.12) return false; return true; } };
}

// A looper caterpillar for a bridge: flat while it stretches, a steep hump when it draws itself together.
export function looper(K, tag, a, b, { n = 11, w = 2.4, high = 3, low = 0.12, P = 5, move = 0.9, off = 0, mat, side = mat, thick = 0.5, rail, opts = {}, make }) {
  const d = [b[0] - a[0], 0, b[2] - a[2]], L = Math.hypot(d[0], d[2]), f = scale(d, 1 / L), yaw = quatAxis(0, 1, 0, yawOf(f)), hump = (t) => low + (high - low) * (1 - updown(t, P, move, off)), Y = (k, h) => a[1] + (b[1] - a[1]) * k + h * Math.sin(Math.PI * clamp(k, 0, 1)) ** 2, len = L / n, parts = [];
  for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, k = (i + 0.5) / n; parts.push(K.moving(`${tag}-${i}`, tag, { grip: 0.35, bounce: 0.05, ...opts, pose: (t) => { const h = hump(t), y0 = Y(k0, h), y1 = Y(k1, h); return { p: [a[0] + d[0] * k, (y0 + y1) / 2, a[2] + d[2] * k], q: quatMul(yaw, quatAxis(1, 0, 0, Math.atan2(y1 - y0, len))) }; } }, (B) => { const l = len * 0.6, F = framesFrom([[0, 0, l], [0, 0, -l]]); slabOf(B, F, { w, mat, side, edge: mat, thick, border: 0.2, lip: 0.06 }); if (rail) for (const e of [-1, 1]) kerb(B, F, e * (w / 2 - 0.08), { h: 0.34, t: 0.16, mat: rail }); make?.(B, i, len); })); }
  return { a, b, f, L, n, w, len, P, hump, parts, at: (k, t, x = 0) => { const r = [-f[2], 0, f[0]]; return add([a[0] + d[0] * k, Y(k, hump(t)), a[2] + d[2] * k], r, x); }, flat: (t, dur = 0.8) => { for (let u = 0; u <= dur; u += 0.1) if (hump(t + u) > low + 0.35 * (high - low)) return false; return true; } };
}
// A long one that just walks: its back goes up and down in waves that run along it.
export function crawler(K, tag, fr, { n, w, A = 0.45, wave = 7, v = 2.5, mat, side = mat, thick = 0.7, rail, opts = {}, make }) {
  const L = fr.at(-1).s, len = L / n, Y = (s, t) => A * Math.min(1, s / 3, (L - s) / 3) * Math.sin(((s - v * t) / wave) * TAU);
  for (let i = 0; i < n; i++) { const s = (i + 0.5) * len, q = between(fr, s), yaw = quatAxis(0, 1, 0, yawOf(q.f)), slope = Math.asin(clamp(q.f[1], -1, 1)); K.moving(`${tag}${i}`, tag, { grip: 0.35, bounce: 0.05, ...opts, pose: (t) => ({ p: add(q.p, UP, Y(s, t)), q: quatMul(yaw, quatAxis(1, 0, 0, slope + Math.atan2(Y(s + 0.4, t) - Y(s - 0.4, t), 0.8))) }) }, (B) => { const F = framesFrom([[0, 0, len * 0.57], [0, 0, -len * 0.57]]); slabOf(B, F, { w, mat, side, edge: mat, thick, border: 0.2, lip: 0.06 }); if (rail) for (const e of [-1, 1]) kerb(B, F, e * (w / 2 - 0.08), { h: 0.34, t: 0.16, mat: rail }); make?.(B, i, len); }); }
  return { fr, L, n, len, Y };
}

// Something as wide as the road that comes down it towards you every P seconds. It turns in from one side at the far end, and off to the same side at `end`. `s(t)` is where it is.
export function sweeper(K, name, tag, fr, { v, P, off = 0, end = 4, side = 1, r = 5, out = 9, y = 0, opts = {}, make }) {
  const L = fr.at(-1).s - end, q90 = (r * Math.PI) / 2, over = q90 + out, run = (L - end + over * 2) / v, s = (t) => L + over - v * mod(t + off, P); // the ends are quarter circles of radius r, then `out` metres straight
  const bend = (o, e, x) => { const a = clamp(x / r, 0, Math.PI / 2), far = Math.max(0, x - q90), f = [-Math.sin(o.yaw), 0, -Math.cos(o.yaw)], h = [Math.cos(o.yaw) * side, 0, -Math.sin(o.yaw) * side]; return { p: add(add(add(o.p, f, e * r * Math.sin(a)), h, r * (1 - Math.cos(a)) + far), UP, y), yaw: o.yaw + Math.PI - e * side * a }; };
  const pose = (t) => { const u = mod(t + off, P); if (u >= run) return { p: add(onPath(fr, L), UP, -40), q: STILL }; const x = s(t), o = ride(fr, clamp(x, end, L)), q = x > L ? bend(o, 1, x - L) : x < end ? bend(o, -1, end - x) : { p: add(o.p, UP, y), yaw: o.yaw + Math.PI }; return { p: q.p, q: quatAxis(0, 1, 0, q.yaw) }; };
  K.moving(name, tag, { bounce: 0.4, ...opts, pose }, make); return { fr, L, v, P, off, run, s, end, gone: (t) => { const x = s(t); return mod(t + off, P) >= run || x > L || x < end; }, meets: (a, b, t, T) => { const u = mod(t + off, P), x = L + over - v * u; for (const n of [0, P]) if ((x - b - 2.6) / v + n < T && (x - a + 2.6) / v + n > 0) return true; return false; }, near: (at, t) => { const u = mod(t + off, P); return u < run ? (s(t) - at) / v : P - u + (L + over - at) / v; } }; // `near`: seconds until it gets to a place, negative just after; `meets`: whether it comes between two places within the next T seconds
}
// A place to step aside: a little floor stuck on to the side of a road.
export function bay(K, fr, s, side, { w, deep = 3, long = 3.4, wall, slant = 0, ...o }) { // `slant`: how far the wall at the far end leans in, so that whoever only pushes forward slides out again
  const f = frameAt(fr, s), P = (x, d) => add(onPath(fr, s, side * x), f.f, d), h = w / 2; slabOf(K.Z, framesFrom([P(h - 0.05, 0), P(h + deep, 0)]), { w: long, ...o }); if (wall) { const e = long / 2 - 0.12; K.wall(P(h, -e), P(h + deep, -e), wall); K.wall(P(h, e), P(h + deep, e - slant), wall); K.wall(P(h + deep - 0.12, -e), P(h + deep - 0.12, e - slant), wall); } return { s, side, c: P(h + deep / 2, 0), long, deep, P };
}
// The low walls of a road with openings left in them. `gaps` is a list of [side, from, to].
export function fence(K, fr, w, gaps, o = {}) { const L = fr.at(-1).s; for (const e of [-1, 1]) { let a = 0; for (const [, b, c] of [...gaps.filter((g) => g[0] === e).sort((x, y) => x[1] - y[1]), [e, L, L]]) { if (b - a > 0.6) kerb(K.Z, stretch(fr, a, b), e * (w / 2 - (o.t ?? 0.3) / 2), o); a = c; } } }

// A ledge that winds up round a cone, like the groove of a snail's shell. In its own measure: the axis is y, and `at(k)` is the middle of the ledge from the foot (0) to the top (1).
export function whorl(B, { r0, r1, y0, y1, turns, w, from = 0, dir = 1, lip = 0.3, lipFrom = 0, floor = -1e9, at: O = [0, 0, 0], mat, skin = mat, rim = mat, top = 1.3, rows = 72, solid = true }) {
  const R = (k) => r0 + (r1 - r0) * k, Y = (k) => y0 + ((y1 - y0) * (r0 * k + ((r1 - r0) * k * k) / 2)) / ((r0 + r1) / 2), deep = (k) => (k * turns < 1 ? Math.min(3, Y(k) - Math.max(floor, y0 - 0.4)) : Y(k) - Y(k - 1 / turns)), // it climbs evenly, however tight the winding
     A = (k) => from + dir * k * turns * TAU, P = (k, x, y = 0) => { const a = A(k), r = R(k) + x; return [O[0] + r * Math.sin(a), O[1] + Math.max(floor, Y(k) + y), O[2] + r * Math.cos(a)]; }, o = { rows, solid }, low = Math.round(lipFrom * rows), uv = (i, j) => [j, (i / rows) * turns * 6];
  B.patch({ ...o, mat, cols: 2, at: (i, j) => P(i / rows, (j / 2 - 0.5) * w), uv, out: UP }); // the ledge itself, with a lip on its outer side
  const out = (i) => { const a = A(i / rows); return [Math.sin(a), 0, Math.cos(a)]; }, back = (i) => scale(out(i), -1);
  B.patch({ ...o, rows: rows - low, mat: rim, cols: 1, at: (i, j) => P((i + low) / rows, w / 2, j * lip), out: (i) => back(i + low) }); B.patch({ ...o, rows: rows - low, mat: rim, cols: 1, at: (i, j) => P((i + low) / rows, w / 2 + j * 0.18, lip), out: UP }); B.patch({ ...o, mat: skin, cols: 4, at: (i, j) => { const k = i / rows, b = (j / 4) * 1.7; return P(k, w / 2 + 0.18 * Math.cos(b * 0.4) + 0.28 * Math.sin((j / 4) * Math.PI) - w * 0.5 * (j / 4) ** 3, (i < low ? -0.12 : lip) - (j / 4) * (deep(k) + lip) * 0.98); }, uv, out });
  lathe(B, { mat: skin, at: O, segs: 28, solid, profile: [[r0 - w / 2 + 0.1, Math.max(floor, y0 - 0.4)], ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => [R(k) - w / 2 + 0.06, Y(k) - 0.02]), [0.001, y1]] }); const end = from + dir * turns * TAU, cap = (i, j) => { const a = end + (dir * j * Math.PI) / 14, r = (top * i) / 2; return add(O, [r * Math.sin(a), y1, r * Math.cos(a)]); };
  B.patch({ mat, solid, rows: 2, cols: 14, at: cap, uv: (i, j) => [j / 14, i / 2], out: UP }); B.patch({ mat: rim, solid, rows: 1, cols: 14, at: (i, j) => add(cap(2, j), UP, -i * 0.25), out: (i, j) => { const a = end + (dir * (j + 0.5) * Math.PI) / 14; return [Math.sin(a), 0, Math.cos(a)]; } }); return { at: (k, x = 0, y = 0) => P(k, x, y), R, Y, A, top: add(O, UP, y1), len: Math.hypot(((r0 + r1) / 2) * turns * TAU, y1 - y0) };
}

// ---- Roads for honey, which holds a ball on whichever way up it is (see `honeys` in flows.js) ----
// A path that rolls about its own length: `roll(s)` is how far, in radians.
export const twist = (fr, roll) => fr.map((f) => { const a = roll(f.s), c = Math.cos(a), s = Math.sin(a), flat = Math.hypot(f.f[0], f.f[2]) || 1; return { ...f, h: [f.f[0] / flat, 0, f.f[2] / flat], r: add(scale(f.r, c), f.u, -s), u: add(scale(f.u, c), f.r, s) }; });
// Straight on, up a wall and over the top of it: a hollow of radius R, `rise` metres of wall, and a rounded edge of radius r. `o` is { p, f }.
export function upwall(o, { R = 5, rise = 4, r = 2.5, before = 3, after = 3, gap = 0.5 }) {
  const { f } = o, side = [-f[2], 0, f[0]], out = [], q = Math.PI / 2; let s = 0, last = null; const put = (p, d) => { if (last) s += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); last = p; out.push({ p, s, h: f, f: add(scale(f, Math.cos(d)), UP, Math.sin(d)), u: add(scale(UP, Math.cos(d)), f, -Math.sin(d)), r: side }); }, run = (len, fn, first = 1) => { const n = Math.max(2, Math.round(len / gap)); for (let i = first; i <= n; i++) fn(i / n); };
  run(before, (k) => put(add(o.p, f, before * k), 0), 0); let b = last; run(R * q, (k) => { const a = k * q; put(add(add(b, f, R * Math.sin(a)), UP, R * (1 - Math.cos(a))), a); }); b = last; run(rise, (k) => put(add(b, UP, rise * k), q)); const c = last; run(r * q, (k) => { const a = k * q; put(add(add(c, f, r * (1 - Math.cos(a))), UP, r * Math.sin(a)), q - a); }); b = last; run(after, (k) => put(add(b, f, after * k), 0)); return out;
}

// A low wall all round a circle, with openings left in it. `holes` lists [heading from the middle, half its width in radians].
export function ringWall(K, c, r, holes, o = {}) {
  const P = (yaw) => [c[0] - Math.sin(yaw) * r, c[1], c[2] - Math.cos(yaw) * r], H = holes.map(([a, h]) => [mod(a - h, TAU), h * 2]).sort((a, b) => a[0] - b[0]);
  H.forEach(([a, h], k) => { const from = a + h, to = H[(k + 1) % H.length][0] + (k + 1 === H.length ? TAU : 0), n = Math.max(2, Math.ceil((to - from) / 0.12)); if (to - from > 0.1) kerb(K.Z, framesFrom(Array.from({ length: n + 1 }, (_, j) => P(from + ((to - from) * j) / n))), 0, o); });
}

// ---- Added for world 7, the way the sun goes at night ----
// A road of straight strokes with square corners, as if written with a reed pen. Gives the frames for slab() and lay().
export function strokes(pts, w, gap = 1.5) {
  const P = []; pts.forEach((p, i) => { if (!i) { P.push({ p, i }); return; } const a = pts[i - 1], l = Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]), at = (d) => add(a, add(p, a, -1), d / l), e = Math.min(w * 0.72, l * 0.45), n = Math.max(1, Math.round((l - 2 * e) / gap)); for (let k = 0; k <= n; k++) P.push({ p: at(e + ((l - 2 * e) * k) / n) }); P.push({ p, i }); });
  const way = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; return scale(d, 1 / l); }; let s = 0;
  return P.map(({ p }, i) => { if (i) s += Math.hypot(p[0] - P[i - 1].p[0], p[1] - P[i - 1].p[1], p[2] - P[i - 1].p[2]); const u = i ? way(P[i - 1].p, p) : way(p, P[1].p), v = i < P.length - 1 ? way(p, P[i + 1].p) : u, m = add(u, v), l = Math.hypot(...m) || 1, f = scale(m, 1 / l), h = Math.hypot(f[0], f[2]) || 1, cos = Math.max(0.4, l / 2); return { p, s, f, r: [-f[2] / h / cos, 0, f[0] / h / cos], u: UP }; });
}

// A switch in the floor. Whoever rolls on to it sets off what `rings()` lists.
export function plate(K, name, p, yaw, rings, { r = 1.05, h = 0.09, tag = 'plate', mat = 'plate', rim = 'platerim', opts = {} } = {}) {
  const body = K.moving(name, tag, { bounce: 0.05, give: { sag: h * 0.85, k: 170, c: 22, plate: rings }, ...opts, pose: () => ({ p: [p[0], p[1] + h, p[2]], q: quatAxis(0, 1, 0, yaw) }) }, (B) => { lathe(B, { mat, segs: 32, out: UP, profile: [[0.001, 0], [r, 0]], uv: (i, j) => [0.5 + i * 0.5 * Math.cos((j / 32) * TAU), 0.5 + i * 0.5 * Math.sin((j / 32) * TAU)] }); lathe(B, { mat: rim, segs: 32, out: UP, profile: [[r, 0], [r + 0.26, -h - 0.02]] }); });
  return { name, p, r, body };
}
// Something that does nothing until it is set off. `pose(u)` is where it is u seconds after that.
export const cued = (K, name, tag, { pose, T, stay = false, gone, plate: own, roam = 60, opts = {}, make }) => { const give = { cue: { pose, T, stay, gone } }, body = K.moving(name, tag, { roam, ...opts, give, pose: () => pose(0) }, make); if (own) give.plate = () => [body]; return body; }; // `plate`: it sets itself off

// A stone door that a switch lifts out of the way, for a while.
export function portcullis(K, name, fr, s, { w, h = 3, t = 0.6, lift = 2.9, up = 0.6, stay = 5, down = 1.8, mat = 'door', x = 0, opts = {} }) {
  const p = onPath(fr, s, x), q = quatAxis(0, 1, 0, yawOf(frameAt(fr, s).f)), T = up + stay + down, k = (u) => (u <= 0 || u >= T ? 0 : u < up ? ease01(u / up) : u < up + stay ? 1 : 1 - ease01((u - up - stay) / down));
  const body = cued(K, name, 'door', { T, roam: Math.max(4, lift + 1), opts: { bounce: 0.1, ...opts }, pose: (u) => ({ p: add(p, UP, lift * k(u)), q }), make: (B) => kerb(B, framesFrom([[-w / 2, 0.02, 0], [w / 2, 0.02, 0]]), 0, { h, t, mat }) });
  return { name, s, x, p, body, T, up, stay, k, open: (t, d = 0) => body.lit !== null && k(t + d - body.lit) > 0.7, left: (t) => (body.lit === null ? 0 : Math.max(0, up + stay + down * 0.25 - (t - body.lit))) };
}

// A round stone that drops out of the roof when it is set off, and rolls down the road after you.
export function boulder(K, name, tag, fr, { R = 1.8, v = 6.4, from = 1, end = fr.at(-1).s - 3, wait = 0.5, high = 7, kick = 5, opts = {}, make }) {
  const fall = 0.75, run = (u) => { const a = Math.max(0, u - wait - fall), ramp = 1.6; return from + (a < ramp ? (0.5 * v * a * a) / ramp : v * (a - ramp / 2)); }, T = wait + fall + 0.8 + (end - from) / v + 1.6;
  const s = (u) => Math.min(end + 3, run(u)), pose = (u) => { const at = run(u), o = ride(fr, Math.min(at, end + 2.5)), k = clamp((u - wait) / fall, 0, 1), over = Math.max(0, at - end) / v; return { p: add(o.p, UP, R + high * (1 - k * k) - 14 * over * over), q: quatMul(quatAxis(0, 1, 0, o.yaw), quatAxis(1, 0, 0, -(at - from) / R)) }; };
  const body = cued(K, name, tag, { T, pose, gone: (u) => u > T - 0.4, roam: end + 20, opts: { bounce: 0.2, kick, core: R * 0.8, ...opts }, make }); return { name, body, R, v, from, end, T, s, wait, at: (t) => (body.lit === null ? null : s(t - body.lit)) };
}

// A road that rolls itself out in front of you once it is set off, and after a while drops away again behind you. `roll` makes what it unrolls from.
export function unroll(K, tag, fr, { pitch = 1.4, w, v = 5.5, keep = 9, wait = 0.6, R = 1.15, thick = 0.1, hem = 0, mat, side = mat, opts = {}, roll }) { // `hem`: edges that curl up this high
  const L = fr.at(-1).s, n = Math.round(L / pitch), len = L / n, T = wait + L / v + keep + 2, list = [];
  for (let i = 0; i < n; i++) { const s = (i + 0.5) * len, f = between(fr, s), q = quatMul(quatAxis(0, 1, 0, yawOf(f.f)), quatAxis(1, 0, 0, Math.asin(clamp(f.f[1], -1, 1)))), on = wait + (s - len / 2) / v, off = on + keep; list.push(cued(K, `${tag}${i}`, tag, { T, roam: 24, opts: { bounce: 0.05, grip: 0.1, ...opts }, gone: (u) => u < on || u > off + 0.35, pose: (u) => ({ p: add(f.p, UP, u < on ? -20 : u < off ? 0.35 * (1 - ease01((u - on) / 0.25)) : -Math.min(20, 9 * (u - off) ** 2)), q }), make: (B) => { const F = framesFrom([[0, 0, len * 0.54], [0, 0, -len * 0.54]]); slabOf(B, F, { w, mat, side, edge: side, thick, border: 0.12, lip: 0.03 }); if (hem) for (const k of [-1, 1]) kerb(B, F, k * (w / 2 - 0.1), { h: hem, t: 0.2, mat: side }); } })); }
  const S = (u) => v * Math.max(0, u - wait), size = (u) => 0.3 + 0.7 * (1 - clamp(S(u) / L, 0, 1)), spool = cued(K, `${tag}roll`, `${tag}roll`, { T, roam: L + 20, opts: { bounce: 0.1, ...opts }, gone: (u) => u > wait + L / v, pose: (u) => { const s = S(u), o = ride(fr, Math.min(L, s)), k = size(u); return { p: add(o.p, UP, u > wait + L / v ? -50 : R * k + 0.05), q: quatMul(quatAxis(0, 1, 0, o.yaw), quatAxis(1, 0, 0, -s / (R * k))), k }; }, make: roll });
  return { fr, L, n, len, w, v, wait, keep, T, R, list, spool, all: [...list, spool], front: (t) => (spool.lit === null ? 0 : S(t - spool.lit)), left: (t, s) => (spool.lit === null ? 0 : wait + s / v + keep - (t - spool.lit)) };
}

// A long body that winds along a closed path: a serpent that crosses the road again and again. It is a row of balls; how it looks is up to the dressing.
export function slither(K, tag, pts, { count = 1, long, v, R = 0.95, gap = 1.35, opts = {} }) {
  const fr = framesFrom([...pts, pts[0]]), P = fr.at(-1).s, n = Math.ceil(long / gap), at = (s) => onPath(fr, mod(s, P)), head = (c, t) => mod(v * t + (c / count) * P, P);
  for (let c = 0; c < count; c++) for (let i = 0; i < n; i++) { const r = R * Math.min(1, 0.35 + (n - 1 - i) * 0.09); K.moving(`${tag}${c}_${i}`, tag, { bounce: 0.2, kick: 2.5, core: r * 0.75, ...opts, pose: (t) => ({ p: at(head(c, t) - i * gap), q: STILL }) }, (B) => { ball(B, { R: r, mat: 'silk' }); for (const o of B.parts) o.skip = true; }); }
  return { fr, P, n, count, long, v, R, gap, at, head, over: (s, t, spare = 1.6) => { for (let c = 0; c < count; c++) if (mod(head(c, t) - s + spare, P) < long + 2 * spare) return true; return false; }, due: (s, t) => { let d = 1e9; for (let c = 0; c < count; c++) d = Math.min(d, mod(s - head(c, t), P) / v); return d; } }; // `over`: whether any of it lies at that place of its path; `due`: seconds until a head gets there
}

// A great wheel standing across the way. Its pans stay level: on at the bottom on one side, off at the top on the other.
export function noria(K, tag, c, yaw, { R, n, P, dir = 1, w = 3.6, l = 3.2, opts = {}, make }) { // c is the hub
  const r = [Math.cos(yaw), 0, -Math.sin(yaw)], q = quatAxis(0, 1, 0, yaw), ang = (i, t) => dir * ((t / P) * TAU + (i / n) * TAU), at = (i, t) => { const a = ang(i, t); return add(add(c, r, R * Math.sin(a)), UP, -R * Math.cos(a)); };
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { grip: 0.9, bounce: 0.03, ...opts, pose: (t) => ({ p: at(i, t), q }) }, (B) => make(B, w, l, i));
  return { c, yaw, R, n, P, dir, w, l, r, v: (R * TAU) / P, ang, at, low: (t, lead = 0) => { for (let i = 0; i < n; i++) { const a = Math.atan2(Math.sin(ang(i, t + lead)), Math.cos(ang(i, t + lead))); if (Math.abs(a) * R < w * 0.27) return i; } return -1; } }; // `low`: which pan is at the bottom
}

// A patch of light that travels along a path. Where it falls there is a floor, and nowhere else.
export function limelight(K, tag, fr, { pitch = 1.5, w, v, long, every, off = 0, opts = {}, make }) {
  const L = fr.at(-1).s, n = Math.round(L / pitch), len = L / n, back = (s, t) => mod(v * t + off - s, every); // how far the front of the light has gone past s
  const tiles = lamps(K, tag, Array.from({ length: n }, (_, i) => { const s = (i + 0.5) * len, f = between(fr, s); return { s, p: f.p, yaw: yawOf(f.f), lit: (t) => back(s, t) < long }; }), { opts, make: (B, q, i) => make(B, len, i) });
  return { fr, L, n, len, w, v, long, every, tiles, back, spots: (t) => { const o = []; for (let s = mod(v * t + off, every) - every; s < L + long; s += every) o.push(s); return o; }, front: (t, near) => { const f = mod(v * t + off, every), k = Math.round((near - f) / every); return f + k * every; } }; // `spots`: the fronts of all the patches now under way
}

// Pieces on a board that move a square at a time, all together, each with a hop.
export function pawns(K, tag, spots, list, { P, move = 0.5, hop = 1, opts = {}, make }) {
  const N = spots.length, go = ({ from, dir, x = 0 }, t) => { const n = steps(t, P, move), i = Math.floor(n), f = n - i, a = mod(from + dir * i, N), b = mod(a + dir, N), A = spots[a], B = spots[b], under = Math.abs(a - b) > 1, side = (q) => add(q.p, q.r, x * dir); return { p: under ? add(side(f < 0.5 ? A : B), UP, -9) : add(add(scale(side(A), 1 - f), side(B), f), UP, hop * Math.sin(Math.PI * f)), under, a, b, f, yaw: A.yaw }; };
  return list.map((o, i) => { K.moving(`${tag}${i}`, tag, { bounce: 0.4, kick: 2.5, ...opts, absent: (t) => go(o, t).under, pose: (t) => ({ p: go(o, t).p, q: STILL }) }, (B) => make(B, o, i)); return { ...o, i, name: `${tag}${i}`, at: (t) => go(o, t) }; });
}

// People walking across the road one after another, out of one wall and into the other, with a step in their walk. `rows` lists { s, dir, off }.
export function procession(K, tag, fr, rows, { gap, n, v, sway = 0.7, beat = 0.9, opts = {}, make }) {
  const wide = n * gap, X = ({ dir, off }, i, t) => dir * (mod(v * (t - ((sway * beat) / TAU) * Math.sin((t / beat) * TAU)) + off + i * gap, wide) - wide / 2);
  rows.forEach((o, r) => { const yaw = yawOf(frameAt(fr, o.s).f); for (let i = 0; i < n; i++) K.moving(`${tag}${r}_${i}`, tag, { bounce: 0.3, kick: 3, ...opts, pose: (t) => ({ p: onPath(fr, o.s, X(o, i, t)), q: quatAxis(0, 1, 0, yaw) }) }, (B) => make(B, o, i, r)); });
  return { rows, gap, n, v, X, clear: (r, t, x, dur, spare = 1.35) => { for (let k = 0; k <= dur; k += 0.08) for (let i = 0; i < n; i++) if (Math.abs(X(rows[r], i, t + k) - x) < spare) return false; return true; }, hole: (r, t, x) => { const q = rows[r], a = mod(X(q, 0, t) + gap / 2 - x, gap); return x + (a > gap / 2 ? a - gap : a); } }; // `hole`: the middle of the gap nearest to x
}

// Spikes that come up out of the floor, showing their tips first.
export function spikes(K, name, tag, p, yaw, { P, on = 0.6, off = 0, warn = 0.55, high = 0.95, opts = {}, make }) {
  const up = (t) => { const u = mod(t + off, P); return u < warn ? 0.14 * ease01(u / 0.15) : u < warn + 0.22 ? 0.14 + 0.86 * ((u - warn) / 0.22) : u < warn + 0.22 + on ? 1 : 1 - ease01((u - warn - 0.22 - on) / 0.35); };
  K.moving(name, tag, { bounce: 0.2, kick: 5, ...opts, pose: (t) => ({ p: add(p, UP, -(high + 0.12) * (1 - up(t))), q: quatAxis(0, 1, 0, yaw) }) }, make); return { name, p, P, off, up, clear: (t, d) => { for (let k = 0; k <= d; k += 0.05) if (up(t + k) > 0.12) return false; return true; } };
}

// A soft spot that swallows whoever lingers on it. It lies flush in a hole of the road.
export const mire = (K, name, p, r, { sag = 1.9, k = 0.42, c = 2.1, mat = 'mire', opts = {} } = {}) => ({ name, p, r, body: K.moving(name, 'mire', { grip: 1.1, bounce: 0, give: { sag, k, c }, ...opts, pose: () => ({ p, q: STILL }) }, (B) => lathe(B, { mat, segs: 32, out: UP, profile: [[0.001, -0.07], [r * 0.55, -0.05], [r * 0.85, -0.02], [r + 0.03, 0]], uv: (i, j) => { const q = [0, 0.55, 0.85, 1][i] / 2; return [0.5 + q * Math.cos((j / 32) * TAU), 0.5 + q * Math.sin((j / 32) * TAU)]; } })) });

// A pair of scales: whichever pan is stood on goes down, and the other comes up as far. `spots` are the two middles.
export function scales(K, name, tag, spots, { sag = 2.4, k = 5, c = 4.4, opts = {}, make }) {
  const two = spots.map((p, i) => K.moving(`${name}${i}`, tag, { grip: 0.5, bounce: 0.03, give: { sag, k, c }, ...opts, pose: () => ({ p, q: STILL }) }, (B) => make(B, i))); two[0].give.mate = two[1]; two[1].give.mate = two[0]; return { name, spots, sag, two };
}
// A beam on a pivot. It rests with its near end down, and tips over once you are past the middle.
export const seesaw = (K, name, tag, c, yaw, { len, tip = 0.15, k = 16, c: slow = 5, opts = {}, make }) => ({ name, c, yaw, len, tip, body: K.moving(name, tag, { grip: 0.2, bounce: 0.05, give: { nod: { per: 0.12, max: tip, k, c: slow, along: [-Math.sin(yaw), -Math.cos(yaw)], rest: -tip } }, ...opts, pose: () => ({ p: c, q: quatAxis(0, 1, 0, yaw) }) }, (B) => make(B, len)) });

// A boat that goes where the weight in it is: roll forward and it sets off, faster the further forward you are.
export function rower(K, name, tag, fr, { per = 2.6, top = 6.5, acc = 3.6, opts = {}, make }) {
  const L = fr.at(-1).s, pose = (s) => { const o = ride(fr, s); return { p: o.p, q: quatAxis(0, 1, 0, o.yaw) }; }, dir = (s) => { const { yaw } = ride(fr, s); return [-Math.sin(yaw), -Math.cos(yaw)]; };
  const body = K.moving(name, tag, { grip: 0.9, bounce: 0.05, roam: L + 10, give: { glide: { L, pose, dir, per, top, acc } }, ...opts, pose: () => pose(0) }, make); return { name, fr, L, body, pose, dir, top, per, now: () => pose(body.run.s), v: () => scale(ride3(fr, body.run.s), body.run.v) };
}
const ride3 = (fr, s) => { const { yaw } = ride(fr, s); return [-Math.sin(yaw), 0, -Math.cos(yaw)]; };

// A floor that goes up by itself once somebody stands on it, waits at the top, and comes down again.
export function uplift(K, name, tag, c, { H, T, wait = 1, hold = 4, back = 3, yaw = 0, opts = {}, make }) {
  const y = (u) => (u < wait ? 0 : u < wait + T ? H * ease((u - wait) / T) : u < wait + T + hold ? H : H * (1 - ease01((u - wait - T - hold) / back))), ease = (k) => { const a = 0.12, v = 1 / (1 - a); return k < a ? (0.5 * v * k * k) / a : k > 1 - a ? 1 - (0.5 * v * (1 - k) ** 2) / a : v * (k - a / 2); };
  const body = cued(K, name, tag, { T: wait + T + hold + back + 0.5, plate: true, roam: H + 4, opts: { grip: 0.4, bounce: 0.03, ...opts }, pose: (u) => ({ p: add(c, UP, y(u)), q: quatAxis(0, 1, 0, yaw) }), make }); return { name, c, H, T, wait, hold, body, y, up: (t) => (body.lit === null ? 0 : y(t - body.lit)) };
}
// A pair of wings hinged at the edges of the road, that beat open and shut across it.
export function wings(K, tag, fr, s, { w, h = 1.7, P = 4, off = 0, shut = 0.35, move = 0.8, t: thick = 0.24, wide = 1.45, opts = {}, make }) {
  const p = onPath(fr, s), f = frameAt(fr, s), yaw = yawOf(f.f), span = w / 2 - 0.12; // `wide` is how far they swing
  const open = (t) => { const u = mod(t + off, P), still = P * shut; return u < still ? 0 : u < still + move ? ease01((u - still) / move) : u < P - move ? 1 : 1 - ease01((u - P + move) / move); };
  for (const k of [-1, 1]) K.moving(`${tag}_${k > 0 ? 'r' : 'l'}`, tag.replace(/\d+$/, ''), { bounce: 0.25, kick: 1.5, ...opts, pose: (t) => ({ p: onPath(fr, s, (k * w) / 2), q: quatAxis(0, 1, 0, yaw + k * -wide * open(t)) }) }, (B) => make(B, k, span, h, thick));
  return { s, p, w, yaw, P, off, open, clear: (t, d) => { for (let q = 0; q <= d; q += 0.05) if (open(t + q) < 0.72) return false; return true; } };
}

// ---- Added for world 8, the kitchen ----
// Plates that ride round a closed path one behind another, for ever, like sushi on its belt. `next(s, t)`: seconds until one of them is at that place of the path.
export function carousel(K, tag, fr, { n, v, y = 0, opts = {}, make }) {
  const L = fr.at(-1).s, gap = L / n, at = (i, t) => mod(v * t + i * gap, L), pose = (i, t) => { const o = ride(fr, at(i, t), 0, y); return { p: o.p, q: quatAxis(0, 1, 0, o.yaw) }; };
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { grip: 0.9, bounce: 0.03, ...opts, pose: (t) => pose(i, t) }, (B) => make(B, i));
  return { tag, fr, L, n, v, gap, at, pose, next: (s, t, ok = () => true) => { let d = 1e9; for (let i = 0; i < n; i++) if (ok(i)) d = Math.min(d, mod(s - at(i, t), L) / v); return d; }, near: (p, t, ok = () => true) => { let b = 1e9, k = 0; for (let i = 0; i < n; i++) { if (!ok(i)) continue; const q = pose(i, t).p, d = Math.hypot(q[0] - p[0], q[2] - p[2]); if (d < b) { b = d; k = i; } } return k; }, vel: (i, t) => scale(add(pose(i, t + 0.05).p, pose(i, t - 0.05).p, -1), 10) };
}

// A cleaver that slices its way across a board: chop, a step aside, chop, and back again. It lies along the road; `x(t)` is where it is, `up(t)` how high its edge is.
export function cleaver(K, name, fr, s, { reach, step = 0.8, P = 0.42, high = 1.7, off = 0, long = 3.4, opts = {}, make }) {
  const n = Math.max(1, Math.round((2 * reach) / step)), beat = (t) => { const u = (t + off) / P, i = Math.floor(u), f = u - i, k = (j) => { const m = mod(j, 2 * n); return (m < n ? m : 2 * n - m) * step - n * step / 2; }; return { x: k(i) + (k(i + 1) - k(i)) * ease01(clamp((f - 0.2) / 0.5, 0, 1)), up: f < 0.22 ? 0 : f < 0.62 ? high * ease01((f - 0.22) / 0.4) : high * (1 - ease01((f - 0.62) / 0.38)) }; };
  const o = frameAt(fr, s), q = quatAxis(0, 1, 0, yawOf(o.f)); K.moving(name, 'cleaver', { bounce: 0.2, kick: 4, ...opts, pose: (t) => { const b = beat(t); return { p: onPath(fr, s, b.x, b.up + 0.03), q }; } }, (B) => make(B, long));
  return { name, s, reach, P, long, high, x: (t) => beat(t).x, up: (t) => beat(t).up, clear: (t, x, d = 0.8, wide = 1.15) => { for (let k = 0; k <= d; k += 0.08) if (Math.abs(beat(t + k).x - x) < wide) return false; return true; } };
}

// A grater: rows of raised teeth on a slope, every other row set over by half. `free(row, col)` leaves one out.
export function grater(B, fr, { w, pitch = 2.2, cols = 4, r = 0.62, h = 0.3, from = 2, to = fr.at(-1).s - 2, mat, free = () => false }) {
  const list = []; for (let i = 0, s = from; s <= to; s += pitch, i++) { const n = i % 2 ? cols - 1 : cols, gap = w / cols; for (let j = 0; j < n; j++) { if (free(i, j)) continue; const x = (j - (n - 1) / 2) * gap, f = frameAt(fr, s), p = onPath(fr, s, x); list.push({ p, s, x, i, j }); const rings = 4, segs = 12; B.patch({ mat, rows: rings, cols: segs, at: (a, b) => { const k = a / rings, g = (b / segs) * TAU; return add(add(add(p, f.r, r * (1 - k) * Math.cos(g)), f.f, r * (1 - k) * Math.sin(g)), f.u, h * (1 - (1 - k) ** 2) - 0.02); }, uv: (a, b) => [b / segs, a / rings], out: UP }); } }
  return list;
}

// A long noodle turned like a skipping rope by somebody on each side of the road. `dir` 1 sweeps the floor the way you are going, -1 against you. `due(t)`: seconds until it next comes past the floor.
export function skipping(K, name, fr, s, { span, R = 2.7, r = 0.17, P, dir = 1, off = 0, low = 0.1, opts = {} }) {
  const f = frameAt(fr, s), yaw = yawOf(f.f), hub = onPath(fr, s, 0, R + r + low), n = 22, ang = (t) => dir * (TAU * (t + off)) / P, axis = f.r;
  K.moving(name, 'rope', { bounce: 0.1, grip: 0.2, ...opts, pose: (t) => ({ p: hub, q: quatMul(quatAxis(axis[0], axis[1], axis[2], ang(t)), quatAxis(0, 1, 0, yaw)) }) }, (B) => { const at = (k) => { const u = 2 * k - 1; return [(u * span) / 2, -R * Math.min(1, 1.18 * (1 - u ** 4) ** 0.8), 0]; }, pts = framesFrom(Array.from({ length: n + 1 }, (_, i) => { const p = at(i / n); return [p[0], p[1], 0]; }));
    B.patch({ mat: 'rope', rows: n, cols: 8, at: (i, j) => { const a = (j / 8) * TAU, p = at(i / n), q0 = at(Math.max(0, i / n - 0.02)), q1 = at(Math.min(1, i / n + 0.02)), l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), nx = -(q1[1] - q0[1]) / l, ny = (q1[0] - q0[0]) / l; return [p[0] + nx * r * Math.cos(a), p[1] + ny * r * Math.cos(a), r * Math.sin(a)]; }, uv: (i, j) => [j / 8, pts[i].s], out: (i, j) => { const a = ((j + 0.5) / 8) * TAU, p = at((i + 0.5) / n); void p; return [0, Math.cos(a), Math.sin(a)]; } }); });
  return { name, s, span, R, r, P, dir, hub, yaw, ang, due: (t) => mod(-(t + off), P) };
}

// A wok, or any deep bowl, whose handle is jerked every P seconds. Whoever sits in it is thrown to `to`, `T` seconds away. The throw itself is one of the `tossers` in flows.js.
export function wok(K, name, c, { R = 3.2, deep = 1.5, P, off = 0, to, T = 1.2, mat = 'iron', skin = mat, rim = mat, opts = {}, make }) {
  const d = [to[0] - c[0], 0, to[2] - c[2]], l = Math.hypot(...d) || 1, f = [d[0] / l, 0, d[2] / l], r = [-f[2], 0, f[0]], tip = (t) => { const u = mod(t + off, P), left = P - u; return u < 0.16 ? -0.16 + 0.42 * ease01(u / 0.16) : u < 1 ? 0.26 * (1 - ease01((u - 0.16) / 0.84)) : left < 0.7 ? -0.16 * ease01((0.7 - left) / 0.6) : 0; }; // first back, and then up it goes
  K.moving(name, 'wok', { grip: 0.2, bounce: 0.1, ...opts, pose: (t) => ({ p: c, q: quatAxis(-r[0], -r[1], -r[2], -tip(t)) }) }, (B) => { const N = 9, prof = Array.from({ length: N + 1 }, (_, i) => { const k = i / N; return [Math.max(0.001, R * Math.sin(k * 1.25) / Math.sin(1.25)), (deep * (1 - Math.cos(k * 1.25))) / (1 - Math.cos(1.25))]; }); lathe(B, { mat, segs: 36, out: UP, profile: prof, uv: (i, j) => { const k = prof[i][0] / R / 2, a = (j / 36) * TAU; return [0.5 + k * Math.cos(a), 0.5 + k * Math.sin(a)]; } }); lathe(B, { mat: rim, segs: 36, profile: [[R, deep], [R + 0.16, deep + 0.05], [R + 0.2, deep - 0.1]] }); lathe(B, { mat: skin, segs: 36, profile: prof.map(([a, b]) => [a + 0.12 * (a / R), b - 0.14]) }); make?.(B, f, r); });
  return { name, c, R, deep, P, off, to, T, r: R * 0.92, f, side: r, due: (t) => P - mod(t + off, P) };
}

// A pancake that is turned over every P seconds, and trembles first. Both of its faces are floor. `safe(t)`: seconds left before it goes.
export function flips(K, tag, spots, { R, thick = 0.42, P, move = 0.55, warn = 0.6, opts = {}, make }) {
  return spots.map(({ p, yaw, off = 0, dir = 1 }, i) => {
    const r = [Math.cos(yaw), 0, -Math.sin(yaw)], ang = (t) => { const n = steps(t, P, move, off), u = mod(t + off, P), k = P - u; return dir * n * Math.PI + (k < warn ? 0.035 * Math.sin(k * 42) * (1 - k / warn) : 0); }, hop = (t) => { const u = mod(t + off, P); return u < move ? 1.1 * Math.sin((u / move) * Math.PI) : 0; };
    K.moving(`${tag}${i}`, tag, { grip: 0.4, bounce: 0.05, ...opts, pose: (t) => ({ p: [p[0], p[1] - thick / 2 + hop(t), p[2]], q: quatMul(quatAxis(r[0], 0, r[2], ang(t)), quatAxis(0, 1, 0, yaw)) }) }, (B) => { for (const k of [1, -1]) lathe(B, { mat: k > 0 ? 'griddled' : 'batter', segs: 30, out: [0, k, 0], profile: [[0.001, (k * thick) / 2], [R * 0.78, (k * thick) / 2], [R, k * thick * 0.22]], uv: (a, j) => { const q = [0, 0.39, 0.5][a]; return [0.5 + q * Math.cos((j / 30) * TAU), 0.5 + q * Math.sin((j / 30) * TAU)]; } }); lathe(B, { mat: 'batter', segs: 30, profile: [[R, thick * 0.22], [R, -thick * 0.22]] }); make?.(B, i); });
    return { p, yaw, off, i, R, name: `${tag}${i}`, safe: (t) => { const u = mod(t + off, P); return u < move ? 0 : P - u; } };
  });
}

// A pair of chopsticks for a bridge: you roll in the groove between them. They are held at the far end, and every P seconds their tips open. `shut(t)`: seconds for which they stay together yet.
export function chopsticks(K, name, a, b, { P, open = 1.1, move = 0.35, wide = 0.17, off = 0, half = 0.42, r = 0.2, mat = 'lacquer', opts = {} }) {
  const d = add(b, a, -1), L = Math.hypot(...d), flat = Math.hypot(d[0], d[2]), yaw = yawOf([d[0] / flat, 0, d[2] / flat]), side = [Math.cos(yaw), 0, -Math.sin(yaw)], pitch = Math.asin(d[1] / L), gape = (t) => { const u = mod(t + off, P); return u < move ? ease01(u / move) : u < move + open ? 1 : u < 2 * move + open ? 1 - ease01((u - move - open) / move) : 0; };
  for (const k of [-1, 1]) K.moving(`${name}${k > 0 ? 'r' : 'l'}`, 'stick', { bounce: 0.05, grip: 0.1, ...opts, pose: (t) => ({ p: add(b, side, k * half), q: quatMul(quatAxis(0, 1, 0, yaw - k * wide * gape(t)), quatAxis(1, 0, 0, pitch)) }) }, (B) => { const n = 12, R = (i) => r * (0.72 + 0.5 * (i / n)); B.patch({ mat, rows: n, cols: 10, at: (i, j) => { const q = (j / 10) * TAU, z = L + 0.9 - ((L + 1.8) * i) / n; return [R(i) * Math.cos(q), -r - 0.02 + R(i) * Math.sin(q), z]; }, uv: (i, j) => [j / 10, i / n], out: (i, j) => { const q = ((j + 0.5) / 10) * TAU; return [Math.cos(q), Math.sin(q), 0]; } }); });
  return { name, a, b, L, P, yaw, gape, shut: (t) => { const u = mod(t + off, P), busy = 2 * move + open; return u < busy ? 0 : P - u; } };
}

// A whisk that goes round and round a bowl, now near the middle and now far out. It is a round thing to run into.
export function whisk(K, name, c, { near, far, P, k = 2.4, off = 0, r = 1.15, h = 2.4, dir = 1, opts = {}, make }) {
  const at = (t) => { const a = dir * (TAU * (t + off)) / P, q = near + (far - near) * (0.5 + 0.5 * Math.cos((TAU * k * (t + off)) / P)); return [c[0] + q * Math.cos(a), c[1], c[2] + q * Math.sin(a)]; };
  K.moving(name, 'whisk', { bounce: 0.3, kick: 4.5, ...opts, pose: (t) => ({ p: at(t), q: quatAxis(0, 1, 0, dir * t * 7) }) }, (B) => { post(B, { mat: 'steel', profile: [[r * 0.75, 0.02], [r, 0.5], [r * 0.92, 1.3], [r * 0.35, h]], segs: 16 }); make?.(B); });
  return { name, c, r, at, clear: (p, t, d = 0.6, wide = r + 0.9) => { for (let u = 0; u <= d; u += 0.1) { const q = at(t + u); if (Math.hypot(q[0] - p[0], q[2] - p[2]) < wide) return false; } return true; } };
}

// Things afloat in a sink that fills and drains: they all go up and down with the water. `level(t)` runs from 0 to 1.
export function afloat(K, tag, spots, { rise, P, move = 2.6, off = 0, bob = 0.06, give = { sag: 0.35, k: 16, c: 5 }, opts = {}, make }) {
  const level = (t) => updown(t, P, move, off), list = spots.map((s, i) => { const at = (t) => add(s.p, UP, rise * level(t) + bob * Math.sin(t * 1.9 + i * 2.1)); K.moving(`${tag}${i}`, tag, { grip: 0.5, bounce: 0.05, give, roam: 1, ...opts, pose: (t) => ({ p: at(t), q: STILL }) }, (B) => make(B, s, i)); return { ...s, i, at, name: `${tag}${i}` }; });
  return { list, level, rise, P, move, up: (t) => { const u = mod(t + off, P) - P / 2; return u > move && u < P / 2 ? P / 2 - u : 0; }, low: (t) => { const u = mod(t + off, P); return u > move && u < P / 2 ? P / 2 - u : 0; } }; // seconds for which the water stays high, or low
}

// A rolling pin as wide as the road, rolling to and fro along it between `from` and `to`, with a rest at each end.
export function pin(K, name, fr, { from, to, P, R = 1.05, w, off = 0, move = P * 0.42, opts = {}, make }) {
  const s = (t) => from + (to - from) * (1 - updown(t, P, move, off)), turn = (t) => -s(t) / R; // it rolls without slipping
  K.moving(name, 'pin', { bounce: 0.2, kick: 2.5, ...opts, pose: (t) => { const o = ride(fr, s(t), 0, R + 0.04), a = o.yaw; return { p: o.p, q: quatMul(quatAxis(0, 1, 0, a), quatAxis(1, 0, 0, turn(t))) }; } }, (B) => { lathe(B, { mat: 'pin', segs: 22, turn: (q) => [q[1], q[0], q[2]], profile: [[0.001, -w / 2], [R - 0.1, -w / 2], [R, -w / 2 + 0.1], [R, w / 2 - 0.1], [R - 0.1, w / 2], [0.001, w / 2]] }); make?.(B); });
  return { name, fr, from, to, P, R, w, s, v: (t) => (s(t + 0.05) - s(t - 0.05)) * 10 };
}

// A round table made of rings that turn, each its own way. `rings` lists { r0, r1, w } from the middle out, w in radians a second. `make(B, ring, i)` may put things on them.
export function susan(K, tag, c, rings, { y = 0, thick = 0.5, opts = {}, mats, rim, make }) {
  rings.forEach(({ r0, r1, w, off = 0 }, i) => K.moving(`${tag}${i}`, tag, { grip: 0.9, bounce: 0.05, ...opts, pose: (t) => ({ p: add(c, UP, y), q: quatAxis(0, 1, 0, w * t + off) }) }, (B) => { const a = Math.max(0.001, r0), n = 64; lathe(B, { mat: mats[i], segs: n, out: UP, profile: [[a, 0], [(a + r1) / 2, 0], [r1, 0]], uv: (k, j) => { const q = [a, (a + r1) / 2, r1][k] / r1 / 2; return [0.5 + q * Math.cos((j / n) * TAU), 0.5 + q * Math.sin((j / n) * TAU)]; } }); lathe(B, { mat: rim, segs: n, profile: [[r1, 0], [r1, -thick]] }); if (r0 > 0.1) lathe(B, { mat: rim, segs: n, profile: [[a, 0], [a, -thick]], out: (k, j) => { const q = ((j + 0.5) / n) * TAU; return [-Math.cos(q), 0, -Math.sin(q)]; } }); make?.(B, rings[i], i); }));
  return { tag, c, rings, flow: (p, i) => { const w = rings[i].w; return [w * (p[2] - c[2]), 0, -w * (p[0] - c[0])]; }, where: (i, r, a, t) => { const q = rings[i].w * t + (rings[i].off ?? 0) + a; return [c[0] - r * Math.sin(q), c[1] + y, c[2] - r * Math.cos(q)]; } }; // `flow`: how fast the floor of ring i is moving under p
}

// Floor that fills the wedge between a straight edge and something round, or between two round things that touch. `o(x, y, ahead)` places it; near(x) and far(x) are its two edges, X how wide it reaches to each side.
export function webbing(B, o, near, far, X, { mat, skin = mat, thick = 0.3, low = 0.02, from = 0.25 } = {}) {
  const n = 7; for (const k of [-1, 1]) { const x = (i) => k * (from + ((X - from) * i) / n), a = (i) => near(x(i)), b = (i) => Math.max(a(i), far(x(i))), at = (i, z, y = -low) => o(x(i), y, z);
    B.patch({ mat, rows: n, cols: 1, at: (i, j) => at(i, j ? b(i) : a(i)), uv: (i, j) => [x(i) / 3, (j ? b(i) : a(i)) / 3], out: UP }); B.patch({ mat: skin, rows: n, cols: 1, at: (i, j) => at(i, j ? b(i) : a(i), -thick), uv: (i, j) => [x(i) / 3, (j ? b(i) : a(i)) / 3], out: [0, -1, 0] });
    const e = add(o(k, 0, 0), o(0, 0, 0), -1); B.patch({ mat: skin, rows: 1, cols: 1, at: (i, j) => at(n, j ? b(n) : a(n), i ? -thick : -low), uv: (i, j) => [j, i], out: e }); }
}
export const cheeks = (B, o, R, { gap = 0.12, X = R * 0.86, room = 0.06, ...more } = {}) => webbing(B, o, () => -0.02, (x) => R + gap - Math.sqrt(Math.max(0, (R + room) ** 2 - x * x)), X, more); // from an edge to a round thing whose middle lies R + gap ahead
export const gussets = (B, a, b, R, { X = R * 0.8, room = 0.06, ...more } = {}) => { const d = add(b, a, -1), D = Math.hypot(d[0], d[2]), f = [d[0] / D, 0, d[2] / D], r = [-f[2], 0, f[0]], c = (x) => Math.sqrt(Math.max(0, (R + room) ** 2 - x * x)), y = (z) => (d[1] * z) / D; webbing(B, (x, h, z) => add(add(add(a, r, x), f, z), UP, h + y(z)), c, (x) => D - c(x), X, more); }; // between two of the same size

// ---- Added for world 9, the folded world ----
// A flat floor with straight sides, from a list of corners in order. Its middle is wherever they balance.
export function plaza(B, pts, { mat, side = mat, thick = 0.4, y = 0 }) {
  const n = pts.length, c = scale(pts.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / n), up = (p, h) => add(p, UP, h + y), uv = (p) => [p[0] / 3, p[2] / 3];
  B.patch({ mat, rows: 1, cols: n, at: (i, j) => up(i ? pts[j % n] : c, 0), uv: (i, j) => uv(i ? pts[j % n] : c), out: UP }); B.patch({ mat: side, rows: 1, cols: n, at: (i, j) => up(i ? pts[j % n] : c, -thick), uv: (i, j) => uv(i ? pts[j % n] : c), out: [0, -1, 0] });
  for (let j = 0; j < n; j++) { const a = pts[j], b = pts[(j + 1) % n]; B.patch({ mat: side, rows: 1, cols: 1, at: (i, k) => up(k ? b : a, i ? -thick : 0), uv: (i, k) => [k, i], out: add(scale(add(a, b), 0.5), c, -1) }); }
}
// The corners of the smallest straight-sided shape that holds all of `pts`, seen from above.
export function hull(pts) { const P = [...pts].sort((a, b) => a[0] - b[0] || a[2] - b[2]), turn = (a, b, c) => (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && turn(o.at(-2), o.at(-1), p) <= 1e-9) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(P), ...half(P.reverse())]; }

// A road folded to and fro like a paper fan: gentle ridges all the way along. `mat2` is for every other face.
export function pleats(B, fr, { w, pitch = 3, high = 0.3, mat, mat2 = mat, side = mat, thick = 0.14, from = 0, to = fr.at(-1).s }) {
  const n = 2 * Math.round((to - from) / pitch), at = (i, x, y) => onPath(fr, from + ((to - from) * i) / n, x, (i % 2 ? high : 0) + y), h = w / 2;
  for (let i = 0; i < n; i++) { const m = i % 2 ? mat2 : mat; B.patch({ mat: m, rows: 1, cols: 1, at: (a, b) => at(i + a, b ? h : -h, 0), uv: (a, b) => [(b * w) / 3, ((i + a) * pitch) / 6], out: UP }); B.patch({ mat: side, rows: 1, cols: 1, at: (a, b) => at(i + a, b ? h : -h, -thick), out: [0, -1, 0] }); for (const k of [-1, 1]) B.patch({ mat: side, rows: 1, cols: 1, at: (a, b) => at(i + a, k * h, b ? -thick : 0), out: scale(frameAt(fr, from).r, k) }); }
  return { from, to, n, high, pitch };
}
// One stiff sheet, hinged at its near edge, which lies at the origin; it reaches along -z.
const sheet = (B, len, w, { mat, side = mat, thick = 0.1, edge = side, border = 0.14, lift = 0 }) => slabOf(B, framesFrom([[0, lift, 0], [0, lift, -len]]), { w, mat, side, edge, thick, border, lip: 0.03 });

// A bridge folded like the bellows of an accordion. It hangs on to `a` and reaches all the way to `b` for `on` seconds, then draws in to `tight` of its length for `off`. `left(t)`: how long it will still reach.
export function bellows(K, tag, a, b, { n = 8, w, on = 3, off = 1.2, move = 1, shift: later = 0, tight = 0.75, mat, mat2 = mat, side = mat, opts = {}, make }) {
  const d = add(b, a, -1), D = Math.hypot(d[0], d[2]), f = [d[0] / D, 0, d[2] / D], yaw = yawOf(f), rise = d[1], flat = 0.11, l = D / (n * Math.cos(flat)), P = on + off + 2 * move;
  const k = (t) => { const u = mod(t + later, P); return u < on ? 0 : u < on + move ? ease01((u - on) / move) : u < on + move + off ? 1 : 1 - ease01((u - on - move - off) / move); }, ang = (t) => { const e = 1 - k(t) * (1 - tight); return Math.acos(clamp(e * Math.cos(flat), 0, 1)); };
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { bounce: 0.1, grip: 0.3, ...opts, pose: (t) => { const o = ang(t), s = i * l * Math.cos(o), up = i % 2 === 0; return { p: add(add(a, f, s), UP, (up ? 0 : l * Math.sin(o)) + (rise * s) / D), q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, (up ? o : -o) + Math.atan2(rise, D))) }; } }, (B) => { sheet(B, l, w, { mat: i % 2 ? mat2 : mat, side }); make?.(B, i); });
  return { a, b, n, w, l, D, P, ang, k, left: (t) => { const u = mod(t + later, P); return u < on ? on - u : 0; } };
}

// A piece of the road that pops up into a tent, like the scenery in a pop-up book, and lies flat again. `half` is how far it reaches along the road each way. `flat(t, d)`: it lies down now and for d seconds.
export function tent(K, name, p, yaw, { half = 1.25, w, P, on = 1.4, off = 0, move = 0.45, warn = 0.6, steep = 1.02, mat, side = mat, tag = 'popup', opts = {}, make }) {
  const ang = (t) => { const u = mod(t + off, P); return steep * (u < move ? ease01(u / move) : u < move + on ? 1 : u < 2 * move + on ? 1 - ease01((u - move - on) / move) : u > P - warn ? 0.035 * (1 - Math.cos((u - P + warn) * 30)) : 0); }, f = [-Math.sin(yaw), 0, -Math.cos(yaw)];
  for (const k of [0, 1]) K.moving(`${name}${'ab'[k]}`, tag, { bounce: 0.2, kick: 1.5, ...opts, pose: (t) => { const a = ang(t); return { p: add(add(p, f, (k ? 1 : -1) * half * Math.cos(a)), UP, 0.035), q: quatMul(quatAxis(0, 1, 0, yaw + k * Math.PI), quatAxis(1, 0, 0, a)) }; } }, (B) => { sheet(B, half * 0.995, w, { mat, side, thick: 0.06, border: 0.08 }); make?.(B, k); });
  return { name, p, yaw, half, w, P, off, ang, flat: (t, d = 0) => { for (let u = 0; u <= d + 1e-6; u += 0.12) if (ang(t + u) > 0.1) return false; return true; } };
}

// A map that unfolds itself square by square once it is set off, and lets go again behind you. `turns` has 0 for straight on, 1 for left and -1 for right, one for every square.
export function foldout(K, tag, o, turns, { size = 3.6, beat = 0.5, keep = 7, wait = 0.5, mats, side, opts = {}, make }) {
  let c = o(0, 0, -size / 2), yaw = yawOf(o.f); const cells = turns.map((k) => { yaw += (k * Math.PI) / 2; const f = [-Math.sin(yaw), 0, -Math.cos(yaw)]; c = add(c, f, size); return { c, yaw, f, hinge: add(c, f, -size / 2) }; }), n = cells.length, T = wait + n * beat + keep + 2.5, fold = 0.42;
  const list = cells.map((q, i) => { const go = wait + i * beat, off = go + keep + 0.6, ang = (u) => (u < go ? Math.PI : u < go + fold ? Math.PI * (1 - ease01((u - go) / fold)) : u < off ? 0 : -1.4 * ease01((u - off) / 0.5)); return cued(K, `${tag}${i}`, tag, { T, roam: 26, opts: { bounce: 0.05, ...opts }, gone: (u) => ang(u) > 1.1 || u < go || u > off + 0.15, pose: (u) => ({ p: add(q.hinge, UP, u < go - 0.02 ? -30 : u > off ? -Math.min(24, 11 * (u - off) ** 2) : 0.012 * ((i % 3) - 1)), q: quatMul(quatAxis(0, 1, 0, q.yaw), quatAxis(1, 0, 0, ang(u))) }), make: (B) => { sheet(B, size, size, { mat: mats[i % mats.length], side }); make?.(B, i, q); } }); });
  const lit = () => list[0].lit; return { cells, n, size, beat, keep, wait, T, list, out: (t) => (lit() === null ? -1 : Math.floor((t - lit() - wait - fold * 0.7) / beat)), left: (t, i) => (lit() === null ? 0 : wait + i * beat + keep + 0.6 - (t - lit())), end: add(c, cells.at(-1).f, size / 2), yaw, path: [o(0, 0, 0), ...cells.map((q) => q.c), add(c, cells.at(-1).f, size / 2)] };
}

// A big box that tumbles over its own edges from square to square, and back again. `cells` are the middles of the squares, each one side from the last.
export function tumble(K, name, cells, { a, P = 1, move = 0.55, off = 0, tag = 'dice', opts = {}, make }) {
  const N = cells.length, turnsOf = 2 * (N - 1), cell = (k) => cells[mod(k, turnsOf) < N ? mod(k, turnsOf) : turnsOf - mod(k, turnsOf)], Q = [STILL], roll = (k) => { const d = scale(add(cell(k + 1), cell(k), -1), 1 / a); return { d, ax: [d[2], 0, -d[0]] }; };
  for (let k = 0; k < turnsOf; k++) { const { ax } = roll(k); Q.push(quatMul(quatAxis(...ax, Math.PI / 2), Q[k])); }
  const pose = (t) => { const n = steps(t, P, move, off), k = Math.floor(n), f = n - k, { d, ax } = roll(k), q = quatAxis(...ax, (f * Math.PI) / 2), pivot = add(cell(k), d, a / 2), arm = add(scale(d, -a / 2), UP, a / 2), o = turned(q, arm); return { p: add(pivot, o), q: quatMul(q, Q[mod(k, turnsOf)]) }; };
  K.moving(name, tag, { bounce: 0.3, kick: 3, ...opts, pose }, make);
  return { name, a, P, cells, pose, at: (t) => pose(t).p, clear: (p, t, d, r = a / 2 + 0.7) => { for (let u = 0; u <= d + 1e-6; u += 0.12) { const q = pose(t + u).p; if (Math.max(Math.abs(q[0] - p[0]), Math.abs(q[2] - p[2])) < r) return false; } return true; } };
}

// A folding fan for a bridge: its ribs are pinned at `c`, and it opens from heading `from` through `sweep` radians (positive is to the left). `left(t)`: how long it stays open.
export function fan(K, tag, c, from, { n = 12, sweep, r0, r1, on = 4.5, off = 1.2, move = 1.3, shift: later = 0, ridge = 0.07, mat, mat2 = mat, side = mat, opts = {}, make }) {
  const P = on + off + 2 * move, d = sweep / n, k = (t) => { const u = mod(t + later, P); return u < move ? ease01(u / move) : u < move + on ? 1 : u < 2 * move + on ? 1 - ease01((u - move - on) / move) : 0; }, on2 = (a, r, y = 0) => [-Math.sin(a) * r, y, -Math.cos(a) * r];
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { bounce: 0.05, ...opts, pose: (t) => ({ p: add(c, UP, -0.012 * i), q: quatAxis(0, 1, 0, from + d * i * k(t)) }) }, (B) => { const A = (j) => (d * 1.04 * j) / 2, Y = (j) => (j === 1 ? ridge : 0); for (const j of [0, 1]) { B.patch({ mat: (i + j) % 2 ? mat2 : mat, rows: 3, cols: 1, at: (q, e) => on2(A(j + e), r0 + ((r1 - r0) * q) / 3, Y(j + e)), uv: (q, e) => [(i * 2 + j + e) / 4, q / 3], out: UP }); B.patch({ mat: side, rows: 1, cols: 1, at: (q, e) => on2(A(j + e), q ? r1 : r0, Y(j + e) - 0.08), out: [0, -1, 0] }); } for (const [r, s] of [[r1, 1], [r0, -1]]) B.patch({ mat: side, rows: 1, cols: 2, at: (q, e) => on2(A(e), r, Y(e) - q * 0.08), out: scale(on2(d / 2, 1), s) }); make?.(B, i); });
  const at = (a, r = (r0 + r1) / 2, y = 0) => add(c, on2(from + a, r, y)); return { c, from, sweep, n, r0, r1, P, k, at, left: (t) => { const u = mod(t + later, P); return u >= move * 0.9 && u < move + on ? move + on - u : 0; }, path: Array.from({ length: 13 }, (_, i) => at((sweep * i) / 12)) };
}

// A windmill standing across the road, whose sails sweep past just above it. `clear(t, d)`: nothing comes by for d seconds.
export function windmill(K, name, p, yaw, { R = 3.2, n = 4, w = 1, P = 7, dir = 1, off = 0, low = 0.12, thick = 0.22, mat = 'sail', opts = {}, make }) {
  const hub = add(p, UP, R + low), ang = (t) => dir * ((t + off) / P) * TAU, wide = Math.asin(clamp((w / 2 + 0.62) / (R - 0.55), 0, 1));
  K.moving(name, 'sail', { bounce: 0.2, kick: 2.5, ...opts, pose: (t) => ({ p: hub, q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(0, 0, 1, ang(t))) }) }, (B) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = (r, x, z) => [Math.sin(a) * r + Math.cos(a) * x, -Math.cos(a) * r + Math.sin(a) * x, z]; for (const z of [-1, 1]) B.patch({ mat, draw: false, rows: 2, cols: 1, at: (e, j) => q(0.3 + ((R - 0.3) * e) / 2, (j - 0.5) * w, (z * thick) / 2), out: [0, 0, z] }); for (const x of [-1, 1]) B.patch({ mat, draw: false, rows: 2, cols: 1, at: (e, j) => q(0.3 + ((R - 0.3) * e) / 2, (x * w) / 2, (j - 0.5) * thick), out: q(0, x, 0) }); B.patch({ mat, draw: false, rows: 1, cols: 1, at: (e, j) => q(R, (e - 0.5) * w, (j - 0.5) * thick), out: q(1, 0, 0) }); } make?.(B); });
  const near = (t) => { const a = mod(ang(t), TAU / n); return Math.min(a, TAU / n - a); }; return { name, p, yaw, hub, R, n, P, dir, ang, clear: (t, d) => { for (let u = 0; u <= d + 1e-6; u += 0.05) if (near(t + u) < wide) return false; return true; } };
}

// A lock on a canal: the gate behind you shuts, the water comes up by H, and the gate in front lets you out. It lies along the way o faces, from its near end. `low(t)` and `high(t)` say how long you may still go in, or out.
export function lock(K, name, o, { w, len, H, on = 3, time = 3.2, out = 3, back = 2.2, off = 0, mat = 'water', side = 'lockside', door = 'lockgate', opts = {} }) {
  const P = on + time + out + back, yaw = yawOf(o.f), q = quatAxis(0, 1, 0, yaw), k = (t) => { const u = mod(t + off, P); return u < on ? 0 : u < on + time ? ease01((u - on) / time) : u < on + time + out ? 1 : 1 - ease01((u - on - time - out) / back); };
  K.moving(`${name}pool`, 'pool', { bounce: 0.02, ...opts, pose: (t) => ({ p: o(0, H * k(t) - 0.01, 0), q }) }, (B) => slabOf(B, framesFrom([[0, 0, -0.06], [0, 0, -len + 0.06]]), { w, mat, side, edge: mat, thick: H + 1.2, border: 0.1, lip: 0.02 }));
  const gate = (id, z, y, open) => K.moving(`${name}${id}`, 'lockgate', { bounce: 0.1, pose: (t) => ({ p: add(o(0, y, z), UP, -1.5 * open(t)), q }) }, (B) => kerb(B, framesFrom([[-w / 2, 0, 0], [w / 2, 0, 0]]), 0, { h: 1.3, t: 0.22, mat: door }));
  const low = (t) => { const u = mod(t + off, P); return u < on ? on - u : 0; }, high = (t) => { const u = mod(t + off, P) - on - time; return u > 0 && u < out ? out - u : 0; }, ease = (l) => clamp(l * 2.5, 0, 1), ahead = (g, t) => Math.min(ease(g(t)), g(t + 0.01) || g(t) ? 1 : 0);
  gate('in', -0.1, 0, (t) => Math.min(ahead(low, t), clamp((on - low(t)) * 2.5, 0, 1))); gate('out', len + 0.1, H, (t) => Math.min(ahead(high, t), clamp((out - high(t)) * 2.5, 0, 1))); return { name, o, w, len, H, P, k, low, high };
}

// A paper fortune teller: four peaks that open like a mouth, first along the road and then across it. Whoever is in the way when it shuts is only lifted up. `open(t)`: how long the way through stays open; `cross(t)`: the same for the way across.
export function fortune(K, name, p, yaw, { size = 2.7, gape = 0.85, h = 1.35, lean = 0.8, P = 5, move = 0.8, off = 0, mats = ['paper'], opts = {}, make }) {
  const m = (t) => updown(t, P, move, off), r = [Math.cos(yaw), 0, -Math.sin(yaw)], f = [-Math.sin(yaw), 0, -Math.cos(yaw)], q = quatAxis(0, 1, 0, yaw);
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([x, z], i) => K.moving(`${name}${i}`, 'peak', { bounce: 0.1, ...opts, pose: (t) => { const k = m(t); return { p: add(add(p, r, x * gape * k), f, z * gape * (1 - k)), q }; } }, (B) => { // foot of the piece: a square in its own quarter; its tip leans outwards
    const S = size, foot = [[0.02, 0.02], [S, 0.02], [S, S], [0.02, S]], tip = [[lean, lean], [S - 0.1, lean], [S - 0.1, S - 0.1], [lean, S - 0.1]], at = ([a, b], y) => [x * a, y, -z * b], mat = mats[i % mats.length]; for (let j = 0; j < 4; j++) { const A = foot[j], Bq = foot[(j + 1) % 4], c = tip[j], d = tip[(j + 1) % 4], out = [[0, 0, z], [x, 0, 0], [0, 0, -z], [-x, 0, 0]][j]; B.patch({ mat, rows: 1, cols: 1, at: (e, g) => (e ? at(g ? d : c, h) : at(g ? Bq : A, 0)), out }); } B.patch({ mat, rows: 1, cols: 1, at: (e, g) => at(e ? (g ? tip[2] : tip[3]) : g ? tip[1] : tip[0], h), out: UP }); make?.(B, i, x, z); }));
  const until = (t, want) => { for (let u = 0; u < P; u += 0.05) if (Math.abs(m(t + u) - want) > 0.12) return u; return P; }; return { name, p, yaw, size, gape, P, m, open: (t) => until(t, 1), cross: (t) => until(t, 0) };
}

// A chain of paper dolls, hand in hand, that unfolds across the road from one side and folds up again. Even at full stretch there is room between two of them.
export function dollchain(K, tag, fr, s, { n, w, side = 1, pitch = 2.15, tight = 0.34, P, on = 2, move = 1.2, off = 0, r = 0.4, opts = {}, make }) {
  const k = (t) => { const u = mod(t + off, P); return u < move ? ease01(u / move) : u < move + on ? 1 : u < 2 * move + on ? 1 - ease01((u - move - on) / move) : 0; }, x = (i, t) => side * (w / 2 + 0.75 - i * (tight + (pitch - tight) * k(t))), F = frameAt(fr, s), yaw = yawOf(F.f), o = onPath(fr, s);
  for (let i = 0; i < n; i++) K.moving(`${tag}_${i}`, 'doll', { bounce: 0.3, kick: 2.5, ...opts, pose: (t) => ({ p: add(o, F.r, x(i, t)), q: quatAxis(0, 1, 0, yaw + side * (1 - k(t)) * 1.2 * (i % 2 ? 1 : -1)) }) }, (B) => { post(B, { mat: 'doll', profile: [[r, 0], [r, 1.5], [0.05, 1.7]] }); make?.(B, i); });
  return { tag, n, s, w, side, P, k, x, r, clear: (t, d) => { for (let u = 0; u <= d + 1e-6; u += 0.1) if (k(t + u) > 0.12) return false; return true; } };
}

// A page with holes cut in it that falls flat across the road. It is only a picture to the ball; the rules flatten whoever is not standing in a hole. `down(t)` runs from 0, on end, to 1, flat; `due(t)`: seconds until it next lands.
export function page(fr, s, { long, w, holes, P, off = 0, fall = 0.55, on = 0.7, rise = 1.3 }) {
  const hinge = onPath(fr, s + long), F = frameAt(fr, s), down = (t) => { const u = mod(t + off, P); return u < on ? 1 : u < on + rise ? 1 - ease01((u - on) / rise) : u > P - fall ? ((u - P + fall) / fall) ** 2 : 0; };
  return { fr, s, long, w, holes, P, off, hinge, yaw: yawOf(F.f), down, due: (t) => P - mod(t + off, P), hole: (i) => onPath(fr, s + holes[i][1], holes[i][0]) }; // holes are [across, along, radius]
}

// ---- Added for world 10, the clock ----
// Angles here run from east towards north, as seen from above: the point of a wheel that faces along yaw is at yaw + a quarter turn.
const round = (c, r, a, y = 0) => [c[0] + r * Math.cos(a), c[1] + y, c[2] - r * Math.sin(a)];

// A toothed wheel lying flat: a rim to roll on, a hub, spokes between them and windows to fall through. `ang(t)` is how far it has turned.
export const pitchR = (teeth, m) => (teeth * m) / 2;
export function wheel(K, name, tag, c, { teeth, m = 0.4, rim = 2.2, hub = 2.2, spokes = 5, w = 1.5, thick = 0.5, ang, mat, side = mat, opts = {}, make }) {
  const R = pitchR(teeth, m), low = R - m * 1.15, tip = R + m * 0.95, inn = low - rim, P = (r, a, y = 0) => round([0, 0, 0], r, a, y), uv = (r, a) => [0.5 + (r / tip / 2) * Math.cos(a), 0.5 + (r / tip / 2) * Math.sin(a)];
  const body = K.moving(name, tag, { grip: 0.9, bounce: 0.03, ...opts, pose: (t) => ({ p: c, q: quatAxis(0, 1, 0, ang(t)) }) }, (B) => {
    const n = 72, ring = (r0, r1, wall0, wall1) => { B.patch({ mat, rows: 1, cols: n, at: (i, j) => P(i ? r1 : r0, (j / n) * TAU), uv: (i, j) => uv(i ? r1 : r0, (j / n) * TAU), out: UP }); if (wall1) B.patch({ mat: side, rows: 1, cols: n, at: (i, j) => P(r1, (j / n) * TAU, i ? -thick : 0), out: (i, j) => P(1, ((j + 0.5) / n) * TAU) }); if (wall0) B.patch({ mat: side, rows: 1, cols: n, at: (i, j) => P(r0, (j / n) * TAU, i ? -thick : 0), out: (i, j) => scale(P(1, ((j + 0.5) / n) * TAU), -1) }); };
    ring(0.001, hub, false, true); ring(inn, low, true, true);
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU, f = P(1, a), r = P(1, a - Math.PI / 2), q = (d, x, y = 0) => add(add(scale(f, d), r, x), UP, y), a0 = hub - 0.12, a1 = inn + 0.12; B.patch({ mat, rows: 1, cols: 1, at: (k, j) => q(k ? a1 : a0, (j - 0.5) * w), uv: (k, j) => uv(k ? a1 : a0, a + (j - 0.5) * 0.2), out: UP }); for (const e of [-1, 1]) B.patch({ mat: side, rows: 1, cols: 1, at: (k, j) => q(k ? a1 : a0, (e * w) / 2, j ? -thick : 0), out: scale(r, e) }); }
    for (let i = 0; i < teeth; i++) { const a = (i / teeth) * TAU, half = Math.PI / teeth, u = half * 0.6, v = half * 0.34; B.patch({ mat, rows: 1, cols: 1, at: (k, j) => P(k ? tip : low - 0.02, a + (j ? 1 : -1) * (k ? v : u)), uv: (k, j) => uv(k ? tip : low, a + (j ? 1 : -1) * (k ? v : u)), out: UP }); B.patch({ mat: side, rows: 1, cols: 3, at: (k, j) => P([low, tip, tip, low][j], a + [-u, -v, v, u][j], k ? -thick : 0), out: P(1, a) }); }
    make?.(B, { R, low, tip, inn }); for (const o of B.parts) o.skip = true;
  });
  return { name, c, R, low, tip, inn, hub, spokes, teeth, m, w, ang, body, mid: (low + inn) / 2, at: (r, a, y) => round(c, r, a, y), flow: (t) => (ang(t + 0.05) - ang(t - 0.05)) * 10 };
}
// Wheels in mesh, one after another. `list` gives { teeth, yaw, ... }, yaw being the way from the last wheel to this one; the first turns by `v` metres a second at its rim.
export function gearing(K, tag, c, list, { m = 0.4, v = 1.6, off = 0, ...o }) {
  const out = []; let prev = null;
  list.forEach(({ teeth, yaw, ...more }, i) => {
    const R = pitchR(teeth, m); let at = c, ang; if (!prev) { const w = v / R; ang = (t) => w * t + off; } else { const a = yaw + Math.PI / 2, q = prev; at = round(q.c, q.R + R, a); ang = (t) => a + Math.PI - (TAU / teeth) * (0.5 - ((a - q.ang(t)) * q.teeth) / TAU); }
    prev = wheel(K, `${tag}${i}`, tag, at, { teeth, m, ang, ...o, ...more }); prev.way = yaw; out.push(prev);
  }); return out;
}

// The pallets of an escapement: blades across the road, every other one up, that change places on each tick.
export function pallets(K, tag, fr, list, { P, move = 0.16, w, lift = 1.7, h = 1.6, t: thick = 0.34, off = 0, mat = 'pallet', opts = {} }) {
  return list.map((s, i) => { const f = frameAt(fr, s), p = onPath(fr, s), up = (t) => updown(t, P, move, off + (i % 2 ? P / 2 : 0)); K.moving(`${tag}${i}`, tag, { bounce: 0.1, ...opts, pose: (t) => ({ p: add(p, UP, 0.03 + lift * up(t)), q: quatAxis(0, 1, 0, yawOf(f.f)) }) }, (B) => { kerb(B, framesFrom([[-w / 2, 0, 0], [w / 2, 0, 0]]), 0, { h, t: thick, mat }); for (const o of B.parts) o.skip = true; }); return { s, p, i, up, yaw: yawOf(f.f), open: (t, d = 0.4) => up(t) > 0.8 && up(t + d) > 0.8 }; });
}

// A floor of saw teeth: up a gentle slope, down a small step, over and over. Easy one way, and no way at all the other.
export function ratchet(B, fr, { w, pitch = 2.4, high = 0.3, mat, side = mat, thick = 0.5, from = 0, to = fr.at(-1).s }) {
  const n = Math.round((to - from) / pitch), l = (to - from) / n, P = (s, x, y) => { const f = between(fr, s); return add(add(f.p, f.r, x), UP, y); }, cols = 4, at = (i) => { const k = i >> 1; return i % 2 ? [from + (k + 1) * l, high] : [from + k * l, 0]; };
  B.patch({ mat, rows: 2 * n - 1, cols, at: (i, j) => { const [s, y] = at(i); return P(s, (j / cols - 0.5) * w, y); }, uv: (i, j) => [((j / cols) * w) / 3, i / 2], out: UP });
  for (const k of [-1, 1]) B.patch({ mat: side, rows: 2 * n - 1, cols: 1, at: (i, j) => { const [s, y] = at(i); return P(s, (k * w) / 2, j ? -thick : y); }, out: scale(frameAt(fr, (from + to) / 2).r, k) });
  B.patch({ mat: side, rows: 1, cols: 1, at: (i, j) => P(to, (j - 0.5) * w, i ? -thick : high), out: frameAt(fr, to).f }); return { n, l, high };
}

// A balance wheel: a broad ring with one bar across, that swings half a turn round and half a turn back.
export function balance(K, name, tag, c, { R, rim = 2.8, w = 2.2, A = 1.5, P, off = 0, yaw = 0, thick = 0.5, mat, side = mat, opts = {}, make }) {
  const ang = (t) => yaw + A * Math.sin(((t + off) / P) * TAU), n = 72, inn = R - rim, P0 = (r, a, y = 0) => round([0, 0, 0], r, a, y), uv = (r, a) => [0.5 + (r / R / 2) * Math.cos(a), 0.5 + (r / R / 2) * Math.sin(a)], prof = [[inn, 0.1], [inn + 0.45, 0], [R - 0.45, 0], [R, 0.06]];
  K.moving(name, tag, { grip: 1.2, bounce: 0.03, ...opts, pose: (t) => ({ p: c, q: quatAxis(0, 1, 0, ang(t)) }) }, (B) => {
    B.patch({ mat, rows: 3, cols: n, at: (i, j) => P0(prof[i][0], (j / n) * TAU, prof[i][1]), uv: (i, j) => uv(prof[i][0], (j / n) * TAU), out: UP }); for (const [r, y, e] of [[R, 0.06, 1], [inn, 0.1, -1]]) B.patch({ mat: side, rows: 1, cols: n, at: (i, j) => P0(r, (j / n) * TAU, i ? -thick : y), out: (i, j) => scale(P0(1, ((j + 0.5) / n) * TAU), e) });
    const F = framesFrom([-1, 0, 1].map((k) => P0(k * (inn + 0.2), Math.PI / 2))); slabOf(B, F, { w, thick, mat, side, edge: side, border: 0.14, lip: 0.05 }); make?.(B, { inn }); for (const o of B.parts) o.skip = true; // the bar lies along yaw
  });
  return { name, c, R, inn, w, A, P, off, ang, mid: R - rim / 2, at: (r, a, y) => round(c, r, a, y), speed: (t) => (ang(t + 0.03) - ang(t - 0.03)) / 0.06 };
}

// The comb of a music box: steel teeth across the road, one after another, each with a note of its own. `lifts(i)` gives { P, off } to a tooth that a pin raises and lets go.
export function comb(K, tag, fr, { from, n, pitch = (fr.at(-1).s - from) / n, w, thick = 0.22, mat, side = mat, lifts = () => null, high = 0.85, opts = {} }) {
  return Array.from({ length: n }, (_, i) => {
    const s = from + (i + 0.5) * pitch, p = onPath(fr, s), f = frameAt(fr, s).f, yaw = yawOf(f), L = lifts(i), q = quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, Math.asin(f[1]))), up = L ? (t) => { const u = mod(t + L.off, L.P) / L.P; return u < 0.34 ? ease01(u / 0.34) : u < 0.37 ? 1 - (u - 0.34) / 0.03 : 0; } : () => 0;
    K.moving(`${tag}${i}`, tag, { grip: 0.1, bounce: 0.03, ...(L ? {} : { give: { sag: 0.02, k: 160, c: 14 } }), ...opts, pose: L ? (t) => ({ p: add(p, UP, high * up(t)), q }) : () => ({ p, q }) }, (B) => { slabOf(B, framesFrom([[0, 0, pitch / 2 - 0.03], [0, 0, -pitch / 2 + 0.03]]), { w, thick, mat, side, edge: side, border: 0.12, lip: 0.04 }); for (const o of B.parts) o.skip = true; });
    return { s, p, yaw, i, up, L, down: (t, d) => { for (let k = 0; k <= d; k += 0.08) if (up(t + k) > 0.12) return false; return true; } };
  });
}

// A deck that is pushed out across a gap and pulled back again, on lazy tongs. a and b are where its middle stands at either end.
export function tongs(K, name, tag, a, b, { P, move = 2.6, off = 0, w = 4.2, l = 4, thick = 0.4, mat, side = mat, rail, opts = {}, make }) {
  const d = [b[0] - a[0], 0, b[2] - a[2]], yaw = yawOf(d), k = (t) => 1 - updown(t, P, move, off), at = (t) => add(a, add(b, a, -1), k(t)), q = quatAxis(0, 1, 0, yaw);
  K.moving(name, tag, { grip: 0.9, bounce: 0.03, ...opts, pose: (t) => ({ p: at(t), q }) }, (B) => { const F = framesFrom([[0, 0, l / 2], [0, 0, -l / 2]]); slabOf(B, F, { w, thick, mat, side, edge: side, border: 0.2, lip: 0.06 }); if (rail) for (const e of [-1, 1]) kerb(B, F, e * (w / 2 - 0.12), { h: 0.4, t: 0.2, mat: rail }); make?.(B); for (const o of B.parts) o.skip = true; });
  return { name, a, b, k, at, yaw, w, l, near: (t, d2 = 0.6) => k(t) < 0.02 && k(t + d2) < 0.05, far: (t, d2 = 0.5) => k(t) > 0.98 && k(t + d2) > 0.95, with: (t) => scale(add(at(t + 0.02), at(t - 0.02), -1), 25) };
}

// A model of the heavens: shallow dishes on arms, each circling the middle at its own distance and speed. `list` gives { r, R, w, off }, w in radians a second.
export function orrery(K, tag, c, list, { lip = 0.14, thick = 0.4, mats, rim, opts = {}, make }) {
  return list.map(({ r, R, w, off = 0, y = 0, kind = 0 }, i) => {
    const a = (t) => w * t + off, at = (t) => round(c, r, a(t), y); K.moving(`${tag}${i}`, tag, { grip: 1.6, bounce: 0.02, ...opts, pose: (t) => ({ p: at(t), q: quatAxis(0, 1, 0, a(t)) }) }, (B) => { lathe(B, { mat: mats[kind], segs: 36, out: UP, profile: [[0.001, 0], [R * 0.5, 0.02], [R * 0.86, lip * 0.6], [R, lip]], uv: (k, j) => { const q = [0, 0.25, 0.43, 0.5][k]; return [0.5 + q * Math.cos((j / 36) * TAU), 0.5 + q * Math.sin((j / 36) * TAU)]; } }); lathe(B, { mat: rim, segs: 36, profile: [[R, lip], [R * 0.92, -thick]] }); make?.(B, i); for (const o of B.parts) o.skip = true; });
    return { i, name: `${tag}${i}`, r, R, w, off, y, kind, a, at, with: (t) => scale(add(at(t + 0.02), at(t - 0.02), -1), 25) };
  });
}

// The hands of a clock laid flat: bars from one hub, going round a step at a time. `arms` gives { len, w, a }, a being the hour it starts at.
export function hands(K, name, tag, c, { arms, hub = 3, step = 2, move = 0.4, of = 12, yaw = 0, off = 0, thick = 0.4, mat, side = mat, rail, opts = {}, make }) {
  const n = (t) => (move ? steps(t, step, move, off) : (t + off) / step), ang = (t) => yaw - (n(t) / of) * TAU; // clockwise; with no `move` they sweep
  K.moving(name, tag, { grip: 0.9, bounce: 0.03, ...opts, pose: (t) => ({ p: c, q: quatAxis(0, 1, 0, ang(t)) }) }, (B) => {
    lathe(B, { mat, segs: 40, out: UP, profile: [[0.001, 0], [hub, 0]], uv: (i, j) => [0.5 + i * 0.5 * Math.cos((j / 40) * TAU), 0.5 + i * 0.5 * Math.sin((j / 40) * TAU)] }); lathe(B, { mat: side, segs: 40, profile: [[hub, 0], [hub, -thick]] });
    for (const { len, w, a } of arms) { const f = [Math.sin((a / of) * TAU), 0, -Math.cos((a / of) * TAU)], F = framesFrom([scale(f, hub - 0.3), scale(f, (hub + len) / 2), scale(f, len)]); slabOf(B, F, { w, thick, mat, side, edge: side, border: 0.14, lip: 0.05 }); if (rail) for (const e of [-1, 1]) kerb(B, framesFrom([scale(f, hub + 0.5), scale(f, len - 0.4)]), e * (w / 2 - 0.09), { h: 0.24, t: 0.18, mat: rail }); } make?.(B); for (const o of B.parts) o.skip = true;
  });
  const hour = (i, t) => mod(arms[i].a + n(t), of), at = (i, d, t) => { const g = ang(t) - (arms[i].a / of) * TAU; return [c[0] - Math.sin(g) * d, c[1], c[2] - Math.cos(g) * d]; };
  return { name, c, arms, hub, step, move, of, ang, n, hour, at, points: (h, t, near = 0.02) => arms.findIndex((_, i) => Math.abs(mod(hour(i, t) - h + of / 2, of) - of / 2) < near) }; // which arm is at hour h, or -1
}

// A mousetrap, big enough for the mouse to roll over. Touch the bait, and half a second later the bar comes over from this side to that.
export function trap(K, name, p, yaw, { w = 3.4, l = 2.7, after = 0.65, hold = 1.3, back = 1, r = 0.14, bait = 0.75, opts = {} } = {}) {
  const snap = 0.12, T = after + snap + hold + back + 0.2, k = (u) => (u < after ? 0 : u < after + snap ? ((u - after) / snap) ** 1.6 : u < after + snap + hold ? 1 : Math.max(0, 1 - (u - after - snap - hold) / back)), q0 = quatAxis(0, 1, 0, yaw);
  const bar = cued(K, name, 'trapbar', { T, roam: l + 3, opts: { kick: 6, bounce: 0.2, ...opts }, gone: (u) => u < after * 0.98 || u > after + snap + hold, pose: (u) => ({ p: add(p, UP, 0.08), q: quatMul(q0, quatAxis(1, 0, 0, -Math.PI * k(u))) }), make: (B) => { kerb(B, framesFrom([[-w / 2, -r, l], [w / 2, -r, l]]), 0, { h: 2 * r, t: 2 * r, mat: 'wire' }); for (const e of [-1, 1]) kerb(B, framesFrom([[(e * w) / 2, -r, 0.1], [(e * w) / 2, -r, l]]), 0, { h: 2 * r, t: 2 * r, mat: 'wire' }); for (const o of B.parts) o.skip = true; } });
  const f = [-Math.sin(yaw), 0, -Math.cos(yaw)]; plate(K, `${name}b`, add(p, f, -bait), yaw, () => [bar], { r: 0.8, h: 0.06, tag: 'bait', mat: 'bait', rim: 'bait' });
  return { name, p, yaw, w, l, after, T, k, bar, set: (t) => (bar.lit === null ? -1 : t - bar.lit) };
}

// A square stage that winds itself up: set off by whoever stands on it, it rises a notch at a time and turns as it goes.
export function winder(K, name, tag, c, yaw, { H, n = 12, beat = 0.5, move = 0.32, turn = Math.PI / 2, wait = 1, hold = 5, back = 3, opts = {}, make }) {
  const k = (u) => (u < wait ? 0 : u < wait + n * beat ? (Math.floor((u - wait) / beat) + ease01(((u - wait) % beat) / move)) / n : u < wait + n * beat + hold ? 1 : 1 - ease01((u - wait - n * beat - hold) / back)), T = wait + n * beat + hold + back + 0.4;
  const body = cued(K, name, tag, { T, plate: true, roam: H + 4, opts: { grip: 0.8, bounce: 0.02, ...opts }, pose: (u) => ({ p: add(c, UP, H * k(u)), q: quatAxis(0, 1, 0, yaw + n * turn * k(u)) }), make }); return { name, c, H, n, wait, beat, hold, T, k, body, up: (t) => (body.lit === null ? 0 : H * k(t - body.lit)) };
}

// A flat spiral, for a road that winds inwards like the mainspring in its barrel. It begins at the cursor and leaves the cursor at its inner end.
export function coil(C, { r0, r1, turns, rise = 0, dir = 1, gap = 0.8 }) {
  const o = C.spot(), len = Math.PI * (r0 + r1) * turns, n = Math.round(len / gap), da = (turns * TAU) / n, k = (r0 - r1) / (turns * TAU), pts = [[...C.p]]; let yaw = C.yaw, p = [...C.p];
  for (let i = 0; i < n; i++) { const r = r0 - k * (i + 0.5) * da, l = r * da; yaw += (dir * da) / 2; const g = yaw + dir * Math.atan2(k, r) * Math.min(1, i / 6, (n - i) / 6); p = [p[0] - Math.sin(g) * l, p[1] + (rise * l) / len, p[2] - Math.cos(g) * l]; yaw += (dir * da) / 2; pts.push(p); }
  C.p = [...p]; C.yaw = yaw; return { fr: framesFrom(pts), c: o(-dir * r0, 0, 0) };
}

// ---- Added for world 11, the inside of somebody ----
const hide = (B) => { for (const o of B.parts) o.skip = true; };
const rest4 = (u, a, b, move) => (u < move ? ease01(u / move) : u < a ? 1 : u < a + move ? 1 - ease01((u - a) / move) : 0) * (b > 0 ? 1 : 1); // out for `a` seconds, then back

// A lump in the floor that swells up on the beat and goes down again. `size(t)` runs from `small` to 1.
export function throb(K, name, tag, p, { R = 1.9, h = 1.1, small = 0.22, P, on = 0.7, off = 0, mat = 'throb', opts = {} }) {
  const size = (t) => { const u = mod(t + off, P); return small + (1 - small) * (u < 0.28 ? ease01(u / 0.28) : u < 0.28 + on ? 1 : 1 - ease01((u - 0.28 - on) / 0.6)); };
  K.moving(name, tag, { bounce: 0.35, kick: 1.6, ...opts, pose: (t) => ({ p, q: STILL, k: size(t) }) }, (B) => { swell(B, { R, h, mat, segs: 28, rings: 9, foot: 0.04 }); hide(B); }); return { name, p, R, h, P, off, size, clear: (t, d) => { for (let k = 0; k <= d; k += 0.1) if (size(t + k) > small + 0.2) return false; return true; } };
}

// A gap that heals: once it is set off, row after row of platelets drifts in from the sides and knits a floor in front of you, and after a while lets go again.
export function clot(K, tag, fr, { pitch = 1.5, w, v = 6, wait = 0.5, keep = 9, mat, side = mat, thick = 0.3, opts = {} }) {
  const L = fr.at(-1).s, n = Math.round(L / pitch), len = L / n, T = wait + L / v + keep + 1.6, list = [];
  for (let i = 0; i < n; i++) { const s = (i + 0.5) * len, f = between(fr, s), q = quatAxis(0, 1, 0, yawOf(f.f)), e = i % 2 ? 1 : -1, on = wait + (s - len / 2) / v, off = on + keep; list.push(cued(K, `${tag}${i}`, tag, { T, roam: 16, opts: { bounce: 0.03, grip: 0.1, ...opts }, gone: (u) => u < on - 0.02 || u > off + 0.2, pose: (u) => { const a = u < on ? clamp((on - u) / 0.7, 0, 1) : u > off ? clamp((u - off) / 1.2, 0, 1) : 0; return { p: add(add(f.p, f.r, e * 9 * a * a), UP, -5 * a * a * (u > off ? 2 : 1)), q: quatMul(q, quatAxis(0, 0, 1, e * a * 2.2)) }; }, make: (B) => { slabOf(B, framesFrom([[0, 0, len * 0.52], [0, 0, -len * 0.52]]), { w, mat, side, edge: side, thick, border: 0.12, lip: 0.04 }); hide(B); } })); }
  const lit = () => list[0].lit; return { fr, L, n, len, w, v, wait, keep, T, list, front: (t) => (lit() === null ? 0 : v * Math.max(0, t - lit() - wait)), left: (t, s) => (lit() === null ? 0 : wait + s / v + keep - (t - lit())) };
}

// A one-way valve in a vein: two leaves hinged at the walls that point the way the blood goes. A beat throws them open, and between beats they fall shut again.
export function valve(K, name, fr, s, { w, P, on = 0.9, off = 0, h = 1.7, t: thick = 0.2, lean = 0.6, y = 0, mat = 'valve', opts = {} }) {
  const f = frameAt(fr, s), yaw = yawOf(f.f), l = w / 2 / Math.cos(lean) - 0.04, open = (t) => { const u = mod(t + off, P); return u < 0.16 ? ease01(u / 0.16) : u < on ? 1 : 1 - ease01((u - on) / 0.32); };
  for (const e of [-1, 1]) K.moving(`${name}${e < 0 ? 'l' : 'r'}`, 'valve', { bounce: 0.1, ...opts, pose: (t) => ({ p: add(onPath(fr, s, (e * w) / 2), UP, y), q: quatAxis(0, 1, 0, yaw - e * (lean + (1.5 - lean) * open(t))) }) }, (B) => { kerb(B, framesFrom([[0, 0, 0], [(-e * l) / 2, 0, 0], [-e * l, 0, 0]]), 0, { h, t: thick, mat }); hide(B); });
  return { name, s, P, off, open, w, l, h, yaw, lean, clear: (t, d = 0.5) => { for (let k = 0; k <= d; k += 0.08) if (open(t + k) < 0.85) return false; return true; } };
}

// A flat floor full of round holes, like the inside of a bone: cut from the cells round the holes, so what is left between them is a net of struts. `holes` lists { x, s, r }; r 0 is solid.
export function sponge(B, fr, { w, holes, mat, wall = mat, side = mat, thick = 0.7, tile = 3 }) {
  const L = fr.at(-1).s, P = (x, s, y = 0) => { const f = fr[0], g = fr.at(-1), k = s / L; return add(add(add(f.p, add(g.p, f.p, -1), k), f.r, x), f.u, y); }, up = fr[0].u, cells = [];
  holes.forEach((h, i) => {
    let poly = [[-w / 2, 0], [w / 2, 0], [w / 2, L], [-w / 2, L]]; // cut down by its neighbours, each a fair share for its size
    holes.forEach((o, j) => { if (i === j || !poly.length) return; const nx = o.x - h.x, ns = o.s - h.s, c = (o.x ** 2 + o.s ** 2 - o.r ** 2 - h.x ** 2 - h.s ** 2 + h.r ** 2) / 2, d = (q) => q[0] * nx + q[1] * ns - c, out = []; poly.forEach((a, k) => { const b = poly[(k + 1) % poly.length], da = d(a), db = d(b); if (da <= 0) out.push(a); if (da < 0 !== db < 0 && da !== db) { const m = da / (da - db); out.push([a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]); } }); poly = out; });
    if (poly.length < 3) return; const mx = h.r ? h.x : poly.reduce((a, q) => a + q[0], 0) / poly.length, ms = h.r ? h.s : poly.reduce((a, q) => a + q[1], 0) / poly.length, ang = (q) => Math.atan2(q[1] - ms, q[0] - mx);
    const as = [...Array.from({ length: 28 }, (_, k) => -Math.PI + (k / 28) * TAU), ...poly.map(ang)].sort((a, b) => a - b).filter((a, k, l) => !k || a - l[k - 1] > 1e-3); as.push(as[0] + TAU);
    const reach = (a) => { const c = Math.cos(a), s = Math.sin(a); let best = 1e9; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], ex = q[0] - p[0], es = q[1] - p[1], den = c * es - s * ex; if (Math.abs(den) < 1e-9) return; const t = ((p[0] - mx) * es - (p[1] - ms) * ex) / den, u = ((p[0] - mx) * s - (p[1] - ms) * c) / den; if (t > 0 && u > -1e-6 && u < 1 + 1e-6) best = Math.min(best, t); }); return best === 1e9 ? h.r : Math.max(best, h.r); }, far = as.map(reach);
    const r0 = h.r || 0.001, rows = [[0, h.r ? -0.09 : 0], [0.12, 0], [1, 0]], at = (i2, j) => { const k = h.r ? rows[i2][0] : i2 / 2, r = h.r && i2 === 1 ? Math.min(far[j], r0 + 0.12) : r0 + (far[j] - r0) * k; return [mx + r * Math.cos(as[j]), ms + r * Math.sin(as[j]), h.r ? rows[i2][1] : 0]; };
    B.patch({ mat, rows: 2, cols: as.length - 1, at: (i2, j) => P(...at(i2, j)), uv: (i2, j) => { const [x, s] = at(i2, j); return [x / tile, s / tile]; }, out: up }); if (h.r) B.patch({ mat: wall, rows: 1, cols: as.length - 1, at: (i2, j) => P(mx + r0 * Math.cos(as[j]) * (1 - i2 * 0.12), ms + r0 * Math.sin(as[j]) * (1 - i2 * 0.12), i2 ? -thick : -0.09), uv: (i2, j) => [(as[j] * r0) / 2, i2 * 0.4], out: (i2, j) => { const a = as[j]; return add(add([0, 0, 0], fr[0].r, -Math.cos(a)), fr[0].f, -Math.sin(a)); } }); cells.push({ ...h, poly });
  });
  for (const k of [-1, 1]) B.patch({ mat: side, rows: 6, cols: 1, at: (i, j) => P((k * w) / 2, (i / 6) * L, -j * thick), uv: (i, j) => [((i / 6) * L) / 2, j], out: add([0, 0, 0], fr[0].r, k) }); for (const [e, k] of [[0, -1], [L, 1]]) B.patch({ mat: side, rows: 1, cols: 1, at: (i, j) => P((j - 0.5) * w, e, -i * thick), uv: (i, j) => [(j * w) / 2, i], out: add([0, 0, 0], fr[0].f, k) });
  return { cells, P, L };
}
// The way through a floor of holes that keeps furthest from them: how far to the right of the middle to be, at each distance.
export function thread(holes, w, L, { room = 0.95, step = 0.5, start = 0, end = 0 } = {}) {
  const N = 25, X = (j) => (j / (N - 1) - 0.5) * (w - 1.3), n = Math.round(L / step), cost = (x, s) => { let c = 0; for (const h of holes) if (h.r) { const d = Math.hypot(h.x - x, h.s - s) - h.r; if (d < room) c += 40 * (room - d) ** 2 + (d < 0.35 ? 30 : 0); } return c; };
  let best = Array.from({ length: N }, (_, j) => Math.abs(X(j) - start) * 3); const back = []; for (let i = 1; i <= n; i++) { const now = [], from = []; for (let j = 0; j < N; j++) { let b = 1e9, a = 0; for (let k = Math.max(0, j - 3); k <= Math.min(N - 1, j + 3); k++) { const c = best[k] + ((X(j) - X(k)) / step) ** 2 * 0.6; if (c < b) { b = c; a = k; } } now.push(b + cost(X(j), i * step)); from.push(a); } best = now; back.push(from); }
  let j = best.reduce((a, c, k) => (c + Math.abs(X(k) - end) * 3 < best[a] + Math.abs(X(a) - end) * 3 ? k : a), 0); const xs = [X(j)]; for (let i = n - 1; i >= 0; i--) { j = back[i][j]; xs.unshift(X(j)); } return (s) => { const k = clamp(s / step, 0, n - 1e-6), i = Math.floor(k); return xs[i] + (xs[i + 1] - xs[i]) * (k - i); };
}

// A cell that divides: two balls that start out as one lump in the middle of the road, part to either side, and come together again. `apart(t)` runs from 0 to 1.
export function mitosis(K, name, tag, fr, s, { R = 1.3, near = 0.45, far = 2.7, P, move = 1.1, off = 0, opts = {}, make }) {
  const yaw = yawOf(frameAt(fr, s).f), apart = (t) => updown(t, P, move, off), x = (t) => near + (far - near) * apart(t);
  for (const e of [-1, 1]) K.moving(`${name}${e < 0 ? 'l' : 'r'}`, tag, { kick: 2.2, bounce: 0.35, core: R * 0.8, ...opts, pose: (t) => ({ p: onPath(fr, s, e * x(t), R * 0.94), q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(0, 0, 1, (-e * x(t)) / R)) }) }, (B) => { if (make) make(B, e); else ball(B, { R, mat: tag }); hide(B); });
  return { name, s, R, P, off, near, far, apart, x, lane: (t, side = 1) => (apart(t) > 0.62 ? 0 : side * (near + R + 0.95)), open: (t, d) => { const a = apart(t) > 0.8, k = apart(t) < 0.2; for (let u = 0; u <= d; u += 0.1) if (a ? apart(t + u) < 0.75 : k ? apart(t + u) > 0.3 : true) return false; return true; } };
}

// A huge ball lying in a socket: only the top of it shows, and it turns under whoever crosses it. `spin(t)` is how it lies; c is the very top.
export function globe(K, name, tag, c, { R, spin, mat, segs = 72, opts = {} }) {
  const n = segs / 2; K.moving(name, tag, { grip: 1.1, bounce: 0.02, ...opts, pose: (t) => ({ p: add(c, UP, -R), q: spin(t) }) }, (B) => { B.patch({ mat, rows: n, cols: segs, at: (i, j) => { const b = (i / n) * Math.PI, a = (j / segs) * TAU; return [R * Math.sin(b) * Math.cos(a), R * Math.cos(b), R * Math.sin(b) * Math.sin(a)]; }, uv: (i, j) => [(j / segs) * 12, (i / n) * 6], out: (i, j) => { const b = ((i + 0.5) / n) * Math.PI, a = ((j + 0.5) / segs) * TAU; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; } }); hide(B); });
  return { name, c, R, spin, low: (r) => R - Math.sqrt(R * R - r * r) }; // `low`: how far below the top it is, r metres out
}

// Soft fingers standing in rows across the road, that lean to and fro in a wave running along it: with it they hand you on, against it they hold you up. `rows` lists { s, xs }.
export function villi(K, tag, fr, rows, { h = 1.8, r = 0.42, lean = 0.42, P = 3, v = 6, mat = 'villus', opts = {} }) {
  return rows.map(({ s, xs }, i) => { const p = onPath(fr, s), yaw = yawOf(frameAt(fr, s).f), a = (t) => lean * Math.sin(((t - s / v) / P) * TAU), q0 = quatAxis(0, 1, 0, yaw); K.moving(`${tag}${i}`, tag, { bounce: 0.3, kick: 1, ...opts, pose: (t) => ({ p, q: quatMul(q0, quatAxis(1, 0, 0, -a(t))) }) }, (B) => { for (const x of xs) lathe(B, { mat, segs: 12, at: [x, 0, 0], profile: [[r * 1.15, -0.2], [r * 0.92, h * 0.3], [r, h * 0.7], [r * 0.8, h * 0.92], [r * 0.4, h * 1.02], [0.001, h * 1.05]] }); hide(B); }); return { s, xs, i, a, p, yaw, name: `${tag}${i}` }; });
}

// The squeeze that sends food along a gut: a ridge as wide as the road that runs up it from behind, every P seconds, and takes along whatever lies in front of it. `next(s, t)`: seconds until one passes there.
export function squeeze(K, tag, fr, { w, v = 5.5, P = 7, off = 0, h = 1.25, from = 0, to = fr.at(-1).s, mat = 'ring', opts = {} }) {
  const L = to - from, n = Math.max(1, Math.ceil(L / v / P + 0.01)), T = n * P, S = (i, t) => from + v * mod(t + off + i * P, T), up = (s) => Math.min(1, (s - from) / 2.4, (to - s) / 2.4);
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { bounce: 0, grip: 0, ...opts, absent: (t) => S(i, t) > to - 0.4 || S(i, t) < from + 0.4, pose: (t) => { const s = Math.min(S(i, t), to), o = ride(fr, s); return { p: add(o.p, UP, -(h + 0.1) * (1 - ease01(clamp(up(s), 0, 1)))), q: quatAxis(0, 1, 0, o.yaw) }; } }, (B) => { const prof = [[1.5, -0.1], [0.9, h * 0.62], [0.3, h * 0.95], [-0.1, h], [-0.42, h * 0.86], [-0.55, h * 0.5], [-0.6, -0.1]], m = 8; B.patch({ mat, rows: 6, cols: m, at: (a, b) => { const u = (2 * b) / m - 1; return [(u * w) / 2, prof[a][1] * (1 + 0.5 * u * u), prof[a][0]]; }, uv: (a, b) => [((b / m) * w) / 2, a / 6], out: UP }); hide(B); });
  return { n, v, P, T, w, h, from, to, s: S, name: (i) => `${tag}${i}`, next: (s, t) => { let b = 1e9; for (let i = 0; i < n; i++) b = Math.min(b, mod((s - from) / v - mod(t + off + i * P, T), T)); return b; } };
}

// Tablets that melt away under whoever stands on them, and come up whole again. `spots` are the middles of their tops.
export function lozenges(K, tag, spots, { R, small = 0.22, last = 2.6, low = 0.8, back = 1.6, thick = 0.55, mat, side = mat, opts = {}, make }) {
  const T = last + low + back + 0.2, k = (u) => (u < last ? 1 - (1 - small) * ease01((u / last) ** 1.5) : u < last + low ? small : small + (1 - small) * ease01((u - last - low) / back));
  return spots.map((p, i) => { const name = `${tag}${i}`, body = cued(K, name, tag, { T, plate: true, roam: 2, opts: { grip: 0.2, bounce: 0.03, ...opts }, pose: (u) => ({ p, q: STILL, k: clamp(k(u), small, 1) }), make: (B) => { lathe(B, { mat, segs: 36, out: UP, profile: [[0.001, -0.05], [R * 0.7, -0.03], [R * 0.93, 0], [R, -0.06]], uv: (a, j) => { const q = [0, 0.35, 0.465, 0.5][a]; return [0.5 + q * Math.cos((j / 36) * TAU), 0.5 + q * Math.sin((j / 36) * TAU)]; } }); lathe(B, { mat: side, segs: 36, profile: [[R, -0.06], [R, -thick], [R * 0.9, -thick - 0.1]] }); make?.(B, i); hide(B); } }); return { p, name, i, R, body, size: (t) => (body.lit === null ? 1 : clamp(k(clamp(t - body.lit, 0, T)), small, 1)) }; });
}

// A nerve: a road of sleeves with bare spots between them, and sparks that leap from one bare spot to the next. `nodes` are where the bare spots lie; dir -1 comes to meet you.
export function nerve(fr, { nodes, v = 18, P = 2.4, off = 0, on = 0.3, half = 0.85, dir = -1 }) {
  const L = fr.at(-1).s, due = (j) => (dir < 0 ? L - nodes[j] : nodes[j]) / v, since = (j, t) => mod(t + off - due(j), P); return { fr, nodes, v, P, on, half, dir, since, live: (j, t) => since(j, t) < on, clear: (j, t, d) => { const u = since(j, t); return u > on + 0.05 && P - u > d; }, at: (t) => { const o = []; for (let u = mod(t + off, P); u < L / v; u += P) o.push(dir < 0 ? L - v * u : v * u); return o; } };
}

// Goose pimples: bumps all over a wide floor that rise when a cold draught runs across them, and sink again after it. `list` gives { s, x }.
export function goose(K, tag, fr, list, { R = 1.35, h = 0.85, small = 0.12, P = 6, v = 9, on = 1.6, off = 0, mat = 'goose', opts = {} }) {
  return list.map(({ s, x }, i) => { const p = onPath(fr, s, x), up = (t) => { const u = mod(t + off - s / v, P); return u < 0.4 ? ease01(u / 0.4) : u < 0.4 + on ? 1 : 1 - ease01((u - 0.4 - on) / 0.9); }; K.moving(`${tag}${i}`, tag, { bounce: 0.2, kick: 0, ...opts, pose: (t) => ({ p, q: STILL, k: small + (1 - small) * up(t) }) }, (B) => { swell(B, { R, h, mat, segs: 22, rings: 7, foot: 0.03 }); hide(B); }); return { s, x, p, i, up, name: `${tag}${i}`, flat: (t, d) => up(t) < 0.12 && up(t + d) < 0.2 && up(t + d / 2) < 0.2 }; });
}

// Little bags of air that fill and empty with every breath: full, they touch; empty, there are gaps between them. `spots` lists { p, R }; `breath(t)` runs from 0, out, to 1, in.
export function balloons(K, tag, spots, { breath, small = 0.72, mat, skin = mat, opts = {}, make }) {
  return spots.map(({ p, R }, i) => { const k = (t) => small + (1 - small) * breath(t); K.moving(`${tag}${i}`, tag, { grip: 0.2, bounce: 0.05, ...opts, pose: (t) => ({ p, q: STILL, k: k(t) }) }, (B) => { const prof = [[0.001, -0.07], [R * 0.6, -0.03], [R * 0.86, 0], [R * 0.97, -0.08], [R, -0.3]]; lathe(B, { mat, segs: 32, out: UP, profile: prof, uv: (a, j) => { const q = prof[a][0] / R / 2; return [0.5 + q * Math.cos((j / 32) * TAU), 0.5 + q * Math.sin((j / 32) * TAU)]; } }); lathe(B, { mat: skin, segs: 32, profile: Array.from({ length: 7 }, (_, a) => { const e = (a / 6) * 1.5; return [R * Math.cos(e), -0.3 - R * 0.9 * Math.sin(e)]; }) }); make?.(B, i); hide(B); }); return { p, R, i, name: `${tag}${i}`, r: (t) => R * k(t) }; });
}

// Two rows of ribs that reach out from either side and close between each other like the fingers of folded hands. `open(t)`: 0 is a floor, 1 is a gap down the middle.
export function ribcage(K, name, a, b, { n = 10, w = 6.4, open, part = 2.7, lap = 1.2, thick = 0.4, mat, side = mat, opts = {} }) {
  const d = add(b, a, -1), L = Math.hypot(d[0], d[2]), len = L / n, yaw = yawOf(d), q = quatAxis(0, 1, 0, yaw), r = [Math.cos(yaw), 0, -Math.sin(yaw)]; for (const e of [-1, 1]) K.moving(`${name}${e < 0 ? 'l' : 'r'}`, 'rib', { grip: 0.15, bounce: 0.03, ...opts, pose: (t) => ({ p: add(a, r, e * part * open(t)), q }) }, (B) => { for (let i = e < 0 ? 0 : 1; i < n; i += 2) { const z0 = -(i * len + 0.02), z1 = -((i + 1) * len - 0.02), F = framesFrom([[0, 0, z0], [0, 0, z1]]), h = w / 2 + lap; slabOf(B, F.map((f) => ({ ...f, p: add(f.p, [1, 0, 0], e * (w / 2 - h / 2)) })), { w: h, mat, side, edge: side, thick, border: 0.14, lip: 0.05 }); } hide(B); });
  return { name, a, b, n, len, L, w, yaw, open, r, part, lap, shut: (t, T) => { for (let k = 0; k <= T; k += 0.15) if (open(t + k) > 0.08) return false; return true; } };
}

// A backbone for a bridge: one bone after another, winding from side to side like a snake. `x(s, t)` is how far to the right of its line it lies there.
export function backbone(K, tag, fr, { n, w = 4.4, A = 2.2, wave = 26, P = 6, off = 0, thick = 0.6, mat, side = mat, still = () => false, opts = {}, make }) {
  const L = fr.at(-1).s, len = L / n, x = (s, t) => A * smooth(clamp(Math.min(s, L - s) / 7, 0, 1)) * Math.sin(((t + off) / P - s / wave) * TAU);
  const list = Array.from({ length: n }, (_, i) => { const s = (i + 0.5) * len, f = between(fr, s), yaw = yawOf(f.f), sl = Math.asin(clamp(f.f[1], -1, 1)), q = (t) => quatMul(quatAxis(0, 1, 0, yaw - Math.atan2(x(s + 0.5, t) - x(s - 0.5, t), 1)), quatAxis(1, 0, 0, sl)); K.moving(`${tag}${i}`, tag, { grip: 0.9, bounce: 0.03, ...opts, pose: (t) => ({ p: add(f.p, f.r, x(s, t)), q: q(t) }) }, (B) => { slabOf(B, framesFrom([[0, 0, len * 0.56], [0, 0, -len * 0.56]]), { w, mat, side, edge: side, thick, border: 0.2, lip: 0.08 }); make?.(B, i); hide(B); }); return { s, i, name: `${tag}${i}`, still: still(i) }; });
  return { fr, L, n, len, w, A, wave, P, x, list, at: (s, t) => onPath(fr, clamp(s, 0, L - 1e-3), x(s, t)), with: (s, t) => { const v = (x(s, t + 0.02) - x(s, t - 0.02)) * 25, f = frameAt(fr, clamp(s, 0, L - 1e-3)); return scale(f.r, v); } };
}

// Vocal cords: two bands across a gap, side by side. While the voice rests they stand apart, and while it hums they lie together and make one floor. `open(t)`: 0 is shut.
export function cords(K, name, a, b, { w = 2.3, gap = 1.9, P = 6, shut = 3, move = 0.5, off = 0, thick = 0.35, mat = 'cord', opts = {} }) {
  const d = add(b, a, -1), L = Math.hypot(...d), yaw = yawOf(d), q = quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, Math.asin(d[1] / L))), r = [Math.cos(yaw), 0, -Math.sin(yaw)], open = (t) => 1 - rest4(mod(t + off, P), shut + move, 1, move);
  for (const e of [-1, 1]) K.moving(`${name}${e < 0 ? 'l' : 'r'}`, 'cord', { grip: 0.5, bounce: 0.03, ...opts, pose: (t) => ({ p: add(a, r, e * (w / 2 + 0.015 + (gap / 2) * open(t))), q }) }, (B) => { slabOf(B, framesFrom([[0, 0, 0], [0, 0, -L / 2], [0, 0, -L]]), { w, mat, side: mat, edge: mat, thick, border: 0.16, lip: 0.05 }); hide(B); });
  return { name, a, b, L, w, gap, P, off, yaw, r, open, hum: (t) => open(t) < 0.05, shut: (t, T) => { for (let k = 0; k <= T; k += 0.12) if (open(t + k) > 0.12) return false; return true; } };
}

// A row of upper teeth that comes down all at once, and goes up again: whoever is between two of them, over a cavity, is safe. `list` gives where each one bites, `long` how far along the road it reaches.
export function jaws(K, name, fr, list, { P, on = 0.7, off = 0, w = 5, long = 2.6, h = 2.4, high = 3.1, fall = 0.22, mat = 'tooth', opts = {}, make }) {
  const down = (t) => { const u = mod(t + off, P); return u < fall ? ease01(u / fall) : u < fall + on ? 1 : 1 - ease01((u - fall - on) / 0.7); }, soon = (t) => { const u = P - mod(t + off, P); return u < 0.6 ? 1 - u / 0.6 : 0; };
  list.forEach((s, i) => { const p = onPath(fr, s, 0, 0.06), yaw = yawOf(frameAt(fr, s).f), q = quatAxis(0, 1, 0, yaw); K.moving(`${name}${i}`, 'bite', { bounce: 0.05, kick: 2.6, ...opts, pose: (t) => ({ p: add(p, UP, high * (1 - down(t)) - 0.12 * soon(t)), q }) }, (B) => { if (make) make(B, i); else kerb(B, framesFrom([[-w / 2, 0, 0], [w / 2, 0, 0]]), 0, { h, t: long, mat }); hide(B); }); });
  return { name, list, long, P, off, down, soon, high, w, clear: (t, d = 0.5) => { for (let k = 0; k <= d; k += 0.08) if (down(t + k) > 0.35) return false; return true; } };
}

// Little bones hinged end to end, like the hammer, anvil and stirrup: every other joint goes up as its neighbours go down, but the road never breaks.
export function linkage(K, tag, a, b, { n = 5, w = 4, A = 0.7, P = 4, off = 0, thick = 0.4, mat, side = mat, rail, opts = {}, make }) {
  const d = add(b, a, -1), D = Math.hypot(d[0], d[2]), l = D / n, yaw = yawOf(d), y = (j, t) => (j <= 0 || j >= n ? 0 : (j % 2 ? 1 : -1) * A * Math.sin(((t + off) / P) * TAU)), J = (j, t) => add(add(a, d, j / n), UP, y(j, t));
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { grip: 0.3, bounce: 0.03, ...opts, pose: (t) => { const p = J(i, t), q = J(i + 1, t); return { p: scale(add(p, q), 0.5), q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, Math.atan2(q[1] - p[1], l))) }; } }, (B) => { const F = framesFrom([[0, 0, l / 2 + 0.1], [0, 0, 0], [0, 0, -l / 2 - 0.1]]); slabOf(B, F, { w, mat, side, edge: side, thick, border: 0.16, lip: 0.06 }); if (rail) for (const e of [-1, 1]) kerb(B, F, e * (w / 2 - 0.1), { h: 0.34, t: 0.18, mat: rail }); make?.(B, i); hide(B); });
  return { a, b, n, l, w, A, P, y, J, yaw, at: (s, t) => { const j = clamp(Math.floor(s / l), 0, n - 1), k = s / l - j; return add(scale(J(j, t), 1 - k), J(j + 1, t), k); } };
}

// A floor to be learnt by heart: one way across it is safe, and is shown now and then; every other tile lets go. `path` lists the column to be on in each row, and may stay in a row to go sideways.
export function recall(K, tag, o, { cols = 5, size = 2.3, path, also = [], P = 9, beat = 0.28, hold = 1.2, thick = 0.35, gap = 0.06, mat, side = mat, opts = {} }) { // `path`: [column, row] one after another; `also`: others that hold
  const rows = Math.max(...path.map((q) => q[1])) + 1, at = (c, r) => o((c - (cols - 1) / 2) * size, 0, (r + 0.5) * size), way = new Map(path.map(([c, r], i) => [`${c},${r}`, i])), yaw = yawOf(o.f), cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = way.get(`${c},${r}`), safe = i !== undefined || also.some((q) => q[0] === c && q[1] === r), p = at(c, r), name = `${tag}${r * cols + c}`; cells.push({ c, r, p, name, safe, i: i ?? -1 }); K.moving(name, safe ? `${tag}-safe` : tag, { bounce: 0.03, grip: 0.1, ...(safe ? {} : { give: { drop: { after: 0.46, rest: 2.4, deep: 13 } } }), ...opts, pose: () => ({ p, q: quatAxis(0, 1, 0, yaw) }) }, (B) => { slabOf(B, framesFrom([[0, 0, size / 2 - gap / 2], [0, 0, -size / 2 + gap / 2]]), { w: size - gap, mat, side, edge: side, thick, border: 0.14, lip: 0.05 }); hide(B); }); }
  const shown = path.length * beat; return { cells, cols, rows, size, path, P, shown, hold, at, lit: (i, t) => { const u = mod(t, P); return i < 0 ? 0 : clamp((u - i * beat) / 0.18, 0, 1) * clamp((shown + hold - u) / 0.5, 0, 1); }, done: (t) => { const u = mod(t, P); return u > shown && u < shown + hold; } };
}

// The iris of an eye: flat blades all round that slide in and out, so that the hole in the middle grows and shrinks. `r(t)` is how wide it stands. It lies in a round hole of radius R in the floor.
export function iris(K, tag, c, { n = 10, R, r, thick = 0.16, mat, side = mat, opts = {} }) {
  const W = 2 * (R + 0.5) * Math.tan(Math.PI / n) + 0.1; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, f = [-Math.sin(a), 0, -Math.cos(a)], q = quatAxis(0, 1, 0, a); K.moving(`${tag}${i}`, tag, { grip: 0.25, bounce: 0.02, ...opts, pose: (t) => ({ p: add(add(c, f, r(t)), UP, -0.012 - i * 0.0012), q }) }, (B) => { slabOf(B, framesFrom([[0, 0, 0], [0, 0, -R / 2], [0, 0, -R - 0.3]]), { w: W, mat, side, edge: mat, thick, border: 0.1, lip: 0.03 }); hide(B); }); }
  return { c, n, R, r, W, tight: (t, T, x = 0.42) => { for (let k = 0; k <= T; k += 0.12) if (r(t + k) > x) return false; return true; } };
}

// ---------------------------------------------------------------- out of a pinball machine
const across = (fr, s) => quatAxis(0, 1, 0, yawOf(frameAt(fr, s).f));

// A flipper: a bat that stands on the floor and lies against its stop, until it is set off and swats whatever leans on it up the table. At rest it points along `yaw` from its hinge; it swings through A.
export function flipper(K, name, hinge, yaw, { len = 5, h = 1.15, r0 = 0.85, r1 = 0.45, A = 1.05, up = 0.07, stay = 0.22, down = 0.28, mat = 'bat', side = mat, opts = {} } = {}) {
  const T = up + stay + down, k = (u) => (u <= 0 ? 0 : u < up ? u / up : u < up + stay ? 1 : Math.max(0, 1 - (u - up - stay) / down)), rim = [...Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [r0 * Math.cos(a), 0, r0 * Math.sin(a)]; }), ...Array.from({ length: 7 }, (_, i) => { const a = Math.PI + (i / 6) * Math.PI; return [r1 * Math.cos(a), 0, -len + r1 * Math.sin(a)]; })];
  const body = cued(K, name, 'flipper', { T, roam: len, gone: (u) => u > 0 && u < T, opts: { bounce: 0.1, ...opts }, pose: (u) => ({ p: hinge, q: quatAxis(0, 1, 0, yaw + A * k(u)) }), make: (B) => { plaza(B, rim, { mat, side, thick: h, y: h + 0.04 }); hide(B); } });
  return { name, p: hinge, yaw, len, h, r0, r1, A, T, body, k: (t) => (body.lit === null ? 0 : k(t - body.lit)) };
}

// A bank of drop targets: plates that stand shoulder to shoulder across the road. Each one that is hit falls through the floor, and they all come up again after a while.
export function dropbank(K, name, fr, s, { n = 4, w, h = 1.7, t: thick = 0.42, gap = 0.1, keep = 14, fall = 0.15, back = 0.5, mat = 'target', opts = {}, make }) {
  const wide = w / n, q = across(fr, s), T = keep + back, k = (u) => (u <= 0 ? 0 : u < fall ? u / fall : u < keep ? 1 : 1 - ease01((u - keep) / back));
  const list = Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * wide, p = onPath(fr, s, x), body = cued(K, `${name}${i}`, 'target', { T, roam: 3, gone: (u) => u > fall * 0.5 && u < T - 0.03, opts: { bounce: 0.1, kick: 1.8, ...opts }, pose: (u) => ({ p: add(p, UP, 0.05 - (h + 0.25) * k(u)), q }), make: (B) => { if (make) make(B, i, wide - gap); else kerb(B, framesFrom([[-(wide - gap) / 2, 0, 0], [(wide - gap) / 2, 0, 0]]), 0, { h, t: thick, mat }); hide(B); } }); return { i, x, p, body, name: `${name}${i}`, down: (t) => (body.lit === null ? 0 : k(t - body.lit)) }; });
  return { name, s, n, w, h, T, wide: wide - gap, thick, q, list };
}

// A spinner: a plate on an axle across the road, a little above your head. It lies flat for a while and lets you under it, then whirls round `half` half-turns. dir 1 slaps you on, -1 slaps you back.
export function spinner(K, name, fr, s, { w, P = 3.2, spin = 1.3, half = 4, off = 0, dir = 1, y = 1.95, h = 2.9, t: thick = 0.14, mat = 'spinner', opts = {}, make }) {
  const yaw = across(fr, s), p = onPath(fr, s, 0, y), rest = P - spin, ang = (t) => { const n = Math.floor((t + off) / P), u = t + off - n * P, k = clamp((u - rest) / spin, 0, 1); return dir * Math.PI * half * (n + 1 - (1 - k) ** 2); };
  K.moving(name, 'spinner', { bounce: 0.1, ...opts, pose: (t) => ({ p, q: quatMul(yaw, quatAxis(1, 0, 0, Math.PI / 2 + ang(t))) }) }, (B) => { if (make) make(B); else kerb(B, framesFrom([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0]]), 0, { h, t: thick, mat }); hide(B); });
  const open = (t) => mod(t + off, P) < rest; return { name, s, p, w, h, y, P, off, dir, rest, spin, ang, open, clear: (t, d = 0.5) => { const u = mod(t + off, P); return u + d < rest; }, soon: (t) => { const u = rest - mod(t + off, P); return u > 0 && u < 0.6 ? 1 - u / 0.6 : 0; } };
}

// A pop bumper: a round post under a wide cap that throws off whatever touches it. With `reach` it slides to and fro along `dir`.
export function popper(K, name, p, { R = 1.25, h = 1.5, kick = 9, reach = 0, dir = [1, 0, 0], P = 4, off = 0, mat = 'popper', opts = {} } = {}) {
  const at = (t) => (reach ? add(p, dir, reach * Math.sin(((t + off) / P) * TAU)) : p);
  const body = K.moving(name, 'popper', { kick, bounce: 0.3, ...opts, pose: (t) => ({ p: at(t), q: STILL }) }, (B) => { lathe(B, { mat, segs: 24, profile: [[R, -0.05], [R, h], [0.001, h + 0.5]] }); hide(B); }); return { name, p, R, h, reach, at, body };
}

// A slingshot: a rubber band stretched between two posts that flings you off. `a` and `b` are its ends.
export function sling(K, name, a, b, { h = 1.05, t: thick = 0.34, kick = 8, mat = 'rubber', opts = {} } = {}) {
  const c = scale(add(a, b), 0.5), d = add(b, a, -1), l = Math.hypot(d[0], d[2]), q = quatAxis(0, 1, 0, yawOf(d)), body = K.moving(name, 'sling', { kick, bounce: 0.3, ...opts, pose: () => ({ p: c, q }) }, (B) => { kerb(B, framesFrom([[0, 0.05, l / 2], [0, 0.05, -l / 2]]), 0, { h, t: thick, mat }); hide(B); }); return { name, a, b, c, l, body };
}

// A wire ramp: thin rods along any path, two to roll on and the others to keep you in. The two at the bottom dive under the floor at either end. Gives the places where hoops hold them together.
export function wireform(B, path, { wires = [[-0.42, 0.07], [0.42, 0.07], [-0.98, 0.62], [0.98, 0.62], [-1.05, 1.4], [1.05, 1.4]], r = 0.1, mat = 'wire', sides = 6, sink = 1.4, deep = 0.45, hoop = 5 }) {
  const n = path.length - 1, L = path[n].s, more = (f, k) => [0.4, 1].map((q) => ({ ...f, p: add(f.p, f.f, k * q * sink), s: f.s + k * q * sink })), long = [...more(path[0], -1).reverse(), ...path, ...more(path[n], 1)];
  wires.forEach(([x, y], w) => { const low = w < 2, fr = low ? long : path, m = fr.length - 1, dive = (s) => (low ? -deep * ease01(clamp((0.2 - Math.min(s, L - s)) / sink, 0, 1)) : 0); B.patch({ mat, rows: m, cols: sides, at: (i, j) => { const a = (j / sides) * TAU; return add(add(fr[i].p, fr[i].r, x + r * Math.cos(a)), fr[i].u, y + dive(fr[i].s) + r * Math.sin(a)); }, uv: (i, j) => [j / sides, fr[i].s / 1.2], out: (i, j) => { const a = ((j + 0.5) / sides) * TAU; return add(scale(fr[i].r, Math.cos(a)), fr[i].u, Math.sin(a)); } }); });
  const hoops = []; for (let s = hoop / 2; s < L; s += hoop) hoops.push(s); return { path, L, wires, r, hoops };
}

// A field of brass pins on a sloping board, every other row half a step aside. They are all one thing, so `at` tells them apart.
export function nails(K, name, fr, { w, from, to, pitch = 2.5, row = 2.4, r = 0.16, h = 1.1, bounce = 0.55, kick = 1.5, skip = () => false, mat = 'nail', opts = {} }) {
  const c = onPath(fr, (from + to) / 2), list = []; let k = 0; for (let s = from; s <= to; s += row, k++) { const n = Math.floor((w - 1.2) / pitch), odd = k % 2, m = odd ? n : n + 1; for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * pitch; if (!skip(s, x, k)) list.push({ s, x, k, p: onPath(fr, s, x) }); } }
  const body = K.moving(name, 'nail', { bounce, kick, ...opts, pose: () => ({ p: c, q: STILL }) }, (B) => { for (const q of list) lathe(B, { mat, segs: 8, profile: [[r, -0.05], [r, h], [0.001, h + 0.12]], at: add(q.p, c, -1) }); hide(B); }); return { name, list, r, h, body, at: (p) => { let best = 0, d = 1e9; list.forEach((q, i) => { const e = Math.hypot(q.p[0] - p[0], q.p[2] - p[2]); if (e < d) { d = e; best = i; } }); return best; } };
}

// A cam: a big disc that stands across the road with notches cut in its rim, and turns by half a notch at a time. You go through while a notch is at the bottom.
export function cam(K, name, fr, s, { R = 4.4, n = 3, gap = 2.5, deep = 2.2, P = 2.6, move = 0.45, off = 0, dir = 1, t: thick = 0.4, high = R - 0.12, mat = 'cam', side = mat, opts = {} }) {
  const yaw = across(fr, s), p = onPath(fr, s, 0, high), ang = (t) => (dir * steps(t, P / 2, move, off) * Math.PI) / n, half = Math.asin(gap / 2 / (R - deep / 2));
  const cut = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * TAU) / n; cut.push([a - half, R], [a - half * 0.98, R - deep], [a, R - deep], [a + half * 0.98, R - deep], [a + half, R]); const m = 12, b = a + half, e = a + TAU / n - half; for (let k = 1; k < m; k++) cut.push([b + ((e - b) * k) / m, R]); } cut.push([cut[0][0] + TAU, cut[0][1]]);
  K.moving(name, 'cam', { bounce: 0.15, ...opts, pose: (t) => ({ p, q: quatMul(yaw, quatAxis(0, 0, 1, ang(t))) }) }, (B) => { const at = ([a, r], z) => [r * Math.cos(a), r * Math.sin(a), z]; for (const e of [-1, 1]) B.patch({ mat, rows: 1, cols: cut.length - 1, at: (i, j) => at([cut[j][0], i ? cut[j][1] : 0.001], (e * thick) / 2), uv: (i, j) => { const q = at([cut[j][0], i ? cut[j][1] : 0], 0); return [0.5 + q[0] / R / 2, 0.5 + q[1] / R / 2]; }, out: [0, 0, e] }); B.patch({ mat: side, rows: 1, cols: cut.length - 1, at: (i, j) => at(cut[j], (i - 0.5) * thick), out: (i, j) => { const a = cut[j], b = cut[j + 1], x = a[1] * Math.cos(a[0]) - b[1] * Math.cos(b[0]), y = a[1] * Math.sin(a[0]) - b[1] * Math.sin(b[0]); return [-y, x, 0]; } }); hide(B); });
  const u = (t) => mod(t + off, P), open = (t) => u(t) > P / 2 + move; return { name, s, p, R, n, P, off, ang, open, clear: (t, d = 0.4) => u(t) > P / 2 + move && u(t) + d < P, soon: (t) => { const k = P - u(t); return k < 0.5 ? 1 - k / 0.5 : 0; }, thick, high };
}

// Newton's cradle, as big as a gate: steel balls in a row across the road. The one at the left end swings out, comes back, and the one at the right end swings out instead.
export function cradle(K, name, fr, s, { n = 5, R = 1.05, L = 7, A = 0.62, P = 3.4, off = 0, lift = 0.06, opts = {}, make }) {
  const f = frameAt(fr, s), yaw = across(fr, s), w = (t) => Math.sin(((t + off) / P) * TAU), ang = (i, t) => (i === 0 ? -A * Math.max(0, w(t)) : i === n - 1 ? A * Math.max(0, -w(t)) : 0), x0 = (i) => (i - (n - 1) / 2) * 2.01 * R, top = R + lift + L, pivot = (i) => onPath(fr, s, x0(i), top), at = (i, t) => { const a = ang(i, t); return add(add(pivot(i), f.r, L * Math.sin(a)), UP, -L * Math.cos(a)); };
  for (let i = 0; i < n; i++) K.moving(`${name}${i}`, 'steel', { bounce: 0.35, kick: 1.6, core: R * 0.8, ...opts, pose: (t) => ({ p: at(i, t), q: quatMul(yaw, quatAxis(0, 0, 1, ang(i, t))) }) }, (B) => { if (make) make(B, i); else ball(B, { R, mat: 'steel', segs: 20 }); hide(B); });
  const out = (e, t) => Math.max(0, -e * w(t)); return { name, s, n, R, L, A, P, off, x0, top, pivot, at, ang, lane: ((n - 1) / 2) * 2.01 * R, out, clear: (e, t, d = 0.5) => out(e, t) > 0.5 && out(e, t + d) > 0.5, click: (t) => mod(t + off, P / 2) }; // `out(e, t)`: how far the ball at the left (-1) or right (1) end has swung out of its lane
}

// Score reels: drums with ten flat faces sunk into the road, so that only the top one shows. Now and then they roll on by one, and take you along: dir 1 forwards, -1 back.
export function reels(K, tag, fr, list, { w = 6, face = 2.6, P = 2.4, move = 0.35, mat = 'reel', side = 'reelside', opts = {}, make }) {
  const r = face / 2 / Math.tan(Math.PI / 10), q = face / 2 / Math.sin(Math.PI / 10), P0 = (k) => { const a = ((k - 0.5) / 10) * TAU; return [0, q * Math.cos(a), -q * Math.sin(a)]; };
  return list.map(({ s, dir = 1, off = 0, P: own = P }, i) => { const yaw = across(fr, s), p = onPath(fr, s, 0, -r - 0.015), n = (t) => steps(t, own, move, off), ang = (t) => (-dir * n(t) * TAU) / 10; K.moving(`${tag}${i}`, 'reel', { grip: 1.6, bounce: 0.02, ...opts, pose: (t) => ({ p, q: quatMul(yaw, quatAxis(1, 0, 0, ang(t))) }) }, (B) => { for (let k = 0; k < 10; k++) { const a = P0(k), b = P0(k + 1), up = scale(add(a, b), 0.5); B.patch({ mat, rows: 1, cols: 1, at: (x, y) => add(x ? b : a, [1, 0, 0], (y - 0.5) * w), uv: (x, y) => [y, (k + x) / 10], out: up }); for (const e of [-1, 1]) B.patch({ mat: side, rows: 1, cols: 1, at: (x, y) => (y ? (x ? b : a) : [0, 0, 0]).map((v, c) => (c ? v : (e * w) / 2)), out: [e, 0, 0] }); } make?.(B, i); hide(B); }); return { i, s, dir, off, P: own, p, r, q, face, w, ang, n, name: `${tag}${i}`, still: (t, d = 0.5) => { const u = mod(t + off, own); return u > move && u + d < own; }, left: (t) => own - mod(t + off, own) }; });
}

// A ramp hinged at its far end: down, it leads up; every so often its near end is hauled up out of reach. `a` is its foot and `b` its top.
export function liftramp(K, name, a, b, { w = 5, up = 2, P = 6, on = 3.4, move = 0.5, off = 0, thick = 0.24, mat, side = mat, rail, opts = {} }) {
  const d = add(b, a, -1), run = Math.hypot(d[0], d[2]), D = Math.hypot(run, d[1]), a0 = Math.asin(d[1] / D), yaw = quatAxis(0, 1, 0, yawOf(d)), k = (t) => { const u = mod(t + off, P); return u < on ? 0 : u < on + move ? ease01((u - on) / move) : u < P - move ? 1 : 1 - ease01((u - P + move) / move); }, most = Math.asin(clamp((d[1] - up) / D, -1, 1)) - a0;
  K.moving(name, 'liftramp', { grip: 0.2, bounce: 0.03, ...opts, pose: (t) => ({ p: b, q: quatMul(yaw, quatAxis(1, 0, 0, a0 + most * k(t))) }) }, (B) => { const F = framesFrom([[0, 0, D + 0.12], [0, 0, D / 2], [0, 0, 0]]); slabOf(B, F, { w, mat, side, edge: side, thick, border: 0.16, lip: 0.05 }); if (rail) for (const e of [-1, 1]) kerb(B, F, e * (w / 2 - 0.12), { h: 0.5, t: 0.2, mat: rail }); hide(B); });
  return { name, a, b, D, w, P, off, on, k, down: (t, d2 = 0) => k(t) < 0.02 && k(t + d2) < 0.02 };
}

// The tilt bob of a pinball machine: a heavy cone on a long wire that goes round and round over the road.
export function bob(K, name, c, { R = 0.9, h = 2.2, L = 16, a = 3, b = a, P = 4, off = 0, yaw = 0, kick = 6, opts = {}, make }) {
  const at = (t) => { const u = ((t + off) / P) * TAU, x = a * Math.cos(u), z = b * Math.sin(u); return [c[0] + x * Math.cos(yaw) + z * Math.sin(yaw), c[1] + 0.12, c[2] - x * Math.sin(yaw) + z * Math.cos(yaw)]; };
  K.moving(name, 'bob', { kick, bounce: 0.3, ...opts, pose: (t) => { const p = at(t), x = p[0] - c[0], z = p[2] - c[2], d = Math.hypot(x, z); return { p, q: d < 1e-6 ? STILL : quatAxis(z / d, 0, -x / d, -Math.atan2(d, L)) }; } }, (B) => { if (make) make(B); else lathe(B, { mat: 'bob', segs: 20, profile: [[0.001, 0], [R * 0.55, 0.5], [R, 1.1], [R, h - 0.3], [R * 0.4, h], [0.001, h + 0.1]] }); hide(B); }); return { name, c, R, h, L, at, a, b, P };
}

// ---- Added for world 13, the painted book ----
// A low wall whose distance from the middle of the road changes along the way.
export const brim = (B, fr, x, o = {}) => kerb(B, fr.map((f) => ({ ...f, p: add(f.p, f.r, x(f.s)) })), 0, o);

// A road drawn with a broad pen: wide where it runs across the nib and narrow where it runs along it. `nib` is the angle the pen is held at.
export function penstroke(B, fr, { thick, thin, nib = 0.7, ease = 7, start = thick, end = thick, mat, side = mat, edge = mat, deep = 0.7, border = 0.3, cols = 4, tile = 3 }) {
  const n = fr.length - 1, L = fr[n].s, raw = fr.map((f) => thin + (thick - thin) * Math.abs(Math.sin(yawOf(f.f) - nib))), half = fr.map((f, i) => { let a = 0, m = 0; for (let j = i; j >= 0 && f.s - fr[j].s < ease / 2; j--) { a += raw[j]; m++; } for (let j = i + 1; j <= n && fr[j].s - f.s < ease / 2; j++) { a += raw[j]; m++; } let w = a / m; w = start + (w - start) * smooth(f.s / ease); return (end + (w - end) * smooth((L - f.s) / ease)) / 2; });
  const P = (i, x, y) => add(add(fr[i].p, fr[i].r, x), fr[i].u, y), up = fr[n >> 1].u, H = (s) => { const i = indexAt(fr, clamp(s, 0, L)), k = clamp((s - fr[i].s) / ((fr[i + 1]?.s ?? L) - fr[i].s || 1), 0, 1); return half[i] + ((half[i + 1] ?? half[i]) - half[i]) * k; };
  B.patch({ mat, rows: n, cols, at: (i, j) => P(i, (half[i] - border) * (-1 + (2 * j) / cols), 0), uv: (i, j) => [((half[i] - border) * (-1 + (2 * j) / cols)) / tile, fr[i].s / tile], out: up });
  for (const k of [-1, 1]) { B.patch({ mat: edge, rows: n, cols: 1, at: (i, j) => P(i, k * (half[i] - (j ? 0 : border)), 0), uv: (i, j) => [j, fr[i].s], out: up }); B.patch({ mat: side, rows: n, cols: 1, at: (i, j) => P(i, k * half[i], -j * deep), uv: (i, j) => [fr[i].s / 2, j], out: (i) => scale(fr[Math.min(i, n)].r, k) }); }
  B.patch({ mat: side, rows: n, cols: 1, at: (i, j) => P(i, j ? half[i] : -half[i], -deep), out: scale(up, -1) }); for (const e of [0, n]) B.patch({ mat: side, rows: 1, cols: 1, at: (i, j) => P(e, j ? half[e] : -half[e], -i * deep), out: scale(fr[e].f, e ? 1 : -1) });
  return { half: H, w: (s) => 2 * H(s), L };
}

// A path cut into short pieces that can each come and go. `cue(on)` gives, for the piece that starts and ends at those distances, its height and when nobody can touch it.
const pieced = (K, tag, fr, { w, pitch, thick, mat, side, T, roam, opts, make }, cue) => { const L = fr.at(-1).s, n = Math.round(L / pitch), len = L / n; return Array.from({ length: n }, (_, i) => { const a = i * len, b = a + len, m = between(fr, a + len / 2), F = [between(fr, a - 0.03), m, between(fr, b + 0.03)].map((f, k) => ({ ...f, p: add(f.p, m.p, -1), s: k * (len / 2) })), { y, gone } = cue(a, b, i); return Object.assign(cued(K, `${tag}${i}`, tag, { T, roam, opts: { bounce: 0.05, grip: 0.1, ...opts }, gone, pose: (u) => ({ p: add(m.p, UP, y(u)), q: STILL }), make: (B) => { slabOf(B, F, { w, mat, side, edge: side, thick, border: 0.14, lip: 0.03 }); make?.(B, i, F); } }), { at: a + len / 2 }); }); };
// A pen writes a road in front of you once it is set off, and the ink fades again behind you.
export function scribe(K, tag, fr, { w, v = 6, wait = 0.5, keep = 9, pitch = 2.2, thick = 0.28, mat, side = mat, opts = {}, make }) {
  const L = fr.at(-1).s, T = wait + L / v + keep + 1.6, list = pieced(K, tag, fr, { w, pitch, thick, mat, side, T, roam: 26, opts, make }, (a) => { const on = wait + a / v, off = on + keep; return { y: (u) => (u < on ? -24 : u < off ? 0 : -Math.min(24, 11 * (u - off) ** 2)), gone: (u) => u < on || u > off + 0.3 }; });
  return { fr, L, w, v, wait, keep, T, list, nib: (u) => Math.min(L, v * Math.max(0, u - wait)), wet: (t, s) => (list[0].lit === null ? -1 : t - list[0].lit - wait - s / v) }; // `wet`: how long ago the pen was at s
}
// A road that something eats from behind once it is set off, at v metres a second.
export function nibble(K, tag, fr, { w, v = 4.6, wait = 1.5, pitch = 2.2, thick = 0.5, back = 5, mat, side = mat, opts = {}, make }) {
  const L = fr.at(-1).s, T = wait + L / v + back, list = pieced(K, tag, fr, { w, pitch, thick, mat, side, T, roam: 26, opts, make }, (a, b) => { const off = wait + (a + b) / 2 / v; return { y: (u) => (u < off - 0.35 ? 0 : u < off ? -0.05 * Math.abs(Math.sin(u * 40)) : -Math.min(26, 11 * (u - off) ** 2)), gone: (u) => u > off + 0.3 }; });
  return { fr, L, w, v, wait, T, list, front: (t) => (list[0].lit === null ? null : v * (t - list[0].lit - wait)), lead: (t, s) => (list[0].lit === null ? L : s - v * (t - list[0].lit - wait)) };
}

// A black letter as tall as a house, standing across the road and shuffling from side to side: the way through is between its strokes. `xs` are the strokes.
export function minim(K, name, fr, s, { xs, r = 0.52, h = 3.6, A = 1.4, P = 5, off = 0, mat = 'letter', opts = {}, make }) {
  const yaw = yawOf(frameAt(fr, s).f), x = (t) => A * Math.sin(((t + off) / P) * TAU), gaps = xs.slice(1).map((b, i) => (b + xs[i]) / 2); K.moving(name, 'letter', { bounce: 0.25, ...opts, pose: (t) => ({ p: onPath(fr, s, x(t)), q: quatAxis(0, 1, 0, yaw) }) }, (B) => { for (const q of xs) lathe(B, { mat, segs: 4, at: [q, 0, 0], profile: [[r, 0.02], [r, h]] }); make?.(B); for (const o of B.parts) o.skip = true; });
  return { name, s, xs, x, h, r, A, P, gaps, way: (t, near = 0) => { const X = gaps.map((g) => g + x(t)); return X.reduce((b, q) => (Math.abs(q - near) < Math.abs(b - near) ? q : b)); } };
}

// A cat goes for a walk: two paws that come down by turns at the places in `spots`, one after another, and then for a while no cat.
export function paws(K, tag, spots, { beat = 0.75, rest = 4, high = 4.5, off = 0, yaws = spots.map(() => 0), opts = {}, make }) {
  const n = spots.length, P = (n + 2) * beat + rest, age = (t) => mod(t + off, P), land = (i) => (i + 1) * beat, sky = 16;
  const where = (e, t) => { const u = age(t); let i = e; while (i + 2 < n && u > land(i) + beat * 1.1) i += 2; const a = land(i); if (i === e && u <= a) { const k = clamp(1 - (a - u) / beat, 0, 1); return { i, p: add(spots[i], UP, sky * (1 - k * k)), down: k === 1 ? 1 : 0 }; } if (u >= a) { const k = clamp((u - a - beat * 1.1) / beat, 0, 1); return { i, p: add(spots[i], UP, i + 2 >= n ? sky * k * k : 0), down: k > 0 ? 0 : 1 }; } const from = land(i - 2) + beat * 1.1, k = clamp((u - from) / (a - from), 0, 1), m = ease01(Math.min(1, k * 1.25)); return { i, p: add(add(scale(spots[i - 2], 1 - m), spots[i], m), UP, high * Math.sin(Math.PI * Math.min(1, k)) ** 0.8), down: 0 }; };
  for (const e of [0, 1]) K.moving(`${tag}${e}`, tag, { bounce: 0.1, kick: 4, ...opts, pose: (t) => { const q = where(e, t); return { p: q.p, q: quatAxis(0, 1, 0, yaws[q.i]) }; } }, (B) => make(B, e));
  return { tag, n, P, beat, spots, yaws, age, land, where, soon: (i, t) => { const d = mod(land(i) - age(t), P); return d < beat ? 1 - d / beat : 0; }, since: (i, t) => mod(age(t) - land(i), P), clear: (i, t, d = 0.6) => { for (let k = 0; k <= d; k += 0.08) { const u = mod(age(t + k) - land(i) + 0.12, P); if (u < beat * 1.1 + 0.3) return false; } return true; } };
}

// A seal the size of a cartwheel that comes down on the road. It is hollow in the middle, for whoever dares to stand there.
export function signet(K, name, p, { R = 2.4, hollow = 1.15, P = 4.4, on = 0.5, off = 0, high = 5, opts = {}, make }) {
  const s = stab(K, name, 'signet', add(p, UP, 0.1), { P, off, on, high, fall: 0.2, opts: { bounce: 0.1, ...opts }, make: (B) => { lathe(B, { mat: 'signet', segs: 32, profile: [[0.001, 1.5], [hollow * 0.85, 1.4], [hollow, 0], [R, 0], [R, 1.3], [0.7, 2], [0.5, 4.5], [0.001, 4.6]] }); make?.(B); for (const o of B.parts) o.skip = true; } });
  return { ...s, name, p, R, hollow, soon: (t) => { const u = P - mod(t + off, P); return u < 0.9 ? 1 - u / 0.9 : 0; }, hits: (q, t) => { const r = Math.hypot(q[0] - p[0], q[2] - p[2]); return s.down(t) > 0.62 && r > hollow - 0.42 && r < R + 0.2 && q[1] < p[1] + 1.6; } };
}

// The lists: riders with lances who come down the road towards you, each in his own lane, and leap off at the end.
export function joust(K, tag, fr, { from = 2, to = fr.at(-1).s - 2, x = 2.3, v = 11, P = 9.5, n = 2, off = 0, opts = {}, make }) {
  const T = (to - from) / v, side = (i) => (i % 2 ? 1 : -1), age = (i, t) => mod(t + off + (i * P) / n, P), s = (i, t) => { const u = age(i, t); return u < T ? to - v * u : null; };
  const pose = (i, t) => { const u = age(i, t), o = ride(fr, clamp(to - v * Math.min(u, T), from, to), side(i) * x), k = clamp(u - T, 0, 1.7), f = [Math.sin(o.yaw), 0, Math.cos(o.yaw)], r = [Math.cos(o.yaw), 0, -Math.sin(o.yaw)]; return { p: add(add(add(o.p, f, v * 0.7 * k), r, side(i) * 6 * k), UP, k >= 1.7 ? -40 : 9 * k - 14 * k * k), q: quatAxis(0, 1, 0, o.yaw + Math.PI) }; };
  for (let i = 0; i < n; i++) K.moving(`${tag}${i}`, tag, { bounce: 0.2, kick: 7, ...opts, pose: (t) => pose(i, t) }, (B) => { kerb(B, framesFrom([[0, 0.1, 1.3], [0, 0.1, -1.3]]), 0, { h: 2, t: 1.5, mat: 'rider' }); kerb(B, framesFrom([[0.35, 0.6, -1.2], [0.1, 0.6, -4.6]]), 0, { h: 0.34, t: 0.3, mat: 'rider' }); make?.(B, i); for (const o of B.parts) o.skip = true; });
  return { tag, fr, from, to, x, v, P, n, T, side, age, s, pose, clear: (e, at, t, d = 1) => { for (let i = 0; i < n; i++) if (side(i) === e) for (let k = 0; k <= d; k += 0.1) { const q = s(i, t + k); if (q !== null && q > at - 2.4 && q < at + 6.4) return false; } return true; } };
}

// A siege engine: sit in its sling and it winds itself down, lets go, and throws you wherever `to` says. Gives what a launcher needs, and `ang(u)`, how far the arm has swung.
export function trebuchet(K, name, p, yaw, { arm = 10, wait = 1.7, back = 1.3, T, reset = 3.5, make }) {
  const f = [-Math.sin(yaw), 0, -Math.cos(yaw)], hinge = add(add(p, f, arm * 0.82), UP, arm * 0.57), ang = (u) => (u <= 0 ? 0 : u < wait ? -0.05 * ease01(u / wait) : u < wait + 0.42 ? 2.5 * ease01((u - wait) / 0.42) : u < wait + 1.2 ? 2.5 + 0.18 * Math.sin((u - wait - 0.42) * 9) * (1 - (u - wait - 0.42) / 0.78) : 2.5 * (1 - ease01((u - wait - 1.2) / reset)));
  const body = cued(K, name, 'trebuchet', { T: wait + 1.3 + reset, gone: () => true, roam: arm + 4, pose: (u) => ({ p: hinge, q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, -ang(u))) }), make: (B) => { ball(B, { R: 0.3, mat: 'trebuchet' }); make?.(B); for (const o of B.parts) o.skip = true; } });
  return { name, p, yaw, f, arm, hinge, wait, T, ang, body, at: (u) => add(p, f, -back * ease01(u / (wait * 0.8))) };
}

// A bridge hinged at its far end, hauled up and let down again. `a` is where you wait and `b` the doorstep.
export function drawbridge(K, name, a, b, { w = 5, P = 7, on = 3.6, move = 1.1, up = 1.15, off = 0, thick = 0.35, mat, side = mat, rail, opts = {}, make }) {
  const d = add(b, a, -1), run = Math.hypot(d[0], d[2]), D = Math.hypot(run, d[1]), a0 = Math.asin(d[1] / D), yaw = quatAxis(0, 1, 0, yawOf(d)), k = (t) => { const u = mod(t + off, P); return u < on ? 0 : u < on + move ? ease01((u - on) / move) : u < P - move ? 1 : 1 - ease01((u - P + move) / move); };
  K.moving(name, 'drawbridge', { grip: 0.2, bounce: 0.03, ...opts, pose: (t) => ({ p: b, q: quatMul(yaw, quatAxis(1, 0, 0, a0 - up * k(t))) }) }, (B) => { const F = framesFrom([[0, 0, D], [0, 0, D / 2], [0, 0, 0]]); slabOf(B, F, { w, mat, side, edge: side, thick, border: 0.2, lip: 0.05 }); if (rail) for (const e of [-1, 1]) kerb(B, F, e * (w / 2 - 0.12), { h: 0.3, t: 0.2, mat: rail }); make?.(B, D); for (const o of B.parts) o.skip = true; });
  return { name, a, b, D, w, P, off, on, k, down: (t, d2 = 0) => { for (let q = 0; q <= d2; q += 0.15) if (k(t + q) > 0.015) return false; return true; } };
}

// Rings of wall on a round floor that turn against each other, like the paper dials in an old book. Each has gaps, `half` a gap wide to either side.
export function volvelle(K, tag, c, rings, { h = 1, t: thick = 0.34, mat, opts = {}, make }) {
  const P = (r, yaw) => [-Math.sin(yaw) * r, 0, -Math.cos(yaw) * r]; return { c, rings: rings.map(({ r, gaps, half = 1.7, P: time, dir = 1, off = 0 }, i) => { const turn = (t) => dir * ((t / time) * TAU + off), H = gaps.map((g) => [mod(g - half / r, TAU), (2 * half) / r]).sort((a, b) => a[0] - b[0]);
    K.moving(`${tag}${i}`, tag, { bounce: 0.12, ...opts, pose: (t) => ({ p: c, q: quatAxis(0, 1, 0, turn(t)) }) }, (B) => { H.forEach(([a, g], k) => { const from = a + g, to = H[(k + 1) % H.length][0] + (k + 1 === H.length ? TAU : 0), n = Math.max(2, Math.ceil(((to - from) * r) / 1.1)); kerb(B, framesFrom(Array.from({ length: n + 1 }, (_, j) => P(r, from + ((to - from) * j) / n))), 0, { h, t: thick, mat }); }); make?.(B, i); for (const o of B.parts) o.skip = true; });
    const off2 = (yaw, t) => { let b = 9; for (const g of gaps) { const d = g + turn(t) - yaw, e = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(e) < Math.abs(b)) b = e; } return b; }; return { i, r, gaps, half, dir, P: time, turn, name: `${tag}${i}`, off: off2, open: (yaw, t, d = 0, room = 0.75) => { for (let k = 0; k <= d; k += 0.08) if (Math.abs(off2(yaw, t + k)) * r > half - room) return false; return true; } }; }) };
}

// The sea as they do it on a stage: rows of painted waves that slide to and fro across the way. You go through where there is a trough.
export function billows(K, tag, fr, list, { w, wave = 6, gap = 2.9, h = 1.3, A = 2.2, P = 6, t: thick = 0.5, mat = 'wave', opts = {}, make }) {
  const m = Math.ceil((w + 2 * A) / wave) + 1, W = m * wave, N = m * 16, high = (x) => { const u = mod(x, wave); return u < gap ? -0.3 : h * Math.sin((Math.PI * (u - gap)) / (wave - gap)) ** 0.55 - 0.05; };
  return { W, wave, gap, high, rows: list.map(({ s, off = 0, dir = 1 }, i) => { const yaw = yawOf(frameAt(fr, s).f), x = (t) => dir * A * Math.sin(((t + off) / P) * TAU); K.moving(`${tag}${i}`, tag, { bounce: 0.15, ...opts, pose: (t) => ({ p: onPath(fr, s, x(t)), q: quatAxis(0, 1, 0, yaw) }) }, (B) => { const at = (j, y, z) => [(j / N) * W - W / 2, y === null ? high((j / N) * W) : y, z]; for (const e of [-1, 1]) B.patch({ mat, rows: 1, cols: N, at: (a, j) => at(j, a ? null : -0.4, (e * thick) / 2), out: [0, 0, e] }); B.patch({ mat, rows: 1, cols: N, at: (a, j) => at(j, null, (a - 0.5) * thick), out: UP }); make?.(B, i); for (const o of B.parts) o.skip = true; });
    const troughs = (t) => Array.from({ length: m }, (_, k) => k * wave + gap / 2 - W / 2 + x(t)).filter((q) => Math.abs(q) < w / 2 - 0.9); return { i, s, x, troughs, way: (t, near = 0) => troughs(t).reduce((b, q) => (Math.abs(q - near) < Math.abs(b - near) ? q : b), 1e9) }; }) };
}

// An island that is not one. Stand on it for a while and it dives, and only comes up again when it thinks you have gone.
export function leviathan(K, name, c, yaw, { R = 4, long = 1.5, stay = 3.8, sink = 1.6, under = 2, rise = 1.8, deep = 9, hump = 0.35, mat, side = mat, opts = {}, make }) {
  const y = (u) => (u <= 0 ? 0 : u < stay ? -0.05 * Math.abs(Math.sin(u * 9)) * smooth((u - stay + 1.6) / 1.4) : u < stay + sink ? -deep * ((u - stay) / sink) ** 2 : u < stay + sink + under ? -deep : -deep * (1 - ease01((u - stay - sink - under) / rise))), prof = [[0.001, hump], [R * 0.45, hump * 0.86], [R * 0.8, hump * 0.4], [R, 0]], turn = ([a, b, z]) => [a, b, z * long];
  const body = cued(K, name, 'whale', { T: stay + sink + under + rise + 0.3, plate: true, roam: deep + 3, opts: { grip: 0.4, bounce: 0.03, ...opts }, pose: (u) => ({ p: add(c, UP, y(u)), q: quatAxis(0, 1, 0, yaw) }), make: (B) => { lathe(B, { mat, segs: 40, out: UP, turn, profile: prof, uv: (i, j) => { const r = prof[i][0], a = (j / 40) * TAU; return [(r * Math.cos(a)) / 3, (r * long * Math.sin(a)) / 3]; } }); lathe(B, { mat: side, segs: 40, turn, profile: [[R, 0], [R * 1.03, -1], [R * 0.9, -2.4]] }); make?.(B); } });
  return { name, c, yaw, R, long, stay, y, body, left: (t) => (body.lit === null ? stay : stay - (t - body.lit)), up: (t) => body.lit === null || y(t - body.lit) > -0.2 };
}

// A ship that puts out as soon as somebody is aboard, rolls all the way across, waits at the far side and comes back empty.
export function voyage(K, name, tag, fr, { T, wait = 1.2, hold = 3, back = 5, roll = 0.09, sway = 3.2, pitch = 0.04, opts = {}, make }) {
  const L = fr.at(-1).s, slow = (k) => { const a = 0.14, v = 1 / (1 - a); k = clamp(k, 0, 1); return k < a ? (0.5 * v * k * k) / a : k > 1 - a ? 1 - (0.5 * v * (1 - k) ** 2) / a : v * (k - a / 2); }, s = (u) => L * (u < wait + T + hold ? slow((u - wait) / T) : 1 - slow((u - wait - T - hold) / back)), sea = (u) => smooth((u - wait) / 2) * smooth((wait + T - u) / 1.6);
  const pose = (u) => { const o = ride(fr, s(u)), m = sea(u); return { p: add(o.p, UP, 0.12 * m * Math.sin(u * 2.1)), q: quatMul(quatAxis(0, 1, 0, o.yaw), quatMul(quatAxis(0, 0, 1, roll * m * Math.sin(((u - wait) / sway) * TAU)), quatAxis(1, 0, 0, pitch * m * Math.sin(((u - wait) / sway) * 4.1)))) }; };
  const body = cued(K, name, tag, { T: wait + T + hold + back + 0.4, plate: true, roam: L + 8, gone: (u) => u > wait + T + hold, opts: { grip: 0.9, bounce: 0.03, ...opts }, pose, make }); return { name, fr, L, T, wait, hold, body, s, pose, there: (t) => body.lit !== null && t - body.lit > wait + T - 0.15 && t - body.lit < wait + T + hold - 0.4, home: (t) => body.lit === null || t - body.lit < wait * 0.5 };
}

// A mouth across the road: a row of teeth on a jaw hinged further in, that yawns open and snaps shut.
export function maw(K, name, fr, s, { w = 8, high = 5.2, back = 7, gape = 0.6, h = 2.7, P = 4.8, on = 0.8, off = 0, mat = 'fang', opts = {}, make }) {
  const yaw = yawOf(frameAt(fr, s).f), hinge = add(onPath(fr, s), add(UP, [-Math.sin(yaw), 0, -Math.cos(yaw)], back / high), high), down = (t) => { const u = mod(t + off, P); return u < 0.24 ? ease01(u / 0.24) : u < 0.24 + on ? 1 : 1 - ease01((u - 0.24 - on) / 0.8); };
  K.moving(name, 'maw', { bounce: 0.1, kick: 3, ...opts, pose: (t) => ({ p: hinge, q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(1, 0, 0, -gape * (1 - down(t)))) }) }, (B) => { kerb(B, framesFrom([[-w / 2, -high + 0.12, back], [w / 2, -high + 0.12, back]]), 0, { h, t: 0.8, mat }); make?.(B); for (const o of B.parts) o.skip = true; });
  return { name, s, w, h, P, off, high, back, gape, hinge, yaw, down, soon: (t) => { const u = P - mod(t + off, P); return u < 0.7 ? 1 - u / 0.7 : 0; }, clear: (t, d = 0.6) => { for (let k = 0; k <= d; k += 0.08) if (down(t + k) > 0.4) return false; return true; } };
}
