// What only the sea does to a ball: water that carries, lifts and slows it, shells that shut, and lights to wake in the dark.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { Flows } from '../../flows.js';
import { SEA, depth } from './course.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const BUMPS = { crab: 'crab', urchin: 'prick', cask: 'cask', turtle: 'turtle', eel: 'eel', jaw: 'snap', bug: 'bug', anchor: 'anchor', marble: 'marble', heart: 'thump', puffer: 'poke', arm: 'slap' };

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.rings = this.level.zones.drop.rings.map(() => false); this.lamps = this.level.zones.dark.lamps.map(() => false); this.hooped = this.lit = this.guest = this.hiccup = this.polite = this.slippery = false; }
  arrive() { this.flows.reset(); this.rings.fill(false); this.inside = null; this.poked = this.slapped = true; this.wet = this.ball.p[1] < SEA + 6; this.stood = null; }

  get feats() { return this.hooped + this.lit + this.guest + this.hiccup + this.polite + this.slippery; }
  get depth() { return depth(this.ball.p[1]); }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }

  // Below the surface everything falls a little more slowly.
  forces(dt, events) { const { ball } = this; if (ball.p[1] < SEA && ball.air > 0.12) this.heft = 0.8; if (this.state === 'play') this.flows.act(this, dt, events); }

  rules(dt, events, first, was) {
    const { ball, world: { t }, level: { zones: Z } } = this, { p } = ball, ground = ball.air === 0 ? ball.ground : null;
    this.weather(dt, events);
    for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events, was);
    if (!this.wet && p[1] < SEA) { this.wet = true; events.push({ type: 'splash', p: [...p] }); }
    if (ground && ground !== this.stood && ['jelly', 'raft', 'boat'].includes(ground.tag)) { events.push({ type: 'step', tag: ground.tag, name: ground.name, p: [...p] }); this.stood = ground; }
    // the hoops of light down the great drop
    if (this.on('drop', -2, 2)) Z.drop.rings.forEach((q, i) => { if (!this.rings[i] && Math.abs(p[1] - q.p[1]) < 0.4 && flat(p, q.p) < q.r) { this.rings[i] = true; const n = this.rings.filter(Boolean).length; events.push({ type: 'ring', i, n, p: q.p }); if (n === this.rings.length && !this.hooped) { this.hooped = true; events.push({ type: 'hoops', p: [...p] }); } } });
    // caught in a shell, and let out again
    if (this.on('clams', -2, 2)) { const c = Z.clams.all.find((q) => q.inside(p, t)); if (c && !this.inside) events.push({ type: 'swallow', name: c.name, p: [...p] }); if (!c && this.inside && this.inside.open(t) > 0.5) { const fresh = !this.guest; this.guest = true; events.push({ type: 'guest', fresh, name: this.inside.name, p: [...p] }); this.inside = null; } if (c) this.inside = c; }
    // lights that wake when somebody rolls through them
    if (this.on('dark', -2, 2)) for (const q of Z.dark.lamps) if (!this.lamps[q.i] && dist(p, q.p) < 1.25) { this.lamps[q.i] = true; const n = this.lamps.filter(Boolean).length; events.push({ type: 'lamp', i: q.i, n, of: this.lamps.length, p: q.p }); if (n === this.lamps.length && !this.lit) { this.lit = true; events.push({ type: 'lit', p: [...p] }); } }
    // from one end to the other without touching anybody
    if (this.on('puffers', 6, -45)) this.poked = false; if (this.on('puffers', 0) && this.at > Z.puffers.b - 4 && !this.poked && !this.polite) { this.polite = true; events.push({ type: 'polite', p: [...p] }); }
    if (this.on('octo', 8, -75)) this.slapped = false; if (this.on('octo', 0) && this.at > Z.octo.b - 5 && !this.slapped && !this.slippery) { this.slippery = true; events.push({ type: 'slippery', p: [...p] }); }
  }

  touch(e, events) {
    const { tag, name } = e.body;
    if (tag === 'uvula') { if (this.hot <= 0) { this.hot = 0.8; events.push({ type: 'hiccup', fresh: !this.hiccup, p: e.p }); this.hiccup = true; } return; }
    if (tag === 'puffer') this.poked = true; if (tag === 'arm') this.slapped = true;
    if (BUMPS[tag] && this.hot <= 0) { this.hot = 0.6; events.push({ type: BUMPS[tag], tag, name, p: e.p }); }
  }
}
export { MAX_TILT };
