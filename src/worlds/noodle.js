// World 8: Use Your Noodle. An egg crosses a kitchen by way of one very long noodle, to be on top of a bowl of ramen before it goes cold. Drawn like a cartoon: flat paint, printed dots, inked lines.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './noodle/course.js';
import { Game, heatOf, HOT } from './noodle/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './noodle/words.js';
import { materials, ROOM } from './noodle/look.js';
import { buildSky } from './noodle/sky.js';
import { buildStage, BASIN } from './noodle/dress.js';
import { yolanda, buildLoot } from './noodle/cast.js';
import { tune } from './noodle/tunes.js';
import { buildGhost } from '../actors.js';
import { puffing } from '../flows.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n;
const PINKS = ['#ff5c8a', '#fffaf2', '#ffb0c8'], GOLDS = ['#ffc93c', '#ffe08a', '#e8972a'], BROTH = ['#f0a030', '#ffe0a0', '#c86a1a'], STEAM = ['#ffffff', '#e8e4f0', '#cfc8de'], SUDS = ['#e6fbff', '#8fdfe8', '#ffffff'], OIL = ['#f5b83a', '#ffe08a', '#e08f1a'], PEPPER = ['#2a2436', '#6b4a3a', '#a89a8a'], VEG = ['#8fc060', '#ff8f33', '#fffaf0'], FLOUR = ['#fffaf0', '#f0e4cc'], SPARK = ['#fff2b8', '#cfe6ff', '#ffffff'], WOODS = ['#d9a654', '#a8683a', '#f6e0b0'];
const DUST = { wood: { c: WOODS, size: 0.15, glow: 0.8, from: 6 }, cloth: { c: ['#ffe6a8', '#fff6dc', '#f0c060'], size: 0.17, glow: 0.9, from: 5.5 }, glass: { c: ['#ffffff', '#d8ecff'], size: 0.13, glow: 1.2, from: 6 }, metal: { c: SPARK, size: 0.13, glow: 1.4, from: 7 }, stone: { c: STEAM, size: 0.16, glow: 0.8, from: 6 } };
// Printed over the picture when something hits: no cartoon is complete without.
const WORDS = { chop: 'CHOP!', thud: 'BONK!', twang: 'TWANG!', whir: 'WHIRR!', pin: 'SPLAT!', mill: 'CRUNCH!', clink: 'CLINK!' };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; for (const t of Object.values(T)) if (t.isTexture) t.anisotropy = 8; void renderer; ROOM.roomTime = time;
  const stage = buildStage(level, M, time, T.dot), sky = buildSky(level, stage.root, M); scene.add(stage.root);
  const make = yolanda(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);
  // One lamp, whose only job is to say what is lit and what is not: the colours are the room's.
  const sun = new THREE.DirectionalLight('#ffffff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 54, far: 150 }); scene.add(sun, sun.target); scene.background = sky.fog;
  const hour = (k) => sky.at(k * level.length);

  const burst = (...a) => fx.burst(...a), near = ui.near; let noted = {}, heard = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, first = (gap = 0.12) => time.value - heard > gap && ((heard = time.value), true);
  const cheer = (e, colors, text) => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.2, glow: 1.5, up: 3 }); ui.cheer(text, 2200); sound.play('fanfare'); };
  const FEATS = { lap: [PINKS, 'Once round the belt!'], clean: [SPARK, 'Not a scratch!'], toss: [OIL, 'Three clean tosses!'], both: [OIL, 'Done on both sides!'], bells: [GOLDS, 'Service!'], skim: [BROTH, 'Hardly wet!'] };
  // What hits you, how it sounds, how hard, what flies about, and what to say the first time.
  const BUMP = { chop: ['chop', 0.5, VEG, 'The knives come down in time. Go when they are up'], thud: ['thud', 0.4, VEG, 'Vegetables have right of way, apparently'], twang: ['twang', 0.25, ['#ffe6a8', '#ffffff'], 'Jump it: roll under as the rope goes over'], whir: ['whir', 0.4, FLOUR, 'Follow the whisk round, not into it'], pin: ['pin', 0.5, FLOUR, 'Get into a nook in the wall as the pin goes by'], mill: ['mill', 0.3, PEPPER, null], clink: ['clink', 0.2, SPARK, null] };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') return !!(e.body?.tag && /^(cleaver|radish|rope|whisk|pin|mill|pot|bell)$/.test(e.body.tag)); // these speak for themselves
    const say = (k) => { if (live && first()) sound.play(k); };
    if (BUMP[e.type]) { const [snd, k, colors, text] = BUMP[e.type]; burst(e.p, 24, colors, 6, { size: 0.24, life: 0.6, glow: 1.1 }); ui.shake(k); if (live) { sound.play(snd); if (e.speed > 5 && WORDS[e.type]) ui.cheer(WORDS[e.type], 520); if (text) note(e.type, text); } }
    else if (e.type === 'toss') { burst([e.p[0], e.p[1] - 0.3, e.p[2]], 40, [...VEG, ...OIL], 7, { size: 0.24, life: 0.8, glow: 1.1, up: 5 }); ui.shake(0.35); if (live) { sound.play('toss'); note('toss', 'Sit in the middle of the wok, and let it throw you'); } }
    else if (e.type === 'steam') { burst(e.p, 24, STEAM, 3, { size: 0.4, life: 0.8, glow: 0.8, up: 5 }); if (live) { sound.play('puff'); note('steam', 'The steam does the lifting. You do the steering'); } }
    else if (e.type === 'slip') { burst([e.p[0], e.p[1] - 0.4, e.p[2]], 16, OIL, 3, { size: 0.2, life: 0.6, glow: 1.2 }); if (live) { sound.play('slip'); note('slip', 'Oil! Line it up first: there is no steering on it'); } }
    else if (e.type === 'itch') { burst(e.p, 20, PEPPER, 2.6, { size: 0.18, life: 0.7, glow: 0.7, up: 2 }); if (live) { sound.play('itch'); note('itch', 'Ah… ah…'); } }
    else if (e.type === 'sneeze') { burst(e.p, 60, [...PEPPER, ...STEAM], 9, { size: 0.32, life: 0.7, glow: 1, up: 2 }); ui.shake(0.6); if (live) { sound.play('sneeze'); ui.cheer('CHOO!', 700); } }
    else if (e.type === 'topping') { burst([e.p[0], e.p[1] - 0.4, e.p[2]], 14, BROTH, 3, { size: 0.24, life: 0.6, glow: 1.1, up: 1.5 }); if (live) { sound.play('topping'); note('topping', 'It floats. It does not float for long'); } }
    else if (e.type === 'soggy') { burst(e.p, 30, BROTH, 4, { size: 0.28, life: 0.7, glow: 1.1 }); if (live) { sound.play('soggy'); note('soggy', 'Off! It is going under!'); } }
    else if (e.type === 'suds') { burst([e.p[0], e.p[1] - 0.4, e.p[2]], 16, SUDS, 2.6, { size: 0.24, life: 0.8, glow: 1.1, up: 1.5 }); if (live) { sound.play('suds'); note('suds', 'Wait for the tide. High to get off, low for the rack'); } }
    else if (e.type === 'dish') { if (live) { sound.play('dish'); note('dish', 'Ride the empty dishes, and mind the salmon'); } }
    else if (e.type === 'cake') { if (live) { sound.play('cake'); note('cake', 'When it shivers, it is about to be flipped'); } }
    else if (e.type === 'tray') { if (live) { sound.play('tray'); note('tray', 'Every table has ordered something different'); } }
    else if (e.type === 'susan') { if (live) { sound.play('susan'); note('susan', 'The rings do not all turn the same way'); } }
    else if (e.type === 'door') { if (live) { sound.play('door'); note('door', 'Aboard the turntable, and off when it has turned'); } }
    else if (e.type === 'ding') { burst([e.p[0], e.p[1] + 0.8, e.p[2]], 26, GOLDS, 4, { size: 0.2, life: 0.8, glow: 1.8, up: 3 }); if (live) { sound.play('ding', e.n); ui.toast(`Bell ${e.n} of 5`); } }
    else if (e.type === 'fall') { const { p } = game.ball; if (e.why === 'soup' || e.why === 'sink') { burst([p[0], p[1] + 0.6, p[2]], 70, e.why === 'soup' ? BROTH : SUDS, 7, { size: 0.36, life: 1, glow: 1.1, up: 5 }); say('splash'); if (live) note(e.why, e.why === 'soup' ? 'Not yet! You are supposed to go on top' : 'Eggs sink. The fresh ones, anyway'); } else if (e.why === 'wrong' && live) note('wrong', 'Right noodle, wrong bit'); return false; }
    else if (!live) return false;
    else if (e.type === 'feat') cheer(e, ...FEATS[e.what]);
    else return false;
    return true;
  }

  const Z = level.zones, was = {}, turned = (id, n, p, reach, name, k0 = 0.2) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, k0 + (1 - k0) * k); } was[id] = n; }, bodies = Object.fromEntries(level.bodies.map((b) => [b.name, b])), here = (b) => b.now?.p ?? b.p;
  let shown = '', gauge = null, slow = 3, cold = false;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 7.6, up: 0.5, look: 2.3 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: PINKS, gold: GOLDS, party: ['#e8302a', '#ffc93c', '#fffaf2', '#ff5c8a', '#2f9a7a', '#2f58b8'], boost: ['#ffc93c', '#ffffff', '#ff5a36'], flag: ['#ff6a38', '#4fd08a'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.wood,
    clear() { stage.clear(); noted = {}; cold = false; }, dispose() { sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p); sky.update(t, dt, ballPos, game); if (paused) return; ghost.update(dt, t, pose, game.ball.p); const { p } = game.ball;
      if (game.on('fridge', -2, 2)) turned('hum', Math.floor(sim * 0.7), p, 30, 'whirl', 0);
      if (game.on('belt', -6, 6)) turned('clack', Math.floor(sim * 3.2), Z.belt.o(0, 0, Z.belt.a0 + Z.belt.long / 2), 30, 'clack', 0);
      if (game.on('chop', -4, 4)) for (const [i, q] of Z.chop.blades.entries()) turned(`k${i}`, Math.floor((sim + [0, 1.7, 3.3][i]) / q.P), here(bodies[q.name]), 22, 'cut', 0);
      if (game.on('skip', -4, 4)) for (const [i, q] of Z.skip.ropes.entries()) turned(`r${i}`, Math.floor(q.ang(sim) / (Math.PI * 2)), q.hub, 20, 'slap', 0);
      if (game.on('wok', -6, 6)) { for (const [i, q] of Z.wok.woks.entries()) turned(`w${i}`, Math.floor((sim + q.off) / q.P), q.c, 30, 'bong', 0.05); turned('siz', Math.floor(sim * 1.4), p, 30, 'sizzle', 0.1); }
      if (game.on('steam', -4, 6)) for (const [i, q] of Z.steam.vents.entries()) turned(`v${i}`, puffing(q, sim) > 0, q.c, 22, 'steam', 0);
      if (game.on('grill', -4, 4)) { for (const q of Z.grill.sets.flat()) turned(q.name, Math.floor((sim + q.off) / Z.grill.P), q.p, 18, 'flip', 0); turned('siz', Math.floor(sim * 1.1), p, 30, 'sizzle', 0.05); }
      if (game.on('sticks', -4, 4)) for (const [i, q] of Z.sticks.pairs.entries()) turned(`s${i}`, q.shut(sim) > 0, q.b, 20, 'clack', 0);
      if (game.on('sink', -4, 4)) { const up = Z.sink.F.up(sim) > 0; turned('tide', up, p, 40, 'gulp', 0.3); turned('tap', Math.floor(sim * 1.3), Z.sink.tap, 26, 'tap', 0); }
      if (game.on('dough', -2, 4)) for (const [i, q] of Z.dough.pins.entries()) turned(`p${i}`, Math.floor(q.s(sim) / 3.3), here(bodies[q.name]), 24, 'thud', 0);
      if (game.on('slurp', 6, 2)) turned('slurp', Math.floor(sim / 1.2), p, 30, 'slurp', 0.25);
      if (game.on('soup', 30, 0)) turned('simmer', Math.floor(sim * 0.8), p, 30, 'simmer', 0.2);
      if ((slow -= dt) < 0) { slow = 5 + Math.random() * 9; if (ui.live()) sound.play('drip', 0.3 + 0.5 * Math.random()); }
      const deg = Math.round(game.state === 'goal' ? HOT : heatOf(game.time, level.timeLimit)), text = `${deg}°`; if (text !== shown) { shown = text; gauge ??= ui.gauge?.('Soup'); gauge?.set(text); } if (ui.live() && deg <= 55 && !cold && game.state === 'play') { cold = true; ui.toast('The soup is going cold!'); } else if (deg > 70) cold = false;
    },
    scenery() {},
  };
}

