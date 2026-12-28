// How to catch every golden antibody inside Pip and pull off every feat.
import { buildLevel } from '../../src/worlds/body/course.js';
import { Game } from '../../src/worlds/body/rules.js';
import { SEALS, LANDS, BADGE, RANKS } from '../../src/worlds/body/words.js';
import { tune } from '../../src/worlds/body/tunes.js';
import { onPath } from '../../src/shapes.js';
import { to, along, line, wait, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const solid = ['lump', 'valve', 'cell', 'villus', 'ring', 'pea', 'muscle', 'frogtongue', 'uvula', 'bite', 'lid', 'nosehair', 'pimple']; export const room = 2.4;
export const fair = { finish: 11, falls: 8, worst: 2 };
export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), got = (n) => (g) => g.got[gold[n].i], { vein, knee, marrow, gut, stomach, arm, hand, lungs, spine, throat, mouth, ear, brain, eye, nose } = Z;
  const flag = (id, k = 0) => level.checkpoints.findIndex((c) => c.s >= Z[id].a - 1) + k, go = (n, v = 4, o) => to((g) => (g.got[gold[n].i] ? null : gold[n].p), v, { near: 0.1, dash: true, ...o }), near = (p, r = 1.2) => (g) => flat(g.ball.p, p) < r && g.ball.air < 0.1 && Math.abs(g.ball.p[1] - 0.5 - p[1]) < 1.5;
  const beside = (id, fr, s, x, n, back = 3, v = 5) => ({ flag: flag(...[id].flat()), won: got(n), seconds: 90, steps: [line((g) => flat(g.ball.p, onPath(fr, s - back)) < 3.1 && Math.abs(g.ball.p[1] - 0.5 - onPath(fr, s - back)[1]) < 1.2), go(n, v), to(onPath(fr, s + 2, x * 0.5), 4)] });
  const hop = () => free((g) => push(g, ear.dc[0], ear.dc[2], 3, 1), (g) => g.drummed || g.got[gold[14].i], 16);
  return {
    'antibody behind the start': { flag: -1, won: got(0), steps: [go(0, 3), to([0, 0, 1], 4)] },
    'antibody high in the vein': { flag: flag('vein', -1), won: got(1), seconds: 60, steps: [line((g) => flat(g.ball.p, onPath(vein.fr, 49)) < 2.6), along(vein.fr, 44, 57, (s) => 3.4 * Math.min(1, Math.max(0, (s - 49) / 3)), 11, 3)] },
    'antibody at the corner of the kneecap': { flag: flag('knee', 1), won: got(2), steps: [go(2, 3.4), to(onPath(knee.cap, 5), 4), to(knee.from, 4, { near: 0.4 })] },
    'antibody past the last hole': { flag: flag('knee', 1), won: got(3), seconds: 60, steps: [line((g) => flat(g.ball.p, onPath(marrow.fr, 36.8, marrow.x(36.8))) < 1), go(3, 3.4), to(onPath(marrow.fr, 37.8, 2), 4)] },
    'antibody behind the second joint': { flag: flag('hip', 1), won: got(4), seconds: 60, steps: [line((g) => near(Z.hip.balls[1].W(0, 0, 12), 1.6)(g)), go(4, 4), to(Z.hip.balls[1].W(-2, 0, 12.1), 4)] },
    'antibody at the edge of the fingers': beside('gut', gut.fr, 21, 3.4, 5, 1.6, 4),
    'antibody on the rim of the button': { flag: flag('stomach', 1), won: got(6), steps: [go(6, 3), to(stomach.mid, 4)] },
    'antibody high in the third chamber': { flag: flag('heart', 0), won: got(7), seconds: 90, steps: [line((g) => flat(g.ball.p, Z.heart.rooms[2].c) < 3 && g.ball.p[1] < Z.heart.rooms[2].c[1] + 2.4), free((g) => push(g, gold[7].p[0], gold[7].p[2], 7, 1), (g) => g.got[gold[7].i], 14)] },
    'antibody on a bare spot': { flag: flag('arm'), won: got(8), steps: [line((g) => flat(g.ball.p, onPath(arm.fr, arm.nodes[5] - 2.1)) < 0.9), free((g) => { const q = onPath(arm.fr, arm.nodes[5] - 1.7, 1.7); return push(g, q[0], q[2], Math.min(3, flat(q, g.ball.p) * 2)); }, (g) => flat(g.ball.p, onPath(arm.fr, arm.nodes[5] - 1.7, 1.7)) < 0.35 && arm.N.clear(5, g.world.t, 0.8), 12), go(8, 6), to(onPath(arm.fr, arm.nodes[5] + 1.6, 1), 7)] },
    'antibody on the edge of her hand': beside('hand', hand.fr, 41, -5.2, 9, 3, 4),
    'antibody on a bag off to the side': { flag: flag('lungs', 1), won: got(10), seconds: 90, steps: [line((g) => g.ball.ground?.name === 'bag1' && flat(g.ball.p, lungs.main[1]) < 1), wait((g) => { const k = (d) => lungs.bags[1].r(g.world.t + d) + lungs.bags[7].r(g.world.t + d); return k(0) > 5.4 && k(0.7) > 5.3; }, lungs.main[1]), go(10, 6), wait((g) => { const k = (d) => lungs.bags[2].r(g.world.t + d) + lungs.bags[7].r(g.world.t + d); return k(0.1) > 5.4 && k(0.7) > 5.3; }, lungs.more[2]), to(lungs.main[2], 6)] },
    'antibody where the back bends': { flag: flag('spine', 1), won: got(11), seconds: 60, steps: [line((g) => flat(g.ball.p, spine.two.at(16.5, g.world.t)) < 1.4), free((g) => { const { t } = g.world, x = spine.two.x(19, t), ok = x < -0.4 || Math.abs(g.along(spine.two.fr).s - 19) < 1, q = ok ? gold[11].p : spine.two.at(17.4, t), w = spine.two.with(17.4, t); const k = [(q[0] - g.ball.p[0]) * 1.6 + w[0] - g.ball.v[0], (q[2] - g.ball.p[2]) * 1.6 + w[2] - g.ball.v[2]].map((v) => v * 0.5), m = Math.max(1, Math.hypot(...k)); return k.map((v) => v / m); }, (g) => g.got[gold[11].i], 14)] },
    'antibody beside the uvula': beside(['throat', 1], throat.fr, 32, 2.55, 12, 2.6, 5),
    'antibody between two bites': { flag: flag('mouth', 1), won: got(13), seconds: 60, steps: [line((g) => near(onPath(mouth.fr2, mouth.bites[2] + 2.9), 0.8)(g)), go(13, 3.4), to(onPath(mouth.fr2, mouth.bites[2] + 2.9), 3.4, { near: 0.3 })] },
    'antibody over the eardrum': { flag: flag('ear'), won: got(14), steps: [to(ear.W(0, 0, -1), 4), hop(), free((g) => push(g, ear.dc[0], ear.dc[2], 3, 1), (g) => g.ball.v[1] > 9 && g.ball.p[1] < ear.dc[1] + 1.4, 9)] },
    'antibody in the dark': { flag: flag('brain', 1), won: got(15), steps: [line((g) => flat(g.ball.p, brain.floors[1].at(3, 3)) < 0.6), go(15, 3), to(brain.floors[1].at(3, 3), 3, { near: 0.3 })] },
    'antibody in the pupil': { flag: flag('eye', 1), won: got(16), steps: [line((g) => g.got[gold[16].i])] },
    'antibody past the last puddle': { flag: flag('nose', 1), won: got(17), steps: [line((g) => near(nose.W(0, 0, 20.4), 1)(g)), go(17, 3.4), to(nose.W(-1.5, 0, 21), 3.4)] },
    'four valves on four beats': { flag: flag('vein', -1), won: (g) => g.flow, seconds: 60, steps: [line((g) => near(onPath(vein.fr, vein.valves[0].s - 2.4), 0.8)(g)), wait((g) => vein.valves[0].clear(g.world.t + 0.05, 0.5) && !vein.valves[0].clear(g.world.t - 0.2, 0.1), onPath(vein.fr, vein.valves[0].s - 2.4)), free((g) => { const me = g.along(vein.fr), n = vein.valves.find((q) => q.s > me.s - 0.3) ?? { s: 104, clear: () => true }, d = n.s - me.s, t = g.world.t; let v = 9; for (const u of [11, 10, 9, 8, 7, 6, 5, 4]) if (n.clear(t + (d - 0.7) / u, 1.6 / u)) { v = u; break; } const q = onPath(vein.fr, Math.min(vein.L, me.s + 3)); return push(g, q[0], q[2], v, 1.2); }, (g) => g.flow || g.along(vein.fr).s > vein.L - 6, 30)] },
    'over the tablets in time': { flag: flag('stomach'), won: (g) => g.whole, steps: [line((g) => g.whole)] },
    'the nerve without a shock': { flag: flag('arm'), won: (g) => g.spark, steps: [to(onPath(arm.fr, 1.5), 4), free((g) => { const me = g.along(arm.fr), t = g.world.t, j = arm.nodes.findIndex((s) => s + 0.8 > me.s), s = arm.nodes[j]; let v = 7; if (j >= 0) for (const u of [9, 8, 7, 6, 5, 4, 3, 2, 1]) if (me.s > s - 0.9 || [-1, -0.5, 0, 0.5, 1].every((k) => arm.N.since(j, t + (s + k - me.s) / u) > 0.36 && arm.N.P - arm.N.since(j, t + (s + k - me.s) / u) > 0.06)) { v = u; break; } const q = onPath(arm.fr, Math.min(arm.fr.at(-1).s, me.s + 2.5)); return push(g, q[0], q[2], v, 1.4); }, (g) => g.spark || g.along(arm.fr).s > arm.fr.at(-1).s - 2, 30)] },
    'both floors by heart': { flag: flag('brain', 0), won: (g) => g.heartfelt, seconds: 90, steps: [line((g) => g.heartfelt)] },
    'five tastes in one go': { flag: flag('mouth'), won: (g) => g.tasty, steps: [...mouth.tastes.map((q) => to(q.p, 5, { near: 0.9, dash: true }))] },
    'three beats on the drum': { flag: flag('ear'), won: (g) => g.drummed, steps: [to(ear.W(0, 0, -1), 4), free((g) => push(g, ear.dc[0], ear.dc[2], 3, 1), (g) => g.drummed, 16)] },
  };
}
