// World 3: Loose Thread. An Arctic made of wool, felt and buttons, and Purl the penguin, whose scarf is coming undone.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './yarn/course.js';
import { Game } from './yarn/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './yarn/words.js';
import { materials } from './yarn/look.js';
import { buildSky, skyMaterial } from './yarn/sky.js';
import { buildStage } from './yarn/dress.js';
import { purl, buildLoot } from './yarn/cast.js';
import { tune } from './yarn/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const GOLDS = ['#ffd35a', '#fff2b8', '#ffab2e'], WOOLS = ['#ff5a70', '#35c1bb', '#ffcd45', '#ff9fb6', '#fff3df'], PARTY = ['#ff5a70', '#ffcd45', '#35c1bb', '#fff3df', '#79aef5', '#ff9fb6'], FLUFF = ['#ffffff', '#eef8ff', '#dff1ff'], STRIPES = ['#ee3f5a', '#fff4e0', '#23989c', '#f6b93b'];
const DUST = {
  wool: { c: ['#fff4e0', '#ff9fb0', '#ffd8c8'], size: 0.26, glow: 1, from: 6 }, felt: { c: ['#dff4ff', '#9fd3e8', '#fff4e0'], size: 0.24, glow: 1, from: 6 }, snow: { c: FLUFF, size: 0.42, glow: 1.05, from: 3 }, ice: { c: ['#ffffff', '#d6f6ff', '#bfe6f2'], size: 0.24, glow: 1.3, from: 3 },
  thread: { c: ['#ff8a98', '#ffd071', '#fff4e0'], size: 0.18, glow: 1.4, from: 4 }, metal: { c: ['#ffffff', '#ffe08a', '#dfe8f2'], size: 0.17, glow: 1.7, from: 6 }, button: { c: ['#ffffff', '#ffe08a', '#ff9fb0'], size: 0.18, glow: 1.3, from: 6 },
};
const THUMP = { tooth: ['zip', ['#ffe08a', '#dfe8f2'], 0.15], slider: ['zip', ['#ffe08a', '#dfe8f2'], 0.3], wool: ['soft', ['#ff5a70', '#35c1bb', '#ffcd45'], 0.4], lump: ['soft', ['#f7c6cf', '#ffffff'], 0], button: ['clack', ['#ffffff', '#ffe08a'], 0.1] };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; for (const t of [...Object.values(T).flat(), ...Object.values(M.N)]) if (t.isTexture) t.anisotropy = 8;
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMaterial(time)); s.add(dome);
  const env = pm.fromScene(s, 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.55; pm.dispose(); dome.geometry.dispose(); dome.material.dispose();
  const sky = buildSky(scene, time, M, level), stage = buildStage(level, M, time); scene.add(stage.root);
  const make = purl(M), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);

  const hemi = new THREE.HemisphereLight('#eaf6ff', '#8f9fc8', 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d0', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#bfe6ff', 0.6); rim.position.set(-0.3, 0.3, -1); scene.add(rim);
  const TINT = { sun: ['#fff0d0', '#fff6e2', '#ffc890', '#b8d4ff'], hemi: ['#e2f3ff', '#eaf7ff', '#ffdcd8', '#9fc4ff'], ground: ['#a3a8c8', '#a8b4cc', '#a87f9a', '#5a62a8'], rim: ['#bfe6ff', '#ffffff', '#ff9a8a', '#6affc0'] }, KEYS = Object.fromEntries(Object.entries(TINT).map(([k, v]) => [k, v.map((c) => new THREE.Color(c))]));
  function hour(k) { sky.hour(k); const x = Math.min(2.999, Math.max(0, k * 3)), i = Math.floor(x), f = x - i, set = (c, n) => c.copy(KEYS[n][i]).lerp(KEYS[n][i + 1], f); set(sun.color, 'sun'); set(hemi.color, 'hemi'); set(hemi.groundColor, 'ground'); set(rim.color, 'rim'); }

  const burst = (...a) => fx.burst(...a), near = ui.near; let thumped = 0, noted = {}; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') {
      const tag = e.body?.tag, k = clamp(e.speed / 9, 0.25, 1);
      if (['spring', 'pin', 'puffin', 'nose', 'skater', 'needle', 'snip', 'knit', 'fox'].includes(tag)) return true; // these speak for themselves
      if (!THUMP[tag]) return false; if (e.speed < 1.5) return true;
      const [name, cols, kick] = THUMP[tag]; ui.shake(kick * k); burst(e.p, 10, cols, 4, { size: 0.24, life: 0.5, glow: 1.1 }); if (live && time.value - thumped > 0.15) { thumped = time.value; sound.play(name, k); }
    }
    else if (e.type === 'unpick') { const k = near(e.p, 30); if (k > 0) burst(e.p, 7, STRIPES, 3, { size: 0.26, life: 0.7, up: 2.4, grav: 5 }); if (live && k > 0) sound.play('unpick', 0.35 + 0.65 * k); }
    else if (e.type === 'loop') { burst(e.p, 40, PARTY, 8, { size: 0.3, life: 0.7, glow: 1.6 }); ui.rush(0.6); if (live) { sound.play('loop', e.i); if (e.i < e.of - 1) ui.toast(`Loop ${e.i + 1} of ${e.of}`); } }
    else if (e.type === 'puffin') { stage.topple(e); burst(e.p, 16, ['#ffffff', '#27305a', '#ff8a3c'], 6, { size: 0.3, life: 0.9, up: 3, grav: 4 }); ui.shake(0.14); if (live) { sound.play('puffin', e.n); if (e.n === e.of - 1) note('nine', 'One puffin left!'); } }
    else if (e.type === 'leap') { burst(e.p, 50, FLUFF, 8, { size: 0.5, life: 1, up: 3, grav: 6 }); ui.shake(0.35); stage.leap(e.d); if (live) { sound.play('leap', e.far ? 2 : 1); if (e.far && e.best) ui.cheer(`${Math.round(e.d)} metres!`, 2000); else ui.toast(`${Math.round(e.d)} m`); } }
    else if (e.type === 'pin') { stage.hit(`pin${e.i}`); burst(e.p, 14, ['#ffffff', '#ffe08a', '#ff8a98'], 5, { size: 0.24, life: 0.5, glow: 1.6 }); if (live) { sound.play('pin', e.fresh ? e.n : 1); if (e.fresh && e.n === e.of) { ui.cheer('All 12 pins!', 1700); sound.play('gold'); } else if (e.fresh && e.n >= 3) ui.toast(`Pin ${e.n} of ${e.of}`); } }
    else if (e.type === 'boing') { stage.hit(e.name); burst(e.p, 24, ['#e23a55', '#ff8a98', '#ffffff'], 5, { size: 0.32, life: 0.6, up: 2 }); if (live) sound.play('boing'); }
    else if (e.type === 'boop') { stage.boop(); burst(e.p, 40, FLUFF, 9, { size: 0.4, life: 0.9, up: 3, grav: 3 }); ui.shake(0.4); if (live) { sound.play('boop'); if (e.fresh) ui.cheer('Boop!', 1600); } }
    else if (e.type === 'prick') { burst(e.p, 26, e.tag === 'knit' ? ['#dba066', '#fff4e0'] : ['#ffffff', '#ff5a70', '#fff4e0'], 7, { size: 0.26, life: 0.6, glow: 1.3 }); ui.shake(0.35); if (live) sound.play(e.tag === 'knit' ? 'clack' : 'prick'); }
    else if (e.type === 'jostle') { stage.hit(e.name); burst(e.p, 18, ['#ffffff', '#bfe6f2'], 5, { size: 0.28, life: 0.5 }); ui.shake(0.18); if (live) { sound.play('soft'); sound.play('boing', 0.35); } }
    else if (!live) return false;
    else if (e.type === 'snag') { sound.play('snag'); note('snag', 'His scarf has caught on something. Keep rolling!'); }
    else if (e.type === 'hooped') { burst(e.p, 60, PARTY, 10, { size: 0.32, life: 0.9, glow: 1.8 }); ui.cheer('Hooked!', 1700); sound.play('hooped'); }
    else if (e.type === 'strike') { burst(e.p, 90, PARTY, 11, { size: 0.36, life: 1.2, glow: 1.6, up: 5, grav: 6 }); stage.cheer(); ui.cheer('Strike!', 2000); ui.shake(0.4); sound.play('strike'); }
    else if (e.type === 'reset') sound.play('reset');
    else if (e.type === 'fox') { burst(e.p, 50, ['#ff8138', '#ffffff', '#e23a55'], 8, { size: 0.32, life: 0.9, up: 3, grav: 4 }); ui.cheer('Got the mitten!', 1800); sound.play('fox'); }
    else if (e.type === 'poised') { ui.cheer('A clean waltz!', 1800); sound.play('gold'); }
    else return false;
    return true;
  }

  // Sounds that machinery makes on its own: scissors, needles, zips and tape measures.
  const { snip, tape, cardi, sew, zips } = level.zones, was = {}; const click = (id, on, p, reach, name) => { if (on && was[id] === false && ui.live()) { const k = near(p, reach); if (k > 0) sound.play(name, 0.25 + 0.75 * k); } was[id] = on; };
  let gliding = false, purr = 0;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length * 1.04 - 0.02, 0, 1), palette: { loot: WOOLS, gold: GOLDS, party: PARTY, boost: ['#ff5a70', '#fff3df', '#ffcd45'], flag: ['#ff8a98', '#5fe0c8'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.wool,
    clear() { stage.clear(); noted = {}; gliding = false; }, dispose() { env.dispose(); sky.dispose(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p); if (paused) return;
      ghost.update(dt, t, pose, game.ball.p);
      if (game.on('snip', -5, 5)) snip.list.forEach((q, i) => click(`s${i}`, q.down(sim) > 0.85, q.p, 26, 'snip'));
      if (game.on('cardi', -5, 5)) cardi.list.forEach((q, i) => click(`k${i}`, q.down(sim) > 0.85, q.p, 26, 'clack'));
      if (game.on('tape', -5, 5)) tape.list.forEach((q, i) => click(`t${i}`, q.out(sim) > 0.05, q.a, 28, 'whirr'));
      if (game.on('sew', -5, 5)) sew.sets.forEach((_, i) => { const q = sew.list.find((o) => o.i === i); click(`n${i}`, q.down(sim) > 0.85, q.p, 24, 'tick2'); });
      if (game.on('zips', 0, 5)) zips.list.forEach((z) => { const g = z.going(sim); if (g > 0 && ui.live() && (purr -= dt) < 0) { purr = 0.24; const k = near(z.fr[Math.min(z.fr.length - 1, Math.round((z.S(sim) / z.L) * (z.fr.length - 1)))].p, 24); if (k > 0) sound.play('zip', 0.5 * k); } });
      if (!!game.gliding !== gliding) { gliding = !!game.gliding; if (gliding && ui.live()) { sound.play('flap'); ui.rush(0.6); note('fly', 'Lean forward to glide'); } }
      if (gliding && Math.random() < dt * 40) { const p = game.ball.p, a = Math.random() * 6.283; fx.emit([p[0] + Math.cos(a) * 0.9, p[1] - 0.2, p[2] + Math.sin(a) * 0.9], [0, 0.5, 0], FLUFF[(Math.random() * 3) | 0], { size: 0.3, life: 0.8, grav: 1 }); }
      if (game.ball.on === 'ice' && game.ball.air < 0.1 && game.state === 'play') { const { p, v } = game.ball, sp = Math.hypot(v[0], v[2]); if (Math.random() < dt * sp * 5) fx.emit([p[0], p[1] - 0.42, p[2]], [v[0] * 0.2 + (Math.random() - 0.5) * 2, 0.8 + Math.random(), v[2] * 0.2 + (Math.random() - 0.5) * 2], '#ffffff', { size: 0.18, life: 0.5, grav: 6, glow: 1.4 }); }
    },
    scenery(t) { sky.update(t, camera); },
  };
}

