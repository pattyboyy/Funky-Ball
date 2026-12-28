// World 5: Full Fathom Five. An old atlas of the sea, read from the top of the page to the bottom, by a goldfish in his bowl.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel, SEA } from './deep/course.js';
import { Game } from './deep/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './deep/words.js';
import { materials, WATER } from './deep/look.js';
import { buildSky, skyMaterial } from './deep/sky.js';
import { buildStage } from './deep/dress.js';
import { marmalade, buildLoot } from './deep/cast.js';
import { tune } from './deep/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n;
const GOLDS = ['#ffd35a', '#fff2b8', '#ff9a2e'], PEARL = ['#fff4e6', '#ffd3d6', '#cfeee6', '#e4d6fa'], FIZZ = ['#e8fffa', '#a8ece2', '#ffffff'], GLOW = ['#5af0ff', '#9a7aff', '#ff7ac8', '#aaffea'], SPIKE = ['#ffd38a', '#fff3d6', '#f08a4a'], INKY = ['#143038', '#3a2a50', '#d4557a'];
const DUST = { sand: { c: ['#f0dcae', '#fff2cf', '#d8bc84'], size: 0.3, glow: 0.8, from: 5 }, wood: { c: ['#e6c08a', '#fff0d0'], size: 0.18, glow: 0.9, from: 6 }, stone: { c: ['#b8d4d0', '#e8f4ee'], size: 0.22, glow: 0.8, from: 6 }, shell: { c: PEARL, size: 0.18, glow: 1.1, from: 5 }, jelly: { c: ['#ffd0e0', '#c8f4f8'], size: 0.24, glow: 0.9, from: 5 }, water: { c: FIZZ, size: 0.2, glow: 1.1, from: 4 }, gravel: { c: ['#ff6f91', '#ffd257', '#54d6c6', '#7aa8ff'], size: 0.16, glow: 1.1, from: 5 } }, SILT = { c: GLOW, size: 0.16, glow: 1.7, from: 3 };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; for (const t of Object.values(T)) if (t.isTexture) t.anisotropy = 8;
  { const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float h=normalize(d).y; vec3 c=mix(vec3(.03,.10,.16),vec3(.55,.95,.95),smoothstep(-.4,.9,h)); c+=vec3(2.2,2.1,1.6)*smoothstep(.86,.95,h); gl_FragColor=vec4(c,1.); }' }), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), m); s.add(dome); build.env = pm.fromScene(s, 0.04); scene.environment = build.env.texture; pm.dispose(); dome.geometry.dispose(); m.dispose(); }
  const env = build.env, stage = buildStage(level, M, time), sky = buildSky(scene, time, stage.root); scene.add(stage.root);
  const make = marmalade(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);

  const hemi = new THREE.HemisphereLight('#d8f6ea', '#4a6a70', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3d0', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#7af0ff', 0.4); rim.position.set(0.5, 0.2, -1); scene.add(rim); const warm = new THREE.PointLight('#ffc27a', 0, 14, 1.4), lamp = new THREE.PointLight('#ffb050', 0, 13, 1.5); scene.add(warm, lamp); // he brings his own light down with him; the lamp goes wherever one is lit nearby
  function hour() { const { light } = sky, n = WATER.night.value; sun.color.copy(light.sun); sun.intensity = light.si; hemi.color.copy(light.hemi); hemi.groundColor.copy(light.hemi).multiplyScalar(0.35 + 0.2 * n); hemi.intensity = light.hi; rim.intensity = 0.4 + 0.5 * n; warm.intensity = 5 + 13 * n; scene.environmentIntensity = 0.55 - 0.33 * n; }

  const burst = (...a) => fx.burst(...a), near = ui.near; let thumped = 0, noted = {}, slow = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, thud = (gap = 0.15) => time.value - thumped > gap && ((thumped = time.value), true);
  const fizz = (p, n = 24, v = 4) => burst(p, n, FIZZ, v, { size: 0.24, life: 0.9, glow: 1, grav: -5 }), OUCH = { crab: ['clack', 'He was only waving'], prick: ['prick', 'Sea urchins. Do not hug'], cask: ['cask', 'Mind the rum!'], turtle: ['turtle', 'After you'], eel: ['eel', 'Somebody home after all'], snap: ['snap', 'Those were teeth'], bug: ['bug', 'Mind the traffic'], anchor: ['anchor', 'That is an anchor'], marble: ['marble', 'Mind the marbles'], thump: ['beat', 'Sorry, whale'], poke: ['poke', 'The sign did say'], slap: ['slap', 'Hands off!'] };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') { const tag = e.body?.tag; if (tag && (/^(crab|urchin|cask|turtle|eel|jaw|bug|anchor|marble|heart|puffer|arm|uvula)/.test(tag))) return true; return false; } // these speak for themselves
    if (OUCH[e.type]) { const [snd, text] = OUCH[e.type]; stage.hit(e.name); burst(e.p, 22, { prick: ['#8a5aa8', '#e0b0f0'], eel: ['#fff6a0', '#8affea'], poke: SPIKE, marble: ['#ffffff', '#8ff0e0'], anchor: ['#ffd0a0', '#ffffff'], slap: INKY }[e.type] ?? FIZZ, 6, { size: 0.26, life: 0.6, glow: 1.4 }); ui.shake(e.type === 'anchor' || e.type === 'slap' ? 0.35 : 0.2); if (live) { sound.play(snd); note(e.type, text); } }
    else if (e.type === 'splash') { burst([e.p[0], SEA, e.p[2]], 80, ['#ffffff', '#c8f4ea', '#7adcd0'], 9, { size: 0.34, life: 0.9, up: 5, grav: 9 }); fizz(e.p, 50, 5); ui.shake(0.15); if (live) sound.play('splash'); }
    else if (e.type === 'step') { stage.hit(e.name); if (e.tag === 'jelly') burst(e.p, 16, ['#ffd0e6', '#bfe6f2', '#ffffff'], 4, { size: 0.24, life: 0.6 }); else if (WATER.wet.value < 0.5) burst(e.p, 10, ['#ffffff', '#c8f4ea'], 4, { size: 0.24, life: 0.5, up: 2, grav: 8 }); if (live) sound.play(e.tag === 'jelly' ? 'boing' : 'creak', 0.8); }
    else if (e.type === 'ring') { stage.hit(`ring${e.i}`); burst(e.p, 40, ['#8ffaff', '#ffffff', '#ffd070'], 9, { size: 0.28, life: 0.8, glow: 2 }); ui.rush(0.5); if (live) { sound.play('ring', e.n); if (e.n === 1) note('ring', 'Steer for every hoop'); } }
    else if (e.type === 'lamp') { stage.hit(`lamp${e.i}`, 0); burst([e.p[0], e.p[1] + 1, e.p[2]], 34, GOLDS, 5, { size: 0.26, life: 0.9, glow: 2.2, up: 2 }); if (live) { sound.play('lamp', e.n); if (e.n < e.of && e.n % 3 === 1) ui.toast(`${e.of - e.n} lights to go`); } }
    else if (e.type === 'bubble') { fizz(e.p, 20); if (live) sound.play('bubble'); } else if (e.type === 'pop') { fizz(e.p, 46, 6); if (live) { sound.play('pop'); if (e.tag === 'spout') ui.cheer('Thar he blows!', 1800); } }
    else if (e.type === 'dive') { fizz(e.p, 24, 5); ui.rush(0.7); if (live) sound.play('dive'); }
    else if (e.type === 'swallow') { ui.shake(0.2); if (live) { sound.play('snapshut'); note('swallow', 'Knock, knock. Wait for it to open'); } }
    else if (!live) return false;
    else if (e.type === 'guest') { sound.play('open'); if (e.fresh) { fizz(e.p, 60, 6); ui.cheer('Lovely in there!', 2000); sound.play('guest'); } }
    else if (e.type === 'hoops') { burst(e.p, 90, [...GOLDS, ...GLOW], 11, { size: 0.32, life: 1.1, glow: 2 }); ui.cheer('Every hoop!', 2000); sound.play('fanfare'); }
    else if (e.type === 'lit') { burst(e.p, 110, [...GOLDS, ...GLOW], 12, { size: 0.32, life: 1.4, glow: 2, up: 3 }); ui.cheer('Let there be light!', 2200); sound.play('fanfare'); }
    else if (e.type === 'polite') { burst(e.p, 60, SPIKE, 8, { size: 0.3, life: 1, up: 3 }); ui.cheer('So polite!', 2000); sound.play('fanfare'); }
    else if (e.type === 'slippery') { burst(e.p, 60, INKY, 9, { size: 0.36, life: 1.1, up: 3 }); ui.cheer('Slipped them all!', 2000); sound.play('fanfare'); }
    else if (e.type === 'hiccup') { stage.hiccup(); fizz(e.p, 70, 9); ui.shake(0.6); sound.play('hiccup'); if (e.fresh) ui.cheer('Hic!', 1800); }
    else return false;
    return true;
  }

  const Z = level.zones, was = {}, turned = (id, n, p, reach, name, k0 = 0.2) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, k0 + 0.8 * k); } was[id] = n; };
  let lastDepth = -1, gauge = null;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 15, up: 0.6, look: 3 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: PEARL, gold: GOLDS, party: [...PEARL, ...GLOW, ...GOLDS], boost: ['#7af0ff', '#ffffff', '#ffd070'], flag: ['#7fe8dc', '#ffd070'] }, dust: (ball) => (WATER.night.value > 0.6 && DUST[feel(ball)] !== DUST.gravel ? SILT : DUST[feel(ball)] ?? DUST.stone),
    clear() { stage.clear(); sky.still(); noted = {}; }, dispose() { sound.muffle?.(0); env.dispose(); sky.dispose(); gauge?.remove(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p); hour(); warm.position.set(ballPos.x, ballPos.y + 2.2, ballPos.z);
      { let best = 400, at = null; if (WATER.night.value > 0.5) { Z.dark.lamps.forEach((q, i) => { if (!game.lamps[i]) return; const d = (q.p[0] - ballPos.x) ** 2 + (q.p[1] - ballPos.y) ** 2 + (q.p[2] - ballPos.z) ** 2; if (d < best) { best = d; at = q.p; } }); if (game.on('castle', 30)) at = [level.goal.p[0], level.goal.p[1] + 2, level.goal.p[2] + 2]; } lamp.intensity += ((at ? (game.on('castle') ? 12 : 26) : 0) - lamp.intensity) * Math.min(1, dt * 5); if (at) lamp.position.set(at[0], at[1] + 1.4, at[2]); }
      if (paused) return; ghost.update(dt, t, pose, game.ball.p); sky.wake(game.ball.air === 0 ? ballPos : null, dt);
      sound.muffle?.(ui.mode === 'title' ? 0 : game.inside ? 0.93 : game.on('whale', 6, -45) ? 0.55 : WATER.wet.value ? 0.3 : 0);
      const { p, v } = game.ball; if (WATER.wet.value && Math.random() < dt * (1.5 + Math.hypot(...v) * 0.7)) { const a = Math.random() * 6.283; fx.emit([p[0] + 0.4 * Math.cos(a), p[1] + 0.3, p[2] + 0.4 * Math.sin(a)], [Math.random() - 0.5, 1.4, Math.random() - 0.5], FIZZ[(Math.random() * 3) | 0], { size: 0.1 + Math.random() * 0.1, life: 1.1, glow: 0.7, grav: -2.4 }); } // his own bubbles
      if (game.on('clams', -6, 4)) for (const q of Z.clams.all) turned(q.name, q.open(sim) < 0.12, q.c, 24, q.open(sim) < 0.12 ? 'snapshut' : 'open');
      if (game.on('puffers', -4, 4)) for (const q of Z.puffers.list) turned(q.name, q.size(sim) > 0.72, q.p, 18, 'puff');
      if (game.on('octo', -4, 4)) Z.octo.list.forEach((q, i) => q.up && turned(`o${i}`, q.up(sim) > 0.5, q.p, 20, 'slap', 0));
      if (game.on('whale', 6, -45)) turned('heart', Math.floor(sim / 1.9), Z.whale.hp, 46, 'beat', 0);
      if (game.on('trench', -4, 4)) for (const [i, h] of Z.trench.hooks.entries()) { const q = h.at(sim), n = h.at(sim + 0.05); turned(`a${i}`, Math.hypot(n[0] - q[0], n[1] - q[1], n[2] - q[2]) > 0.2, q, 20, 'hush', 0); }
      if (game.on('kelp', -4, 4)) turned('swell', Math.floor(sim / (Z.kelp.swell.P ?? 6)), p, 30, 'hush', 0); if (game.on('vents', -4, 4)) for (const [i, q] of Z.vents.jets.entries()) turned(`j${i}`, mod(sim + q.off, q.P) < q.on, q.p, 18, 'hush', 0);
      if ((slow -= dt) < 0) { slow = 9 + Math.random() * 12; if (ui.live()) { if (game.on('pier')) sound.play('gull', 1); else if (WATER.wet.value && !game.inside) sound.play('call', 0.5 + 0.5 * Math.random()); } }
      const deep = Math.round(game.depth / 5) * 5; if (deep !== lastDepth) { lastDepth = deep; gauge ??= ui.gauge?.('Depth'); gauge?.set(deep ? `${deep.toLocaleString('en-US')} m` : 'Surface'); }
    },
    scenery(t) { sky.update(t, camera); },
  };
}

