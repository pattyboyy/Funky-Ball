// What only a book does to a ball: roads that are written just ahead of it, or eaten just behind it, seals that come down on it, islands that dive, and a page to fall on.
import { Game as Shared, MAX_TILT } from '../../core.js';
import { Flows, nearest } from '../../flows.js';
import { BEAT, pageAt, PAPER } from './course.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const BUMPS = { hare: 'hare', letter: 'knock', paw: 'paw', tail: 'tail', signet: 'seal', billow: 'slosh', cask: 'cask', ring: 'rustle', rider: 'lance', pike: 'poke', beam: 'beam', maw: 'bite', door: 'gate', drawbridge: 'gate' };
const RIDES = { grape: 'leaf', whale: 'whale', ship: 'aboard', drawbridge: 'planks' };

export class Game extends Shared {
  renew() { this.flows ??= new Flows(this.level); this.wet = this.sealed = this.whisker = this.jonah = this.gallant = this.untouched = false; this.trod = -9; this.pinged = -9; }
  arrive() { this.flows.reset(); this.astray = 0; this.board = null; this.lane = null; this.dial = null; this.cupped = null; this.dived = null; }
  get feats() { return this.wet + this.sealed + this.whisker + this.jonah + this.gallant + this.untouched; }
  on(id, a = 0, b = 0) { const z = this.level.zones[id]; return this.at >= z.a + a && this.at <= z.b + b; }
  along(fr) { const i = nearest(fr, this.ball.p), f = fr[i], d = this.ball.p.map((v, k) => v - f.p[k]), n = Math.hypot(...f.r); return { s: f.s + d[0] * f.f[0] + d[1] * f.f[1] + d[2] * f.f[2], x: (d[0] * f.r[0] + d[2] * f.r[2]) / n, y: d[1], f }; }
  won(events, what) { if (this[what]) return; this[what] = true; events.push({ type: 'feat', what, p: [...this.ball.p] }); }
  lose(events, why) { if (this.state !== 'play') return; this.state = 'fall'; this.clock = 0; this.falls++; events.push({ type: 'fall', why, p: [...this.ball.p] }); }

  forces(dt, events) {
    const from = events.length; this.flows.act(this, dt, events);
    for (const e of events.slice(from)) if (e.type === 'load' && e.tag === 'treb') this.level.siege.body.lit = this.world.t;
    if (this.flying > 0) this.footing = Math.min(this.footing, this.ball.p[1] - 0.5);
  }

  // Dropped on to some other line of the page? Things that move know where they belong; the rest is told by its height.
  strayed(ground) { const id = ground.zone, q = this.level.line[this.mile].p, { p } = this.ball; if (id) { const z = this.level.zones[id]; return this.at < z.a - 9 || this.at > z.b + 9; } return this.level.line[this.mile].open ? p[1] - 0.5 < q[1] - 9 : Math.abs(p[1] - 0.5 - q[1]) > 3 || flat(p, q) > 15; }

  rules(dt, events, first) {
    const { ball, world: { t }, level: { zones: Z } } = this, { p } = ball, ground = ball.air === 0 ? ball.ground : null, tag = ground?.tag;
    this.weather(dt, events); for (const e of events.slice(first)) if (e.type === 'hit' && e.body) this.touch(e, events);
    this.astray = ground && !this.flows.flight && this.strayed(ground) ? this.astray + dt : 0; if (this.astray > 0.12) return this.lose(events, 'astray');
    // the paper itself: nobody rolls on that
    if (ball.air > 0.25 && !this.on('worm', -14, 12) && Math.abs(p[0]) < PAPER.half && p[2] > PAPER.head && p[2] < PAPER.tail && p[1] - 0.5 < pageAt(p[0]) + 0.2) return this.lose(events, 'page');
    // off the end of a line before the ink of it is dry
    if (this.on('quill') && tag?.startsWith('script')) { const q = Z.quill.pens[+tag[6]], me = this.along(q.fr); if (me.s > q.L - 2.4) { const age = q.wet(t, me.s); if (age > 0 && age < 0.9) this.won(events, 'wet'); } }
    // and off a strip of the book with the worm just behind
    if (this.on('worm') && tag?.startsWith('strip')) { const q = Z.worm.runs[+tag[5]], me = this.along(q.fr), lead = q.lead(t, me.s); if (me.s > q.L - 2.2 && lead > 0 && lead < 4) this.won(events, 'whisker'); }
    // under a seal: flat as a wafer, or in the hollow of it
    if (this.on('wax')) for (const q of Z.wax.list) { if (Math.abs(p[0] - q.p[0]) > 5) continue; if (q.hits(p, t)) return this.lose(events, 'stamped'); if (flat(p, q.p) < q.hollow - 0.3 && q.down(t) > 0.97 && ball.air < 0.2) { if (this.cupped !== q.i) { this.cupped = q.i; events.push({ type: 'hollow', p: [...p] }); } this.won(events, 'sealed'); } }
    // on a whale's back when it dives, and off again
    if (this.on('whale', -4, 6)) { const w = this.board?.startsWith('whale') && Z.whale.whales[+this.board[5]]; if (w && w.body.lit !== null && t - w.body.lit > w.stay + 0.12 && t - w.body.lit < w.stay + 1.2) this.dived = w.name; if (ground && this.dived && !tag) { this.dived = null; this.won(events, 'jonah'); } }
    // the length of the lists in one lane
    if (this.on('lists')) { const { fr, bars } = Z.lists, me = this.along(fr), e = Math.sign(me.x); if (me.s < bars[0][0] - 0.4) this.lane = 0; else if (this.lane === 0 && me.s < bars[0][1]) this.lane = e; else if (this.lane && Math.abs(me.x) > 0.5 && e !== this.lane) { this.lane = null; events.push({ type: 'crossed', p: [...p] }); } if (this.lane && me.s > bars.at(-1)[1] + 0.6) { this.lane = null; this.won(events, 'gallant'); } }
    // through all three rings without a touch
    if (this.on('dial')) { const { c, R, yout } = Z.dial, r = flat(p, c); if (this.dial === null && r > R - 0.4 && r < R + 2.5 && ground) this.dial = 0; if (this.dial !== null && this.dial >= 0) { if (r < 2.2) this.dial = 1; if (this.dial === 1 && r > R - 1.6) { const out = flat(p, [c[0] - Math.sin(yout) * R, 0, c[2] - Math.cos(yout) * R]); if (out < 3.4) { this.dial = -1; this.won(events, 'untouched'); } } } }
    // what you are standing on
    if (tag && ground.name !== this.board) { const type = RIDES[tag] ?? (tag.startsWith('script') ? 'ink' : tag.startsWith('strip') ? 'strip' : null); if (type && this.elapsed - this.trod > 0.2) { this.trod = this.elapsed; events.push({ type, p: [...p], name: ground.name }); } this.board = ground.name; } else if (ground && !tag) this.board = null;
  }

  touch(e, events) {
    const { tag, name } = e.body, { v } = this.ball, { t } = this.world, fast = Math.hypot(...v); if (fast > 12 && BUMPS[tag]) for (let i = 0; i < 3; i++) v[i] *= 12 / fast;
    if (tag === 'ring' && this.dial !== null && this.dial >= 0) { this.dial = -1; events.push({ type: 'spoilt', p: e.p }); }
    const type = BUMPS[tag]; if (type && t - this.pinged > 0.3) { this.pinged = t; events.push({ type, tag, name, p: e.p, speed: e.speed }); }
  }
}
export { MAX_TILT, BEAT, nearest };
