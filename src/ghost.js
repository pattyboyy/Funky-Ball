// A recording of a run that can be raced against, small enough to keep in the browser. No rendering in here.
const HZ = 15, UNIT = 100, JUMP = 3; // points a second, steps per world unit, and the gap that means "put back after a fall"

// Changes whenever the course does, so an old ghost never drives through a new wall.
export function courseId(level) {
  let h = 2166136261;
  const eat = (v) => { h = Math.imul(h ^ Math.round(v * 50), 16777619); };
  for (const b of level.bodies) { b.tris.forEach(eat); if (b.pose) for (const t of [0, 1.3, 4.1]) { const s = b.pose(t); s.p.forEach(eat); s.q.forEach(eat); } }
  level.start.p.forEach(eat);
  return (h >>> 0).toString(36);
}

export class Tape {
  constructor(course) { this.course = course; this.pts = []; this.splits = []; this.score = 0; this.last = null; }
  get length() { return this.pts.length / 3; }

  // Call as often as you like with the race clock; keeps evenly spaced points.
  add(t, p) {
    const a = this.last;
    while (this.length / HZ <= t) {
      const far = !a || Math.hypot(p[0] - a.p[0], p[1] - a.p[1], p[2] - a.p[2]) > JUMP, k = far || t <= a.t ? 1 : (this.length / HZ - a.t) / (t - a.t);
      for (let i = 0; i < 3; i++) this.pts.push(Math.round((far ? p[i] : a.p[i] + (p[i] - a.p[i]) * k) * UNIT));
    }
    this.last = { t, p: [...p] };
  }

  // Where the ball was at race time t, and how it was moving.
  at(t) {
    const n = this.length, s = Math.max(0, Math.min(n - 1, t * HZ)), i = Math.min(n - 2, Math.floor(s)), k = s - i;
    const P = (j) => { j = Math.max(0, Math.min(n - 1, j)); return [0, 1, 2].map((q) => this.pts[j * 3 + q] / UNIT); };
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > JUMP;
    const b = P(i), c = P(i + 1), done = t * HZ > n - 1;
    if (far(b, c)) return { p: k < 0.5 ? b : c, v: [0, 0, 0], done };
    let a = P(i - 1), d = P(i + 2); if (far(a, b)) a = b; if (far(c, d)) d = c;
    const p = [], v = [];
    for (let q = 0; q < 3; q++) {
      const m = (c[q] - a[q]) / 2, w = (d[q] - b[q]) / 2, e = c[q] - b[q];
      p.push(b[q] + k * (m + k * (3 * e - 2 * m - w + k * (m + w - 2 * e))));
      v.push(done ? 0 : (m + k * (2 * (3 * e - 2 * m - w) + 3 * k * (m + w - 2 * e))) * HZ);
    }
    return { p, v, done };
  }

  save() {
    const b = new Uint8Array(new Int32Array(this.pts).buffer); let s = '';
    for (const x of b) s += String.fromCharCode(x);
    return JSON.stringify({ course: this.course, score: this.score, splits: this.splits.map((x) => +x.toFixed(2)), pts: btoa(s) });
  }
  static load(text, course) {
    try {
      const d = JSON.parse(text); if (d?.course !== course) return null;
      const s = atob(d.pts), t = new Tape(course);
      t.pts = [...new Int32Array(Uint8Array.from(s, (c) => c.charCodeAt(0)).buffer)]; t.splits = d.splits; t.score = d.score;
      return t.length > 1 && Array.isArray(t.splits) ? t : null;
    } catch { return null; }
  }
}
