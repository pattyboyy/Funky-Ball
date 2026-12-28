// World 11: Inside Job. A white blood cell chases a cold through somebody who is asleep: in at a stubbed toe, and out by the nose. From above, the whole course is the shape of her.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './body/course.js';
import { Game, rate } from './body/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT, TASTES } from './body/words.js';
import { materials } from './body/look.js';
import { buildSky } from './body/sky.js';
import { buildStage } from './body/dress.js';
import { puscle, buildLoot, CEES } from './body/cast.js';
import { tune } from './body/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const GOLDS = ['#ffcf4a', '#fff4b8', '#ffa82a'], PARTY = ['#ff5a8a', '#ffcf4a', '#6ad8ff', '#a8f05a', '#fff4ea', '#c08aff'], RED = ['#ff4a5a', '#ff9a8a', '#ffd8c8'], SPARKS = ['#fff2a8', '#ffffff', '#8af0ff'], SLIME = ['#b8f04a', '#e8ff9a', '#7fd62e'], PINK = ['#ff9ac0', '#ffd8e8', '#ff5a90'], AQUA = ['#8af0ff', '#ffffff', '#4ac8f0'], BONE = ['#fff4dc', '#ffe0b0', '#ffffff'], FIZZ = ['#ffffff', '#ffe0f0', '#d8fff4'], SNOW = ['#ffffff', '#f0e8ff', '#fff4e0'];
const DUST = { skin: { c: ['#ffd0a8', '#ff9a80'], size: 0.12, glow: 1, from: 7 }, wet: { c: ['#ffc0c8', '#ffffff'], size: 0.13, glow: 1.1, from: 6 }, firm: { c: ['#d8fff4', '#c0b0ff'], size: 0.1, glow: 1.2, from: 7 }, bone: { c: BONE, size: 0.12, glow: 0.9, from: 6 }, chalk: { c: FIZZ, size: 0.14, glow: 1.2, from: 3 }, soft: { c: ['#ffd8f0', '#d0b0ff'], size: 0.12, glow: 1.1, from: 7 }, cloth: { c: ['#ffffff', '#c8e0ff'], size: 0.12, glow: 0.7, from: 6 } };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; void renderer;
  const stage = buildStage(level, M, time), sky = buildSky(level, stage.root, M); scene.add(stage.root);
  const make = puscle(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);
  // One lamp, whose only job is to say what is lit and what is not: the colours come from what the light has been through.
  const sun = new THREE.DirectionalLight('#ffffff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 40, far: 130 }); scene.add(sun, sun.target); scene.background = sky.fog;
  const hour = (k) => sky.at(k * level.length);

  const burst = (...a) => fx.burst(...a), near = ui.near; let noted = {}, heard = 0, fled = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, first = (gap = 0.12) => time.value - heard > gap && ((heard = time.value), true), low = (p, y = 0.4) => [p[0], p[1] - y, p[2]];
  const cheer = (e, colors, text) => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.3, glow: 1.6, up: 3 }); ui.cheer(text, 2200); sound.play('fanfare'); };
  const FEATS = { flow: [RED, 'Straight through all four!'], whole: [FIZZ, 'Taken whole!'], spark: [SPARKS, 'Not one shock!'], heartfelt: [PARTY, 'By heart!'], tasty: [PARTY, 'All five tastes!'], drummed: [GOLDS, 'Three beats on the drum!'] };
  // What hits her, how it sounds, how hard, what flies about, and what to say the first time.
  const BUMP = { squish: ['squish', 0.25, RED, 'It throbs. Pass when it has gone down'], flap: ['flap', 0.25, PINK, 'It opens when the blood comes: go with it'], bloop: ['bloop', 0.25, PINK, 'One, two, and one again. Go through the middle, or round'], tickle: ['tickle', 0.1, PINK, null], pea: ['pea', 0.35, SLIME, 'She does not chew'], thump: ['thump', 0.45, RED, 'Every wall closes on its own beat'], lick: ['lick', 0.4, PINK, 'The cheeks blow out first'], gag: ['gag', 0.4, PINK, null], bite: ['bite', 0.5, BONE, 'Stand between two teeth, and wait'], blink: ['blink', 0.35, AQUA, 'Sometimes she blinks twice'] };
  const RIDE = { knit: ['knit', 'It is closing as fast as it can. Stay just behind'], joint: ['joint', 'She turns over in her sleep, and so does this'], fizz: ['fizz', 'They melt. Do not think about it for long'], food: ['food', 'Supper. It rises when her stomach does'], rib: ['rib', 'When she breathes in, they part'], puff: ['puff', 'Full, they touch. Empty, they do not'], hum: ['hum', 'While she hums, they lie together'], bone: ['bone', null], iris: ['iris', 'In the bright it closes. Then you can cross'] };
  // True when an event has been dealt with here.
  function handle(e, live) {
    stage.hit(e, game.world.t, time.value);
    if (e.type === 'hit') return !!(e.body?.tag && /^(lump|valve|cell|villus|ring|pea|muscle|frogtongue|uvula|bite|lid|nosehair|pimple|drum)$/.test(e.body.tag)); // these speak for themselves
    const say = (k, ...a) => { if (live && first()) sound.play(k, ...a); };
    if (BUMP[e.type]) { const [snd, k, colors, text] = BUMP[e.type]; burst(e.p, 24, e.tag === 'nosehair' ? SLIME : colors, 6, { size: 0.24, life: 0.6, glow: 1.3 }); ui.shake(k); if (live) { say(snd); if (e.tag === 'ring') note('ring', 'Let it push. That is what it is for'); else if (e.tag === 'pimple') note('pimple', 'They stand up when the cold air comes across'); else if (text) note(e.type, text); } }
    else if (e.type === 'tap') { if (live) { ui.cheer('Hold still…', 700); note('tap', 'Just below the kneecap'); } }
    else if (e.type === 'ah') { if (live) { ui.cheer('Ah… ah…', 2200); sound.play('ah'); } }
    else if (e.type === 'kick') { if (e.missed) return true; burst(low(e.p), 60, GOLDS, 11, { size: 0.26, life: 0.9, glow: 1.6, up: 2 }); ui.shake(0.6); if (live) { sound.play('kick'); ui.cheer('Reflex!', 1100); } }
    else if (e.type === 'choo') { burst(e.p, 160, [...SLIME, '#ffffff'], 24, { size: 0.36, life: 1.6, glow: 1.4, up: 3 }); ui.shake(1); if (live) { sound.play('choo'); ui.cheer('CHOO!', 1800); } }
    else if (e.type === 'plump') { burst(low(e.p), 50, stage.out ? SNOW : BONE, 6, { size: 0.3, life: 0.9, glow: 0.9, up: 1.5 }); ui.shake(0.3); if (live) sound.play('plump'); }
    else if (e.type === 'valve') { burst(low(e.p), 14 + 6 * e.n, RED, 4, { size: 0.2, life: 0.6, glow: 1.5, up: 1.5 }); if (live) { sound.play('valve', e.n); if (e.n > 0 && e.n < 3) ui.toast(`${e.n + 1} valves`); } }
    else if (e.type === 'beat') { burst(low(e.p), 40, RED, 8, { size: 0.24, life: 0.8, glow: 1.5, up: 2 }); ui.shake(0.35); if (live) { sound.play('beat', e.i); if (e.i < 3) note('beat', 'Four chambers. Steer for the middle of the next'); } }
    else if (e.type === 'zap') { burst(e.p, 60, SPARKS, 10, { size: 0.24, life: 0.7, glow: 2.4 }); ui.shake(0.55); if (live) { sound.play('zap'); note('zap', 'Only the bare places bite. Cross them between two sparks'); } }
    else if (e.type === 'draught') { if (live) { sound.play('draught'); note('draught', 'Brr. They are up for as long as it is cold'); } }
    else if (e.type === 'taste') { burst(low(e.p), 30, [['#ff8ac0', '#fff'], ['#f4ff5a', '#fff'], ['#a8e8ff', '#fff'], ['#6ac87a', '#eaffd0'], ['#ffb46a', '#fff0dc']][e.i], 4, { size: 0.22, life: 0.8, glow: 1.4, up: 2 }); if (live) { sound.play('taste', e.i, e.n); ui.cheer(`${TASTES[e.i]}!`, 700); } }
    else if (e.type === 'boing') { burst(low(e.p), 26, GOLDS, 6, { size: 0.2, life: 0.6, glow: 1.4, up: 1 }); if (live) { sound.play('boing', e.n); note('boing', 'It throws you higher than you need. On you go'); } }
    else if (e.type === 'right') { burst(low(e.p), 7, AQUA, 2.4, { size: 0.18, life: 0.5, glow: 1.6 }); say('right'); note('right', 'Watch which squares light up, and in what order'); }
    else if (e.type === 'wrong') { burst(low(e.p), 20, PINK, 4, { size: 0.2, life: 0.6, glow: 1.2 }); if (live) sound.play('wrong'); }
    else if (e.type === 'bubble') { if (live) { sound.play('idea'); note('idea', 'A thought. Hold on to it'); } }
    else if (e.type === 'pop') { burst(e.p, 40, ['#ffd8ff', '#c8f4ff', '#ffffff'], 6, { size: 0.2, life: 0.6, glow: 1.4 }); if (live) sound.play('idea', 1); }
    else if (e.type === 'steam') { if (live) sound.play('splash', 0.5); return true; }
    else if (RIDE[e.type]) { const [snd, text] = RIDE[e.type]; burst(low(e.p), e.type === 'fizz' ? 26 : 8, e.type === 'fizz' ? FIZZ : e.type === 'bone' || e.type === 'rib' ? BONE : PINK, e.type === 'fizz' ? 3.5 : 2, { size: 0.16, life: 0.6, glow: 1.2, up: e.type === 'fizz' ? 2.5 : 0 }); say(snd, e.name ? +(e.name.match(/\d+/)?.[0] ?? 0) : undefined); if (live && text) note(e.type, text); }
    else if (e.type === 'fall') { if (e.why === 'acid') { burst(e.p, 70, ['#d8ff4a', '#fff8a0', '#9ad81a'], 8, { size: 0.3, life: 0.9, glow: 1.5, up: 4 }); if (live) sound.play('splash'); } return false; }
    else if (!live) return false;
    else if (e.type === 'feat') cheer(e, ...FEATS[e.what]);
    else return false;
    return true;
  }

  const Z = level.zones, was = {}, list = (re) => level.bodies.filter((b) => re.test(b.name ?? '')), here = (b) => b.now?.p ?? b.p; let shown = '', gauge = null, bpm = 60;
  const turned = (id, n, p, reach, name, arg) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, arg ?? k); } was[id] = n; }, on = (id) => game.on(id, -6, 6), bites = list(/^molar\d+$/), TAUNT = ['Missed me!', 'Too slow!', 'Catch me? In your sleep!', 'Atchoo to you too!', 'Your cap is on crooked!', 'Is that a run or a dribble?'];
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 3.9, up: -0.4, look: 0.8 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: CEES, gold: GOLDS, party: PARTY, boost: ['#ff8a9a', '#ffffff', '#ffd04a'], flag: ['#ffd24a', '#7af0ff'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.soft,
    clear() { stage.clear(); noted = {}; fled = stage.fled; }, dispose() { sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      const nose = Z.nose, gone = ballPos.z < nose.from[2] - 9 && game.at > nose.a + 20; sky.update(t, dt, gone); stage.out = gone; stage.update(t, dt, sim, ballPos, game, camera.position, sky.out()); loot.update(dt, t, game.got, game.ball.p, camera.position); if (paused) return; ghost.update(dt, t, pose, game.ball.p); const { p } = game.ball;
      if (stage.fled !== fled) { fled = stage.fled; if (ui.live()) { sound.play('giggle'); const i = Math.max(0, game.checkpoint + 1); if (i % 3 === 0) ui.toast(`“${TAUNT[(i / 3) % TAUNT.length]}”`); } }
      if (on('mouth')) turned('chomp', Math.floor(sim / 3.6 + 0.94), bites[2] ? here(bites[2]) : p, 40, 'chomp'); if (on('lungs')) turned('breath', Math.floor(sim / 6), p, 30, 'breathe', 0.7); if (on('throat')) { Z.throat.frogs.forEach((q, i) => turned(`f${i}`, Math.floor((sim + q.off) / 4.8), q.p, 26, 'croak')); } if (on('knee') || on('hip')) turned('crack', Math.floor(sim / 8.4), p, 30, 'crack', 0.35); if (on('stomach')) turned('gurgle', Math.floor(sim / 5.4), p, 30, 'bog', 0.4);
      bpm += (rate(game) - bpm) * (1 - Math.exp(-dt * 1.6)); const text = `${Math.round(bpm / 2) * 2} a minute`; if (text !== shown) { shown = text; gauge ??= ui.gauge?.('Pulse'); gauge?.set(text); }
    },
    scenery() {},
  };
}

