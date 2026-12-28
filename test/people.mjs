// How the course treats people rather than robots. Players on arrow keys who react late, aim badly, misjudge their
// speed and now and then freeze or hold a key too long. Prints where they fall, burn and lose time.
//   node test/people.mjs [sharp|average|clumsy] [first run] [runs]     prints the figures as JSON
//   node test/people.mjs check                                         is the course fair to an average player?
import { buildLevel } from '../src/level.js';
import { Game, Bot } from '../src/game.js';
import { STEP } from '../src/physics.js';

export const SORTS = { sharp: { late: 0.15, aim: 0.1, pace: [1, 0.12], slip: 0.02 }, average: { late: 0.23, aim: 0.24, pace: [0.95, 0.2], slip: 0.07 }, clumsy: { late: 0.3, aim: 0.38, pace: [0.9, 0.28], slip: 0.13 } };
const rand = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

export function person(level, sort, seed, Rules = Game) {
  const { late, aim, pace: [mean, spread], slip } = SORTS[sort], r = rand(seed * 7919 + 17), bell = () => (r() + r() + r() + r() - 2) * 1.22; r(); r();
  const g = new Rules(level), bot = new Bot(level), queue = [], n = Math.round(late / STEP), lands = level.sections.map(() => ({ time: 0, falls: 0, burns: 0 })), falls = [];
  let yaw = g.yaw, keys = [0, 0], off = 0, quick = 0, lapse = 0, held = null, stuckAt = 0, since = 0;
  g.world.setTime(seed * 0.83); bot.go(0, g.world.t);
  while (g.state !== 'goal' && g.again < 6) {
    if (g.state === 'timeup') { g.carryOn(); yaw = g.yaw; bot.restart(g.ball, g.world.t); queue.length = 0; }
    off += -off * STEP / 0.7 + aim * Math.sqrt(2 * STEP / 0.7) * bell(); quick += -quick * STEP / 1.6 + spread * Math.sqrt(2 * STEP / 1.6) * bell(); // errors that drift, as hands do
    bot.pace = Math.max(0.5, mean + quick);
    const w = bot.steer(g), a = off, wx = w[0] * Math.cos(a) - w[1] * Math.sin(a), wz = w[0] * Math.sin(a) + w[1] * Math.cos(a), s = Math.sin(yaw), c = Math.cos(yaw), x = wx * c - wz * s, y = -wx * s - wz * c, l = Math.hypot(x, y);
    queue.push(l < 0.32 ? [0, 0] : [Math.abs(x) > 0.38 * l ? Math.sign(x) : 0, Math.abs(y) > 0.38 * l ? Math.sign(y) : 0]); if (queue.length > n) keys = queue.shift();
    if ((lapse -= STEP) <= 0) { held = null; if (r() < slip * STEP * 2) { lapse = 0.25 + r() * 0.45; held = r() < 0.5 ? [0, 0] : [...keys]; } } // a sneeze
    const q = held ?? keys, k = Math.hypot(...q) > 1 ? Math.SQRT1_2 : 1, ev = [], land = lands[Math.max(0, g.section)];
    g.tick([(-s * q[1] + c * q[0]) * k, (-c * q[1] - s * q[0]) * k], ev); land.time += STEP;
    const [vx, , vz] = g.ball.v, flat = Math.hypot(vx, vz);
    if (flat > 0.6 && g.state === 'play') { const d = Math.atan2(Math.sin(Math.atan2(-vx, -vz) - yaw), Math.cos(Math.atan2(-vx, -vz) - yaw)); yaw += d * (1 - Math.exp(-2.9 * Math.min(1, flat / 7) * (Math.abs(d) > 2.2 ? 0.22 : 1) * STEP)); }
    for (const e of ev) { if (e.type === 'warp') { yaw = e.yaw; queue.length = 0; } if (e.type === 'fall') { land.falls++; falls.push(Math.round(g.at)); } if (e.type === 'burn' || e.type === 'zap' || (e.type === 'bang' && e.hit)) land.burns++; if (e.type === 'respawn') { yaw = g.yaw; queue.length = 0; keys = [0, 0]; bot.restart(g.ball, g.world.t); } }
  }
  return { g, lands, falls };
}

if (process.argv[1]?.endsWith('people.mjs')) {
  if (process.argv[2] === 'check') {
    const { execFile } = await import('node:child_process'), five = (from) => new Promise((yes, no) => execFile(process.execPath, [process.argv[1], 'average', from, 5], { maxBuffer: 1e8 }, (e, out) => (e ? no(e) : yes(JSON.parse(out))))); // twenty players, five to a process
    const level = buildLevel(), runs = (await Promise.all([200, 205, 210, 215].map(five))).flat(), clean = runs.filter((g) => g.state === 'goal' && !g.again).length, worst = level.sections.map((s, i) => [s.name, runs.reduce((a, r) => a + r.lands[i].falls, 0) / runs.length]).sort((a, b) => b[1] - a[1])[0], falls = runs.reduce((a, r) => a + r.falls.length, 0) / runs.length;
    const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) process.exitCode = 1; };
    check(clean >= 17, `average players (late, wobbly, sometimes asleep) finish in time in ${clean}/20 runs`);
    check(falls <= 5 && worst[1] <= 2, `they fall ${falls.toFixed(1)} times a run, most in ${worst[0]} (${worst[1].toFixed(1)})`);
    process.exit();
  }
  const [, , sort = 'average', first = '0', count = '10'] = process.argv, level = buildLevel(), runs = Array.from({ length: +count }, (_, i) => person(level, sort, +first + i));
  console.log(JSON.stringify(runs.map(({ g, lands, falls }) => ({ sort, state: g.state, time: g.elapsed, left: g.time, again: g.again, count: g.count, score: g.score, falls, lands }))));
}
