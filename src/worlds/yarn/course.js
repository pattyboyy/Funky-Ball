// World 3: "Loose Thread". An Arctic made of wool, felt and buttons, and a penguin whose scarf has caught on something.
// The course is laid out the way knitting is: a row out, a turn, a row back, each lower than the last. On the way it is
// unravelled, zipped, stitched, knotted, looped, pegged out, cut, measured and wound onto a reel. Pure data and geometry.
import { quatAxis, quatMul } from '../../physics.js';
import { add, sub, clamp, spline, framesFrom, onPath, slab, kerb, lathe, ribbon, smooth, yawOf } from '../../shapes.js';
import { Course } from '../../course.js';
import { TAU, STILL, mod, stretch, frameAt, disc, rods, loopFrames, band, button, zip, swing, stab, arm, tongue, convoy, swell, post, ball } from '../../pieces.js';

const FEEL = { knit: 'wool', knitB: 'wool', rib: 'wool', scarf: 'wool', quilt: 'wool', cable: 'wool', cardi: 'wool', loop: 'wool', cushion: 'felt', felt: 'felt', feltB: 'felt', cloth: 'felt', lane: 'felt', ice: 'ice', snow: 'snow', thread: 'thread', tooth: 'metal', tape: 'metal', button: 'button', wood: 'button', tray: 'wool' };
export const feel = (b) => FEEL[b.on] ?? 'wool';
export const ROW = 1.25, GLIDE = 0.34; // length of one row of the scarf; share of gravity a penguin feels once he believes he can fly

