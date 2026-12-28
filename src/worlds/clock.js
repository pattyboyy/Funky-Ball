// World 10: Against the Clock. The mouse ran up it because somebody has to see that it strikes, and ran down again because of the cat. One real clock, two metres of it to every inch: up through the works, and home down the outside.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './clock/course.js';
import { Game } from './clock/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './clock/words.js';
import { materials } from './clock/look.js';
import { buildSky } from './clock/sky.js';
import { buildStage } from './clock/dress.js';
import { tuppence, buildLoot, RUBIES } from './clock/cast.js';
import { tune } from './clock/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const GOLDS = ['#ffcf5a', '#fff0b8', '#f0a030'], PARTY = ['#ff2a4e', '#ffcf5a', '#3f7bff', '#2fd08a', '#fff4dc', '#ff8ad0'], SPARKS = ['#ffe9a8', '#ffb04a', '#ffffff'], STEEL = ['#dfe9ff', '#9fb4d8', '#ffffff'], BLUE = ['#7fc4ff', '#ffffff', '#3f7bff'], GREEN = ['#4fe0a0', '#ffffff', '#ffcf5a'], CHEESE = ['#ffd23f', '#fff0a8', '#f2a62c'], CAT = ['#4a4258', '#8a7fa0', '#2a2430'], FEATHER = ['#2f8fb8', '#f2dca8', '#ffcf5a'];
const DUST = { wood: { c: ['#f4d8a8', '#c99a60'], size: 0.14, glow: 0.7, from: 6 }, stone: { c: ['#c8d2e6', '#8f9ab4'], size: 0.14, glow: 0.7, from: 6 }, enamel: { c: ['#ffe9b8', '#ffffff'], size: 0.1, glow: 1.2, from: 7 }, brass: { c: SPARKS, size: 0.09, glow: 2, from: 7 }, steel: { c: STEEL, size: 0.09, glow: 1.8, from: 7 }, cloth: { c: ['#c86a5a', '#e8c8a0'], size: 0.14, glow: 0.7, from: 6 } };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; for (const t of Object.values(T)) if (t.isTexture) t.anisotropy = 8; void renderer;
  const stage = buildStage(level, M, time), sky = buildSky(level, stage.root, M); scene.add(stage.root);
  const make = tuppence(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);
  // One lamp, whose only job is to say what is lit and what is not: the colours come from the air of the place.
  const sun = new THREE.DirectionalLight('#ffffff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 54, far: 150 }); scene.add(sun, sun.target); scene.background = sky.fog;
  const hour = (k) => sky.at(k * level.length);

  const burst = (...a) => fx.burst(...a), near = ui.near; let noted = {}, heard = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, first = (gap = 0.12) => time.value - heard > gap && ((heard = time.value), true), low = (p, y = 0.4) => [p[0], p[1] - y, p[2]];
  const cheer = (e, colors, text) => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.3, glow: 1.6, up: 3 }); ui.cheer(text, 2200); sound.play('fanfare'); };
  const FEATS = { spare: [BLUE, 'Time to spare!'], escaped: [PARTY, 'Ten ticks, ten steps!'], song: [GOLDS, 'Bravo! In perfect time'], tour: [PARTY, 'The grand tour!'], peal: [GOLDS, 'All nine! Everybody up!'], cheese: [CHEESE, 'All the cheese!'] };
  // What hits her, how it sounds, how hard, what flies about, and what to say the first time.
  const BUMP = { clank: ['clank', 0.35, SPARKS, null], gong: ['gong', 0.45, GOLDS, 'Go behind it, just as it has passed'], thud: ['thud', 0.45, SPARKS, 'It comes down on the beat, and up on the next'], clink: ['clink', 0.25, RUBIES, null], cuckoo: ['cuckoo', 0.4, FEATHER, 'Out for a second, in for two. The doors open first'], paw: ['paw', 0.4, CAT, 'She is awake. The paw comes in from the side: wait for it to go back'] };
  const RIDE = { lift: ['lift', 'As the weight sinks, you go up'], board: ['board', null], cog: ['cog', 'Every wheel turns the other way from the last. Step off where the teeth meet'], wind: ['wind', 'Eight clicks to a turn. Get off while it is still'], planet: ['planet', 'All aboard. The next world will be along shortly'], hand: ['hand', 'It moves once a second. The minutes will take you round'] };
  // True when an event has been dealt with here.
  function handle(e, live) {
    stage.hit(e, game.world.t, time.value);
    if (e.type === 'hit') return !!(e.body?.tag && /^(key|bob|plumb|ram|pallet|quick|ruby|bird|jack|link|paw|bell|trapbar)$/.test(e.body.tag)); // these speak for themselves
    const say = (k, ...a) => { if (live && first()) sound.play(k, ...a); };
    if (BUMP[e.type]) { const [snd, k, colors, text] = BUMP[e.type]; burst(e.p, 24, colors, 6, { size: 0.2, life: 0.6, glow: 1.4 }); ui.shake(k); if (live) { sound.play(snd); if (e.tag === 'jack') note('jack', 'Two men, two hammers, and they take it in turns'); else if (e.tag === 'pallet') note('pallet', 'One blade at a time, one tick for each'); else if (e.tag === 'key') note('key', 'They turn a step at a time. Go round with them'); else if (text) note(e.type, text); } }
    else if (e.type === 'stop') { burst(low(e.p), 60, BLUE, 9, { size: 0.24, life: 0.9, glow: 1.8, up: 1.5 }); ui.shake(0.2); if (live) { sound.play('stop'); ui.cheer('Stop the clock!', 1100); note('stop', `Nothing moves for ${e.T} seconds, but you`); } }
    else if (e.type === 'slow') { burst(low(e.p), 44, BLUE, 7, { size: 0.24, life: 0.9, glow: 1.6, up: 1.5 }); if (live) { sound.play('slow'); ui.cheer('Slow…', 1100); note('slow', `Everything at half speed, for ${e.T} seconds`); } }
    else if (e.type === 'fast') { burst(low(e.p), 44, GREEN, 9, { size: 0.24, life: 0.9, glow: 1.6, up: 1.5 }); if (live) { sound.play('fast'); ui.cheer('Fast!', 1100); note('fast', 'The tram is twice as quick now. So is everything else'); } }
    else if (e.type === 'last') { if (live) sound.play('last', e.n); }
    else if (e.type === 'again') { if (live) sound.play('again'); }
    else if (e.type === 'step') { burst(low(e.p), 8, GOLDS, 2.5, { size: 0.18, life: 0.4, glow: 1.4 }); if (live) { sound.play('step', e.n); if (e.n > 4 && e.n < 10) ui.toast(`${e.n} steps`); } }
    else if (e.type === 'note') { burst(low(e.p), 5, [PARTY[e.i % 6], '#fff4dc'], 2.4, { size: 0.2, life: 0.7, glow: 1.6, up: 2.4 }); if (live) { sound.play('note', e.i); note('note', 'Every tooth is a note. Roll on, and it plays'); } }
    else if (e.type === 'pluck') { if (live) sound.play('pluck', e.i); }
    else if (e.type === 'beat') { if (live) ui.toast(Math.abs(e.off) < 0.35 ? 'In time' : e.off > 0 ? 'A little quicker' : 'Not so fast'); }
    else if (e.type === 'offbeat') { if (live) { sound.play('offbeat'); note('offbeat', 'Two notes to every tick. Start again from the first tooth'); } }
    else if (e.type === 'world') { burst(low(e.p), 20, PARTY, 4, { size: 0.2, life: 0.8, glow: 1.6, up: 2 }); if (live) { sound.play('world', e.n); if (e.n > 1 && e.n < 5) ui.toast(`${e.n} planets`); } }
    else if (e.type === 'bait') { burst(e.p, 26, CHEESE, 4, { size: 0.2, life: 0.7, glow: 0.9, up: 2.5 }); if (live) { sound.play('bait'); ui.cheer(e.n > 1 ? `Cheese: ${e.n}` : 'Cheese!', 700); note('bait', 'Take it, and be gone: there is just time'); } }
    else if (e.type === 'snap') { const k = live ? near(e.p, 26) : 0; if (k > 0.04) sound.play('snap', k); if (e.near) { ui.shake(0.45); burst(e.p, 18, ['#d2a566', '#ffffff'], 5, { size: 0.2, life: 0.5, glow: 0.8, up: 2 }); } }
    else if (e.type === 'caught') { burst(e.p, 26, STEEL, 6, { size: 0.22, life: 0.7, glow: 1.4 }); ui.shake(0.5); if (live) { sound.play('caught'); note('caught', 'Second mouse gets the cheese'); } }
    else if (e.type === 'ring') { burst(e.p, e.again ? 14 : 30, GOLDS, 6, { size: 0.2, life: 0.6, glow: 1.6 }); ui.shake(0.2); if (live) { sound.play('ring', e.i); if (!e.again && e.n > 1 && e.n < 9) ui.toast(`Bells: ${e.n} of 9`); note('ring', 'Bells throw you off. Every one of them has to be rung'); } }
    else if (RIDE[e.type]) { const [snd, text] = RIDE[e.type]; burst(low(e.p), 8, SPARKS, 2, { size: 0.16, life: 0.4, glow: 1.2 }); say(snd, e.type === 'planet' ? +e.name.slice(6) : undefined); if (live && text) note(e.type, text); }
    else if (e.type === 'fling') { if (live) { ui.shake(0.9); ui.cheer('One!', 1600); sound.play('gong'); } return false; }
    else if (!live) return false;
    else if (e.type === 'feat') cheer(e, ...FEATS[e.what]);
    else return false;
    return true;
  }

  const Z = level.zones, was = {}, bodies = Object.fromEntries(level.bodies.map((b) => [b.name, b])), here = (b) => b.now?.p ?? b.p, list = (re) => level.bodies.filter((b) => re.test(b.name ?? ''));
  const turned = (id, n, p, reach, name, k0 = 0, arg) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, arg ?? k0 + (1 - k0) * k); } was[id] = n; }, fell = (id, on, p, reach, name) => { if (on && was[id] === false && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, k); } was[id] = on; };
  const rams = list(/^ram\d+l$/), plumbs = list(/^plumb/), birds = list(/^bird/), jacks = list(/^jack/), bobs = list(/^bob/), paws = list(/^paw/), quicks = list(/^quick\d+$/); let shown = '', gauge = null, slow = 3;
  const on = (id) => game.on(id, -6, 6);
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 3.7, up: -0.5, look: 0.75 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: RUBIES, gold: GOLDS, party: PARTY, boost: ['#ffcf5a', '#ffffff', '#ff2a4e'], flag: ['#ffb040', '#3fe0a0'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.enamel,
    clear() { stage.clear(); noted = {}; }, dispose() { sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p, camera.position); sky.update(t, dt, ballPos, sim); if (paused) return; ghost.update(dt, t, pose, game.ball.p); const { p } = game.ball, tick = Math.floor(sim * 2);
      if (on('swing')) bobs.forEach((b) => turned(b.name, Math.sign(b.now ? b.now.q[0] + b.now.q[2] : 0), here(b), 22, 'whoosh'));
      if (on('stop')) rams.forEach((b) => { b.low = Math.min(b.low ?? 1e9, here(b)[1]); fell(b.name, here(b)[1] < b.low + 0.4, here(b), 24, 'press'); });
      if (on('weights')) plumbs.forEach((b) => { b.low = Math.min(b.low ?? 1e9, here(b)[1]); fell(b.name, here(b)[1] < b.low + 0.4, here(b), 24, 'press'); });
      if (on('train') || on('escape') || on('fusee')) turned('notch', tick, p, 9, 'notch', 0.25, 0.3); if (on('dial')) turned('hand', Math.floor(sim), Z.dial.h.c, 40, 'notch'); if (on('spring')) turned('winder', tick, Z.spring.c, 34, 'notch');
      if (on('balance')) Z.balance.wheels.forEach((w, i) => { const a = w.ang(sim); turned(`w${i}`, Math.sign(a - (was[`a${i}`] ?? a)) || was[`w${i}`], w.c, 26, 'whoosh'); was[`a${i}`] = a; });
      if (on('cuckoo')) birds.forEach((b, i) => { const c = Z.cuckoo.birds[i]; void c; const h = b.home ?? (b.home = [...here(b)]); fell(b.name, Math.hypot(here(b)[0] - h[0], here(b)[2] - h[2]) > 1.6, here(b), 26, 'call'); });
      if (on('strike')) jacks.forEach((b) => turned(b.name, b.now ? b.now.q[3] > 0.92 : true, here(b), 24, 'whoosh')); if (on('alarm')) turned('trill', Math.floor(sim / 4), p, 30, 'trill', 0.3); if (on('pace')) quicks.forEach((b) => turned(b.name, tick, here(b), 16, 'notch'));
      if (on('dock')) { paws.forEach((b) => { const h = b.home ?? (b.home = [...here(b)]); fell(b.name, Math.hypot(here(b)[0] - h[0], here(b)[2] - h[2]) > 1.2, here(b), 26, 'whoosh'); }); turned('purr', Math.floor(sim / 5), p, 30, 'purr', 0.4); } if (on('orrery')) turned('stars', Math.floor(sim / 3), p, 30, 'chime', 0.2);
      if ((slow -= dt) < 0) { slow = 7 + Math.random() * 9; if (ui.live() && (on('roof') || on('fusee'))) sound.play('whoosh', 0.35); }
      const h = game.hush, s = Math.ceil(game.left), text = h ? `${(h.rate ?? 0) === 0 ? 'stopped' : h.rate < 1 ? 'slow' : 'fast'} ${s}` : 'ticking'; if (text !== shown) { shown = text; gauge ??= ui.gauge?.('Clock'); gauge?.set(text); }
    },
    scenery() {},
  };
}

