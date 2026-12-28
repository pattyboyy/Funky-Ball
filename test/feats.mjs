// Can every seal really be earned? Specialist drivers go after each one in full runs of the course.
import { buildLevel, onPath } from '../src/level.js';
import { Game, Bot } from '../src/game.js';
import { SEALS, earned } from '../src/seals.js';
import { Hunter, Daredevil, rest } from './driver.mjs';

const level = buildLevel(), D = level.paths.dragon, seen = new Map(); let bad = 0, top = { score: 0 }, most = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) bad++; };
const way = (x, z, speed, extra) => ({ p: [x, 0, z], speed, ...extra });

const want = (i, speed = 4, give) => ({ p: level.peaches[i].p, want: i, speed, give });
const base = level.route, seq = (a, b, speed, give) => Array.from({ length: b - a + 1 }, (_, i) => want(a + i, speed, give));
const tail = rest(level, { plain: true });
const picker = [...seq(1, 4, 5), ...seq(5, 10, 5), way(0, -29, 4), want(12), want(11), want(13), way(3, -35, 4), want(14), want(15), want(16), way(3.4, -41.2, 4), want(17), want(19), want(18), way(0, -48.4, 4), way(0, -56, 5),
  want(21), way(0, -59.3, 3), want(22), way(2, -63, 4), want(23), want(24), way(0, -68.4, 3), want(25), way(1.9, -72.6, 4), want(26), want(27), way(0, -77.6, 3), want(28), way(1.8, -83, 4), way(0, -88, 5), way(0, -92, 6), ...seq(29, 42, 7, 3), way(61, -117, 5), ...tail];
