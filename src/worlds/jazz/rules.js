// What only the midnight city does to a ball: keys that sound, drums that count, cabs to ride, a light to stay in, a band to find.
import { Game as Shared, MAX_TILT } from '../../core.js';

export const SOLO = 8, FARE = 1.1; // seconds to hold the spotlight, and on the roof of a cab before it counts as a ride
export const BAND = ['piano', 'bass', 'sax', 'drums', 'trumpet'];
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export class Game extends Shared {
  renew() { this.band = BAND.map(() => false); this.gliss = false; this.taxi = false; this.crashed = false; this.rolled = false; this.soloed = false; this.honks = 0; this.kicks = 0; this.played = []; }
  arrive() { this.bounced = null; this.onKey = -1; this.sour = false; this.lowKey = 0; this.fare = 0; this.fill = -1; this.light = 0; this.dark = 0; this.aboard = false; this.sang = 0; for (const b of this.world.bodies) if (b.tag === 'note' || b.tag === 'signal') this.world.restore(b); }

  get feats() { return this.band.every(Boolean) + this.gliss + this.taxi + this.crashed + this.rolled + this.soloed; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }

  rules(dt, events, first, was) {
    const { ball, world: { t }, level, level: { zones: Z } } = this, { p } = ball, ground = ball.air === 0 ? ball.ground : null;
    this.weather(dt, events);
    for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events, was);
    // whoever is standing about with an instrument comes along
    level.players.forEach((q, i) => { if (!this.band[i] && Math.abs(p[1] - q.p[1]) < 2 && flat(p, q.p) < 1.7) { this.band[i] = true; const n = this.band.filter(Boolean).length; events.push({ type: 'join', i, id: q.id, p: q.p, n, of: BAND.length }); } });
    // the street of keys: every one from the first to the last, and never a black one
    if (ground?.tag === 'key') { const j = +ground.name.slice(3); if (j !== this.onKey) { if (j === 0 || this.onKey < 0 && j > 1) { this.sour = j > 1; } this.onKey = j; events.push({ type: 'key', j, p: [...p] }); if (j === Z.keys.keys.length - 1 && !this.sour && !this.gliss) { this.gliss = true; events.push({ type: 'gliss', p: [...p] }); } } }
    // a cab roof
    if ((ground?.tag === 'cab' || ground?.tag === 'cabB') && p[1] > Z.cross.list[0].W(0, 0, 0)[1] + 1.2) { this.fare += dt; if (this.fare > FARE && !this.taxi) { this.taxi = true; events.push({ type: 'taxi', p: [...p] }); } } else if (ground) this.fare = 0;
    if (ground?.tag === 'car' && !this.aboard) { this.aboard = true; events.push({ type: 'aboard', p: [...p] }); } else if (ground && ground.tag !== 'car') this.aboard = false;
    // the spotlight follows its own path until somebody steps into it, and then has eyes for nobody else... as long as they keep up
    if (this.on('chorus', 50, 1)) { const s = Z.chorus.spot(t), inside = flat(p, s) < Z.chorus.r + 0.2; this.dark = inside ? 0 : this.dark + dt; if (this.dark > 0.7) this.light = 0; else if (inside) { const was = this.light; this.light += dt; if (Math.floor(was / 2) !== Math.floor(this.light / 2) && !this.soloed && this.light < SOLO) events.push({ type: 'lit', n: Math.floor(this.light / 2), p: [...p] }); } if (this.light >= SOLO && !this.soloed) { this.soloed = true; events.push({ type: 'solo', p: [...p] }); } } else this.light = 0;
  }

  touch(e, events, was) {
    const { tag, name } = e.body, { world, ball: { v } } = this;
    if (tag === 'awning') { this.bounced = name; events.push({ type: 'boing', p: e.p, name }); }
    else if (tag === 'drum') { this.bounced = name; const i = +name.slice(4); this.fill = i === 0 ? 0 : i === this.fill + 1 ? i : -9; events.push({ type: 'drum', i, p: e.p }); if (i === 5 && this.fill === 5 && !this.rolled) { this.rolled = true; events.push({ type: 'roll', p: e.p }); } }
    else if (tag === 'crash') { events.push({ type: 'crash', p: e.p, fresh: !this.crashed }); this.crashed = true; }
    else if (tag === 'black') { this.sour = true; if (!(this.plonk > this.world.t - 0.25)) events.push({ type: 'plonk', p: e.p }); this.plonk = this.world.t; }
    else if (tag === 'note') { if (world.gone.has(e.body)) return; const i = +name.slice(4); world.remove(e.body); this.sang++; for (let k = 0; k < 3; k++) v[k] = was[k] * 0.86; events.push({ type: 'note', i, l: this.level.zones.stave.notes[i].l, p: e.body.now.p, v: [...was] }); } // it sings, and is off the page
    else if (tag === 'signal') { if (world.gone.has(e.body)) return; world.remove(e.body); for (let k = 0; k < 3; k++) v[k] = was[k] * 0.62; events.push({ type: 'clang', i: +name.slice(6), p: e.p, v: [...was] }); }
    else if ((tag === 'cab' || tag === 'cabB') && Math.abs(e.n[1]) < 0.6) { if (this.hot <= 0) { this.hot = 0.8; this.honks++; events.push({ type: 'honk', p: e.p, name }); } }
    else if (['leg', 'shoe', 'cane', 'shutter', 'hat'].includes(tag) && this.hot <= 0) { this.hot = 0.6; if (tag === 'leg' || tag === 'shoe') this.kicks++; events.push({ type: 'kicked', tag, name, p: e.p }); }
  }
}
export { MAX_TILT };
