// How to take every golden thimble in the knitted Arctic and pull off every feat.
import { buildLevel } from '../../src/worlds/yarn/course.js';
import { Game, FAR } from '../../src/worlds/yarn/rules.js';
import { SEALS, LANDS, BADGE, RANKS } from '../../src/worlds/yarn/words.js';
import { tune } from '../../src/worlds/yarn/tunes.js';
import { onPath } from '../../src/shapes.js';
import { to, along, line, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const solid = ['puffin'];
export const fair = { finish: 10, falls: 6, worst: 2 }; // of twelve average players: how many must finish in time, falls a run, falls in the worst land

export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), won = (n) => (g) => g.got[gold[n].i], past = (id, s) => (g) => g.at >= Z[id].a + s, { floe, pins, sew, knot, bowl, buttons, quilt, pond, loops, jump } = Z;
  const flag = (id) => level.checkpoints.findIndex((c) => c.s >= Z[id].a - 1), go = (n, v = 4, o) => to((g) => (g.got[gold[n].i] ? null : gold[n].p), v, { near: 0.1, dash: true, ...o });
  return {
    'thimble on the igloo': { flag: -1, won: won(0), steps: [to([0, 0, -6.5], 5), to([floe.pom[0], 0, floe.pom[2] - 4], 5, { near: 0.3 }), (lv, k) => to((g) => (g.ball.air > 0.3 || g.ball.v[1] > 3 ? null : floe.pom), 5 + (k % 3), { near: 0, dash: true })(lv, k), go(0, 4.5, { give: 4 })] },
    'thimble on the side cushion': { flag: flag('pins'), won: won(1), steps: [line((g) => flat(g.ball.p, pins.cs[1]) < 2.4), to(pins.cs[1], 3, { near: 0.4 }), to(pins.side, 3, { near: 0.5, give: 12 }), to(pins.cs[1], 3, { near: 1.5, give: 12 })] },
    'thimble under the needle': { flag: flag('sew'), won: won(2), steps: [line(past('sew', 9 + 17 + 4 * 11.4 - 5)), free((g) => { const q = sew.list.filter((o) => o.i === 4); return g.world.t && q[0].clear(g.world.t + 0.1, 0.7) ? null : push(g, ...[0, 2].map((i) => onPath(sew.fr, 17 + 4 * 11.4 - 3)[i]), 3); }, () => false, 6), go(2, 7, { give: 3 })] },
    'thimble at the loose end': { flag: flag('knot') + 1, won: won(3), steps: [to(knot.spur[0].p, 3, { near: 0.35 }), (lv, k) => along(knot.spur, 0, 12, 0, 3 + (k % 3) * 0.5, 2)(lv, k), to(knot.tip, 3, { near: 0.5 }), (lv, k) => along([...knot.spur].reverse().map((f, i, a) => ({ ...f, s: a[0].s - f.s, f: f.f.map((v) => -v), r: f.r.map((v) => -v) })), 0, 12.5, 0, 3, 2)(lv, k), to(onPath(knot.mid, 1.5), 2.5, { near: 0.25, give: 9 })] },
    'thimble on the puffin perch': { flag: flag('bowl'), won: won(4), steps: [line(past('bowl', 8 + 46 + 6)), to((g) => bowl.perch0 ?? gold[4].p, 4, { near: 0.5 }), to(onPath(bowl.alley, 11), 4, { near: 1 })] },
    'thimble through the buttonhole': { flag: flag('buttons'), won: won(5), steps: [line((g) => flat(g.ball.p, buttons.list[2].c) < 4.2), (lv, k) => free((g) => { const q = buttons.list[2], t = g.world.t + 0.25, a = -(q.spin * t + q.off) + (k % 4) * 1.571; return push(g, q.c[0] + 1.4 * Math.cos(a), q.c[2] + 1.4 * Math.sin(a), 3, 1); }, (g) => g.ball.p[1] < buttons.list[2].c[1] - 0.6, 12)(lv, k), go(5, 3, { give: 5 })] },
    "thimble on the bear's tummy": { flag: flag('quilt'), won: won(6), steps: [line(past('quilt', 9 + 33)), (lv, k) => to((g) => (g.got[gold[6].i] ? null : gold[6].p), 6 + (k % 4), { near: 0, give: 14, dash: true })(lv, k)] },
    'thimble in mid-air': { flag: flag('jump'), won: won(7), steps: [(lv, k) => along(jump.fr, 0, 46, 0, 22.8 + k * 0.5, 6)(lv, k), free((g) => (g.gliding ? [0, 0] : [jump.f[0], jump.f[2]]), (g) => g.leap > 0, 9)] }, // let go of everything, and float
    'every pin on the hill': { flag: flag('pins'), won: (g) => g.pins.every(Boolean), seconds: 80, steps: [0, 1, 2].flatMap((c) => [line((g) => flat(g.ball.p, pins.cs[c]) < 3), free((g) => { const mine = pins.pins.map((p, i) => ({ p, i })).filter(({ p, i }) => !g.pins[i] && flat(p, pins.cs[c]) < 6).sort((a, b) => flat(a.p, g.ball.p) - flat(b.p, g.ball.p))[0]; return mine ? push(g, mine.p[0], mine.p[2], 3.4, 1) : null; }, (g) => pins.pins.every((p, i) => g.pins[i] || flat(p, pins.cs[c]) >= 6), 20)]) },
    'a strike': { flag: flag('bowl'), won: (g) => g.strike, steps: [(lv, k) => along(bowl.fr, 0, 44, (k % 5) * 0.2 - 0.4, 16 + (k % 3), 5)(lv, k)] },
    'a finger on the bear\'s nose': { flag: flag('quilt'), won: (g) => g.booped, steps: [line(past('quilt', 9 + 58)), to((g) => (g.booped ? null : quilt.nose), 5, { near: 0, dash: true, give: 6 })] },
    'the fox': { flag: flag('pond'), won: (g) => g.caught, seconds: 90, steps: [line((g) => g.at >= Z.pond.a + 12), (lv, k) => free((g) => { const t = g.world.t + 0.5 + (k % 3) * 0.3, q = pond.run(t); return push(g, q[0], q[2], 11, 1); }, (g) => g.caught, 50)(lv, k)] },
    'three loops without a rest': { flag: flag('loops'), won: (g) => g.hooped, steps: [line((g) => g.hooped)] },
    'a ski jump for the record books': { flag: flag('jump'), won: (g) => g.leap >= FAR, steps: [(lv, k) => along(jump.fr, 0, 46, 0, 34, 6)(lv, k), free((g) => { const q = jump.lip.map((v, i) => v + jump.f[i] * 90); return push(g, q[0], q[2], 40, 1); }, (g) => g.leap > 0, 9)] },
    'a clean waltz': { flag: flag('pond'), won: (g) => g.poised, seconds: 60, steps: [line((g) => g.at >= Z.loops.a + 2)] },
  };
}
