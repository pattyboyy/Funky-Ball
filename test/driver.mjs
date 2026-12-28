// Shared by the checks: a driver that can go after chosen peaches on the way, and routes for it.
import { Bot } from '../src/game.js';
import { onPath } from '../src/level.js';

// Goes for one peach after another and gives up on one after a few seconds. `dash` ones are taken at full tilt.
export class Hunter extends Bot {
  constructor(level, route, pace = 1) { super({ ...level, route }, pace); }
  steer(g) {
    const w = this.route[this.i]; if (w.want === undefined) return super.steer(g);
    if (w.ride && !this.on) { if (!w.ride(g.world.t)) { this.since = g.world.t; const { p, v } = g.ball, q = w.from(g.world.t), a = [0, 2].map((i) => (q[i] - p[i]) * 1.2 - v[i] * 0.9), m = Math.max(1, Math.hypot(...a)); return a.map((x) => x / m); } this.on = true; } // stand by until the moment comes
    if (g.got[w.want] || g.world.t - this.since > (w.give ?? 4)) { this.on = false; this.go(Math.min(this.i + 1, this.route.length - 1), g.world.t); return this.steer(g); }
    const { p, v } = g.ball, dx = w.p[0] - p[0], dz = w.p[2] - p[2], d = Math.hypot(dx, dz) || 1, top = w.dash ?? Math.min(w.speed * this.pace, 0.8 + d * 2.2);
    let ax = ((dx / d) * top - v[0]) * 0.6, az = ((dz / d) * top - v[2]) * 0.6; const m = Math.max(1, Math.hypot(ax, az)); return [ax / m, az / m];
  }
}

export const golden = (level) => level.peaches.map((p, i) => ({ ...p, i })).filter((p) => p.gold); // in the order you meet them
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const along = (level, p) => level.line.reduce((a, b) => (far(b.p, p) < far(a.p, p) ? b : a)).s;

// Goes for the general, runs at every jar, and picks up all seven stars; otherwise follows the racing line.
export class Daredevil extends Bot {
  constructor(level, pace = 1) { super(level, pace); this.level = level; }
  steer(g) {
    const { p, v } = g.ball, { chess, wall, river } = this.level.zones, t = g.world.t;
    const at = (q, speed, k = 0.7) => { const dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz) || 1; let ax = ((dx / d) * speed - v[0]) * k, az = ((dz / d) * speed - v[2]) * k; const m = Math.max(1, Math.hypot(ax, az)); this.since = t; this.astray = true; return [ax / m, az / m]; };
    const zone = (this.level.sections.filter((q) => q.at !== undefined && q.at <= g.at).at(-1) ?? {}).name;
    if (zone === "The Immortals' Chess" && !g.mated && g.at < this.level.line.at(-1).s && g.elapsed - (this.board ??= g.elapsed) < 30) { // where will he be when I get there?
      const b = g.world.bodies.find((q) => q.name === chess.general); let q = b.pose(t).p; for (let i = 0; i < 4; i++) q = b.pose(t + Math.min(1.4, Math.hypot(q[0] - p[0], q[2] - p[2]) / 8)).p; return at(q, 9);
    }
    if (zone === 'The Long Wall' && g.jars < 4) { // the next jar down the slope, met head on
      let near = 1e9, q; const f = this.level.line[g.mile + 2] ? this.level.line[g.mile + 2].p.map((x, i) => x - this.level.line[g.mile].p[i]) : [0, 0, 0];
      for (const b of g.world.bodies) if (b.tag === 'jar' && !g.world.gone.has(b)) { const c = b.pose(t + 0.12).p, d = Math.hypot(c[0] - p[0], c[2] - p[2]); if (d < near && d < 16 && Math.abs(c[1] - p[1]) < 3 && (c[0] - p[0]) * f[0] + (c[2] - p[2]) * f[2] > 0) { near = d; q = c; } }
      if (q) return at(q, 16, 1.2);
    }
    if (zone === 'The Silver River') { // a line from star to star
      const { fr, marks } = river, start = this.level.sections.find((q) => q.name === zone).at + 7, s = g.at - start + 4; let x = marks[0][1];
      if (s > 26 && s < 240) { marks.forEach(([a, w], i) => { const [b, u] = marks[i + 1] ?? [a + 30, 0]; if (s >= a && s < b) x = w + (u - w) * Math.min(1, Math.max(0, (s - a - 2) / (b - a - 6))); }); return at(onPath(fr, s, x), this.dash ?? 10, 1.1); }
    }
    if (this.astray) { this.astray = false; this.restart(g.ball, t); }
    return super.steer(g);
  }
}

// Everything from the court before the bells to the gate, with every plain peach on the way, the golden ones, or neither.
export function rest(level, { plain = false, gold = false, high = 2.4, ride = 14 } = {}) {
  const base = level.route, start = base.findIndex((w) => w.p[0] === 61 && w.p[2] === -122), home = base.length - 6, scroll = level.zones.scroll.from !== undefined ? along(level, level.zones.scroll.start) : 0, out = [];
  const G = golden(level), [, , , , chess, flower, river] = G, L = level.zones.lotus.leaves, seat = L[6], flight = level.track.filter((t) => t.fr === level.zones.gale.arc);
  const wants = level.peaches.flatMap((q, i) => {
    const s = along(level, q.p); if (s < scroll || flight.some((t) => s > t.s + 1 && s < t.e - 1)) return []; // those hung in the air come to you, or not at all
    if (!q.gold) return plain ? [{ s, w: { p: q.p, want: i, speed: s > 1470 ? 13 : 6, give: 2.2 } }] : [];
    if (!gold) return [];
    if (i === chess.i) return [{ s, w: { p: q.p, want: i, speed: 6, give: 7 } }];
    if (i === flower.i) return [{ s: along(level, seat.c) + 0.1, w: { p: q.p, want: i, speed: 4, give: 5, ride: (t) => Math.sin(t * L.at(-1).w) < -0.2 && Math.cos(t * L.at(-1).w) > 0, from: () => seat.c } }, { s: along(level, seat.c) + 0.2, w: { p: seat.c, speed: 4 } }];
    const fr = level.zones.river.fr, at = 262; // climb the outside of the bend, take it, and settle back to the middle
    return [-16, -12, -8, -4, 0, 3].map((d, k) => ({ s: s + d, w: { p: onPath(fr, at + d + 3, -[1, 2, high, high, high, 1][k]), speed: ride, r: 1.5 } }));
  }).sort((a, b) => a.s - b.s);
  const bend = gold ? along(level, river.p) : 0; let k = 0;
  base.slice(start).forEach((w, n) => { const i = n + start, s = w.p[1] || i >= home ? along(level, w.p) : 0; while (i < home && s >= scroll && k < wants.length && wants[k].s <= s) out.push(wants[k++].w); if (!gold || !bend || s < bend - 17 || s > bend + 4) out.push(w); });
  return out;
}
