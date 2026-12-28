// World 9: Thousandfold. The thousandth paper crane has rolled off the table, and the wish is due at sunrise. A world made of nothing but paper, laid out as one crane two kilometres long.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './fold/course.js';
import { Game } from './fold/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './fold/words.js';
import { materials } from './fold/look.js';
import { buildSky, lie } from './fold/sky.js';
import { buildStage } from './fold/dress.js';
import { millie, buildLoot, STARS } from './fold/cast.js';
import { tune } from './fold/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;
const GOLDS = ['#ffcf4a', '#ffe9a0', '#f2a62c'], CONFETTI = ['#ff6a5a', '#ffd23f', '#4fb8d8', '#5fc07a', '#f58fb0', '#fffaf0'], WHITE = ['#ffffff', '#fffaf0', '#e8e0d0'], REDS = ['#ec4a3c', '#fffaf0', '#ff8a78'], WATER = ['#a8dcf4', '#ffffff', '#5fb4e0'], NEWS = ['#eee8da', '#6a6670', '#ffffff'], TIGER = ['#f29a32', '#fff0c8', '#2a2836'], EMBER = ['#ffb347', '#ffe08a', '#ff7a3a'];
const DUST = { paper: { c: WHITE, size: 0.13, glow: 0.8, from: 6 }, cloth: { c: ['#fffaf0', '#f8d8dc'], size: 0.14, glow: 0.8, from: 6 } };
const SHAPE = { crane: 'Crane', frog: 'Frog', plane: 'Dart', helm: 'Helmet', boat: 'Boat' };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; for (const t of Object.values(T)) if (t.isTexture) t.anisotropy = 8; void renderer;
  const ground = lie(level), stage = buildStage(level, M, time, ground), sky = buildSky(level, stage.root, M, ground); scene.add(stage.root);
  const make = millie(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);
  // One lamp, whose only job is to say what is lit and what is not: the colours come from the sky.
  const sun = new THREE.DirectionalLight('#ffffff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 54, far: 150 }); scene.add(sun, sun.target); scene.background = sky.fog;
  const hour = (k) => sky.at(k * level.length);

  const burst = (...a) => fx.burst(...a), near = ui.near; let noted = {}, heard = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, first = (gap = 0.12) => time.value - heard > gap && ((heard = time.value), true);
  const cheer = (e, colors, text) => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.3, glow: 1.4, up: 3 }); ui.cheer(text, 2200); sound.play('fanfare'); };
  const FEATS = { round: [['#6fbf5a', '#fffaf0', '#ec4a3c'], 'A clear round!'], target: [REDS, 'Three out of three!'], slams: [CONFETTI, 'Hole in six!'], lead: [WHITE, 'Not even close!'], dance: [CONFETTI, 'May I have this dance?'], tissue: [TIGER, 'Straight through the lot!'] };
  // What hits her, how it sounds, how hard, what flies about, and what to say the first time.
  const BUMP = { poke: ['poke', 0.3, REDS, null], crumple: ['crumple', 0.45, NEWS, 'Yesterday’s news. Keep out of its way'], pop: ['pop', 0.4, CONFETTI, 'The shops fold flat, and up again. Go while they are flat'], whirl: ['whirl', 0.4, CONFETTI, 'Go through as the gap comes round'], curtsy: ['curtsy', 0.35, CONFETTI, 'They let go at one end, then at the other'], snap: ['snap', 0.4, CONFETTI, 'It opens and shuts, like a mouth. Sit it out in the middle'], thump: ['thump', 0.4, ['#c98f56', '#e8c08a'], 'That one is cardboard. Look for the tiger: he is only tissue'], die: ['die', 0.45, WHITE, 'It always rolls the same way'], stamp: ['stampdown', 0.5, ['#28509a', '#e5483c'], 'First class. Mind the postmarks'], knock: ['knock', 0.3, NEWS, null], swan: ['swan', 0.3, WHITE, 'Swans do not give way'] };
  const TURN = { frog: 'Frog! She hops by herself. You say where', plane: 'Dart! Off the edge she glides: steer for the target', helm: 'Helmet! Straight through anything thin', boat: 'Boat! Water is all right, for once', crane: 'And a crane again' };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') return !!(e.body?.tag && /^(cone|wad|popup|sail|doll|peak|card|tissue|die|stamp|rock|swan)/.test(e.body.tag)); // these speak for themselves
    const say = (k, ...a) => { if (live && first()) sound.play(k, ...a); };
    if (BUMP[e.type]) { const [snd, k, colors, text] = BUMP[e.type]; burst(e.p, 22, colors, 6, { size: 0.24, life: 0.7, glow: 0.9 }); ui.shake(k); if (live) { sound.play(snd); if (text) note(e.type, text); } }
    else if (e.type === 'refold') { burst(e.p, 26, [...REDS, ...GOLDS], 4, { size: 0.22, life: 0.7, glow: 1.1, up: 1.5 }); if (live) { sound.play('refold', ['crane', 'frog', 'plane', 'helm', 'boat'].indexOf(e.form)); ui.cheer(`${SHAPE[e.form]}!`, 900); note(`is${e.form}`, TURN[e.form]); } }
    else if (e.type === 'hop') { burst([e.p[0], e.p[1] - 0.4, e.p[2]], 8, WHITE, 2.4, { size: 0.2, life: 0.4, glow: 0.8 }); if (live) sound.play('hop'); }
    else if (e.type === 'glide') { if (live) { sound.play('glide'); note('glide', 'Let her down gently, on the red dot'); } }
    else if (e.type === 'touchdown') { const good = e.off < 2.6; burst([e.p[0], e.p[1] - 0.4, e.p[2]], good ? 50 : 18, good ? REDS : WHITE, good ? 7 : 4, { size: 0.26, life: 0.8, glow: 1.1, up: 3 }); if (live) { sound.play('touchdown'); if (good) { ui.cheer('Bullseye!', 900); sound.play('go'); } } }
    else if (e.type === 'slam') { const k = live ? near(e.p, 34) : 0; if (k > 0.05) sound.play('slam', k); if (e.near) { ui.shake(0.5 * k); burst(e.p, 24, WHITE, 6, { size: 0.3, life: 0.6, glow: 0.8, up: 1 }); note('slam', 'Stand where the hole is going to be'); } }
    else if (e.type === 'through') { burst(e.p, 30, CONFETTI, 5, { size: 0.22, life: 0.8, glow: 1.2, up: 3 }); if (live) { sound.play('through'); ui.toast(e.n > 5 ? 'Right through!' : `Through the hole: ${e.n}`); } }
    else if (e.type === 'snip') { if (live) { sound.play('snip'); ui.cheer('Run!', 1000); } }
    else if (e.type === 'rip') { burst(e.p, 46, TIGER, 8, { size: 0.32, life: 0.9, glow: 0.9, up: 1 }); ui.shake(0.25); if (live) { sound.play('rip'); note('rip', 'Tigers are tissue. The brown ones are cardboard'); } }
    else if (e.type === 'bump') { if (live && first(0.4)) sound.play('bump'); }
    else if (e.type === 'splash') { burst([e.p[0], e.p[1] - 0.3, e.p[2]], 26, WATER, 4, { size: 0.26, life: 0.7, glow: 1, up: 3 }); say('gush'); if (live) note('splash', 'Let the water do the walking'); }
    else if (e.type === 'bellow') { if (live) { sound.play('bellow'); note('bellow', 'Up on the in-breath, along on the out'); } }
    else if (e.type === 'pad') say('pad');
    else if (e.type === 'leg') { if (live) { sound.play('leg'); note('leg', 'It unfolds in front of you, and falls away behind'); } }
    else if (e.type === 'fan') { if (live) { sound.play('fan'); note('fan', 'Stay on the open side as it shuts'); } }
    else if (e.type === 'pool') { if (live) { sound.play('pool'); note('pool', 'In you go. The lock will let you down'); } }
    else if (e.type === 'mail') { if (live) { sound.play('mail'); note('mail', 'Second class. It gets there in the end'); } }
    else if (e.type === 'lift') { burst([e.p[0], e.p[1] - 0.4, e.p[2]], 12, EMBER, 2, { size: 0.2, life: 0.8, glow: 1.8, up: 2 }); if (live) { sound.play('lift'); note('lift', 'Warm air goes up. So does this'); } }
    else if (e.type === 'wick') { burst([e.p[0], e.p[1] - 0.4, e.p[2]], 12, EMBER, 2, { size: 0.2, life: 0.8, glow: 1.8, up: 2 }); if (live) { sound.play('wick'); note('wick', 'It sinks under you. Not far, but do not wait to find out'); } }
    else if (e.type === 'fall') { const { p } = game.ball; if (e.why === 'wet') { burst([p[0], p[1] + 0.6, p[2]], 60, WATER, 7, { size: 0.34, life: 1, glow: 1, up: 5 }); say('wet'); if (live) note('wet', 'Paper, meet water'); } else if (e.why === 'flat') { say('flat'); if (live) note('flat', 'Be where the hole is, when it lands'); } else if (e.why === 'cut') { burst(p, 30, REDS, 5, { size: 0.3, life: 0.8, glow: 0.9 }); say('snip'); if (live) note('cut', 'Do not stop to admire the scissors'); } return false; }
    else if (!live) return false;
    else if (e.type === 'feat') cheer(e, ...FEATS[e.what]);
    else return false;
    return true;
  }

  const Z = level.zones, was = {}, turned = (id, n, p, reach, name, k0 = 0.2) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, k0 + (1 - k0) * k); } was[id] = n; }, bodies = Object.fromEntries(level.bodies.map((b) => [b.name, b])), here = (b) => b.now?.p ?? b.p;
  let shown = '', gauge = null, slow = 3;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 3.9, up: 0.7, look: 1.75 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: STARS, gold: GOLDS, party: CONFETTI, boost: ['#ffd23f', '#ffffff', '#ec4a3c'], flag: ['#ff8a4a', '#4fc8b0'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.paper,
    clear() { stage.clear(); noted = {}; }, dispose() { sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p, camera.position); sky.update(t, dt, ballPos, game); if (paused) return; ghost.update(dt, t, pose, game.ball.p); const { p } = game.ball;
      if (game.on('press', -4, 4)) { for (const b of level.bodies) if (/^bellow\d+_0$/.test(b.name ?? '')) turned(b.name, Math.sign((b.now?.p[1] ?? 0) - (was[`${b.name}y`] ?? 0)), here(b), 20, 'wheeze', 0); for (const b of level.bodies) if (/^bellow\d+_0$/.test(b.name ?? '')) was[`${b.name}y`] = b.now?.p[1] ?? 0; }
      if (game.on('shops', -4, 4)) for (const b of level.bodies) if (/^shop\d+a$/.test(b.name ?? '') && b.now) turned(b.name, Math.abs(b.now.q[0]) + Math.abs(b.now.q[2]) > 0.35, here(b), 20, 'up', 0);
      if (game.on('mills', -4, 4)) for (const [i, q] of Z.mills.mills.entries()) turned(`m${i}`, Math.floor((q.ang(sim) / TAU) * q.n), q.hub, 22, 'breeze', 0);
      if (game.on('fans', -4, 4)) for (const [i, q] of Z.fans.fans.entries()) turned(`f${i}`, q.k(sim) > 0.5, q.c, 30, 'spread', 0);
      if (game.on('cut', -4, 4) && game.cutAt !== null) turned('snip', Math.floor((sim * 316) / 180), Z.cut.fr[Math.min(Z.cut.fr.length - 1, Math.max(0, Math.round((Z.cut.cut.s(sim - game.cutAt) / Z.cut.L) * (Z.cut.fr.length - 1))))].p, 40, 'snip', 0.1);
      if (game.on('fortune', -4, 4)) for (const [i, q] of Z.fortune.tells.entries()) turned(`t${i}`, q.m(sim) > 0.5, q.p, 22, 'tap', 0);
      if (game.on('dice', -4, 4)) for (const q of Z.dice.dice) { const b = bodies[q.name]; turned(q.name, Math.round((b.now?.p[0] ?? 0) / 2.4) + Math.round((b.now?.p[2] ?? 0) / 2.4), here(b), 24, 'tap', 0); }
      if (game.on('post', -4, 4)) for (const [i] of Z.post.stamps.entries()) { const b = bodies[`stamp${i}`], y = b.now?.p[1] ?? 0; b.top = Math.max(b.top ?? -1e9, y); turned(`p${i}`, y < b.top - 1.2, here(b), 24, 'stampdown', 0); }
      if (game.on('boat', 0, 0)) turned('rush', Math.floor(sim * 0.8), p, 30, 'gush', 0.05);
      if (game.on('last', 70, 0)) turned('ring', Math.floor(sim * 0.45), p, 30, 'ring', 0.2);
      if ((slow -= dt) < 0) { slow = 6 + Math.random() * 9; if (ui.live()) sound.play('breeze', 0.3 + 0.4 * Math.random()); }
      const text = SHAPE[game.form ?? 'crane']; if (text !== shown) { shown = text; gauge ??= ui.gauge?.('Shape'); gauge?.set(text); }
    },
    scenery() {},
  };
}

