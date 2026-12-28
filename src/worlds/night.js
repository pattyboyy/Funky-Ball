// World 7: The Night Shift. The ball is the sun. It goes down behind the pyramids, is rolled through twelve hours of underworld by a beetle, and is the only real light there.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './night/course.js';
import { Game, hourAt } from './night/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './night/words.js';
import { materials, SUN } from './night/look.js';
import { buildSky, SKY, LAND } from './night/sky.js';
import { buildStage } from './night/dress.js';
import { dunstan, buildLoot } from './night/cast.js';
import { tune } from './night/tunes.js';
import { buildGhost } from '../actors.js';
import { waveAt, waveSoon } from '../flows.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n;
const LIGHTS = ['#ffcf4a', '#ff9a2a', '#fff0b0'], GOLDS = ['#ffd23f', '#1f6fe0', '#fff6dc'], SANDS = ['#e8b872', '#c98f4c', '#ffdf9a'], STONES = ['#b98a5a', '#8a6a58', '#dcb988'], WET = ['#4f9fd0', '#d8f0ff', '#1f5f9a'], EMBERS = ['#ff7a1a', '#ffd23f', '#c8301a'], CLOTH = ['#fbf3df', '#e2d0a8'];
const DUST = { stone: { c: STONES, size: 0.18, glow: 0.8, from: 6 }, sand: { c: SANDS, size: 0.2, glow: 1, from: 3.5 }, wood: { c: ['#a8783f', '#d8b070'], size: 0.15, glow: 0.8, from: 6 }, cloth: { c: CLOTH, size: 0.16, glow: 0.9, from: 6 }, glass: { c: LIGHTS, size: 0.14, glow: 1.4, from: 6 }, metal: { c: LIGHTS, size: 0.13, glow: 1.6, from: 7 } };
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  SUN.nightTime = SKY.nightTime = time; const M = materials(), T = M.T; for (const t of Object.values(T)) if (t.isTexture && t !== T.grain) t.anisotropy = 8;
  { const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.07,.045,.09),vec3(.10,.14,.34),smoothstep(-.3,.7,n.y)); c+=vec3(1.9,1.05,.38)*smoothstep(.72,.95,dot(n,normalize(vec3(.2,.35,-.9)))); c+=vec3(.5,.65,1.2)*smoothstep(.90,.96,dot(n,normalize(vec3(-.5,.8,.3)))); gl_FragColor=vec4(c,1.); }' }), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), m); s.add(dome); build.env = pm.fromScene(s, 0.04); scene.environment = build.env.texture; pm.dispose(); dome.geometry.dispose(); m.dispose(); }
  const env = build.env, stage = buildStage(level, M, time), sky = buildSky(scene, time, stage.root, T); scene.add(stage.root);
  const make = dunstan(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);

  const hemi = new THREE.HemisphereLight('#ffffff', '#403050', 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#8fa8ff', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 150 }); scene.add(sun, sun.target);
  function hour(k) { sky.at(k); const { light } = sky; sun.color.copy(light.moon); sun.intensity = light.si; hemi.color.copy(light.hemi); hemi.groundColor.copy(light.hemi).multiplyScalar(0.5); hemi.intensity = light.hi; scene.environmentIntensity = 0.22 + 0.4 * (1 - SKY.under.value); }

  const burst = (...a) => fx.burst(...a), near = ui.near; let noted = {}, thumped = 0, slow = 0, glow = 1, flare = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, thud = (gap = 0.15) => time.value - thumped > gap && ((thumped = time.value), true);
  const cheer = (e, colors, text) => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.2, glow: 1.6, up: 3 }); ui.cheer(text, 2200); sound.play('fanfare'); flare = 1; };
  const BUMP = { thud: ['thud', 0.3, STONES, null], hiss: ['hiss', 0.25, ['#3f9a5a', '#d8d060'], 'She is only stretching her legs. If she had any'], tock: ['tock', 0.15, ['#2f6fd0', '#d8502a', '#ffcf4a'], 'It was not your move'], slap: ['slap', 0.15, ['#d8b070', '#1f4aa0', '#c8452a'], 'Wait for the gap in the queue'], spike: ['spike', 0.2, ['#d8d4e8', '#ffcf4a'], 'Cross while they are down'], flap: ['flap', 0.2, GOLDS, null], crash: ['crash', 0.5, STONES, null] };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') return !!(e.body?.tag && /^(haul|drum|coil|pawn|walker|spike|wing|boulder)$/.test(e.body.tag)); // these speak for themselves
    if (BUMP[e.type]) { const [snd, k, colors, text] = BUMP[e.type]; burst(e.p, 22, colors, 5.5, { size: 0.24, life: 0.6, glow: 1.1 }); ui.shake(k); if (live) { sound.play(snd); if (text) note(e.type, text); } }
    else if (e.type === 'lamp') { burst([e.p[0], e.p[1] + (e.group === 'hall8' ? 1.4 : 1.9), e.p[2]], 26, EMBERS, 4, { size: 0.26, life: 0.8, glow: 2, up: 3 }); if (live) sound.play('lamp', e.group === 'hall8' ? 1 : 0.6); }
    else if (e.type === 'eight') { if (live) { sound.play('eight', e.n); ui.toast(`${e.n} of 8 braziers`); } }
    else if (e.type === 'plate') { burst([e.p[0], e.p[1] + 0.3, e.p[2]], 18, e.kind === 'trap' || e.kind === 'boulder' ? ['#c8452a', '#e8b872'] : GOLDS, 3.4, { size: 0.2, life: 0.6, glow: 1.4 }); if (live) { sound.play('plate'); if (e.kind === 'door') { sound.play('door'); note('door', 'The Eye opens the door. Not for long'); } else if (e.kind === 'trap') { sound.play('stone'); note('trap', 'That one was the wrong one!'); } else if (e.kind === 'boulder') { sound.play('loose'); ui.shake(0.5); ui.toast('RUN! Or hide in a corner'); } else if (e.kind === 'wrap') { sound.play('unroll'); note('wrap', 'After that bandage!'); } } }
    else if (e.type === 'pour') { burst(e.p, 60, SANDS, 4, { size: 0.24, life: 1, glow: 1, up: 2 }); if (live) { sound.play('pour'); note('pour', 'Here comes the sand. Up you go'); } }
    else if (e.type === 'mire') { burst(e.p, 24, SANDS, 3.4, { size: 0.24, life: 0.7, glow: 0.9 }); if (live) { sound.play('mire'); note('mire', 'Roll out before it swallows you!'); } }
    else if (e.type === 'pan') { burst([e.p[0], e.p[1] - 0.3, e.p[2]], 14, LIGHTS, 3, { size: 0.2, life: 0.6, glow: 1.5 }); if (live) { sound.play('pan'); note('pan', 'As one side sinks, the other rises. Do not dawdle'); } }
    else if (e.type === 'aboard') { burst([e.p[0], e.p[1] - 0.4, e.p[2]], 20, WET, 4, { size: 0.24, life: 0.7, glow: 1, up: 2 }); if (live) { sound.play('aboard'); note('boat', 'Lean forward and she goes. Go round the gates'); } }
    else if (e.type === 'ashore') { if (live) sound.play('ashore'); }
    else if (e.type === 'breath') { if (live) { sound.play('breath'); note('breath', 'She is breathing in. Get behind something!'); } }
    else if (e.type === 'phew') { burst(e.p, 20, ['#8a7a88', '#ffb060'], 3, { size: 0.3, life: 0.8, glow: 0.7, up: 1 }); if (live) { sound.play('phew'); note('phew', 'Phew. Now go!'); } }
    else if (e.type === 'scorch') { burst(e.p, 60, EMBERS, 8, { size: 0.32, life: 0.8, glow: 2, up: 3 }); ui.shake(0.5); if (live) { sound.play('scorch'); note('scorch', 'Even the sun can be overdone'); } }
    else if (e.type === 'square') { if (live && thud(0.1)) sound.play('square'); }
    else if (e.type === 'house') { burst(e.p, 40, GOLDS, 5, { size: 0.24, life: 1, glow: 1.8, up: 3 }); if (live) { sound.play('house', e.n); ui.toast(`Good house ${e.n} of 5`); } }
    else if (e.type === 'ape') { burst([e.p[0], e.p[1] + 1.5, e.p[2]], 24, ['#ffcf4a', '#ff8f6a', '#ffffff'], 4, { size: 0.22, life: 0.9, glow: 1.2, up: 3 }); if (live) sound.play('ape', e.n); }
    else if (e.type === 'fall' && e.why === 'mire') { burst([game.ball.p[0], game.ball.p[1] + 1.6, game.ball.p[2]], 60, SANDS, 5, { size: 0.3, life: 1, glow: 1 }); if (live) sound.play('mire'); return false; }
    else if (e.type === 'fall' && e.why === 'flat') { burst([game.ball.p[0], game.ball.p[1], game.ball.p[2]], 80, LIGHTS, 9, { size: 0.3, life: 1, glow: 2 }); ui.shake(0.8); if (live) sound.play('flat'); return false; }
    else if (!live) return false;
    else if (e.type === 'alight') cheer(e, EMBERS, 'Hall aglow!'); else if (e.type === 'feather') cheer(e, ['#ffffff', ...GOLDS], 'Light-hearted!'); else if (e.type === 'outrun') cheer(e, STONES, 'Outrun!');
    else if (e.type === 'nose') { if (e.fresh) cheer(e, ['#4fb870', ...LIGHTS], 'Under her nose!'); else { burst(e.p, 24, LIGHTS, 5, { size: 0.2, life: 0.6, glow: 1.6 }); sound.play('nose'); } }
    else if (e.type === 'lucky') cheer(e, GOLDS, 'Five good houses!'); else if (e.type === 'chorus') cheer(e, ['#ff8f6a', ...GOLDS], 'Everybody up!');
    else return false;
    return true;
  }

  const Z = level.zones, was = {}, turned = (id, n, p, reach, name, k0 = 0.2) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, k0 + (1 - k0) * k); } was[id] = n; }, bodies = Object.fromEntries(level.bodies.map((b) => [b.name, b]));
  let shown = 0, gauge = null, beat = 0;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 11.5, up: 1.6, look: 2.4 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: LIGHTS, gold: GOLDS, party: [...LIGHTS, '#2aa79a', '#1f6fe0', '#ff8f6a'], boost: ['#ffd23f', '#ffffff', '#ff9a2a'], flag: ['#ffc83c', '#39c9b8'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.stone,
    clear() { stage.clear(); noted = {}; }, dispose() { env.dispose(); sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p);
      // the sun burns brighter the faster it goes, gutters when it falls, and flares when something goes right
      const v = game.ball.v, speed = Math.hypot(v[0], v[1], v[2]); flare = Math.max(0, flare - dt * 0.7); const want = game.state === 'fall' ? 0.25 : game.state === 'goal' ? 1.9 : 0.94 + 0.2 * clamp((speed - 7) / 14, 0, 1) + 0.5 * flare; glow += (want - glow) * Math.min(1, dt * (game.state === 'fall' ? 2.4 : 3.5)); sky.shine(glow * (1 + 0.02 * Math.sin(t * 9) + 0.015 * Math.sin(t * 23)));
      if (paused) return; ghost.update(dt, t, pose, game.ball.p);
      if (game.on('plates', -2, 2)) for (const [i, d] of Z.plates.pikes.entries()) turned(`s${i}`, d.up(sim) > 0.5, d.p, 18, 'spike', 0);
      if (game.on('plates', -2, 4)) for (let i = 0; i < 3; i++) { const b = bodies[`door${i}`]; if (b?.now) turned(`d${i}`, b.now.p[1] > (b.home?.[1] ?? b.p[1]) + 0.5, b.now.p, 30, 'door', 0.2); }
      if (game.on('boulder', -2, 4)) { const s = Z.boulder.ball.at(sim); if (s !== null && (beat -= dt) < 0) { beat = 0.17; const k = near(level.bodies.find((b) => b.name === 'rock').pose(sim).p, 40); if (k > 0.03 && ui.live()) sound.play('rumble', k); ui.shake(0.12 * k); } }
      if (game.on('hall', -2, 2)) for (const [i, d] of Z.hall.drums.entries()) turned(`h${i}`, Math.sign(d.x(sim + 0.05) - d.x(sim)), game.ball.p, 30, 'rumble', 0.1);
      if (game.on('boat', -2, 2)) { const s = Math.floor((bodies.barge.run?.s ?? 0) / 2.8); turned('oar', s, game.ball.p, 30, 'lap', 0.4); }
      if (game.on('snake', -6, 4)) for (let c = 0; c < 2; c++) turned(`n${c}`, Math.floor(Z.snake.S.head(c, sim) / 7), Z.snake.S.at(Z.snake.S.head(c, sim)), 26, 'hiss', 0);
      if (game.on('fire', -6, 4)) { const f = waveAt(Z.fire.W, sim); turned('blaze', f !== null, game.ball.p, 60, 'blaze', 0.3); if (f !== null) ui.shake(0.05); void waveSoon; }
      if (game.on('senet', -2, 2)) for (const [i, f] of Z.senet.foe.entries()) { const a = f.at(sim); if (!a.under) turned(`p${i}`, a.f > 0, a.p, 16, 'tock', 0); }
      if (game.on('frieze', -2, 2)) turned('march', Math.floor(sim * 2.4), game.ball.p, 30, 'step', 0.3);
      if (game.on('wheel', -4, 2)) for (const [i, N] of Z.wheel.wheels.entries()) turned(`w${i}`, Math.floor((mod(N.ang(0, sim), Math.PI * 2) / (Math.PI * 2)) * N.n * 2), N.c, 26, 'creak', 0.1);
      if (game.on('glass', 1, 0)) turned('sand', Math.floor(sim * 5), game.ball.p, 20, 'trickle', 0.2);
      if ((slow -= dt) < 0) { slow = 4 + Math.random() * 8; if (ui.live()) { if (SKY.under.value > 0.5) sound.play('drip', 0.5 + Math.random()); else sound.play(game.at > Z.dawn.a - 20 ? 'lark' : 'owl', 0.4 + 0.5 * Math.random()); } }
      const h = hourAt(game.at, level.length); if (h !== shown) { shown = h; gauge ??= ui.gauge?.('Hour of the night'); gauge?.set(NUMERALS[h - 1]); }
    },
    scenery(t, ballPos) { const b = ballPos ?? { x: game.ball.p[0], y: game.ball.p[1], z: game.ball.p[2] }; sky.update(t, camera, b, LAND.on.value ? -60 : Math.min(b.y - 17, camera.position.y - 14)); sky.water.visible = !LAND.on.value; },
  };
}

