// How to catch every gold butterfly in the paper world and pull off every feat.
import { buildLevel } from '../../src/worlds/fold/course.js';
import { Game } from '../../src/worlds/fold/rules.js';
import { SEALS, LANDS, BADGE, RANKS } from '../../src/worlds/fold/words.js';
import { tune } from '../../src/worlds/fold/tunes.js';
import { onPath } from '../../src/shapes.js';
import { to, along, line, wait, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const solid = ['cone', 'wad', 'rock', 'peak', 'die', 'stamp', 'doll', 'swan', 'tissue', 'card', 'popup', 'sail']; export const room = 2.2;
export const fair = { finish: 10, falls: 11, worst: 2.5 };
export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), got = (n) => (g) => g.got[gold[n].i], { press, shops, leap, mills, atlas, fans, plane, holes, cut, dolls, fortune, tiger, boat, dice, post, lamps, last } = Z;
  const flag = (id, k = 0) => level.checkpoints.findIndex((c) => c.s >= Z[id].a - 1) + k, go = (n, v = 4, o) => to((g) => (g.got[gold[n].i] ? null : gold[n].p), v, { near: 0.1, dash: true, ...o }), near = (p, r = 1.2) => (g) => flat(g.ball.p, p) < r && g.ball.air < 0.1;
  // A frog that wants to come down in one particular place, however many hops that takes.
  const hopTo = (p, until) => free((g) => { const { p: q, v, air } = g.ball, dx = p[0] - q[0], dz = p[2] - q[2], d = Math.hypot(dx, dz) || 1, T = air < 0.02 ? 1 : Math.max(0.12, (v[1] + Math.sqrt(Math.max(0, v[1] * v[1] + 44 * (q[1] - p[1])))) / 22), k = air < 0.02 ? Math.min(4.6, d) / d : 1 / T, a = [(dx * k - v[0]) * 0.55, (dz * k - v[2]) * 0.55], m = Math.max(1, Math.hypot(...a)); return a.map((x) => x / m); }, until, 9);
  const beside = (id, fr, s, x, n, back = 3, v = 5) => ({ flag: flag(...[id].flat()), won: got(n), seconds: 90, steps: [line((g) => flat(g.ball.p, onPath(fr, s - back)) < 3.1 && g.ball.p[1] > onPath(fr, s - back)[1] - 1), go(n, v), to(onPath(fr, s + 2, x * 0.5), 4)] });
  return {
    'butterfly behind the start': { flag: -1, won: got(0), steps: [go(0, 3), to([0, 0, 1], 4)] },
    'butterfly after the third bridge': { flag: flag('press', 1), won: got(1), steps: [line(near(onPath(press.pads[2], 3))), go(1, 3), to(onPath(press.pads[2], 3), 3)] },
    'butterfly between two shops': { flag: flag('shops'), won: got(2), seconds: 80, steps: [line((g) => flat(g.ball.p, onPath(shops.fr, 44.4)) < 2.2), wait((g) => shops.rows[4].two[1].flat(g.world.t, 1.6), onPath(shops.fr, 44.4, 1.6)), go(2, 5), to(onPath(shops.fr, 50, 1.6), 6)] },
    'butterfly on a spare lily pad': { flag: flag('leap'), won: got(3), seconds: 90, steps: [line((g) => g.ball.ground?.name === 'pad3'), hopTo(leap.pads[10].p, (g) => g.got[gold[3].i]), hopTo(leap.pads[5].p, (g) => g.ball.ground?.name === 'pad5')] },
    'butterfly at the bend by the windmills': beside('mills', mills.fr, 50, -2.2, 4),
    'butterfly at the edge of the map': { flag: flag('atlas'), won: got(5), steps: [line((g) => flat(g.ball.p, atlas.maps[0].cells[4].c) < 2.7), go(5, 5), to(atlas.maps[0].cells[6].c, 5)] },
    'butterfly at the rim of the fan': { flag: flag('fans'), won: got(6), steps: [line((g) => flat(g.ball.p, fans.fans[1].at(-0.45)) < 1.4), go(6, 5), to(fans.fans[1].at(-1.2), 5)] },
    'butterfly off the flight path': { flag: flag('plane', 1), won: got(7), steps: [line((g) => g.form === 'plane' && g.ball.air > 0.1 && g.at > level.checkpoints[flag('plane', 1)].s + 9), go(7, 10), to(plane.decks[1].mark, 9)] },
    'butterfly in the small hole': { flag: flag('holes'), won: got(8), seconds: 90, steps: [line(near(onPath(holes.fr, holes.pages[3].s - 1.4), 1)), wait((g) => { const u = holes.P - holes.pages[3].due(g.world.t); return u > 0.8 && u < 1.2; }, onPath(holes.fr, holes.pages[3].s - 1.4)), go(8, 5), wait((g) => { const u = holes.P - holes.pages[3].due(g.world.t); return u > 0.8 && u < 1.6; }, gold[8].p)] },
    'butterfly with the scissors behind': beside('cut', cut.fr, 60, 2.4, 9, 6, 7),
    'butterfly inside the ring of dolls': { flag: flag('dolls'), won: got(10), seconds: 90, steps: [line((g) => g.got[gold[10].i])] },
    'butterfly by the fortune tellers': beside('fortune', fortune.fr, 28.6, -2.5, 11, 2),
    'butterfly behind the wrong screen': beside('tiger', tiger.fr, 45, -2.9, 12, 2.4),
    'butterfly on the outside of the bend': beside('boat', boat.bend, 31, 3, 13, 4, 6),
    'butterfly at the edge of the board': beside('dice', dice.fr, 30.5, 4.5, 14, 3),
    'butterfly between two stamps': { flag: flag('post', 1), won: got(15), steps: [line((g) => flat(g.ball.p, onPath(post.fr, 22.4)) < 2.4), wait((g) => post.stamps.slice(4).every((q) => q.clear(g.world.t + 0.2, 0.9)), onPath(post.fr, 22.4)), go(15, 6), to(onPath(post.fr, 28), 6)] },
    'butterfly at the edge of a lantern': { flag: flag('lamps', 1), won: got(16), steps: [line((g) => g.ball.ground?.name === 'wick2'), go(16, 5), to(lamps.row[4].p, 5)] },
    'butterfly on the last runway': beside(['last', 1], last.ramp, 6, 2.7, 17, 6, 6),
    'a clear round': { flag: flag('leap'), won: (g) => g.round, steps: [line((g) => g.round)] },
    'three landings dead centre': { flag: flag('plane'), won: (g) => g.target, seconds: 80, steps: [line((g) => g.target)] },
    'six slams in the hole': { flag: flag('holes'), won: (g) => g.slams, seconds: 100, steps: [line(near(holes.pages[0].hole(0), 0.7)), wait((g) => g.slams, holes.pages[0].hole(0))] },
    'faster than the scissors': { flag: flag('cut'), won: (g) => g.lead, steps: [line((g) => g.at > cut.a + 6), line((g) => g.lead)] },
    'a dance with the dolls': { flag: flag('dolls'), won: (g) => g.dance, seconds: 90, steps: [line(near(dolls.ring.c, 1.4)), wait((g) => g.dance, dolls.ring.c)] },
    'nothing but tissue': { flag: flag('tiger'), won: (g) => g.tissue, steps: [line((g) => g.tissue)] },
  };
}
void along; void push;