export function buildLevel() {
  const K = new Course({ p: [0, 0, 7] }), { C } = K;
  const at = (fr, s, x = 0, y = 0.7) => add(onPath(fr, s, x), [0, y, 0]), spread = (fr, from, gap, n, x, y) => { for (let i = 0; i < n; i++) K.peach(at(fr, from + i * gap, x(i), y)); };
  const PAD = { mat: 'felt', side: 'feltSide', edge: 'stitch', thick: 0.9, border: 0.42, lip: 0.2 }, HEM = { h: 0.42, t: 0.42, mat: 'hem' };
  // A hem on both sides that closes in on a doorway `slot` wide, over the last `d` metres of a path.
  const funnel = (fr, w, d, slot, o = HEM) => { const L = fr.at(-1).s; for (const k of [-1, 1]) K.wall(onPath(fr, L - d, k * (w / 2 - 0.2)), onPath(fr, L - 0.1, k * (slot / 2 + 0.2)), o); };

  // 1. Cast On: a knitted floe, an igloo, and a pompom to jump on it with ------------------------------
  K.zone('floe', 'Cast On', () => {
    const W = 15, fr = K.lay(C.go([[18, 0, 0]], { gap: 9 }), W, 'a'); slab(K.Z, fr, { w: W, ...PAD, mat: 'knit', side: 'ice', thick: 1.5, border: 0.6 });
    const post = { h: 0.55, t: 0.5, mat: 'hem' }, e = W / 2 - 0.25, P = (x, d) => [x, 0, 7 - d]; K.wall(P(-e, 0.25), P(e, 0.25), post); for (const k of [-1, 1]) { K.wall(P(k * e, 0), P(k * e, 18), post); K.wall(P(k * e, 17.75), P(k * 2.7, 17.75), post); }
    const igloo = [-4.6, 0, 2.2], R = 2.5, top = 2.05; lathe(K.Z, { mat: 'snow', at: igloo, segs: 32, profile: Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 1.06; return [R * Math.cos(a), top * (Math.sin(a) / Math.sin(1.06))]; }) }); lathe(K.Z, { mat: 'snow', at: igloo, segs: 32, out: [0, 1, 0], profile: [[R * Math.cos(1.06), top], [0.6, top + 0.02], [0.001, top + 0.02]] });
    const pom = [-4.6, 0, -2.3]; K.moving('pom0', 'spring', { kick: 12.2, pose: () => ({ p: pom, q: STILL }) }, (B) => lathe(B, { mat: 'pom', segs: 24, out: [0, 1, 0], profile: [[1.9, 0.02], [1.3, 0.2], [0.7, 0.3], [0.001, 0.34]] }));
    K.peach(add(igloo, [0, top + 0.75, 0]), true); for (let i = 0; i < 5; i++) K.peach([0, 0.7, 0.2 - i * 2.2]); for (let i = 0; i < 4; i++) K.peach([4.6 + 1.3 * Math.cos(i * 1.57), 0.7, -3 + 1.3 * Math.sin(i * 1.57)]);
    K.along(fr, 6, 17, 2.5, 6); return { fr, W, igloo, R, top, pom };
  });

  // 2. The scarf, which comes undone row by row behind whoever is rolling along it ----------------------
  K.zone('scarf', 'Hanging by a Thread', () => {
    const W = 6, halves = [[[8, 0, 0], [26, 44, -1], [30, -88, -1.3], [22, 44, -1], [6, 0, 0]], [[6, 0, 0], [24, -48, -1], [34, 96, -1.5], [24, -48, -1], [8, 0, 0]]], parts = [];
    halves.forEach((legs, h) => {
      if (h) { const pocket = K.lay(C.go([[8, 0, 0]], { gap: 4 }), W + 2.4, 'a'); slab(K.Z, pocket, { w: W + 2.4, ...PAD, mat: 'knitB' }); K.flagOn(pocket, 4, 3.6, 4, 2); K.way(onPath(pocket, 4), 5); parts[0].pocket = pocket; }
      const fr = K.lay(C.go(legs, { soft: 8, gap: 0.5 }), W, 'b'), L = fr.at(-1).s, a = 4, n = Math.round((L - a - 4) / ROW), len = (L - a - 4) / n, rows = [];
      for (const [u, v] of [[0, a], [L - 4, L]]) slab(K.Z, stretch(fr, u, v).map((f) => ({ ...f, s: f.s - u })), { w: W, ...PAD, mat: 'scarf', side: 'hem', edge: 'hem', thick: 0.4, border: 0.3 });
      for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * len, f = frameAt(fr, s), q = quatAxis(0, 1, 0, yawOf(f.f)), p = onPath(fr, s); // the rows are drawn all at once by the dressing
        rows.push(K.moving(`row${h}_${i}`, 'row', { pose: () => ({ p, q }) }, (B) => { const slope = (onPath(fr, s + 0.3)[1] - onPath(fr, s - 0.3)[1]) / 0.6, F = framesFrom([[0, (slope * len) / 2 * -1.12, len * 0.56], [0, (slope * len) / 2 * 1.12, -len * 0.56]]); slab(B, F, { w: W, mat: 'scarf', side: 'hem', edge: 'scarf', thick: 0.35, border: 0.2 }); for (const k of [-1, 1]) kerb(B, F, k * (W / 2 - 0.2), { h: 0.36, t: 0.4, mat: 'scarf' }); for (const o of B.parts) o.skip = true; })); }
      for (const [u, v] of [[0, a], [L - 4, L]]) K.rails(stretch(fr, u, v), W, { h: 0.36, t: 0.4, mat: 'hem' });
      K.along(fr, 2, L - 1, 2.6, (s) => 7); spread(fr, 7, 8, Math.floor((L - 9) / 8), (i) => 1.6 * Math.sin(i * 1.9 + h));
      parts.push({ fr, L, a, len, n, rows, h });
    });
    return { parts, W };
  });

  // 3. Zips, that close in front of the slider and open behind it -----------------------------------------
  K.zone('zips', 'Zip Along', () => {
    K.court(8, 8, PAD); const W = 5.4, list = [];
    const teeth = (B, k, len) => { const F = framesFrom([[0, 0, len * 0.54], [0, 0, -len * 0.54]]); slab(B, F, { w: W / 2, mat: 'cloth', side: 'hem', edge: 'cloth', thick: 0.3, border: 0.1 }); kerb(B, F, k * (W / 4 - 0.14), { h: 0.34, t: 0.28, mat: 'hem' }); for (const o of B.parts) o.skip = true; }, pull = (B) => { kerb(B, framesFrom([[-1.5, 0.03, 0], [1.5, 0.03, 0]]), 0, { h: 0.95, t: 0.7, mat: 'metal' }); for (const o of B.parts) o.skip = true; };
    [[27, (s) => (s > 12 && s < 15.5 ? 1 : 0)], [33, (s) => (s > 9 && s < 12.5 ? -1 : s > 21 && s < 24.5 ? 1 : 0)]].forEach(([len, skip], i) => {
      if (i) { const mid = K.lay(C.go([[6.5, 0, 0]], { gap: 3.25 }), 7, 'a'); slab(K.Z, mid, { w: 7, ...PAD }); K.way(onPath(mid, 3), 4); }
      const fr = K.lay(C.go([[len, 0, -0.8]], { gap: 0.7, soft: 4 }), W, 'b'), z = zip(K, `zip${i}`, fr, { w: W, v: 5.6 + i * 0.4, back: 8, hold: 1.8, off: i * 4, skip, make: teeth, slider: pull }), x = (s) => (skip(s) || skip(s + 2) || skip(s + 4) || skip(s - 1.2)) * -1.4; z.skip = skip;
      K.way(add(fr[0].p, fr[0].f, -1.5), 3, { stay: 14, r: 0.6, wait: (t) => { const g = z.going(t); return g > 0.45 && g < 1.5; } }); K.way(onPath(fr, 3), 8.5, { stay: 9, move: (t, b) => { const s = Math.min(z.L + 1.6, z.S(t) > z.L - 0.5 ? 99 : z.S(t) - 1.5), q = clamp(b ? sAlong(fr, b.p) + 6 : s, 1, Math.max(1, s)); return q > z.L - 0.1 ? add(fr.at(-1).p, fr.at(-1).f, q - z.L) : onPath(fr, q, x(q)); }, wait: (t, g) => sAlong(fr, g.ball.p) > z.L - 2.6 });
      spread(fr, 4, 3.4, Math.floor((len - 5) / 3.4), (j) => { const s = 4 + j * 3.4; return skip(s) ? skip(s) * -1.4 : 0; }); list.push(z);
    });
    return { list, W };
  });

  // 4. Three pincushions, plump enough to roll off ---------------------------------------------------------
  K.zone('pins', 'Pincushion Hill', () => {
    K.court(8, 8, PAD); const W = C.spot(), R = 7, h = 1.15, spots = [[0, -1.3, 8.6], [6.2, -2.5, 22.4], [-0.6, -3.7, 36.4]], pins = [];
    const dome = (c, R, h, mat = 'cushion') => { lathe(K.Z, { mat, at: c, segs: 60, out: [0, 1, 0], profile: Array.from({ length: 11 }, (_, i) => { const r = Math.max(0.001, (R * i) / 10); return [r, h * (1 - (r / R) ** 2) - 0.12 * smooth((r - R + 0.8) / 0.8)]; }), uv: (i, j) => [j / 60, i / 10] }); lathe(K.Z, { mat, at: c, segs: 60, profile: Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 0.8; return [R - 1.6 + 1.6 * Math.cos(a - 0.1) + (i ? 0 : 0.008), -1.7 + 1.7 * Math.cos(a) - 0.12]; }), uv: (i, j) => [j / 60, 1 + i / 9] }); };
    const cs = spots.map((q) => W(...q)); cs.forEach((c) => dome(c, R, h));
    const strap = (a, b, w = 3.4) => { const fr = framesFrom([a, add(add([0, 0, 0], a, 0.5), b, 0.5), b]); slab(K.Z, fr, { w, mat: 'rib', side: 'hem', edge: 'stitch', thick: 0.3, border: 0.24 }); return fr; };
    const link = (a, b, w) => { const d = sub(b, a), l = Math.hypot(d[0], d[2]), u = [d[0] / l, 0, d[2] / l]; return strap(add(add(a, u, R - 0.9), [0, 0.13, 0]), add(add(b, u, -R + 0.9), [0, 0.13, 0]), w); };
    strap(W(0, 0, 0), add(add(cs[0], W.f, -R + 0.9), [0, 0.13, 0])); link(cs[0], cs[1]); link(cs[1], cs[2]); const end = W(-0.6, -4.2, 45.4); strap(add(add(cs[2], W.f, R - 0.9), [0, 0.13, 0]), end);
    // piping round the edge of each cushion, open where a strap comes in
    const doors = [[W(0, 0, 0), cs[1]], [cs[0], cs[2], W(15.2, -2.5, 25)], [cs[1], end]]; cs.forEach((c, k) => { const n = 96, open = (a) => doors[k].some((q, i) => { const d = Math.atan2(q[0] - c[0], q[2] - c[2]) - a, half = i === 2 ? 0.19 : 0.34; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < half; }), first = Array.from({ length: n }, (_, i) => i).find((i) => open((i / n) * TAU)); let run = []; const r = R - 0.42, y = h * (1 - (r / R) ** 2) - 0.1; for (let j = 0; j <= n; j++) { const a = ((first + j) / n) * TAU; if (open(a)) { if (run.length > 3) kerb(K.Z, framesFrom(run), 0, { h: 0.36, t: 0.34, mat: 'stitch' }); run = []; } else run.push([c[0] + r * Math.sin(a), c[1] + y, c[2] + r * Math.cos(a)]); } });
    [[0, -2.6, 2], [0, 2.9, -0.6], [0, -3.6, -2.4], [0, 1, 4.4], [1, 0.4, -2.6], [1, -3.2, 1.4], [1, 2.8, 3.5], [1, 0.6, 4.4], [2, 2.6, -2], [2, -2.8, 0.4], [2, 1.2, 2.6], [2, -1.6, -4.4]].forEach(([c, x, d], i) => { const o = W(x, 0, d), z = W(0, 0, 0), r = Math.hypot(x, d), p = [cs[c][0] + o[0] - z[0], cs[c][1] + h * (1 - (r / R) ** 2) - 0.1, cs[c][2] + o[2] - z[2]]; pins.push(p); K.moving(`pin${i}`, 'pin', { kick: 4.2, bounce: 0.7, pose: () => ({ p, q: STILL }) }, (B) => { post(B, { mat: 'metal', segs: 10, draw: true, profile: [[0.17, 0], [0.15, 2.1]] }); }).lean = i; });
    const side = W(15.2, -2.5, 25); dome(side, 2.4, 0.4); { const a = cs[1], d = sub(side, a), l = Math.hypot(d[0], d[2]), u = [d[0] / l, 0, d[2] / l]; strap(add(add(a, u, R - 0.9), [0, 0.13, 0]), add(add(side, u, -1.9), [0, 0.08, 0]), 1.3); } K.peach(add(side, [0, 1.1, 0]), true);
    cs.forEach((c, k) => { for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5 + k, r = 2.4 + (i % 2) * 2; K.peach([c[0] + r * Math.cos(a), c[1] + h * (1 - (r / R) ** 2) + 0.7, c[2] + r * Math.sin(a)]); } });
    for (const [x, d] of [[0, 1], [-0.2, 4.5], [0.4, 8.4], [2, 12], [3.4, 15.4], [4.8, 18.6], [5, 22], [4.6, 26], [3, 29.6], [1.6, 32.6], [0.2, 35.4], [-1, 39.4], [-0.6, 42.6], [-0.6, 45]]) K.way(W(x, 0, d), 5);
    { const all = [W(0, 0, 0), ...cs, end], rim = (c, to) => { const d = sub(to, c), l = Math.hypot(d[0], d[2]), on = (r) => [c[0] + (d[0] / l) * r, c[1] + h * (1 - (r / R) ** 2), c[2] + (d[2] / l) * r]; return [on(R * 0.45), add(on(R - 0.9), [0, -0.1, 0])]; }; K.lay(framesFrom([all[0], ...cs.flatMap((c, i) => [...rim(c, all[i]).reverse(), add(c, [0, h, 0]), ...rim(c, all[i + 2])]), end]), 3.4, 'b'); } C.p = [...end]; return { cs, R, h, pins, side };
  });

  // 5. Round the great sewing machine, whose needles never stop ----------------------------------------------
  K.zone('sew', 'A Stitch in Time', () => {
    K.court(9, 9, { ...PAD, more: 6 }); const W = 8, R = 30, fr = K.lay(C.go([[12, 0, 0], [R * Math.PI, 180, -2.4], [12, 0, 0]], { soft: 10 }), W, 'a'), L = fr.at(-1).s;
    slab(K.Z, fr, { w: W, ...PAD, mat: 'cloth', edge: 'stitch', thick: 0.6 }); K.rails(fr, W, { h: 0.3, t: 0.3, mat: 'hem' });
    const P = 2.1, sets = [[-2.5, 0, 2.5], [-1.3, 1.3], [-2.6, 2.6, 0], [-3, -1, 1, 3], [0, -2.5, 2.5], [1.3, -1.3], [2.5, 0, -2.5], [-3, -1, 1, 3]], list = [];
    sets.forEach((xs, i) => { const s = 17 + i * 11.4; xs.forEach((x, j) => { const p = onPath(fr, s, x), n = stab(K, `needle${i}_${j}`, 'needle', p, { P, off: i * 0.55 + (xs.length === 4 ? (j === 1 || j === 2 ? 0 : P / 2) : (j * P) / 3), on: 0.35, opts: { kick: 5, bounce: 0.3 }, make: (B) => { lathe(B, { mat: 'needle', segs: 12, profile: [[0.01, 0.03], [0.1, 0.5], [0.24, 1.1], [0.26, 4.6]] }); } }); list.push({ ...n, s, x, i }); }); });
    // Between the needles, the safest way through a set is wherever two neighbours leave the most room.
    const lane = (i) => { const xs = sets[i]; return xs.length === 2 ? (i % 2 ? 2.9 : -2.9) : xs.length === 4 ? 0 : i % 4 ? 1.25 : -1.25; }, near = (s) => sets.findIndex((_, i) => { const q = 17 + i * 11.4; return s > q - 6 && s < q + 1.5; });
    for (let s = 2; s < L; s += 2.6) { const i = near(s), q = 17 + i * 11.4, x = i < 0 ? 0 : lane(i), by = i < 0 ? [] : list.filter((o) => o.i === i && Math.abs(o.x - x) < 1.35); K.way(onPath(fr, s, x), 7, i >= 0 && s > q - 4.4 && s < q - 1.4 && by.length ? { wait: (t) => by.every((o) => o.clear(t + 0.1, 0.55)) } : {}); }
    spread(fr, 7, 8.5, Math.floor((L - 10) / 8.5), (i) => [0, 1.9, -1.9][i % 3]); K.peach(at(fr, 17 + 4 * 11.4, 0), true); // right where a needle comes down
    const hub = (() => { const a = onPath(fr, 12), f = frameAt(fr, 13), c = add(a, f.r, -R); return [c[0], a[1], c[2]]; })();
    return { fr, W, list, sets, hub, R, P };
  });

  // 6. The Granny Knot: threads to ride, tied in a bow ---------------------------------------------------------
  K.zone('knot', 'The Granny Knot', () => {
    const thread = { mat: 'thread', half: 0.42, r: 0.2 }, R = 18, open = { ...HEM, h: 0.6 };
    const track = (fr) => { const v = (s) => { const g = frameAt(fr, s), h = frameAt(fr, Math.min(s + 3, fr.at(-1).s)); return Math.abs(Math.atan2(g.f[0] * h.f[2] - g.f[2] * h.f[0], g.f[0] * h.f[0] + g.f[2] * h.f[2])) > 0.05 ? 10.5 : 9; }; for (let s = 0.5; s < fr.at(-1).s; s += 1.6) K.way(onPath(fr, s), s < 3 ? 5 : v(s), { r: 0.9 }); };
    const head = K.court(8, 10, { ...PAD, more: 5 }); funnel(head, 8, 5, 1.5, open);
    const one = K.lay(C.go([[13, 0, -0.8], [(R * 300 * Math.PI) / 180, 300, -7], [9, 0, -0.7]], { soft: 11, lean: 7, most: 0.34, gap: 0.6 }), 1.4, 'b'); rods(K.Z, one, thread); track(one);
    const mid = K.lay(C.go([[10, 0, 0]], { gap: 5 }), 8, 'a'); slab(K.Z, mid, { w: 8, ...PAD, mat: 'knitB' }); K.flagOn(mid, 4, 4, 4, 2); K.way(onPath(mid, 2), 5); K.way(onPath(mid, 7), 4.5); funnel(mid, 8, 4.5, 1.5, open);
    const two = K.lay(C.go([[13, 0, -0.8], [(R * 300 * Math.PI) / 180, -300, -7], [13, 0, -0.8]], { soft: 11, lean: 7, most: 0.34, gap: 0.6 }), 1.4, 'b'); rods(K.Z, two, thread); track(two);
    const f = frameAt(mid, 3), a = add(onPath(mid, 3, 3.6), [0, 0, 0]), b = add(a, f.r, 13), spur = framesFrom(Array.from({ length: 14 }, (_, i) => add(add([0, 0, 0], a, 1 - i / 13), b, i / 13))); rods(K.Z, spur, thread); disc(K.Z, { at: add(b, f.r, 1.6), mat: 'felt', rim: 'stitch', skin: 'feltSide', profile: [[0.001, 0], [1.2, 0], [2.2, 0]] }); K.peach(add(add(b, f.r, 2.2), [0, 0.75, 0]), true); // a loose end, off to the side
    for (const fr of [one, two]) spread(fr, 9, 9.5, Math.floor((fr.at(-1).s - 12) / 9.5), () => 0, 1.05);
    return { one, two, mid, spur, tip: add(b, f.r, 1.6) };
  });

  // 7. Ten puffins at the end of a lane, and a bowling ball that is you ------------------------------------------
  K.zone('bowl', 'Ten-Puffin Bowling', () => {
    K.court(8, 8, PAD); const W = 6.4, fr = K.lay(C.go([[38, 0, -4.2], [8, 0, 0]], { soft: 8 }), W, 'b'), L = fr.at(-1).s; slab(K.Z, fr, { w: W, ...PAD, mat: 'lane', side: 'feltSide', edge: 'stitch', map: (u, s) => [u, s / 46] }); K.rails(fr, W, { h: 0.55, t: 0.4, mat: 'hem' });
    K.boost(fr, 6, 1.6, 2.4); const W0 = C.spot(), alley = K.lay(C.go([[15, 0, 0]], { gap: 7.5 }), 11, 'a'); slab(K.Z, alley, { w: 11, ...PAD }); for (const k of [-1, 1]) { K.wall(W0(k * 5.3, 0, 0.2), W0(k * 3.2, 0, 0.2), { h: 0.55, t: 0.4, mat: 'hem' }); K.wall(W0(k * 5.3, 0, 14.8), W0(k * 1.8, 0, 14.8), { h: 0.9, t: 0.4, mat: 'hem' }); } K.wall(W0(-5.3, 0, 0), W0(-5.3, 0, 15), { h: 0.9, t: 0.4, mat: 'hem' }); K.wall(W0(5.3, 0, 0), W0(5.3, 0, 9.4), { h: 0.9, t: 0.4, mat: 'hem' }); K.wall(W0(5.3, 0, 12.6), W0(5.3, 0, 15), { h: 0.9, t: 0.4, mat: 'hem' });
    const spots = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) spots.push([(i - r / 2) * 1.7, 3 + r * 1.5]);
    const birds = spots.map(([x, d], i) => { const p = W0(x, 0, d); K.moving(`puffin${i}`, 'puffin', { bounce: 0.25, pose: () => ({ p, q: quatAxis(0, 1, 0, yawOf(W0.f)) }) }, (B) => { post(B, { mat: 'snow', profile: [[0.4, 0], [0.5, 0.45], [0.44, 0.95], [0.3, 1.35], [0.001, 1.5]] }); }); return { p, x, d, name: `puffin${i}` }; });
    const perch = framesFrom([W0(5, 0, 11), W0(10, 0.5, 11)]); slab(K.Z, perch, { w: 2.2, ...PAD, mat: 'rib', thick: 0.4, border: 0.2 }); K.peach(W0(9.2, 1.1, 11), true);
    for (let s = 1; s < L; s += 3) K.way(onPath(fr, s), s < 30 ? 15 : 13); for (const d of [2, 5, 8, 11]) K.way(W0(0.3, 0, d), 8); K.way(W0(0, 0, 14.6), 5); spread(fr, 9, 5, 7, (i) => 1.8 * Math.sin(i * 1.4));
    return { fr, W, birds, alley };
  });

  // 8. Buttons, sewn on by nobody in particular, and turning -----------------------------------------------------------
  K.zone('buttons', 'Button Up', () => {
    K.court(8, 8, { ...PAD, more: 5 }); const W = C.spot(), list = [[0, 5.9, 5.2, 4], [6.6, 13.3, 5.2, 2], [0.4, 21, 5.3, 4], [-6.2, 28.5, 5.2, 4], [0, 36.2, 5.3, 2]].map(([x, d, R, holes], i) => ({ x, d, R, holes, c: W(x, -0.85 - i * 1.35, d), spin: (i % 2 ? -1 : 1) * (0.38 + i * 0.03), off: i }));
    { const f = framesFrom([W(0, 0, 0), W(0, -0.12, 1.5)]); slab(K.Z, f, { w: 4.4, ...PAD, mat: 'rib', thick: 0.25, border: 0.2 }); } // a tab, so that nobody falls down the crack
    list.forEach((q, i) => K.moving(`button${i}`, 'button', { grip: 0.5, bounce: 0.15, pose: (t) => ({ p: q.c, q: quatAxis(0, 1, 0, q.spin * t + q.off) }) }, (B) => button(B, { R: q.R, holes: q.holes, from: 1.4, r: 0.7, lip: 0.24, mat: `button${i % 3}` })));
    for (const [i, q] of list.entries()) for (let k = 0; k < 3; k++) { const a = k * 2.094 + i; K.peach(add(q.c, [3.4 * Math.cos(a), 0.75, 3.4 * Math.sin(a)])); }
    // Through the buttonhole: under the middle button hangs a net, and a gutter from it to the far side.
    const n = list[2].c, net = add(n, [0, -3.3, 0]); lathe(K.Z, { mat: 'cable', at: net, segs: 40, out: [0, 1, 0], profile: [[0.001, 0], [2.4, 0.08], [4, 0.36], [4.8, 0.6]] }); K.peach(add(net, [0, 0.8, 0]), true);
    const u = [0.72, 0.69], way = framesFrom(spline([W(0.4 + 4.6 * u[0], -6.27, 21 + 4.6 * u[1]), W(6.2, -6.42, 28), W(7.4, -6.7, 33), W(6.2, -7.05, 38), W(3.6, -7.4, 41.6), W(3.42, -7.55, 43)], 0.8)); slab(K.Z, way, { w: 2.2, mat: 'rib', side: 'hem', edge: 'hem', thick: 0.3, border: 0.2 }); K.rails(way.slice(0, -1), 2.2, { h: 0.35, t: 0.2, mat: 'hem' });
    const stops = [W(0, 0, 0), ...list.map((q) => q.c), W(0, 0, 43.8)]; K.way(W(0, 0, 0.4), 4.6);
    list.forEach((q, i) => { const from = stops[i], to = stops[i + 2], a = Math.atan2(from[2] - q.c[2], from[0] - q.c[0]), turn = short(Math.atan2(to[2] - q.c[2], to[0] - q.c[0]) - a), dir = Math.abs(turn) > 2.9 ? -Math.sign(q.spin) : Math.sign(turn), arc = dir * ((dir * turn + TAU) % TAU), n = Math.ceil(Math.abs(arc) / 0.5); for (let k = 0; k <= n; k++) { const g = a + (arc * k) / n; K.way(add(q.c, [3.2 * Math.cos(g), 0, 3.2 * Math.sin(g)]), 4.4, { r: 0.9 }); } }); // round the holes, never across them
    K.way(W(0, 0, 41), 4.6); K.way(W(0, 0, 42.8), 5); K.way(net, 3, { side: true }); way.forEach((f, i) => i % 3 === 0 && K.way(f.p, 4, { side: true, r: 0.8 }));
    K.lay(framesFrom([W(0, 0, 0), ...list.map((q) => q.c), W(0, -7.6, 42.8)]), 0, 'n'); const slope = framesFrom([W(0, -7.05, 41), W(0, -7.6, 42.8)]); slab(K.Z, slope, { w: 4.4, ...PAD, mat: 'rib', thick: 0.4 }); C.move(0, -7.6, 42.8); return { list, net, way };
  });

  // 9. A quilt with somebody asleep under it ---------------------------------------------------------------------------------
  K.zone('quilt', 'Let Sleeping Bears Lie', () => {
    K.court(9, 8, PAD); const W = 8, fr = K.lay(C.go([[22, 0, -0.4], [44, -90, -1], [18, 0, -0.4]], { soft: 14 }), 2 * W, 'a'), L = fr.at(-1).s;
    const puff = (u, s) => { const x = u * W, k = smooth(s / 5) * smooth((L - s) / 5) * smooth((1 - Math.abs(u)) * 5); return 0.24 * k * (Math.abs(Math.sin((x / 4) * Math.PI + Math.PI / 2) * Math.sin((s / 4) * Math.PI)) ** 0.7); };
    ribbon(K.Z, fr, { W, mat: 'quilt', rise: puff, cols: 28, map: (u, s) => [((u - 0.5) * 2 * W) / 16, s / 16], rim: 'hem', skin: 'feltSide', thick: 0.8 }); K.rails(fr, 2 * W, { h: 0.7, t: 0.7, mat: 'hem' });
    for (const k of [-1, 1]) for (const s of [0.4, L - 0.4]) K.wall(onPath(fr, s, k * 7.8), onPath(fr, s, k * 3.4), { h: 0.7, t: 0.6, mat: 'hem' });
    // His knees, paws and tummy: lumps that wander, and one that breathes.
    const lumps = [[12, 3.2, 0.7, 0], [21, 4.2, 0.55, 2], [57, 4, 0.6, 1], [68, 3.4, 0.7, 3.4]].map(([s, reach, w, off], i) => { const x = (t) => reach * Math.sin(w * t + off), ds = (t) => 2.2 * Math.cos(w * 0.7 * t + off); K.moving(`lump${i}`, 'lump', { grip: 0.3, bounce: 0.1, pose: (t) => ({ p: onPath(fr, clamp(s + ds(t), 0, L), x(t), 0), q: STILL }) }, (B) => swell(B, { R: 3.4, h: 1.05, mat: 'quiltLump' })); return { s, x }; });
    const tum = { s: 40, y: (t) => -1.1 + 1.05 * Math.sin((t * TAU) / 5.2) }, c = onPath(fr, tum.s); K.moving('tummy', 'lump', { grip: 0.4, bounce: 0.05, pose: (t) => ({ p: [c[0], c[1] + tum.y(t), c[2]], q: STILL }) }, (B) => swell(B, { R: 7.4, h: 2.3, mat: 'quiltLump', segs: 48, rings: 16 })); K.peach(add(c, [0, 2.95, 0]), true);
    const np = add(onPath(fr, 62, 7.6), [0, 0.95, 0]), f = frameAt(fr, 62); K.moving('nose', 'nose', { kick: 7, pose: (t) => ({ p: [np[0], np[1] + 0.06 * Math.sin((t * TAU) / 5.2), np[2]], q: STILL }) }, (B) => ball(B, { R: 0.62, mat: 'white' })); // within reach over the hem, at the pillow end
    for (let s = 1.5; s < L; s += 2.8) K.way(onPath(fr, s), 6.5, { r: 1.8, move: (t, b) => { let x = 0; for (const q of lumps) if (Math.abs(q.s - s) < 4.5) x = q.x(t + 0.6) > 0 ? -3.6 : 3.6; if (Math.abs(s - tum.s) < 7) x = 5.2; return onPath(fr, s, x * smooth((s - 2) / 4) * smooth((L - s) / 4)); } });
    spread(fr, 6, 5.4, 14, (i) => 4.6 * Math.sin(i * 1.7), 1);
    return { fr, W, L, puff, lumps, tum, c, nose: np, noseYaw: yawOf(f.r) };
  });

  // 10. Mittens hung out on a line, swinging ------------------------------------------------------------------------------------
  K.zone('line', 'Hung Out to Dry', () => {
    K.court(8, 8, { ...PAD, more: 5 }); const rows = [], wide = 6.4, long = 4.6, L = 13, step = 0.24;
    [[5, 0.13, 0.95, 0], [6, 0.17, 1.15, 0.9]].forEach(([n, A, lag, from], j) => { // each cloth is a little behind the one before it, so a wave runs down the line
      const W = C.spot(), list = [], vel = (m, t) => sub(m.at(t + 0.02), m.at(t - 0.02)).map((v) => v * 25);
      for (let i = 0; i < n; i++) {
        const z = 0.12 + long / 2 + i * (long + 0.14), y = -0.2 - i * step, m = swing(K, `cloth${j}${i}`, 'tray', { pivot: W(0, y + L, z), f: W.r, face: W.f, L, A, off: from - i * lag, make: (B) => { const F = framesFrom([[0, 0, long / 2], [0, 0, -long / 2]]); slab(B, F, { w: wide, mat: 'tray', side: 'hem', edge: 'hem', thick: 0.3, border: 0.3 }); for (const x of [-1, 1]) kerb(B, F, x * (wide / 2 - 0.18), { h: 0.42, t: 0.36, mat: 'hem' }); } }); m.y = y; m.z = z; list.push(m);
        K.way(m.at(0), 5.2, { r: 1.5, move: (t) => m.at(t), with: (t, b) => (b?.ground?.name === m.name ? vel(m, t) : [0, 0, 0]) }); K.peach(W((i % 2 ? 1 : -1) * 0.9, y + 0.85, z));
      }
      const end = 0.24 + n * (long + 0.14), y = -0.2 - n * step; K.lay(framesFrom([W(0, 0, 0), W(0, y, end)]), 0, 'n'); C.move(0, y, end); K.way(C.at(0, 0, 1.6), 5); rows.push({ list, L, A, n }); if (!j) K.court(6, 7, PAD);
    });
    return { rows, long, wide };
  });

  // 11. A pond full of skaters, and a fox with somebody's mitten --------------------------------------------------------------------
  K.zone('pond', "The Skaters' Waltz", () => {
    K.court(8, 7, PAD); const R = 21, W = C.spot(), c = W(0, -0.25, R - 0.4), yaw = C.yaw; disc(K.Z, { at: c, mat: 'ice', rim: 'hem', skin: 'feltSide', segs: 80, thick: 1.4, profile: [[0.001, 0], [7, 0], [14, 0], [R, 0]] });
    const out = -Math.PI / 2, dirOf = (a) => add([0, 0, 0], add([0, 0, 0], W.f, -Math.cos(a)), 1), inA = Math.atan2(-W.f[2], -W.f[0]), exA = Math.atan2(-W.f[2], -W.f[0]) + 0; // where you come in
    const ex = [W.r[0], W.r[2]], exit = Math.atan2(ex[1], ex[0]); // you leave a quarter turn to the right
    const half = 3.1 / R, bank = (a, b) => { const m = Math.ceil(Math.abs(b - a) * 9); kerb(K.Z, framesFrom(Array.from({ length: m + 1 }, (_, i) => { const q = a + ((b - a) * i) / m; return [c[0] + (R - 0.35) * Math.cos(q), c[1], c[2] + (R - 0.35) * Math.sin(q)]; })), 0, { h: 0.6, t: 0.6, mat: 'snow' }); }; const arcs = [mod(inA, TAU), mod(exit, TAU)].sort((a, b) => a - b); bank(arcs[0] + half, arcs[1] - half); bank(arcs[1] + half, arcs[0] + TAU - half);
    const rings = [[6.4, 3, 0.62], [11, 5, -0.46], [15.6, 6, 0.36]], skaters = []; rings.forEach(([r, n, w], k) => { for (let i = 0; i < n; i++) { const a = (t) => (i / n) * TAU + w * t, id = skaters.length; skaters.push({ r, w, a, k }); K.moving(`skater${id}`, 'skater', { kick: 3.4, bounce: 0.5, core: 0.7, pose: (t) => { const q = a(t); return { p: [c[0] + r * Math.cos(q), c[1], c[2] + r * Math.sin(q)], q: quatAxis(0, 1, 0, -q - (w > 0 ? Math.PI : 0)) }; } }, (B) => post(B, { mat: 'white', profile: [[0.7, 0.04], [0.92, 0.5], [0.8, 1.1], [0.4, 1.7], [0.001, 1.9]] })); } });
    const tree = 1.7; lathe(K.Z, { mat: 'wood', at: c, segs: 20, draw: false, profile: [[tree, 0], [tree * 0.9, 2.4]] });
    // The fox never runs the same way for long, and now and then he stops to look back at you.
    const run = (t) => { const u = t * 0.36 + 0.09 * Math.sin(t * 0.9), a = 1.3 * u + 0.8 * Math.sin(0.73 * u + 1), r = 13.3 + 4.6 * Math.sin(1.9 * u); return [c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)]; }; K.moving('fox', 'fox', { bounce: 0.2, pose: (t) => { const p = run(t), q = run(t + 0.05); return { p, q: quatAxis(0, 1, 0, Math.atan2(-(q[0] - p[0]), -(q[2] - p[2]))) }; } }, (B) => post(B, { mat: 'white', profile: [[0.45, 0.04], [0.55, 0.4], [0.4, 0.9], [0.001, 1.1]] }));
    const mid = (inA + exit + (Math.abs(inA - exit) > Math.PI ? TAU : 0)) / 2, path = [W(0, 0, 0.4), W(0, 0, 4)].concat([0.3, 0.5, 0.7].map((k) => { const a = inA + short(exit - inA) * k; return [c[0] + 13.4 * Math.cos(a), c[1], c[2] + 13.4 * Math.sin(a)]; }), [[c[0] + (R - 3) * Math.cos(exit), c[1], c[2] + (R - 3) * Math.sin(exit)], [c[0] + (R + 0.6) * Math.cos(exit), c[1], c[2] + (R + 0.6) * Math.sin(exit)]]);
    path.forEach((p, i) => K.way(p, i > path.length - 3 ? 4 : 5.5, i === path.length - 2 ? { r: 1 } : {})); K.lay(framesFrom(path), 0, 'n');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = i % 2 ? 8.7 : 13.3; K.peach([c[0] + r * Math.cos(a), c[1] + 0.7, c[2] + r * Math.sin(a)]); }
    C.p = [c[0] + (R - 0.2) * Math.cos(exit), c[1] + 0.05, c[2] + (R - 0.2) * Math.sin(exit)]; C.yaw = yaw - Math.PI / 2; return { c, R, rings, skaters, run, inA, exit, tree };
  });

  // 12. Loop stitch: three loops, taken at a run ----------------------------------------------------------------------------------------
  K.zone('loops', 'Loop Stitch', () => {
    K.court(8, 8, { ...PAD, more: 4 }); const w = 3, aside = 3.5, list = [], flat = (len, dy = 0) => { const fr = K.lay(C.go([[len, 0, dy]], { gap: 1, soft: 3 }), w, 'd'); slab(K.Z, fr, { w, ...PAD, mat: 'loop', side: 'hem', thick: 0.35, border: 0.24 }); return fr; };
    for (let i = 0; i < 3; i++) {
      const R = 3.5 + i * 0.35, k = i % 2 ? -1 : 1, run = flat(i ? 21 : 22, -0.9), n = run.at(-1).s; K.rails(stretch(run, i ? 4.4 : 0, n - R - 0.6).map((f) => ({ ...f })), w, { h: 0.55, t: 0.26, mat: 'hem' }); K.boost(run, 6.5, 1.2, 2.2); K.boost(run, 12.6, 1.2, 2.2);
      const o = { p: [...C.p], f: C.spot().f, r: C.spot().r }, fine = loopFrames(o, { R, aside: k * aside, n: 220 }), coarse = loopFrames(o, { R, aside: k * aside, n: 56 }); band(K.Z, coarse, { w, mat: 'loop', side: 'hem', edge: 'stitch', fine, thick: 0.35, border: 0.24 }); for (const x of [-1, 1]) band(K.Z, coarse.map((f) => ({ ...f, p: add(add(f.p, f.r, x * (w / 2 - 0.13)), f.u, 0.32) })), { w: 0.26, mat: 'hem', side: 'hem', thick: 0.32, border: 0.05 });
      K.track.push({ fr: coarse, w: 0, cls: 'n' }); K.along(run, 2, n - 1, 3, 17); for (let j = 4; j < 56; j += 4) K.way(coarse[j].p, 17, { r: 1.4, stay: 3 });
      for (let j = 0; j < 4; j++) K.peach(add(coarse[8 + j * 13].p, coarse[8 + j * 13].u, 0.7)); spread(run, 6, 8, 2, () => 0); C.move(k * aside, 0, 0); list.push({ o, R, k, aside, run, coarse });
    }
    const out = flat(12, -0.4); K.rails(stretch(out, 4.8, 12), w, { h: 0.34, t: 0.26, mat: 'hem' }); K.along(out, 2, 11, 3, 7); return { list, w, out };
  });

  // 13. Cutting corners: a paper pattern, and the scissors that follow it --------------------------------------------------------------------
  K.zone('snip', 'Cutting Corners', () => {
    K.court(8, 8, { ...PAD, more: 4 }); const W = 7.2, fr = K.lay(C.go([[12, 0, 0], [8, 62, 0], [17, 0, -0.8], [15, -124, 0], [18, 0, -0.8], [15, 124, 0], [17, 0, -0.8], [8, -62, 0], [10, 0, 0]], { soft: 4, gap: 0.6 }), W, 'b'), L = fr.at(-1).s;
    slab(K.Z, fr, { w: W, ...PAD, mat: 'paper', side: 'feltSide', edge: 'cut', thick: 0.35, border: 0.55, map: (u, s) => [u, s / W] }); for (const [u, v] of [[10, 22], [35, 54], [66, 86], [98, 111]]) K.rails(stretch(fr, u, v), W, { h: 0.34, t: 0.3, mat: 'felt' });
    const list = [[7.5, 1], [24, -1], [31.5, 1], [57, 1], [63.5, -1], [89, -1], [96, 1], [113.5, 1]].map(([s, side], i) => arm(K, `snip${i}`, 'snip', fr, s, { side, x: W / 2 + 1, y: 0.04, up: 0.95, P: 3.1 - (i % 3) * 0.2, on: 0.4, off: i * 0.83, opts: { kick: 2.2 }, make: (B, k) => { kerb(B, framesFrom([[k * 1.4, 0, 0], [-k * (W + 1.6), 0, 0]]), 0, { h: 0.95, t: 0.16, mat: 'blade', draw: false }); } }));
    const calm = (s) => { const a = list.find((q) => s > q.s - 3.6 && s < q.s - 1.1); return a ? { wait: (t) => a.clear(t + 0.15, 0.5) } : {}; }; for (let s = 2; s < L; s += 2.2) K.way(onPath(fr, s), 6, { ...calm(s), r: 1 });
    spread(fr, 5, 6, Math.floor((L - 6) / 6), (i) => [0, 1.8, 0, -1.8][i % 4]); return { fr, W, list };
  });

  // 14. Tape measures, shot out over the gaps and snapped back again ----------------------------------------------------------------------------
  K.zone('tape', 'Inch by Inch', () => {
    K.court(8, 7, { ...PAD, more: 3 }); const W = C.spot(), gap = 9.2, wide = 3.9, pads = [], list = []; let d = 0, y = 0, x = 0;
    const hops = [[0, 1], [3.4, 1], [0, -1], [-3.4, 1]]; // sideways step, and whether the tape comes from the near side or the far one
    hops.forEach(([dx, way], i) => { const a = W(x, y - 0.05, d), b = W(x + dx, y - 0.55, d + gap); x += dx; y -= 0.5; const P = 7.8 - i * 0.2, A = way > 0 ? a : b, Z = way > 0 ? b : a, q = tongue(K, `tape${i}`, 'tape', A, Z, { P, off: i * 1.9, make: (B, len) => { const F = framesFrom([[0, 0, len / 2], [0, 0, -len / 2]]); slab(B, F, { w: wide, mat: 'tape', side: 'metal', edge: 'metal', thick: 0.07, border: 0.05, lip: 0.03, map: (u, s) => [u, s / 2.3] }); } }); q.way = way; list.push(q);
      const need = 2.8, u = sub(b, a), l = Math.hypot(u[0], u[2]), f = [u[0] / l, 0, u[2] / l]; K.way(add(a, f, -2.3), 3.2, { stay: 9, r: 0.9, wait: (t) => q.safe(t + 0.1, need) }); for (const k of [1.5, 4.5, 7.5]) K.way(add(a, f, k), 7.5, { r: 1 }); for (const k of [2, 5, 8]) K.peach(add(add(a, f, k), [0, 0.75, 0]));
      const len = i === 3 ? 4 : 7.4, pad = framesFrom([W(x, y, d + gap), W(x, y, d + gap + len)]); slab(K.Z, pad, { w: 7, ...PAD, mat: i % 2 ? 'knit' : 'knitB' }); K.rails(pad, 7, { h: 0.34, t: 0.34, mat: 'hem' }); for (const [z, on] of [[d + gap + 0.2, 0], [d + gap + len - 0.2, hops[i + 1]?.[0] ?? null]]) if (on !== null) for (const k of [-1, 1]) K.wall(W(x + k * 3.3, y, z), W(x + k * (wide / 2 + 0.45), y, z), { h: 0.34, t: 0.34, mat: 'hem' }); pads.push(pad); K.way(W(x, 0, d + gap + 2.4), 4.5); if (i < 3) for (const k of [-1.8, 1.8]) K.peach(W(x + k, y + 0.7, d + gap + 3.2)); d += gap + len; });
    K.lay(framesFrom([W(0, 0, 0), ...pads.flatMap((p) => [p[0].p, p[1].p])]), wide, 'b'); C.move(x, y, d); return { list, pads, gap };
  });

  // 15. Down round a cotton reel, with balls of wool for company -------------------------------------------------------------------------------------
  K.zone('reel', 'Round the Reel', () => {
    K.court(9, 8, { ...PAD, more: 4 }); const W = 7, R = 14, turns = 1.75, len = turns * TAU * R, fr = K.lay(C.go([[12, 0, -0.4], [len, 360 * turns, -13], [12, 0, -0.4]], { soft: 11, lean: 3, most: 0.07 }), W, 'd'), L = fr.at(-1).s; slab(K.Z, fr, { w: W, ...PAD, mat: 'cable', side: 'hem', thick: 0.7 }); K.rails(fr, W, { h: 0.4, t: 0.4, mat: 'hem' });
    const wool = convoy(K, 'wool', stretch(fr, 6, L - 8).map((f, i, all) => ({ ...f, s: f.s - all[0].s })), { n: 6, v: 7.6, R: 1.25, x: (i, s) => (i % 2 ? -1 : 1) * 1.75, opts: { kick: 2.2 }, make: (B) => { ball(B, { R: 1.25, mat: 'white', segs: 18 }); } });
    const a = onPath(fr, 12), g = frameAt(fr, 13), hub = add(a, g.r, -R); wool.from = 6;
    for (let s = 2; s < L; s += 3) K.way(onPath(fr, s), 7, s > 5 ? { r: 1.6, move: (t, b) => { let x = 0, near = 9; for (let i = 0; i < wool.n; i++) { const q = wool.s(i, t) + 6, d = q - s; if (q < L - 6 && d > -9 && d < near) { near = d; x = -Math.sign(wool.x(i, 0)) * 1.9; } } return onPath(fr, s, x); } } : {});
    spread(fr, 9, 10, Math.floor((L - 14) / 10), (i) => 2 * Math.sin(i * 1.7)); return { fr, W, hub: [hub[0], a[1], hub[2]], R, wool, L };
  });

  // 16. The ski jump. Penguins cannot fly. Nobody has told this one ---------------------------------------------------------------------------------------
  K.zone('jump', 'Ski Jumper', () => {
    K.court(8, 8, { ...PAD, more: 4 }); const w = 5, fr = K.lay(C.go([[7, 0, -0.4], [33, 0, -14], [9, 0, 0.7]], { soft: 7, gap: 0.6 }), w, 'd'), L = fr.at(-1).s; slab(K.Z, fr, { w, ...PAD, mat: 'snow', edge: 'stitch', side: 'feltSide', thick: 0.6 }); K.rails(fr, w, { h: 0.45, t: 0.35, mat: 'hem' });
    const lip = C.spot(), hill = 74, y = (d) => -3.6 - 0.36 * d + 0.36 * 9 * (1 - Math.exp(-Math.max(0, d - 0) / 9)) * 0 + 0.36 * Math.max(0, d - 62) - 0 * d, pts = Array.from({ length: 61 }, (_, i) => { const d = 6 + (i / 60) * (hill - 6); return lip(0, y(d) + 0.36 * 0, d); }), land = framesFrom(pts), W2 = 15; slab(K.Z, land, { w: W2, ...PAD, mat: 'slope', side: 'feltSide', thick: 1, map: (u, s) => [u, s / 10] }); K.rails(land, W2, { h: 0.6, t: 0.6, mat: 'snow' });
    K.lay(framesFrom([lip(0, 0, 0), lip(0, y(6) + 2, 8), ...pts.slice(4)]), W2, 'n'); K.along(fr, 1, L - 0.6, 2.8, 24); for (let d = 8; d < hill - 12; d += 4) K.way(lip(0, 0, d), 16, { r: 2.4 }); for (let d = hill - 12; d < hill; d += 3) K.way(lip(0, 0, d), 6);
    spread(fr, 5, 5, 8, (i) => 1.2 * Math.sin(i * 1.2)); for (let i = 0; i < 6; i++) K.peach(lip(0, 1.4 - 0.02 * (6 + i * 5) ** 2 / 1.6, 6 + i * 5)); for (let i = 0; i < 5; i++) K.peach(lip(3.4 * Math.sin(i * 2), y(34 + i * 6) + 0.75, 34 + i * 6)); K.peach(lip(0, y(47) + 2.6, 47), true);
    C.p = [...pts.at(-1)]; return { fr, lip: lip(0, 0, 0), f: lip.f, r: lip.r, y, hill, land, W2 };
  });

  // 17. The last button. There is a very large cardigan, and it has been waiting for you ------------------------------------------------------------------------
  let goal;
  K.zone('cardi', 'The Last Button', () => {
    K.court(9, 8, { ...PAD, more: 4 }); const W = 8, fr = K.lay(C.go([[10, 0, 0], [40, 90, -0.5], [52, 0, 1.2]], { soft: 10 }), W, 'a'), L = fr.at(-1).s; slab(K.Z, fr, { w: W, ...PAD, mat: 'cardi', side: 'hem', thick: 0.8 }); K.rails(fr, W, { h: 0.5, t: 0.45, mat: 'hem' });
    const list = [[16, 1], [25, -1], [34, 1], [56, -1], [64, 1], [72, -1], [80, 1]].map(([s, side], i) => arm(K, `knit${i}`, 'knit', fr, s, { side, x: W / 2 + 0.7, y: 0.42, up: 0.7, P: 2.5, on: 0.5, off: i * 1.25 + (i > 2 ? 0.3 : 0), opts: { kick: 3 }, make: (B, k) => lathe(B, { mat: 'wood', segs: 10, turn: ([x, y, z]) => [-k * y, x, z], profile: [[0.34, -1.4], [0.34, W - 1.6], [0.16, W + 0.4], [0.001, W + 0.7]] }) })); // half as long again as the road is wide, and as thick as a gatepost
    const calm = (s) => { const a = list.find((q) => s > q.s - 3.9 && s < q.s - 1.1); return a ? { wait: (t) => a.clear(t + 0.15, 0.5) } : {}; }; for (let s = 2; s < L - 1; s += 2.4) K.way(onPath(fr, s), 6.6, calm(s)); spread(fr, 6, 6, 15, (i) => [0, 2.2, 0, -2.2][i % 4]);
    const c = C.at(0, 0, 8.4); disc(K.Z, { at: c, mat: 'rosette', profile: [[0.001, 0], [4, 0], [9, 0]], rim: 'hem', skin: 'feltSide', segs: 64, thick: 1.2 });
    const arc = framesFrom(Array.from({ length: 41 }, (_, i) => { const a = -0.42 + (i / 40) * (Math.PI + 0.84); return [c[0] + 8.7 * Math.cos(a), c[1], c[2] - 8.7 * Math.sin(a)]; })); kerb(K.Z, arc, 0, { h: 0.8, t: 0.5, mat: 'hem' });
    goal = { p: add(c, [0, 0, -1]), r: 2.4 }; for (const k of [-1, 1]) { K.wall([c[0] + k * 2.95, c[1], c[2] - 0.6], [c[0] + k * 2.95, c[1], c[2] - 1.4], { h: 2.2, t: 0.9, draw: false }); K.wall([c[0] + k * 3.3, c[1], c[2] - 1], [c[0] + k * 8.6, c[1], c[2] - 1], { h: 0.8, t: 0.5, mat: 'hem' }); }
    K.way(add(c, [0, 0, 2]), 6); K.way(add(c, [0, 0, -5]), 6); K.lay(framesFrom([[...C.p], c]), 9, 'a'); return { fr, W, list, c, arc };
  });

  C.yaw = Math.round(C.yaw / (TAU / 4)) * (TAU / 4); // tidy away the last crumbs of a thousand small turns
  const level = K.finish({ start: { p: [0, 0, 2.5], yaw: 0 }, goal, timeLimit: 60 }); level.parts = level.parts.filter((o) => !o.skip); return level;
}

// The shorter way round.
const short = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Distance along a path of the point nearest to p.
export const sAlong = (fr, p) => { let s = 0, d = 1e9; for (const f of fr) { const e = (f.p[0] - p[0]) ** 2 + (f.p[1] - p[1]) ** 2 + (f.p[2] - p[2]) ** 2; if (e < d) { d = e; s = f.s; } } return s; };
export { onPath };