// The little map shows the whole crane, and how much of it has been drawn so far.
const map = (L) => { const Z = L.zones; return { whole: 7, lines: [], rounds: [[Z.leap.main.reduce((a, q) => a.map((v, i) => v + q.p[i] / Z.leap.main.length), [0, 0, 0]), 24, 'a'], [Z.dolls.ring.c, Z.dolls.ring.R, 'd']] }; };

const CSS = `[data-world=fold]{--ink:#3a2a3e;--red:#e5483c;--deep:#a32c3a;--gold:#f6c65a;--silk:#fffaf0;--teal:#2f7f9a;--shade:58 34 74;--dim:44 28 60;--drop:#f2b86a;--drop2:#a32c3a;--row:#ffe9c8;--face:"Dela Gothic One"}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=fold] #title{background:linear-gradient(to top right,rgb(var(--shade)/.93),rgb(var(--shade)/.6) 34%,rgb(var(--shade)/0) 68%)}}[data-world=fold] #title h1{letter-spacing:-.02em;font-size:clamp(42px,min(8.4vw,17vh),150px);line-height:.98}[data-world=fold] h1,[data-world=fold] #shout{-webkit-text-stroke-width:10px;-webkit-text-stroke-color:#e5483c;text-shadow:4px 6px 0 #6a2038}`;

export default {
  id: 'fold', save: 'thousandfold-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['round', 'target', 'slams', 'lead', 'dance', 'tissue'],
  look: { exposure: 1, bloom: [0.24, 0.45, 1.15], shade: { k: 0.9, tint: [0.17, 0.15, 0.32], reach: 1.9 }, grade: { lift: [0.0, 0.0, 0.01], gain: [1.025, 1.0, 0.975], rich: 0.16, punch: 0.2, edge: 0.24 }, css: CSS },
  text: TEXT,
};
