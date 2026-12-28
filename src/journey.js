// The long middle of the course, from the bells to the moon gate: nine lands, one after another.
// Each is laid out from a cursor, so it can turn any way. Pure data and geometry, like level.js.
import { quatAxis, quatMul, BALL_R } from './physics.js';
import { Builder, add, clamp, smooth, framesFrom, onPath, indexAt, slab, kerb, lathe, ribbon, yawOf } from './shapes.js';

import { lit } from './core.js';
export { gust, lit, soon } from './core.js';

const mod = (a, n) => ((a % n) + n) % n, TAU = Math.PI * 2;

export function journey(C, { S, moving, peach, checkpoints, boosts, track }) {
  const zones = [], flames = [], winds = [], flings = [], route = [], J = { zones, flames, winds, flings, route };
  let Z;
  const zone = (id, name, make) => { // one land: its own meshes, so the ones far away need not be drawn
    Z = new Builder(id); const z = { id, name, from: track.length, start: [...C.p], yaw: C.yaw }; zones.push(z); Object.assign(z, make(z) ?? {}); z.end = [...C.p];
    S.tris = S.tris.concat(Z.tris); S.mats = S.mats.concat(Z.mats); z.parts = Z.parts;
  };
  const way = (p, speed, extra) => route.push({ p, speed, ...extra });
  const along = (fr, from, to, gap, speed, x = () => 0) => { for (let s = from; s <= to; s += gap) way(onPath(fr, s, x(s)), speed); };
  const lay = (fr, w, cls) => { track.push({ fr, w, cls }); return fr; };
  const flag = (p, yaw, hx, hz, more = 0) => checkpoints.push({ p, yaw, half: [hx, hz], more });
  const court = (w, len, mat = 'tile', more = 0) => { const yaw = C.yaw, a = [...C.p], fr = lay(C.go([[len, 0, 0]], { gap: len }), w, 'a'); slab(Z, fr, { w, thick: 1, mat }); const mid = add(add([0, 0, 0], a, 0.5), C.p, 0.5); flag(mid, yaw, w / 2, len / 2, more); way(mid, 5); return fr; };
  const wall = (a, b, o) => kerb(Z, framesFrom([a, b]), 0, o);
  const boost = (fr, s, half = 1.4, long = 2.4, lift = () => 0) => { const f = fr[indexAt(fr, s)]; boosts.push({ p: f.p, dir: f.f, r: f.r, s: f.s, half, long, path: fr, lift }); };

  // 8. The Painted Scroll: a landscape unrolled across the sky, torn in the middle --------------
  zone('scroll', 'The Painted Scroll', () => {
    const W = 4, curl = (u) => 1.3 * Math.abs(u) ** 6, o = { lean: 9, most: 0.42 }, panels = [], brushes = [];
    const sheet = (legs) => { // four paintings to a sheet, mounted end to end
      const fr = lay(C.go(legs, o), 8, 'b'), L = fr.at(-1).s, n = panels.length / 4, cut = [0, 1, 2, 3].map((k) => (k ? indexAt(fr, (k * L) / 4) : 0)).concat(fr.length - 1);
      for (let k = 0; k < 4; k++) { const part = fr.slice(cut[k], cut[k + 1] + 1), from = part[0].s, to = part.at(-1).s, mat = `scroll${panels.length}`; ribbon(Z, part, { W, mat, rise: curl, map: (u, s) => [u, (s - from) / (to - from)], ends: [k === 0, k === 3] }); panels.push({ mat, sheet: n, from, to }); }
      return fr;
    };
    const brush = (n, fr, s, P, off) => { // still painting: it sweeps from side to side, leaning on its tip
      const reach = 2.15, w = TAU / P, x = (t) => reach * Math.sin(w * t + off), v = (t) => Math.cos(w * t + off), yaw = yawOf(fr[indexAt(fr, s)].f), i = brushes.length; brushes.push({ sheet: n, fr, s, x, v, reach });
      moving(`brush${i}`, 'brush', { bounce: 0.45, kick: 1.5, zone: 'scroll', pose: (t) => ({ p: onPath(fr, s, x(t)), q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(0, 0, 1, 0.24 * v(t))) }) }, (B) => {
        lathe(B, { mat: 'ink', profile: [[0.02, 0.04], [0.26, 0.3], [0.5, 0.8], [0.66, 1.4], [0.68, 1.9]] }); lathe(B, { mat: 'white', profile: [[0.68, 1.9], [0.62, 2.5]] }); lathe(B, { mat: 'gold', profile: [[0.7, 2.45], [0.74, 2.6], [0.7, 2.9]] });
        lathe(B, { mat: 'bambooGreen', solid: false, profile: [[0.42, 2.9], [0.44, 9.4]] }); for (const y of [4.4, 6.3, 8.2]) lathe(B, { mat: 'bambooNode', solid: false, profile: [[0.45, y], [0.51, y + 0.09], [0.45, y + 0.18]] }); lathe(B, { mat: 'gold', solid: false, profile: [[0.44, 9.4], [0.5, 9.5], [0.3, 9.85], [0.02, 9.95]] });
      });
    };
    const roll = (fr, from, to, gap, speed) => { for (let s = from; s <= to; s += gap) { const b = brushes.find((q) => q.fr === fr && s > q.s - 9.5 && s < q.s + 3); if (b) way(onPath(fr, s), 10.5, { move: (t) => onPath(fr, s, b.x(t + Math.max(0, b.s - s + 2.5) / 10.5) > 0 ? -1.75 : 1.75) }); else way(onPath(fr, s), speed); } };
    const one = sheet([[16, 0, -0.6], [36, -60, -2.6], [44, 100, -3.6], [22, -20, -1.6], [14, 0, -0.5]]), L1 = one.at(-1).s;
    boost(one, L1 - 9, 1.7, 2.6, (x) => curl(x / W));
    C.move(0, -1.8, 4); // the tear
    const two = sheet([[16, 0, -0.8], [42, -95, -3.2], [34, 55, -2.6], [22, -40, -1.4], [14, 0, -0.4]]), L2 = two.at(-1).s;
    brush(0, one, 52, 5.2, 0); brush(1, two, 58, 4.8, 2); brush(1, two, 101, 4.4, 4);
    { const s = 7, f = two[indexAt(two, s)]; flag(f.p, yawOf(f.f), 3.4, 4); }
    roll(one, 3, L1 - 1, 3.2, 14); roll(two, 1, L2 - 8, 3.2, 14); along(two, L2 - 6, L2, 3, 8);
    for (let i = 0; i < 9; i++) peach(onPath(one, 14 + i * 11.6, 2.1 * Math.sin(i * 1.1), 0.7));
    for (let i = 0; i < 3; i++) peach(add(add(onPath(one, L1, 0, 0.85), [-Math.sin(yawOf(one.at(-1).f)), 0, -Math.cos(yawOf(one.at(-1).f))], 0.6 + i * 1.7), [0, -0.12 * i * i, 0], 1)); // over the tear
    for (let i = 0; i < 8; i++) peach(onPath(two, 16 + i * 12.6, 2.1 * Math.sin(i * 1.3 + 2), 0.7));
    return { one, two, panels, brushes };
  });

  // 9. The Immortals' Chessboard ---------------------------------------------------------------
  zone('chess', "The Immortals' Chess", () => {
    court(8, 8);
    const fr = lay(C.go([[42, 0, 0]], { gap: 4.2, soft: 0 }), 27, 'a'), H = 13.5, yaw = yawOf(fr[0].f), at = (x, d, y = 0) => add(onPath(fr, d, x), [0, y, 0]);
    slab(Z, fr, { w: 2 * H, mat: 'board', thick: 1.2, border: 0.5, side: 'wood', map: (u, s) => [u, s / 42] });
    const h = 0.75, t = 0.4, e = H - 0.2;
    for (const x of [-e, e]) wall(at(x, 0), at(x, 42), { h, t });
    for (const d of [0.2, 41.8]) for (const k of [-1, 1]) wall(at(k * e, d), at(k * 2.7, d), { h, t });
    const cell = ([f, r]) => [(f - 4) * 3, 3 + r * 4]; // nine files, ten ranks, as on the real board
    const men = [
      { c: '馬', cells: [[2, 1], [3, 3], [5, 3], [6, 1], [5, 3], [3, 3]], T: 1.7, hop: 1.7 }, { c: '車', cells: [[0, 2], [8, 2]], T: 3.2 },
      { c: '兵', cells: [[1, 4], [2, 4], [3, 4], [2, 4]], T: 1.4 }, { c: '兵', cells: [[7, 4], [6, 4], [5, 4], [6, 4]], T: 1.4, off: 0.7 }, { c: '砲', cells: [[8, 5], [0, 5]], T: 3.6, off: 1 },
      ...[['帥', 0], ['士', 3], ['士', 6]].map(([c, k]) => ({ c, cells: [[3, 6], [4, 6], [5, 6], [5, 7], [5, 8], [4, 8], [3, 8], [3, 7]], T: 1.25, off: k * 1.25, red: true })),
    ];
    men.forEach((m, i) => {
      const n = m.cells.length, where = (time) => {
        const u = mod((time + (m.off ?? 0)) / m.T, n), k = Math.floor(u), a = cell(m.cells[k]), b = cell(m.cells[(k + 1) % n]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), v = clamp((u - k) * m.T / (d / 13 + 0.22), 0, 1), q = smooth(v);
        return at(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, 0.02 + (m.hop ? m.hop * 4 * v * (1 - v) : 0));
      };
      moving(`man${i}`, 'chess', { bounce: 0.6, kick: 3.5, zone: 'chess', pose: (time) => ({ p: where(time), q: quatAxis(0, 1, 0, yaw) }) }, (B) => {
        lathe(B, { mat: 'piece', segs: 32, profile: [[1.18, 0], [1.34, 0.16], [1.36, 0.5], [1.3, 0.82], [1.16, 0.96]] });
        lathe(B, { mat: `man:${m.red ? 'r' : 'k'}:${m.c}`, segs: 32, profile: [[1.16, 0.96], [0.6, 0.97], [0.001, 0.97]], out: [0, 1, 0], uv: (a, j) => { const k = [0.5, 0.26, 0][a], q = (j / 32) * TAU; return [0.5 + k * Math.cos(q), 0.5 - k * Math.sin(q)]; } });
      });
    });
    peach(at(...cell([4, 7]), 0.95), true); // guarded by the general and his two advisers
    for (const [f, r] of [[4, 0], [4, 2], [1, 2], [7, 2], [0, 4], [8, 4], [4, 5], [1, 7], [7, 7], [4, 9]]) peach(at(...cell([f, r]), 0.7));
    for (const [x, d, v] of [[0, 1, 5], [-1.5, 8, 6], [-4.5, 14, 6], [-10.5, 19, 6], [-10.5, 25, 6], [-9, 31, 6], [-8, 37, 6], [-3, 39, 5], [0, 40.5, 5], [0, 43.5, 5]]) way(d > 42 ? C.at(0, 0, d - 42) : at(x, d), v);
    return { board: fr, men, general: `man${men.findIndex((m) => m.c === '帥')}` };
  });

  // 10. The Long Wall --------------------------------------------------------------------------
  zone('wall', 'The Long Wall', () => {
    court(8, 8, 'tile', 6);
    const fr = lay(C.go([[14, 0, 0], [28, 40, 3.4], [26, 20, 3.1], [14, 0, 0], [24, 15, -3.4], [24, 15, -2.8], [28, 20, 3.8], [26, 20, 3.6], [14, 0, 0], [26, 0, -3.6], [14, 0, -1.2]], { soft: 12 }), 5.6, 'a'), L = fr.at(-1).s, W = 5.6;
    slab(Z, fr, { w: W, mat: 'brick', side: 'stone', edge: 'stone', thick: 2.4, border: 0.4 });
    for (const x of [-1, 1]) kerb(Z, fr, x * (W / 2 - 0.22), { h: 1.05, t: 0.44, mat: 'stone' });
    const crest = [75.5, 191], R = 0.78, jars = [];
    { const f = fr[indexAt(fr, crest[0])]; flag(f.p, yawOf(f.f), 2.2, 4.5, 4); }
    // Wine jars roll down from each tower toward you, one lane at a time, and drop through a grating at the foot of the slope.
    [[72.6, 17], [188, 131]].forEach(([top, foot], g) => {
      const v = 6.6, run = (top - foot) / v, DROP = 0.7, P = run + 1 + DROP, n = 3;
      for (let k = 0; k < n; k++) {
        const lane = [-1.5, 1.5, 0, 1.5, -1.5, 0][(k + g * 2) % 6], off = (k / n) * P, i = jars.length;
        jars.push({ lane, foot, back: (t) => t + mod(run + 1 - (t + off), P), s: (t) => { const u = mod(t + off, P); return u < run ? top - v * u : u > P - DROP - 0.4 ? top : -99; } });
        moving(`jar${i}`, 'jar', { bounce: 0.6, kick: 3, zone: 'wall', pose: (t) => {
          const u = mod(t + off, P), left = P - u; if (left < DROP) { const f = fr[indexAt(fr, top)], p = onPath(fr, top, lane, R + 0.02), k = left / DROP; return { p: [p[0], p[1] + 4.6 * (1 - (1 - k) ** 2), p[2]], q: quatAxis(0, 1, 0, yawOf(f.f)) }; } // let down from the tower
          const s = top - v * Math.min(u, run), sink = Math.max(0, u - run), f = fr[indexAt(fr, s)], p = onPath(fr, s, lane, R + 0.02);
          return { p: [p[0], p[1] - 11 * sink * sink, p[2]], q: quatMul(quatAxis(0, 1, 0, yawOf(f.f)), quatAxis(1, 0, 0, (top - s) / R + sink * 6)) };
        } }, (B) => {
          const turn = ([x, y, z]) => [y, x, -z]; // on its side, rolling along the wall
          lathe(B, { mat: 'jar', segs: 24, turn, profile: [[0.42, -0.72], [0.66, -0.52], [R, -0.18], [R, 0.18], [0.66, 0.52], [0.42, 0.72]] });
          for (const y of [-0.72, 0.72]) lathe(B, { mat: 'jarLid', segs: 24, turn, profile: y > 0 ? [[0.42, y], [0.001, y + 0.04]] : [[0.001, y - 0.04], [0.42, y]], out: turn([0, y, 0]) });
        });
      }
    });
    along(fr, 2, 14, 4, 6);
    const clear = (s, t) => { let best = 0, room = -1; for (const x of [0, -1.7, 1.7]) { let near = 60; for (const j of jars) { const q = j.s(t); if (q > s - 4.5 && Math.abs(j.lane - x) < 1.5) near = Math.min(near, q - s); } if (near > room + 2) { room = near; best = x; } } return best; }; // the lane whose next jar is farthest off
    const climb = (a, b) => { for (let s = a; s <= b; s += 3) way(onPath(fr, s), 9, { move: (t) => onPath(fr, s, clear(s, t)) }); };
    climb(17, 66); along(fr, 69, 128, 3.2, 11); climb(131, 181); along(fr, 184, L - 6, 3.2, 10); along(fr, L - 4, L, 3, 6);
    for (let i = 0; i < 16; i++) peach(onPath(fr, 8 + i * 13.6, [0, 1.5, 0, -1.5][i % 4], 0.7));
    return { fr, crest, jars, W };
  });

  // 11. Lotus Steps: leaves on a pond that spills from pool to pool -----------------------------
  zone('lotus', 'Lotus Steps', () => {
    court(7, 7);
    const R = 2.85, xs = [0, 2.6, 4.3, 2.6, 0, -2.6, -4.3, -2.6, 0, 2.6, 2.6, 0], leaves = []; let d = 2.4, y = -0.35, was = 0;
    const o = [...C.p], yaw = C.yaw, W = (x, yy, dd) => { const s = Math.sin(yaw), c = Math.cos(yaw); return [o[0] + x * c - dd * s, o[1] + yy, o[2] - x * s - dd * c]; };
    xs.forEach((x, i) => { if (i) { d += Math.sqrt(4.9 ** 2 - (x - was) ** 2); y -= 0.5; } was = x; leaves.push({ x, y, d, c: W(x, y, d), r: R, spin: i % 2 ? 0.35 : -0.35, bob: 0.16, w: 1.5 + (i % 3) * 0.2, off: i * 1.7 }); });
    const g = leaves[6]; leaves.push({ x: g.x - 4.05, y: g.y - 0.08, d: g.d, c: W(g.x - 4.05, g.y - 0.08, g.d), r: 1.45, spin: 0, bob: 0.62, w: 1.25, off: 0, bloom: true }); // a flower that rises and sinks beside the seventh leaf
    leaves.forEach((l, i) => moving(`leaf${i}`, 'leaf', { grip: 0.5, bounce: 0.15, zone: 'lotus', pose: (t) => ({ p: [l.c[0], l.c[1] + l.bob * Math.sin(t * l.w + l.off), l.c[2]], q: quatAxis(0, 1, 0, l.spin * t + i) }) }, (B) => {
      const r = l.r, prof = [[0.001, 0], [r * 0.3, 0.005], [r * 0.6, 0.02], [r * 0.85, 0.05], [r, 0.1]], flat = (a, j) => { const k = (prof[a][0] / r) * 0.5, q = (j / 40) * TAU; return [0.5 + k * Math.cos(q), 0.5 + k * Math.sin(q)]; };
      lathe(B, { mat: l.bloom ? 'bloom' : 'lotus', segs: 40, profile: prof, out: [0, 1, 0], uv: flat });
      lathe(B, { mat: l.bloom ? 'petal' : 'leafSide', segs: 40, profile: [[r, 0.1], [r - 0.04, -0.06], [r * 0.5, -0.3]] });
    }));
    const f = leaves.at(-1); peach([f.c[0], f.c[1] + 1.15, f.c[2]], true);
    leaves.slice(0, 12).forEach((l, i) => { if (i % 4 !== 3) peach([l.c[0], l.c[1] + 0.85, l.c[2]]); way(l.c, 4.6); });
    for (const i of [2, 5, 9]) peach(add(leaves[i].c, [1.4, 0.85, 0.6], 1));
    const line = framesFrom([W(0, 0, 0), ...leaves.slice(0, 12).map((l) => l.c), W(0, y - 0.45, d + 2.3)]); lay(line, 5, 'n');
    C.move(0, y - 0.45, d + 2.3);
    return { leaves, line, pool: { p: W(0, y / 2 - 1, d / 2), yaw, w: 26, l: d + 12, y0: -1.1, y1: y - 1.1 } };
  });

  // 12. The Bamboo Sea --------------------------------------------------------------------------
  zone('bamboo', 'The Bamboo Sea', () => {
    court(8, 8);
    const W = 15, fr = lay(C.go([[12, 0, -0.5], [56, -34, -2.7], [56, 34, -2.7], [16, 0, -0.5]], { soft: 14, gap: 1 }), 15, 'a'), L = fr.at(-1).s, stalks = [], pandas = [];
    slab(Z, fr, { w: W, mat: 'moss', thick: 1.1, border: 0.4 });
    for (const x of [-1, 1]) kerb(Z, fr, x * (W / 2 - 0.2), { h: 0.8, t: 0.4 });
    for (const [e, k] of [[0.2, 0], [L - 0.2, 1]]) for (const s of [-1, 1]) wall(onPath(fr, e, s * (W / 2 - 0.2)), onPath(fr, e, s * 3.2), { h: 0.8, t: 0.4 });
    for (let k = 0; k < 15; k++) {
      const s = 14 + k * 7.6; if (s > L - 9) break;
      if (k % 3 === 2) { pandas.push({ s, side: k % 2 ? 1 : -1 }); continue; }
      for (let q = -2; q <= 2; q++) { const x = q * 3 + (k % 2 ? 1.5 : 0); if (Math.abs(x) < 6.6) stalks.push({ p: onPath(fr, s, x), r: 0.3, s, x }); }
    }
    for (const { p } of stalks) lathe(Z, { mat: 'bamboo', segs: 10, at: p, draw: false, profile: [[0.3, -0.2], [0.3, 3]] });
    const R = 1.12;
    pandas.forEach((b, i) => { // rolling from side to side, too happy to look where they are going
      const reach = 5.7, P = 5.2 + (i % 2) * 0.9, f = fr[indexAt(fr, b.s)], yaw = yawOf(f.f), x = (t) => reach * b.side * (2 / Math.PI) * Math.asin(0.985 * Math.sin((t / P) * TAU + i * 1.3));
      moving(`panda${i}`, 'panda', { bounce: 0.7, kick: 4, zone: 'bamboo', pose: (t) => ({ p: onPath(fr, b.s, x(t), R), q: quatMul(quatAxis(0, 1, 0, yaw), quatAxis(0, 0, 1, -x(t) / R)) }) }, (B) => {
        const pr = Array.from({ length: 11 }, (_, k) => { const a = -Math.PI / 2 + (k / 10) * Math.PI; return [Math.max(0.001, R * Math.cos(a)), R * Math.sin(a)]; });
        lathe(B, { mat: 'white', segs: 18, draw: false, profile: pr });
      });
    });
    const gaps = (s) => { const row = Math.round((s - 14) / 7.6); return row % 3 === 2 ? 0 : row % 2 ? 0 : 1.5; };
    for (let s = 3; s < L - 2; s += 3.8) way(onPath(fr, s, s < 12 || s > L - 8 ? 0 : gaps(s)), s > L - 8 ? 6 : 8.5);
    for (let i = 0; i < 18; i++) peach(onPath(fr, 10 + i * 6.9, [0, 4.4, -3, 1.4, -5.2, 3][i % 6], 0.7));
    return { fr, stalks, pandas, W };
  });

  // 13. The Flaming Mountain ---------------------------------------------------------------------
  zone('fire', 'The Flaming Mountain', () => {
    court(7, 7, 'basalt');
    const W = 7.4, fr = lay(C.go([[12, 0, 0], [42, -60, 3], [36, -65, 2.8], [38, 20, 2.4], [28, 0, 1], [12, 0, 0]], { lean: 3, most: 0.12 }), W, 'b'), L = fr.at(-1).s;
    slab(Z, fr, { w: W, mat: 'basalt', side: 'rock', edge: 'ember', thick: 1.3, border: 0.24 });
    for (const x of [-1, 1]) kerb(Z, fr, x * (W / 2 - 0.12), { h: 0.72, t: 0.24, mat: 'rock' });
    const lanes = [-2.35, 0, 2.35], P = 3.1, GAP = 8.2, list = []; let rows = 0; // three vents to a row, lit one after another; in every third row one of them is missing
    for (let s = 17; s < L - 12; s += GAP, rows++) { const f = fr[indexAt(fr, s)], none = rows % 3 === 2 ? (rows * 2) % 3 : -1; list.push(lanes.map((x, l) => l === none ? null : { fr, p: onPath(fr, s, x), u: f.u, f: f.f, r: 0.86, h: 3.6, P, off: rows * 0.55 - (l * P / 3) * (rows % 2 ? 1 : -1), on: 0.85, warn: 0.75, row: rows, s, x })); flames.push(...list.at(-1).filter(Boolean)); }
    for (let s = 2; s < L; s += 3.6) {
      const k = Math.round((s - 17) / GAP);
      if (k < 0 || k >= rows) { way(onPath(fr, s), 7); continue; }
      const mid = fr[indexAt(fr, 17 + k * GAP)];
      const safe = (t, { p, v }) => { // the nearest lane that will be cold when you get there
        const d = [0, 1, 2].map((i) => mid.p[i] - p[i]), go = Math.max(4.5, Math.hypot(...v)), eta = clamp((d[0] * mid.f[0] + d[2] * mid.f[2]) / go, 0, 3), x = -(d[0] * mid.r[0] + d[2] * mid.r[2]); let best = 0, cost = 1e9;
        list[k].forEach((f, i) => { let c = Math.abs(lanes[i] - x); if (f) for (let q = -0.25; q <= 0.36; q += 0.1) if (lit(f, t + Math.max(0, eta + q))) c += 3; if (c < cost) { cost = c; best = i; } }); return best; };
      way(onPath(fr, s), 6.5, { move: (t, ball) => onPath(fr, s, ball ? lanes[safe(t, ball)] : 0) });
    }
    for (let i = 0; i < 14; i++) peach(onPath(fr, 13.4 + i * 10.8, lanes[(i * 2) % 3], 0.75));
    // A spur out over the crater, with a jet of its own across the way.
    const s0 = L - 24, a = onPath(fr, s0, 0), f = fr[indexAt(fr, s0)];
    return { fr, rows, W, crater: [a[0] + f.r[0] * -30, a[1] - 10, a[2] + f.r[2] * -30] };
  });

  // 14. The Iron Fan's Gale: gusts across a bridge, and then the great fan itself ------------------
  zone('gale', "The Iron Fan's Gale", (z) => {
    court(7, 7);
    const W = 4.8, fr = lay(C.go([[14, 0, 0], [30, 0, 0.6], [34, 35, 0], [22, 0, -0.6], [10, 0, 0]], { soft: 12 }), 4.8, 'b'), L = fr.at(-1).s;
    slab(Z, fr, { w: W, mat: 'plank', thick: 0.5, border: 0.26 });
    for (const x of [-1, 1]) kerb(Z, fr, x * (W / 2 - 0.13), { h: 0.24, t: 0.26, mat: 'gold' }); // a low lip: it stops a drift, not a charge
    [[17, 33, 1], [42, 60, -1], [70, 88, 1]].forEach(([a, b, side], i) => { const m = fr[indexAt(fr, (a + b) / 2)]; winds.push({ fr, a, b, side, P: 4, on: 2, off: i * 1.3, force: 6.6, at: onPath(fr, (a + b) / 2, side * 7), dir: m.r.map((v) => -v * side) }); });
    along(fr, 2, L, 3, 8);
    for (let i = 0; i < 11; i++) peach(onPath(fr, 9 + i * 8.8, 1.3 * Math.sin(i * 1.7), 0.7));
    // The pad, and the flight: up into the night to a bed of cloud.
    const pad = C.at(0, 0, 4), yaw = C.yaw, Rp = 5; lathe(Z, { mat: 'plaza', segs: 48, at: pad, profile: [[0.001, 0], [2, 0], [Rp, 0]], out: [0, 1, 0], uv: (i, j) => { const a = (j / 48) * TAU, k = [0, 0.2, 0.5][i]; return [0.5 + k * Math.cos(a), 0.5 + k * Math.sin(a)]; } });
    lathe(Z, { mat: 'gold', segs: 48, at: pad, profile: [[Rp, 0], [Rp, -0.2]] }); lathe(Z, { mat: 'lacquer', segs: 48, at: pad, profile: [[Rp, -0.2], [Rp - 0.5, -1]] });
    const up = 24, far = 52, peak = up + 5, G = 22, vy = Math.sqrt(2 * G * peak), T = vy / G + Math.sqrt((2 * (peak - up)) / G), vh = far / T, dir = [-Math.sin(yaw), 0, -Math.cos(yaw)];
    flings.push({ p: pad, r: 2.1, v: [dir[0] * vh, vy, dir[2] * vh], T, yaw });
    way(pad, 6);
    const arc = framesFrom(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * T; return add(add(pad, dir, vh * t), [0, vy * t - 0.5 * G * t * t, 0], 1); })); lay(arc, 1.6, 'n');
    for (let i = 1; i < 7; i++) peach(add(arc[i * 3].p, [0, 0.5, 0], 1));
    const soft = add(add(pad, dir, far + 3), [0, up - 0.4, 0], 1), Rc = 10.5;
    moving('cushion', 'nimbus', { grip: 2.6, bounce: 0.08, zone: 'gale', pose: () => ({ p: soft, q: [0, 0, 0, 1] }) }, (B) => {
      const prof = [[0.001, 0], [3, 0.01], [6, 0.06], [8.6, 0.16], [Rc, 0.34]];
      lathe(B, { mat: 'nimbus', segs: 56, profile: prof, out: [0, 1, 0], uv: (a, j) => { const k = (prof[a][0] / Rc) * 0.5, q = (j / 56) * TAU; return [0.5 + k * Math.cos(q), 0.5 + k * Math.sin(q)]; } });
      lathe(B, { mat: 'gold', segs: 56, profile: [[Rc, 0.34], [Rc + 0.15, 0.1], [Rc - 0.5, -0.4]] });
    });
    way(add(soft, dir, 0), 5); way(add(soft, dir, 8), 5);
    C.p = add(add(soft, dir, Rc - 0.3), [0, 0.2, 0], 1); C.yaw = yaw;
    return { fr, pad, soft, Rc, arc, W, T };
  });

  // 15. The Star Dial: three great gears of the heavenly clock ---------------------------------------
  zone('dial', 'The Star Dial', () => {
    court(8, 7);
    const R = 7.6, o = [...C.p], yaw = C.yaw, W = (x, y, d) => { const s = Math.sin(yaw), c = Math.cos(yaw); return [o[0] + x * c - d * s, o[1] + y, o[2] - x * s - d * c]; };
    const gears = [{ x: 0, y: -0.35, d: 7.1, spin: 0.3, arm: -0.5 }, { x: 8.6, y: -0.95, d: 18, spin: -0.3, arm: 0.56 }, { x: 0, y: -1.55, d: 28.9, spin: 0.3, arm: -0.62 }].map((g) => ({ ...g, c: W(g.x, g.y, g.d), R }));
    gears.forEach((g, i) => {
      moving(`gear${i}`, 'gear', { grip: 0.7, zone: 'dial', pose: (t) => ({ p: g.c, q: quatAxis(0, 1, 0, g.spin * t) }) }, (B) => {
        const flat = (r) => (a, j) => { const k = (r[a] / R) * 0.5, q = (j / 64) * TAU; return [0.5 + k * Math.cos(q), 0.5 + k * Math.sin(q)]; };
        lathe(B, { mat: 'dial', segs: 64, profile: [[1, 0], [3.6, 0.01], [5.4, 0.08], [6.7, 0.22], [R, 0.42]], out: [0, 1, 0], uv: flat([1, 3.6, 5.4, 6.7, R]) }); // a shallow bowl, so a nudge is not the end
        lathe(B, { mat: 'gold', segs: 64, profile: [[R, 0.42], [R + 0.05, 0.1], [R, -0.3]] }); lathe(B, { mat: 'bronze', segs: 64, profile: [[R, -0.3], [R - 0.6, -0.9], [0.5, -1.4]] });
        lathe(B, { mat: 'gold', segs: 28, profile: [[1.05, 0], [1, 0.6], [0.7, 1.05], [0.3, 1.25], [0.001, 1.3]] });
      });
      moving(`arm${i}`, 'arm', { bounce: 0.1, zone: 'dial', pose: (t) => ({ p: g.c, q: quatAxis(0, 1, 0, g.arm * t + i) }) }, (B) => { const f = framesFrom([[1, 0.1, 0], [5.9, 0.16, 0]]); kerb(B, f, 0, { h: 0.8, t: 0.42, mat: 'bronze' }); });
      for (let k = 0; k < 4; k++) { const a = k * (TAU / 4) + i * 0.6; peach([g.c[0] + 4.4 * Math.cos(a), g.c[1] + 0.75, g.c[2] + 4.4 * Math.sin(a)]); }
    });
    for (const [x, d] of [[0, 1.5], [3.4, 6], [4.6, 10.6], [5.4, 13.6], [4.4, 17], [4.6, 21.4], [4.4, 24], [3.6, 27.6], [2.4, 32], [0, 35]]) way(W(x, 0, d), 5.5);
    const line = framesFrom([W(0, 0, 0), W(3, -0.3, 6), W(5, -0.9, 14), W(4.6, -0.9, 21), W(3.4, -1.5, 28), W(0, -1.9, 36.2)]); lay(line, 1, 'n');
    C.move(0, -1.9, 36.2);
    return { gears, line };
  });

  // 16. The Silver River: down the Milky Way, one loop to the left and one to the right -----------------
  zone('river', 'The Silver River', () => {
    court(8, 7);
    const W = 3.5, fr = lay(C.go([[20, 0, -0.8], [122, 360, -11.5], [12, 0, -0.6], [14, 0, 0], [12, 0, -0.8], [112, -360, -10.6], [22, 0, -0.8]], { lean: 11, most: 0.5, soft: 12 }), 7, 'd'), L = fr.at(-1).s;
    const h = (s) => 1.75 * smooth(s / 9) * smooth((L - s) / 9), rise = (u, s) => h(s) * Math.abs(u) ** 2.6;
    ribbon(Z, fr, { W, mat: 'stars', rise, map: (u, s) => [u, s / 14], skin: 'starSkin', thick: 0.45 });
    { const s = 164, f = fr[indexAt(fr, s)]; flag(f.p, yawOf(f.f), 2.6, 4.5); }
    for (const s of [16, 178]) boost(fr, s, 1.4, 2.4, (x, d) => rise(x / W, d));
    along(fr, 1, L - 10, 2.6, 13); along(fr, L - 8, L, 2.6, 7);
    for (let i = 0; i < 24; i++) peach(onPath(fr, 24 + i * 11.4, 1.3 * Math.sin(i * 0.8), 0.8 + 0.2 * Math.abs(Math.sin(i * 0.8))));
    peach(onPath(fr, 262, -1.95, 1.05), true); // on the outside of the second loop: only a fast ball climbs that far
    // The seven stars of the Northern Dipper, hung from bank to bank.
    const marks = [[36, -1.6], [60, 1.6], [84, -1.6], [108, 1.6], [150, -1.6], [206, 1.6], [234, -1.6]], stars = marks.map(([s, x]) => onPath(fr, s, x, rise(x / W, s) + 0.8));
    return { fr, W, rise, h, marks, stars, loops: [onPath(fr, 20 + 61, -122 / TAU), onPath(fr, 236, 112 / TAU)] };
  });
  return J;
}
