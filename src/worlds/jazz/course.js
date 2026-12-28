// World 4: "Midnight Strut". A city that keeps time: 120 beats a minute, and everything in it moves on one of them.
// The course follows the street plan, so it turns only at right angles: down the fire escapes, along the avenues, onto the
// roof of a train, up through a hotel, over the rooftops, round a skyscraper and into the club at the top. The only road
// that bends as it likes is the one made of music. Pure data and geometry.
import { quatAxis, quatMul } from '../../physics.js';
import { add, sub, clamp, framesFrom, onPath, slab, kerb, lathe, ribbon, smooth, yawOf } from '../../shapes.js';
import { Course } from '../../course.js';
import { TAU, STILL, mod, stretch, frameAt, disc, ball, arm, ferries, steps, updown, ride, corner, stairs, traffic, trains, escalator, revolving, paternoster, swivel, lamps, pistons, stave, kicker, canvas, barrier, webbing } from '../../pieces.js';

export const BEAT = 0.5, BAR = 2;
const FEEL = { roof: 'stone', tar: 'stone', iron: 'iron', key: 'key', black: 'key', road: 'stone', walk: 'stone', neonA: 'glass', neonB: 'glass', car: 'iron', plat: 'stone', step: 'iron', marble: 'stone', carpet: 'carpet', vinyl: 'vinyl', skin: 'skin', page: 'page', neck: 'wood', stage: 'wood', beam: 'iron', brass: 'brass', ledge: 'stone', awning: 'skin', cab: 'iron', cabB: 'iron', floor: 'wood', cymbal: 'brass', linen: 'cloth', keys: 'key', dance: 'wood', plank: 'wood', step: 'iron', pearl: 'brass' };
export const feel = (b) => FEEL[b.on] ?? 'stone';