// The little map is drawn as you would see the clock from the hall, a little from the left and from above: up one side of it, and down the other.
const map = () => ({ whole: 5, view: [[0.86, 0, -0.5], [0.2, -1.5, 0.34]], lines: [], rounds: [] });

const CSS = `[data-world=clock]{--ink:#24183a;--red:#d8203e;--deep:#7a1430;--gold:#ffcf5a;--silk:#fff6e0;--teal:#1f5fae;--shade:38 20 34;--dim:26 14 26;--drop:#c98a3a;--drop2:#5a1830;--row:#ffe9c0;--face:"Elsie Swash Caps"}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=clock] #title{background:linear-gradient(to top right,rgb(var(--shade)/.94),rgb(var(--shade)/.62) 34%,rgb(var(--shade)/0) 68%)}}[data-world=clock] #title h1{letter-spacing:-.01em;font-size:clamp(44px,min(8.8vw,18vh),156px);line-height:.94}[data-world=clock] h1,[data-world=clock] #shout{-webkit-text-stroke-width:9px;-webkit-text-stroke-color:#8a1a34;text-shadow:3px 5px 0 #3a1024}`;

export default {
  id: 'clock', save: 'against-the-clock-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['spare', 'escaped', 'song', 'tour', 'peal', 'cheese'],
  look: { exposure: 1, bloom: [0.3, 0.5, 1.1], shade: { k: 0.8, tint: [0.10, 0.03, 0.03] }, grade: { lift: [0.01, 0.0, 0.026], gain: [1.05, 1.01, 0.95], rich: 0.06, punch: 0.1 }, css: CSS },
  text: TEXT,
};