// What the little map shows besides the road itself.
const map = (L) => { const Z = L.zones; return { lines: [[Z.knot.spur, 1.5, 'b'], [Z.buttons.way, 2, 'b'], [Z.bowl.alley, 11, 'a']], rounds: [...Z.pins.cs.map((c) => [c, Z.pins.R, 'd']), [Z.pins.side, 2.4, 'n'], [Z.knot.tip, 2.2, 'n'], ...Z.buttons.list.map((q) => [q.c, q.R, 'n']), [Z.pond.c, Z.pond.R, 'a'], [Z.sew.hub, 5, 'd'], [Z.reel.hub, Z.reel.R - 4.4, 'd'], [Z.cardi.c, 9, 'a']] }; };

const CSS = `[data-world=yarn]{--ink:#1f3a5f;--red:#c22a48;--deep:#8f1c36;--gold:#ffc857;--silk:#fff6e6;--teal:#1f8f96;--shade:24 44 84;--dim:16 30 66;--drop:#3f9bb8;--drop2:#22607f;--row:#ffd9b8;--face:"Cherry Bomb One"}
[data-world=yarn] h1{letter-spacing:0}[data-world=yarn] #plaque{border-radius:0 0 18px 18px}`;

export default {
  id: 'yarn', save: 'loose-thread-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['pins', 'strike', 'booped', 'caught', 'hooped', 'leap', 'pricked', 'poised'],
  look: { exposure: 1, bloom: [0.22, 0.5, 1.05], shade: { k: 0.85, tint: [0.13, 0.09, 0.27] }, grade: { lift: [0.004, 0.0, 0.014], gain: [1.02, 1.0, 0.985], rich: 0.12, punch: 0.18 }, css: CSS },
  text: TEXT,
};
