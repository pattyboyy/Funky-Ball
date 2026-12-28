// How to take every golden starfish in the sea and pull off every feat.
import { buildLevel } from '../../src/worlds/deep/course.js';
import { Game } from '../../src/worlds/deep/rules.js';
import { SEALS, LANDS, BADGE, RANKS } from '../../src/worlds/deep/words.js';
import { tune } from '../../src/worlds/deep/tunes.js';
import { onPath } from '../../src/shapes.js';
import { frameAt } from '../../src/pieces.js';
import { to, along, line, wait, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const solid = ['heart', 'puffer', 'clam']; export const room = 3;
export const fair = { finish: 10, falls: 7, worst: 2 };
export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), won = (n) => (g) => g.got[gold[n].i], past = (id, s) => (g) => g.at >= Z[id].a + s, { pier, brain, clams, kelp, wreck, drop, whale, vents } = Z;
  const flag = (id) => level.checkpoints.findIndex((c) => c.s >= Z[id].a - 1), go = (n, v = 4, o) => to((g) => (g.got[gold[n].i] ? null : gold[n].p), v, { near: 0.1, dash: true, ...o }), rel = (c, r, f, x, z) => [c[0] + r[0] * x + f[0] * z, c[1], c[2] + r[2] * x + f[2] * z], none = () => () => () => null;
  const dive = (aim) => (lv, k) => free((g) => { const q = aim(g); return push(g, q[0], q[2], 7 + (k % 3), 1); }, (g) => g.ball.air < 0.1 && g.ball.p[1] < drop.o(0, 0, 0)[1] - 5, 30)(lv, k), sv = clams.pearl, bay = clams.out(0, 1);
  return {
    'starfish at the end of the jetty': { flag: -1, won: won(0), steps: [to([4, 0, 7 - 10.3], 4, { near: 0.4 }), go(0, 3), to([4, 0, 7 - 10.3], 3, { near: 0.8 })] },
    'starfish up a blind alley': { flag: flag('brain'), won: won(1), seconds: 90, steps: (() => { const { M } = brain, id = ([a, b]) => `${a},${b}`, seen = new Map([['5,1', null]]), open = [[5, 1]], shut = (a, b) => { const A = M.mid(a), B = M.mid(b), m = [(A[0] + B[0]) / 2, 0, (A[2] + B[2]) / 2]; return M.runs.some(([p, q]) => { const l = flat(p, q), u = ((m[0] - p[0]) * (q[0] - p[0]) + (m[2] - p[2]) * (q[2] - p[2])) / l / l; return u > 0.01 && u < 0.99 && Math.abs((m[0] - p[0]) * (q[2] - p[2]) - (m[2] - p[2]) * (q[0] - p[0])) / l < 0.3; }); };
      while (open.length) { const [a, b] = open.shift(); for (const q of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (q[0] >= 0 && q[1] >= 0 && q[0] < M.cols && q[1] < M.rows && !seen.has(id(q)) && !shut([a, b], q)) { seen.set(id(q), [a, b]); open.push(q); } } const way = []; for (let q = [3, 0]; q; q = seen.get(id(q))) way.push(q); const on = way.findIndex((q) => !M.way.some((w) => id(w) === id(q))); return [...way.map((q) => to(M.mid(q), 5.5, { near: 0.9, dash: true })), go(1, 3), ...way.slice(on - 1, -1).reverse().map((q) => to(M.mid(q), 5.5, { near: 0.9, dash: true }))]; })() },
    'starfish inside the largest clam': { flag: flag('clams'), won: won(2), seconds: 90, steps: [line((g) => flat(g.ball.p, clams.out(0, 0)) < 1.6), wait((g) => sv.clear(g.world.t, 1.6), bay), go(2, 5, { give: 3 }), to(clams.out(0, 0), 5, { near: 0.8, dash: true, give: 12 })] },
    'starfish behind the kelp': { flag: flag('kelp'), won: won(3), seconds: 60, steps: [to(onPath(kelp.fr, 2, -6), 4), to(onPath(kelp.fr, 6, -6.5), 4, { near: 0.8 }), go(3, 3, { give: 8 }), to(onPath(kelp.fr, 6, -5), 3), to(onPath(kelp.fr, 2.6, -2), 4), to(onPath(kelp.fr, 4, 0), 4)] },
    "starfish in the crow's nest": { flag: flag('wreck'), won: won(4), seconds: 80, steps: [line((g) => g.ball.ground?.tag === 'deck' && flat(g.ball.p, wreck.D(1.7, 5)) < 2), to(wreck.D(2.5, wreck.mast), 3, { near: 0.35 }), wait((g) => { const q = Math.sin(((g.world.t % wreck.P) / wreck.P) * Math.PI * 2); return Math.abs(q) < 0.35 && Math.cos((g.world.t / wreck.P) * Math.PI * 2) < 0; }, wreck.D(3.6, wreck.mast)), go(4, 4, { give: 6 }), to(wreck.D(6, wreck.mast), 3, { near: 0.5 }), to(wreck.D(1.8, wreck.mast), 4, { near: 0.6 })] },
    'starfish on a ledge half way down': { flag: flag('drop'), won: won(5), steps: [to(drop.o(-3.6, 0, -1.5), 4), to(drop.o(-5, 0, 3), 5, { near: 0.8, dash: true, give: 3 }), dive(() => drop.shelf), go(5, 3), to(drop.c, 5, { near: 3 })] },
    'starfish high on the wall of the current': { flag: flag('stream') - 1, won: won(6), seconds: 60, steps: [line(past('stream', Z.stream.L * 0.4)), (lv, k) => free((g) => { const { fr, L } = Z.stream, s = Math.min(L - 1, Math.max(0, g.at - Z.stream.a)), f = frameAt(fr, s), d = s > L * (0.4 + k * 0.03) ? 1 : 0; return [f.r[0] * d, f.r[2] * d]; }, (g) => g.got[gold[6].i] || g.at > Z.stream.b - 10, 20)(lv, k)] },
    'starfish in the chimney': { flag: flag('vents') + 1, won: won(7), seconds: 70, steps: [line((g) => !!g.flows.sink), (lv, k) => free((g) => { const q = gold[7].p; return push(g, q[0], q[2], 6 + (k % 3), 1); }, (g) => g.got[gold[7].i] || (g.ball.p[1] < vents.drops[0].c[1] + 2), 14)(lv, k), to((g) => (g.ball.p[1] < gold[7].p[1] - 2 ? null : vents.drops[0].c), 4, { near: 0.2 })] },
    'every hoop in one dive': { flag: flag('drop'), won: (g) => g.hooped, steps: [line((g) => g.hooped)] },
    'an afternoon in a clam': { flag: flag('clams'), won: (g) => g.guest, seconds: 60, steps: [line((g) => g.at > Z.clams.a + 9), wait((g) => g.guest, clams.list[0].c)] },
    'hiccups': { flag: flag('whale'), won: (g) => g.hiccup, steps: [wait((g) => g.hiccup || g.world.t > 1e9, whale.o(0, 0, 13.5))] },
    'nobody poked': { flag: flag('puffers'), won: (g) => g.polite, seconds: 60, steps: [line((g) => g.polite)] },
    'all eight arms': { flag: flag('octo'), won: (g) => g.slippery, seconds: 90, steps: [line((g) => g.slippery)] },
    'ten lights': { flag: flag('dark'), won: (g) => g.lit, seconds: 90, steps: [line((g) => g.at > Z.dark.a + 9), ...Z.dark.lamps.map((q) => to(q.p, 4.5, { near: 0.6, give: 12 }))] },
  }; void none; void rel; void along; void pier;
}
