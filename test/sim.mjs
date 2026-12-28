// Headless checks: node test/sim.mjs
// Checks the course itself (part=1), then drives the bot down it from many starting moments (part=2 and 3),
// and leaves the ball alone all over the course to see that nothing flings or buries it (part=4 to 6).
import { buildLevel } from '../src/level.js';
import { Game, Bot, AGAIN_COST } from '../src/game.js';
import { STEP } from '../src/physics.js';

const level = buildLevel(), verbose = process.argv.includes('-v');
const part = process.argv.find((a) => a.startsWith('part='))?.slice(5);
let bad = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) bad++; };

if (!part || part === '1') {
console.log(`${level.bodies.length} bodies, ${level.bodies.reduce((n, b) => n + b.tris.length / 9, 0)} triangles, ${level.peaches.length} peaches`);
check(level.bodies.every((b) => b.tris.every(Number.isFinite)), 'geometry has no NaN');
check(level.length > 294 * 5, `the course is ${Math.round(level.length)} m long, ${(level.length / 294).toFixed(1)} times the first version`);
check(level.checkpoints.every((c, i, all) => c.s > (all[i - 1]?.s ?? 0) && c.s - (all[i - 1]?.s ?? 0) < 215 && c.bonus > 8), `${level.checkpoints.length} checkpoints in order, never more than 215 m apart`);

// Every walkable surface must face up.
for (const mat of ['tile', 'plank', 'tileRed', 'scales', 'border', 'plaza', 'parasol0', 'drumSkin', 'scroll0', 'scroll7', 'board', 'brick', 'lotus', 'moss', 'basalt', 'dial', 'stars']) {
  let up = 0, all = 0;
  for (const { pos, idx, mat: m } of level.parts) if (m === mat) for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => pos.slice(idx[i + k] * 3, idx[i + k] * 3 + 3));
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    all++; if (ny > 0) up++;
  }
  check(all > 0 && up === all, `${mat} faces up (${up}/${all})`);
}

// Checkpoints: the ball must come to rest where it is dropped.
for (let i = -1; i < level.checkpoints.length; i++) {
  const g = new Game(level); g.checkpoint = i; g.spawn();
  while (g.state === 'ready') g.tick([0, 0], []);
  const at = i < 0 ? level.start.p : level.checkpoints[i].p, off = Math.hypot(g.ball.p[0] - at[0], g.ball.p[2] - at[2]), still = Math.hypot(...g.ball.v); for (let k = 0; k < 2 / STEP; k++) g.tick([0, 0], []);
  check(off < 0.4 && still < 0.5 && g.state === 'play', `spawn ${i} holds the ball until the off (${off.toFixed(2)} m, ${still.toFixed(2)} m/s)`);
}
// The fire can hurt, and the wind can push.
{ const g = new Game(level), f = level.flames[1]; g.state = 'play'; g.ball.p = f.p.map((x, i) => x + f.u[i] * 0.5); g.footing = f.p[1]; g.locate(f.at0 + f.s); let burnt = 0; for (let k = 0; k < 3 / STEP; k++) { const ev = []; g.ball.p = f.p.map((x, i) => x + f.u[i] * 0.5); g.ball.v = [0, 0, 0]; g.tick([0, 0], ev); burnt += ev.filter((e) => e.type === 'burn').length; } check(burnt > 0, `standing on a vent gets you burnt (${burnt})`); }
{ const w = level.winds[0], fr = w.fr, q = fr.reduce((a, b) => (Math.abs(b.s - 25) < Math.abs(a.s - 25) ? b : a)), g = new Game(level); g.state = 'play'; g.ball.p = [q.p[0], q.p[1] + 0.5, q.p[2]]; g.footing = q.p[1]; g.locate(w.at0 + 25); let far = 0; for (let k = 0; k < 4 / STEP; k++) { g.tick([0, 0], []); far = Math.max(far, (g.ball.p[0] - q.p[0]) * w.dir[0] + (g.ball.p[2] - q.p[2]) * w.dir[2]); } check(far > 1.2, `a gust carries an idle ball ${far.toFixed(1)} m across the bridge`); }
// After the clock runs out you can carry on from the last flag, at a price.
{ const g = new Game(level); g.checkpoint = 7; g.spawn(); g.state = 'play'; g.time = 0.001; g.tick([0, 0], []); const was = g.state; g.count = 50; const before = g.score; g.carryOn(); check(was === 'timeup' && g.state === 'ready' && g.time === level.timeLimit && g.checkpoint === 7 && g.score === before - AGAIN_COST, 'out of time: carry on from the last flag, with the clock refilled and points taken off'); }
}

// Nothing may ever throw the ball out of the world, or press it into the ground: stand still all over the long middle and wait.
if (!part || part > '3') {
let wild = 0, sunk = 0, spots = 0, turn = 0;
for (let i = level.line.findIndex((q) => q.s > 256); i < level.line.length; i += 6) for (const side of [-1.5, 0, 1.5]) {
  if (part && turn++ % 3 !== part - 4) continue; // three parts share the places out
  const a = level.line[i].p, b = level.line[Math.min(i + 1, level.line.length - 1)].p, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, g = new Game(level); g.state = 'play'; g.ball.p = [a[0] - ((b[2] - a[2]) / l) * side, a[1] + 0.9, a[2] + ((b[0] - a[0]) / l) * side]; g.footing = a[1]; g.locate(level.line[i].s); g.world.setTime(i * 0.31); spots++;
  for (let k = 0; k < 14 / STEP && g.state === 'play'; k++) { g.tick([0, 0], []); if (Math.hypot(...g.ball.v) > 48) { wild++; break; } } if (g.under > 0.8) sunk++;
}
check(wild === 0 && sunk === 0, `left alone at ${spots} places for 14 s each: ${wild} flung away, ${sunk} pressed under the road`);
}

function run(offset) {
  const g = new Game(level), bot = new Bot(level), log = [];
  g.world.setTime(offset); bot.go(0, offset);
  const t0 = offset;
  while (g.world.t - t0 < 900) {
    const ev = [];
    g.tick(bot.steer(g), ev);
    for (const e of ev) {
      const t = (g.world.t - t0).toFixed(1), p = g.ball.p.map((x) => +x.toFixed(1)).join(',');
      if (e.type === 'fall') log.push(`${t}s fell at ${p}`);
      if (e.type === 'section') log.push(`${t}s ${e.name} v=${Math.hypot(...g.ball.v).toFixed(1)}`);
      if (e.type === 'respawn') bot.restart(g.ball, g.world.t);
    }
    if (g.state === 'goal' || g.state === 'timeup') break;
  }
  return { g, log };
}
if (!part || part === '2' || part === '3') {
let wins = 0, clean = 0, best = 0;
const N = part ? 24 : 48, first = part === '3' ? 24 : 0;
for (let i = first; i < first + N; i++) {
  const { g, log } = run(i * 1.37);
  if (g.state === 'goal') wins++;
  if (g.state === 'goal' && !g.falls) clean++;
  best = Math.max(best, g.state === 'goal' ? g.time : 0);
  if (verbose || i === 0 || g.state !== 'goal') console.log(`run ${i}: ${g.state} left=${g.time.toFixed(1)} falls=${g.falls} peaches=${g.count} gold=${g.gold} top=${g.topSpeed.toFixed(1)}\n   ` + log.join('\n   '));
}
check(wins >= N * 0.9, `bot finishes ${wins}/${N} runs (${clean} without a fall, best ${best.toFixed(1)}s left)`);
}
process.exit(bad ? 1 : 0);
