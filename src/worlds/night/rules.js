// What only the underworld does to a ball: sand that carries it off, switches that answer, a wall of fire that has to be sat out, and lamps that wake when the sun comes by.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { Flows, waveAt, waveSoon, hidden, nearest } from '../../flows.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const BUMPS = { haul: 'thud', drum: 'thud', coil: 'hiss', pawn: 'tock', walker: 'slap', spike: 'spike', wing: 'flap', boulder: 'crash', stone: 'thud', door: null };
export const HOURS = 12;
export const hourAt = (at, length) => Math.min(HOURS, 1 + Math.floor((HOURS * at) / length)); // which hour of the night it is

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.world.sprung = (b) => this.sprung.push(b); this.lamps = this.level.lamps.map(() => false); this.alight = this.feather = this.outrun = this.nose = this.lucky = this.chorus = false; }
  arrive() { this.flows.reset(); this.sprung = []; this.eight = new Set(); this.pans = [0, 0]; this.race = null; this.good = new Set(); this.apes = new Set(); this.deep = null; this.spot = -1; this.rode = null; this.gone = new Set(); this.roar = -1; this.stuck = 0; this.hint = -1; this.aboard = false; }
  get feats() { return this.alight + this.feather + this.outrun + this.nose + this.lucky + this.chorus; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  forces(dt, events) { this.flows.act(this, dt, events); }
  // Where the ball is along a road, and how far to the right of its middle.
  along(fr) { const i = nearest(fr, this.ball.p), f = fr[i], d = this.ball.p.map((v, k) => v - f.p[k]); return { s: f.s + d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2], x: d[0] * f.r[0] + d[2] * f.r[2], y: d[1] }; }
  lose(events, why) { if (this.state !== 'play') return; this.state = 'fall'; this.clock = 0; this.falls++; events.push({ type: 'fall', why }); }

  rules(dt, events, first, was) {
    const { ball, world: { t }, level: { zones: Z, lamps, waves } } = this, { p, v } = ball, ground = ball.air === 0 ? ball.ground : null;
    this.weather(dt, events);
    for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events, was);
    for (const b of this.sprung.splice(0)) events.push(b.tag === 'pour' ? { type: 'pour', p: [...p] } : { type: 'plate', name: b.name, kind: b.name === 'trip' ? 'boulder' : b.name.startsWith('wind') ? 'wrap' : b.name === 'plate2' ? 'trap' : 'door', p: [...b.now.p] });
    // cold lamps light up when the sun comes near
    for (const q of lamps) if (!this.lamps[q.i] && Math.abs(p[1] - q.p[1]) < 2.4 && flat(p, q.p) < (q.group === 'hall8' ? 2.3 : 5)) { this.lamps[q.i] = true; events.push({ type: 'lamp', i: q.i, group: q.group, p: q.p }); }
    if (this.on('hall', -2, 2)) for (const q of Z.hall.eight) if (!this.eight.has(q.i) && flat(p, q.p) < 2.3) { this.eight.add(q.i); const n = this.eight.size; events.push({ type: 'eight', n, p: q.p }); if (n === 8 && !this.alight) { this.alight = true; events.push({ type: 'alight', p: [...p] }); } }
    // sinking: quicksand, and the pool on the board
    const mire = ground?.tag === 'mire' && ground.dip > 0.25 ? ground.name : null; if (mire && mire !== this.deep) events.push({ type: 'mire', name: mire, p: [...p] }); if (mire) this.deep = mire; else if (ball.air === 0) this.deep = null;
    this.stuck = mire && ground.dip > 1.45 ? this.stuck + dt : 0; if (this.stuck > 0.9) this.lose(events, 'mire'); // there is no climbing out from the bottom
    // the scales: how low each first pan got before it was left again
    if (ground?.tag === 'pan') { const n = +ground.name[3]; if (this.rode !== ground.name) { this.rode = ground.name; events.push({ type: 'pan', n, p: [...p] }); } if (ground.name[4] === '0') this.pans[n] = Math.max(this.pans[n], ground.dip); } else if (ground && this.rode?.startsWith('pan')) { const n = +this.rode[3], done = Z.scales.pads[n ? 3 : 1]; this.rode = null; if (n === 1 && flat(p, done[Math.floor(done.length / 2)].p) < 3.6 && this.pans[0] > 0 && Math.max(...this.pans) < Z.scales.pairs[0].sag * 0.72 && !this.feather) { this.feather = true; events.push({ type: 'feather', p: [...p] }); } }
    if (ground?.tag === 'boat' !== this.aboard && ball.air === 0) { this.aboard = ground?.tag === 'boat'; events.push({ type: this.aboard ? 'aboard' : 'ashore', p: [...p] }); }
    // the stone ball
    if (this.on('boulder', 0, 8)) { const { ball: B, fr, w, L } = Z.boulder, rock = B.at(t), me = this.along(fr); if (rock !== null && this.race === null) this.race = 'on'; if (this.race === 'on') { if (me.s < L - 1 && (Math.abs(me.x) > w / 2 + 0.6 || (rock !== null && rock > me.s))) this.race = 'hid'; else if (me.s >= L - 0.6) { this.race = 'won'; if (rock !== null && !this.outrun) { this.outrun = true; events.push({ type: 'outrun', p: [...p] }); } } } if (rock !== null && Math.abs(rock - me.s) < 1.2 && Math.abs(me.x) < 1.6 && Math.abs(me.y) < 1.5 && me.s < L) this.lose(events, 'flat'); } else this.race = null;
    // the stone in the ceiling
    if (this.on('plates')) { const s = Z.plates.stone, at = s.now?.p; if (s.lit !== null && at && at[1] - p[1] < 0.42 && at[1] - p[1] > -0.6 && t - s.lit < 0.9 && Math.abs((p[0] - at[0]) * Math.cos(Z.plates.yaw) - (p[2] - at[2]) * Math.sin(Z.plates.yaw)) < 1 && Math.abs((p[0] - at[0]) * Math.sin(Z.plates.yaw) + (p[2] - at[2]) * Math.cos(Z.plates.yaw)) < 1) this.lose(events, 'flat'); }
    // the serpent's nose
    if (this.on('snake', -1, 1)) { const { fr, cross, S } = Z.snake, me = this.along(fr); for (const c of cross) if (!this.gone.has(c.s) && me.s > c.s && me.s < c.s + 1.5) { this.gone.add(c.s); const d = S.due(c.q, t); if (d < 0.85 && this.hot <= 0) { const fresh = !this.nose; this.nose = true; events.push({ type: 'nose', fresh, p: [...p] }); } } }
    // fire
    for (const w of waves) { if (this.at < w.a - 4 || this.at > w.b + 4) { this.roar = -1; continue; } const n = Math.floor((t + w.off) / w.P), f = waveAt(w, t); if (waveSoon(w, t) > 0.05 && this.roar !== n) { this.roar = n; events.push({ type: 'breath', p: [...p] }); } if (f === null || this.hot > 0) continue; const me = this.along(w.fr); if (me.s < -0.6 || me.s > w.L + 0.6 || Math.abs(f - me.s) > 0.7 || me.y > 3) continue; if (hidden(w, me.s, me.x)) { if (this.sat !== n) { this.sat = n; events.push({ type: 'phew', p: [...p] }); } continue; } const b = w.fr[nearest(w.fr, p)].f; for (let i = 0; i < 3; i++) v[i] = v[i] * 0.1 - b[i] * 9; v[1] += 2.2; this.hot = 1; this.singed++; events.push({ type: 'scorch', p: [...p] }); }
    // the five good houses on the board
    if (this.on('senet', 0, 1) && ball.air === 0) { let k = -1; Z.senet.spots.forEach((s, i) => { if (flat(p, s.p) < 1.7) k = i; }); if (k >= 0 && k !== this.spot) { this.spot = k; const q = Z.senet.lucky.find((o) => o.k === k); events.push({ type: 'square', k, lucky: !!q, p: Z.senet.spots[k].p }); if (q && !this.good.has(k)) { this.good.add(k); events.push({ type: 'house', n: this.good.size, k, p: q.p }); if (this.good.size === Z.senet.lucky.length && !this.lucky) { this.lucky = true; events.push({ type: 'lucky', p: [...p] }); } } } }
    // baboons, asleep until the sun rolls right past them
    if (this.on('dawn')) for (const q of Z.dawn.apes) if (!this.apes.has(q.i) && flat(p, q.p) < 3.05) { this.apes.add(q.i); const n = this.apes.size; events.push({ type: 'ape', i: q.i, n, p: q.p }); if (n === Z.dawn.apes.length && !this.chorus) { this.chorus = true; events.push({ type: 'chorus', p: [...p] }); } }
  }

  touch(e, events) { const { tag, name } = e.body, type = BUMPS[tag]; if (type && this.hot <= 0) { this.hot = 0.6; events.push({ type, tag, name, p: e.p, speed: e.speed }); } }
}
export { MAX_TILT };
