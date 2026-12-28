// World 2: "Milky Way". An alien cowhand's herd has drifted off, and it is spread over half a galaxy.
// The shape of the course comes from space itself: round a planet's rings, over a moon with holes in it, hopping
// in low gravity, up a tractor beam, through a turning station, round a black hole and out of a white one,
// aboard a comet, down a river of spilt milk, and along a constellation. Pure data and geometry.
import { quatAxis } from '../../physics.js';
import { add, sub, framesFrom, onPath, indexAt, slab, kerb, lathe, ribbon, smooth, yawOf } from '../../shapes.js';
import { Course } from '../../course.js';
import { TAU, STILL, shift, stretch, frameAt, disc, holed, barrel, gutter, well, wellDepth, gate, roller, ferries, bolts, slidingDoors, rocking, wobbling } from '../../pieces.js';

// What rolling on each material sounds and looks like.
const FEEL = { barn: 'wood', fence: 'wood', dirt: 'dirt', ring: 'ice', cheese: 'soft', rind: 'soft', moon: 'dirt', spring: 'soft', milk: 'milk', panel: 'metal', panelB: 'metal', deck: 'metal', dish: 'metal', horizon: 'glass', starline: 'glass', node: 'glass', hide: 'wood', comet: 'ice' };
export const feel = (ball) => FEEL[ball.on] ?? 'metal';

