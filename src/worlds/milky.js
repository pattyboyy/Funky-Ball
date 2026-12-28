// World 2: Milky Way. A space western in four inks: Zib the alien cowhand, a runaway herd, and a very large bottle of milk.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './milky/course.js';
import { Game } from './milky/rules.js';
import { BRAND, LANDS, SEALS, RANKS, TEXT } from './milky/words.js';
import { materials } from './milky/look.js';
import { buildSky, skyMaterial } from './milky/sky.js';
import { buildStage } from './milky/dress.js';
import { buildHero, buildCows } from './milky/cast.js';
import { tune } from './milky/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const GOLDS = ['#ffd35a', '#fff2b8', '#ffab2e'], CREAMS = ['#fff6e6', '#ffd9b0', '#ff9aaa', '#8fdfe6'], PARTY = ['#ffb52e', '#ff6a3d', '#46e0c8', '#e8688a', '#a4e35f', '#fff6e6'], MILK = ['#ffffff', '#fff6e6', '#e6ecf5'];
const DUST = {
  dirt: { c: ['#ffb27a', '#f08a52', '#ffd9b0'], size: 0.34, glow: 1, from: 4 }, metal: { c: ['#fff6e6', '#ffb52e', '#46e0c8'], size: 0.18, glow: 1.5, from: 9 }, soft: { c: ['#ffdf86', '#fff3dd', '#ffb52e'], size: 0.28, glow: 1, from: 4 },
  milk: { c: MILK, size: 0.36, glow: 1, from: 2 }, glass: { c: ['#bfe6ff', '#fff2b8', '#b79fff'], size: 0.2, glow: 2, from: 2.5 }, ice: { c: ['#d6f6f4', '#ffd18a', '#ffffff'], size: 0.22, glow: 1.3, from: 6 },
};
const THUMP = { mouse: ['squeak', ['#ffffff', '#ff9aaa', '#d8c8ea'], 0.4], weed: ['crunch', ['#c98a4a', '#e8b06a', '#8a5a2a'], 0.35], gate: ['clunk', ['#ff8a5a', '#fff0d6', '#7d1a1c'], 0.3], ice: ['clunk', ['#c4f1f2', '#ffffff', '#8fdfe6'], 0.4], door: ['clunk', ['#ffb52e', '#fff0d6'], 0.3] };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T, clear = (m) => { m.anisotropy = 8; return m; }; Object.values(T).forEach((t) => t.isTexture && clear(t));
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMaterial(time)); s.add(dome);
  const env = pm.fromScene(s, 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.7; pm.dispose(); dome.geometry.dispose(); dome.material.dispose();
  const sky = buildSky(scene, time, T), stage = buildStage(level, M, time, sky.sun); scene.add(stage.root);
  const cows = buildCows(level, stage.root), hero = buildHero(time), ghost = buildGhost(time, buildHero), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);

  const hemi = new THREE.HemisphereLight('#ffe3d0', '#5a3a9a', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe9c4', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#ff8a5a', 0.9); rim.position.set(-0.3, 0.3, -1); scene.add(rim);
  const TINT = { sun: ['#ffe9c4', '#d8f2ff', '#fff3e6', '#ffd9a0'], hemi: ['#ffd9d0', '#b8f0ea', '#ffe9e6', '#ffe0b8'], ground: ['#6a3a9a', '#2a5a9a', '#7a6ac0', '#a04a7a'], rim: ['#ff8a5a', '#4ae0d0', '#ffd0c0', '#ffb04a'] }, KEYS = Object.fromEntries(Object.entries(TINT).map(([k, v]) => [k, v.map((c) => new THREE.Color(c))]));
  function hour(k) { sky.hour(k); const x = Math.min(2.999, Math.max(0, k * 3)), i = Math.floor(x), f = x - i, set = (c, n) => c.copy(KEYS[n][i]).lerp(KEYS[n][i + 1], f); set(sun.color, 'sun'); set(hemi.color, 'hemi'); set(hemi.groundColor, 'ground'); set(rim.color, 'rim'); }

  const burst = (...a) => fx.burst(...a), near = ui.near; let squeaked = 0, noted = false;
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') {
      const tag = e.body?.tag, k = clamp(e.speed / 9, 0.25, 1);
      if (tag === 'spring' || tag === 'bump' || tag === 'bolt' || tag === 'outlaw' || tag === 'biscuit') return true; // these speak for themselves
      if (!THUMP[tag]) return false;
      const [name, cols, kick] = THUMP[tag]; ui.shake(kick * k); burst(e.p, 14, cols, 5, { size: 0.26, life: 0.5, glow: 1.1 }); if (live && time.value - squeaked > 0.15) { squeaked = time.value; sound.play(name, k); }
    }
    else if (e.type === 'boing') { stage.hit(e.name); burst(e.p, 22, ['#fff6e6', '#b79fd6', '#46e0c8'], 5, { size: 0.32, life: 0.6, up: 2 }); if (live) { sound.play('boing'); if (e.fresh && e.n === e.of) { ui.cheer('Moonstruck!', 1700); sound.play('gold'); } } }
    else if (e.type === 'bumped') { stage.hit(e.name); ui.shake(0.22); burst(e.p, 22, [...GOLDS, '#ff6a3d'], 7, { size: 0.26, life: 0.45, glow: 2 }); if (live) { sound.play('bumped', e.n); if (e.n >= 4 && e.n < e.of) ui.toast(`${e.n} bumps, ${e.of} for the jackpot`); } }
    else if (e.type === 'jackpot') { burst(e.p, 90, PARTY, 11, { size: 0.36, life: 1, glow: 2, up: 5, grav: 6 }); ui.shake(0.4); if (live) { ui.cheer('Jackpot!', 1900); sound.play('jackpot'); } }
    else if (e.type === 'zap') { burst(e.p, 40, ['#ff5a9a', '#ffffff', '#ffb52e', '#a4e35f'], 8, { size: 0.3, life: 0.6, glow: 2.6 }); ui.shake(0.45); if (live) sound.play('zap'); }
    else if (e.type === 'outlaw') { stage.knock(e); burst(e.p, 34, ['#fff0d6', '#ffb52e', '#d8402f'], 8, { size: 0.3, life: 0.7, up: 3, grav: 8 }); ui.shake(0.35); if (live) { sound.play('outlaw', e.n); if (e.n < e.of) ui.toast(`Outlaw ${e.n} of ${e.of}`); else { ui.cheer('This town is big enough!', 1900); sound.play('gold'); } } }
    else if (e.type === 'dunk') { burst(e.p, 60, ['#5a2f3e', '#8a5260', '#7d4855', '#fff0d6'], 9, { size: 0.42, life: 0.9, up: 4, grav: 11 }); burst(e.p, 40, MILK, 7, { size: 0.36, life: 0.7, up: 3, grav: 9 }); ui.shake(0.45); ui.rush(0.35); if (live) { sound.play('crunch'); if (e.n < e.of) ui.toast(`Biscuit ${e.n} of ${e.of}`); else if (e.n === e.of) { ui.cheer('Well dunked!', 1700); sound.play('gold'); } } }
    else if (e.type === 'warp') { burst(e.to, 70, ['#ffffff', '#ffd9a0', '#ff8ad0', '#8fdfe6'], 12, { size: 0.4, life: 0.9, glow: 2.4 }); ui.turn(e.yaw); ui.rush(1); ui.shake(0.5); ui.flash(1); if (live) sound.play('warp'); }
    else if (e.type === 'fling') { stage.fling(); burst(e.p, 60, ['#fff6e6', '#ffb52e', '#ff6a3d'], 9, { size: 0.45, life: 0.9, glow: 1.6, up: 9 }); ui.rush(1); ui.shake(0.5); if (live) sound.play('fling'); }
    else if (e.type === 'land') { burst(e.p, 60, ['#ffd978', '#f0b544', '#ffe9a8'], 8, { size: 0.42, life: 1.1, up: 4, grav: 5 }); ui.shake(0.3); if (live) sound.play('land'); }
    else if (e.type === 'node') { burst(e.p, 40, ['#fff2b8', '#ffd35a', '#bfe6ff', '#ffffff'], 7, { size: 0.28, life: 0.9, glow: 2.4, grav: 1 }); if (live) { sound.play('node', e.n); if (e.n < e.of) ui.toast(`Star ${e.n} of ${e.of}`); else { ui.cheer('The Bull wakes!', 2000); sound.play('gold'); } } }
    else if (!live) return false;
    else if (e.type === 'beam') { sound.play('beam'); if (!noted) { noted = true; ui.toast('Steer while you rise, and take the herd with you'); } }
    else if (e.type === 'swept') { burst(e.p, 60, [...GOLDS, '#7dffc9'], 9, { size: 0.32, life: 0.9, glow: 2, grav: 3 }); ui.cheer('Clean sweep!', 1700); sound.play('gold'); }
    else if (e.type === 'lap') { sound.play('lap', e.n); if (e.n < e.of) ui.toast(`${e.n} times round, ${e.of} for the seal`); }
    else if (e.type === 'lapped') { ui.cheer('In orbit!', 1700); sound.play('gold'); }
    else if (e.type === 'nudge') { if (!stage.nudged) { stage.nudged = true; ui.toast('Hit the biscuits faster to crumble them'); } sound.play('clunk', 0.6); }
    else return false;
    return true;
  }
  const at = new THREE.Vector3(), bolts = level.zones.noon.shots; let fired = [];
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length * 1.04 - 0.02, 0, 1), palette: { loot: CREAMS, gold: GOLDS, party: PARTY, boost: ['#46e0c8', '#fff2b8', '#ffb52e'], flag: ['#ffb52e', '#46e0c8'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.metal,
    clear() { stage.clear(); stage.nudged = false; noted = false; }, dispose() { env.dispose(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); cows.update(dt, t, game.got, game.ball.p); if (paused) return;
      ghost.update(dt, t, pose, game.ball.p);
      bolts.forEach((q, i) => { const on = q.at(sim) !== null; if (on && !fired[i] && ui.live() && game.on('noon', -5, 5)) { const k = near(q.from ?? game.ball.p, 26); if (k > 0) sound.play('pew', 0.3 + 0.7 * k); } fired[i] = on; });
      if (game.lifting && Math.random() < dt * 60) { const a = Math.random() * 6.283, r = 1 + Math.random() * 3.4, p = game.ball.p, c = level.zones.beam.c; fx.emit([c[0] + Math.cos(a) * r, p[1] - 3 + Math.random() * 3, c[2] + Math.sin(a) * r], [0, 6 + Math.random() * 4, 0], Math.random() < 0.5 ? '#7dffc9' : '#fff6c8', { size: 0.2, life: 1, glow: 2 }); }
      if (game.on('milk', 8) && game.ball.air < 0.1 && game.state === 'play') { const { p, v } = game.ball, sp = Math.hypot(v[0], v[2]); if (Math.random() < dt * sp * 4) { const k = Math.random() < 0.5 ? 1 : -1; fx.emit([p[0], p[1] - 0.35, p[2]], [v[0] * 0.5 - (v[2] / sp) * k * 2.4, 1.6 + Math.random() * 1.4, v[2] * 0.5 + (v[0] / sp) * k * 2.4], MILK[(Math.random() * 3) | 0], { size: 0.32, life: 0.5, grav: 9 }); } } // a wake on both sides
    },
    scenery(t) { sky.update(t, camera); },
  };
}

