// World 6: Beeline. A plate out of an old flower book that washes itself in as you go, and a honeybee who has overdone it.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './bee/course.js';
import { Game } from './bee/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './bee/words.js';
import { materials, PAGE } from './bee/look.js';
import { buildSky } from './bee/sky.js';
import { buildStage } from './bee/dress.js';
import { clementine, buildLoot } from './bee/cast.js';
import { tune } from './bee/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n, smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const POLLEN = ['#ffd23f', '#f3ad24', '#ffea94'], JELLY = ['#fff4d0', '#f0b93a', '#e8644a'], WET = ['#8fd0e4', '#ffffff', '#5fa8cc'], GREEN = ['#8fb044', '#6f9440', '#c0cf62'], PETAL = ['#ea8fb4', '#fffaf0', '#8a70c8', '#f0573a'], WAX = ['#f0c25a', '#e4971f', '#ffe9b0'], PUFF = ['#e8e0ec', '#cfc4dc', '#ffffff'], SEEDS = ['#fffdf6', '#e9dfc0'];
const DUST = { grass: { c: GREEN, size: 0.17, glow: 1, from: 5 }, leaf: { c: ['#a3bd4f', '#dce8a0'], size: 0.15, glow: 1, from: 6 }, cloth: { c: ['#fff6e8', '#f0b0a8'], size: 0.17, glow: 1, from: 6 }, honey: { c: ['#ffca3e', '#f0a21c'], size: 0.2, glow: 1, from: 3 }, glass: { c: ['#ffffff', '#cfeee8'], size: 0.14, glow: 1, from: 7 }, soft: { c: ['#e8caa0', '#fff4e0'], size: 0.17, glow: 1, from: 6 }, water: { c: WET, size: 0.24, glow: 1, from: 3 }, metal: { c: WET, size: 0.24, glow: 1, from: 4 }, wax: { c: WAX, size: 0.16, glow: 1, from: 5 }, stone: { c: ['#e2d3b8', '#c8b8ae'], size: 0.2, glow: 1, from: 6 }, wood: { c: ['#d8b98f', '#b3937a'], size: 0.17, glow: 1, from: 6 }, silk: { c: ['#ffffff', '#d8d8ee'], size: 0.12, glow: 1, from: 6 } };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; for (const t of Object.values(T)) if (t.isTexture && t !== T.grain) t.anisotropy = 8;
  { const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float h=normalize(d).y; vec3 c=mix(vec3(.34,.38,.22),vec3(.80,.90,1.),smoothstep(-.35,.7,h)); c+=vec3(2.4,2.1,1.5)*smoothstep(.88,.95,dot(normalize(d),normalize(vec3(-.4,.8,-.35)))); gl_FragColor=vec4(c,1.); }' }), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), m); s.add(dome); build.env = pm.fromScene(s, 0.04); scene.environment = build.env.texture; pm.dispose(); dome.geometry.dispose(); m.dispose(); }
  const env = build.env, stage = buildStage(level, M, time), sky = buildSky(scene, time, stage.root); scene.add(stage.root);
  const make = clementine(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);

  const hemi = new THREE.HemisphereLight('#ffffff', '#8a9a60', 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3d0', 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); scene.add(sun, sun.target);
  const warm = new THREE.PointLight('#ffb84a', 0, 16, 1.4); scene.add(warm); // after dark the pollen on her gives a little light
  function hour(k) { sky.at(k); const { light } = sky, n = PAGE.dusk.value; sun.color.copy(light.sun); sun.intensity = light.si; hemi.color.copy(light.hemi); hemi.groundColor.copy(light.hemi).multiplyScalar(0.55); hemi.intensity = light.hi; warm.intensity = 15 * smooth((n - 0.2) / 0.6); scene.environmentIntensity = 0.4 - 0.25 * n; }

  const burst = (...a) => fx.burst(...a), near = ui.near; let thumped = 0, noted = {}, slow = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, thud = (gap = 0.15) => time.value - thumped > gap && ((thumped = time.value), true);
  const OUCH = { ant: ['ant', 'Mind the ants. They have right of way', ['#5a2a22', '#e8c07a']], spider: ['spider', 'Not today, thank you', ['#a294c4', '#ffffff']], mown: ['mown', 'Step into the hedge when it comes', GREEN], buzz: ['buzz', 'Excuse me!', POLLEN], guard: ['guard', 'She lives here! Honestly', ['#f29a2a', '#3a2420']], apple: ['apple', 'Windfall!', ['#e8553c', '#fff4d0']] };
  const spray = (p, n = 24, v = 5) => burst(p, n, WET, v, { size: 0.24, life: 0.7, glow: 1, up: 2, grav: 9 }), cheer = (e, colors, text, snd = 'fanfare') => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.2, glow: 1.2, up: 3 }); ui.cheer(text, 2200); sound.play(snd); };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') { const tag = e.body?.tag; if (tag && /^(ant|spider|lick|mower|drone|bumble|guard|apple|cap|web|pot)$/.test(tag)) return true; return false; } // these speak for themselves
    if (OUCH[e.type]) { const [snd, text, colors] = OUCH[e.type]; stage.hit(e.name); burst(e.p, 24, colors, 6, { size: 0.26, life: 0.6, glow: 1.1 }); ui.shake(e.type === 'mown' ? 0.45 : 0.2); if (live) { sound.play(snd); note(e.type, text); } }
    else if (e.type === 'lick') { stage.hit(e.name); burst(e.p, 26, ['#ef7f8c', '#ffc4c8'], 6, { size: 0.26, life: 0.6, glow: 1.1 }); ui.shake(0.25); if (live) { sound.play('lick'); note('lick', 'Too much pollen, too little fly'); } }
    else if (e.type === 'cell') { burst([e.p[0], e.p[1] - 0.3, e.p[2]], 5, WAX, 2.4, { size: 0.18, life: 0.5, glow: 1 }); if (live && thud(0.05)) sound.play('cell'); if (live && e.tag?.startsWith('cell')) note('cell', 'Keep moving! The floor will not wait'); }
    else if (e.type === 'step') { if (e.tag === 'lily') spray(e.p, 10, 3); else burst(e.p, 7, e.tag === 'brown' ? ['#b9743a', '#d99a44'] : e.tag === 'seed' ? SEEDS : e.tag === 'snail' ? ['#e8caa0'] : GREEN, 2.6, { size: 0.18, life: 0.5, glow: 1 }); if (live) { sound.play('step'); if (e.tag === 'brown') note('brown', 'That one is not going to hold'); if (e.tag === 'snail') note('snail', 'Up the shell, and hold tight'); if (e.tag === 'seed') note('seed', 'Keep to the middle'); } }
    else if (e.type === 'bell') { stage.hit(`bell${e.i}`); burst(e.p, 16, ['#a9bcf0', '#5a72c4', '#ffffff'], 4, { size: 0.22, life: 0.7, glow: 1.1 }); if (live) sound.play('bell', e.n); }
    else if (e.type === 'boing') { burst([e.p[0], e.p[1] - 0.3, e.p[2]], 20, ['#fff6e4', '#ee6a46'], 5, { size: 0.24, life: 0.6, glow: 1 }); if (live) sound.play('boing'); }
    else if (e.type === 'prick') { burst(e.p, 18, ['#a9c878', '#fff6dc'], 5, { size: 0.2, life: 0.5, glow: 1 }); ui.shake(0.15); if (live) { sound.play('prick'); note('prick', 'Cactus'); } }
    else if (e.type === 'twang') { if (live && thud(0.12)) sound.play('twang', clamp((e.speed ?? 3) / 8, 0.2, 1)); }
    else if (e.type === 'drip') { spray([e.p[0], e.p[1] + 0.2, e.p[2]], e.hit ? 34 : 10, e.hit ? 7 : 4); if (e.hit) ui.shake(0.15); if (live) { if (e.hit) { sound.play('soaked'); note('drip', 'Watch for the rings on the log'); } else { const k = near(e.p, 26); if (k > 0.05) sound.play('drip', k); } } }
    else if (e.type === 'spray') { spray(e.p, 30, 6); if (live) { sound.play('spray'); if (e.fresh) note('spray', 'Go round with it, not against it'); } }
    else if (!live) return false;
    else if (e.type === 'rung') cheer(e, [...PETAL, '#a9bcf0'], 'Ding-dong!'); else if (e.type === 'dry') cheer(e, [...WET, ...GREEN], 'Dry as a bone!'); else if (e.type === 'dizzy') cheer(e, [...GREEN, ...PETAL], 'All potted out!');
    else if (e.type === 'shave') { if (e.fresh) cheer(e, GREEN, 'Close shave!'); else burst(e.p, 30, GREEN, 6, { size: 0.2, life: 0.8, glow: 1, up: 2 }); }
    else if (e.type === 'hump') cheer(e, [...GREEN, ...POLLEN], 'Over the hump!'); else if (e.type === 'floor') cheer(e, [...WAX, ...POLLEN], 'Brought the house down!');
    else return false;
    return true;
  }

  const Z = level.zones, was = {}, turned = (id, n, p, reach, name, k0 = 0.2) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, k0 + (1 - k0) * k); } was[id] = n; };
  let lastHour = '', gauge = null, motor = 0;
  const clock = (k) => { const m = Math.round((6.5 + 13.6 * k) * 4) * 15, h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }; // she set out at half past six; the hive shuts a little after eight
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 10.5, up: 1.2, look: 1.6 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: POLLEN, gold: JELLY, party: [...POLLEN, ...PETAL, ...GREEN], boost: ['#ffd23f', '#ffffff', '#f3ad24'], flag: ['#f0a52a', '#8fb044'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.stone,
    clear() { stage.clear(); noted = {}; }, dispose() { env.dispose(); sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p); warm.position.set(ballPos.x, ballPos.y + 2, ballPos.z);
      if (paused) return; ghost.update(dt, t, pose, game.ball.p);
      if (game.on('spray', -4, 4)) for (const [i, q] of Z.spray.lawns.entries()) turned(`w${i}`, Math.floor(sim * 3.2), q.c, 22, 'tick', 0);
      if (game.on('snail', -2, 8)) for (let i = 0; i < 3; i++) turned(`s${i}`, Math.floor(sim * 1.1 + i * 0.3), Z.snail.F.pos(i, sim), 16, 'hush', 0);
      if (game.on('glass', -3, 4)) for (const [k, q] of [Z.glass.A, Z.glass.B].entries()) { const s = clamp(game.at - Z.glass.a - (k ? Z.glass.b - Z.glass.a - q.L : 6), 0, q.L); if (s > 0 && s < q.L) for (const [j, F] of q.Fs.entries()) { const w = clamp(s, F.from, F.to); turned(`v${k}${j}`, F.left(w, sim) > 0.02, game.ball.p, 14, 'shutter', 0.1); } }
      if (game.on('pond', -4, 4)) for (const [i, q] of Z.pond.frogs.entries()) turned(`f${i}`, q.out(sim) > 0.06, q.p, 22, 'croak', 0);
      if (game.on('mow', -10, 6)) { let k = 0; for (const [i, m] of Z.mow.mowers.entries()) if (!m.gone(sim)) k = Math.max(k, near(level.bodies.find((b) => b.name === `mower${i}`).pose(sim).p, 46)); if ((motor -= dt) < 0) { motor = 0.13; if (k > 0.03 && ui.live()) sound.play('motor', k); } }
      if (game.on('smoke', -4, 4)) for (const [i, q] of Z.smoke.puffs.entries()) turned(`p${i}`, mod(sim + q.off, q.P) < q.on, q.p, 24, 'hush', 0);
      if (game.on('hive', 0, 6)) for (const [i, q] of Z.hive.doors.entries()) turned(`d${i}`, q.gap(sim) < 2, game.ball.p, 40, 'wax', 0.1);
      if ((slow -= dt) < 0) { slow = 5 + Math.random() * 9; if (ui.live() && PAGE.damp.value < 0.4) sound.play(PAGE.dusk.value > 0.5 ? 'cricket' : 'bird', 0.3 + 0.6 * Math.random()); }
      const now = clock(game.at / level.length); if (now !== lastHour) { lastHour = now; gauge ??= ui.gauge?.('Garden time'); gauge?.set(now); }
    },
    scenery(t) { sky.update(t, camera); },
  };
}

