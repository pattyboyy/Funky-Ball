// The level: "Peach Heist", a course through the celestial peach garden.
// Pure data and geometry. The same triangles are used for drawing and for collision,
// so what you see is always what you roll on.
// Axes: +x right, +y up, the course heads toward -z.

import { Body, quatAxis } from './physics.js';
import { Builder, Cursor, add, sub, norm, clamp, smooth, framesFrom, straight, spline, onPath, slab, kerb, lathe } from './shapes.js';
import { journey } from './journey.js';
import { measure } from './course.js';
export { onPath };

// What rolling on each material sounds and looks like.
export const FEEL = { plank: 'wood', board: 'wood', scales: 'scale', hide: 'scale', stars: 'scale', parasol: 'silk', leaf: 'silk', nimbus: 'cloud', ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`scroll${i}`, 'silk'])) };
export const feel = (ball) => FEEL[ball.on] ?? 'stone';

// ---------------------------------------------------------------- the course
export function buildLevel() {
  const S = new Builder(), bodies = [], parts = [], peaches = [], checkpoints = [], sections = [], track = [], boosts = [];
  const peach = (p, gold = false) => peaches.push({ p, gold });
  const moving = (name, tag, opts, make) => {
    const B = new Builder(name);
    make(B);
    parts.push(...B.parts);
    bodies.push(new Body({ name, tag, tris: B.tris, ...opts }));
  };
  const section = (name, from) => sections.push({ name, from }); // `from` is a piece of the centre line, turned into a distance at the end

  // 1. Peach Terrace -------------------------------------------------------
  const terrace = straight(0, 6, -7, () => 0, 1);
  slab(S, terrace, { w: 10, thick: 1 });
  // A narrow plank off the side: the first golden peach, if you dare.
  const spur = framesFrom([[-5, 0, -1.5], [-11, 0, -1.5]]);
  slab(S, spur, { w: 1.5, mat: 'plank', thick: 0.4, border: 0.12 });
  const nest = framesFrom([[-11, 0, -1.5], [-14, 0, -1.5]]);
  slab(S, nest, { w: 3, thick: 0.6 });
  peach([-12.6, 0.75, -1.5], true);
  for (let i = 0; i < 4; i++) peach([0, 0.7, -0.5 - i * 1.7]);
  section('Peach Terrace', 0);

  // 2. Vermilion Bridge ----------------------------------------------------
  const bridge = straight(0, -7, -27, (k) => 0.8 * (1 - Math.cos(k * Math.PI * 2)), 40);
  slab(S, bridge, { w: 3.8, mat: 'plank', thick: 0.45, border: 0.22, ends: false });
  for (const x of [-1.8, 1.8]) kerb(S, bridge, x, { h: 0.8, t: 0.18, draw: false });
  for (let i = 0; i < 6; i++) peach(onPath(bridge, 3 + i * 2.9, Math.sin(i * 1.25) * 0.9, 0.7));
  section('Vermilion Bridge', 1);

  // Two guards doze by the first gate. Wake them, and they fly to the far end of the bridge and throw firecrackers.
  const ambush = {
    wake: [-30, -1.2], bridge: [-26.4, -8.4], half: 1.15, posts: [[-5.7, 2.5, -28.4], [5.7, 2.5, -28.4]],
    floor: (z) => 0.8 * (1 - Math.cos(clamp((-7 - z) / 20, 0, 1) * Math.PI * 2)),
  };

  // 3. Parasol Waltz -------------------------------------------------------
  const R = 4.4, parasols = [
    { c: [0, -0.3, -31.9], spin: 0.8, hue: 0 },
    { c: [6.4, -0.9, -38.1], spin: -0.95, hue: 1 },
    { c: [0, -1.5, -44.3], spin: 1.1, hue: 2 },
  ];
  parasols.forEach(({ c, spin, hue }, i) => {
    moving(`parasol${i}`, 'parasol', { grip: 0.75, pose: (t) => ({ p: c, q: quatAxis(0, 1, 0, spin * t) }) }, (B) => {
      const flat = (r) => (i2, j) => { const a = (j / 48) * Math.PI * 2, k = (r(i2) / R) * 0.5; return [0.5 + k * Math.cos(a), 0.5 + k * Math.sin(a)]; };
      const prof = [[0.001, 0.5], [0.6, 0.48], [1.6, 0.4], [2.8, 0.24], [3.8, 0.09], [R, 0]];
      lathe(B, { mat: `parasol${hue}`, segs: 48, profile: prof, uv: flat((k) => prof[k][0]), out: [0, 1, 0] });
      lathe(B, { mat: 'gold', segs: 48, profile: [[R, 0], [R, -0.16]] });
      lathe(B, { mat: 'under', segs: 48, profile: [[R, -0.16], [1, 0.2], [0.001, 0.25]], out: [0, -1, 0] });
    });
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + i; peach([c[0] + 2.7 * Math.cos(a), c[1] + 0.95, c[2] + 2.7 * Math.sin(a)]); }
  });
  peach([0, 0.45, -37.6], true); // over the gap: jump straight from the first parasol to the third
  section('Parasol Waltz', 2);

  // 4. Thunder Drums -------------------------------------------------------
  const court1 = straight(0, -49, -57, () => -2, 1);
  slab(S, court1, { w: 8, thick: 1 });
  checkpoints.push({ p: [0, -2, -53], yaw: 0, half: [4, 4] });
  const drop = (d) => -2 - 5.2 * smooth(d / 28);
  const slope = straight(0, -57, -85, (k, d) => drop(d), 40);
  slab(S, slope, { w: 11, mat: 'tileRed', thick: 0.8 });
  for (const x of [-5.35, 5.35]) kerb(S, slope, x, { h: 0.45 });
  const drumAt = (x, d) => [x, drop(d), -57 - d];
  const drums = [
    { x: 0, d: 5.5 }, { x: -3.4, d: 10 }, { x: 3.4, d: 10 }, { x: 0, d: 14.5, slide: 2.6 },
    { x: -3.4, d: 19 }, { x: 3.4, d: 19 }, { x: 0, d: 23.5, slide: -2.6 },
  ];
  drums.forEach(({ x, d, slide = 0 }, i) => {
    const c = drumAt(x, d);
    moving(`drum${i}`, 'drum', {
      kick: 9.5, bounce: 0.9, grip: 0,
      pose: (t) => ({ p: [c[0] + slide * Math.sin(t * 1.3), c[1], c[2]], q: [0, 0, 0, 1] }),
    }, (B) => {
      const side = []; for (let k = 0; k <= 8; k++) { const y = -0.7 + (k / 8) * 2; side.push([1 + 0.18 * Math.sin((k / 8) * Math.PI), y]); }
      lathe(B, { mat: 'drumSide', profile: side, uv: (a, j) => [(j / 28) * 4, a / 8] });
      lathe(B, { mat: 'gold', profile: [[1, 1.3], [1.04, 1.34], [0.94, 1.38]] });
      lathe(B, { mat: 'drumSkin', profile: [[0.94, 1.38], [0.5, 1.39], [0.001, 1.39]], out: [0, 1, 0], uv: (a, j) => { const k = [0.5, 0.27, 0][a], t = (j / 28) * Math.PI * 2; return [0.5 + k * Math.cos(t), 0.5 + k * Math.sin(t)]; } });
    });
  });
  for (const [x, d] of [[-2.6, 4], [2.6, 4], [0, 9.6], [-1.8, 12], [1.8, 12], [0, 18.6], [-1.9, 21], [1.9, 21]]) peach([x, drop(d) + 0.75, -57 - d]);
  section('Thunder Drums', 3);
  sections.push({ name: 'Nimbus Crossing', inside: (x, y, z) => x > 5 && x < 40 && z > -92 && z < -80 && y > -11.5 });

  // 5. The Dragon's Back ---------------------------------------------------
  const court2 = straight(0, -85, -93, () => -7.2, 1);
  slab(S, court2, { w: 9, thick: 1 });
  checkpoints.push({ p: [0, -7.2, -89], yaw: 0, half: [4.5, 4] });
  const spine = spline([[0, -7.2, -93], [0, -7.6, -100], [4, -9, -111], [15, -10.6, -118], [28, -12, -113.5], [34.5, -13.2, -101.5],
    [43.5, -14.4, -92], [55, -15.6, -93.5], [61, -16.7, -103], [61, -17.2, -112], [61, -17.2, -118]], 0.7);
  const n = spine.length - 1, turn = spine.map((p, i) => {
    const a = spine[Math.max(0, i - 3)], b = spine[Math.min(n, i + 3)], u = norm(sub(p, a)), v = norm(sub(b, p));
    return i < 3 || i > n - 3 ? 0 : Math.asin(clamp(v[0] * -u[2] - v[2] * -u[0], -1, 1)) / 2.1; // + turns right
  });
  const bank = turn.map((_, i) => { let s = 0; for (let k = -8; k <= 8; k++) s += turn[clamp(i + k, 0, n)]; return clamp((s / 17) * 6.5, -0.5, 0.5) * smooth(i / 10) * smooth((n - i) / 10); });
  const dragon = framesFrom(spine, (i) => bank[i]);
  const W = 2.9, len = dragon[n].s;
  const rim = (s) => 1.75 * smooth(s / 9) * smooth((len - s) / 9);
  const chan = (i, x) => rim(dragon[i].s) * Math.pow(Math.abs(x) / W, 2.4);
  const D = (i, x, y) => add(add(dragon[i].p, dragon[i].r, x), dragon[i].u, y);
  S.patch({ mat: 'scales', rows: n, cols: 14, at: (i, j) => { const x = -W + (2 * W * j) / 14; return D(i, x, chan(i, x)); }, uv: (i, j) => [j / 14, dragon[i].s / 5.8], out: dragon[n >> 1].u });
  // Outside of the body: lip, flank and belly, tapering toward the tail.
  const skin = (i) => {
    const h = rim(dragon[i].s), k = 0.55 + 0.45 * smooth(dragon[i].s / 40), o = [[W, h], [W + 0.28, h - 0.05], [W + 0.34, h - 0.5]];
    for (let q = 1; q <= 6; q++) { const a = (q / 6) * Math.PI / 2; o.push([(W + 0.3) * Math.cos(a), -0.3 - 2.5 * k * Math.sin(a) + (h - 0.2) * (1 - q / 6) ** 2]); }
    return o;
  };
  const skins = dragon.map((_, i) => skin(i));
  for (const m of [-1, 1]) {
    const side = (mat, a, b, v0) => S.patch({ mat, rows: n, cols: b - a, at: (i, j) => D(i, m * skins[i][a + j][0], skins[i][a + j][1]), uv: (i, j) => [v0 + j / 6, dragon[i].s / 5.8], out: add([0, 0, 0], dragon[n >> 1].r, m) });
    side('gold', 0, 2, 0); side('hide', 2, 6, 0); side('belly', 6, 8, 0);
  }
  for (let i = 0; i < 14; i++) { const s = 9 + i * 7.6; peach(onPath(dragon, s, Math.sin(i * 0.9) * 1.3, 0.75 + 0.15 * Math.abs(Math.sin(i * 0.9)))); }
  peach(onPath(dragon, 78, 2.15, 1.55), true); // high on the outside wall of the third bend
  for (const s of [20, 54]) { // gold chevrons that fling you along the spine
    const f = dragon.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a));
    boosts.push({ p: f.p, dir: f.f, r: f.r, s: f.s, half: 1.35, long: 2.2, path: dragon, lift: (x, d) => rim(d) * (Math.abs(x) / W) ** 2.4 });
  }
  section("The Dragon's Back", 6);

  // 5b. Nimbus Crossing: a treasure route off the side of the second court ---
  // Two golden clouds ferry back and forth; the far ledge drops you into the dragon's third bend.
  const NZ = -89.3, nimbus = [{ x: 10.8, y: -7.85, phase: 0 }, { x: 27.8, y: -9.2, phase: 2.2 }].map((c) => ({ ...c, r: 2.3, at: (t) => c.x + (3.6 * Math.tanh(1.4 * Math.sin((t / 9) * Math.PI * 2 + c.phase))) / Math.tanh(1.4) })); // they linger about two seconds at each dock
  nimbus.forEach((c, i) => moving(`nimbus${i}`, 'nimbus', {
    grip: 1.6, bounce: 0.1, pose: (t) => ({ p: [c.at(t), c.y + 0.12 * Math.sin(t * 1.7 + i), NZ], q: [0, 0, 0, 1] }),
  }, (B) => { // a shallow dish, so the ball settles
    const prof = [[0.001, 0], [0.8, 0.01], [1.5, 0.08], [2, 0.22], [c.r, 0.36]];
    lathe(B, { mat: 'nimbus', segs: 40, profile: prof, out: [0, 1, 0], uv: (a, j) => { const k = (prof[a][0] / c.r) * 0.5, q = (j / 40) * Math.PI * 2; return [0.5 + k * Math.cos(q), 0.5 + k * Math.sin(q)]; } });
    lathe(B, { mat: 'gold', segs: 40, profile: [[c.r, 0.36], [c.r + 0.1, 0.2], [c.r - 0.2, -0.2]] });
  }));
  const lotus = { c: [19.3, -8.3, NZ], r: 2.2 };
  lathe(S, { mat: 'plaza', segs: 40, at: lotus.c, profile: [[0.001, 0], [1, 0], [lotus.r, 0]], out: [0, 1, 0], uv: (i, j) => { const a = (j / 40) * Math.PI * 2, k = [0, 1, lotus.r][i] / lotus.r / 2; return [0.5 + k * Math.cos(a), 0.5 + k * Math.sin(a)]; } });
  lathe(S, { mat: 'gold', segs: 40, at: lotus.c, profile: [[lotus.r, 0], [lotus.r, -0.18], [lotus.r - 0.3, -0.5]] });
  const ledge = framesFrom(spline([[34.3, -9.9, NZ], [37.5, -10.1, NZ - 0.1], [40, -10.3, NZ - 0.8], [42.2, -10.45, NZ - 1.9]], 0.6)); // curls in over the wall
  slab(S, ledge, { w: 2.5, mat: 'plank', thick: 0.45, border: 0.18 });
  peach([lotus.c[0], lotus.c[1] + 0.85, NZ], true);
  for (const [x, y] of [[9, -6.95], [12.6, -6.95], [26, -8.55], [29.6, -8.55], [36, -9.3]]) peach([x, y, NZ]);
  peach([40.4, -9.6, NZ - 1]);

  // 6. Bell Walk -----------------------------------------------------------
  const court3 = straight(61, -118, -126, () => -17.2, 1);
  slab(S, court3, { w: 8, thick: 1 });
  checkpoints.push({ p: [61, -17.2, -122], yaw: 0, half: [4, 4] });
  const walk = straight(61, -126, -152, () => -17.2, 1);
  // Planks under each bell with a low lip, and between the bells a railed square to stand on and watch the swing.
  const plankW = 3.6, padW = 6.2, legs = [[-126, -133.3], [-137.1, -140.9], [-144.7, -152]], rests = [[-133.3, -137.1], [-140.9, -144.7]];
  for (const [a, b] of legs) { const f = straight(61, a, b, () => -17.2, 1); slab(S, f, { w: plankW, mat: 'plank', thick: 0.5, border: 0.24 }); for (const s of [-1, 1]) kerb(S, f, s * (plankW / 2 - 0.12), { h: 0.24, t: 0.24, mat: 'gilt' }); }
  for (const [a, b] of rests) {
    const f = straight(61, a, b, () => -17.2, 1); slab(S, f, { w: padW, thick: 0.8 });
    for (const s of [-1, 1]) { kerb(S, f, s * (padW / 2 - 0.15), { h: 0.55 }); for (const z of [a - 0.15, b + 0.15]) kerb(S, framesFrom([[61 + s * plankW / 2, -17.2, z], [61 + s * (padW / 2 - 0.3), -17.2, z]]), 0, { h: 0.55 }); }
  }
  const bells = [-131.5, -139, -146.5].map((z, i) => ({ pivot: [61, -10.2, z], phase: i * 2.1, period: 3.4, swing: 0.95, arm: 4.4 }));
  for (const b of bells) { b.angle = (t) => b.swing * Math.sin((t / b.period) * Math.PI * 2 + b.phase); b.mouth = (t) => { const a = b.angle(t), l = b.arm + 1.1; return [b.pivot[0] + l * Math.sin(a), b.pivot[1] - l * Math.cos(a), b.pivot[2]]; }; }
  bells.forEach((b, i) => moving(`bell${i}`, 'bell', {
    bounce: 0.7, kick: 3,
    pose: (t) => ({ p: b.pivot, q: quatAxis(0, 0, 1, b.angle(t)) }),
  }, (B) => {
    const y = -b.arm;
    lathe(B, { mat: 'bronze', profile: [[0.3, y + 0.25], [0.62, y + 0.1], [0.8, y - 0.35], [0.88, y - 1], [1.02, y - 1.45], [1.2, y - 1.7]], uv: (a, j) => [(j / 28) * 4, a / 5] });
    lathe(B, { mat: 'gold', profile: [[1.2, y - 1.7], [1.2, y - 1.84]] });
    lathe(B, { mat: 'bronze', profile: [[1.2, y - 1.84], [0.5, y - 1.7], [0.001, y - 1.66]], out: [0, -1, 0] });
    lathe(B, { mat: 'gold', segs: 10, profile: [[0.07, 0], [0.07, y + 0.3]], solid: false });
  }));
  for (const z of [-128.5, -135.2, -142.8, -150]) peach([61, -16.45, z]);
  section('Bell Walk', 7);

  // Then the long middle of the course, which walks from land to land with a cursor -----------------
  const court4 = straight(61, -152, -157, () => -17.2, 1);
  slab(S, court4, { w: 6.5, thick: 1 });
  checkpoints.push({ p: [61, -17.2, -154.5], yaw: 0, half: [3.3, 2.5] });
  const waltz = framesFrom([[0, 0, -27], [0, 0, -31.9], [6.2, -0.6, -38.1], [0, -1.2, -44.3], [0, -2, -49]]);
  track.push({ fr: terrace, w: 10, cls: 'a' }, { fr: bridge, w: 4, cls: 'b' }, { fr: waltz, w: 0, cls: 'n' }, { fr: court1, w: 8, cls: 'a' }, { fr: slope, w: 11, cls: 'b' }, { fr: court2, w: 9, cls: 'a' }, { fr: dragon, w: 6, cls: 'd' },
    { fr: court3, w: 8, cls: 'a' }, { fr: walk, w: 4, cls: 'b' }, { fr: court4, w: 6.5, cls: 'a' });
  const C = new Cursor([61, -17.2, -157], 0), J = journey(C, { S, moving, peach, checkpoints, boosts, track });
  for (const z of J.zones) { section(z.name, z.from); parts.push(...z.parts); }

  // The last leap, and the Moon Gate ---------------------------------------
  section('Moon Gate Leap', track.length);
  const [ex, ey, ez] = C.p, F = (x, y, z) => [ex + x, ey + y, ez + z], X0 = (x, a, b, y, n) => straight(ex + x, ez + a, ez + b, (k, d) => ey + y(k, d), n);
  if (Math.abs(C.yaw) > 1e-6) throw new Error(`the course must end facing -z, not ${C.yaw}`);
  const court5 = X0(0, 0, -7, () => 0, 1);
  slab(S, court5, { w: 7, thick: 1 });
  checkpoints.push({ p: F(0, 0, -3.5), yaw: 0, half: [3.5, 3.5] });
  const ramp = X0(0, -7, -23, (k, d) => (d < 11 ? -3.8 * smooth(d / 11) : -3.8 + ((d - 11) / 5) ** 2), 32);
  slab(S, ramp, { w: 4.8, mat: 'tileRed', thick: 0.5 });
  for (const s of [-1, 1]) kerb(S, ramp, s * 2.27, { h: 0.3, t: 0.26, mat: 'gilt' }); // a lip down both sides, so the leap is about speed and aim and not about staying on
  const plaza = { c: F(0, -5.3, -40), r: 9 };
  lathe(S, { mat: 'plaza', segs: 64, at: plaza.c, profile: [[0.001, 0], [4, 0], [plaza.r - 0.35, 0]], out: [0, 1, 0], uv: (i, j) => { const a = (j / 64) * Math.PI * 2, k = [0, 4, plaza.r - 0.35][i] / plaza.r / 2; return [0.5 + k * Math.cos(a), 0.5 + k * Math.sin(a)]; } });
  lathe(S, { mat: 'border', segs: 64, at: plaza.c, profile: [[plaza.r - 0.35, 0], [plaza.r, 0]], out: [0, 1, 0] });
  lathe(S, { mat: 'gold', segs: 64, at: plaza.c, profile: [[plaza.r, 0], [plaza.r, -0.2]] });
  lathe(S, { mat: 'lacquer', segs: 64, at: plaza.c, profile: [[plaza.r, -0.2], [plaza.r - 0.4, -1.1]] });
  const arc = framesFrom(Array.from({ length: 41 }, (_, i) => { const a = -0.35 + (i / 40) * (Math.PI + 0.7); return [plaza.c[0] + (plaza.r - 0.2) * Math.cos(a), plaza.c[1], plaza.c[2] - (plaza.r - 0.2) * Math.sin(a)]; }));
  kerb(S, arc, 0, { h: 0.7, t: 0.3 });
  const goal = { p: F(0, -5.3, -41), r: 2.3 };
  for (const x of [-1, 1]) kerb(S, X0(x * 2.75, -40.6, -41.4, () => -5.3, 1), 0, { h: 2.2, t: 0.9, draw: false }); // the feet of the moon gate
  for (let i = 0; i < 4; i++) peach(F(0, -2.1 - 0.28 * (i - 0.8) ** 2, -25 - i * 2.4));
  track.push({ fr: court5, w: 7, cls: 'a' }, { fr: ramp, w: 4.8, cls: 'b' }, { fr: framesFrom([F(0, -2.8, -23), F(0, -2.6, -28), F(0, -5.3, -34), plaza.c]), w: 0, cls: 'n' });

  const { line, length: far } = measure({ track, sections, checkpoints, winds: J.winds, flames: J.flames });

  bodies.unshift(new Body({ name: 'stage', tris: S.tris, mats: S.mats }));
  parts.unshift(...S.parts);

  // A racing line. The tests and the title-screen demo both drive it.
  const way = (p, speed, extra) => ({ p, speed, ...extra });
  const along = (fr, from, to, gap, speed, x = () => 0) => { const o = []; for (let s = from; s <= to; s += gap) o.push(way(onPath(fr, s, x(s)), typeof speed === 'function' ? speed(s) : speed)); return o; };
  const bellClear = (i, lead) => (t) => {
    for (let k = 0; k < 6; k++) { const b = bells[i], a = b.swing * Math.sin(((t + lead - 0.3 + k * 0.12) / b.period) * Math.PI * 2 + b.phase); if (Math.abs((b.arm + 1) * Math.sin(a)) < 2.9) return false; }
    return true;
  };
  const past = (k) => (t) => k * Math.sin((t + 0.3) * 1.3) < 0; // go round the sliding drum on its far side
  const route = [
    ...along(terrace, 5, 12, 2, 6), ...along(bridge, 1, 19, 2, 8),
    way([0, 0, -29.5], 5), way([1.6, 0, -33], 4.5), way([4.2, 0, -36], 4.5), way([6, 0, -38.5], 4), way([4.6, 0, -40.6], 4.5), way([2, 0, -43], 4.5), way([0.3, 0, -46], 5), way([0, 0, -50], 5),
    way([0, 0, -56], 5), way([2.1, 0, -60], 5), way([1.7, 0, -64.5], 4.5), way([0, 0, -67.2], 4), way([-3.6, 0, -70.6], 4.5, { r: 0.8, flip: past(1) }), way([-3.4, 0, -72.4], 4, { flip: past(1) }), way([-0.8, 0, -74.6], 4), way([0, 0, -77.4], 4), way([-3.6, 0, -79.8], 4.5, { r: 0.8, flip: past(-1) }), way([-3.4, 0, -82], 5, { flip: past(-1) }), way([1.5, 0, -86], 5), way([0, 0, -91], 6),
    ...along(dragon, 1, len - 1, 2.5, (s) => (s < len - 14 ? 11 : 7)),
    way([61, 0, -122], 4), way([61, 0, -126.6], 2, { wait: bellClear(0, 0.85) }), way([61, 0, -135.2], 7, { wait: bellClear(1, 0.75), r: 0.8 }), way([61, 0, -142.8], 7, { wait: bellClear(2, 0.75), r: 0.8 }), way([61, 0, -150], 7), way([61, 0, -156], 7),
    ...J.route,
    way(F(0, 0, -3.5), 7), way(F(0, 0, -6), 7), way(F(0, 0, -14), 30), way(F(0, 0, -23), 30), way(F(0, 0, -38), 9), way(F(0, 0, -44), 8),
  ];

  return {
    parts, bodies, peaches, checkpoints, sections, goal, route, boosts, nimbus, lotus, ambush, track, line, length: far,
    zones: Object.fromEntries(J.zones.map((z) => [z.id, z])), flames: J.flames, winds: J.winds, flings: J.flings,
    start: { p: [0, 0, 3.2], yaw: 0 }, timeLimit: 60, end: C.p,
    paths: { ledge, terrace, spur, nest, bridge, court1, slope, court2, dragon, court3, walk, court4, ramp, arc },
    parasols, drums: drums.map((d, i) => ({ ...d, body: `drum${i}` })), bells, plaza, dragonRim: rim, dragonW: W,
  };
}
