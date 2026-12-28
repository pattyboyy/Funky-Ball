// Headless check: are the firecrackers on the bridge a threat, and are they fair?
import { buildLevel } from '../src/level.js';
import { Game, Bot, FLIGHT } from '../src/game.js';
import { STEP } from '../src/physics.js';

const level = buildLevel(); let bad = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) bad++; };
// Cross the bridge with a given driver; report bangs, hits, falls and time taken.
function cross(steer, seconds = 14) {
  const g = new Game(level); let bangs = 0, t = 0;
  for (; t < seconds + 1.6 && g.ball.p[2] > -29 && g.state !== 'fall'; t += STEP) { const ev = []; g.tick(steer(g, t), ev); bangs += ev.filter((e) => e.type === 'bang').length; }
  return { bangs, hits: g.singed, fell: g.state === 'fall' && g.ball.p[2] > -27, over: g.ball.p[2] <= -29, t: t - 1.5 };
}
const hold = (g, vx, vz) => { let x = (vx - g.ball.v[0]) * 0.55, z = (vz - g.ball.v[2]) * 0.55; const m = Math.hypot(x, z); return m > 1 ? [x / m, z / m] : [x, z]; };
const sum = (list, k) => list.reduce((n, r) => n + +r[k], 0), many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const idle = many(8, (i) => cross((g) => (g.ball.p[2] > -13 - i ? hold(g, 0, -5) : hold(g, 0, 0))));
check(sum(idle, 'hits') >= 8, `standing still on the bridge gets you hit (${sum(idle, 'hits')} hits in 8 tries)`);
const blind = many(12, (i) => cross((g) => hold(g, -g.ball.p[0], -(4 + i * 0.5))));
check(sum(blind, 'hits') >= 6, `ploughing on without looking gets you hit (${sum(blind, 'hits')} hits in 12 crossings)`);
const wary = many(12, (i) => { const b = new Bot(level, 0.7 + i * 0.05); b.nerve = 0.3; return cross((g) => b.steer(g)); });
check(sum(wary, 'hits') <= 4 && sum(wary, 'over') === 12, `reacting to the rings 0.3 s late avoids most (${sum(wary, 'hits')} hits from ${sum(wary, 'bangs')} bangs, ${sum(wary, 'over')}/12 across)`);
let seed = 5, caught = 0, off = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
for (let i = 0; i < 300; i++) { // a blast right beside a moving ball, anywhere on the bridge, then two seconds without steering
  const g = new Game(level), A = level.ambush, x = rnd() * 1.1, z = -17 + rnd() * 8.5; g.state = 'play'; g.alarm = 1; g.cool = 9;
  g.ball.p = [x, A.floor(z) + 0.52, z]; g.ball.v = [rnd() * 3, 0, -4 + rnd() * 5]; g.footing = A.floor(z);
  const bx = Math.max(-A.half, Math.min(A.half, x + rnd() * 1.2)), bz = z + rnd() * 1.2; g.bombs = [{ id: 1, who: 0, t: FLIGHT - 0.02, from: [0, 0, 0], to: [bx, A.floor(bz), bz] }];
  for (let k = 0; k < 2 / STEP && g.state === 'play'; k++) { g.tick([0, 0], []); if (g.ball.p[2] > -7 || g.ball.p[2] < -27) break; if (g.ball.p[1] < A.floor(g.ball.p[2]) - 1) { off++; break; } }
  caught += g.singed;
}
check(caught > 250 && off <= caught * 0.02, `the rails catch you: ${off} thrown off the bridge by ${caught} direct blasts`);
if (process.argv.includes('-v')) console.log({ idle, blind, wary });
process.exit(bad ? 1 : 0);
