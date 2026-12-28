// What moving water does to a ball: currents that carry it down a pipe, bubbles that lift it, places where it sinks slowly
// and can be steered, and a swell that pushes to and fro. Also jets that sweep round, big drops that fall and burst, and honey,
// which holds a ball to its road even upside down; bowls that toss it to one another, steam that lifts it, oil it slips on, and pepper that makes it sneeze.
// A world that wants any of it calls act() from its `forces`.
import { GRAVITY, BALL_R } from './physics.js';

const mod = (a, n) => ((a % n) + n) % n, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// The point of a path nearest to p, looking near the last answer first.
export function nearest(fr, p, from = -1) { let lo = from < 0 ? 0 : Math.max(0, from - 12), hi = from < 0 ? fr.length - 1 : Math.min(fr.length - 1, from + 12), best = 1e9, at = 0; for (let i = lo; i <= hi; i++) { const q = fr[i].p, d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < best) { best = d; at = i; } } return at; }
const along = (fr, s) => { const n = fr.length - 2, i = clamp(Math.floor((s / fr[n + 1].s) * (n + 1)), 0, n), a = fr[i], b = fr[i + 1], k = clamp((s - a.s) / (b.s - a.s || 1), 0, 1); return [0, 1, 2].map((c) => a.p[c] + (b.p[c] - a.p[c]) * k); }; // for evenly spaced paths

// Bubbles that leave the foot of a path every P seconds. `out(t)` lists the ones under way: how old, and where.
export const bubbler = (fr, { v, P, off = 0, out = [0, 0, 0], tag = 'bubble', r = 1 }) => { const L = fr.at(-1).s, T = L / v; return { fr, v, P, off, L, T, out, tag, r, at: (age) => along(fr, clamp(age * v, 0, L)), all(t) { const l = []; for (let a = mod(t + off, P); a < T; a += P) l.push(a); return l; }, next: (t) => P - mod(t + off, P) }; };
// Jets that turn about a middle, like a lawn sprinkler. How deep in one of them a point is, from 0 to 1, and which way it sprays there.
export function sprayAt(j, p, t) {
  const x = p[0] - j.c[0], z = p[2] - j.c[2], r = Math.hypot(x, z); if (r < j.r0 || r > j.R || Math.abs(p[1] - j.c[1]) > 2.4) return null; const a = Math.atan2(z, x), step = (Math.PI * 2) / j.n; let d = mod(a - j.turn(t) + step / 2, step) - step / 2;
  const off = Math.abs(d) * r; return off < j.wide ? { k: Math.min(1, (j.wide - off) / 0.35) * Math.min(1, (j.R - r) / 1.5), out: [x / r, 0, z / r], r } : null;
}
// A big drop that falls on the same spot every P seconds: how far up it is, and whether it has just burst.
export const dripAt = (d, t) => { const u = mod(t + d.off, d.P), left = d.P - u; return { up: left < d.fall ? d.high * (left / d.fall) : null, soon: left < d.warn ? 1 - left / d.warn : 0, burst: u, n: Math.floor((t + d.off) / d.P) }; };
// Sand that runs across a road like a belt: a strip `half` = [across, along] about c, moving at v.
export const drifting = (d, p) => { const x = p[0] - d.c[0], z = p[2] - d.c[2]; return Math.abs(p[1] - d.c[1] - (d.slope ?? 0) * (x * d.f[0] + z * d.f[2])) < 1.6 && Math.abs(x * d.r[0] + z * d.r[2]) < d.half[0] && Math.abs(x * d.f[0] + z * d.f[2]) < d.half[1]; };
// A wall of fire (or whatever) that comes down a road every P seconds: how far along the road it is, or null.
export const waveAt = (w, t) => { const u = mod(t + w.off, w.P) - w.warn; return u < 0 ? null : w.v * u > w.L + 6 ? null : w.L + 3 - w.v * u; };
export const waveSoon = (w, t) => { const u = mod(t + w.off, w.P); return u < w.warn ? u / w.warn : 0; };
export const hidden = (w, s, x) => w.shields.some((q) => s > q.s - q.deep && s < q.s + 0.4 && Math.abs(x - q.x) < q.half);
// How hard a steam vent is blowing, from 0 to 1. Without P it never stops.
export const puffing = (c, t) => { if (!c.P) return 1; const u = mod(t + (c.off ?? 0), c.P); return u < c.on ? Math.min(1, u / 0.3, (c.on - u) / 0.3) : 0; };
export const swellAt = (s, t) => s.force * Math.sin((t / s.P) * Math.PI * 2 + (s.off ?? 0));