// What the little map shows besides the road itself: the parts of the noodle that lie loose, the woks, the turntables, the sink and the bowl.
const map = (L) => { const Z = L.zones; return { near: [50, 170], zoom: 1.5, lines: [], rounds: [[BASIN.c, BASIN.r - 6, 'a'], [Z.stir.c, Z.stir.R, 'n'], ...Z.wok.woks.map((q) => [q.c, q.R, 'd']), ...Z.grill.sets.flat().map((q) => [q.p, q.R, 'n']), ...Z.susan.sets.map((q) => [q.c, q.R, 'd']), [Z.sink.mid, 7, 'a']] }; };

const CSS = `[data-world=noodle]{--ink:#2a1f33;--red:#d8332a;--deep:#8e1c1c;--gold:#ffc93c;--silk:#fff6e0;--teal:#1f7f6a;--shade:48 20 38;--dim:26 14 30;--drop:#e8a24a;--drop2:#b8281f;--row:#ffe2b0;--face:"Reggae One"}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=noodle] #title{background:linear-gradient(to top right,rgb(var(--shade)/.94),rgb(var(--shade)/.66) 34%,rgb(var(--shade)/0) 68%)}}[data-world=noodle] h1{letter-spacing:-.01em;font-size:clamp(52px,10.5vw,132px);line-height:.96}[data-world=noodle] h1,[data-world=noodle] #shout{-webkit-text-stroke-width:12px;-webkit-text-stroke-color:#d8332a;text-shadow:5px 7px 0 #2a1f33}`;

export default {
  id: 'noodle', save: 'use-your-noodle-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['lap', 'clean', 'toss', 'both', 'bells', 'skim'],
  look: { exposure: 1, bloom: [0.2, 0.4, 1.2], shade: { k: 0.8, tint: [0.14, 0.03, 0.18] }, grade: { lift: [0.01, 0.0, 0.02], gain: [1.02, 1.0, 0.97], rich: 0.08, punch: 0.1 }, css: CSS, lines: { k: 0.92, ink: [0.022, 0.012, 0.035], reach: [22, 95] } },
  text: TEXT,
};