// What the little map shows besides the road itself.
const map = (L) => { const Z = L.zones; return { lines: [], rounds: [...Z.hall.posts.filter((_, i) => i % 2 === 0).map((q) => [q.p, 1.6, 'd']), ...Z.scales.pairs.flatMap((q) => q.spots.map((p) => [p, 2.2, 'n'])), ...Z.senet.lucky.map((q) => [q.p, 2, 'n']), ...Z.light.isles.map((q) => [q.p, 3, 'a']), ...Z.wheel.wheels.map((q) => [q.c, q.R, 'd']), [Z.glass.c, Z.glass.R, 'a']] }; };

const CSS = `[data-world=night]{--ink:#241a30;--red:#1f4aa0;--deep:#142a66;--gold:#ffc83c;--silk:#fbf0d4;--teal:#17807a;--shade:26 18 44;--dim:14 10 30;--drop:#c8452a;--drop2:#7a2418;--row:#ecd9ac;--face:"Caesar Dressing"}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=night] #title{background:linear-gradient(to top right,rgb(var(--shade)/.94),rgb(var(--shade)/.66) 34%,rgb(var(--shade)/0) 68%)}}[data-world=night] h1{letter-spacing:.01em}[data-world=night] h1,[data-world=night] #shout{-webkit-text-stroke-width:9px;-webkit-text-stroke-color:#142a66;text-shadow:0 5px 0 #c8452a}`;

export default {
  id: 'night', save: 'night-shift-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['alight', 'feather', 'outrun', 'nose', 'lucky', 'chorus'],
  look: { exposure: 1, bloom: [0.32, 0.5, 1.15], shade: { k: 0.85, tint: [0.10, 0.02, 0.12] }, grade: { lift: [0.014, 0.0, 0.03], gain: [1.04, 1.0, 0.95], rich: 0.08, punch: 0.14 }, css: CSS },
  text: TEXT,
};