// Magnets under the floor: how hard one pulls, from -1 (it pushes) to 1. With `flip` it changes from one to the other, otherwise it is on for a while and then off.
export const magnetAt = (m, t) => { const u = mod(t + (m.off ?? 0), m.P), k = u < m.on ? Math.min(1, u / 0.2, (m.on - u) / 0.2) : m.flip ? -Math.min(1, (u - m.on) / 0.2, (m.P - u) / 0.2) : 0; return k; };
// Somebody leans on the machine every P seconds: which way the knock goes, and how soon it comes (0 to 1 during the last `warn` seconds).
export const nudgeSide = (n) => (mod(n * 7 + (n >> 1) * 3, 4) < 2 ? 1 : -1);
export const nudgeSoon = (q, t) => { const u = mod(t + q.off, q.P), left = q.P - u; return { side: nudgeSide(Math.floor((t + q.off) / q.P) + 1), k: left < q.warn ? 1 - left / q.warn : 0, since: u }; };

export class Flows {
  constructor({ currents = [], bubbles = [], sinks = [], swells = [], jets = [], drips = [], honeys = [], drifts = [], tossers = [], vents = [], slicks = [], peppers = [], belts = [], launchers = [], magnets = [], nudges = [] }) { Object.assign(this, { currents, bubbles, sinks, swells, jets, drips, honeys, drifts, tossers, vents, slicks, peppers, belts, launchers, magnets, nudges }); this.reset(); }
  reset() { this.stream = null; this.bubble = null; this.sink = null; this.hint = -1; this.swell = 0; this.held = null; this.stick = -1; this.spray = null; this.drift = null; this.steam = null; this.slip = null; this.itch = null; this.shot = null; this.flight = null; this.shotAt = -9; this.pulled = null; this.knock = null; }

  // Kickers: a ball that rolls into one is held for a moment and then shot off, through the air to a place it cannot miss, or along the road. True while it is held.
  // { p, r, wait, to, T } flies to `to` in T seconds; `aims` gives a list of { to, T } and `pick(t)` which one it is just then; `dir` and `speed` send it rolling; `at(u)` moves it while it waits.
  launch(g, dt, events, lean) {
    const { ball: { p, v }, world: { t } } = g, q = this.shot;
    if (q) { const L = q.L, c = L.at ? L.at(q.u) : L.p; q.u += dt; g.push = lean.map((x) => -x); for (const i of [0, 2]) g.push[i] += (c[i] - p[i]) * 60 - v[i] * 13; if (q.u < L.wait) return true;
      const a = L.aims ? L.aims[L.pick(t)] : L; this.shot = null; this.shotAt = t; g.push = [0, 0, 0]; if (L.dir) for (let i = 0; i < 3; i++) v[i] = L.dir[i] * L.speed; else { for (const i of [0, 2]) v[i] = (a.to[i] - p[i]) / a.T; v[1] = (a.to[1] + BALL_R - p[1]) / a.T + (GRAVITY * a.T) / 2; g.flying = a.T * 0.94; this.flight = { to: a.to, end: t + a.T, L }; }
      g.ball.air = 0.01; events.push({ type: 'launch', L, tag: L.tag, name: L.name, p: [...p], aim: L.aims ? L.aims.indexOf(a) : 0, T: a.T ?? 0 }); return false; }
    if (this.flight) { const { to, end } = this.flight, left = end - t; g.footing = Math.min(g.footing, p[1] - BALL_R); if (g.ball.air === 0 && t - this.shotAt > 0.45) { const { L } = this.flight; this.flight = null; g.flying = 0; for (const i of [0, 2]) v[i] *= L.keep ?? 0.3; v[1] = Math.min(v[1], 2.4); events.push({ type: 'touchdown', tag: L.tag, name: L.name, p: [...p] }); } else if (left < -1) this.flight = null; else if (left > 0.12) for (const i of [0, 2]) v[i] += ((to[i] - p[i]) / left - v[i]) * Math.min(1, 5 * dt); return false; }
    if (t - this.shotAt > 1) for (const L of this.launchers) if ((L.any || g.ball.air < 0.05) && Math.hypot(p[0] - L.p[0], p[2] - L.p[2]) < L.r && Math.abs(p[1] - BALL_R - L.p[1]) < 0.7) { this.shot = { L, u: 0 }; events.push({ type: 'load', L, tag: L.tag, name: L.name, p: [...L.p], T: L.wait }); return true; }
    return false;
  }

