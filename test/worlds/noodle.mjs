// How to find every golden gyoza in the kitchen and pull off every feat.
import { buildLevel } from '../../src/worlds/noodle/course.js';
import { Game } from '../../src/worlds/noodle/rules.js';
import { SEALS, LANDS, BADGE, RANKS } from '../../src/worlds/noodle/words.js';
import { tune } from '../../src/worlds/noodle/tunes.js';
import { onPath } from '../../src/shapes.js';
import { to, line, wait, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const solid = ['bottle', 'mill', 'pin', 'pot', 'whisk']; export const room = 3;
export const fair = { finish: 10, falls: 11, worst: 2 };
export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), got = (n) => (g) => g.got[gold[n].i], { belt, chop, grate, skip, wok, steam, grill, sticks, oil, stir, sink, spice, dough, slurp, tray, susan } = Z;
  const flag = (id, k = 0) => level.checkpoints.findIndex((c) => c.s >= Z[id].a - 1) + k, go = (n, v = 4, o) => to((g) => (g.got[gold[n].i] ? null : gold[n].p), v, { near: 0.1, dash: true, ...o });
  // Keep up with something that moves: at(t) says where to be.
  const chase = (at, until, give = 20, k = 3) => free((g) => { const t = g.world.t, a = at(t, g), z = at(t + 0.05, g), ax = (a[0] - g.ball.p[0]) * k + (z[0] - a[0]) / 0.05 - g.ball.v[0], az = (a[2] - g.ball.p[2]) * k + (z[2] - a[2]) / 0.05 - g.ball.v[2], m = Math.max(1, Math.hypot(ax, az)); return [ax / m, az / m]; }, until, give);
  const aboard = (g) => g.ball.air === 0 && g.ball.ground?.tag === 'dish', dish = (g) => { const i = +(g.ball.ground?.tag === 'dish' ? g.ball.ground.name.slice(4) : g.mine ?? 0); g.mine = i; return i; }, lap = (until) => [line(aboard), chase((t, g) => belt.A.pose(dish(g), t).p, until, 40)], cake = grill.sets[0][0], bell = (k) => { const q = susan.bells[k], S = susan.sets[q.n], out = (t, r) => { const p = q.at(t), d = [p[0] - S.c[0], p[2] - S.c[2]], l = Math.hypot(...d); return [S.c[0] + (d[0] / l) * r, p[1], S.c[2] + (d[1] / l) * r]; }; void out; return [chase((t) => q.at(t), (g) => g.rung.has(q.name), 14, 2.2)]; };
  return {
    'gyoza behind the start': { flag: -1, won: got(0), steps: [go(0, 3), to([0, 0, 1], 4)] },
    'gyoza on the far side of the belt': { flag: flag('belt', 1), won: got(1), seconds: 100, steps: lap((g) => { const s = belt.A.at(dish(g), g.world.t); return g.got[gold[1].i] && s > 1 && s < 4; }) },
    'gyoza beside the second cleaver': { flag: flag('chop'), won: got(2), steps: [line((g) => g.at > chop.a && flat(g.ball.p, onPath(chop.fr, chop.blades[1].s - 3.4)) < 1.4), wait((g) => flat(g.ball.p, onPath(chop.fr, chop.blades[1].s - 3.2, 3.2)) < 0.7 && chop.blades[1].clear(g.world.t + 0.2, 3.4, 1.2, 1.4), onPath(chop.fr, chop.blades[1].s - 3.2, 3.2)), go(2, 6), to(onPath(chop.fr, chop.blades[1].s + 2.5, 2.6), 6)] },
    'gyoza at the edge of the grater': { flag: flag('grate'), won: got(3), steps: [line((g) => flat(g.ball.p, onPath(grate.fr, 21)) < 3), go(3, 6), to(onPath(grate.fr, 33, -1.5), 6)] },
    'gyoza between the ropes': { flag: flag('skip'), won: got(4), steps: [line((g) => flat(g.ball.p, onPath(skip.fr, 34)) < 1), go(4, 4), to(onPath(skip.fr, 37, 0), 3)] },
    'gyoza up the side of a wok': { flag: flag('wok'), won: got(5), steps: [line((g) => g.ball.ground?.name === 'wok1'), go(5, 6, { give: 3 }), to(wok.woks[1].c, 4)] },
    'gyoza on the second basket': { flag: flag('steam'), won: got(6), steps: [line((g) => flat(g.ball.p, onPath(steam.decks[2], 5)) < 1.3), go(6, 3.4), to(onPath(steam.decks[2], 6), 3)] },
    'gyoza beside the griddle': { flag: flag('grill'), won: got(7), steps: [line((g) => flat(g.ball.p, onPath(grill.mid, 2.5)) < 1.2), go(7, 3), to(onPath(grill.mid, 2.5), 3)] },
    'gyoza on a chopstick rest': { flag: flag('sticks', 1), won: got(8), steps: [line((g) => flat(g.ball.p, onPath(sticks.rests[2], 3)) < 1.2), go(8, 3), to(onPath(sticks.rests[2], 3), 3)] },
    'gyoza up the wall of the slide': { flag: flag('oil'), won: got(9), steps: [line((g) => flat(g.ball.p, onPath(oil.fr, 82)) < 3), go(9, 9, { give: 3 })] },
    'gyoza in the middle of the bowl': { flag: flag('stir'), won: got(10), steps: [line((g) => flat(g.ball.p, stir.P(11.4, 2.6)) < 2.5 || flat(g.ball.p, stir.P(11.4, -2.6)) < 2.5), wait((g) => stir.W.every((w) => [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1].every((u) => { const q = stir.P(Math.max(0, 11.4 - 6.5 * u), 2.9), e = w.at(g.world.t + u); return Math.hypot(e[0] - q[0], e[2] - q[2]) > 2.3; })), stir.P(11.4, 2.9)), go(10, 7), to(stir.P(11, 1.6), 7)] },
    'gyoza on the tap': { flag: flag('sink'), won: got(11), seconds: 90, steps: [line((g) => g.ball.ground?.name === 'suds0'), wait((g) => flat(g.ball.p, sink.o(-1.3, 0, 8.4)) < 0.6, sink.o(-1.3, 0, 8.4)), wait((g) => sink.F.level(g.world.t) > 0.985, sink.o(-1.3, 0, 8.4)), go(11, 6), wait((g) => sink.F.level(g.world.t) > 0.985, sink.tap), to(sink.o(-1.9, 0, 14.9), 5, { near: 1 })] },
    'gyoza behind the peppermill': { flag: flag('spice'), won: got(12), steps: [line((g) => flat(g.ball.p, onPath(spice.parts[1], 13, 1.7)) < 1.5), go(12, 4), to(onPath(spice.parts[1], 15.5, 0), 4)] },
    'gyoza in a nook of dough': { flag: flag('dough'), won: got(13), seconds: 100, steps: [line((g) => g.got[gold[13].i])] },
    'gyoza inside the slurp': { flag: flag('slurp'), won: got(14), steps: [line((g) => flat(g.ball.p, onPath(slurp.fr, 62)) < 3), go(14, 12, { give: 3 })] },
    'gyoza where the waiter waits': { flag: flag('tray'), won: got(15), steps: [line((g) => flat(g.ball.p, onPath(tray.pads[1], 2.8)) < 1.2), go(15, 3), to(onPath(tray.pads[1], 2.8), 3)] },
    'gyoza in the middle of the table': { flag: flag('susan', 1), won: got(16), steps: [line((g) => g.got[gold[16].i])] },
    'gyoza beside the last gate': { flag: flag('soup', 1), won: got(17), seconds: 80, steps: [line((g) => flat(g.ball.p, Z.soup.g(0, 0, 0.6)) < 1.8), go(17, 4), to(Z.soup.g(0, 0, 4), 4)] },
    'once round the belt': { flag: flag('belt', 1), won: (g) => g.lap, seconds: 100, steps: lap((g) => g.lap) },
    'untouched on the board': { flag: flag('chop'), won: (g) => g.clean, seconds: 80, steps: [line((g) => g.clean)] },
    'the middle of three woks': { flag: flag('wok'), won: (g) => g.toss, steps: [line((g) => g.toss)] },
    'a pancake on both sides': { flag: flag('grill'), won: (g) => g.both, steps: [line((g) => g.ball.ground?.name === cake.name), to(cake.p, 3, { near: 1.4 }), to(onPath(grill.e, 4.6), 5), wait((g) => cake.safe(g.world.t) > 4.2, onPath(grill.e, 4.6)), to(cake.p, 5)] },
    'five bells': { flag: flag('susan'), won: (g) => g.bells, seconds: 140, steps: [line((g) => g.ball.ground?.tag === 'ring0_'), ...[0, 1, 2].flatMap(bell), line((g) => g.ball.ground?.tag === 'ring1_'), ...[3, 4].flatMap(bell)] },
    'hardly wet': { flag: flag('soup', 1), won: (g) => g.skim, steps: [line((g) => g.skim)] },
  };
}
