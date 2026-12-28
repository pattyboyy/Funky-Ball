// Can all seven golden peaches be carried out in one run? One driver takes the first four, another the last three.
import { buildLevel } from '../src/level.js';
import { Game } from '../src/game.js';
import { Hunter, rest } from './driver.mjs';
import { RANKS } from '../src/seals.js';

const level = buildLevel(), D = level.paths.dragon, [a, b] = level.nimbus, NZ = level.lotus.c[2], gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), at = (s) => D.reduce((p, q) => (Math.abs(q.s - s) < Math.abs(p.s - s) ? q : p));
const late = rest(level, { gold: true }), greedy = rest(level, { gold: true, plain: true });
const plank = [[-4, -1.5, 4], [-8, -1.5, 3.2], [-12.4, -1.5, 2.4], [-9, -1.5, 3], [-3.5, -1.5, 3.5], [0, -4.5, 5]];
function run(offset, leap, wall, greed) {
  const g = new Game(level), clear = level.route.findIndex((w) => w.p[0] > 60 && w.p[2] === -122); g.world.setTime(offset);
  let k = 0, leg = -1, i = level.route.findIndex((w) => w.p[2] < -52), mode = 'plank', since = 0;
  const go = (m) => { mode = m; since = g.world.t; if (m === 'home' && !pilot) { pilot = new Hunter(level, greed ? greedy : late, greed ? 1.25 : 1); pilot.go(0, g.world.t); } }; let pilot = null;
  while (g.state !== 'goal' && g.state !== 'timeup' && g.falls < 5) {
    if (pilot) { const ev = []; g.tick(pilot.steer(g), ev); for (const e of ev) if (e.type === 'respawn') pilot.restart(g.ball, g.world.t); continue; }
    const { p, v } = g.ball, t = g.world.t; let x = p[0], z = p[2], sp = 5;
    if (mode === 'plank') { [x, z, sp] = plank[k]; if (Math.hypot(x - p[0], z - p[2]) < 0.8 && (k !== 2 || g.got[gold[0].i])) { if (++k === plank.length) go('leap'); } }
    if (mode === 'leap') { x = 0; z = p[2] - 4; sp = p[2] > -19 ? 8 : leap; if (p[2] < -46) sp = 4; if (p[2] < -52) go('drums'); }
    if (mode === 'drums' || mode === 'home') {
      let w = level.route[i]; const last = level.route.length - 1;
      if (t - since > 5) { since = t; let best = 1e9; level.route.forEach((q, j) => { const d = Math.hypot(q.p[0] - p[0], q.p[2] - p[2]); if (d < best) { best = d; i = j; } }); w = level.route[i]; }
      const flip = w.flip && w.flip(t) ? -1 : 1; x = w.p[0] * flip; z = w.p[2]; sp = w.speed;
      const n = level.route[Math.min(i + 1, last)].p, px = n[0] - x, pz = n[2] - z, dx = x - p[0], dz = z - p[2], hold = w.wait && !w.wait(t);
      if (hold) sp = Math.min(sp, Math.hypot(dx, dz) * 1.6);
      else if (i < last && Math.hypot(dx, dz) < 4 && -(dx * px + dz * pz) / (Math.hypot(px, pz) || 1) > -(w.r ?? 1.2)) { i++; since = t; }
      if (mode === 'drums' && p[2] < -86) { go('cloud'); leg = 0; }
    }
    if (mode === 'cloud') {
      if (leg === 0 && a.at(t) < a.x - 3.2 && p[0] > 3) leg = 1;
      if (leg === 1 && p[0] > 7 && a.at(t) > a.x + 3.2) leg = 2;
      if (leg === 2 && b.at(t) < b.x - 3.2 && p[0] > 19.6 && g.got[gold[3].i]) leg = 3;
      if (leg === 3 && p[0] > 23.5 && b.at(t) > b.x + 3.2) leg = 4;
      z = NZ; x = [3.7, a.at(t + 0.2), g.got[gold[3].i] ? 20.5 : 19.3, b.at(t + 0.2), 0][leg]; sp = Math.min(4.5, Math.hypot(x - p[0], z - p[2]) * 1.7);
      if (leg === 4) { const c = level.paths.ledge.find((f) => f.p[0] > p[0] + 1.2)?.p ?? [43.5, 0, -92]; x = c[0]; z = c[2]; sp = 7; if (p[0] > 44) go('back'); }
    }
    if (mode === 'back' || mode === 'wall') { // the clouds drop you in just before the peach, too slow for the wall: roll back up the dragon and take a run at it
      const s = D.reduce((q, r) => (dist(r.p, p) < dist(q.p, p) ? r : q)).s, up = mode === 'back', q = at(s + (up ? -4 : 4)), side = !up && s > 62 && s < 79 && !g.got[gold[2].i] ? wall.side : 0;
      x = q.p[0] + q.r[0] * side; z = q.p[2] + q.r[2] * side; sp = up ? 7 : g.got[gold[2].i] ? 10 : wall.speed;
      if (up && s < 50) go('wall');
      if (!up && s > D.at(-1).s - 3) { go('home'); i = clear; }
    }
    const dx = x - p[0], dz = z - p[2], d = Math.hypot(dx, dz) || 1; let ax = ((dx / d) * sp - v[0]) * 0.55, az = ((dz / d) * sp - v[2]) * 0.55; const m = Math.max(1, Math.hypot(ax, az));
    const ev = []; g.tick([ax / m, az / m], ev);
    for (const e of ev) if (e.type === 'respawn') { if (g.checkpoint < 0) { k = 0; go(g.got[gold[0].i] ? 'leap' : 'plank'); } else if (g.checkpoint === 0) { go('drums'); i = level.route.findIndex((w) => w.p[2] < -52); } else if (g.checkpoint === 1) { go('cloud'); leg = 0; } else { go('home'); i = clear; } }
  }
  return g;
}
const runs = []; for (const side of [1.6, 2.2]) for (const speed of [13, 16]) for (let k = 0; k < 4; k++) runs.push({ side, speed, g: run(k * 1.7, 12 + (k % 2) * 1.5, { side, speed }, k > 1) }); // half of them sweep up plain peaches as well
const all = runs.filter(({ g }) => g.state === 'goal' && g.gold === gold.length);
if (process.argv.includes('-v')) for (const { side, speed, g } of runs) console.log(side, speed, g.state, 'gold', gold.map((q) => +g.got[q.i]).join(''), 'falls', g.falls, 'left', g.time.toFixed(1), 'score', g.score, g.ball.p.map((x) => x.toFixed(0)).join('/'));
console.log(`${all.length ? 'ok  ' : 'FAIL'} all ${gold.length} golden peaches in one finished run: ${all.length}/${runs.length} tries${all.length ? `, best ${Math.max(...all.map(({ g }) => g.score)).toLocaleString('en')} points` : ''}`);
const top = Math.max(...runs.filter(({ g }) => g.state === 'goal').map(({ g }) => g.score)), reached = top >= RANKS[0][0];
console.log(`${reached ? 'ok  ' : 'FAIL'} the top rank, ${RANKS[0][1]} at ${RANKS[0][0].toLocaleString('en')}, can be reached: best run ${top.toLocaleString('en')}`);
process.exit(all.length && reached ? 0 : 1);