  act(g, dt, events) {
    const { ball: { p, v }, tilt, world: { t } } = g, a = Math.hypot(...tilt), k = a > 1e-6 ? (Math.sin(a) / a) * GRAVITY : 0, lean = [tilt[0] * k, 0, tilt[1] * k]; // what the stick is asking for
    if (this.bubble) { // held in the middle of it, until it bursts
      const { b, born } = this.bubble, age = t - born; g.heft = 0; g.push = lean.map((x) => -x); g.footing = p[1] - BALL_R;
      if (age >= b.T) { for (let i = 0; i < 3; i++) v[i] = b.out[i]; this.bubble = null; this.free = t + 0.5; events.push({ type: 'pop', p: [...p], tag: b.tag }); return; }
      const now = b.at(age), then = b.at(age + 0.05); for (let i = 0; i < 3; i++) v[i] += ((then[i] - now[i]) / 0.05 + (now[i] - p[i]) * 7 - v[i]) * Math.min(1, 14 * dt); return;
    }
    if (this.launch(g, dt, events, lean)) return;
    if (!(t < this.free)) for (const b of this.bubbles) { const q = b.fr[0].p; if (Math.abs(p[0] - q[0]) > 14 || Math.abs(p[2] - q[2]) > 14 || p[1] < q[1] - 3 || p[1] > b.fr.at(-1).p[1] + 3) continue; for (const age of b.all(t)) { if (age > b.T - 0.4) continue; const c = b.at(age); if (Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < b.r) { this.bubble = { b, born: t - age }; events.push({ type: 'bubble', p: [...p], tag: b.tag }); return; } } }
    this.stream = null; for (const c of this.currents) { if (g.at < c.a - 6 || g.at > c.b + 6) continue; const i = nearest(c.fr, p, this.hint), f = c.fr[i], d = [0, 1, 2].map((n) => p[n] - f.p[n] - f.u[n] * c.R), run = d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2]; this.hint = i; if (Math.hypot(...d.map((x, n) => x - f.f[n] * run)) > c.R + 0.5 || Math.abs(run) > 3) continue;
      const on = v[0] * f.f[0] + v[1] * f.f[1] + v[2] * f.f[2], pull = clamp((c.v - on) * (c.k ?? 1.6), -16, 16); this.stream = c; for (let n = 0; n < 3; n++) g.push[n] += f.f[n] * pull; break; } if (!this.stream) this.hint = -1;
    const was = this.sink; this.sink = null; for (const s of this.sinks) { if (p[1] > s.top || p[1] < s.foot || g.at < s.a - 3 || g.at > s.b + 8) continue; const c = s.at ? s.at(p[1]) : s.c, dx = p[0] - c[0], dz = p[2] - c[2], r = Math.hypot(dx, dz); if (r > s.R + 5 || g.ball.air < 0.12) continue;
      this.sink = s; g.heft = s.heft ?? 0.3; const drag = (GRAVITY * g.heft) / s.v, back = Math.max(0, r - s.R) * 6; for (let n = 0; n < 3; n++) g.push[n] -= v[n] * drag * (n === 1 ? 1 : 0.85); if (r > s.R) { g.push[0] -= (dx / r) * back; g.push[2] -= (dz / r) * back; } g.footing = Math.max(s.foot, p[1] - 4); if (!was) events.push({ type: 'dive', p: [...p] }); break; }
    this.held = null; for (const h of this.honeys) { if (g.at < h.a - 3 || g.at > h.b + 3) continue; const i = nearest(h.fr, p, this.stick), f = h.fr[i], d = [0, 1, 2].map((n) => p[n] - f.p[n]), x = dot(d, f.r), y = dot(d, f.u); this.stick = i; if (Math.abs(x) > h.w / 2 + 0.35 || y < -0.3 || y > 1.5 || Math.abs(dot(d, f.f)) > 2) continue;
      const [fx, , fz] = f.h, on = lean[0] * fx + lean[2] * fz, side = -lean[0] * fz + lean[2] * fx; // the stick means along the road and across it, whichever way up that is
      g.heft = 0; for (let n = 0; n < 3; n++) g.push[n] += -lean[n] - f.u[n] * GRAVITY * (h.hold ?? 1.5) + f.f[n] * on + f.r[n] * side - v[n] * (h.thick ?? 0.25); g.footing = p[1] - BALL_R; const go = dot(v, f.f), by = dot(v, f.r); this.held = { h, i, f, x, as: { p: [f.p[0] - fz * x, p[1], f.p[2] + fx * x], v: [fx * go - fz * by, 0, fz * go + fx * by] } }; break; } // `as`: how it would look on a flat road, for whoever steers by the map
    if (!this.held) this.stick = -1;
    this.spray = null; for (const j of this.jets) { if (Math.hypot(p[0] - j.c[0], p[2] - j.c[2]) > j.R + 1) continue; const q = sprayAt(j, p, t); if (!q) continue; this.spray = { ...q, j }; const w = Math.sign(j.turn(t + 0.05) - j.turn(t)); g.push[0] += (q.out[0] - q.out[2] * w * 0.45) * j.force * q.k; g.push[2] += (q.out[2] + q.out[0] * w * 0.45) * j.force * q.k; break; }
    for (const d of this.drips) { const x = p[0] - d.p[0], z = p[2] - d.p[2], r = Math.hypot(x, z); if (r > 12 || Math.abs(p[1] - d.p[1]) > 4) { d.was = undefined; continue; } const { n } = dripAt(d, t); if (d.was !== undefined && d.was !== n) { const hit = r < d.r && p[1] - d.p[1] < 1.6; events.push({ type: 'drip', p: d.p, i: d.i, hit }); if (hit) { const k = r > 0.1 ? d.force / r : 0; v[0] += k ? x * k : d.force; v[2] += z * k; v[1] += 2.6; } } d.was = n; }
    if (g.ball.air < 0.05) for (const b of this.belts) { if (g.at < b.a - 6 || g.at > b.b + 6) continue; const f = b.fr[nearest(b.fr, p)], x = p[0] - f.p[0], z = p[2] - f.p[2]; if (Math.abs(p[1] - f.p[1] - 0.5) > 0.5 || Math.hypot(x, z) > b.half) continue; for (let n = 0; n < 3; n += 2) g.push[n] += clamp((f.f[n] * b.v - v[n]) * 1.6, -7, 7); break; } // a conveyor takes whatever lies on it along, round corners too
    this.drift = null; if (g.ball.air < 0.05) for (const d of this.drifts) if (drifting(d, p)) { const l = Math.hypot(...d.v), on = (v[0] * d.v[0] + v[2] * d.v[2]) / l, k = clamp((l - on) * (d.k ?? 1.5), -9, 9) / l; g.push[0] += d.v[0] * k; g.push[2] += d.v[2] * k; this.drift = d; break; }
    for (const w of this.tossers) { const u = mod(t + w.off, w.P); if (u < dt && Math.hypot(p[0] - w.c[0], p[2] - w.c[2]) < w.r && p[1] > w.c[1] - 0.5 && p[1] < w.c[1] + w.deep + 1.2) { v[0] = (w.to[0] - p[0]) / w.T; v[2] = (w.to[2] - p[2]) / w.T; v[1] = (w.to[1] + BALL_R - p[1]) / w.T + (GRAVITY * w.T) / 2; g.flying = w.T * 0.8; g.ball.air = 0.01; g.footing = Math.min(p[1], w.to[1]) - BALL_R; events.push({ type: 'toss', p: [...p], w, off: Math.hypot(p[0] - w.c[0], p[2] - w.c[2]) }); break; } }
    this.steam = null; for (const c of this.vents) { if (Math.hypot(p[0] - c.c[0], p[2] - c.c[2]) > c.R || p[1] < c.c[1] - 0.5 || p[1] > c.c[1] + c.h + 1.5) continue; const k = puffing(c, t); if (k <= 0) break; const want = Math.min(c.v, (c.c[1] + c.h + 0.9 - p[1]) * 3); g.push[1] += k * clamp((want - v[1]) * 7 + GRAVITY, 0, 60); g.footing = p[1] - BALL_R; this.steam = c; if (this.lifted !== c) { this.lifted = c; events.push({ type: 'steam', p: [...p] }); } break; } if (!this.steam && g.ball.air < 0.02) this.lifted = null;
    this.slip = null; if (g.ball.air < 0.05) for (const o of this.slicks) if (Math.abs(g.at - o.at) < 9 && drifting(o, p)) { for (let n = 0; n < 3; n += 2) g.push[n] -= lean[n] * (1 - o.hold); this.slip = o; if (this.oiled !== o) { this.oiled = o; events.push({ type: 'slip', p: [...p] }); } break; } if (!this.slip) this.oiled = null; // only a little of what the stick asks for gets through
    if (this.itch) { if (t >= this.itch.t) { const { f } = this.itch, by = v[0] * -f[2] + v[2] * f[0]; this.itch = null; v[0] = f[0] * 10.6 - f[2] * by * 0.4; v[2] = f[2] * 10.6 + f[0] * by * 0.4; v[1] = 8.1; g.ball.air = 0.01; g.flying = 0.45; events.push({ type: 'sneeze', p: [...p] }); } } else if (g.ball.air < 0.05) for (const o of this.peppers) if (Math.hypot(p[0] - o.p[0], p[2] - o.p[2]) < o.r && Math.abs(p[1] - o.p[1]) < 1.6 && v[0] * o.f[0] + v[2] * o.f[2] > 0.5) { this.itch = { t: t + o.wait, f: o.f, o }; events.push({ type: 'itch', p: [...p] }); break; }
    this.pulled = null; if (g.ball.air < 0.2) for (const m of this.magnets) { const x = m.p[0] - p[0], z = m.p[2] - p[2], d = Math.hypot(x, z); if (d > m.r || Math.abs(p[1] - m.p[1] - 0.5) > 1.5) continue; const w = magnetAt(m, t); if (!w) continue; const f = m.k * w * Math.min(1, d / 0.7) * (1 - (d / m.r) ** 2); g.push[0] += (x / (d || 1)) * f; g.push[2] += (z / (d || 1)) * f; if (w > 0 && d < 1.4) for (const n of [0, 2]) g.push[n] -= v[n] * 1.2; this.pulled = { m, w, d }; if (this.drawn !== m) { this.drawn = m; events.push({ type: 'magnet', p: [...m.p], way: Math.sign(w) }); } break; } if (!this.pulled) this.drawn = null;
    { const q = this.nudges.find((n) => g.at > n.a && g.at < n.b); if (!q) this.knock = null; else { const n = Math.floor((t + q.off) / q.P); if (this.knock !== null && this.knock !== n && g.ball.air < 0.3) { const e = nudgeSide(n); for (let i = 0; i < 3; i++) v[i] += q.r[i] * e * q.v; v[1] += 1.4; events.push({ type: 'nudge', side: e, p: [...p] }); } this.knock = n; } }
    this.swell = 0; for (const s of this.swells) if (g.at > s.a && g.at < s.b) { this.swell = swellAt(s, t); for (let n = 0; n < 3; n++) g.push[n] += s.dir[n] * this.swell; }
  }
}