// What the little map shows besides the road itself.
const map = (L) => { const Z = L.zones; return { lines: [[Z.beam.pad, 7, 'a']], rounds: [...Z.dishes.list.map((q) => [q.c, Z.dishes.R, 'd']), ...Z.hops.list.map((q) => [q.c, q.R, 'n']), [Z.beam.c, Z.beam.R, 'b'], [Z.hole.c, Z.hole.R, 'd'], ...Z.bull.nodes.map((q) => [q.c ?? q, 2.5, 'a']), ...Z.rodeo.list.map((q) => [q.c, Z.rodeo.R, 'b']), [Z.launch.c, 5, 'd'], [Z.launch.soft, Z.launch.Rc, 'n']] }; };

const CSS = `[data-world=milky]{--ink:#241041;--red:#3a1a63;--deep:#1e0b38;--gold:#ffb52e;--silk:#fff0d6;--teal:#117a78;--shade:28 10 54;--dim:20 8 44;--drop:#e09a3a;--drop2:#a85a1c;--row:#ffdda6;--face:"Rye"}
[data-world=milky] h1{letter-spacing:.01em}[data-world=milky] #plaque{border-radius:0 0 6px 6px}`;

export default {
  id: 'milky', save: 'milky-way-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BRAND[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['jackpot', 'shot', 'swept', 'lapped', 'dunked', 'nodes', 'zapped', 'moons'],
  look: { exposure: 1.02, bloom: [0.3, 0.5, 1.0], shade: { k: 0.85, tint: [0.10, 0.03, 0.24] }, grade: { lift: [0.012, 0.0, 0.03], gain: [1.03, 1.0, 0.97], rich: 0.12, punch: 0.14 }, css: CSS },
  text: TEXT,
};
