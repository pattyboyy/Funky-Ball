// How to win every crown in the book and pull off every feat.
import { buildLevel } from '../../src/worlds/quire/course.js';
import { Game } from '../../src/worlds/quire/rules.js';
import { SEALS, LANDS, BADGE, RANKS } from '../../src/worlds/quire/words.js';
import { tune } from '../../src/worlds/quire/tunes.js';
import { onPath } from '../../src/shapes.js';
import { to, along, line, wait, free, push, flat } from '../dares.mjs';

export { buildLevel, Game };
export const seals = SEALS, ranks = RANKS, feats = 6, names = LANDS.map(([n]) => n), marks = Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods = Object.fromEntries(LANDS.map(([n, , m]) => [n, m])), tunes = tune;
export const solid = ['hare', 'letter', 'paw', 'tail', 'signet', 'billow', 'cask', 'ring', 'rider', 'pike', 'beam', 'maw', 'door']; export const room = 3.4;
export const fair = { finish: 11, falls: 8, worst: 2.4 };
export function dares(level) {
  const Z = level.zones, gold = level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold), got = (n) => (g) => g.got[gold[n].i], { capital, quill, letters, cat, wax, vine, dragon, worm, sea, ship, whale, dial, lists, fort, babel, mouth, gold: gilt, finis } = Z;
  const flag = (id, k = 0) => level.checkpoints.findIndex((c) => c.s >= Z[id].a - 1) + k, go = (n, v = 4, o) => to((g) => (g.got[gold[n].i] ? null : gold[n].p), v, { near: 0.1, dash: true, ...o }), near = (p, r = 1.2) => (g) => flat(g.ball.p, p) < r && g.ball.air < 0.1 && Math.abs(g.ball.p[1] - 0.5 - p[1]) < 1.5;
  // Along the usual way until a little short of it, aside for the crown, and back on to the road.
  const beside = (id, k, fr, s, x, n, back = 3, v = 5, r = 3) => ({ flag: flag(id, k), won: got(n), seconds: 90, steps: [line(near(onPath(fr, s - back), r)), go(n, v), to(onPath(fr, s + 2, x * 0.4), 4)] });
  const seal = wax.list[1], V = ship.voyage, w1 = whale.whales[1], pens = quill.pens, runs = worm.runs;
  // Round the dial behind a gap until it is square in front, and through.
  const bearing = (g) => Math.atan2(-(g.ball.p[0] - dial.c[0]), -(g.ball.p[2] - dial.c[2])), thread = (q, from, to) => () => { let go = false; return (g) => { const t = g.world.t, y = bearing(g), r = flat(g.ball.p, dial.c), off = r < 2.2 && !go ? q.off(dial.yout, t) + dial.yout - y : q.off(y, t), a = y + off, w = (q.dir * 2 * Math.PI) / q.P; const vr = (g.ball.v[0] * (g.ball.p[0] - dial.c[0]) + g.ball.v[2] * (g.ball.p[2] - dial.c[2])) / Math.max(r, 0.2); if (Math.abs(r - to) < 0.45 && (Math.abs(vr) < 1 || to < 2 || to > 11)) return null; const tang = [-Math.cos(a), Math.sin(a)], out = [-Math.sin(a), -Math.cos(a)], vt = g.ball.v[0] * tang[0] + g.ball.v[2] * tang[1], err = Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(r, q.r); if (Math.abs(err) < 0.3 && Math.abs(vt - w * r) < 0.6) go = true; const most = go ? 2.8 : 4, k = Math.max(-most, Math.min(most, ((go ? to + (to > 11 || to < 2 ? Math.sign(to - from) * 0.45 : 0) : from) - r) * 2.4)), m = Math.max(-4, Math.min(4, w * r + err * 1.8)), vo = g.ball.v[0] * out[0] + g.ball.v[2] * out[1], et = Math.max(-0.8, Math.min(0.8, (m - vt) * 0.8)), eo = Math.max(-0.6, Math.min(0.6, (k - vo) * 0.6)); return [tang[0] * et + out[0] * eo, tang[1] * et + out[1] * eo]; }; };
  // Is there nobody coming in lane e while one goes from a to b?
  const keep = (t, e, a, b, pace = 6) => { for (let k = 0; k <= (b - a) / pace + 0.6; k += 0.1) for (let i = 0; i < lists.n; i++) if (lists.side(i) === e) { const q = lists.s(i, t + k); if (q !== null && q > a - 5 && q < b + 5) return false; } return true; };
  return {
    'crown behind the start': { flag: -1, won: got(0), steps: [go(0, 3), to(onPath(capital.pad, 4.4), 4)] },
    'crown on the wet ink': beside('quill', 1, pens[1].fr, 27, -1.9, 1, 3.4, 6),
    'crown at the end of the line': beside('letters', 2, letters.words[1].fr, 63, 3.9, 2, 3.6, 5),
    'crown under the tail': { flag: flag('cat', 1), won: got(3), seconds: 60, steps: [line(near(onPath(cat.fr, 46.4, -2.6), 1.6)), to(onPath(cat.fr, 51.6, -4.7), 6), to(onPath(cat.fr, 56.2, -4), 5), wait((g) => { const a = cat.tail.sweep(g.world.t); return a > -0.15 && a < 0.2 && cat.tail.sweep(g.world.t + 0.2) > a; }, onPath(cat.fr, 56.4, -3.8)), go(3, 7), to(onPath(cat.fr, 57.5, 0), 6)] },
    'crown past the last seal': beside('wax', 1, wax.fr, 60.6, -3.5, 4, 2.2, 4),
    'crown at the edge of a leaf': { flag: flag('vine', 1), won: got(5), seconds: 60, steps: [line(near(vine.list[2].at(0, 1.4), 1.6)), go(5, 4), to(vine.list[2].at(0, 5.4), 4)] },
    'crown on the second knot': beside('dragon', 1, dragon.fr, 124, 2, 6, 2.4, 5),
    'crown in front of the worm': beside('worm', 0, runs[0].fr, 30, 2.1, 7, 3, 6),
    'crown behind the last wave': beside('sea', 0, sea.fr, 45.6, -4.5, 8, 1.6, 5),
    'crown over the side': { flag: flag('ship'), won: got(9), seconds: 60, steps: [line((g) => V.body.lit !== null && g.world.t - V.body.lit > 2.2 && g.ball.ground?.tag === 'ship'), free((g) => { const u = g.world.t - V.body.lit, s = V.s(u), v = ship.vel(g.world.t), q = onPath(ship.fr, s, s > 10 && s < 32 ? 2.2 : 0), x = q[0] - g.ball.p[0], z = q[2] - g.ball.p[2], m = [(v[0] + x * 3 - g.ball.v[0]) * 0.6, (v[2] + z * 3 - g.ball.v[2]) * 0.6], n = Math.max(1, Math.hypot(...m)); return [m[0] / n, m[1] / n]; }, (g) => V.there(g.world.t), 14)] },
    'crown on a flipper': { flag: flag('whale', -1), won: got(10), seconds: 60, steps: [line(near(w1.c, 3)), go(10, 4), to(w1.c, 4)] },
    'crown in the middle of the dial': { flag: flag('dial'), won: got(11), seconds: 90, steps: [line((g) => g.got[gold[11].i])] },
    'crown in the second nook': { flag: flag('lists', 1), won: got(12), seconds: 90, steps: [to(onPath(lists.fr, 40, -0.6), 4, { near: 0.4 }), wait((g) => keep(g.world.t, -1, 39, 50), onPath(lists.fr, 40, -0.6)), to(onPath(lists.fr, 43.4, -2.6), 7, { dash: true, near: 0.9 }), to(onPath(lists.fr, 47.4, -3), 7, { dash: true, near: 1 }), go(12, 6), wait((g) => keep(g.world.t, -1, 47, 57), gold[12].p), to(onPath(lists.fr, 48.2, -3), 6, { dash: true }), to(onPath(lists.fr, 53, -2.6), 8, { dash: true }), to(onPath(lists.fr, 57, -0.6), 6)] },
    'crown on the battlements': beside('fort', 1, fort.fr, 36.6, 2.1, 13, 2.4, 5),
    'crown on the edge of the tower': beside('babel', 1, babel.fr, 111.5, 1.95, 14, 2.6, 5),
    'crown by the last tooth but one': beside('mouth', 1, mouth.fr, 36.6, -3.5, 15, 1.6, 4),
    'crown high on the gold': { flag: flag('gold'), won: got(16), seconds: 60, steps: [line(near(onPath(gilt.fr, 46), 3)), along(gilt.fr, 44, 69, (s) => (s < 53 ? -1.4 : 3.8), 15, 3)] },
    'crown past the finish': { flag: flag('finis'), won: got(17), steps: [to(onPath(finis.hall, 18, 5), 5), go(17, 5), to(onPath(finis.hall, 18, 3), 5)] },
    'hot on the heels of the quill': { flag: flag('quill'), won: (g) => g.wet, seconds: 60, steps: [line((g) => pens[0].list[0].lit !== null), free((g) => { const q = pens[0], t = g.world.t, me = g.along(q.fr), nib = q.nib(t - (q.list[0].lit ?? t)), aim = onPath(q.fr, Math.max(0, Math.min(q.L, Math.min(nib - 1.2, me.s + 2.2)))), v = me.s > nib - 2.6 ? 5.4 : 8; return nib < 3 ? push(g, onPath(q.pad, 6.4)[0], onPath(q.pad, 6.4)[2], 2, 1) : push(g, aim[0], aim[2], Math.min(v, 1 + flat(aim, g.ball.p) * 5), 1); }, (g) => g.wet, 20)] },
    'in the hollow of a seal': { flag: flag('wax'), won: (g) => g.sealed, seconds: 60, steps: [line(near(onPath(wax.fr, seal.s - 4.4), 1.6)), wait((g) => { const u = (g.world.t + seal.off) % seal.P; return u > 0.8 && u < 1.6; }, onPath(wax.fr, seal.s - 4.4)), to(seal.p, 8, { near: 0.35 }), wait((g) => g.sealed, seal.p), wait((g) => { const u = (g.world.t + seal.off) % seal.P; return u > 0.8 && u < 1.6; }, seal.p)] },
    'ahead of the worm by a whisker': { flag: flag('worm'), won: (g) => g.whisker, seconds: 60, steps: [line((g) => runs[0].list[0].lit !== null), free((g) => { const q = runs[0], me = g.along(q.fr), lead = q.lead(g.world.t, me.s), aim = onPath(q.fr, Math.min(q.L, me.s + 1.8)); return push(g, aim[0], aim[2], me.s < 4 ? 4 : lead > 3.2 ? 3 : lead > 2.2 ? 4.4 : 7, 1); }, (g) => g.whisker || g.along(runs[0].fr).s > runs[0].L - 0.6, 24)] },
    'off a whale as it dives': { flag: flag('whale', -1), won: (g) => g.jonah, seconds: 60, steps: [line(near(add3(w1.c, whale.f, 1), 1)), wait((g) => w1.body.lit !== null && w1.left(g.world.t) < 0.7, add3(w1.c, whale.f, 1)), to(whale.isles[1], 11, { dash: true })] },
    'the dial without a touch': { flag: flag('dial'), won: (g) => g.untouched, seconds: 90, steps: [to(dial.P(11.6, dial.yin + Math.PI), 4), thread(dial.rings[0], 11.5, 8.3), thread(dial.rings[1], 8.3, 5.1), thread(dial.rings[2], 5.1, 1), to(dial.c, 3), thread(dial.rings[2], 1.6, 5.1), thread(dial.rings[1], 5.1, 8.3), thread(dial.rings[0], 8.3, 11.5), free((g) => { const y = bearing(g), d = Math.atan2(Math.sin(dial.yout - y), Math.cos(dial.yout - y)), q = dial.P(11.5, y + Math.sign(d) * Math.min(0.3, Math.abs(d))); return push(g, q[0], q[2], 4, 1); }, (g) => flat(g.ball.p, dial.P(11.5, dial.yout)) < 1, 20), to(dial.P(14, dial.yout), 4)] },
    // from gap to gap: nobody can touch you there, if you keep to the middle
    'the lists in one lane': { flag: flag('lists'), won: (g) => g.gallant, seconds: 90, steps: [to(onPath(lists.fr, 3.4, 0.3), 4), ...lists.bars.flatMap(([a, b], i) => [wait((g) => keep(g.world.t, 1, a - 2, b + 1), onPath(lists.fr, i ? a - 3 : 3.4, 0.3)), to(onPath(lists.fr, a + 0.6, 2.4), 8, { dash: true, near: 1 }), to(onPath(lists.fr, b - 0.6, 2.4), 8, { dash: true, near: 1 }), to(onPath(lists.fr, b + 3, 0.3), 5)])] },
  };
}
const add3 = (p, f, d) => [p[0] + f[0] * d, p[1], p[2] + f[2] * d];
