// World 12: Full Tilt. A dust bunny on roller skates plays one ball on a pinball machine that goes for scrap in the morning, and every lamp she passes comes back on.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel, BEAT, LETTERS } from './tilt/course.js';
import { Game } from './tilt/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './tilt/words.js';
import { materials } from './tilt/look.js';
import { buildSky } from './tilt/sky.js';
import { buildStage } from './tilt/dress.js';
import { moxie, buildLoot, BULBS } from './tilt/cast.js';
import { tune } from './tilt/tunes.js';
import { magnetAt, nudgeSoon } from '../flows.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), num = (name) => +(name?.match(/\d+/)?.[0] ?? 0);
const GOLDS = ['#ffcf4a', '#fff4b8', '#ffa82a'], PARTY = ['#ff4a3a', '#ff9a1a', '#ffe04a', '#3ae0c0', '#4ab0ff', '#ff5aa8'], SPARKS = ['#fff2a8', '#ffffff', '#8ad8ff'], STEEL = ['#ffffff', '#c8d8ff', '#fff0c8'], RED = ['#ff4a3a', '#ffb09a', '#ffe0c8'], BLUE = ['#6ac0ff', '#ffffff', '#3a7aff'], FLUFF = ['#e8e0ff', '#ffffff', '#c0b4e8'];
const DUST = { wood: { c: FLUFF, size: 0.12, glow: 0.9, from: 7 }, metal: { c: ['#ffffff', '#ffe0a0'], size: 0.1, glow: 1.2, from: 8 }, wire: { c: SPARKS, size: 0.1, glow: 1.6, from: 5 }, baize: { c: ['#8ae0b0', '#e8ffe8'], size: 0.12, glow: 0.8, from: 6 }, ply: { c: ['#e8d8c8', '#c8b0a0'], size: 0.15, glow: 0.7, from: 3 }, chime: { c: GOLDS, size: 0.12, glow: 1.5, from: 1 }, reel: { c: ['#fff4d8', '#ffd0a0'], size: 0.11, glow: 0.9, from: 5 } };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; void renderer;
  const stage = buildStage(level, M, time), sky = buildSky(level, stage.root, M); scene.add(stage.root);
  const make = moxie(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);
  // One strip light on the ceiling, whose only job is to say what stands in the shade: the colours come from the lamps in the table.
  const sun = new THREE.DirectionalLight('#ffffff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 40, far: 130 }); scene.add(sun, sun.target); scene.background = sky.fog;
  const hour = (k) => sky.at(k * level.length), Z = level.zones, KEYS = level.checkpoints.map((c) => c.s ?? 0); void KEYS;

  const burst = (...a) => fx.burst(...a), near = ui.near; let noted = {}, heard = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, first = (gap = 0.1) => time.value - heard > gap && ((heard = time.value), true), low = (p, y = 0.4) => [p[0], p[1] - y, p[2]];
  const cheer = (e, colors, text) => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.3, glow: 1.8, up: 3 }); ui.cheer(text, 2200); sound.play('fanfare'); };
  const FEATS = { skill: [GOLDS, 'Skill shot!'], spelled: [PARTY, 'F-U-L-L T-I-L-T!'], swept: [PARTY, 'All targets down!'], spun: [BLUE, 'Not one spinner!'], steady: [GOLDS, 'Steady hands!'], bumped: [RED, 'All six bumpers!'] };
  // What hits her, how it sounds, how hard, what flies about, and what to say the first time.
  const BUMP = { clink: ['clink', 0.25, STEEL, 'Loose change. It rolls to and fro: go behind it'], bump: ['bump', 0.4, PARTY, 'It throws you off harder than you came'], twang: ['twang', 0.3, RED, 'Rubber. Keep to the other side'], whirr: ['whirr', 0.4, STEEL, 'It hangs still between two spins. That is when to go'], ping: ['ping', 0.08, GOLDS, null], clunk: ['clunk', 0.4, RED, 'Wait for a notch, and through'], thunk: ['thunk', 0.5, GOLDS, 'A red lamp comes on before it fires'], clack: ['clack', 0.4, STEEL, null], bong: ['bong', 0.7, SPARKS, null], tap: ['tap', 0.1, STEEL, null] };
  const RIDE = { ratchet: ['ratchet', 'The arrows say which way each reel will turn'], bar: ['bar', null], plate: ['plate', 'It lifts. Do not be the last one on'] };
  // True when an event has been dealt with here.
  function handle(e, live) {
    stage.hit(e, game.world.t, time.value);
    if (e.type === 'hit') return !!(e.body?.tag && /^(coin|popper|sling|spinner|nail|cam|solenoid|steel|bob|flipper|liftramp|steelball|target|plunger)$/.test(e.body.tag)); // these speak for themselves
    const say = (k, ...a) => { if (live && first()) sound.play(k, ...a); };
    if (BUMP[e.type]) { const [snd, k, colors, text] = BUMP[e.type]; burst(e.p, e.type === 'ping' ? 6 : 24, colors, e.type === 'ping' ? 3 : 7, { size: 0.22, life: 0.6, glow: 1.6 }); ui.shake(k); if (live) { if (e.type === 'ping') sound.play('ping', e.i); else say(snd); if (e.tag === 'steelball') note('steelball', 'There are five of them, and they are heavier than you'); else if (e.tag === 'steel') note('steel', 'One out, one in. Go under whichever is up'); else if (text) note(e.type, text); } }
    else if (e.type === 'load') { if (live) { if (e.tag === 'plunger') { sound.play('plunger'); ui.cheer('Hold tight…', 1500); } else if (e.tag === 'vuk') { sound.play('coil', 1); ui.cheer('Going up…', 900); } else if (e.tag === 'saucer') { sound.play('saucer'); note('saucer', 'It will throw you wherever the arrow is pointing when it goes off'); } } }
    else if (e.type === 'launch') { const k = { plunger: [80, 14, 0.9, 'shoot'], bat: [40, 9, 0.6, 'bat'], vuk: [90, 13, 0.9, 'vuk'], saucer: [50, 9, 0.5, 'eject'], hatch: [20, 4, 0.1, 'hatch'] }[e.tag]; if (k) { burst(low(e.p), k[0], e.tag === 'hatch' ? FLUFF : PARTY, k[1], { size: 0.26, life: 0.9, glow: 1.8, up: 2 }); ui.shake(k[2]); if (live) { sound.play(k[3]); if (e.tag === 'plunger') ui.cheer('And she’s off!', 1100); if (e.tag === 'bat' && e.name.startsWith('wrong')) { sound.play('back'); ui.toast('Wrong bat. Round again'); } if (e.tag === 'hatch') ui.cheer('Down we go…', 1100); } } }
    else if (e.type === 'touchdown') { burst(low(e.p), 40, e.tag === 'hatch' ? FLUFF : STEEL, 6, { size: 0.24, life: 0.8, glow: 1, up: 1.5 }); ui.shake(0.3); if (live) sound.play('plump'); }
    else if (e.type === 'letter') { burst(low(e.p), 44, GOLDS, 6, { size: 0.24, life: 1, glow: 2, up: 3 }); if (live) { sound.play('letter', e.n - 1); ui.cheer(LETTERS.split('').map((c, i) => (i === 4 ? ' ' : '') + ((game.letters >> i) & 1 ? c : '·')).join(''), 1300); note('letter', 'Eight stars, eight letters. Roll over them all'); } }
    else if (e.type === 'lane') { burst(low(e.p), e.good ? 50 : 10, e.good ? GOLDS : BLUE, e.good ? 7 : 3, { size: 0.2, life: 0.8, glow: 1.6, up: 2 }); if (live) { sound.play('lane', e.i); if (!e.good) ui.toast('Not the lit one'); } }
    else if (e.type === 'target') { burst(e.p, 24, RED, 6, { size: 0.22, life: 0.6, glow: 1.5 }); ui.shake(0.25); if (live) { sound.play('target', e.left); if (e.left) note('target', 'It goes down, and stays down for a while'); } }
    else if (e.type === 'bank') { burst(e.p, 60, PARTY, 9, { size: 0.26, life: 1, glow: 1.8, up: 3 }); if (live) { sound.play('bank'); ui.cheer('Bank down!', 1100); } }
    else if (e.type === 'visit') { if (live && e.n > 1 && e.n < 6) ui.cheer(`${e.n} bumpers`, 700); }
    else if (e.type === 'tilt') { burst(e.p, 60, SPARKS, 10, { size: 0.24, life: 0.8, glow: 2.4 }); ui.shake(1); if (live) { sound.play('tilt'); ui.cheer('TILT', 2000); } }
    else if (e.type === 'spoilt') { if (live) sound.play('spoilt'); }
    else if (e.type === 'magnet') { burst(low(e.p, -0.2), 16, BLUE, 3, { size: 0.2, life: 0.6, glow: 1.8, up: 1 }); say('magnet'); if (live) note('magnet', 'Each has a hole in the middle. Pass while it is off'); }
    else if (e.type === 'nudge') { ui.shake(0.9); burst(low(e.p), 16, FLUFF, 4, { size: 0.24, life: 0.8, glow: 0.8, up: 2 }); if (live) { sound.play('nudge'); note('nudge', 'Somebody is leaning on the machine. The arrows show which way it will jump'); } }
    else if (RIDE[e.type]) { const [snd, text] = RIDE[e.type]; burst(low(e.p), 8, e.type === 'bar' ? GOLDS : STEEL, 2.4, { size: 0.16, life: 0.6, glow: 1.4, up: e.type === 'bar' ? 1.5 : 0 }); say(snd, num(e.name)); if (live && text) note(e.type, text); }
    else if (e.type === 'fall') { if (live && e.why === 'astray') ui.toast('Off the lit path. Back you go'); return false; }
    else if (!live) return false;
    else if (e.type === 'feat') cheer(e, ...FEATS[e.what]);
    else return false;
    return true;
  }

  const was = {}, turned = (id, n, p, reach, name, arg) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, arg ?? k); } was[id] = n; }, on = (id) => game.on(id, -6, 6); let shown = '', gauge = null;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 4.1, up: -0.3, look: 0.9 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: BULBS, gold: GOLDS, party: PARTY, boost: ['#ff9a1a', '#ffffff', '#ff5aa8'], flag: ['#ffd24a', '#6ad8ff'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.wood,
    clear() { stage.clear(); noted = {}; }, dispose() { sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      sky.update(t, dt, camera.position, game.score ?? 0); stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p, camera.position); if (paused) return; ghost.update(dt, t, pose, game.ball.p); const { p } = game.ball;
      if (on('hood')) { for (const q of Z.hood.cams) turned(`cam${q.i}`, Math.floor((sim + q.off) / (q.P / 2)), q.p, 30, 'cam'); for (const q of Z.hood.coils) turned(`coil${q.i}`, q.clear(sim, 0.02) ? 0 : 1, onPathOf(q), 26, 'coil'); }
      if (on('cradle')) for (const q of Z.cradle.list) turned(`tock${q.i}`, Math.floor((sim + q.off) / (q.P / 2)), q.pivot(2), 34, 'tock'); if (on('roll')) for (const q of Z.roll.list) turned(`turn${q.i}`, Math.floor((sim + q.off) / q.P), q.p, 24, 'turn'); if (on('wire')) turned('lift', Math.floor((sim + Z.wire.lift.off) / Z.wire.lift.P * 2), Z.wire.lift.b, 26, 'lift');
      if (on('magnet')) for (const q of Z.magnet.list) turned(`mag${q.i}`, magnetAt(q, sim) > 0.05 ? 1 : 0, q.p, 16, 'magnet'); if (game.on('tilt')) turned('warn', nudgeSoon(Z.tilt.nudge, sim).k > 0 ? 1 : 0, p, 30, 'warn');
      const text = LETTERS.split('').map((c, i) => (i === 4 ? ' ' : '') + ((game.letters >> i) & 1 ? c : '·')).join(''); if (text !== shown) { shown = text; gauge ??= ui.gauge?.('Lit'); gauge?.set(text); }
    },
    scenery() {},
  };
}
const onPathOf = (q) => q.body?.home ?? q.p ?? [0, 0, 0];