export function buildLevel() {
  const K = new Course({ p: [0, 0, 7] }), { C } = K;
  const at = (fr, s, x = 0, y = 0.7) => add(onPath(fr, s, x), [0, y, 0]);
  const spread = (fr, from, gap, n, x, y) => { for (let i = 0; i < n; i++) K.peach(at(fr, from + i * gap, x(i), y)); };

  // 1. The ranch: a square of red dirt on an asteroid, with a hay loft to climb ---------------------
  K.zone('ranch', 'Last Chance Ranch', () => {
    const fr = K.lay(C.go([[17, 0, 0]], { gap: 8.5 }), 13, 'a'), W = 13; slab(K.Z, fr, { w: W, mat: 'dirt', side: 'rock', edge: 'grass', thick: 1.4, border: 0.6 });
    const post = { h: 0.95, t: 0.2, draw: false }, e = W / 2 - 0.12, P = (x, d) => [x, 0, 7 - d];
    K.wall(P(-e, 0), P(e, 0), post); K.wall(P(e, 0), P(e, 17), post); K.wall(P(-e, 0), P(-e, 6.6), post); K.wall(P(-e, 9.4), P(-e, 17), post);
    for (const k of [-1, 1]) K.wall(P(k * e, 16.9), P(k * 2.2, 16.9), post);
    const ramp = framesFrom([P(-6.3, 8), add(P(-9, 8), [0, 0.7, 0]), add(P(-12.5, 8), [0, 1.9, 0])]), loft = framesFrom([add(P(-12.5, 8), [0, 1.9, 0]), add(P(-16, 8), [0, 1.9, 0])]);
    slab(K.Z, ramp, { w: 2, mat: 'barn', side: 'fence', edge: 'fence', thick: 0.3, border: 0.16 }); slab(K.Z, loft, { w: 3.6, mat: 'barn', side: 'fence', edge: 'fence', thick: 0.4, border: 0.2 });
    K.peach([-14.4, 2.65, -1], true); for (let i = 0; i < 4; i++) K.peach([0, 0.7, 0.4 - i * 2.2]);
    K.along(fr, 6, 16, 2.5, 6);
    return { fr, W, ramp, loft };
  });

  // 2. The chute: a fenced zigzag with gates that swing to and fro -----------------------------------
  K.zone('chute', 'The Cattle Chute', () => {
    const W = 4.6, fr = K.lay(C.go([[8, 0, 0], [15, 44, -0.6], [19, -88, -0.9], [19, 88, -0.9], [15, -44, -0.6], [6, 0, 0]], { soft: 7 }), W, 'b'), gates = [];
    slab(K.Z, fr, { w: W, mat: 'barn', side: 'fence', edge: 'fence', thick: 0.45, border: 0.2 }); K.rails(fr, W, { h: 0.9, t: 0.16, draw: false });
    [16, 27, 38.5, 50, 61.5].forEach((s, i) => { const side = i % 2 ? 1 : -1; gates.push({ s, side }); gate(K, `gate${i}`, fr, s, { side, x: side * (W / 2 - 0.2), len: 2.75, w: 1.15 + 0.1 * (i % 3), off: i * 1.9 }); });
    const wide = (s) => { const g = gates.find((q) => Math.abs(q.s - s) < 3.4); return g ? -g.side * 1.45 : 0; };
    K.along(fr, 2, fr.at(-1).s - 1, 2.4, 6.5, wide); spread(fr, 7, 5.6, 13, (i) => [0, 1.2, 0, -1.2][i % 4]);
    return { fr, W, gates };
  });

  // 3. Three radio dishes that wobble like spun coins ------------------------------------------------
  K.zone('dishes', 'Dish Dance', () => {
    K.court(8, 8, { mat: 'panel', side: 'steel' });
    const o = { ...C, p: [...C.p] }, R = 5.3, W = (x, y, d) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.p[0] + x * c - d * s, o.p[1] + y, o.p[2] - x * s - d * c]; };
    const list = [{ x: 0, y: -0.95, d: 5.5, spin: 0.5 }, { x: 7.3, y: -2, d: 13.3, spin: -0.6 }, { x: 0, y: -3.05, d: 21.1, spin: 0.55 }].map((q) => ({ ...q, c: W(q.x, q.y, q.d) }));
    list.forEach((q, i) => {
      K.moving(`dish${i}`, 'dish', { grip: 0.4, bounce: 0.15, pose: wobbling(q.c, { lean: 0.058, w: 1.5 - i * 0.12, spin: q.spin, off: i * 2 }) }, (B) => {
        disc(B, { mat: 'dish', profile: [[0.6, 0], [2.2, 0.05], [3.8, 0.22], [R, 0.55]], skin: 'steel', thick: 0.7, rim: 'gold' });
        lathe(B, { mat: 'steel', segs: 16, profile: [[0.62, 0], [0.4, 0.5], [0.16, 0.8], [0.13, 1.9]] }); lathe(B, { mat: 'lamp', segs: 16, profile: [[0.13, 1.9], [0.34, 2.02], [0.34, 2.24], [0.001, 2.42]] });
      });
      for (let k = 0; k < 3; k++) { const a = k * (TAU / 3) + i * 0.8; K.peach(add(q.c, [3 * Math.cos(a), 0.95, 3 * Math.sin(a)])); }
    });
    for (const [x, d] of [[0, 1.4], [1.8, 5], [4.4, 8.6], [6.6, 10.6], [5.4, 14], [3.2, 17.4], [1.8, 20], [1.4, 24], [0, 27.6]]) K.way(W(x, 0, d), 5);
    const line = K.lay(framesFrom([W(0, 0, 0), W(2, -0.6, 5.5), W(5.6, -1.6, 11.6), W(3, -2.4, 17.6), W(1.4, -3, 23), W(0, -3.9, 27.2)]), 0, 'n'); C.move(0, -3.9, 27.2);
    return { list, line, R };
  });

  // 4. A pinball table with asteroids for bumpers ---------------------------------------------------
  K.zone('pinball', 'Asteroid Pinball', () => {
    K.court(9, 8, { mat: 'panel', side: 'steel', more: 6 });
    const W = 15, fr = K.lay(C.go([[38, 0, -6.6]], { soft: 10 }), W, 'b'), L = fr.at(-1).s;
    slab(K.Z, fr, { w: W, mat: 'table', side: 'steel', edge: 'gold', thick: 0.9, border: 0.3, map: (u, s) => [u, s / L] }); K.rails(fr, W, { h: 0.7, t: 0.36, mat: 'neon' });
    for (const k of [-1, 1]) { K.wall(onPath(fr, 0.2, k * 7.3), onPath(fr, 0.2, k * 3.6), { h: 0.7, t: 0.36, mat: 'neon' }); K.wall(onPath(fr, 30.5, k * 7.2), onPath(fr, 37.6, k * 3.4), { h: 0.7, t: 0.36, mat: 'neon' }); }
    const list = [[0, 7.5], [-4.2, 11], [4.2, 11], [0, 14.8], [-4.8, 18.6], [4.8, 18.6], [0, 22.4], [-3.6, 26.6], [3.6, 26.6]].map(([x, s], i) => ({ x, s, c: onPath(fr, s, x), r: i === 3 ? 2.1 : 0 }));
    list.forEach((q, i) => K.moving(`bump${i}`, 'bump', { kick: 8.5, bounce: 0.9, pose: (t) => ({ p: q.r ? add(onPath(fr, q.s + Math.cos(t * 0.9) * 0.9, q.x + q.r * Math.sin(t * 0.9)), [0, 0, 0]) : q.c, q: quatAxis(0, 1, 0, 0.3 * i) }) }, (B) => {
      lathe(B, { mat: 'bumpSide', profile: [[0.86, -0.6], [0.9, 0.1], [1.12, 0.5], [1.12, 0.8], [0.95, 1.05]], uv: (a, j) => [(j / 28) * 4, a / 4] }); lathe(B, { mat: 'gold', profile: [[1.14, 0.5], [1.2, 0.65], [1.14, 0.8]] });
      lathe(B, { mat: 'bumpTop', profile: [[0.95, 1.05], [0.5, 1.2], [0.001, 1.24]], out: [0, 1, 0], uv: (a, j) => { const k = [0.5, 0.27, 0][a], q2 = (j / 28) * TAU; return [0.5 + k * Math.cos(q2), 0.5 + k * Math.sin(q2)]; } });
    }));
    for (const [x, s] of [[-2.2, 5], [2.2, 5], [0, 11], [-2.4, 14.6], [2.4, 14.6], [0, 18.6], [-2.4, 22.6], [2.4, 22.6], [0, 27]]) K.peach(at(fr, s, x));
    for (const [x, s, v] of [[0, 1.5, 5], [2.2, 5, 5], [2.1, 8.5, 5], [6.4, 11, 4.5], [6.4, 14, 4.5], [2.6, 17.6, 4.5], [2.4, 21, 4.5], [1.4, 25, 4.5], [0, 28.5, 5], [0, 33, 5], [0, 37, 5]]) K.way(onPath(fr, s, x), v);
    return { fr, W, list };
  });

  // 5. Three quarters of the way round a planet, on its rings ----------------------------------------
  K.zone('rings', 'Ringside', () => {
    K.court(8, 8, { mat: 'panel', side: 'steel' });
    const R = 36, W = 9.6, fr = K.lay(C.go([[14, 0, -0.8], [R * 1.5 * Math.PI, 270, -9], [14, 0, -0.8]], { soft: 16, lean: 5, most: 0.13 }), W, 'd'), L = fr.at(-1).s, cut = [54, 112, 146, 149]; for (const f of fr) if (f.s > (cut[2] + cut[3]) / 2) f.p[1] -= 0.55; C.p[1] -= 0.55;
    const ring = (part, w, x = 0) => { slab(K.Z, x ? shift(part, x) : part, { w, mat: 'ring', side: 'ringSide', edge: 'ringEdge', thick: 0.4, border: 0.2, map: (u, s) => [(x + (u - 0.5) * w) / W + 0.5, s / 12] }); };
    const whole = [stretch(fr, 0, cut[0]), stretch(fr, cut[1], cut[2]), stretch(fr, cut[3], L)], lanes = stretch(fr, cut[0], cut[1]), lip = { h: 0.24, t: 0.24, mat: 'ringEdge' };
    for (const p of whole) { ring(p, W); K.rails(p, W, lip); }
    const inner = 0.8, lw = W / 2 - inner, lx = inner + lw / 2; for (const k of [-1, 1]) { ring(lanes, lw, k * lx); kerb(K.Z, lanes, k * (W / 2 - 0.12), lip); kerb(K.Z, lanes, k * (inner + 0.09), { ...lip, h: 0.17, t: 0.18 }); } // the dark gap down the middle
    const v = 5, a = 17, b = L - 15, T = (b - a) / v, ice = Array.from({ length: 7 }, (_, i) => { const x = (i % 2 ? 1 : -1) * 3.75, s = (t) => a + v * ((((t + (i / 7) * T) % T) + T) % T); return { x, s, r: 0.68 + 0.1 * (i % 3) }; });
    ice.forEach((q, i) => K.moving(`ice${i}`, 'ice', { bounce: 0.5, kick: 2.5, core: q.r * 0.8, pose: (t) => { const s = q.s(t), edge = Math.min(s - a, b - s), p = onPath(fr, s, q.x, q.r * 0.8 - 2.4 * (1 - smooth((edge - 1) / 4)) - 12 * (1 - smooth(edge))); return { p, q: quatAxis(0.36, 0.8, 0.48, t * 0.9 + i) }; } }, (B) => { // orbiting with the ring, slower than you
      const n = 7, lump = (k, j) => 1 + 0.16 * Math.sin(k * 2.1 + i) * Math.cos(j * 2.4 + i * 1.7); B.patch({ mat: 'iceberg', rows: n, cols: 10, at: (k, j) => { const p = (k / n) * Math.PI, h = ((j % 10) / 10) * TAU, r = q.r * (k === 0 || k === n ? 1 : lump(k, j % 10)); return [r * Math.sin(p) * Math.cos(h), r * Math.cos(p), r * Math.sin(p) * Math.sin(h)]; }, out: (k, j) => { const p = ((k + 0.5) / n) * Math.PI, h = ((j + 0.5) / 10) * TAU; return [Math.sin(p) * Math.cos(h), Math.cos(p), Math.sin(p) * Math.sin(h)]; } });
    }));
    K.flagOn(fr, 121, W / 2, 4); K.boost(fr, 24, 1.5, 2.4); K.boost(fr, 139.5, 1.7, 2.4);
    const clear = (s, t, eta) => { let best = 2.2, room = -1; for (const x of s > cut[0] - 9 && s < cut[1] ? [2.2, -2.2] : [2.2, -2.2, 0]) { let d = 40; for (const q of ice) { const g = q.s(t + eta) - s; if (g > -2.5 && Math.abs(q.x - x) < 1.5) d = Math.min(d, Math.max(0, g)); } if (d > room + 1.5) { room = d; best = x; } } return best; };
    for (let s = 2; s < L - 1; s += 3) { const near = s > cut[2] - 12 && s < cut[3] + 3; K.way(onPath(fr, s, s > cut[0] - 4 && s < cut[1] ? lx : 0), near ? 12 : s > L - 12 ? 7 : 9.5, near || s < 14 || s > L - 14 ? {} : { r: 1.6, move: (t, ball) => { let x = clear(s, t, 0.5); if (ball && s > cut[0] - 3 && s < cut[1] + 1) { const f = frameAt(fr, s), h = (ball.p[0] - f.p[0]) * f.r[0] + (ball.p[2] - f.p[2]) * f.r[2]; x = (h > 0 ? 1 : -1) * 2.15; } return onPath(fr, s, x); } }); }
    spread(fr, 12, 7.4, 6, (i) => 2.4 * Math.sin(i * 1.3)); for (let i = 0; i < 8; i++) K.peach(at(fr, cut[0] + 3 + i * 7, (i >> 1) % 2 ? lx : -lx)); for (let i = 0; i < 3; i++) K.peach(at(fr, cut[2] - 1 + i * 2.6, 0, 1.3)); spread(fr, 158, 6.4, 5, (i) => 2.2 * Math.cos(i * 1.4));
    K.peach(at(fr, 84, 0.42, 0.8), true); // hung over the gap: only the very edge of the right-hand lane will do
    const f = frameAt(fr, 14), centre = add(add(onPath(fr, 14 + (R * 1.5 * Math.PI) / 2), [0, 0, 0]), [0, 0, 0]);
    return { fr, W, R, cut, lx, lw, ice, planet: ringCentre(fr, 14, 14 + R * 1.5 * Math.PI), f, centre };
  });

  // 6. The moon really is made of cheese --------------------------------------------------------------
  K.zone('cheese', 'The Cheese Moon', () => {
    K.court(8, 8, { mat: 'panel', side: 'steel', more: 4 });
    const W = 14, fr = K.lay(C.go([[20, 0, -0.4], [32, -36, -1.4], [34, 36, -1.4], [16, 0, -0.4]], { soft: 14 }), W, 'a'), L = fr.at(-1).s, rowLen = 3.5, rows = Math.round(L / rowLen), GOLD = 13;
    const plan = (r) => (r < 4 || r > rows - 3 ? [0, 0, 0, 0] : r === GOLD - 1 ? [0, 0, 0, 1] : r === GOLD ? [1, 0, 1, 0] : r === GOLD + 1 ? [0, 0, 0, 1] : [[0, 1.1, 1.1, 0], [1.2, 0, 1.05, 0], [0, 1.2, 0, 1.05]][(r / 3) % 3] ?? [0, 0, 0, 0]);
    const holes = holed(K.Z, fr, { w: W, cols: 4, rowLen, hole: (r, c) => { const v = plan(r)[c]; return v === 1 ? 1.15 : v; }, mat: 'cheese', wall: 'cheeseIn', side: 'rind', thick: 1.8 }), len = L / rows;
    K.rails(fr, W, { h: 0.8, t: 0.4, mat: 'rind' }); for (const k of [-1, 1]) { K.wall(onPath(fr, 0.2, k * 6.8), onPath(fr, 0.2, k * 3.3), { h: 0.8, t: 0.4, mat: 'rind' }); K.wall(onPath(fr, L - 0.2, k * 6.8), onPath(fr, L - 0.2, k * 3.3), { h: 0.8, t: 0.4, mat: 'rind' }); }
    const mice = [4.5, 10, 16.5, 22.5].filter((r) => r < rows - 2).map((r, i) => roller(K, `mouse${i}`, 'mouse', fr, (r + 0.5) * len, { R: 0.72, reach: 5.6, P: 6.2 + (i % 2), off: i * 1.4, kick: 3, make: (B) => lathe(B, { mat: 'white', segs: 14, draw: false, profile: Array.from({ length: 9 }, (_, k) => { const a = -Math.PI / 2 + (k / 8) * Math.PI; return [Math.max(0.001, 0.72 * Math.cos(a)), 0.72 * Math.sin(a)]; }) }) }));
    const cols = [-5.25, -1.75, 1.75, 5.25], open = (r) => { const p = plan(Math.min(rows - 1, Math.max(0, r))); return cols.map((x, c) => ({ x, ok: !p[c] })).filter((q) => q.ok).map((q) => q.x); };
    let x = 0; for (let r = 0; r < rows; r++) { const now = open(r), next = open(r + 1), both = now.filter((q) => next.includes(q)), pool = r < 2 || r > rows - 3 ? [0] : both.length ? both : now; x = pool.reduce((a, b) => (Math.abs(b - x) + 0.1 * Math.abs(b) < Math.abs(a - x) + 0.1 * Math.abs(a) ? b : a)); K.way(onPath(fr, (r + 0.5) * len, x), r < 2 || r > rows - 4 ? 5.5 : 6); }
    for (let r = 3, i = 0; r < rows - 2; r += 2, i++) { const o = open(r).filter((q) => Math.abs(q) < 6), q = o[(i * 2 + 1) % o.length]; if (Math.abs(r - GOLD) > 1) K.peach(at(fr, (r + 0.5) * len, q)); } for (let i = 0; i < 6; i++) K.peach(at(fr, (4.5 + i * 4) * len, cols[(i * 3) % 4] * 0.5));
    K.peach(at(fr, (GOLD + 0.5) * len, 5.25), true);
    return { fr, W, holes, mice };
  });

  // 7. Low gravity, and moons with springy tops --------------------------------------------------------
  K.zone('hops', 'One Small Step', () => {
    K.court(8, 8, { mat: 'panel', side: 'steel', more: 11 });
    const o = { p: [...C.p], yaw: C.yaw }, W = (x, y, d) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.p[0] + x * c - d * s, o.p[1] + y, o.p[2] - x * s - d * c]; };
    const R = 4.7, spots = [[0, 5.4], [1.9, 16.8], [-1.5, 28.2], [1, 39.6], [0, 60.6], [1.6, 72], [-0.6, 83.4]], list = spots.map(([x, d], i) => ({ x, d, c: W(x, -0.9 - (i + (i > 3 ? 1.2 : 0)) * 0.55, d), R })); list.push({ x: 14, d: 44, c: W(14, -3.4, 44), R: 4, side: true });
    list.forEach((q, i) => { q.name = `moon${i}`; K.moving(q.name, 'spring', { kick: 7.7, bounce: 0.55, grip: 0.4, pose: () => ({ p: q.c, q: STILL }) }, (B) => { disc(B, { mat: 'spring', profile: [[0.001, 0], [1.4, 0.01], [2.4, 0.05], [q.R - 0.4, 0.16], [q.R, 0.24]], skin: null, rim: 'moon', segs: 40 }); lathe(B, { mat: 'moon', segs: 24, profile: [[q.R, 0.06], [q.R + 0.3, -0.5], [q.R + 0.1, -1.8], [q.R * 0.7, -3.2], [q.R * 0.25, -4.1], [0.001, -4.3]], out: undefined }); }); });
    const pad = framesFrom([W(0, -3.3, 47), W(0, -3.3, 55.4)]); slab(K.Z, pad, { w: 9, mat: 'panel', side: 'steel' }); K.flag(W(0, -3.3, 51.2), o.yaw, 4.5, 4.2); // a lander, half way: solid ground at last
    K.way(W(0, 0, 0.6), 4.5); list.filter((m) => !m.side).forEach((q, i) => { if (i === 4) for (const d of [50, 54.6]) K.way(W(0, -3.3, d), 5); K.way(q.c, 8, { hop: q.name, stay: 7 }); });
    for (let i = 0; i < 6; i++) { const a = list[i].c, b = list[i + 1].c; if (i !== 3) K.peach([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3.9, (a[2] + b[2]) / 2]); if (i % 2) K.peach(add(a, [0, 2.4, 0])); } for (const x of [-2.6, 0, 2.6]) K.peach(W(x, -2.6, 51.2));
    K.peach(add(list.at(-1).c, [0, 1.6, 0]), true);
    const line = K.lay(framesFrom([W(0, 0, 0), ...list.slice(0, 4).map((m) => m.c), W(0, -3.3, 47), W(0, -3.3, 55.4), ...list.slice(4, 7).map((m) => m.c), W(0, -5.9, 90.4)]), 0, 'n'); C.move(0, -5.9, 90); K.way(add(C.p, [0, 0, 0]), 5);
    return { list, line, pad, low: 0.28 };
  });

  // 8. Taken up by a tractor beam ------------------------------------------------------------------------
  K.zone('beam', 'Beam Me Up', () => {
    K.court(9, 9, { mat: 'dirt', side: 'rock', edge: 'grass' });
    const H = 25, c = C.at(0, -0.3, 6.3), yaw = C.yaw, dir = [-Math.sin(yaw), 0, -Math.cos(yaw)], right = [Math.cos(yaw), 0, -Math.sin(yaw)], R = 4.5, herd = [];
    lathe(K.Z, { mat: 'crop', at: c, segs: 56, profile: [[0.001, 0], [3, 0], [6.4, 0]], out: [0, 1, 0], uv: (i, j) => { const k = [0, 0.234, 0.5][i], q = (j / 56) * TAU; return [0.5 + k * Math.cos(q), 0.5 + k * Math.sin(q)]; } }); lathe(K.Z, { mat: 'rock', at: c, segs: 56, profile: [[6.4, 0], [6.6, -0.5], [5.4, -1.6]] });
    for (let i = 0; i < 8; i++) { const a = i * 0.7 + 0.6, r = 1.4; herd.push(K.peaches.length); K.peach(add(c, [r * Math.cos(a), 5.6 + i * 2.25, r * Math.sin(a)])); }
    K.way(c, 4.5, { r: 0.6 }); K.way(add(c, dir, 9.5), 5, { stay: 16, r: 3 });
    K.lay(framesFrom([[...C.p], c]), 0, 'n'); K.lay(framesFrom([c, add(c, [0, H, 0])]), 3, 'n'); const top = add(add(c, dir, 6.2), [0, H - 1.6, 0]); K.lay(framesFrom([add(c, [0, H, 0]), top]), 0, 'n');
    C.p = [...top]; const pad = K.lay(C.go([[9, 0, 0]], { gap: 4.5 }), 8, 'a'); slab(K.Z, pad, { w: 8, mat: 'panel', side: 'steel' }); K.rails(pad, 8, { h: 0.5, t: 0.3, mat: 'neon' }); K.way(onPath(pad, 6), 5);
    return { c, H, R, dir, right, herd, pad };
  });

  // 9. Through the turning drums of a space station --------------------------------------------------------
  K.zone('station', 'Spin Cycle', () => {
    K.court(7, 7, { mat: 'panel', side: 'steel', more: 5 });
    const R = 4.7, len = 18, link = 3.6, fr = K.lay(C.go([[3 * len + 2 * link + 0.3, 0, 0]], { gap: 1.2 }), 5, 'b'), yaw = C.yaw, dir = frameAt(fr, 5).f, a0 = onPath(fr, 0);
    const spins = [0.36, -0.46, 0.52], open = [() => false, (k, j) => (k === 1 && j % 6 === 0) || (k === 2 && j % 6 === 3), (k, j) => (k === 0 && j % 6 === 0) || (k === 2 && j % 4 === 2)];
    const list = spins.map((w, i) => { const s = 0.15 + i * (len + link), c = add(add(a0, dir, s), [0, R - 0.06, 0]); K.moving(`drum${i}`, 'barrel', { grip: 0.75, bounce: 0.2, pose: (t) => { const a = w * t; return { p: c, q: mulYaw(yaw, a) }; } }, (B) => barrel(B, { R, len, rings: 4, staves: 12, open: open[i], mat: 'panel', mat2: 'panelB', skin: 'steel', rim: 'gold' })); return { s, c, w, len, R }; });
    for (let i = 0; i < 2; i++) { const s = 0.15 + (i + 1) * len + i * link + 0.12, e = s + link - 0.24; gutter(K.Z, framesFrom(Array.from({ length: 5 }, (_, k) => onPath(fr, s + ((e - s) * k) / 4))), { R, spread: 1.15, mat: 'deck', skin: 'steel' }); }
    for (const s of [6, 12, 25, 31, 37, 47.5, 53, 58]) K.peach(at(fr, s, 0, 0.7)); for (const [s, a] of [[9, 0.8], [28, -0.85], [34, 0.85], [50, -0.8], [56, 0.8]]) K.peach(add(onPath(fr, s, (R - 0.75) * Math.sin(a)), [0, R - (R - 0.75) * Math.cos(a), 0]));
    const clear = (i, k, t) => Array.from({ length: 12 }, (_, j) => j).every((j) => { if (!open[i](k, j)) return true; const a = (j + 0.5) / 12 * TAU + spins[i] * t; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.42; }); // is there floor at the bottom of this ring?
    for (let s = 1; s < fr.at(-1).s; s += 1.5) { let hold; list.forEach((q, i) => { for (let k = 0; k < 4; k++) { const d = q.s + (k * len) / 4 - s; if (d > 1 && d <= 2.5 && Array.from({ length: 12 }, (_, j) => open[i](k, j)).some(Boolean)) hold = (t) => [0.15, 0.4, 0.65, 0.9, 1.15].every((u) => clear(i, k, t + u)); } }); K.way(onPath(fr, s), 7, hold ? { wait: hold, stay: 12 } : {}); }
    return { fr, R, list, dir };
  });

  // 10. High noon in a ghost town: tumbleweeds, outlaws and a crossfire -------------------------------------
  K.zone('noon', 'High Noon', () => {
    K.court(9, 8, { mat: 'dirt', side: 'rock', edge: 'grass' });
    const W = 11, fr = K.lay(C.go([[30, 0, 0], [34, -30, -0.6], [34, -15, -0.6]], { soft: 12 }), W, 'a'), L = fr.at(-1).s;
    slab(K.Z, fr, { w: W, mat: 'dirt', side: 'rock', edge: 'barn', thick: 1.4, border: 1.1 }); K.rails(fr, W, { h: 0.6, t: 0.24, draw: false });
    for (const k of [-1, 1]) for (const s of [0.2, L - 0.2]) K.wall(onPath(fr, s, k * 5.4), onPath(fr, s, k * 3.4), { h: 0.6, t: 0.24, draw: false });
    const weeds = [12, 33, 60, 84].map((s, i) => roller(K, `weed${i}`, 'weed', fr, s, { R: 0.85, reach: 4.2, P: 5.4 - (i % 2) * 0.7, off: i * 2.1, kick: 1.5, bounce: 0.7, make: (B) => lathe(B, { mat: 'white', segs: 12, draw: false, profile: Array.from({ length: 8 }, (_, k) => { const a = -Math.PI / 2 + (k / 7) * Math.PI; return [Math.max(0.001, 0.85 * Math.cos(a)), 0.85 * Math.sin(a)]; }) }) }));
    const shots = bolts(K, 'bolt', fr, [{ s: 20, side: 1, off: 0 }, { s: 26.5, side: -1, off: 1.3 }, { s: 41, side: 1, off: 0.7 }, { s: 67, side: -1, off: 0.2 }, { s: 73, side: 1, off: 1.5 }, { s: 79, side: -1, off: 2.3 }], { P: 2.8, on: 0.95, reach: 6.8, opts: { kick: 5.5, bounce: 0.4 }, make: (B) => lathe(B, { mat: 'laser', segs: 10, turn: ([x, y, z]) => [y, x, -z], profile: [[0.001, -0.75], [0.17, -0.5], [0.17, 0.5], [0.001, 0.75]] }) });
    const saloon = 50; for (const k of [-1, 1]) { K.wall(onPath(fr, saloon, k * 5.3), onPath(fr, saloon, k * 1.75), { h: 1.5, t: 0.5, draw: false }); gate(K, `door${k}`, fr, saloon, { side: k, x: k * 1.72, len: 1.5, from: -1.25, to: 1.25, w: 1.7, off: 0, h: 1.05, t: 0.1, y: 0.35, mat: 'barn' }); }
    const gang = [[15.5, 2.6], [23, -2.8], [37, 2.4], [58, -2.6], [70, 2.8], [88, -2.4]].map(([s, x], i) => { const f = frameAt(fr, s), p = onPath(fr, s, x), yaw = yawOf(f.f); K.moving(`outlaw${i}`, 'outlaw', { bounce: 0.35, pose: (t) => ({ p, q: quatAxis(f.r[0], 0, f.r[2], 0.07 * Math.sin(t * 2.2 + i)) }) }, (B) => { const r = framesFrom([add([0, 0, 0], f.r, -0.55), add([0, 0, 0], f.r, 0.55)]); kerb(B, r, 0, { h: 1.9, t: 0.18, mat: 'fence', draw: false }); }); return { s, x, p, yaw, name: `outlaw${i}` }; });
    const kegs = [[29.5, -4], [30.4, -3], [45, 3.7], [64, 3.9], [82, 3.4]].map(([s, x]) => { const p = onPath(fr, s, x); lathe(K.Z, { mat: 'keg', at: p, segs: 20, profile: [[0.5, 0], [0.62, 0.5], [0.5, 1]] }); lathe(K.Z, { mat: 'barn', at: p, segs: 20, profile: [[0.5, 1], [0.001, 1.01]], out: [0, 1, 0] }); return p; });
    const lane = (s) => { const g = gang.find((q) => Math.abs(q.s - s) < 3.2), k = kegs.length && [[29.5, -3.5], [45, 3.7], [64, 3.9], [82, 3.4]].find((q) => Math.abs(q[0] - s) < 2); if (Math.abs(s - saloon) < 5) return 0; return g ? -Math.sign(g.x) * 1.6 : k ? -Math.sign(k[1]) * 1.2 : 0; };
    const calm = (s) => { const b = shots.find((q) => q.s > s && q.s - s < 3.2); return b && { wait: (t) => { const u = ((t + 0.42 + b.off) % b.P + b.P) % b.P; return u > b.on + 0.1 && u < b.P - 0.55; } }; }, swing = (s) => Math.abs(s - (saloon - 3)) < 1.3 && { wait: (t) => { const a = Math.sin(1.7 * (t + 0.55)); return Math.abs(a) > 0.72; } };
    for (let s = 2; s < L; s += 2.6) K.way(onPath(fr, s, lane(s)), 7, calm(s) || swing(s) || {});
    spread(fr, 6, 6.2, 15, (i) => [0, -3, 2.2, -1.4, 3.2][i % 5]);
    return { fr, W, weeds, shots, saloon, gang, kegs };
  });

  // 11. Round and round a black hole, and out of a white one ------------------------------------------------
  let warp;
  K.zone('hole', 'Event Horizon', () => {
    K.court(7, 7, { mat: 'panel', side: 'steel' });
    const R = 15.5, r0 = 1.7, k = 2.2, off = 12.2, drop = 2.5, yaw = C.yaw, c = C.at(-off, -drop, 5.5), dir = [-Math.sin(yaw), 0, -Math.cos(yaw)], right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const lead = K.lay(C.go([[7, 0, 0]], { gap: 1.75 }), 4.6, 'b'); slab(K.Z, lead, { w: 4.6, mat: 'deck', side: 'steel', thick: 0.4 }); K.rails(lead, 4.6, { h: 0.4, t: 0.24, mat: 'neon' });
    well(K.Z, { at: c, R, r0, k, mat: 'horizon', rim: 'steel' });
    const turns = 2.3, N = 90, spiral = [[...C.p]], pt = (a, r, y = 0) => add(add(add(c, right, r * Math.cos(a)), dir, r * Math.sin(a)), [0, wellDepth(Math.max(r0, r), R, k) + y, 0]);
    for (let i = 0; i <= N; i++) { const q = i / N; spiral.push(pt(0.22 + q * turns * TAU, 12.1 * (r0 / 12.1) ** (q ** 1.25))); }
    const fr = K.lay(framesFrom(spiral), 1.6, 'n'); K.way(onPath(lead, 3), 6.5); K.way(onPath(lead, 6.5), 7);
    for (let i = 5; i <= N; i += 2) K.way(spiral[i], 7, { r: 1 });
    for (let i = 0; i < 12; i++) { const q = 0.06 + i * 0.072; K.peach(pt(0.22 + q * turns * TAU, 12.1 * (r0 / 12.1) ** (q ** 1.25), 0.72)); }
    K.peach(pt(Math.PI * 0.97, 14.5, 0.75), true); // high on the far rim: only a fast ball swings that wide
    C.p = add(add(c, [0, -17, 0]), dir, 26); C.yaw = Math.PI; const out = [-Math.sin(C.yaw), 0, -Math.cos(C.yaw)]; warp = { at: c, y: c[1] + wellDepth(r0, R, k) - 0.7, r: r0 + 0.6, to: add(C.p, [0, 1.4, 0]), yaw: C.yaw, v: add([0, 5.5, 0], out, 4.5) };
    K.lay(framesFrom([add(c, [0, wellDepth(r0, R, k) - 1, 0]), [...C.p]]), 0, 'n'); const pad = K.lay(C.go([[8, 0, 0]], { gap: 4 }), 8, 'a'); slab(K.Z, pad, { w: 8, mat: 'panel', side: 'steel' }); K.way(onPath(pad, 5), 5);
    return { c, R, r0, k, lead, spiral: fr, dir, right, out: warp.to };
  });

  // 12. Hitching a ride on a comet -----------------------------------------------------------------------------
  K.zone('comet', 'Comet Express', () => {
    K.court(8, 7, { mat: 'panel', side: 'steel', more: 9 });
    const RC = 2.6; C.move(0, 0, RC + 0.15); const fr = K.lay(C.go([[12, 0, 0], [36, 70, -3], [34, -40, -2.4], [34, 60, -3], [12, 0, 0]], { soft: 14 }), 0, 'n'), L = fr.at(-1).s;
    const run = ferries(K, 'comet', fr, { n: 5, ride: 17, hold: 3.6, rest: 4.2, soft: 0.24, y: -0.5, opts: { grip: 2.4, bounce: 0.05 }, make: (B) => disc(B, { mat: 'comet', rim: 'gold', skin: 'iceberg', thick: 1.1, taper: 0.9, segs: 40, profile: [[0.001, 0], [1.1, 0.02], [1.9, 0.1], [2.3, 0.22], [RC, 0.36]] }) });
    const close = (t, b) => { let best = 0, d = 1e9; for (let i = 0; i < run.n; i++) { const p = run.pos(i, t), q = Math.hypot(p[0] - b.p[0], p[1] - b.p[1], p[2] - b.p[2]); if (q < d) { d = q; best = i; } } return best; }, dock = add(fr[0].p, fr[0].f, -(RC + 1.7));
    K.way(dock, 3, { stay: 9, wait: (t) => { for (let i = 0; i < run.n; i++) if (run.where(i, t).dock > 2) return true; return false; } });
    K.way(fr[0].p, 4, { stay: 32, with: (t, b) => { const i = close(t, b), p = run.pos(i, t), q = run.pos(i, t + 0.05); return Math.abs(q[1] - p[1]) > 1 ? [0, 0, 0] : sub(q, p).map((v) => v * 20); }, move: (t, b) => (b ? run.pos(close(t, b), t) : fr[0].p), wait: (t, g) => run.where(close(t, g.ball), t).done > 0.1 && Math.hypot(...sub(g.ball.p, fr.at(-1).p)) < 6 });
    for (let i = 0; i < 10; i++) K.peach(at(fr, 13 + i * 10.6, 1.35 * [0, 1, 0, -1][i % 4], 0.35));
    C.move(0, -0.75, RC + 0.15); K.way(C.at(0, 0, 1.2), 4.5);
    return { fr, run, RC };
  });

  // 13. The Milky Way, spilt from the biggest bottle there is ---------------------------------------------------
  K.zone('milk', 'The Milky Way', () => {
    K.court(8, 8, { mat: 'panel', side: 'steel' });
    const W = 3.9, o = { lean: 11, most: 0.5, soft: 14 }, half = (L) => (u, s) => 1.95 * smooth(s / 9) * smooth((L - s) / 9) * Math.abs(u) ** 2.6;
    const one = K.lay(C.go([[16, 0, -1], [46, 64, -3.8], [54, -98, -4.4], [46, 64, -3.8], [14, 0, -0.6]], o), 7.8, 'd'), L1 = one.at(-1).s; C.move(0, -3.4, 4.6); // the milkfall
    const two = K.lay(C.go([[16, 0, -0.6], [118, -300, -11.5], [20, 0, -0.8]], o), 7.8, 'd'), L2 = two.at(-1).s, h1 = half(L1), h2 = half(L2);
    for (const [fr, h] of [[one, h1], [two, h2]]) ribbon(K.Z, fr, { W, mat: 'milk', rise: h, map: (u, s) => [u, s / 10], skin: 'cream', rim: 'gold', thick: 0.5 });
    K.flagOn(two, 8, 2.8, 4.5); K.boost(one, 20, 1.5, 2.4, (x, s) => h1(x / W, s)); K.boost(one, L1 - 7, 1.8, 2.4, (x, s) => h1(x / W, s)); K.boost(two, 22, 1.5, 2.4, (x, s) => h2(x / W, s));
    const biscuits = [[one, 38, -1.3], [one, 58, 1.4], [one, 78, -0.9], [one, 97, 1.2], [one, 118, -1.3], [two, 48, 1.2], [two, 68, -1.1], [two, 88, 1.3], [two, 108, -1]].map(([fr, s, x], i) => { // they float, drift, and crumble if you hit them hard
      const f = frameAt(fr, s), h = fr === one ? h1 : h2, sway = (t) => x + 0.7 * Math.sin(t * 0.8 + i * 1.3); K.moving(`biscuit${i}`, 'biscuit', { bounce: 0.35, kick: 1, pose: (t) => { const q = sway(t); return { p: onPath(fr, s, q, h(q / W, s) - 0.06 + 0.07 * Math.sin(t * 1.9 + i)), q: quatAxis(f.r[0], 0, f.r[2], 0.1 * Math.sin(t * 1.4 + i)) }; } }, (B) => { lathe(B, { mat: 'biscuitSide', segs: 24, profile: [[0.86, 0], [0.92, 0.3], [0.86, 0.62]] }); lathe(B, { mat: 'biscuit', segs: 24, profile: [[0.86, 0.62], [0.4, 0.68], [0.001, 0.69]], out: [0, 1, 0], uv: (a, j) => { const k = [0.5, 0.23, 0][a], q = (j / 24) * TAU; return [0.5 + k * Math.cos(q), 0.5 + k * Math.sin(q)]; } }); });
      return { fr, s, x: sway, name: `biscuit${i}` };
    });
    const dodge = (fr) => (s) => biscuits.find((b) => b.fr === fr && s > b.s - 8 && s < b.s + 2.2), run = (fr, a, b, v) => { for (let s = a; s <= b; s += 3) { const q = dodge(fr)(s); K.way(onPath(fr, s), v, q ? { move: (t) => onPath(fr, s, q.x(t + Math.max(0, q.s - s) / 13) > 0 ? -1.7 : 1.7) } : {}); } };
    run(one, 1, L1, 13); run(two, 1, L2 - 10, 12.5); K.along(two, L2 - 8, L2, 2.6, 7);
    for (let i = 0; i < 13; i++) K.peach(at(one, 26 + i * 11, 1.4 * Math.sin(i * 0.9), 0.8)); for (let i = 0; i < 10; i++) K.peach(at(two, 28 + i * 11, 1.4 * Math.sin(i * 1.1 + 1), 0.8));
    K.peach(onPath(two, 78, -W * 0.62, h2(0.62, 78) + 0.72), true); // up the outside of the long bend
    return { one, two, W, h1, h2, biscuits, fall: [onPath(one, L1), onPath(two, 0)] };
  });

  // 14. Along the lines of a constellation: the Bull -------------------------------------------------------------
  K.zone('bull', 'The Bull', () => {
    K.court(7, 7, { mat: 'panel', side: 'steel', more: 3 });
    const o = { p: [...C.p], yaw: C.yaw }, W = (x, y, d) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.p[0] + x * c - d * s, o.p[1] + y, o.p[2] - x * s - d * c]; };
    const pts = [[0, 0, 3.4], [-4.4, -0.4, 12], [2, -0.8, 19.4], [-3, -1.2, 28], [3.6, -1.6, 34], [0.6, -2, 43.4], [0, -2.4, 52]], spur = [[3, [-13.4, -0.2, 34.6]], [4, [14, -0.6, 39.6]]], r = 2.5, nodes = pts.map((p) => W(...p)), horns = spur.map(([, p]) => W(...p)), lip = { h: 0.24, t: 0.18, mat: 'gilt' }, bw = 2.6;
    const beam = (a, b, ra = r - 0.25, rb = r - 0.25) => { const d = sub(b, a), l = Math.hypot(d[0], d[2]), u = [d[0] / l, 0, d[2] / l], fr = framesFrom([add(a, u, ra), add(b, u, -rb)]); /* level with the star at each end, so there is no step */ slab(K.Z, fr, { w: bw, mat: 'starline', side: 'steel', edge: 'gold', thick: 0.25, border: 0.1, lip: 0.08 }); K.rails(fr, bw, lip); return fr; };
    for (const n of nodes) disc(K.Z, { at: n, mat: 'node', profile: [[0.001, 0], [1, 0], [r, 0]], segs: 36, thick: 0.35, skin: 'steel' }); for (const n of horns) disc(K.Z, { at: n, mat: 'node', profile: [[0.001, 0], [1, 0], [r, 0]], segs: 36, thick: 0.35, skin: 'steel' });
    const beams = nodes.slice(1).map((n, i) => beam(nodes[i], n)).concat(spur.map(([i], k) => beam(nodes[i], horns[k]))); { const f = framesFrom([W(0, 0, 0), W(0, 0, 1.3)]); slab(K.Z, f, { w: bw, mat: 'starline', side: 'steel', edge: 'gold', thick: 0.25, border: 0.1, lip: 0.08 }); }
    nodes.forEach((n, i) => { if (i) { const m = add(add([0, 0, 0], nodes[i - 1], 0.5), n, 0.5); K.peach(add(m, [0, 0.7, 0])); } K.way(n, 4.2, { r: 0.9 }); }); spur.forEach(([i], k) => { for (const q of [0.4, 0.65]) K.peach(add(add(nodes[i], sub(horns[k], nodes[i]), q), [0, 0.7, 0])); });
    K.peach(add(horns[0], [0, 0.75, 0]), true);
    const links = [[-1, 0], ...nodes.slice(1).map((_, i) => [i, i + 1]), [nodes.length - 1, -2], ...spur.map(([i], k) => [i, nodes.length + k])], all = [...nodes, ...horns], point = (i) => (i === -1 ? W(0, 0, 0) : i === -2 ? W(0, -2.6, 56) : all[i]);
    all.forEach((n, i) => { // a low rim round each star, open where a line joins it
      const doors = links.filter((l) => l.includes(i)).map(([a, b]) => { const o = point(a === i ? b : a); return Math.atan2(o[2] - n[2], o[0] - n[0]); }).sort((a, b) => a - b), half = Math.asin((bw / 2) / r) + 0.02;
      doors.forEach((a, k) => { const b = k + 1 < doors.length ? doors[k + 1] : doors[0] + TAU, from = a + half, to = b - half, m = Math.max(3, Math.ceil((to - from) * 6)); if (to - from > 0.15) kerb(K.Z, framesFrom(Array.from({ length: m + 1 }, (_, j) => { const q = from + ((to - from) * j) / m; return [n[0] + (r - 0.1) * Math.cos(q), n[1], n[2] + (r - 0.1) * Math.sin(q)]; })), 0, lip); });
    });
    K.lay(framesFrom([W(0, 0, 0), ...nodes, W(0, -2.6, 56)]), 1.8, 'b'); C.move(0, -2.6, 56); { const f = framesFrom([W(0, -2.4, 54.2), W(0, -2.6, 56)]); slab(K.Z, f, { w: bw, mat: 'starline', side: 'steel', edge: 'gold', thick: 0.25, border: 0.1, lip: 0.08 }); }
    return { nodes, horns, beams, stars: [...nodes, ...horns] };
  });

  // 15. Three bucking plates, upholstered in cowhide ----------------------------------------------------------------
  K.zone('rodeo', 'Rodeo', () => {
    K.court(7, 7, { mat: 'dirt', side: 'rock', edge: 'grass' });
    const o = { p: [...C.p], yaw: C.yaw }, W = (x, y, d) => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return [o.p[0] + x * c - d * s, o.p[1] + y, o.p[2] - x * s - d * c]; }, R = 5.2;
    const list = [[0, -1.15, 5.5], [3.6, -2.55, 15.6], [0, -3.95, 25.7]].map(([x, y, d], i) => ({ c: W(x, y, d), x, d, lean: 0.13 + i * 0.012, w: 1.5 + i * 0.15, off: i * 1.4 }));
    list.forEach((q, i) => { K.moving(`buck${i}`, 'buck', { grip: 0.35, bounce: 0.1, pose: rocking(q.c, q) }, (B) => disc(B, { mat: 'hide', rim: 'gold', skin: 'fence', profile: [[0.001, 0], [2.4, 0.01], [4.2, 0.08], [R, 0.3]], thick: 0.8, taper: 0.8 })); for (let k = 0; k < 3; k++) { const a = k * (TAU / 3) + i; K.peach(add(q.c, [2.7 * Math.cos(a), 1.05, 2.7 * Math.sin(a)])); } });
    K.peach(add(list[1].c, W(5.75, 0.95, 0).map((v, i) => v - W(0, 0, 0)[i])), true); // off the edge of the second plate, in the air
    for (const [x, d] of [[0, 1.2], [0, 5], [1.6, 9.4], [3.2, 13], [2.8, 17.4], [1.4, 20.8], [0.4, 24.6], [0, 29], [0, 32.6]]) K.way(W(x, 0, d), 5);
    K.lay(framesFrom([W(0, 0, 0), W(0.4, -1, 5.5), W(3, -2.4, 15), W(0.4, -3.8, 25.7), W(0, -4.9, 32)]), 0, 'n'); C.move(0, -4.9, 32);
    return { list, R };
  });

  // 16. Fired out of a milk churn ---------------------------------------------------------------------------------------
  K.zone('launch', 'Lift-Off', () => {
    K.court(8, 7, { mat: 'panel', side: 'steel' });
    const c = C.at(0, 0, 4.6), yaw = C.yaw, up = 24, far = 60, G = 22, peak = up + 5, vy = Math.sqrt(2 * G * peak), T = vy / G + Math.sqrt((2 * (peak - up)) / G), vh = far / T, dir = [-Math.sin(yaw), 0, -Math.cos(yaw)];
    disc(K.Z, { at: c, mat: 'pad', profile: [[0.001, 0], [2, 0], [5, 0]], rim: 'neon', skin: 'steel', thick: 1.2, taper: 0.6 }); K.flings.push({ p: c, r: 2.1, v: [dir[0] * vh, vy, dir[2] * vh], T, yaw }); K.way(c, 6);
    const arc = K.lay(framesFrom(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * T; return add(add(c, dir, vh * t), [0, vy * t - 0.5 * G * t * t, 0]); })), 1.6, 'n'); for (let i = 1; i < 7; i++) K.peach(add(arc[i * 3].p, [0, 0.5, 0]));
    const soft = add(add(c, dir, far + 3), [0, up - 0.4, 0]), Rc = 10.5;
    K.moving('hay', 'hay', { grip: 2.6, bounce: 0.08, pose: () => ({ p: soft, q: STILL }) }, (B) => disc(B, { mat: 'hay', rim: 'gold', skin: 'steel', segs: 56, thick: 1, profile: [[0.001, 0], [3, 0.01], [6, 0.06], [8.6, 0.16], [Rc, 0.34]] }));
    K.way(soft, 5); K.way(add(soft, dir, 8), 5); C.p = add(add(soft, dir, Rc - 0.3), [0, 0.2, 0]);
    return { c, arc, soft, Rc, T };
  });

  // 17. The mothership: conveyor belts, sliding doors, and the cattle lift home ---------------------------------------------
  let goal;
  K.zone('ship', 'The Mothership', () => {
    K.court(9, 8, { mat: 'deck', side: 'steel' });
    const W = 9, fr = K.lay(C.go([[86, 0, 0], [12, 0, 1.6]], { soft: 6 }), W, 'a'), L = fr.at(-1).s; slab(K.Z, fr, { w: W, mat: 'deck', side: 'steel', thick: 0.9 }); K.rails(fr, W, { h: 0.8, t: 0.4, mat: 'neon' });
    const doors = [12, 27, 58, 74].map((s, i) => slidingDoors(K, `slide${i}`, fr, s, { w: W - 0.8, P: 5 - i * 0.3, off: i * 1.7, drift: 1.7, mat: 'panelB' }));
    const belts = [[33, 53, -4.1, -1.5, -5.5], [33, 53, -1.3, 1.3, 7], [33, 53, 1.5, 4.1, -5.5]].map(([a, b, x0, x1, push]) => ({ a, b, x0, x1, push }));
    const slot = (s) => doors.find((q) => s > q.s - 6.5 && s < q.s + 1.5); for (let s = 2; s < L - 1; s += 2.6) { const q = slot(s); K.way(onPath(fr, s), 7, q ? { move: (t) => onPath(fr, s, q.mid(t + Math.max(0, q.s - s) / 6)), ...(s > q.s - 4.4 && s < q.s - 1.7 ? { wait: (t) => q.gap(t + 0.5) > 2.6 } : {}) } : {}); }
    spread(fr, 6, 6.6, 12, (i) => [0, 2.6, 0, -2.6][i % 4]);
    const c = C.at(0, 0, 8.4); disc(K.Z, { at: c, mat: 'pad', profile: [[0.001, 0], [4, 0], [9, 0]], rim: 'neon', skin: 'steel', segs: 64, thick: 1.2 });
    const arc = framesFrom(Array.from({ length: 41 }, (_, i) => { const a = -0.42 + (i / 40) * (Math.PI + 0.84); return [c[0] + 8.7 * Math.cos(a), c[1], c[2] - 8.7 * Math.sin(a)]; })); kerb(K.Z, arc, 0, { h: 0.9, t: 0.36, mat: 'neon' });
    goal = { p: add(c, [0, 0, -1]), r: 2.4 }; for (const k of [-1, 1]) K.wall([c[0] + k * 2.95, c[1], c[2] - 0.6], [c[0] + k * 2.95, c[1], c[2] - 1.4], { h: 2.2, t: 0.9, draw: false });
    for (const k of [-1, 1]) K.wall([c[0] + k * 3.3, c[1], c[2] - 1], [c[0] + k * 8.6, c[1], c[2] - 1], { h: 0.9, t: 0.36, mat: 'neon' }); // no way round the gate
    K.way(add(c, [0, 0, 2]), 6); K.way(add(c, [0, 0, -5]), 6); K.lay(framesFrom([[...C.p], c]), 9, 'a');
    return { fr, W, doors, belts, c, arc };
  });

  return K.finish({ start: { p: [0, 0, 2.5], yaw: 0 }, goal, warp, timeLimit: 60 });
}

// The middle of the circle a stretch of path bends round.
function ringCentre(fr, a, b) { const [p, q, r] = [0.2, 0.5, 0.8].map((k) => onPath(fr, a + (b - a) * k)), ax = q[0] - p[0], az = q[2] - p[2], bx = r[0] - p[0], bz = r[2] - p[2], d = 2 * (ax * bz - az * bx), u = ax * ax + az * az, v = bx * bx + bz * bz; return [p[0] + (bz * u - az * v) / d, q[1], p[2] + (ax * v - bx * u) / d]; }
// Turned to face `yaw`, and then rolled by `a` about the way it faces.
function mulYaw(yaw, a) { const s = Math.sin(yaw / 2), c = Math.cos(yaw / 2), t = Math.sin(a / 2), k = Math.cos(a / 2); return [s * t, s * k, c * t, c * k]; }