export function buildLevel() {
  const K = new Course({ p: [0, 0, 7] }), { C } = K;
  const at = (fr, s, x = 0, y = 0.7) => add(onPath(fr, s, x), [0, y, 0]), spread = (fr, from, gap, n, x = () => 0, y) => { for (let i = 0; i < n; i++) K.peach(at(fr, from + i * gap, x(i), y)); };
  const ROOF = { mat: 'roof', side: 'brick', edge: 'stone', thick: 1.4, border: 0.4, lip: 0.2 }, IRON = { mat: 'iron', side: 'steel', edge: 'steel', thick: 0.3, border: 0.2, lip: 0.08 }, WALK = { mat: 'walk', side: 'stone', edge: 'curb', thick: 1, border: 0.4, lip: 0.2 };
  const STONE = { h: 0.5, t: 0.45, mat: 'stone' }, RAIL = { h: 0.55, t: 0.12, mat: 'rail' };
  const players = [], player = (id, p, yaw) => players.push({ id, p, yaw });
  const road = (legs, w, o, cls = 'a', go) => { const fr = K.lay(C.go(legs, { soft: 4, gap: 1, ...go }), w, cls); slab(K.Z, fr, { w, ...o }); return fr; };
  // On the beat: true for `on` seconds from beat `off`, once every P seconds.
  const pulse = (P, off, on) => (t) => mod(t - off, P) < on;

  // 1. A rooftop, a water tank, and somebody counting them in ------------------------------------------------
  K.zone('roof', 'One, Two, Three, Four', () => {
    const W = 15, fr = K.lay(C.go([[18, 0, 0]], { gap: 9 }), W, 'a'); slab(K.Z, fr, { w: W, ...ROOF, thick: 2.4, border: 0.6 });
    const e = W / 2 - 0.25, P = (x, d, y = 0) => [x, y, 7 - d], kerbs = { h: 0.6, t: 0.5, mat: 'stone' }; K.wall(P(-e, 0.25), P(e, 0.25), kerbs); K.wall(P(e, 0), P(e, 18), kerbs); K.wall(P(-e, 0), P(-e, 11.6), kerbs); K.wall(P(-e, 17.75), P(e, 17.75), kerbs); // the way off is on the left
    const tank = P(4.6, 11, 0), R = 1.9, top = 3.1; lathe(K.Z, { mat: 'tank', at: tank, segs: 28, profile: [[R, 0], [R, top]] }); lathe(K.Z, { mat: 'tankTop', at: tank, segs: 28, out: [0, 1, 0], profile: [[R, top], [0.001, top]] });
    const cloth = P(4.6, 6.4, 0.24); slab(K.Z, framesFrom([P(4.6, 2.9, 0.02), P(4.6, 4.72, 0.26)]), { w: 3.2, mat: 'plank', side: 'rail', edge: 'rail', thick: 0.12, border: 0.08 }); K.moving('awn0', 'awning', { kick: 13.4, pose: () => ({ p: cloth, q: STILL }) }, (B) => canvas(B, { w: 3.4, l: 3.4, sag: 0.18, mat: 'awning', side: 'awningB' })); for (const k of [-1, 1]) K.wall(add(cloth, [k * 1.75, -0.24, 1.75]), add(cloth, [k * 1.75, -0.24, -1.75]), { h: 0.24, t: 0.14, mat: 'rail' });
    K.peach(add(tank, [0, top + 0.75, 0]), true); for (let i = 0; i < 4; i++) K.peach(P(0, 7 + i * 2.2, 0.7)); for (let i = 0; i < 3; i++) K.peach(P(-2.4 - i * 1.8, 14.4, 0.7));
    K.way(P(0, 10), 6); K.way(P(0, 14.4), 5); K.way(P(-5, 14.6), 4);
    C.p = P(-W / 2, 14.6); C.yaw = Math.PI / 2; return { fr, W, tank, R, top, cloth };
  });

  // 2. Down the fire escape, five flights of it, a clatter and a corner at a time ---------------------------------------
  K.zone('escape', 'Fire Escape', () => {
    const w = 4.6, flights = [], corners = []; road([[4, 0, 0]], w, IRON);
    for (let i = 0; i < 5; i++) {
      const a = [...C.p], W = C.spot(), n = 9, b = W(0, -n * 0.34, n * 0.72); const q = stairs(K.Z, a, b, { n, w, mat: 'iron', side: 'steel' }), fr = K.lay(framesFrom([a, ...Array.from({ length: 5 }, (_, k) => W(0, (-n * 0.34 * (k + 1)) / 6, (n * 0.72 * (k + 1)) / 6)), b]), w, 'b'); K.rails(framesFrom([a, b]), w, RAIL);
      C.p = b; K.way(W(0, 0, 2.4), 3.6); K.way(b, 4); for (let k = 0; k < 3; k++) K.peach(at(fr, 1 + k * 2.6, 0, 0.8)); flights.push({ ...q, fr });
      const last = i === 4, c = corner(K, w, i % 2 ? 1 : -1, { ...IRON, gap: i === 2 ? 1.7 : 0, walls: { h: 0.9, t: 0.14, mat: 'rail' } }); corners.push(c);
      if (i === 2) { const L = 5.4; slab(K.Z, framesFrom([c.W(-w / 2 + 0.1, -0.02, w / 2), c.W(-w / 2 - L, -0.02, w / 2)]), { w: 1.5, mat: 'plank', side: 'steel', edge: 'steel', thick: 0.2, border: 0.1 }); K.peach(c.W(-w / 2 - L + 0.8, 0.75, w / 2), true); } // a plank out of a window
      if (i === 1 || last) { road([[5, 0, 0]], w, IRON); K.flag(C.at(0, 0, -2.5), C.yaw, w / 2, 2.4, last ? 0 : 3); }
    }
    return { w, flights, corners };
  });

  // 3. A street with eighty-eight keys. Well, forty-eight. Every one of them plays --------------------------------------------
  K.zone('keys', 'Keys to the City', () => {
    const W = 7, D = 1.5, runs = [], keys = [], blacks = [];
    const strip = (n, r) => { const o = C.spot(), yaw = C.yaw, q = quatAxis(0, 1, 0, yaw), fr = K.lay(C.go([[n * D, 0, 0]], { gap: D }), W, 'b'); runs.push({ fr, n, yaw }); K.rails(fr.map((f) => ({ ...f, p: add(f.p, [0, -0.5, 0]) })), W + 0.5, { h: 0.95, t: 0.3, mat: 'panel' });
      for (let i = 0; i < n; i++) { const j = keys.length, p = o(0, 0, (i + 0.5) * D); // a wave runs down the street, one key every half beat; where it is, the keys go down
        const dip = (t) => { const u = mod(t / BEAT - i / 2, 8) / 1.5; return u < 1 ? Math.sin(u * Math.PI) ** 2 : 0; }, up = (t) => -0.42 * dip(t); keys.push({ i, r, p, up, yaw });
        K.moving(`key${j}`, 'key', { grip: 0.1, pose: (t) => ({ p: add(p, [0, up(t), 0]), q }) }, (B) => { const F = framesFrom([[0, 0, D / 2 - 0.02], [0, 0, -D / 2 + 0.02]]); slab(B, F, { w: W, mat: 'key', side: 'keySide', edge: 'key', thick: 0.7, border: 0.1, lip: 0.04 }); });
        if ([0, 1, 3, 4, 5].includes(i % 7) && i > 1 && i < n - 2) { const side = Math.floor(i / 7) % 2 ? 1 : -1, long = 3.5, c = o(side * (W / 2 - long / 2), 0, (i + 1) * D); blacks.push({ p: c, side, i, r, r1: o.r, yaw }); } }
      for (let s = 2; s < n * D - 0.5; s += 3) { const i = Math.round(s / D), side = [0, 1, 2, 3, 4, 5, 6].includes(i % 7) ? (Math.floor(i / 7) % 2 ? 1 : -1) : 0; K.way(onPath(fr, s, -side * 1.75), 6.4, { r: 1.4 }); }
      for (let i = 0; i < n - 3; i += 3) K.peach(at(fr, 2.4 + i * D, (Math.floor((i + 1) / 7) % 2 ? -1 : 1) * 1.75, 0.8)); return fr; };
    road([[3, 0, 0]], W, WALK); strip(28, 0); const mid = corner(K, W, 1, { ...WALK, walls: STONE }); K.flag(mid.mid, C.yaw, 3, 3, 3); strip(21, 1); const end = corner(K, W, -1, { ...WALK, walls: STONE });
    const o = blacks.filter((b) => b.r === 1)[4]; K.peach(add(o.p, [0, 1.42, 0]), true); const down = (t) => { const u = mod(t / BEAT - o.i / 2, 8); return u < 0.5 ? smooth(u * 2) : u < 3.5 ? 1 : u < 4.5 ? 1 - smooth(u - 3.5) : 0; }; K.moving('odd', 'odd', { grip: 0.1, pose: (t) => ({ p: add(o.p, [0, -0.64 * down(t), 0]), q: quatAxis(0, 1, 0, o.yaw) }) }, (B) => { slab(B, framesFrom([[1.75, 0.66, 0], [-1.75, 0.66, 0]]), { w: 1.24, mat: 'black', side: 'black', edge: 'gilt', thick: 1.3, border: 0.1, lip: 0.05 }); }); player('piano', end.W(-2.3, 0, 5.6), C.yaw + 2.5);
    K.moving('blacks', 'black', { kick: 0.6, pose: () => ({ p: [0, 0, 0], q: STILL }) }, (B) => { for (const b of blacks) { if (b === o) continue; const r = framesFrom([add(b.p, b.r1, -1.75), add(b.p, b.r1, 1.75)]); kerb(B, r, 0, { h: 0.62, t: 0.62, mat: 'black' }); } for (const q of B.parts) q.skip = true; }); return { W, D, runs, keys, blacks, mid, last: end, odd: o, down };
  });

  // 4. Two avenues to cross. The lights change for nobody -------------------------------------------------------------------
  K.zone('cross', 'Crosstown', () => {
    K.court(9, 9, { ...WALK, more: 5 }); const half = 22, list = [], P = 8, cab = (B, c) => { const l = c.len, big = c.kind === 'bus'; const w = big ? 2.7 : 1.9, h = big ? 2.1 : 0.85, F = framesFrom([[0, 0.12, l / 2], [0, 0.12, -l / 2]]); kerb(B, F, 0, { h, t: w, mat: 'cab' }); if (big) { for (const k of [-1, 1]) kerb(B, framesFrom([[k * 1.27, 2.2, l / 2 - 0.3], [k * 1.27, 2.2, -l / 2 + 0.3]]), 0, { h: 0.24, t: 0.12, mat: 'cab' }); } else kerb(B, framesFrom([[0, 0.12, l * 0.3], [0, 0.12, -l * 0.2]]), 0, { h: 1.5, t: w * 0.84, mat: 'cab' }); for (const o of B.parts) o.skip = true; };
    const avenue = (lanes, k) => { const W = C.spot(), L = lanes.length * 3.6 + 1, fr = K.lay(C.go([[L, 0, 0]], { gap: L / 6 }), 11, 'c'); slab(K.Z, framesFrom([W(-half, 0, L / 2), W(half, 0, L / 2)]), { w: L, mat: 'road', side: 'stone', edge: 'curb', thick: 1.1, border: 0.3, map: (u, s) => [u * L, s] });
      const tr = traffic(K, k ? 'cabB' : 'cab', W, lanes.map((q, i) => ({ high: q.kind === 'bus' ? 2.1 : 1.5, ...q, d: 0.5 + 3.6 * (i + 0.5) })), { half, P, make: cab, opts: { kick: 6, grip: 1 } }); list.push({ fr, W, L, ...tr });
      K.way(W(0, 0, -1.6), 4, { stay: 18, r: 0.5, wait: (t) => tr.clear(t + 0.05, -1.4, 8.2, 0, 0.42) }); for (let d = 1.5; d < L + 1; d += 2.5) K.way(W(0, 0, d), 8.6, { r: 1.6 }); if (k) for (const e of [-1, 1]) K.wall(W(e * 4.2, 0, L - 0.2), W(e * (half - 0.2), 0, L - 0.2), STONE); // beyond the last lane there is only a narrow pavement: a parapet keeps a bumped ball in the street
      for (let i = 0; i < 6; i++) K.peach(W((i - 2.5) * 1.6, 0.75, 0.5 + 3.6 * ((i % lanes.length) + 0.5) )); return tr; };
    avenue([{ dir: 1, v: 9, at: [0, 2.5], kind: 'cab' }, { dir: 1, v: 9, at: [1, 5], kind: 'cab' }, { dir: -1, v: 9, at: [0.5, 3], kind: 'cab' }, { dir: -1, v: 9, at: [2, 6], kind: 'cab' }], 0);
    const W = C.spot(), isle = K.lay(C.go([[7, 0, 0]], { gap: 3.5 }), 11, 'a'); slab(K.Z, isle, { w: 26, ...WALK }); K.way(onPath(isle, 3.5), 5); K.flag(W(0, 0, 3.5), C.yaw, 5, 3.4, 5);
    // an awning at the kerb: up from here, a cab goes by underneath
    const turned = quatAxis(0, 1, 0, C.yaw), cloth = W(8.6, 0.24, 4.6); slab(K.Z, framesFrom([W(8.6, 0.02, 1.3), W(8.6, 0.26, 3.12)]), { w: 3, mat: 'plank', side: 'rail', edge: 'rail', thick: 0.12, border: 0.08 }); K.moving('awn1', 'awning', { kick: 13.2, pose: () => ({ p: cloth, q: turned }) }, (B) => canvas(B, { w: 3.2, l: 3, sag: 0.16, mat: 'awning', side: 'awningB' })); K.peach(W(-10.6, 0.7, 3.5), true); player('bass', W(-6.8, 0, 5.7), C.yaw + 2.6); for (let i = 0; i < 3; i++) K.peach(W(-4 - i * 2.1, 0.7, 3.5));
    avenue([{ dir: -1, v: 7, at: [0, 4], len: 8.5, kind: 'bus' }, { dir: 1, v: 11, at: [1, 3], kind: 'cab' }, { dir: -1, v: 11, at: [2.5], kind: 'cab' }, { dir: 1, v: 11, at: [0.5, 5], kind: 'cab' }], 1);
    return { list, cloth, half, isle };
  });

  // 5. Signs to walk on, red then blue, a bar each -------------------------------------------------------------------------
  K.zone('neon', 'Walk, Don\'t Walk', () => {
    K.court(8, 8, { ...WALK, more: 5 }); const w = 5.6, LEN = 6, tiles = [], hold = 1.4, legs = [];
    const lit = (c) => (t) => mod(t - c * BAR, 2 * BAR) < BAR + hold; // each colour stays a little after the other has come on
    const run = (n, first, side = () => 0) => { const o = C.spot(), yaw = C.yaw, fr = K.lay(C.go([[n * LEN, 0, 0]], { gap: LEN / 3 }), w, 'n'); legs.push(fr);
      barrier(K, `kerb${first}`, o(-w / 2 - 0.2, 0, -0.14), o(w / 2 + 0.2, 0, -0.14), (t) => { const u = mod(t - first * BAR + 0.2, 2 * BAR); return Math.min(u * 5, (BAR - 0.3 - u) * 4); }, { h: 0.45, mat: 'gate' }); // holds you at the kerb while the first sign is dark, or about to be
      for (let i = 0; i < n; i++) { const c = (first + i) % 2, x = side(i), p = o(x, 0, (i + 0.5) * LEN); tiles.push({ p, yaw, c, lit: lit(c), x }); const left = (t) => { const u = mod(t - c * BAR, 2 * BAR); return u < 0.9; }; // step on as it comes on
        K.way(o(i ? side(i - 1) : 0, 0, i * LEN - 1.4), 5, { stay: 9, r: 0.7, wait: left }); K.way(p, 5.4, { r: 1 }); K.peach(add(p, [0, 0.75, 0])); if (i % 2) K.peach(add(add(p, o.r, 1.4), [0, 0.75, 0])); }
      return fr; };
    run(4, 0); K.way(C.at(0, 0, 0.6), 4, { r: 0.6 }); const c1 = corner(K, 6, 1, { ...WALK, walls: STONE }); K.flag(c1.mid, C.yaw, 2.8, 2.8, 5); run(5, 1, (i) => [0, 1.1, 0, -1.1, 0][i]); K.way(C.at(0, 0, 0.6), 4, { r: 0.6 }); const c2 = corner(K, 6, -1, { ...WALK, walls: STONE });
    player('sax', c1.W(-1.9, 0, 4.9), C.yaw + 2); const list = lamps(K, 'neon', tiles, { make: (B, q) => { slab(B, framesFrom([[0, 0, LEN / 2 - 0.06], [0, 0, -LEN / 2 + 0.06]]), { w, mat: q.c ? 'neonB' : 'neonA', side: 'sign', edge: 'sign', thick: 0.45, border: 0.22, lip: 0.05 }); for (const k of [-1, 1]) kerb(B, framesFrom([[k * (w / 2 - 0.1), 0, LEN / 2 - 0.1], [k * (w / 2 - 0.1), 0, -LEN / 2 + 0.1]]), 0, { h: 0.22, t: 0.2, mat: 'sign' }); for (const o of B.parts) o.skip = true; } });
    return { list, legs, w, LEN, c1, c2 };
  });

  // 6. On the roof of the uptown local -------------------------------------------------------------------------------------
  K.zone('train', 'Uptown Local', () => {
    const PLAT = { mat: 'plat', side: 'stone', edge: 'yellow', thick: 1, border: 0.5 }, from = K.lay(C.go([[11, 0, 0]], { gap: 5.5 }), 9, 'a'); slab(K.Z, from, { w: 9, ...PLAT }); K.rails(from, 9, STONE); K.flagOn(from, 4, 4, 3.6, 6); K.way(onPath(from, 7), 5); 
    const w = 4.8, TR = 3, tr0 = C.spot(), fr = K.lay(C.go([[44, 0, 0.4], [44, -90, 0], [56, 0, -0.4]], { gap: 0.8, soft: 14 }), w, 'n'), LEN = 6, line = trains(K, 'car', fr, { n: TR, cars: 3, len: LEN, hold: 4, run: 13, rest: 4, back: 3, soft: 0.25, make: (B, c) => { const F = framesFrom([[0, 0, LEN / 2], [0, 0, -LEN / 2]]); slab(B, F, { w, mat: 'car', side: 'carSide', edge: 'car', thick: 0.5, border: 0.1 }); for (const k of [-1, 1]) kerb(B, F, k * (w / 2 - 0.1), { h: 0.5, t: 0.2, mat: 'carSide' }); // a sill on each roof to sit against while it pulls away: a slope from behind, a step in front
        const z = 0.4; if (c < 2) B.patch({ mat: 'car', rows: 1, cols: 1, at: (i, j) => [(j - 0.5) * (w - 0.4), i * 0.3, z + 1.1 - i * 1.1], out: [0, 1, 0.3] }); if (c < 2) B.patch({ mat: 'carSide', rows: 1, cols: 1, at: (i, j) => [(j - 0.5) * (w - 0.4), (1 - i) * 0.3, z], out: [0, 0, -1] }); for (const o of B.parts) o.skip = true; } });
    const L = fr.at(-1).s, gantries = [[32, 1], [98, -1], [114, 1]].filter(([s]) => s < L - 20).map(([s, side], i) => { const f = frameAt(fr, s), a = onPath(fr, s, side * (w / 2 + 1)), b = onPath(fr, s, side * 0.15); const mid = add(add([0, 0, 0], a, 0.5), b, 0.5), d = add(sub(b, a), [0, 0, 0], 0).map((v) => v / 2); K.moving(`signal${i}`, 'signal', { bounce: 0.05, pose: () => ({ p: add(mid, [0, 0.42, 0]), q: STILL }) }, (B) => { kerb(B, framesFrom([d.map((v) => -v), d]), 0, { h: 0.9, t: 0.4, mat: 'signal' }); for (const o of B.parts) o.skip = true; }); void f; return { s, side, i, p: mid }; });
    barrier(K, 'gate0', tr0(-4.2, 0, -0.14), tr0(4.2, 0, -0.14), (t) => { let k = 0; for (let i = 0; i < TR; i++) { const d = line.where(i, t).dock; if (d) k = Math.max(k, Math.min((4 - d) * 4, d * 4)); } return k; }, { h: 0.5, mat: 'gate' }); // signal arms, hanging over half of the roof
    // get on when a train has just come in, and stay by the sill of the middle car
    const S = (t) => { let best = null; for (let i = 0; i < TR; i++) { const q = line.where(i, t); if (q.under === undefined) best = !best || q.S < best.S ? q : best; } return best; }, mine = (t, b) => { let m = null; const s = b ? near(fr, b.p) : 0; for (let i = 0; i < TR; i++) { const q = line.where(i, t); if (q.under === undefined && s > q.S - 2 && s < q.S + line.whole + 2) m = q; } return m ?? S(t); };
    K.way(tr0(0, 0, -1.4), 4, { stay: 16, r: 0.5, wait: (t) => { const q = S(t); return !!q && q.dock > 1.6; } });
    const seat = LEN + 0.12 + LEN / 2 + 0.55, dodge = (s) => { const g = gantries.find((q) => q.s > s - 1.2 && q.s < s + 13); return g ? -g.side * 1.35 : 0; };
    K.way(onPath(fr, seat), 6.5, { stay: 22, r: 0.4, move: (t, b) => { const q = mine(t, b), s = (q?.S ?? 0) + seat; return onPath(fr, Math.min(L - 1, s), dodge(s)); }, with: (t, b) => { const q = mine(t, b), q1 = mine(t + 0.02, b); if (!q || !q1) return [0, 0, 0]; const v = clamp((q1.S - q.S) / 0.02, 0, 20), f = frameAt(fr, q.S + seat); return f.f.map((k) => k * v); }, wait: (t, g) => { const q = mine(t, g.ball); return !!q && q.done !== undefined; } });
    for (let i = 0; i < 11; i++) K.peach(at(fr, 27 + i * 9.2, i % 2 ? 1.2 : -1.2, 0.8));
    const o = C.spot(), to = K.lay(C.go([[16, 0, 0]], { gap: 4 }), 9, 'a'); slab(K.Z, to, { w: 9, ...PLAT }); K.rails(to, 9, STONE); K.way(o(0, 0, 3), 5); K.flagOn(to, 9, 4, 4, 4); K.peach(o(3.4, 0.7, 13.8), true); K.wall(o(1.4, 0, 12), o(4.4, 0, 12), STONE);
    return { fr, L, line, gantries, w, from, to, LEN };
  });

  // 7. Moving stairs, not all of them moving your way ---------------------------------------------------------------------
  K.zone('stairs', 'Moving Stairs', () => {
    const w = 3, list = []; C.yaw = Math.round(C.yaw / (Math.PI / 2)) * (Math.PI / 2); const c = corner(K, 9, 1, { mat: 'plat', side: 'stone', edge: 'yellow', walls: STONE }); void c;
    const make = (B, deep) => { const F = framesFrom([[0, 0, deep / 2 + 0.02], [0, 0, -deep / 2 - 0.02]]); slab(B, F, { w: w - 0.1, mat: 'step', side: 'stepSide', edge: 'step', thick: 0.9, border: 0.1, lip: 0.05 }); for (const o of B.parts) o.skip = true; };
    const flight = (len, rise, lanes) => { const W = C.spot(), a = W(0, 0, 0), b = W(0, rise, len), n = lanes.length, k = list.length, fr = K.lay(framesFrom([a, W(0, 0, 1.6), W(0, rise, len - 1.6), b]), w * n, 'c');
      lanes.forEach((v, i) => { const x = (i - (n - 1) / 2) * (w + 0.3), e = escalator(K, `esc${k}_${i}_`, W(x, 0, 0), W(x, rise, len), { w, v, make }); list.push({ ...e, x, k, up: v > 0 }); });
      for (let i = 0; i <= n; i++) { const x = (i - n / 2) * (w + 0.3), F = framesFrom([W(x, 0, -0.4), W(x, 0, 1.6), W(x, rise, len - 1.6), W(x, rise, len + 0.4)]); kerb(K.Z, F, 0, { h: 0.95, t: 0.26, mat: 'chrome' }); } C.p = b; return { W, len, rise, fr }; };
    road([[4, 0, 0]], 9, WALK); const f1 = flight(17, 5, [2, -2]), x1 = -1.65; K.way(f1.W(x1, 0, -1), 4, { r: 0.5 }); for (let d = 2; d < 17; d += 3) K.way(f1.W(x1, 0, d), 5); for (let i = 0; i < 4; i++) K.peach(f1.W(x1, 0.9 + 5 * smooth(clamp((3.4 + i * 3.2 - 1.6) / 13.8, 0, 1)) + 0.2, 3.4 + i * 3.2)); for (let i = 0; i < 4; i++) K.peach(f1.W(-x1, 1.1 + 5 * clamp((3.4 + i * 3.2 - 1.6) / 13.8, 0, 1), 3.4 + i * 3.2));
    const mid = road([[8, 0, 0]], 9, WALK); K.rails(mid, 9, STONE); K.flagOn(mid, 4, 4, 3.6, 4); K.way(onPath(mid, 2), 5);
    const f2 = flight(17, 5, [-2, 2, -2]), x2 = 0; K.way(f2.W(x2, 0, -1), 4, { r: 0.5 }); for (let d = 2; d < 17; d += 3) K.way(f2.W(x2, 0, d), 5); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) K.peach(f2.W(k * 3.3, 1.1 + 5 * clamp((3.4 + i * 3.2 - 1.6) / 13.8, 0, 1), 3.4 + i * 3.2));
    const top = road([[6, 0, 0]], 11, WALK); K.rails(top, 11, STONE); K.way(onPath(top, 3), 5); return { list, w, f1, f2 };
  });

  // 8. The Grand Hotel: in through the revolving door, up in the lift that never stops -------------------------------------------
  K.zone('hotel', 'The Grand Hotel', () => {
    const TILE = { mat: 'marble', side: 'stone', edge: 'brass', thick: 1, border: 0.3 }, doors = []; const door = (off, dir) => { const W = C.spot(), R = 2.9, fr = K.lay(C.go([[2 * R + 1, 0, 0]], { gap: R / 2 }), 6, 'b'); slab(K.Z, fr, { w: 2 * R + 1.6, ...TILE }); const c = W(0, 0, R + 0.5), d = revolving(K, `door${doors.length}`, c, C.yaw, { R, P: BAR, move: 0.7, off, dir, opts: { kick: 0 } }); doors.push({ ...d, W, yaw: C.yaw });
      K.rails(fr, 2 * R + 1.6, { h: 0.5, t: 0.2, mat: 'panel' }); for (const k of [-1, 1]) K.wall(W(k * (R - 0.2), 0, R + 0.5), W(k * (R + 0.8), 0, R + 0.5), { h: 2.4, t: 0.3, mat: 'panel' });
      // walk into the open quarter just after it has come round, and go with it, half a turn, to the other side
      const open = (t) => { const u = mod(t + off, BAR); return u > 0.65 && u < 1.0; }; K.way(W(0, 0, -0.9), 3.4, { stay: 12, r: 0.4, wait: open });
      K.way(c, 3.6, { stay: 10, r: 0.1, move: (t, b) => { const z = b ? sub(b.p, c) : [0, 0, 0], a = W.f, rr = W.r, q = z[0] * a[0] + z[2] * a[2], x = z[0] * rr[0] + z[2] * rr[2], n = Math.atan2(x, -q); void n; const w = d.ang(t) + Math.PI / 4, best = [0, 1, 2, 3].map((k) => w + (k * Math.PI) / 2).map((g) => [-Math.sin(g), -Math.cos(g)]).map(([s, cc]) => [s, -cc]).sort((g, h) => Math.hypot(g[0] * 1.7 - x, g[1] * 1.7 - q) - Math.hypot(h[0] * 1.7 - x, h[1] * 1.7 - q))[0]; if (q > 1.3 && Math.abs(x) < 1.6) return add(add(c, a, 4.2), rr, 0); return add(add(c, a, best[1] * 1.7), rr, best[0] * 1.7); }, wait: (t, g) => { const z = sub(g.ball.p, c); return z[0] * W.f[0] + z[2] * W.f[2] > R - 0.2; } }); K.way(W(0, 0, 2 * R + 1.4), 4); return d; };
    K.rails(K.court(9, 8, { ...TILE, more: 6 }), 9, { h: 0.5, t: 0.3, mat: 'panel' }); door(0, 1);
    const lob = C.spot(), hall = K.lay(C.go([[14, 0, 0]], { gap: 3.5 }), 13, 'a'); slab(K.Z, hall, { w: 13, ...TILE }); for (const k of [-1, 1]) { K.wall(lob(k * 6.3, 0, 0), lob(k * 6.3, 0, 14), { h: 0.7, t: 0.4, mat: 'panel' }); K.wall(lob(k * 3.6, 0, 0.2), lob(k * 6.5, 0, 0.2), { h: 2.4, t: 0.4, mat: 'panel' }); K.wall(lob(k * 2.2, 0, 13.8), lob(k * 6.5, 0, 13.8), { h: 2.4, t: 0.4, mat: 'panel' }); }
    const desk = lob(-4.3, 0, 7), pillars = [[2.6, 4], [2.6, 10], [-2.6, 4], [-2.6, 10]].map(([x, d]) => { const p = lob(x, 0, d); lathe(K.Z, { mat: 'pillar', at: p, segs: 16, profile: [[0.62, 0], [0.62, 0.25], [0.46, 0.35], [0.46, 4.4], [0.62, 4.6]] }); return p; }); for (let i = 0; i < 4; i++) { K.peach(lob(4.4, 0.7, 2.5 + i * 3)); K.peach(lob(-4.4, 0.7, 2.5 + i * 3)); } K.way(lob(0, 0, 4), 5); K.flag(lob(0, 0, 7), C.yaw, 6, 3, 6); K.way(lob(0, 0, 10), 5);
    player('drums', lob(4.7, 0, 12), C.yaw + 2.6);
    // the lift
    const W = C.spot(), size = 4, rise = 13, v = 2, apart = 4, c = W(0, 0, size / 2 + 0.05), lift = paternoster(K, 'lift', c, C.yaw, { size, rise, v, apart, over: 4.6, make: (B) => { slab(B, framesFrom([[0, 0, size / 2], [0, 0, -size / 2]]), { w: size, mat: 'carpet', side: 'brass', edge: 'brass', thick: 0.3, border: 0.14, lip: 0.08 }); for (const o of B.parts) o.skip = true; } });
    const wallH = rise + 6.4, pit = 6; for (const k of [-1, 1]) K.wall(W(k * (size / 2 + 0.2), -pit, 0), W(k * (size / 2 + 0.2), -pit, size + 0.1), { h: wallH + pit - 1, t: 0.3, mat: 'shaft' }); K.wall(W(-size / 2 - 0.2, -pit, size + 0.24), W(size / 2 + 0.2, -pit, size + 0.24), { h: rise + pit - 0.06, t: 0.26, mat: 'shaft' }); K.wall(W(-size / 2 - 0.2, -pit, -0.12), W(size / 2 + 0.2, -pit, -0.12), { h: pit - 0.02, t: 0.22, mat: 'shaft' }); K.wall(W(-size / 2 - 0.2, 3.4, -0.18), W(size / 2 + 0.2, 3.4, -0.18), { h: wallH - 4.4, t: 0.26, mat: 'shaft' });
    K.lay(framesFrom([W(0, 0, 0), W(0, 0, 2), ...Array.from({ length: 5 }, (_, i) => W(0, (rise * (i + 1)) / 6, 2 + (i + 1) * 0.02)), W(0, rise, 2.2), W(0, rise, size + 0.1)]), size, 'n');
    const floorAt = (t, y, d) => { for (let i = 0; i < lift.n; i++) { const h = lift.y(i, t); if (h > y - d && h < y + 0.02) return true; } return false; };
    K.way(W(0, 0, -1.1), 3, { stay: 9, r: 0.4, wait: (t) => floorAt(t + 0.7, -0.1, 1.4) }); K.way(c, 4.5, { stay: 12, r: 0.3, wait: (t, g) => g.ball.p[1] > c[1] + rise + 0.42 && g.ball.p[1] < c[1] + rise + 1.4 }); C.p = W(0, rise, size + 0.1); K.way(C.at(0, 0, 2), 5);
    const up = C.spot(), land = K.lay(C.go([[7, 0, 0]], { gap: 3.5 }), 7, 'a'); slab(K.Z, land, { w: 7, mat: 'carpet', side: 'stone', edge: 'brass', thick: 1, border: 0.3 }); K.rails(land, 7, { h: 0.7, t: 0.3, mat: 'panel' });
    // one floor further, on the shelf behind the shaft: stay aboard a little longer
    const attic = W(0, rise + 3.2, size + 2.3); slab(K.Z, framesFrom([W(0, rise + 3.2, size + 0.15), W(0, rise + 3.2, size + 3.4)]), { w: 3.4, mat: 'carpet', side: 'stone', edge: 'brass', thick: 0.4, border: 0.2 }); K.peach(add(attic, [0, 0.75, 0]), true); for (let i = 0; i < 4; i++) K.peach(W(0, 2.4 + i * 3, 2));
    return { doors, lob, hall, pillars, desk, lift, c, W, up, attic, rise, size, land };
  });

  // 9. Down with the washing ---------------------------------------------------------------------------------------------------
  K.zone('chute', 'Laundry Chute', () => {
    K.rails(K.court(7, 7, { mat: 'marble', side: 'stone', edge: 'brass', more: 8 }), 7, { h: 0.5, t: 0.3, mat: 'panel' }); const W = 2.5, fr = K.lay(C.go([[5, 0, -0.2], [16, 0, -3.4], [16, 90, -1.6], [16, 0, -2.4], [16, -90, -1.6], [16, 0, -2.4], [16, -90, -1], [16, 0, -1.4], [16, 90, -0.6], [7, 0, 0]], { soft: 7, gap: 0.7, lean: 2.2, most: 0.6 }), 5, 'd'), L = fr.at(-1).s, rise = (u, s) => 2.3 * Math.abs(u) ** 2.5 * smooth(s / 4) * smooth((L - s) / 4);
    ribbon(K.Z, fr, { W, mat: 'linen', rise, cols: 18, map: (u, s) => [u * 2, s / 2.4], rim: 'brass', skin: 'duct', thick: 0.22 }); K.boost(fr, 8, 1.6); K.along(fr, 1, L - 1, 3, 13); for (let i = 0; i < 16; i++) { const s = 12 + i * ((L - 20) / 15), x = 1.5 * Math.sin(i * 1.1), k = Math.abs(x / W); K.peach(add(onPath(fr, s, x), frameAt(fr, s).u, rise(k, s) + 0.72)); }
    const o = C.spot(), basket = road([[13, 0, 0]], 9, { mat: 'linen', side: 'wicker', edge: 'wicker', thick: 1.2 }); K.rails(basket, 9, { h: 0.9, t: 0.5, mat: 'wicker' }); for (const k of [-1, 1]) K.wall(o(k * 2.6, 0, 12.7), o(k * 4.5, 0, 12.7), { h: 0.9, t: 0.5, mat: 'wicker' }); K.way(o(0, 0, 4), 7); K.flag(o(0, 0, 7), C.yaw, 4, 3, 5); K.way(o(0, 0, 10), 4); return { fr, L, W, rise, o };
  });

  // 10. Records that turn themselves over ------------------------------------------------------------------------------------
  K.zone('flip', 'The Flip Side', () => {
    const c1 = corner(K, 7, 1, { ...ROOF, walls: STONE }); K.way(C.at(0, 0, -1), 4); const R = 3.5, step = 2 * R + 0.35, P = 3 * BAR, discs = [], move = 0.55; // the turning runs along the line, two beats to a record, and whoever sets off behind it can follow it to the end
    const chain = (n, k0) => { const W = C.spot(), yaw = C.yaw, fr = K.lay(framesFrom([W(0, 0, 0), ...Array.from({ length: n }, (_, i) => W(0, 0, R + 0.2 + i * step)), W(0, 0, n * step + 0.1)]), 2 * R, 'n');
      for (let i = 0; i < n; i++) { const c = W(0, 0, R + 0.2 + i * step), off = (k0 + i) * 2 * BEAT, k = discs.length, n0 = (t) => steps(t, P, move, -off), turn = 0.3, low = add(c, [0, -0.2, 0]), q0 = quatAxis(0, 1, 0, yaw);
        K.moving(`disc${k}`, 'disc', { grip: 0.7, bounce: 0.1, pose: (t) => ({ p: low, q: quatMul(q0, quatMul(quatAxis(1, 0, 0, -Math.PI * n0(t)), quatAxis(0, 1, 0, (Math.floor(n0(t)) % 2 ? -1 : 1) * turn * t))) }) }, (B) => { for (const s of [1, -1]) lathe(B, { mat: s > 0 ? 'vinyl' : 'vinylB', segs: 48, out: [0, s, 0], profile: [[0.001, 0.06 * s], [1.2, 0.07 * s], [2.4, 0.13 * s], [R, 0.26 * s]] }); lathe(B, { mat: 'vinylRim', segs: 48, profile: [[R, 0.26], [R + 0.05, 0], [R, -0.26]] }); for (const o of B.parts) o.skip = true; });
        const safe = (t, need) => { const u = mod(t - off, P); return u > move * 0.9 && u < P - need; }; discs.push({ c, k, off, n0, safe });
        if (!i) K.way(W(0, 0, -1.7), 5, { stay: 9, r: 0.8, wait: (t) => safe(t, 3.4) }); K.way(c, 6.4, { stay: 9, r: 1.1, wait: (t) => i === n - 1 || discs[k + 1].safe(t + 0.5, 1.7) }); for (let j = 0; j < 3; j++) K.peach(add(c, [1.7 * Math.cos(j * 2.1 + i), 0.85, 1.7 * Math.sin(j * 2.1 + i)])); }
      C.p = W(0, 0, n * step - 0.06); return fr; };
    chain(4, 0); K.way(C.at(0, 0, 1), 5); const c2 = corner(K, 7, -1, { ...ROOF, walls: STONE }); K.flag(c2.mid, C.yaw, 3, 3, 5); chain(5, 0); return { discs, R, P, move, c1, c2 };
  });

  // 11. Five drums and a cymbal. The skins throw you a metre up for every two they carry you -------------------------------------
  K.zone('drums', 'Drum Solo', () => {
    K.rails(K.court(8, 8, { ...ROOF, more: 6 }), 8, STONE); const W = C.spot(), G = 22, air = 3 * BEAT, up = (G * air) / 2, kit = [[0, -0.7, 3.5, 3.1], [-1.9, 0.4, 9.8, 3.1], [1.3, 1.5, 15.7, 3.1], [-1.7, 2.6, 21.7, 3.1], [1.5, 3.7, 27.6, 3.1], [0, 4.8, 33.9, 3.2]], spots = kit.map(([x, y, d, r], i) => { const p = W(x, y, d); K.moving(`drum${i}`, 'drum', { kick: up, pose: () => ({ p, q: STILL }) }, (B) => { lathe(B, { mat: 'skin', segs: 36, out: [0, 1, 0], profile: [[0.001, -0.1], [r * 0.6, -0.06], [r - 0.1, 0]] }); for (const o of B.parts) o.skip = true; }); lathe(K.Z, { mat: 'chrome', at: p, segs: 36, out: [0, 1, 0], profile: [[r - 0.1, 0], [r, 0.02], [r + 0.12, -0.05]] }); lathe(K.Z, { mat: 'shell', at: p, segs: 36, profile: [[r + 0.12, -0.05], [r + 0.04, -0.3], [r * 0.82, -1.7]] }); return { p, r, i }; });
    K.lay(framesFrom([W(0, 0, 0), ...spots.map((q) => q.p), W(0, 4.8, 38.4)]), 5, 'n'); K.way(W(0, 0, -1), 4); spots.forEach((q, i) => { K.way(q.p, 7, { hop: `drum${i}`, stay: 6, r: 0.5 }); K.peach(add(q.p, [0, 4.2, 0])); K.peach(add(q.p, [0, 1.6, 0])); if (i) K.peach(add(add(add([0, 0, 0], spots[i - 1].p, 0.5), q.p, 0.5), [0, 5.6, 0])); });
    // a net, for anybody who misses the beat
    const nets = []; for (let i = 0; i < 6; i++) { const [, y, d] = kit[i], p = W(0, y - 2.5, d + (i ? 0 : 0.3)); nets.push(p); K.moving(`net${i}`, 'net', { kick: 16, pose: () => ({ p, q: quatAxis(0, 1, 0, C.yaw) }) }, (B) => canvas(B, { w: 20, l: 6.4, sag: 0, mat: 'net', side: 'net', high: 3 })); } // a trough, higher at the sides
    const cym = W(-7.9, 3.7, 18.4); K.moving('crash', 'crash', { kick: 9, pose: (t) => ({ p: cym, q: quatAxis(1, 0, 0, 0.1 * Math.sin(t * Math.PI)) }) }, (B) => { lathe(B, { mat: 'cymbal', segs: 40, out: [0, 1, 0], profile: [[0.001, 0.5], [0.5, 0.42], [0.7, 0.2], [2.5, 0]] }); for (const o of B.parts) o.skip = true; });
    C.p = W(0, 4.9, 37.3); const end = K.lay(C.go([[7, 0, 0]], { gap: 3.5 }), 8, 'a'); slab(K.Z, end, { w: 8, ...ROOF }); K.rails(end, 8, STONE); K.way(onPath(end, 3), 5); return { spots, cym, W, nets };
  });

  // 12. A page of music, rolled out across the rooftops ------------------------------------------------------------------------
  K.zone('stave', 'Off the Page', () => {
    K.rails(K.court(8, 8, { ...ROOF, more: 6 }), 8, STONE); const gap = 0.95, fr = K.lay(C.go([[14, 0, -0.6], [46, 80, -3], [70, -160, -4.5], [64, 150, -4], [54, -110, -3], [34, 40, -2], [14, 0, -0.4]], { soft: 12, gap: 0.9, lean: 1.5, most: 0.3 }), 5.2, 'd'), L = fr.at(-1).s, page = stave(K.Z, fr, { gap, over: 1.15, curl: 0.85, mat: 'page', back: 'pageB', rim: 'brass' }), lanes = page.grooves;
    // notes sit in the grooves, on the beat: two grooves out of four are always clear
    const notes = [], tuneOf = [0, 3, 1, 2, 0, 2, 3, 1]; for (let s = 24, i = 0; s < L - 16; s += 11.5, i++) for (const l of i > 4 ? [tuneOf[i % 8], (tuneOf[i % 8] + 1 + (i % 2)) % 4] : [tuneOf[i % 8]]) { const p = onPath(fr, s, lanes[l], 0.32), f = frameAt(fr, s); notes.push({ p, l, s, i, f }); K.moving(`note${notes.length - 1}`, 'note', { kick: 3.4, bounce: 0.4, pose: () => ({ p, q: quatAxis(0, 1, 0, yawOf(f.f)) }) }, (B) => ball(B, { R: 0.36, mat: 'note' })); }
    const free = (s) => { const bad = notes.filter((n) => n.s > s - 1 && n.s < s + 7).map((n) => n.l); return lanes.findIndex((_, l) => !bad.includes(l)); }; let lane = 1; const line = []; for (let s = 1.5; s < L; s += 2.4) { const bad = notes.filter((n) => n.s > s - 1.2 && n.s < s + 8).map((n) => n.l); if (bad.includes(lane)) lane = [0, 1, 2, 3].filter((l) => !bad.includes(l)).sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane))[0]; line.push([s, lane]); K.way(onPath(fr, s, lanes[lane]), 8.6, { r: 1.4 }); } void free;
    for (let i = 0; i < 24; i++) { const s = 12 + i * ((L - 24) / 24), l = line.find(([q]) => q > s)?.[1] ?? 1; K.peach(at(fr, s, lanes[l], 0.95)); } K.peach(at(fr, L * 0.62, lanes[3], 0.9), true);
    for (const s of [9, L * 0.5 + 8]) K.boost(fr, s, 2.4); const mids = Math.floor(L * 0.5), rest = frameAt(fr, mids); K.flagOn(fr, mids, 2.6, 2, 6); void rest;
    return { fr, L, lanes, notes, page, gap };
  });

  // 13. A pair of shoes with nobody in them, out for a walk on the neck of a double bass ------------------------------------------
  K.zone('bass', 'Walking Bass', () => {
    C.yaw = Math.round(C.yaw / (Math.PI / 2)) * (Math.PI / 2); road([[5, 0, 0]], 8, ROOF); const q0 = corner(K, 8, -1, { ...ROOF, walls: STONE }); K.flag(q0.mid, C.yaw, 3.6, 3.6, 6); const W = 7.4, fr = K.lay(C.go([[8, 0, 0], [66, 0, 4.4], [8, 0, 0]], { soft: 8 }), W, 'a'), L = fr.at(-1).s; slab(K.Z, fr, { w: W, mat: 'neck', side: 'neckSide', edge: 'neckSide', thick: 0.9, border: 0.3 }); K.rails(fr, W, { h: 0.4, t: 0.26, mat: 'neckSide' });
    // each pair takes a step a beat, left and right in turn, and comes round again to the start
    const pairs = [], stride = 2.6, walk = (k, x, dir, from) => { const N = Math.floor((L - 12) / stride), T = 2 * BEAT, all = N / 2; for (const foot of [0, 1]) { const name = `shoe${k}_${foot}`, where = (t) => { const u = t / T + foot / 2 + from, n = Math.floor(u), f = clamp((u - n) * 2, 0, 1), s = mod(n + f, all) * 2 * stride + 6 + foot * 0.01, wrap = mod(n, all) + f > all - 1; return { s: dir > 0 ? s : L - s, lift: Math.sin(f * Math.PI) * 1.5 + (wrap ? Math.sin(f * Math.PI) * 14 : 0), f }; };
        K.moving(name, 'shoe', { kick: 3.2, bounce: 0.3, pose: (t) => { const q = where(t), f = frameAt(fr, clamp(q.s, 0, L)), p = add(onPath(fr, clamp(q.s, 0, L), x + (foot ? 0.62 : -0.62) * dir), [0, q.lift + 0.02, 0]); return { p, q: quatAxis(0, 1, 0, yawOf(f.f) + (dir < 0 ? Math.PI : 0)) }; } }, (B) => { kerb(B, framesFrom([[0, 0, 0.95], [0, 0, -1]]), 0, { h: 0.55, t: 0.86, mat: 'shoe' }); kerb(B, framesFrom([[0, 0, 0.95], [0, 0, 0.1]]), 0, { h: 1.1, t: 0.8, mat: 'shoe' }); for (const o of B.parts) o.skip = true; }); pairs.push({ name, k, foot, x, dir, where }); } };
    walk(0, -1.9, -1, 0); walk(1, 1.9, -1, 4); walk(2, -1.9, -1, 7); walk(3, 1.9, 1, 2); walk(4, 0, -1, 10.5);
    const dodge = (s) => (t, b) => { const me = b ? near(fr, b.p) : s, bad = [-2.7, 0, 2.7].map((x) => { let c = Math.abs(x) * 0.05; for (const q of pairs) { const tt = t + 0.35, w = q.where(tt), d = w.s - me; if (d > -1.5 && d < 7.5 && Math.abs(q.x + (q.foot ? 0.62 : -0.62) * q.dir - x) < 1.35) c += 8 - d; } return [c, x]; }).sort((a, c) => a[0] - c[0])[0]; return onPath(fr, s, bad[1]); }; for (let s = 2; s < L - 1; s += 3) K.way(onPath(fr, s), 7, s > 5 && s < L - 5 ? { r: 1.6, move: dodge(s) } : {});
    spread(fr, 8, 4.4, Math.floor((L - 14) / 4.4), (i) => [0, 2.6, 0, -2.6][i % 4]); return { fr, L, W, pairs, stride };
  });

  // 14. The second-best legs in the city ---------------------------------------------------------------------------------------
  K.zone('chorus', 'Chorus Line', () => {
    const c = corner(K, 8, 1, { mat: 'carpet', side: 'stone', edge: 'brass', walls: STONE }); K.flag(c.mid, C.yaw, 3.6, 3.6, 5); const W = 9, STAGE = { mat: 'stage', side: 'panel', edge: 'bulbs', thick: 1, border: 0.4 }, fr = road([[46, 0, 0]], W, STAGE), rows = []; K.rails(fr, W, { h: 0.4, t: 0.3, mat: 'panel' });
    for (let r = 0; r < 6; r++) { const s = 7 + r * 6.6, n = 5, legs = []; for (let i = 0; i < n; i++) { const x = (i - 2) * 1.72, off = r % 2 ? i * BEAT * 0.5 : r % 3 === 2 ? Math.abs(i - 2) * BEAT * 0.5 : 0, p = at(fr, s, x, 3.1), len = 2.85; legs.push({ x, ...kicker(K, `leg${r}_${i}`, 'leg', p, C.yaw, { P: BAR, off: -off, on: 0.9, len, high: 1.8, opts: { kick: 4 }, make: (B) => { lathe(B, { mat: 'leg', segs: 10, turn: ([a, y, b]) => [a, y, b], profile: [[0.001, 0.05], [0.3, 0], [0.26, -1.2], [0.2, -1.4], [0.22, -2.1], [0.13, -len + 0.3], [0.001, -len + 0.25]] }); kerb(B, framesFrom([[0, -len, 0.18], [0, -len, -0.42]]), 0, { h: 0.3, t: 0.3, mat: 'heel' }); for (const o of B.parts) o.skip = true; } }) }); } rows.push({ s, legs });
      // go under as the legs go up
      const lane = legs[r % 2 ? 1 : 2]; K.way(at(fr, s - 2.3, lane.x, 0), 5.5, { stay: 8, r: 0.5, wait: (t) => lane.clear(t + 0.62, 0.62) }); K.way(at(fr, s + 2.6, lane.x, 0), 7.5, { r: 1 }); for (let i = 0; i < 3; i++) K.peach(at(fr, s + 3.3, (i - 1) * 2.6)); }
    // the solo: a round of light that wanders across the boards, and goes with whoever stays in it
    const o = C.spot(), dance = K.lay(C.go([[18, 0, 0]], { gap: 4.5 }), 15, 'a'); slab(K.Z, dance, { w: 15, ...STAGE }); for (const k of [-1, 1]) K.wall(o(k * 7.3, 0, 0), o(k * 7.3, 0, 18), { h: 0.5, t: 0.3, mat: 'panel' }); for (const k of [-1, 1]) { K.wall(o(k * 4.5, 0, 0.15), o(k * 7.5, 0, 0.15), { h: 0.5, t: 0.3, mat: 'panel' }); K.wall(o(k * 3, 0, 17.85), o(k * 7.5, 0, 17.85), { h: 0.5, t: 0.3, mat: 'panel' }); }
    player('trumpet', o(6, 0, 15.8), C.yaw + 2.4); const spot = (u) => o(4.4 * Math.sin((u * TAU) / (8 * BAR)), 0, 9 + 5 * Math.sin((u * TAU) / (4 * BAR))), r = 2.4; K.way(o(0, 0, 3), 5); K.flag(o(0, 0, 9), C.yaw, 7, 1.4, 11); K.way(o(0, 0, 9), 5); K.way(o(0, 0, 16), 5); for (let i = 0; i < 8; i++) K.peach(add(spot(i * 2 + 1), [0, 0.7, 0]));
    return { fr, W, rows, dance, o, spot, r };
  });

  // 15. High steel: beams that turn a corner every two bars --------------------------------------------------------------------------
  K.zone('steel', 'High Steel', () => {
    const DECK = { h: 0.4, t: 0.14, mat: 'rail' }; { const fr = road([[7, 0, 0]], 7, { ...IRON, mat: 'plank' }, 'a', { gap: 7 }); K.rails(fr, 7, DECK); K.way(onPath(fr, 3.5), 5); } const list = [], half = 5.2, bw = 2.4, pads = [], beam = (B) => { const F = framesFrom([[0, 0, half], [0, 0, -half]]); slab(B, F, { w: bw, mat: 'beam', side: 'beamSide', edge: 'beam', thick: 0.5, border: 0.1, lip: 0.06 }); for (const k of [-1, 1]) kerb(B, F, k * (bw / 2 - 0.08), { h: 0.34, t: 0.16, mat: 'beam' }); const hub = 2.3; disc(B, { profile: [[0.001, 0.02], [hub, 0.02]], mat: 'beam', rim: 'beamSide', skin: 'beamSide', segs: 36, thick: 0.5 }); // a turntable in the middle, with a rim that is open where the beam runs on
      for (const k of [-1, 1]) { const a0 = Math.asin(bw / 2 / hub) + 0.06; kerb(B, framesFrom(Array.from({ length: 13 }, (_, i) => { const a = a0 + ((Math.PI - 2 * a0) * i) / 12; return [k * (hub - 0.1) * Math.sin(a), 0, (hub - 0.1) * Math.cos(a)]; })), 0, { h: 0.4, t: 0.16, mat: 'beam' }); } for (const o of B.parts) o.skip = true; };
    const fence = (fr, w, ends) => { for (const s of ends) for (const k of [-1, 1]) K.wall(onPath(fr, s, k * (w / 2 - 0.05)), onPath(fr, s, k * (bw / 2 + 0.12)), DECK); }; fence(K.track.at(-1).fr, 7, [6.86]);
    const hop = (turn, i) => { const W = C.spot(), c = W(0, 0, half + 0.15), yaw = C.yaw, sw = swivel(K, `beam${i}`, 'beam', c, yaw, { P: 4 * BAR / 2, move: 0.9, off: (i % 2) * BAR, dir: turn || 1, make: beam }); list.push({ ...sw, yaw, turn, half }); barrier(K, `bar${i}`, W(-bw / 2, 0, -0.14), W(bw / 2, 0, -0.14), (t) => 1.3 - 9 * Math.abs(Math.sin(sw.ang(t) - yaw)), { h: 0.4, mat: 'gate' });
      const end = turn ? W(-turn * (half + 0.15), 0.0, half + 0.15) : W(0, 0, 2 * half + 0.3), fr = K.lay(turn ? framesFrom([W(0, 0, 0), W(0, 0, half * 0.5), c, add(add([0, 0, 0], c, 0.5), end, 0.5), end]) : framesFrom([W(0, 0, 0), c, end]), bw, 'n');
      K.way(W(0, 0, -1.7), 4, { stay: 12, r: 0.8, wait: (t) => sw.rests(t, 0) > 1.9 }); if (turn) { K.way(c, 4.6, { stay: 12, r: 0.35, wait: (t, g) => { const u = sw.rests(t, 1), a = mod(sw.ang(t) - yaw, Math.PI); void g; return Math.abs(a - Math.PI / 2) < 0.03 && u > 1; } }); K.way(W(-turn * half * 0.8, 0, half + 0.15), 5, { r: 0.8 }); } else { K.way(c, 5, { stay: 14, r: 0.5, wait: (t) => sw.rests(t, 0) > 1.6 }); K.way(W(0, 0, 2 * half - 0.4), 5.6, { r: 0.8 }); }
      K.peach(add(c, [0, 0.8, 0])); for (const k of [0.35, 0.75]) K.peach(add(add(add([0, 0, 0], c, 1 - k), end, k), [0, 0.8, 0]));
      C.p = end; C.yaw += (turn * Math.PI) / 2; if (turn) void fr; const p = road([[5.6, 0, 0]], 4.6, { ...IRON, mat: 'plank' }); pads.push(p); K.rails(p, 4.6, DECK); fence(p, 4.6, i < 4 ? [0.14, 5.46] : [0.14]); K.way(onPath(p, 2.6), 4); return { c, W, end }; };
    hop(1, 0); hop(-1, 1); const h2 = hop(0, 2); K.flagOn(pads.at(-1), 2.6, 2.2, 2, 6); hop(1, 3); hop(-1, 4); const far = h2.W(half + 2.6, 0, half + 0.15); slab(K.Z, framesFrom([h2.W(half + 0.3, 0, half + 0.15), h2.W(half + 4, 0, half + 0.15)]), { w: 3.4, ...IRON, mat: 'plank' }); K.peach(add(far, [0, 0.75, 0]), true);
    return { list, pads, half, bw, far };
  });

  // 16. The brass section: up the valves, into the horn, and out across the city --------------------------------------------------------
  K.zone('brass', 'The Brass Section', () => {
    K.rails(K.court(8, 8, { ...ROOF, more: 6 }), 8, STONE); const W = C.spot(), n = 5, R = 2.1, stroke = 2.5, step = 2 * R + 0.25, spots = Array.from({ length: n }, (_, i) => W(0, 0.1 + i * (stroke - 0.05) - 0.12, R + 0.15 + i * step)), P = 3 * BAR; // at the top of its stroke each valve is level with the next one down at the bottom of its own
    const list = pistons(K, 'valve', spots, { P, move: 1.1, stroke, make: (B) => { lathe(B, { mat: 'pearl', segs: 32, out: [0, 1, 0], profile: [[0.001, -0.1], [R * 0.5, -0.07], [R - 0.25, 0.02]] }); lathe(B, { mat: 'brass', segs: 32, out: [0, 1, 0], profile: [[R - 0.25, 0.02], [R - 0.08, 0.12], [R, 0]] }); lathe(B, { mat: 'brass', segs: 32, profile: [[R, 0], [R, -0.8], [R * 0.6, -0.9], [R * 0.6, -4.2]] }); for (const d of [-1, 1]) webbing(B, (x, h, z) => [x * W.r[0] + d * z * W.f[0], h, x * W.r[2] + d * z * W.f[2]], (x) => Math.sqrt(R * R - x * x) - 0.03, () => R + 0.09, R - 0.02, { mat: 'brass', thick: 0.5 }); for (const k of [-1, 1]) kerb(B, framesFrom([-1, 0, 1].map((d) => { const x = k * (R - 0.1), z = d * (R + 0.08); return [x * W.r[0] + z * W.f[0], 0, x * W.r[2] + z * W.f[2]]; })), 0, { h: 0.42, t: 0.2, mat: 'brass' }); for (const o of B.parts) o.skip = true; } });
    barrier(K, 'bar9', W(-1.9, 0, -0.14), W(1.9, 0, -0.14), (t) => 1.2 - 6 * list[0].up(t), { h: 0.4, mat: 'gate' }); for (const k of [-1, 1]) K.wall(W(k * 1.9, 0, -0.14), W(k * 3.6, 0, -0.14), { h: 0.4, t: 0.16, mat: 'gate' });
    const topY = 0.1 + (n - 1) * (stroke - 0.05) - 0.12 + stroke, up = (i, t) => updown(t, P, 1.1, i % 2 ? P / 2 : 0); K.lay(framesFrom([W(0, 0, 0), ...spots, W(0, topY, n * step + 0.3)]), 2 * R, 'n');
    K.way(W(0, 0, -1.7), 4, { stay: 9, r: 0.8, wait: (t) => up(0, t) < 0.02 && up(0, t + 1.3) < 0.05 }); list.forEach((q, i) => { K.way(q.p, 4.4, { stay: 9, r: 0.5, wait: (t) => up(i, t) > 0.985 && up(i, t + 1) > 0.95 }); K.peach(add(q.p, [0, stroke + 0.9, 0])); });
    C.p = W(0, topY, n * step + 0.2); const lip = C.spot(), fr = K.lay(C.go([[13, 0, 0]], { gap: 1 }), 5, 'a'); slab(K.Z, fr, { w: 5, mat: 'floor', side: 'panel', edge: 'brass', thick: 0.6 }); K.rails(fr, 5, { h: 0.6, t: 0.3, mat: 'brass' }); K.way(lip(0, 0, 3), 5); K.flag(lip(0, 0, 3.4), C.yaw, 2.4, 2.4, 5);
    // the mouth of the horn, and where it sends you
    const T = 2.6, far = 46, high = 6, from = lip(0, 0, 10.4), to = lip(0, high, 10.4 + far), v = [0, 1, 2].map((i) => (i === 1 ? (high + 0.5 * 22 * T * T) / T : (to[i] - from[i]) / T)); K.flings.push({ p: from, r: 1.6, v, T, to }); K.way(from, 5);
    for (let i = 1; i < 8; i++) { const t = (T * i) / 8; K.peach([from[0] + v[0] * t, from[1] + v[1] * t - 11 * t * t + 0.5, from[2] + v[2] * t]); }
    K.lay(framesFrom([lip(0, 0, 13), ...Array.from({ length: 9 }, (_, i) => { const t = 0.3 + (T - 0.3) * (i / 8); return [from[0] + v[0] * t, from[1] + v[1] * t - 11 * t * t, from[2] + v[2] * t]; })]), 3, 'n');
    C.p = lip(0, high, 10.4 + far - 8); const pad = K.lay(C.go([[16, 0, 0]], { gap: 4 }), 14, 'a'); slab(K.Z, pad, { w: 14, ...ROOF }); K.rails(pad, 14, { h: 0.9, t: 0.4, mat: 'stone' }); K.way(to, 5, { stay: 9 }); return { list, spots, W, from, to, v, T, lip, topY, pad, R, stroke };
  });

  // 17. Round and round the tallest thing in town -------------------------------------------------------------------------------------
  K.zone('tower', 'Tall Order', () => {
    K.court(8, 8, { ...ROOF, more: 6 }); const w = 5.4, LEDGE = { mat: 'ledge', side: 'stone', edge: 'stone', thick: 0.8, border: 0.35 }, side = 21, sides = [], shutters = [], vents = [], gaps = [], o = C.spot(), core = o(w / 2 + side / 2, 0, w / 2 + side / 2 + 0); K.way(C.at(0, 0, 0), 5); corner(K, w, 1, { ...LEDGE, walls: STONE });
    // half a side to the corner, then four and a bit round it, the tower always on the right
    const make = (len, rise, what, i) => { const a = C.spot(), fr = K.lay(C.go(what === 'cradle' ? [[1.5, 0, 0], [len * 0.3 - 3, 0, rise / 2], [len * 0.42 + 3, 0, 0], [len * 0.28 - 3, 0, rise / 2], [1.5, 0, 0]] : [[2, 0, 0], [len - 4, 0, rise], [2, 0, 0]], { soft: what === 'cradle' ? 1.6 : 3, gap: 0.8 }), w, 'a'), L = fr.at(-1).s; sides.push({ fr, L, what }); const wall = { h: 0.45, t: 0.3, mat: 'stone' };
      if (what === 'cradle') { const s0 = L * 0.3, s1 = L * 0.72; for (const [u, v] of [[0, s0], [s1, L]]) slab(K.Z, stretch(fr, u, v).map((f) => ({ ...f, s: f.s - u })), { w, ...LEDGE }); const P = 2 * BAR, mid = (s0 + s1) / 2, reach = (s1 - s0) / 2 - 2.15, k = (t) => updown(t, 12 * BEAT, 1.4), pos = (t) => mid - reach + 2 * reach * k(t), f = frameAt(fr, mid); K.moving(`cradle${gaps.length}`, 'cradle', { grip: 0.9, pose: (t) => ({ p: onPath(fr, pos(t)), q: quatAxis(0, 1, 0, yawOf(f.f)) }) }, (B) => { const F = framesFrom([[0, 0, 2.1], [0, -0.05, 1.7], [0, -0.16, 1.1], [0, -0.16, -1.1], [0, -0.05, -1.7], [0, 0, -2.1]]); slab(B, F, { w: 3.8, mat: 'plank', side: 'steel', edge: 'steel', thick: 0.3, border: 0.12 }); for (const q of [-1, 1]) kerb(B, F, q * 1.85, { h: 0.5, t: 0.12, mat: 'rail' }); }); gaps.push({ fr, s0, s1, pos, P, mid }); for (const [u, v] of [[0, s0], [s1, L]]) K.rails(stretch(fr, u, v), w, wall);
        K.way(onPath(fr, 2), 5); K.way(onPath(fr, s0 - 1), 4, { stay: 12, r: 0.5, wait: (t) => k(t) < 0.02 && k(t + 1) < 0.1 }); K.way(onPath(fr, mid), 5, { stay: 12, r: 0.3, move: (t) => onPath(fr, pos(t)), with: (t) => { const v = (pos(t + 0.02) - pos(t)) / 0.02; return f.f.map((q) => q * v); }, wait: (t) => k(t) > 0.97 }); K.way(onPath(fr, s1 + 1.4), 5); K.way(onPath(fr, L - 1), 5); for (let j = 0; j < 3; j++) K.peach(at(fr, mid - 3 + j * 3, 0, 0.9)); return; }
      slab(K.Z, fr, { w, ...LEDGE }); K.rails(fr, w, wall);
      if (what === 'shutters') { const spots = [0.28, 0.52, 0.76].map((k, j) => ({ s: L * k, j })); for (const { s, j } of spots) { const q = arm(K, `shut${shutters.length}`, 'shutter', fr, s, { side: 1, x: w / 2 + 0.1, y: 0.5, up: 0.25, P: 2 * BAR, on: 1.1, off: j * 3 * BEAT, opts: { kick: 3 }, make: (B, k) => { kerb(B, framesFrom([[k * 0.05, -0.4, 0], [k * -3.3, -0.4, 0]]), 0, { h: 1.8, t: 0.16, mat: 'shutter' }); } }); shutters.push(q); }
        const close = (s) => shutters.filter((q) => q.fr === fr || true).slice(-3).find((q) => s > q.s - 4.6 && s < q.s - 1.4); for (let s = 1.5; s < L - 0.5; s += 2.2) { const q = close(s); K.way(onPath(fr, s, -1.6), 5.6, q ? { stay: 8, wait: (t) => q.clear(t + 0.15, 0.7) } : {}); } spread(fr, 3, 3, Math.floor((L - 4) / 3), (j) => (j % 2 ? 1.2 : -1.5)); }
      else { const n = 2; for (let j = 0; j < n; j++) { const s = L * (0.34 + 0.36 * j), rowOf = [-1.55, 0, 1.55], open = j % 3; rowOf.forEach((x, l) => { const f = frameAt(fr, s), q = { fr, s, p: onPath(fr, s, x), u: [0, 1, 0], f: f.f, r: 0.72, h: 3, P: 2 * BAR, on: 0.9, warn: 0.6, off: -((l + open) % 3) * ((2 * BAR) / 3), x, l }; vents.push(q); K.flames.push(q); }); }
        const lit = (q, t) => mod(t + q.off, q.P) < q.on, fine = (s, t) => { const near = vents.filter((q) => q.fr === fr && Math.abs(q.s - s) < 0.1); return near.map((q) => { let d = 0; while (d < 3 && !lit(q, t + d)) d += 0.1; return { x: q.x, d }; }).sort((a, b) => b.d - a.d)[0]; };
        for (let j = 0; j < n; j++) { const s = L * (0.34 + 0.36 * j); K.way(onPath(fr, s - 2.5), 5, { stay: 8, r: 0.9, move: (t) => onPath(fr, s - 2.5, fine(s, t).x), wait: (t, g) => { const q = fine(s, t + 0.1), x = dotR(fr, s, g.ball.p); return q.d > 0.7 && Math.abs(x - q.x) < 0.75; } }); K.way(onPath(fr, s + 1.5), 6.5, { r: 0.9, move: (t, b) => onPath(fr, s + 1.5, b ? clamp(dotR(fr, s, b.p), -1.6, 1.6) : 0) }); } spread(fr, 2.5, 3.2, Math.floor((L - 4) / 3.2), (j) => [0, 1.5, -1.5][j % 3]); }
      void a; void i; };
    const turn = (flag) => { const c = corner(K, w, -1, { ...LEDGE, walls: STONE }); if (flag) K.flag(c.mid, C.yaw, 2.4, 2.4, 4); };
    make(side / 2 + 2, 1.6, 'vents', 0); turn(); make(side, 3.8, 'shutters', 1); turn(true); make(side, 3.8, 'vents', 2); turn(); make(side, 1.6, 'cradle', 3); turn(true); make(side, 3.8, 'shutters', 4); turn(); make(side + 5, 1.8, 'cradle', 5);
    return { sides, shutters, vents, gaps, w, side, core };
  });

  // 18. The set begins at midnight ----------------------------------------------------------------------------------------------------------
  let goal;
  K.zone('club', 'The Midnight Set', () => {
    C.yaw = Math.round(C.yaw / (Math.PI / 2)) * (Math.PI / 2); K.court(9, 8, { mat: 'carpet', side: 'stone', edge: 'brass', more: 5 }); const W = 8, fr = road([[62, 0, 3]], W, { mat: 'keys', side: 'panel', edge: 'bulbs', thick: 0.8, border: 0.35, map: (u, s) => [u, s / 10.5] }, 'a', { soft: 10 }), L = fr.at(-1).s, hats = [], canes = []; K.rails(fr, W, { h: 0.45, t: 0.35, mat: 'brass' });
    // canes swung out from either side, on the off beat; spinning cymbals to slip between
    [[9, 1], [17, -1], [25, 1], [45, -1], [52, 1]].forEach(([s, side], i) => canes.push(arm(K, `cane${i}`, 'cane', fr, s, { side, x: W / 2 + 0.7, y: 0.45, up: 0.7, P: 2 * BAR, on: 1.2, off: i * BAR + BEAT, opts: { kick: 3 }, make: (B, k) => lathe(B, { mat: 'cane', segs: 10, turn: ([x, y, z]) => [-k * y, x, z], profile: [[0.26, -1.4], [0.26, W - 2.6], [0.001, W - 2.3]] }) })));
    for (const [i, s] of [32, 38].entries()) { const y = (t) => 0.32, x = (t) => 2.3 * Math.sin((t * TAU) / (4 * BAR) + i * Math.PI), f = frameAt(fr, s), c = onPath(fr, s); void y; hats.push({ s, x, i }); K.moving(`hat${i}`, 'hat', { kick: 4.5, pose: (t) => ({ p: add(add(c, f.r, x(t)), [0, 0.34, 0]), q: quatAxis(0, 1, 0, t * Math.PI) }) }, (B) => { lathe(B, { mat: 'cymbal', segs: 32, out: [0, 1, 0], profile: [[0.001, 0.5], [0.35, 0.4], [0.5, 0.2], [1.5, 0]] }); lathe(B, { mat: 'cymbal', segs: 32, profile: [[1.5, 0], [1.5, -0.12], [0.3, -0.2]] }); for (const o of B.parts) o.skip = true; }); }
    const calm = (s) => { const a = canes.find((q) => s > q.s - 3.9 && s < q.s - 1.1); return a ? { wait: (t) => a.clear(t + 0.15, 0.5) } : {}; }; for (let s = 2; s < L - 1; s += 2.4) { const h = hats.find((q) => s > q.s - 5 && s < q.s + 1.6); K.way(onPath(fr, s), 6.6, h ? { move: (t) => onPath(fr, s, h.x(t + 0.3) > 0 ? -2.7 : 2.7) } : calm(s)); } spread(fr, 6, 6, 9, (i) => [0, 2.2, 0, -2.2][i % 4]);
    const c = C.at(0, 0, 10.4); disc(K.Z, { at: c, mat: 'dance', profile: [[0.001, 0], [5, 0], [11, 0]], rim: 'brass', skin: 'panel', segs: 72, thick: 1.2 });
    const arc = framesFrom(Array.from({ length: 41 }, (_, i) => { const a = -0.62 + (i / 40) * (Math.PI + 1.24); return [c[0] + 10.7 * Math.cos(a), c[1], c[2] - 10.7 * Math.sin(a)]; }).filter((q, i, l) => { const d = Math.hypot(q[0] - C.p[0], q[2] - C.p[2]); void l; return d > 3.4; })); kerb(K.Z, arc, 0, { h: 0.8, t: 0.4, mat: 'brass' });
    goal = { p: add(c, [0, 0, -2]), r: 2.4 }; for (const k of [-1, 1]) K.wall([c[0] + k * 2.95, c[1], c[2] - 1.6], [c[0] + k * 2.95, c[1], c[2] - 2.4], { h: 2.2, t: 0.9, draw: false });
    for (const k of [-1, 1]) K.wall([c[0] + k * 3.3, c[1], c[2] - 2], [c[0] + k * 10.4, c[1], c[2] - 2], { h: 0.6, t: 0.4, mat: 'brass' }); K.way(add(c, [0, 0, 2]), 6); K.way(add(c, [0, 0, -5]), 6); K.lay(framesFrom([[...C.p], c]), 9, 'a'); for (let i = 0; i < 6; i++) K.peach(add(c, [7.4 * Math.cos(0.3 + i * 0.5) * (i % 2 ? 1 : 0.8), 0.7, 3 + Math.sin(i) * 2])); return { fr, W, canes, hats, c, arc };
  });

  C.yaw = Math.round(C.yaw / (TAU / 4)) * (TAU / 4);
  const level = K.finish({ start: { p: [0, 0, 2.5], yaw: 0 }, goal, timeLimit: 60, players }); level.parts = level.parts.filter((o) => !o.skip); return level;
}

// How far to the right of a path a point is, at distance s; and the distance along a path of the point nearest to p.
export const dotR = (fr, s, p) => { const f = frameAt(fr, s), q = onPath(fr, s); return (p[0] - q[0]) * f.r[0] + (p[1] - q[1]) * f.r[1] + (p[2] - q[2]) * f.r[2]; };
export const near = (fr, p) => { let s = 0, d = 1e9; for (const f of fr) { const e = (f.p[0] - p[0]) ** 2 + (f.p[1] - p[1]) ** 2 + (f.p[2] - p[2]) ** 2; if (e < d) { d = e; s = f.s; } } return s; };
export { onPath, ride };
