// World 1: Peach Heist. The Monkey King, the immortals' garden, and a landscape scroll come to life.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { thin } from '../kit.js';
import { buildLevel, feel } from '../level.js';
import { Game } from '../game.js';
import { SEALS, RANKS } from '../seals.js';
import { paintAll } from '../textures.js';
import { paintJourney } from '../paintings.js';
import { buildSky, skyMaterial } from '../sky.js';
import { buildStage, makeMaterials, Puffs } from '../stage.js';
import { Ink } from '../ink.js';
import { buildHero, buildGhost, buildPeaches } from '../actors.js';
import { buildLife } from '../life.js';
import { buildBombs } from '../bombs.js';
import { buildFeats } from '../feats.js';
import { Fx, buildPetals } from '../fx.js';
import { varnish } from '../glass.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const LANDS = { 'Thunder Drums': '雷', "The Dragon's Back": '龍', 'Bell Walk': '鐘', 'The Painted Scroll': '畫', "The Immortals' Chess": '弈', 'The Long Wall': '城', 'Lotus Steps': '蓮', 'The Bamboo Sea': '竹', 'The Flaming Mountain': '火', "The Iron Fan's Gale": '扇', 'The Star Dial': '星', 'The Silver River': '河', 'Moon Gate Leap': '月' };
const MOOD = { 'Peach Terrace': 'garden', 'Vermilion Bridge': 'bridge', 'Parasol Waltz': 'waltz', 'Thunder Drums': 'drums', 'Nimbus Crossing': 'clouds', "The Dragon's Back": 'dragon', 'Bell Walk': 'waltz', 'The Painted Scroll': 'scroll', "The Immortals' Chess": 'chess', 'The Long Wall': 'march', 'Lotus Steps': 'clouds', 'The Bamboo Sea': 'bamboo', 'The Flaming Mountain': 'fire', "The Iron Fan's Gale": 'gale', 'The Star Dial': 'night', 'The Silver River': 'stars', 'Moon Gate Leap': 'moon' };
// Dust, chips, glints, petals or mist, by what the ball rolls on. `from` is the speed at which it starts to fly.
const DUST = {
  stone: { c: ['#fff3da', '#ffe6bd'], size: 0.26, glow: 1, from: 9 }, wood: { c: ['#e79a5c', '#ffd9a8', '#c9683a'], size: 0.22, glow: 1, from: 7 }, scale: { c: ['#9ff0cf', '#ffd35a', '#d8fff0'], size: 0.17, glow: 1.7, from: 8 },
  silk: { c: ['#ffc0b4', '#fff1dc', '#ff9f92'], size: 0.24, glow: 1, from: 3.5 }, cloud: { c: ['#ffffff', '#fff0cf'], size: 0.55, glow: 1, from: 1.2 },
};
const CLUNK = { chess: ['clack', ['#fff0cc', '#e6bb74', '#c4291a']], jar: ['jar', ['#c97a4a', '#ffd9a8', '#8f3a1c']], panda: ['panda', ['#ffffff', '#cfe08a', '#6fb04a']], arm: ['ting', ['#ffd35a', '#fff2b8', '#9fc4ff']] }; // what moving things sound like, and the chips that fly
const PINKS = ['#ff8f78', '#ffc2a0', '#fff1dc', '#ff6f61'], GOLDS = ['#ffd35a', '#fff2b8', '#ffab2e'], PARTY = ['#ffd35a', '#e2452b', '#35b08d', '#2a72b5', '#ffb0a8', '#fff7e6'];

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const T = { ...paintAll(), journey: paintJourney() }, M = makeMaterials(T); varnish(M, 'tile tileRed plaza board lacquer', { k: 0.24, soft: 0.9 }); varnish(M, 'stars dial', { k: 0.7, soft: 0.5 }); varnish(M, 'scales parasol0 parasol1 parasol2 plank lotus moss', { k: 0.35, soft: 1.8 }); // lacquer, glazed tiles, dew
  // reflections come from the painted sky itself
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMaterial(time)); s.add(dome);
  const env = pm.fromScene(s, 0.02); scene.environment = env.texture; scene.environmentIntensity = 0.62; pm.dispose(); dome.geometry.dispose(); dome.material.dispose();
  const sky = buildSky(scene, T, time, level);
  const pines = (() => { // pine trees on the peaks: three flat tufts each
    const p = new Puffs(time);
    for (const [x, y, z, s] of sky.pines) { p.add(2, x, y + s * 0.5, z, s * 1.5, s * 0.55, s * 1.4); p.add(2, x + s * 0.3, y + s * 1.25, z, s * 1.1, s * 0.5, s * 1.05); p.add(2, x - s * 0.1, y + s * 1.9, z + s * 0.1, s * 0.65, s * 0.42, s * 0.65); }
    return steady(p.build(scene, 1, false, 140));
  })();
  const stage = buildStage(level, M, T, time); scene.add(stage.root);
  const peaches = buildPeaches(level, stage.root), hero = buildHero(time), fx = new Fx(stage.root, T.dot), petals = buildPetals(scene, time);
  const life = buildLife(level, stage.root, M, time), ghost = buildGhost(time), bombs = buildBombs(level, stage.root, M, time), feats = buildFeats(level, stage, M, time, T.dot), ink = new Ink(level, M);
  stage.journey.fx = fx;
  scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);

  const hemi = new THREE.HemisphereLight('#fff1d2', '#8fb7a8', 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0cf', 2.7), SUN = new THREE.Vector3(-0.5, 0.78, 0.42).normalize();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 });
  scene.add(sun, sun.target);
  const glow = new THREE.PointLight('#ffb765', 0, 11, 1.6); scene.add(glow); // at night the ball itself is a lantern
  const rimLight = new THREE.DirectionalLight('#ff9a5a', 0.9); rimLight.position.set(-0.3, 0.35, -1); scene.add(rimLight);

  // Dusk falls as you travel: golden evening in the garden, sunset on the dragon, moonlight at the gate.
  const mix = (a, b) => { const A = new THREE.Color(a), B = new THREE.Color(b); return (c, k) => c.copy(A).lerp(B, k); };
  const TINT = { sun: mix('#fff0cf', '#a9c0ff'), hemi: mix('#fff1d2', '#7f98e0'), ground: mix('#8fb7a8', '#3c4f8a'), rim: mix('#ff9a5a', '#9db4ff'), lamp: mix('#ff4a16', '#ff7a12') };
  const hourAt = (at) => { const k = at / level.length; return k < 0.5 ? 0.45 * clamp((k - 0.2) / 0.3, 0, 1) : 0.45 + 0.55 * clamp((k - 0.5) / 0.2, 0, 1); };
  function setHour(k) {
    sky.night(k);
    TINT.sun(sun.color, k); sun.intensity = 2.7 - 1.15 * k; TINT.hemi(hemi.color, k); TINT.ground(hemi.groundColor, k); hemi.intensity = 0.95 - 0.2 * k; TINT.rim(rimLight.color, k);
    scene.environmentIntensity = 0.62 - 0.34 * k; TINT.lamp(M.lantern.emissive, k); M.lantern.emissiveIntensity = 0.85 + 0.45 * k; glow.intensity = 15 * k;
  }

  let hinted = false, far = null;
  const burst = (...a) => fx.burst(...a), near = ui.near;
  const reactions = {
    wake(p) { if (ui.live()) sound.play('wake', 0.4 + 0.6 * near(p, 30)); },
    splash(p) { const k = near(p, 45); if (!k) return; burst(p, 26, ['#fffaf0', '#ffe9c8', '#ffd9c0'], 4.5, { size: 0.5, life: 0.8, up: 2.5, grav: 7 }); if (ui.live()) sound.play('splash', k); },
  };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') {
      if (e.body.tag === 'drum') { stage.hit(e.body.name); burst(e.p, 18, GOLDS, 6, { size: 0.24, life: 0.45, glow: 1.6 }); ui.shake(0.32); if (live) sound.play('drum'); }
      else if (e.body.tag === 'bell') { ui.shake(0.4); burst(e.p, 20, GOLDS, 7, { size: 0.22, life: 0.5, glow: 1.6 }); if (live) sound.play('bell'); }
      else if (CLUNK[e.body.tag]) { const k = clamp(e.speed / 9, 0.25, 1), [name, cols] = CLUNK[e.body.tag]; ui.shake(0.28 * k); burst(e.p, 12, cols, 5, { size: 0.24, life: 0.45, glow: 1.2 }); if (live) sound.play(name, k); }
      else return false;
    }
    else if (e.type === 'throw') { life.toss(e.bomb.who); if (live) sound.play('toss', 0.5 + 0.5 * near(e.bomb.from, 30)); }
    else if (e.type === 'bang') { bombs.bang(e.p, fx); const k = near(e.p, 16); ui.shake(e.hit ? 0.6 : 0.35 * k); if (e.hit) life.laugh(); if (live) sound.play('bang', 0.35 + 0.65 * k); }
    else if (e.type === 'burn') { burst(e.p, 34, ['#ffd35a', '#ff8a2a', '#ff4a1c', '#5a3a4a'], 7, { size: 0.42, life: 0.6, glow: 2.4, up: 3 }); ui.shake(0.45); if (live) sound.play('burn'); }
    else if (e.type === 'fling') { stage.journey.fling(); ui.rush(1); ui.shake(0.4); burst(e.p, 44, ['#d8fff0', '#ffffff', '#9ff0cf'], 9, { size: 0.36, life: 0.8, glow: 1.6, up: 6 }); if (live) sound.play('fling'); }
    else if (e.type === 'land') { burst(e.p, 40, ['#ffffff', '#fff0cf', '#ffe2a0'], 7, { size: 0.6, life: 0.8, up: 2 }); ui.shake(0.3); if (live) sound.play('land'); }
    else if (e.type === 'smash') { burst(e.p, 44, ['#c97a4a', '#ffd9a8', '#8f3a1c', '#5a2414'], 9, { size: 0.36, life: 0.8, grav: 11, up: 3 }); burst(e.p, 40, ['#8c1030', '#c2183f', '#ff6f7f'], 6.5, { size: 0.3, life: 0.75, grav: 10, up: 3.5, glow: 1.2 }); ui.shake(0.45); ui.rush(0.4); if (live) { sound.play('smash'); if (e.n < e.of) ui.toast(`Jar ${e.n} of ${e.of} smashed`); else if (e.n === e.of) { ui.cheer('Cellar raid!', 1700); sound.play('gold'); } } }
    else if (e.type === 'mate') { burst(e.p, 60, [...GOLDS, '#c4291a', '#fff0cc'], 10, { size: 0.32, life: 0.9, glow: 1.8, up: 4, grav: 6 }); ui.shake(0.5); if (live) { ui.cheer('Checkmate!', 1700); sound.play('mate'); } }
    else if (e.type === 'star') { burst(e.p, 46, ['#fff2b8', '#ffd35a', '#bcd8ff', '#ffffff'], 8, { size: 0.28, life: 0.8, glow: 2.2, grav: 2 }); if (live) { sound.play('star', e.n); if (e.n < e.of) ui.toast(`Star ${e.n} of ${e.of}`); else { ui.cheer('The Dipper shines!', 2000); sound.play('gold'); } } }
    else if (!live) return false;
    else if (e.type === 'thud') { if (!hinted && !game.jars) { hinted = true; ui.toast('Charge at the jars to smash them'); } }
    else if (e.type === 'alarm') ui.toast('The guards are awake!');
    else if (e.type === 'struck') { if (e.n < e.of) ui.toast(`Drum ${e.n} of ${e.of}`); sound.play('struck', e.n); }
    else if (e.type === 'thunder') { feats.storm(); ui.cheer('Thunder!', 1700); }
    else if (e.type === 'pearl') { ui.toast('Catch the pearl!'); sound.play('pearl'); }
    else if (e.type === 'pearled') { burst(e.p, 60, [...GOLDS, '#a8ffe0', '#ffffff'], 9, { size: 0.32, life: 0.9, glow: 2, grav: 3 }); ui.shake(0.25); ui.toast('Dragon pearl!'); sound.play('gold'); }
    else if (e.type === 'shave') { burst(e.p, 44, GOLDS, 7, { size: 0.24, life: 0.7, glow: 2 }); ui.shake(0.18); sound.play('shave', e.n); if (e.n === e.of) { ui.cheer('Untouchable!', 1700); } else ui.toast(`Close shave! ${e.n} of ${e.of}`); }
    else if (e.type === 'lost') { burst(e.p, 24, GOLDS, 3, { size: 0.26, life: 0.7, glow: 1.6, up: 2 }); ui.toast('The pearl got away'); sound.play('lost'); }
    else return false;
    return true;
  }

  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: SUN, beam: sky.beam, hour: setHour, hourAt, handle, stage, life, feats, M,
    palette: { loot: PINKS, gold: GOLDS, party: PARTY, boost: GOLDS, flag: ['#ffe08a', '#7dffc9'] }, dust: (ball) => DUST[feel(ball)], feel,
    get storm() { return feats; },
    clear() { life.sleep(); feats.clear(); hinted = false; },
    dispose() { env.dispose(); },
    frame({ dt, t, sim, ballPos, pose, paused, hour }) {
      if (hour > 0.3 && !paused && Math.random() < dt * 16 * hour) { const p = game.ball.p, a = Math.random() * 6.283, r = 3 + Math.random() * 11; fx.emit([p[0] + Math.cos(a) * r, p[1] - 1.5 + Math.random() * 4, p[2] - 4 + Math.sin(a) * r], [Math.random() - 0.5, 0.35 + Math.random() * 0.4, Math.random() - 0.5], '#ffe27a', { size: 0.15, life: 2.6, glow: 2.2, drag: 0.1 }); } // fireflies
      stage.update(t, dt, sim, ballPos); (far ??= thin(stage.root))(camera.position);
      peaches.update(dt, t, game.got, game.ball.p);
      if (!paused) { ink.update(dt, sim, game); bombs.update(dt, game, fx); life.update(t, dt, game, reactions); ghost.update(dt, t, pose, game.ball.p); feats.update(dt, t, game, fx, camera.position, (i) => { ui.shake(0.4); if (ui.live()) sound.play('thunder', 1 - i * 0.12); }); }
      stage.veil.material.uniforms.open.value += ((game.state === 'goal' ? 1 : 0) - stage.veil.material.uniforms.open.value) * (1 - Math.exp(-5 * dt));
      glow.position.set(ballPos.x, ballPos.y + 1.1, ballPos.z);
    },
    scenery(t, ballPos) { sky.update(t, camera, ballPos.toArray()); pines.userData.lod(camera.position, 60, 380); petals.material.uniforms.eye.value.copy(camera.position); },
  };
}