// What the little map shows besides the road itself.
const map = (L) => { const Z = L.zones; return { lines: [], rounds: [[Z.sun.c, 6.6, 'd'], ...Z.spray.lawns.map((q) => [q.c, q.R, 'a']), [Z.web.A.c, Z.web.A.R, 'n'], [Z.web.B.c, Z.web.B.R, 'n'], ...Z.glass.pots.map((q) => [q.c, 3.7, 'd']), [Z.can.brim, Z.can.R, 'd'], [Z.can.pad, 6, 'a'], ...Z.pond.spots.map((p) => [p, 2.4, 'n']), ...Z.rain.tops.map((p) => [p, 2.4, 'd']), [Z.apple.c, 3, 'd'], [Z.hive.c, 8, 'a']] }; };

const CSS = `[data-world=bee]{--ink:#3a2f3a;--red:#b8442e;--deep:#3f5426;--gold:#f0a52a;--silk:#fbf3df;--teal:#5f7f34;--shade:44 62 36;--dim:46 38 34;--drop:#7f9a3e;--drop2:#3f5426;--row:#eef0cf;--face:"Fondamento"}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=bee] #title{background:linear-gradient(to top right,rgb(var(--shade)/.95),rgb(var(--shade)/.72) 34%,rgb(var(--shade)/0) 68%)}}[data-world=bee] h1{letter-spacing:-.02em}[data-world=bee] h1,[data-world=bee] #shout{-webkit-text-stroke-width:9px;-webkit-text-stroke-color:#3a2f3a;text-shadow:0 5px 0 #6b3f20}`;

export default {
  id: 'bee', save: 'beeline-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['rung', 'dry', 'dizzy', 'shave', 'hump', 'floor'],
  look: { exposure: 1, bloom: [0.2, 0.45, 1.35], shade: { k: 0.75, tint: [0.13, 0.17, 0.15] }, grade: { lift: [0.0, 0.0, 0.0], gain: [1.02, 1.0, 0.965], rich: 0.2, punch: 0.22, edge: 0.22 }, css: CSS },
  text: TEXT,
};