function run({ route, pace = 1, offset = 0, hunt = false }) {
  const g = new Game(level), b = new Hunter(level, route, pace); g.world.setTime(offset); b.go(0, offset); let since = 0, target = -1;
  while (g.state !== 'goal' && g.state !== 'timeup') {
    let s = b.steer(g); const p = g.ball.p;
    if (hunt && !g.thunder && p[2] < -58 && p[2] > -86 && p[0] < 6) { // go for the nearest drum not struck yet
      const at = (i) => g.world.bodies.find((q) => q.name === level.drums[i].body).now.p;
      if (target < 0 || g.struck[target] || g.world.t - since > 5) { target = level.drums.map((_, i) => i).filter((i) => !g.struck[i] && i !== target).sort((i, j) => at(j)[2] - at(i)[2] || 0)[0] ?? target; since = g.world.t; }
      const q = at(target), dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz), v = 5; let ax = ((dx / d) * v - g.ball.v[0]) * 0.55, az = ((dz / d) * v - g.ball.v[2]) * 0.55; const m = Math.max(1, Math.hypot(ax, az)); s = [ax / m, az / m]; b.since = g.world.t;
    }
    const ev = []; g.tick(s, ev); for (const e of ev) if (e.type === 'respawn') b.restart(g.ball, g.world.t);
  }
  const got = earned(g); for (const id of got) seen.set(id, (seen.get(id) ?? 0) + 1);
  if (g.state === 'goal') { if (g.score > top.score) top = { score: g.score, count: g.count, gold: g.gold, left: g.time.toFixed(1), thunder: g.thunder, pearled: g.pearled, falls: g.falls }; most = Math.max(most, g.count); }
  return g;
}
const many = (n, o) => Array.from({ length: n }, (_, i) => run({ ...o, offset: i * 0.9 }));
const tell = (name, list) => { const w = list.filter((g) => g.state === 'goal'); console.log(`     ${name}: ${w.length}/${list.length} finish, peaches ${Math.min(...w.map((g) => g.count))}-${Math.max(...w.map((g) => g.count))}, falls ${w.reduce((n, g) => n + g.falls, 0)}, thunder ${w.filter((g) => g.thunder).length}, pearl ${w.filter((g) => g.pearled).length}, score up to ${Math.max(...w.map((g) => g.score))}`); };
const part = process.argv.find((a) => a.startsWith('part='))?.slice(5), A = !part || part === '1', B = !part || part === '2'; // three parts that can run side by side
if (A) for (const pace of [1, 1.4]) tell(`racing line x${pace}`, many(8, { route: base, pace }));
if (B) tell('peach hunter x1.25', many(10, { route: picker, pace: 1.25 }));
if (B) tell('drummer', many(6, { route: base, hunt: true }));
// A master's run: the plank, the leap over the parasols, every drum, then down the dragon after the pearl.
const plank = [way(0, 2, 5), way(-4, -1.5, 4), way(-8, -1.5, 3.4, { r: 0.6 }), want(0, 2.6), way(-10, -1.5, 3, { r: 0.6 }), way(-7, -1.5, 3.4), way(-3, -1.5, 4), want(2, 4), want(3, 5), want(4, 6)];
const leap = (v) => [want(5, 7), want(6, 7), want(7, 8), way(0, -19, 9), way(0, -34, v), way(0, -42, v), way(0, -51, 4)];
const court = base.findIndex((w) => w.p[2] < -52), neck = base.findIndex((w) => w.p[1] < -6), end = base.findIndex((w, i) => i > neck && w.p[1] === 0);
const master = (v, dash) => [...plank, ...leap(v), ...base.slice(court, neck), ...base.slice(neck, end).map((w, i) => ({ ...w, speed: i < end - neck - 6 ? dash : 7 })), ...base.slice(end)];
if (B) { const runs = []; for (const v of [11.5, 12.5, 14]) for (let i = 0; i < 4; i++) runs.push(run({ route: master(v, 17), offset: i * 0.7, hunt: true })); tell('master run', runs); if (process.argv.includes('-s')) for (const g of runs) if (g.state !== 'goal') console.log('     stuck', g.state, g.ball.p.map((x) => x.toFixed(1)).join(','), 'v', Math.hypot(...g.ball.v).toFixed(1), 'drums', g.struck.map(Number).join(''), 'falls', g.falls); console.log('     golden taken per run:', runs.map((g) => g.gold).join(' ')); }
// The bell dancer stops before each bell, learns when to go by trying every moment of its swing, and then goes.
if (A) { const stop = (i) => level.bells[i].pivot[2] + 3.75, pace = 4.6, period = level.bells[0].period, c = (x) => Math.max(-1, Math.min(1, x));
  const to = (g, z, v) => { const { p, v: w } = g.ball; return [c((61 - p[0] - w[0]) * 0.6), c((Math.max(-v, Math.min(v, (z - p[2]) * 2)) - w[2]) * 0.6)]; };
  const best = level.bells.map((b, i) => { let pick = 0, near = 9; for (let k = 0; k < 68; k++) { const g = new Game(level), t0 = (k / 68) * period; g.checkpoint = 2; g.spawn(); g.world.setTime(t0); g.state = 'play'; g.ball.p = [61, -16.7, stop(i)]; g.footing = -17.2; g.shaves.fill(false); let ok = false, hit = false; for (let q = 0; q < 700 && !ok && !hit; q++) { const ev = []; g.tick(to(g, b.pivot[2] - 9, pace), ev); for (const e of ev) { if (e.type === 'shave') { ok = true; if (Math.abs(e.gap - 0.42) < near) { near = Math.abs(e.gap - 0.42); pick = t0; } } if (e.type === 'hit' && e.body.tag === 'bell') hit = true; } } } return pick; });
  let clean = 0; const n = 5;
  for (let k = 0; k < n; k++) { const g = new Game(level); g.checkpoint = 2; g.spawn(); g.world.setTime(k * 0.83); let i = 0, off = false; const b = new Bot(level, 1);
    while (g.state !== 'goal' && g.state !== 'timeup') { let s = [0, 0]; const z = g.ball.p[2], still = Math.hypot(...g.ball.v) < 0.08;
      if (i < 3) { if (!off && still && Math.abs(z - stop(i)) < 0.06) { const d = ((g.world.t - best[i]) % period + period) % period; if (d < 0.02) off = true; } s = off ? to(g, level.bells[i].pivot[2] - 9, pace) : to(g, stop(i), 4); if (off && z < level.bells[i].pivot[2] - 2.65) { off = false; i++; if (i === 3) b.restart(g.ball, g.world.t); } } else s = b.steer(g);
      const ev = []; g.tick(s, ev); for (const e of ev) if (e.type === 'respawn') { if (g.checkpoint > 2) b.restart(g.ball, g.world.t); else { i = 0; off = false; } } }
    if (g.shaves.every(Boolean)) clean++; for (const id of earned(g)) seen.set(id, (seen.get(id) ?? 0) + 1); }
  console.log(`     bell dancer: all three close shaves in ${clean}/${n} runs`); }
