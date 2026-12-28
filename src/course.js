// Lays out a level land by land. Used by every world after the first; pure data and geometry, so it also runs in the checks.
import { Body } from './physics.js';
import { Builder, Cursor, add, sub, framesFrom, onPath, indexAt, slab, kerb, yawOf } from './shapes.js';

// The centre line of the whole course, with the distance along it: for sections, map, time of day and progress.
export function measure({ track, sections, checkpoints, winds, flames }) {
  const line = []; let far = 0;
  for (const t of track) { t.s = far; for (const { p } of t.fr) { const b = line.at(-1), d = b ? Math.hypot(p[0] - b.p[0], p[1] - b.p[1], p[2] - b.p[2]) : 0; if (b && d < 0.05) continue; const n = Math.ceil(d / 1.5); for (let k = 1; k <= Math.max(1, n); k++) { const q = b ? add(b.p, sub(p, b.p), k / Math.max(1, n)) : p; line.push({ p: q, s: far + d * (k / Math.max(1, n)), open: t.cls === 'n' }); } far += d; } t.e = far; }
  for (const c of sections) if (c.from !== undefined) c.at = track[c.from].s;
  for (const o of [...winds, ...flames]) o.at0 = track.find((t) => t.fr === o.fr).s; // where their stretch of path begins
  for (const c of checkpoints) { // the nearest point of the line, in the land the flag belongs to when paths cross over each other
    const near = c.from === undefined ? line : line.filter((q) => q.s >= track[c.from].s - 1 && q.s <= (track[c.from + 1]?.e ?? far) + 1);
    c.s = near.reduce((a, b) => (Math.hypot(...sub(b.p, c.p)) < Math.hypot(...sub(a.p, c.p)) ? b : a)).s;
  }
  checkpoints.forEach((c, i) => { c.bonus = Math.round(8 + (c.more ?? 0) + 0.17 * ((checkpoints[i + 1]?.s ?? far) - c.s)); }); // seconds added to the clock
  return { line, length: far };
}

export class Course {
  constructor({ p = [0, 0, 0], yaw = 0 } = {}) {
    Object.assign(this, { S: new Builder(), C: new Cursor(p, yaw), parts: [], bodies: [], peaches: [], checkpoints: [], sections: [], track: [], boosts: [], route: [], zones: {}, flames: [], winds: [], flings: [] });
  }

  // One land: its own meshes, so the ones far away need not be drawn. `make` lays it and returns whatever the dressing wants to know.
  zone(id, name, make) {
    const { S, C } = this, Z = (this.Z = new Builder(id)), z = (this.zones[id] = { id, name, start: [...C.p], yaw: C.yaw });
    this.sections.push({ name, from: this.track.length }); this.id = id;
    Object.assign(z, make(z) ?? {}); z.end = [...C.p]; z.yaw1 = C.yaw;
    for (const t of Z.tris) S.tris.push(t); for (const m of Z.mats) S.mats.push(m);
    this.parts.push(...Z.parts);
    return z;
  }

  moving(name, tag, opts, make) { const B = new Builder(name); make(B); this.parts.push(...B.parts); const body = new Body({ name, tag, tris: B.tris, mats: B.mats, ...opts }); body.zone = this.id; this.bodies.push(body); return body; }
  peach(p, gold = false) { this.peaches.push({ p, gold }); }
  lay(fr, w, cls = 'a') { this.track.push({ fr, w, cls }); return fr; }
  way(p, speed, extra) { this.route.push({ p, speed, ...extra }); }
  along(fr, from, to, gap, speed, x = () => 0, extra) { for (let s = from; s <= to; s += gap) this.way(onPath(fr, s, x(s)), typeof speed === 'function' ? speed(s) : speed, extra); }
  flag(p, yaw, hx, hz, more = 0) { this.checkpoints.push({ p, yaw, half: [hx, hz], more, from: Math.max(0, this.track.length - 1) }); }
  flagOn(fr, s, hx, hz, more) { const f = fr[indexAt(fr, s)]; this.flag(f.p, yawOf(f.f), hx, hz, more); }
  // A level square to rest on, with a flag in the middle.
  court(w, len, o = {}) {
    const { C } = this, yaw = C.yaw, a = [...C.p], fr = this.lay(C.go([[len, 0, 0]], { gap: len }), w, 'a'); slab(this.Z, fr, { w, thick: 1, ...o });
    const mid = add(add([0, 0, 0], a, 0.5), C.p, 0.5); this.flag(mid, yaw, w / 2, len / 2, o.more); this.way(mid, 5); return fr;
  }
  wall(a, b, o = {}) { kerb(this.Z, framesFrom([a, b]), 0, o); }
  rails(fr, w, o = {}) { for (const x of [-1, 1]) kerb(this.Z, fr, x * (w / 2 - (o.t ?? 0.3) / 2), o); }
  boost(fr, s, half = 1.4, long = 2.4, lift = () => 0) { const f = fr[indexAt(fr, s)]; this.boosts.push({ p: f.p, dir: f.f, r: f.r, s: f.s, half, long, path: fr, lift }); }

  finish({ start, goal, timeLimit = 60, ...more }) {
    const turn = Math.atan2(Math.sin(this.C.yaw), Math.cos(this.C.yaw)); if (Math.abs(turn) > 1e-6) throw new Error(`the course must end facing -z, not ${turn}`);
    const { S, parts, bodies, peaches, checkpoints, sections, track, boosts, route, zones, flames, winds, flings } = this, { line, length } = measure(this); for (const b of bodies) if (zones[b.name]) throw new Error(`${b.name} is the name of a land and of something that moves, so the land would move with it`);
    const S0 = sections.filter((q) => q.at !== undefined); S0.forEach((q, i) => { const z = Object.values(zones).find((o) => o.name === q.name); if (z) { z.a = q.at; z.b = S0[i + 1]?.at ?? length; } }); // where each land begins and ends along the line
    bodies.unshift(new Body({ name: 'stage', tris: S.tris, mats: S.mats })); parts.unshift(...S.parts);
    return { parts, bodies, peaches, checkpoints, sections, track, line, length, goal, route, boosts, zones, flames, winds, flings, start, timeLimit, end: this.C.p, ...more };
  }
}
export { onPath };
