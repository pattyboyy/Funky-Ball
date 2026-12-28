// Headless check: can someone on plain arrow keys, with human reactions, get round the course?
// Eight directions, all or nothing, relative to the camera, decided 130 ms late.
import { buildLevel } from '../src/level.js';
import { Game, Bot } from '../src/game.js';
import { STEP } from '../src/physics.js';

const level = buildLevel(), N = 12, LATE = Math.round(0.13 / STEP), lines = [];
let done = 0;
for (let i = 0; i < N; i++) {
  const g = new Game(level), bot = new Bot(level), queue = []; let yaw = g.yaw, keys = [0, 0];
  g.world.setTime(i * 0.83); bot.go(0, i * 0.83);
  while (g.state !== 'goal' && g.state !== 'timeup') {
    const w = bot.steer(g), s = Math.sin(yaw), c = Math.cos(yaw), x = w[0] * c - w[1] * s, y = -w[0] * s - w[1] * c; // world to stick
    queue.push(Math.hypot(x, y) < 0.32 ? [0, 0] : [Math.abs(x) > 0.38 * Math.hypot(x, y) ? Math.sign(x) : 0, Math.abs(y) > 0.38 * Math.hypot(x, y) ? Math.sign(y) : 0]);
    if (queue.length > LATE) keys = queue.shift();
    const k = Math.hypot(...keys) > 1 ? Math.SQRT1_2 : 1, ev = [];
    g.tick([(-s * keys[1] + c * keys[0]) * k, (-c * keys[1] - s * keys[0]) * k], ev);
    const [vx, , vz] = g.ball.v, flat = Math.hypot(vx, vz); // the camera, as in main.js
    if (flat > 0.6 && g.state === 'play') { const d = Math.atan2(Math.sin(Math.atan2(-vx, -vz) - yaw), Math.cos(Math.atan2(-vx, -vz) - yaw)); yaw += d * (1 - Math.exp(-2.9 * Math.min(1, flat / 7) * (Math.abs(d) > 2.2 ? 0.22 : 1) * STEP)); }
    for (const e of ev) { if (e.type === 'fall') lines.push(`fell in ${level.sections[g.section]?.name} at ${g.ball.p.map((q) => q.toFixed(0))}`); if (e.type === 'respawn') { yaw = g.yaw; bot.restart(g.ball, g.world.t); } }
  }
  if (g.state === 'goal') done++;
  lines.push(`run ${i}: ${g.state}, ${g.time.toFixed(1)} s left, ${g.falls} falls`);
}
if (process.argv.includes('-v')) console.log(lines.join('\n'));
const ok = done >= N * 0.75;
console.log(`${ok ? 'ok  ' : 'FAIL'} arrow keys with human reactions finish ${done}/${N} runs`);
process.exit(ok ? 0 : 1);
