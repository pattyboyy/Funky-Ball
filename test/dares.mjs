// Can everything a world offers actually be done, and lived through? Each world lists its dares in test/worlds/: every
// golden collectable and every feat, as a flag to start from and a few steps. After the last step the driver goes back
// to the racing line, and has to reach the next flag alive for the try to count.
import { Bot } from '../src/core.js';
import { STEP } from '../src/physics.js';
import { onPath } from '../src/shapes.js';

const push = (g, x, z, v, k = 0.6) => { const { p, v: w } = g.ball, dx = x - p[0], dz = z - p[2], d = Math.hypot(dx, dz) || 1, ax = ((dx / d) * v - w[0]) * k, az = ((dz / d) * v - w[2]) * k, m = Math.max(1, Math.hypot(ax, az)); return [ax / m, az / m]; };
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

// The steps. Each is a function of the game that gives the push to make, or null once it is done.
// Go to a place (or wherever a function says), at speed v, slowing down to stop there unless `dash` is set.
export const to = (p, v = 5, { near = 0.7, dash = false, give = 6 } = {}) => () => { let t = null; return (g) => { t ??= g.world.t; const q = typeof p === 'function' ? p(g) : p; if (!q || flat(q, g.ball.p) < near || g.world.t - t > give) return null; return push(g, q[0], q[2], dash ? v : Math.min(v, 0.8 + flat(q, g.ball.p) * 2)); }; };
// Follow a path from s = a to s = b, x(s) metres to the right of its middle.
export const along = (fr, a, b, x, v, lead = 4) => () => (g) => { let s = 0, d = 1e9; for (const f of fr) { const e = Math.hypot(f.p[0] - g.ball.p[0], f.p[1] - g.ball.p[1], f.p[2] - g.ball.p[2]); if (e < d) { d = e; s = f.s; } } if (s >= b) return null; const u = Math.min(fr.at(-1).s, Math.max(a, s + lead)), q = onPath(fr, u, typeof x === 'function' ? x(u, g) : x); return push(g, q[0], q[2], typeof v === 'function' ? v(s) : v, 1); };
// Keep to the racing line until something is so.
export const line = (until) => (level, k) => { const bot = new Bot(level); let on = false; return (g) => { if (until(g)) return null; if (!on) { on = true; bot.restart(g.ball, g.world.t); } return bot.steer(g); }; };
export const wait = (until, p) => () => (g) => (until(g) ? null : push(g, p[0], p[2], Math.min(3, flat(p, g.ball.p) * 2)));
export const free = (steer, until, give = 30) => () => { let t = null; return (g) => { t ??= g.world.t; return until(g) || g.world.t - t > give ? null : steer(g); }; };
export { push, flat };

// One try. Says whether it was done and whether the next flag was reached afterwards.
export function attempt(level, Rules, { flag = -1, steps, won, seconds = 70 }, k, trace) {
  const g = new Rules(level), acts = steps.map((s) => s(level, k)), bot = new Bot(level, 0.94 + (k % 4) * 0.03); let i = 0, home = false, done = false;
  if (flag >= 0) g.startAt(flag); else g.reset(); g.world.setTime(k * 1.37); const t0 = g.world.t;
  while (g.world.t - t0 < seconds && g.state !== 'fall' && g.state !== 'goal') {
    let q = [0, 0]; if (g.state === 'play') { q = null; while (i < acts.length && !(q = acts[i](g))) i++; if (!q) { if (!home) { home = true; bot.restart(g.ball, g.world.t); } q = bot.steer(g); } }
    g.tick(q, []); done ||= !!won(g); if (trace && Math.floor(g.world.t * 4) !== Math.floor((g.world.t - STEP) * 4)) trace(g, i);
    if (done && i >= acts.length && g.checkpoint > flag) return { done, lived: true, t: g.world.t - t0 };
  }
  return { done, lived: done && g.state === 'goal', t: g.world.t - t0, end: g.state, step: i, p: g.ball.p.map((v) => +v.toFixed(1)) };
}