// The daredevil takes the general, runs at the wine jars and follows the stars.
if (part !== '1' && part !== '2') { const runs = Array.from({ length: 12 }, (_, i) => { const g = new Game(level), b = new Daredevil(level, 1.25); g.world.setTime(i * 1.1); b.go(0, i * 1.1);
  while (g.state !== 'goal' && g.state !== 'timeup') { const ev = []; g.tick(b.steer(g), ev); for (const e of ev) if (e.type === 'respawn') b.restart(g.ball, g.world.t); } for (const id of earned(g)) seen.set(id, (seen.get(id) ?? 0) + 1); return g; });
  console.log(`     daredevil: ${runs.filter((g) => g.state === 'goal').length}/${runs.length} finish, general ${runs.filter((g) => g.mated).length}, jars ${runs.map((g) => g.jars).join(' ')}, stars ${runs.map((g) => g.stars.filter(Boolean).length).join(' ')}, falls ${runs.reduce((n, g) => n + g.falls, 0)}`); }
// Ordinary runs should not get the new feats by luck, and practice must earn nothing.
if (part === '3') { const runs = Array.from({ length: 12 }, (_, i) => { const g = new Game(level), b = new Bot(level, i % 2 ? 1 : 1.4); g.startAt(4); g.time = 400; g.world.setTime(i * 1.7); b.restart(g.ball, g.world.t); while (g.state !== 'goal' && g.state !== 'timeup') { const ev = []; g.tick(b.steer(g), ev); for (const e of ev) if (e.type === 'respawn') b.restart(g.ball, g.world.t); } return g; });
  const luck = runs.reduce((n, g) => n + g.feats, 0); check(luck <= 3, `${luck} of 36 middle feats fell to drivers who were not trying`);
  check(runs.every((g) => g.state === 'goal' && g.practice && earned(g).length === 0), `practice from a flag can be finished (${runs.length} runs) and earns no seals`);
  const g = runs[0]; g.jars = 9; g.mated = { p: [0, 0, 0], v: [0, 0, 0] }; g.world.remove(g.world.bodies.at(-1)); g.reset(); check(!g.practice && !g.jars && !g.mated && g.world.gone.size === 0 && g.checkpoint === -1, 'a new run puts the general, the jars and the stars back'); }
if (process.argv.includes('-v')) console.log(top, most, seen);
const here = part ? { 1: ['steady', 'unburnt', 'gale', 'pearl', 'bells'], 2: ['harvest', 'thunder'], 3: ['mate', 'jars', 'dipper'] }[part] : SEALS.map((s) => s.id).filter((id) => !['cloud', 'golds'].includes(id));
for (const s of SEALS) if (here.includes(s.id)) check(seen.get(s.id) > 0, `seal "${s.name}" earned in ${seen.get(s.id) ?? 0} full runs`);
console.log(`     best haul ${most} peaches, best score ${top.score.toLocaleString('en')} (the nimbus and golden seals are covered by gold.mjs and seven.mjs)`);
process.exit(bad ? 1 : 0);
