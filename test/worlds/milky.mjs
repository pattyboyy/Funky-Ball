// How to take every prize cow in the Milky Way and pull off every feat.
import { buildLevel } from '../../src/worlds/milky/course.js';
import { Game } from '../../src/worlds/milky/rules.js';
import { SEALS, LANDS, BRAND, RANKS } from '../../src/worlds/milky/words.js';
import { tune } from '../../src/worlds/milky/tunes.js';
import { onPath, indexAt } from '../../src/shapes.js';
import { to, along, line, wait, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BRAND[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const fair = { finish: 10, falls: 6, worst: 2 }; // of twelve average players: how many must finish in time, falls a run, falls in the worst land

export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), cow = (n) => (g) => g.got[gold[n].i], past = (id, s) => (g) => g.at >= Z[id].a + s, { hops, rings, hole, noon, milk, bull, rodeo, beam, pinball } = Z;
  const at = (fr, s, x) => onPath(fr, s, x), hop = (i) => to((g) => (g.bounced === `moon${i}` ? null : hops.list[i].c), 8, { near: 0, give: 9 }), nearest = (list, g) => list.reduce((a, b) => (flat(b, g.ball.p) < flat(a, g.ball.p) ? b : a));
  const court = 8; // the resting place at the head of most lands
  return {
    'cow in the hay loft': { flag: -1, won: cow(0), steps: [to([-4.4, 0, -1], 5), to([-9, 0, -1], 5), to([-14.4, 0, -1], 4), to([-4, 0, -1], 4)] },
    'cow over the gap in the ring': { flag: 2, won: cow(1), steps: [line(past('rings', court + 50)), ...[(k) => 1.0 - (k % 6) * 0.08].map((x) => (lv, k) => along(rings.fr, 56, 88, (s) => (s < 76 ? 1.5 : x(k)), 5, 2)(lv, k)), along(rings.fr, 90, 100, 2.4, 7)] },
    'cow among the holes in the cheese': { flag: 4, won: cow(2), steps: [line(past('cheese', court + 40)), to((g) => (g.got[gold[2].i] ? null : gold[2].p), 4.5, { near: 0.2 })] },
    'cow on the moon off to the side': { flag: 5, won: cow(3), steps: [hop(0), hop(1), hop(2), hop(3), hop(7), to(hops.pad[2]?.p ?? hops.pad.at(-1).p, 8, { near: 2, give: 5 })] },
    'cow on the far side of the black hole': { flag: 10, won: cow(4), steps: [(lv, k) => along(hole.lead, 0, 6.6, -0.4, 9 + (k % 4))(lv, k), (lv, k) => free((g) => { const { p, v } = g.ball, x = p[0] - hole.c[0], z = p[2] - hole.c[2], r = Math.hypot(x, z), q = gold[4].p, a = Math.atan2(z, x), b = a + turn(hole, g) * 0.35, R = 14.4 - (k % 3) * 0.2; return push(g, hole.c[0] + R * Math.cos(b), hole.c[2] + R * Math.sin(b), 13, 1); }, (g) => g.got[gold[4].i], 6)(lv, k)] },
    'cow up the side of the river': { flag: 13, won: cow(5), steps: [line(past('milk', court)), (lv, k) => along(milk.two, 1, 72, (s) => (s < 50 ? 0 : -milk.W * Math.min(0.75, (s - 50) / 25)), 15 + (k % 4), 5)(lv, k), along(milk.two, 72, 80, -milk.W * 0.8, 17, 5), along(milk.two, 79, 90, 0, 13)] },
    'cow on the tip of the horn': { flag: 14, won: cow(6), steps: [line((g) => flat(g.ball.p, bull.nodes[3]) < 1.6), to(bull.horns[0], 3.5), to(bull.nodes[3], 3.5)] },
    'cow beyond the bucking plate': { flag: 15, won: cow(7), seconds: 40, steps: [line((g) => flat(g.ball.p, rodeo.list[1].c) < 1.6), (lv, k) => to((g) => (g.got[gold[7].i] ? null : gold[7].p), 2.6 + (k % 4) * 0.4, { near: 0.1, give: 5, dash: true })(lv, k), to(rodeo.list[2].c, 7, { near: 1.5, dash: true })] },
    jackpot: { flag: 1, won: (g) => g.jackpot, seconds: 80, steps: [line(past('pinball', 9)), free((g) => { const b = g.world.bodies.filter((q) => q.tag === 'bump').map((q) => q.pose(g.world.t).p), c = b.reduce((s, q) => s.map((v, i) => v + q[i] / b.length), [0, 0, 0]), n = nearest(b, g); return push(g, n[0] + (c[0] - n[0]) * 0.08, n[2] + (c[2] - n[2]) * 0.08, 8, 1); }, (g) => g.jackpot, 40)] },
    'six outlaws': { flag: 9, won: (g) => g.shot.every(Boolean), seconds: 80, steps: noon.gang.flatMap((q, i) => [line((g) => g.at >= noon.a + court + q.s - 7), to((g) => (g.shot[i] ? null : q.p), 7, { near: 0.1, give: 5, dash: true })]) },
    'clean sweep': { flag: 7, won: (g) => g.swept, steps: [to(beam.c, 5, { near: 0.8 }), free((g) => { const q = beam.herd.map((i) => ({ i, p: level.peaches[i].p })).find(({ i, p }) => !g.got[i] && p[1] > g.ball.p[1] - 0.7); return q ? push(g, q.p[0], q.p[2], Math.min(5, flat(q.p, g.ball.p) * 4), 1.4) : [0, 0]; }, (g) => g.swept || g.ball.p[1] > beam.c[1] + beam.H - 1.6, 12)] },
    'four times round the black hole': { flag: 10, won: (g) => g.lapped, steps: [along(hole.lead, 0, 6.6, 0, 7), free((g) => { const { p } = g.ball, a = Math.atan2(p[2] - hole.c[2], p[0] - hole.c[0]) + turn(hole, g) * 0.5; return push(g, hole.c[0] + 10 * Math.cos(a), hole.c[2] + 10 * Math.sin(a), 10, 1); }, (g) => g.lapped, 45)] },
    'five biscuits': { flag: 12, won: (g) => g.dunked >= 5, seconds: 60, steps: [line(past('milk', court + 20)), free((g) => { const q = milk.biscuits.filter((b) => b.fr === milk.one && !g.world.gone.has(g.world.bodies.find((o) => o.name === b.name))), s = nearS(milk.one, g), b = q.find((o) => o.s > s + 0.5), u = b ? Math.min(b.s, s + 5) : s + 5; const p = at(milk.one, u, b ? b.x(g.world.t + Math.max(0, b.s - s) / 14) : 0); return push(g, p[0], p[2], 15, 1.1); }, (g) => nearS(milk.one, g) > 124, 30)] },
    'the nine stars of the Bull': { flag: 14, won: (g) => g.nodes.every(Boolean), steps: [...bull.nodes.slice(0, 4), bull.horns[0], bull.nodes[3], bull.nodes[4], bull.horns[1], bull.nodes[4]].map((p) => to(p, 3.6, { near: 0.6, give: 9 })) },
    'all eight moons': { flag: 5, won: (g) => g.moons.every(Boolean), seconds: 90, steps: [hop(0), hop(1), hop(2), hop(3), hop(7), to(hops.pad[2]?.p ?? hops.pad.at(-1).p, 8, { near: 2, give: 5 }), line((g) => flat(g.ball.p, hops.list[4].c) < 5), hop(4), hop(5), hop(6)], again: true },
  };
}
const nearS = (fr, g) => { let s = 0, d = 1e9; for (const f of fr) { const e = Math.hypot(f.p[0] - g.ball.p[0], f.p[1] - g.ball.p[1], f.p[2] - g.ball.p[2]); if (e < d) { d = e; s = f.s; } } return s; };
// Which way round the ball enters the well: +1 or -1.
const turn = (h, g) => { const { p, v } = g.ball, x = p[0] - h.c[0], z = p[2] - h.c[2]; return Math.sign(x * v[2] - z * v[0]) || 1; };