// The map is Pip, asleep on her back, with the way through her drawn on.
const LIMB = (d, w) => `<path d="${d}" stroke-width="${w}" fill="none"/>`;
const map = () => ({ whole: 15, box: [-250, -1175, 170, 55], lines: [], rounds: [], figure: `${LIMB('M-26-440L98-236L2-4', 104)}${LIMB('M-124-440L-142-210L-138-6', 100)}${LIMB('M-190-812L-206-640L-196-470', 76)}${LIMB('M18-812L88-706L-64-656', 70)}<path d="M-216-820C-220-880-140-890-120-906L-64-906C-40-888 50-884 48-818L30-430C24-370-172-370-178-430z"/><path class="suit" d="M-216-820C-220-880-140-890-120-906Q-92-868-64-906C-40-888 50-884 48-818L30-430C24-370-172-370-178-430z"/><ellipse cx="-90" cy="-1016" rx="124" ry="132"/><circle cx="-212" cy="-1010" r="24"/><circle cx="32" cy="-1010" r="24"/><path class="hair" d="M-214-1040C-226-1200 48-1200 34-1040C0-1096-50-1110-90-1108C-130-1110-184-1096-214-1040z"/>` });

const CSS = `[data-world=body]{--ink:#3a0f3e;--red:#f0386a;--deep:#8a1450;--gold:#ffc53a;--silk:#fff4ee;--teal:#1f9aa6;--shade:74 14 58;--dim:44 8 40;--drop:#ff9a7a;--drop2:#a01c5a;--row:#ffe2d8;--face:"Bagel Fat One"}
[data-world=body] #map.whole svg{width:min(138px,22vw)}[data-world=body] #map .figure{fill:#ffb09a;stroke:#ffb09a;stroke-linecap:round;stroke-linejoin:round;opacity:.85}[data-world=body] #map .figure path:not([fill]){fill:#ffb09a}[data-world=body] #map .figure path.hair{fill:#8a3f3a;stroke:none}[data-world=body] #map .figure path.suit{fill:#9ad0f0;stroke:none}[data-world=body] #map .figure ellipse,[data-world=body] #map .figure circle{stroke:none}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=body] #title{background:linear-gradient(to top right,rgb(var(--shade)/.9),rgb(var(--shade)/.55) 34%,rgb(var(--shade)/0) 68%)}}[data-world=body] #title h1{letter-spacing:-.005em;font-size:clamp(46px,min(9.6vw,19vh),168px);line-height:.9}[data-world=body] h1,[data-world=body] #shout{-webkit-text-stroke-width:10px;-webkit-text-stroke-color:#c01f62;text-shadow:3px 6px 0 #5a0f48}`;

export default {
  id: 'body', save: 'inside-job-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['flow', 'whole', 'spark', 'heartfelt', 'tasty', 'drummed'],
  look: { exposure: 1, bloom: [0.32, 0.55, 1.05], shade: { k: 0.8, tint: [0.12, 0.05, 0.26] }, grade: { lift: [0.006, 0.0, 0.016], gain: [1.03, 1.0, 0.98], rich: 0.1, punch: 0.16 }, css: CSS },
  text: TEXT,
};
