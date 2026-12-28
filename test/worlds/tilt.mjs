// How to catch every golden ticket on the table and pull off every feat.
import { buildLevel } from '../../src/worlds/tilt/course.js';
import { Game } from '../../src/worlds/tilt/rules.js';
import { SEALS, LANDS, BADGE, RANKS } from '../../src/worlds/tilt/words.js';
import { tune } from '../../src/worlds/tilt/tunes.js';
import { onPath } from '../../src/shapes.js';
import { to, along, line, wait, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const solid = ['coin', 'popper', 'sling', 'spinner', 'nail', 'cam', 'solenoid', 'steel', 'bob', 'flipper', 'steelball', 'target', 'gate', 'plunger']; export const room = 2.4;
export const fair = { finish: 11, falls: 7, worst: 2 };
export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), got = (n) => (g) => g.got[gold[n].i], { coin, lane, skill, crop, spin, flip, drop, hook, pins, hood, magnet, cradle, kick, multi, tilt, roll, head } = Z; void coin;
  const flag = (id, k = 0) => level.checkpoints.findIndex((c) => c.s >= Z[id].a - 1) + k, go = (n, v = 4, o) => to((g) => (g.got[gold[n].i] ? null : gold[n].p), v, { near: 0.1, dash: true, ...o }), near = (p, r = 1.2) => (g) => flat(g.ball.p, p) < r && g.ball.air < 0.1 && Math.abs(g.ball.p[1] - 0.5 - p[1]) < 1.5;
  const beside = (id, fr, s, x, n, back = 3, v = 5, r = 3) => ({ flag: flag(...[id].flat()), won: got(n), seconds: 90, steps: [line(near(onPath(fr, s - back), r)), go(n, v), to(onPath(fr, s + 2, x * 0.5), 4)] });
  const T = flip.tables, pops = crop.pops.map((q) => q.p);
  return {
    'ticket behind the start': { flag: -1, won: got(0), steps: [go(0, 3), to([0, 0, 1], 4)] },
    'ticket high round the arch': { flag: flag('lane', 1), won: got(1), seconds: 60, steps: [line(near(onPath(lane.fr, 156), 3)), along(lane.fr, 150, 172, (s) => -3.1 * Math.min(1, Math.max(0, (s - 156) / 5)), 13, 4)] },
    'ticket in the corner behind the bumpers': { flag: flag('skill'), won: got(2), seconds: 60, steps: [line(near(crop.W(0, 0, 30.4), 1.5)), go(2, 4), to(crop.W(0, 0, 30.6), 5)] },
    'ticket on the brink of the second drain': { flag: flag('flip', 1), won: got(3), steps: [to(T[1].S(12, 0), 5), go(3, 3), to(T[1].S(12, 0), 5)] },
    'ticket behind the last target': beside('drop', drop.fr, 57.6, -3.4, 4, 2.5, 4),
    'ticket behind a slingshot': { flag: flag('hook', 1), won: got(5), seconds: 60, steps: [line(near(onPath(hook.fr, 66.8), 2.4)), go(5, 4), to(onPath(hook.fr, 68, 0), 4)] },
    'ticket under the pins': { flag: flag('pins', -1), won: got(6), seconds: 60, steps: [line(near(onPath(pins.fr, 39.4), 2.6)), go(6, 5), to(onPath(pins.fr, 42, 3), 4)] },
    'ticket between two coils': { flag: flag('hood', 2), won: got(7), seconds: 60, steps: [line(near(onPath(hood.fr2, 49.6), 1.6)), go(7, 4), to(onPath(hood.fr2, 52, 0), 4)] },
    'ticket behind the fifth magnet': { flag: flag('magnet'), won: got(8), seconds: 60, steps: [line(near(magnet.W(3.2, 0, 40.6), 1.6)), go(8, 5), to(magnet.W(3.4, 0, 42), 5)] },
    'ticket past the last cradle': beside('cradle', cradle.fr, 46.6, -5.2, 9, 1.4, 4),
    'ticket in the corner of the first deck': { flag: flag('kick', 1), won: got(10), seconds: 60, steps: [to(onPath(kick.d1, 9.5, 5.8), 5), to(onPath(kick.d1, 9.8, 9.6), 5), go(10, 4), to(onPath(kick.d1, 9.8, 9.6), 5), to(onPath(kick.d1, 9.3, 3), 5)] },
    'ticket at the edge of the crowd': { flag: flag('multi', 1), won: got(11), seconds: 60, steps: [free((g) => { const q = onPath(multi.fr, 31.5, 1.5); return push(g, q[0], q[2], 3, 1); }, (g) => { const t = g.world.t, M = multi.balls; for (let k = 0; k < 1.8; k += 0.1) for (let i = 0; i < 5; i++) if (flat(g.world.bodies.find((b) => b.name === `steelball${i}`).pose(t + k).p, gold[11].p) < 3) return false; void M; return true; }, 20), go(11, 6), to(onPath(multi.fr, 32, 2), 5)] },
    'ticket under the bob': { flag: flag('tilt'), won: got(12), seconds: 60, steps: [line((g) => flat(g.ball.p, tilt.c) < 7.4), go(12, 6), to((g) => { const q = tilt.bob.at(g.world.t); return flat(g.ball.p, tilt.c) > 5 ? null : [2 * tilt.c[0] - q[0], 0, 2 * tilt.c[2] - q[2] - 1]; }, 6, { give: 5 })] },
    'ticket between two reels': beside('roll', roll.fr, 3 * roll.face + 4 * roll.gap - 0.6, -2.75, 13, 1.6, 4, 1.4),
    'ticket beside the last gate': { flag: flag('head', 1), won: got(14), steps: [go(14, 5), to([head.gate[0], 0, head.gate[2] + 3], 5)] },
    'the lit lane': { flag: flag('skill'), won: (g) => g.skill, seconds: 60, steps: [to(onPath(skill.fr, 5), 4), free((g) => { const t = g.world.t, me = g.along(skill.fr), i = 1, ok = skill.lit(t + 1.05) === i && skill.lit(t + 0.8) === i, q = onPath(skill.fr, ok || me.s > 7.6 ? 14 : 6, skill.xs[i]); return push(g, q[0], q[2], ok || me.s > 7.6 ? 7 : Math.min(3, flat(q, g.ball.p) * 2), 1); }, (g) => g.skill || g.along(skill.fr).s > 15, 20)] },
    'all six bumpers': { flag: flag('skill'), won: (g) => g.bumped, seconds: 120, steps: [line(near(crop.W(0, 0, 3), 1.4)), free((g) => { const left = crop.pops.filter((q) => !g.round.has(q.name)).sort((a, b) => flat(a.at(g.world.t), g.ball.p) - flat(b.at(g.world.t), g.ball.p))[0]; const q = left?.at(g.world.t + 0.3) ?? pops[0]; return push(g, q[0], q[2], 7, 1); }, (g) => g.bumped, 60)] },
    'past every spinner': { flag: flag('spin'), won: (g) => g.spun, seconds: 90, steps: [line((g) => g.spun)] },
    'every target': { flag: flag('drop'), won: (g) => g.swept, seconds: 90, steps: [to(onPath(drop.fr, 3), 5), ...drop.banks.flatMap((b) => [free((g) => { const q = b.list.filter((x) => x.body.lit === null).sort((x, y) => flat(x.p, g.ball.p) - flat(y.p, g.ball.p))[0]; if (!q) return [0, 0]; const me = g.along(drop.fr), aim = me.s > b.s - 1.6 && Math.abs(me.x - q.x) > 0.5 ? onPath(drop.fr, b.s - 2.2, q.x) : onPath(drop.fr, b.s, q.x); return push(g, aim[0], aim[2], 6, 1); }, () => b.list.every((q) => q.body.lit !== null), 14), to(onPath(drop.fr, b.s + 3), 6)])] },
    'through the shaking': { flag: flag('tilt'), won: (g) => g.steady, seconds: 60, steps: [line((g) => g.steady)] },
  };
}