// What the little map shows besides the road itself.
const map = (L) => { const Z = L.zones; return { lines: [], rounds: [...Z.jelly.spots.map((p) => [p, Z.jelly.R, 'n']), ...Z.whale.rafts.map((p) => [p, 1.8, 'd']), [Z.octo.c, 6, 'd'], [Z.castle.c, 9, 'a'], ...Z.clams.all.map((q) => [q.c, q.R, 'n'])] }; };

const CSS = `[data-world=deep]{--ink:#123640;--red:#c4452e;--deep:#0d3a4a;--gold:#f6bf52;--silk:#f6ecd0;--teal:#12707c;--shade:8 44 56;--dim:4 26 38;--drop:#2b6f78;--drop2:#0c4652;--row:#cfeee6;--face:"IM Fell English SC"}
[data-world=deep] h1{letter-spacing:-.01em;zoom:.76}[data-world=deep] h1,[data-world=deep] #shout{-webkit-text-stroke-width:10px;-webkit-text-stroke-color:var(--deep);text-shadow:0 6px 0 #06222e}`;

export default {
  id: 'deep', save: 'full-fathom-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['hooped', 'lit', 'guest', 'hiccup', 'polite', 'slippery'],
  look: { exposure: 1, bloom: [0.36, 0.5, 1.0], shade: { k: 0.85, tint: [0.02, 0.10, 0.15] }, grade: { lift: [0.0, 0.008, 0.024], gain: [1.05, 1.01, 0.96], rich: 0.2, punch: 0.2 }, css: CSS },
  text: TEXT,
};
