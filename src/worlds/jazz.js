// World 4: Midnight Strut. A paper city that moves in time with its own music, and Pockets the cat, who is late.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel } from './jazz/course.js';
import { Game, SOLO } from './jazz/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './jazz/words.js';
import { materials } from './jazz/look.js';
import { buildSky, skyMaterial } from './jazz/sky.js';
import { buildStage } from './jazz/dress.js';
import { pockets, buildLoot } from './jazz/cast.js';
import { tune } from './jazz/tunes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (a, n) => ((a % n) + n) % n;
const GOLDS = ['#ffd35a', '#fff2b8', '#ffab2e'], INKS = ['#ff4f8b', '#38d6d8', '#ffc04d', '#ff8a3c', '#ffeccb', '#a98bff'], SPARK = ['#fff6d8', '#ffc04d', '#ff8a3c'], PAPER = ['#ffeccb', '#fff6e2', '#e9d3a4'], STEAM = ['#e8dcff', '#c9b8f2', '#ffffff'];
const DUST = {
  stone: { c: ['#c8bdf2', '#a99ae4', '#ffeccb'], size: 0.24, glow: 1, from: 6 }, iron: { c: SPARK, size: 0.15, glow: 2.2, from: 6 }, key: { c: ['#ffffff', '#ff9fc0', '#8ff0ee'], size: 0.18, glow: 1.5, from: 5 }, glass: { c: ['#ff4f8b', '#38d6d8', '#ffffff'], size: 0.17, glow: 2.2, from: 4 }, carpet: { c: ['#ff9ab0', '#ffc04d'], size: 0.22, glow: 1, from: 6 }, cloth: { c: ['#fff3dd', '#ff9ab0', '#8fdfe0'], size: 0.26, glow: 1.1, from: 5 },
  vinyl: { c: ['#a98bff', '#38d6d8', '#ffffff'], size: 0.17, glow: 1.6, from: 4 }, skin: { c: PAPER, size: 0.24, glow: 1.1, from: 5 }, page: { c: PAPER, size: 0.26, glow: 1.1, from: 5 }, wood: { c: ['#efb06c', '#ffd9a0', '#ffeccb'], size: 0.2, glow: 1.1, from: 6 }, brass: { c: GOLDS, size: 0.17, glow: 1.9, from: 5 },
};

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; for (const t of Object.values(T)) if (t.isTexture) t.anisotropy = 8;
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMaterial(time)); s.add(dome); // the room the brass reflects: the evening sky, and a few warm windows
  for (let i = 0; i < 7; i++) { const a = i * 0.9, w = new THREE.Mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(...[[4, 2.4, 1], [3, 0.7, 1.6], [0.6, 2.6, 3]][i % 3]), side: THREE.DoubleSide })); w.position.set(38 * Math.cos(a), 6, 38 * Math.sin(a)); w.lookAt(0, 0, 0); s.add(w); }
  const env = pm.fromScene(s, 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.6; pm.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  const stage = buildStage(level, M, time), sky = buildSky(scene, time, M, level, stage.beat); scene.add(stage.root); stage.city(sky.U);
  const make = pockets(M), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);

  const hemi = new THREE.HemisphereLight('#b9a8ff', '#5a2f7a', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffc89a', 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#ff6fa0', 0.9); rim.position.set(-0.5, 0.25, -1); scene.add(rim); const warm = new THREE.PointLight('#ffb870', 4.5, 10, 1.6); scene.add(warm); // a little lamplight goes along with him
  const TINT = { sun: ['#ffc89a', '#ffb4c0', '#bfd0ff', '#d8d0ff'], hemi: ['#c4a8ff', '#a898ff', '#8fa8f0', '#a08cf0'], ground: ['#8a3f72', '#6a3488', '#2f5a80', '#6a2a70'], rim: ['#ff7a5a', '#ff5f9a', '#4fe0e4', '#ff4f9a'] }, KEYS = Object.fromEntries(Object.entries(TINT).map(([k, v]) => [k, v.map((c) => new THREE.Color(c))]));
  function hour(k) { sky.hour(k); const x = Math.min(2.999, Math.max(0, k * 3)), i = Math.floor(x), f = x - i, set = (c, n) => c.copy(KEYS[n][i]).lerp(KEYS[n][i + 1], f); set(sun.color, 'sun'); set(hemi.color, 'hemi'); set(hemi.groundColor, 'ground'); set(rim.color, 'rim'); }

  const burst = (...a) => fx.burst(...a), near = ui.near; let thumped = 0, noted = {}; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, thud = (gap = 0.15) => time.value - thumped > gap && ((thumped = time.value), true);
  const WHO = { piano: 'The owl on piano', bass: 'The bulldog on bass', sax: 'The alligator on sax', drums: 'The mouse on drums', trumpet: 'The goose on trumpet' }, KICK = { leg: 'Mind the legs!', shoe: 'Mind the shoes!' };
  // True when an event has been dealt with here.
  function handle(e, live) {
    if (e.type === 'hit') {
      const tag = e.body?.tag; if (['awning', 'drum', 'crash', 'black', 'note', 'signal', 'leg', 'shoe', 'cane', 'shutter', 'hat', 'key'].includes(tag)) return true; // these speak for themselves
      if (tag === 'net') { burst(e.p, 14, PAPER, 4, { size: 0.24, life: 0.5 }); if (live && thud()) sound.play('boing', 0.6); return true; }
      if (e.speed < 1.5 || !['cab', 'cabB', 'beam', 'valve', 'wing', 'car', 'barrier', 'cradle'].includes(tag)) return false;
      const k = clamp(e.speed / 9, 0.25, 1); ui.shake(0.12 * k); burst(e.p, 9, SPARK, 4, { size: 0.18, life: 0.4, glow: 2 }); if (live && thud()) sound.play('clank', k);
    }
    else if (e.type === 'join') { stage.cheer(2); for (const c of [INKS, GOLDS]) burst([e.p[0], e.p[1] + 1.4, e.p[2]], 45, c, 9, { size: 0.32, life: 1, glow: 1.7, up: 4, grav: 5 }); ui.rush(0.4); if (live) { sound.band = game.band; sound.play('join', e.i); ui.cheer(e.n === e.of ? 'The whole band!' : `${WHO[e.id]} is in!`, 2200); if (e.n === e.of) sound.play('band'); else if (e.n === 1) ui.toast('Listen: the music has a new part'); } }
    else if (e.type === 'key') { stage.key(e.j); burst([e.p[0], e.p[1] - 0.4, e.p[2]], 4, INKS, 2.4, { size: 0.2, life: 0.5, glow: 1.6, up: 2 }); if (live) sound.play('key', e.j); }
    else if (e.type === 'boing') { stage.hit(e.name); burst(e.p, 26, ['#f0384f', '#ffeccb'], 6, { size: 0.3, life: 0.6, up: 2 }); if (live) sound.play('boing'); }
    else if (e.type === 'drum') { stage.hit(`drum${e.i}`); burst(e.p, 26, PAPER, 6, { size: 0.28, life: 0.5, glow: 1.3 }); ui.shake(0.12); if (live) sound.play('drum', e.i); }
    else if (e.type === 'crash') { stage.hit('crash'); burst(e.p, 60, GOLDS, 10, { size: 0.26, life: 0.8, glow: 2.2 }); ui.shake(0.3); if (live) { sound.play('crash'); if (e.fresh) ui.cheer('Crash!', 1600); } }
    else if (e.type === 'plonk') { burst(e.p, 8, ['#a98bff', '#ffffff'], 3, { size: 0.22, life: 0.4 }); if (live) { sound.play('plonk'); note('plonk', 'Wrong note. Keep to the white keys'); } }
    else if (e.type === 'note') { stage.knock(e); burst(e.p, 18, INKS, 6, { size: 0.26, life: 0.7, glow: 1.4, up: 3 }); if (live) sound.play('note', e.l); }
    else if (e.type === 'clang') { burst(e.p, 44, SPARK, 9, { size: 0.2, life: 0.7, glow: 2.4, up: 2 }); ui.shake(0.45); if (live) sound.play('clang'); }
    else if (e.type === 'honk') { stage.hit(e.name); burst(e.p, 24, SPARK, 6, { size: 0.24, life: 0.5, glow: 1.8 }); ui.shake(0.4); if (live) sound.play('honk'); }
    else if (e.type === 'kicked') { stage.hit(e.name); burst(e.p, 26, e.tag === 'hat' ? GOLDS : ['#ff6f9c', '#ffeccb', '#ffc04d'], 7, { size: 0.28, life: 0.6, glow: 1.4 }); ui.shake(0.35); if (live) { sound.play(e.tag === 'hat' ? 'crash' : 'kicked', 0.6); if (KICK[e.tag]) note(e.tag, KICK[e.tag]); } }
    else if (!live) return false;
    else if (e.type === 'gliss') { stage.cheer(); burst(e.p, 80, INKS, 11, { size: 0.32, life: 1.1, glow: 1.7, up: 4 }); ui.cheer('Every white key!', 2000); sound.play('gliss'); }
    else if (e.type === 'taxi') { burst(e.p, 60, ['#ffc22e', '#241a56', '#ffffff'], 9, { size: 0.3, life: 0.9, up: 4 }); ui.cheer('Free ride!', 1800); sound.play('taxi'); }
    else if (e.type === 'aboard') { sound.play('aboard'); note('train', 'Sit tight, and duck the signals'); }
    else if (e.type === 'lit') { sound.play('lit', e.n); if (e.n === 0) note('lit', `Stay in the light for ${SOLO} seconds`); }
    else if (e.type === 'solo') { stage.cheer(4); burst(e.p, 100, [...GOLDS, ...INKS], 12, { size: 0.34, life: 1.3, glow: 1.8, up: 5, grav: 6 }); ui.cheer('What a solo!', 2200); sound.play('solo'); }
    else if (e.type === 'roll') { stage.cheer(3); burst(e.p, 80, INKS, 11, { size: 0.32, life: 1.1, glow: 1.6, up: 4 }); ui.cheer('Six-drum fill!', 2000); sound.play('roll'); }
    else return false;
    return true;
  }

  // The city's own noises, each on its beat: doors, records, valves, beams, neon, footsteps, the clock.
  const Z = level.zones, was = {}, turned = (id, n, p, reach, name, arg) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, arg ?? 0.2 + 0.8 * k); } was[id] = n; };
  let gone = 0;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length * 1.04 - 0.02, 0, 1), palette: { loot: INKS, gold: GOLDS, party: INKS, boost: ['#ff4f8b', '#ffeccb', '#ffc04d'], flag: ['#ff6f9c', '#5ff0ee'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.stone,
    clear() { stage.clear(); noted = {}; }, dispose() { sound.band = null; env.dispose(); sky.dispose(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p); warm.position.set(ballPos.x, ballPos.y + 2.4, ballPos.z); if (paused) return;
      sound.band = ui.mode === 'title' ? null : game.band; ghost.update(dt, t, pose, game.ball.p);
      if (game.on('hotel', -6, 2)) Z.hotel.doors.forEach((d, i) => turned(`d${i}`, Math.floor((sim + d.off) / d.P), d.c, 20, 'swish'));
      if (game.on('flip', -6, 4)) Z.flip.discs.forEach((d, i) => turned(`f${i}`, Math.floor((sim - d.off) / Z.flip.P), d.c, 20, 'flip'));
      if (game.on('brass', -4, 4)) Z.brass.list.forEach((q, i) => turned(`v${i}`, q.up(sim) > 0.5, q.p, 22, 'valve'));
      if (game.on('steel', -4, 4)) Z.steel.list.forEach((q, i) => turned(`b${i}`, Math.floor(q.n(sim) + 0.01), q.c, 26, 'clank'));
      if (game.on('neon', -4, 4)) { let k = 0; for (const q of Z.neon.list) if (q.c === 0) k = Math.max(k, near(q.p, 22)); turned('n', Math.floor(sim / 2), game.ball.p, 30, 'buzz', 0.25 + 0.5 * k); }
      if (game.on('bass', -4, 4)) Z.bass.pairs.forEach((q, i) => { const w = q.where(sim); if (w.lift > 0.02) was[`s${i}`] = 1; else if (was[`s${i}`]) { was[`s${i}`] = 0; const p = Z.bass.fr[Math.round(clamp(w.s / Z.bass.L, 0, 1) * (Z.bass.fr.length - 1))].p, k = near(p, 20); if (k > 0.05 && ui.live()) sound.play('step', k * 0.7); } });
      if (game.on('tower', -4, 4)) Z.tower.shutters.forEach((q, i) => turned(`h${i}`, q.down(sim) > 0.8, q.p, 22, 'clank'));
      if (game.on('club', -4, 40)) Z.club.canes.forEach((q, i) => turned(`c${i}`, q.down(sim) > 0.8, q.p, 22, 'swish'));
      if (game.on('train', 0, 2) && game.ball.ground?.tag === 'car' && (gone += dt) > 0.05) { gone = 0; const { p, v } = game.ball, sp = Math.hypot(...v); if (sp > 5) for (const k of [-1, 1]) fx.emit([p[0] + k * 2.4 * Math.cos(game.yaw), p[1] - 3.6, p[2] - k * 2.4 * Math.sin(game.yaw)], [(Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 3], SPARK[(Math.random() * 3) | 0], { size: 0.16, life: 0.5, glow: 2.4, grav: 7 }); }
      if (game.light > 0 && Math.random() < dt * 24) { const p = game.ball.p, a = Math.random() * 6.283; fx.emit([p[0] + Math.cos(a) * 1.8, p[1] - 0.4, p[2] + Math.sin(a) * 1.8], [0, 1.6, 0], GOLDS[(Math.random() * 3) | 0], { size: 0.2, life: 0.9, glow: 2, grav: -0.6 }); }
      if (game.on('tower', 0, 0)) for (const q of Z.tower.vents) if (mod(sim + q.off, q.P) < q.on && Math.random() < dt * 14 && near(q.p, 26) > 0) fx.emit([q.p[0] + (Math.random() - 0.5), q.p[1] + 0.4, q.p[2] + (Math.random() - 0.5)], [(Math.random() - 0.5) * 1.4, 5 + Math.random() * 3, (Math.random() - 0.5) * 1.4], STEAM[(Math.random() * 3) | 0], { size: 0.7, life: 0.7, glow: 0.8, grav: 2 });
    },
    scenery(t) { sky.update(t, camera); },
  };
}

// What the little map shows besides the road itself.
const map = (L) => { const Z = L.zones; return { lines: [...Z.cross.list.map((q) => [[{ p: q.W(-22, 0, q.L / 2) }, { p: q.W(22, 0, q.L / 2) }], 11, 'b'])], rounds: [...Z.flip.discs.map((q) => [q.c, Z.flip.R, 'n']), ...Z.drums.spots.map((q) => [q.p, q.r, 'd']), ...Z.brass.spots.map((p) => [p, Z.brass.R, 'd']), [Z.club.c, 11, 'a'], ...L.players.map((q) => [q.p, 1.6, 'n'])] }; };

const CSS = `[data-world=jazz]{--ink:#241a56;--red:#d42a63;--deep:#5a1a5c;--gold:#ffc04d;--silk:#ffeccb;--teal:#147a86;--shade:18 13 46;--dim:12 8 36;--drop:#4a3392;--drop2:#241a56;--row:#ffd9b8;--face:"Limelight"}
[data-world=jazz] h1{letter-spacing:0;zoom:.82}[data-world=jazz] #plaque{border-radius:0 0 4px 4px}`;

export default {
  id: 'jazz', save: 'midnight-strut-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['band', 'gliss', 'taxi', 'crashed', 'rolled', 'soloed', 'honks', 'kicks'],
  look: { exposure: 1, bloom: [0.42, 0.55, 1.0], shade: { k: 0.85, tint: [0.07, 0.02, 0.20] }, grade: { lift: [0.016, 0.0, 0.04], gain: [1.04, 1.0, 0.96], rich: 0.1, punch: 0.16 }, css: CSS },
  text: TEXT,
};
