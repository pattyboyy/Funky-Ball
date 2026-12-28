// Can each golden peach actually be taken, and survived? node test/gold.mjs
import { buildLevel } from '../src/level.js';
import { Game } from '../src/game.js';
import { STEP } from '../src/physics.js';
import { Hunter, rest, golden } from './driver.mjs';

const level = buildLevel(), gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold);
let bad = 0;
// Drive toward a list of [x, z, speed] points from a given start; report what was collected.
function drive(start, pts, seconds = 9, t0 = 0) {
  const g = new Game(level); g.world.setTime(t0); g.spawn(); g.state = 'play'; g.ball.p = [...start]; g.footing = start[1] - 0.5;
  let k = 0;
  for (let s = 0; s < seconds && g.state === 'play'; s += STEP) {
    const [x, z, v] = pts[k], dx = x - g.ball.p[0], dz = z - g.ball.p[2], d = Math.hypot(dx, dz) || 1;
    if (d < 0.9 && k < pts.length - 1) k++;
    let ax = ((dx / d) * v - g.ball.v[0]) * 0.55, az = ((dz / d) * v - g.ball.v[2]) * 0.55; const m = Math.hypot(ax, az); if (m > 1) { ax /= m; az /= m; }
    g.tick([ax, az], []);
  }
  return g;
}
const report = (name, i, make) => {
  let got = 0, lived = 0; const n = 12;
  for (let k = 0; k < n; k++) { const g = make(k); if (g.got[i]) { got++; if (g.state === 'play') lived++; } }
  const ok = lived > 0; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: taken ${got}/${n}, survived ${lived}/${n}`);
};
report('terrace plank', gold[0].i, (k) => drive([0, 0.5, 3], [[-4, -1.5, 4], [-8, -1.5, 3 + k * 0.1], [-12.5, -1.5, 2.5]]));
report('parasol gap', gold[1].i, (k) => drive([0, 1.7, -19], [[0, -34, 9 + k * 0.7], [0, -42, 9 + k * 0.7], [0, -52, 4]], 6, k));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), D = level.paths.dragon, at = (s) => D.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a));
report('dragon wall', gold[2].i, (k) => { // ride the outside wall through the third bend, then settle back to the middle
  const g = new Game(level), f = at(50); g.spawn(); g.state = 'play'; g.ball.p = f.p.map((v, i) => v + f.u[i] * 0.6); g.ball.v = f.f.map((v) => v * 11); g.footing = f.p[1];
  for (let t = 0; t < 7 && g.state === 'play'; t += STEP) {
    const s = D.reduce((a, b) => (dist(b.p, g.ball.p) < dist(a.p, g.ball.p) ? b : a)).s, q = at(s + 4), x = s > 62 && s < 79 ? 1.4 + k * 0.1 : 0, v = 12 + k * 0.7;
    if (s > 100) break;
    const dx = q.p[0] + q.r[0] * x - g.ball.p[0], dz = q.p[2] + q.r[2] * x - g.ball.p[2], d = Math.hypot(dx, dz) || 1;
    let ax = ((dx / d) * v - g.ball.v[0]) * 0.55, az = ((dz / d) * v - g.ball.v[2]) * 0.55; const m = Math.hypot(ax, az); if (m > 1) { ax /= m; az /= m; }
    g.tick([ax, az], []);
  }
  return g;
});
// Ride both golden clouds, take the lotus peach, and drop onto the dragon.
let through = 0;
report('nimbus crossing', gold[3].i, (k) => {
  const g = new Game(level), [a, b] = level.nimbus, z = level.lotus.c[2]; g.checkpoint = 1; g.spawn(); g.world.setTime(k * 0.61); g.state = 'play'; g.ball.p = [1, -6.7, z]; g.ball.v = [0, 0, 0];
  let leg = 0;
  for (let s = 0; s < 40 && g.state === 'play'; s += STEP) {
    const t = g.world.t, x = g.ball.p[0], v = 4.5;
    if (leg === 0 && a.at(t) < a.x - 3.2 && x > 3) leg = 1;
    if (leg === 1 && x > 7 && a.at(t) > a.x + 3.2) leg = 2;
    if (leg === 2 && b.at(t) < b.x - 3.2 && x > 19.6) leg = 3;
    if (leg === 3 && x > 23.5 && b.at(t) > b.x + 3.2) leg = 4;
    if (leg === 4 && x > 58) break;
    const inLane = leg === 4 && x > 42.5, c = inLane ? at(D.reduce((p, q) => (dist(q.p, g.ball.p) < dist(p.p, g.ball.p) ? q : p)).s + 4).p : leg === 4 ? level.paths.ledge.find((f) => f.p[0] > x + 1.2)?.p ?? [43.5, 0, -92] : [0, 0, z];
    const tx = leg === 4 ? c[0] : [3.7, a.at(t + 0.2), 20.5, b.at(t + 0.2)][leg], dx = tx - x, dz = c[2] - g.ball.p[2], d = Math.hypot(dx, dz) || 1, w = leg === 4 ? 7 : Math.min(v, d * 1.7);
    let ax = ((dx / d) * w - g.ball.v[0]) * 0.55, az = ((dz / d) * w - g.ball.v[2]) * 0.55; const m = Math.hypot(ax, az); if (m > 1) { ax /= m; az /= m; }
    g.tick([ax, az], []);
  }
  if (g.state === 'play' && g.ball.p[0] > 57 && g.ball.p[1] > -17) through++; // still on the dragon, a bend later
  if (process.argv.includes('-v')) console.log('   ', k, 'leg', leg, g.state, g.ball.p.map((q) => q.toFixed(1)).join(' '), 't', g.world.t.toFixed(1), 'gold', g.gold);
  return g;
});
console.log(`${through ? 'ok  ' : 'FAIL'} nimbus route reaches the dragon ${through}/12`); if (!through) bad++;
// The three in the long middle: the chess general's, the lotus flower's, and the one on the river's outer bank.
const G = golden(level), route = rest(level, { gold: true }), names = ['chess palace', 'lotus flower', 'river bank'];
{ const took = [0, 0, 0], lived = [0, 0, 0], n = 8;
  for (let k = 0; k < n; k++) for (const [j, cp] of [[0, 5], [1, 8], [2, 14]]) { const g = new Game(level), b = new Hunter(level, route); g.checkpoint = cp; g.spawn(); g.world.setTime(k * 0.77); b.restart(g.ball, g.world.t); let since = 0; while (g.falls === 0 && g.elapsed < 60 && g.state !== 'goal' && since < 3) { g.tick(b.steer(g), []); if (g.got[G[4 + j].i]) since += STEP; } if (g.got[G[4 + j].i]) { took[j]++; if (!g.falls) lived[j]++; } }
  names.forEach((name, j) => { if (!lived[j]) bad++; console.log(`${lived[j] ? 'ok  ' : 'FAIL'} ${name}: taken ${took[j]}/${n}, survived ${lived[j]}/${n}`); }); }
process.exit(bad ? 1 : 0);