// The map is the table, as whoever is playing it sees it: head at the top, two bats at the bottom, and the way she goes drawn on.
const map = () => ({ whole: 15, box: [-232, -500, 66, 84], lines: [], rounds: [], figure: `<rect class="head" x="-219" y="-488" width="273" height="92" rx="12"/><rect class="glass" x="-203" y="-476" width="241" height="68" rx="6"/><path class="deck" d="M-219-392h273V70h-273z"/><path class="arch" d="M-203-250A120 120 0 0 1 38-250V54H-203z"/>${[[-37, -58, 15], [-13, -92, 13], [-37, -128, 15], [-106, -186, 14], [-83, -218, 13], [-107, -250, 14]].map(([x, z, r]) => `<circle class="pop" cx="${x}" cy="${z}" r="${r}"/>`).join('')}<path class="bats" d="M-122 22l26 14M-54 22l-26 14"/>` });

const CSS = `[data-world=tilt]{--ink:#24104a;--red:#e0246e;--deep:#5a1490;--gold:#ffc53a;--silk:#fff4e2;--teal:#0e8a94;--shade:44 12 84;--dim:24 6 48;--drop:#ff8a3a;--drop2:#a01478;--row:#ffe4c4;--face:"Shrikhand"}
[data-world=tilt] #map.whole svg{width:min(118px,19vw)}[data-world=tilt] #map .figure rect,[data-world=tilt] #map .figure path,[data-world=tilt] #map .figure circle{stroke:none}[data-world=tilt] #map .figure .head{fill:#e0246e}[data-world=tilt] #map .figure .glass{fill:#ffb63a}[data-world=tilt] #map .figure .deck{fill:#5a2ab0}[data-world=tilt] #map .figure .arch{fill:#3a1c86}[data-world=tilt] #map .figure .pop{fill:#f0801e}[data-world=tilt] #map .figure .bats{fill:none;stroke:#fff4e2;stroke-width:11;stroke-linecap:round}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=tilt] #title{background:linear-gradient(to top right,rgb(var(--shade)/.92),rgb(var(--shade)/.6) 34%,rgb(var(--shade)/0) 68%)}}[data-world=tilt] #title h1{letter-spacing:0;font-size:clamp(46px,min(10vw,20vh),172px);line-height:.95}[data-world=tilt] h1,[data-world=tilt] #shout{-webkit-text-stroke-width:9px;-webkit-text-stroke-color:#c01e78;text-shadow:3px 6px 0 #2a0c58}`;

export default {
  id: 'tilt', save: 'full-tilt-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['skill', 'spelled', 'swept', 'spun', 'steady', 'bumped'],
  look: { exposure: 1, bloom: [0.34, 0.55, 1.05], shade: { k: 0.85, tint: [0.12, 0.02, 0.18] }, grade: { lift: [0.012, 0.0, 0.028], gain: [1.03, 1.0, 0.96], rich: 0.06, punch: 0.14 }, css: CSS },
  text: TEXT,
};
void BEAT;