// What the little map shows besides the road itself.
const map = (L) => { const Z = L.zones, P = L.paths; return {
  lines: [[P.spur, 2, 'a'], [P.nest, 4, 'a'], [P.ledge, 3, 'a']],
  rounds: [...L.parasols.map(({ c }) => [c, 4.4, 'b']), [L.lotus.c, 2.4, 'a'], ...L.nimbus.map((n) => [[n.x, 0, L.lotus.c[2]], 2.6, 'n']), ...Z.lotus.leaves.map((l) => [l.c, 2.4, l.bloom ? 'b' : 'a']), ...Z.dial.gears.map((g) => [g.c, g.R, 'd']), [Z.gale.soft, Z.gale.Rc, 'n'], [L.plaza.c, L.plaza.r, 'a']],
}; };

export default {
  id: 'peach', save: 'peach-heist-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, marks: LANDS, moods: MOOD, map, build,
  keep: ['alarm', 'struck', 'thunder', 'pearled', 'shaves'],
  look: { exposure: 1.04, bloom: [0.26, 0.55, 1.05], shade: { k: 0.8, tint: [0.04, 0.09, 0.16] }, grade: { lift: [0.0, 0.006, 0.016], gain: [1.02, 1.005, 0.985], rich: 0.1, punch: 0.16 } },
  text: {
    title: 'Peach <br>Heist', many: 'Peaches', golds: 'Golden peaches', gold: 'Golden peach!', win: 'Heist complete!', drill: 'Now do it all the way from the garden.', paused: 'The guards are pretending not to look.',
    blurb: "The immortals' peaches are ripe, and you were not invited. Tilt the heavens, roll the Monkey King through the garden, and carry him all the way to the moon gate. Every flag you reach adds time to the clock.",
    symbol: '<path d="M12 6.2C9 3.6 2.6 5.4 2.8 12.2c.2 5.600 5.400 9 9.200 9.600 3.800-.6 9-4 9.200-9.600C21.400 5.400 15 3.600 12 6.200z" fill="#ff8f78"/><path d="M12 6.200c-2.800 3-3.400 8.600-.6 13" fill="none" stroke="#d8503c" stroke-width="1.300" stroke-linecap="round"/><path d="M12 6.200C12 2.600 15.400 1 19.400 1.600 18.600 5 15.600 6.800 12 6.200z" fill="#3cb878"/>',
  },
};
