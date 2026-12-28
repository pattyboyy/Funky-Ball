// World 13: Marginal Gains. A snail in a helmet has lived in the margins of a book for seven hundred pages. Tonight, with the monk at supper and the ink still wet, he means to get into the picture.
import * as THREE from 'three';
import { steady } from '../bend.js';
import { buildLevel, feel, BEAT, PAPER } from './quire/course.js';
import { Game } from './quire/rules.js';
import { BADGE, LANDS, SEALS, RANKS, TEXT } from './quire/words.js';
import { materials } from './quire/look.js';
import { buildSky } from './quire/sky.js';
import { buildStage } from './quire/dress.js';
import { PANELS } from './quire/page.js';
import { dawdle, buildLoot } from './quire/cast.js';
import { tune } from './quire/tunes.js';
import { onPath } from '../shapes.js';
import { buildGhost } from '../actors.js';
import { Fx } from '../fx.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), num = (name) => +(name?.match(/\d+/)?.[0] ?? 0);
const REDS = ['#e8361c', '#ff7a5a', '#ffd25a'], GOLDS = ['#ffcf4a', '#fff2b8', '#f0a02a'], PARTY = ['#e8361c', '#2f62d8', '#ffc83a', '#3a9a5a', '#fff4dc', '#e58f96'], INKS = ['#1c1210', '#3a2a2a', '#4a3a5a'], PAPERS = ['#f4e4bc', '#fff8e4', '#e0c48a'], WAX = ['#d02418', '#ff6a4a', '#a01410'], WATER = ['#ffffff', '#8ab8ec', '#3a6ad0'], LEAFY = ['#5aa03a', '#a8d060', '#2f7a3a'], FIRE = ['#ffe05a', '#ff8a2a', '#e8361c'], BRICK = ['#d87a4a', '#f0d8b4', '#a85030'], STONE = ['#e8dcc8', '#b8a898', '#ffffff'];
const DUST = { leaf: { c: PAPERS, size: 0.11, glow: 0.8, from: 6 }, wax: { c: WAX, size: 0.12, glow: 0.9, from: 5 }, wood: { c: LEAFY, size: 0.12, glow: 0.8, from: 6 }, scale: { c: ['#5ad0b0', '#ffe08a'], size: 0.11, glow: 1, from: 6 }, stone: { c: STONE, size: 0.13, glow: 0.7, from: 6 }, turf: { c: ['#8ac84a', '#ffffff', '#4a8a3a'], size: 0.13, glow: 0.7, from: 5 }, gold: { c: GOLDS, size: 0.13, glow: 1.8, from: 2 } };

function build({ renderer, scene, camera, time, level, game, sound, ui }) {
  const M = materials(), T = M.T; void renderer;
  const stage = buildStage(level, M, time), sky = buildSky(level, stage.root); scene.add(stage.root);
  const make = dawdle(), hero = make(time), ghost = buildGhost(time, make), loot = buildLoot(level, stage.root), fx = new Fx(stage.root, T.dot); scene.add(steady(hero.root)); stage.root.add(hero.mark, ghost.root);
  // The evening sun, through the window. All the light in the scene does is say what stands in the shade; what colour that makes it is up to the paint.
  const sun = new THREE.DirectionalLight('#ffffff', Math.PI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 40, far: 130 }); scene.add(sun, sun.target); scene.background = sky.fog;
  const hour = (k) => sky.at(k * level.length), Z = level.zones;

  const burst = (...a) => fx.burst(...a), near = ui.near; let noted = {}, heard = 0; const note = (k, text) => { if (!noted[k]) { noted[k] = true; ui.toast(text); } }, first = (gap = 0.1) => time.value - heard > gap && ((heard = time.value), true), low = (p, y = 0.4) => [p[0], p[1] - y, p[2]];
  const cheer = (e, colors, text) => { burst(e.p, 90, colors, 10, { size: 0.3, life: 1.3, glow: 1.6, up: 3 }); ui.cheer(text, 2200); sound.play('fanfare'); };
  const FEATS = { wet: [REDS, 'Hot off the quill!'], sealed: [WAX, 'Safe as a seal!'], whisker: [PARTY, 'By a whisker!'], jonah: [WATER, 'Thar she goes!'], gallant: [PARTY, 'O gallant snail!'], untouched: [GOLDS, 'Not one touch!'] };
  // What hits him, how it sounds, how hard, what flies about, and what to say the first time.
  const BUMP = { hare: ['hare', 0.3, PARTY, 'Hares. Go behind them, not in front'], knock: ['knock', 0.3, INKS, 'The way through is between the strokes'], paw: ['paw', 0.8, PAPERS, 'Never where a paw has not been yet'], tail: ['tail', 0.3, PAPERS, 'Wait until the tail has swung away'], seal: ['seal', 0.5, WAX, null], slosh: ['slosh', 0.25, WATER, 'Every wave has a gap in it, and the gap moves'], cask: ['cask', 0.4, ['#c88a4a', '#ffe0a8'], 'The casks roll with the ship. Keep to the middle'], rustle: ['rustle', 0.1, PAPERS, 'Find the gap, and turn with it'], lance: ['lance', 0.8, REDS, 'They keep to their own lane. Do not'], poke: ['poke', 0.4, STONE, 'It draws back before it jabs'], beam: ['beam', 0.4, BRICK, 'Keep to the outside when the wall opens'], bite: ['bite', 0.8, FIRE, 'Go as soon as it opens'], gate: ['gate', 0.4, STONE, null] };
  const RIDE = { leaf: ['leaf', 'It droops. Keep rolling', LEAFY], whale: ['whale', 'That is no island. Be off before it dives', WATER], aboard: ['aboard', 'All aboard! Lean against the roll', WATER], planks: ['planks', 'Across, before they haul it up', STONE], ink: ['ink', 'Keep up with the quill: the ink fades behind you', INKS], strip: ['strip', 'Something is eating the road. Do not look round', PAPERS] };
  const GONE = { page: 'Down on the page. That is what the lines are for', astray: 'You have lost your place. Back to the flag', stamped: 'Stamped flat. There is a hollow in the middle of each seal' };
  // True when an event has been dealt with here.
  function handle(e, live) {
    stage.hit(e, game.world.t, time.value);
    if (e.type === 'hit') return !!(e.body?.tag && /^(hare|letter|paw|tail|signet|billow|cask|ring|rider|pike|beam|maw|door|drawbridge)$/.test(e.body.tag)); // these speak for themselves
    const say = (k, ...a) => { if (live && first()) sound.play(k, ...a); };
    if (BUMP[e.type]) { const [snd, k, colors, text] = BUMP[e.type]; burst(e.p, 22, colors, 6, { size: 0.22, life: 0.7, glow: 1 }); ui.shake(k); say(snd); if (live && text) note(e.type, text); }
    else if (RIDE[e.type]) { const [snd, text, colors] = RIDE[e.type]; burst(low(e.p), 8, colors, 2.4, { size: 0.16, life: 0.6, glow: 0.9, up: 1 }); say(snd, num(e.name)); if (live) note(e.type, text); }
    else if (e.type === 'load') { if (live && e.tag === 'treb') { sound.play('crank'); ui.cheer('Hold on to your helmet…', 1500); } }
    else if (e.type === 'launch') { burst(low(e.p), 70, PARTY, 12, { size: 0.26, life: 1, glow: 1.4, up: 3 }); ui.shake(0.9); if (live) { sound.play('loose'); ui.cheer('Up, and up…', 1300); } }
    else if (e.type === 'touchdown') { burst(low(e.p), 50, BRICK, 7, { size: 0.26, life: 0.9, glow: 0.9, up: 1.6 }); ui.shake(0.6); say('crash'); }
    else if (e.type === 'burn') { burst(e.p, 40, FIRE, 7, { size: 0.26, life: 0.8, glow: 2 }); ui.shake(0.6); if (live) { sound.play('burn'); note('burn', 'It smoulders first, and then it flares'); } }
    else if (e.type === 'hollow') { burst(low(e.p), 14, WAX, 3, { size: 0.18, life: 0.7, glow: 1, up: 1 }); say('hollow'); }
    else if (e.type === 'crossed') { if (live) { sound.play('crossed'); note('crossed', 'Changed lanes. Very wise, and not very gallant'); } }
    else if (e.type === 'spoilt') { if (live) sound.play('spoilt'); }
    else if (e.type === 'slip') { burst(low(e.p), 10, INKS, 3, { size: 0.2, life: 0.6, glow: 0.6, up: 1 }); say('blot'); if (live) note('slip', 'Wet ink. No steering in that: come at it straight'); }
    else if (e.type === 'fall') { if (e.why === 'stamped') { burst(e.p, 60, WAX, 8, { size: 0.28, life: 1, glow: 1.2, up: 2 }); ui.shake(1); if (live) sound.play('seal'); } else if (e.why === 'page') { burst(low(e.p), 40, INKS, 6, { size: 0.3, life: 1, glow: 0.6, up: 2 }); if (live) sound.play('blot'); } if (live && GONE[e.why]) note(`gone${e.why}`, GONE[e.why]); return false; }
    else if (!live) return false;
    else if (e.type === 'feat') cheer(e, ...FEATS[e.what]);
    else return false;
    return true;
  }

  const was = {}, turned = (id, n, p, reach, name, arg) => { if (n !== was[id] && was[id] !== undefined && ui.live()) { const k = near(p, reach); if (k > 0.04) sound.play(name, arg ?? k); } was[id] = n; }, on = (id) => game.on(id, -8, 8), gone = (q, sim) => (q.body?.lit ?? null) !== null; let step = 0;
  return {
    root: stage.root, beacons: stage.beacons, hero, fx, sun, sunDir: sky.sun, ending: { back: 4.2, up: -0.2, look: 0.9 }, hour, handle, stage, M, sky, feel,
    hourAt: (d) => clamp(d / level.length, 0, 1), palette: { loot: REDS, gold: GOLDS, party: PARTY, boost: ['#ffb02a', '#ffffff', '#e8361c'], flag: ['#ffd24a', '#6a9aff'] }, dust: (ball) => DUST[feel(ball)] ?? DUST.leaf,
    clear() { stage.clear(); noted = {}; }, dispose() { sky.dispose(); },
    frame({ dt, t, sim, ballPos, pose, paused }) {
      sky.update(t, dt, camera.position); stage.update(t, dt, sim, ballPos, game, camera.position); loot.update(dt, t, game.got, game.ball.p, camera.position); if (paused) return; ghost.update(dt, t, pose, game.ball.p); step += dt;
      if (on('quill')) for (const [i, q] of Z.quill.pens.entries()) { const a = q.list[0].lit === null ? -1 : sim - q.list[0].lit - q.wait, go = a > 0 && a < q.L / q.v; turned(`pen${i}`, go ? 1 + Math.floor(a * 3.4) : 0, onPath(q.fr, q.nib(a + q.wait)), 26, 'scratch'); }
      if (on('cat')) for (const e of [0, 1]) { const w = Z.cat.walk.where(e, sim); turned(`paw${e}`, w.down, w.p, 26, 'pad'); if (w.down && was[`p${e}`] !== w.i) { was[`p${e}`] = w.i; burst([w.p[0], w.p[1] + 0.2, w.p[2]], 14, PAPERS, 5, { size: 0.24, life: 0.7, glow: 0.7, up: 0.6 }); const k = near(w.p, 14); if (k > 0.1 && ui.live()) ui.shake(0.35 * k); } }
      if (on('wax')) for (const q of Z.wax.list) { const d = q.down(sim) > 0.9 ? 1 : 0; if (d && !was[`s${q.i}`]) burst([q.p[0], q.p[1] + 0.2, q.p[2]], 20, WAX, 6, { size: 0.22, life: 0.7, glow: 0.9, up: 0.8 }); was[`s${q.i}`] = d; turned(`seal${q.i}`, d, q.p, 24, 'stamp'); }
      if (on('worm')) for (const [i, q] of Z.worm.runs.entries()) { const f = q.front(sim); if (f !== null && f > 0 && f < q.L) { const p = onPath(q.fr, f); turned(`munch${i}`, Math.floor(f / 1.5), p, 24, 'munch'); if (step > 0.06) { step = 0; burst([p[0], p[1] + 0.4, p[2]], 3, PAPERS, 4, { size: 0.3, life: 0.8, glow: 0.7, up: 2 }); } } }
      if (on('ship') && gone(Z.ship.voyage)) turned('creak', Math.floor(sim / 1.65), game.ball.p, 20, 'creak'); if (on('whale')) for (const [i, q] of Z.whale.whales.entries()) turned(`dive${i}`, q.up(sim) ? 0 : 1, q.c, 30, q.up(sim) ? 'spout' : 'dive');
      { const here = on('lists'); if (here && was.lists === false && ui.live()) sound.play('horn'); was.lists = here; } // a fanfare for whoever rides in
      if (on('lists')) for (let i = 0; i < Z.lists.n; i++) { const s = Z.lists.s(i, sim); if (s !== null) turned(`ride${i}`, Math.floor(s / 3), Z.lists.pose(i, sim).p, 26, 'hooves'); }
      if (on('fort')) for (const [i, q] of Z.fort.pikes.entries()) turned(`pike${i}`, q.out(sim) > 0.5 ? 1 : 0, q.p, 18, 'poke'); if (on('babel')) for (const [i, q] of Z.babel.beams.entries()) turned(`beam${i}`, q.out(sim) > 0.5 ? 1 : 0, q.p, 18, 'beam'); if (on('mouth')) for (const [i, q] of Z.mouth.maws.entries()) turned(`maw${i}`, q.down(sim) > 0.9 ? 1 : 0, onPath(Z.mouth.fr, q.s), 26, 'bite');
      if (on('dragon') || on('mouth')) for (const [i, f] of level.flames.entries()) turned(`fire${i}`, Math.floor((sim + f.off) / f.P), f.p, 18, 'fire');
    },
    scenery() {},
  };
}

// The map is the book, open on the desk, with its pictures in it, and the way he goes drawn on.
const map = () => ({ whole: 13, box: [-206, -232, 206, 152], lines: [], rounds: [], figure: `<path class="board" d="M-204-134H204V150H-204z"/><path class="leaf" d="M-${PAPER.half} ${PAPER.head}Q-90 ${PAPER.head + 9} 0 ${PAPER.head}Q90 ${PAPER.head + 9} ${PAPER.half} ${PAPER.head}V${PAPER.tail}Q90 ${PAPER.tail + 9} 0 ${PAPER.tail}Q-90 ${PAPER.tail + 9}-${PAPER.half} ${PAPER.tail}z"/>${PANELS.map((q, i) => { const c = ['blue', 'rust', 'moss'][{ waves: 0, trellis: 0, starry: 0, meadow: 2, border: 2 }[q.mat] ?? 1]; void i; return q.round ? `<circle class="${c}" cx="${q.round[0]}" cy="${q.round[1]}" r="${q.round[2]}"/>` : `<path class="${c}" d="M${q.pts.map((p) => p.join(' ')).join('L')}z"/>`; }).join('')}<path class="rule" d="M0-118V132${[-60, -30, 0, 30, 60].map((z) => `M-134 ${z}H-34M34 ${z - 40}H56`).join('')}"/>` });

const CSS = `[data-world=quire]{--ink:#2b1a12;--red:#c8321a;--deep:#1f3a96;--gold:#f0b63a;--silk:#fbefd0;--teal:#2f8a55;--shade:40 22 12;--dim:26 14 8;--drop:#f0b63a;--drop2:#8a2414;--row:#f4e0b0;--face:"Grenze Gotisch"}
[data-world=quire] #map.whole svg{width:min(148px,23vw)}[data-world=quire] #map .figure *{stroke:none}[data-world=quire] #map .figure .board{fill:#7a2416}[data-world=quire] #map .figure .leaf{fill:#f1dfb4}[data-world=quire] #map .figure .blue{fill:#4a6ac0}[data-world=quire] #map .figure .rust{fill:#cf5a38}[data-world=quire] #map .figure .moss{fill:#86a84e}[data-world=quire] #map .figure .rule{fill:none;stroke:#c8a878;stroke-width:4}
@media(min-aspect-ratio:1/1) and (min-height:471px){[data-world=quire] #title{background:linear-gradient(to top right,rgb(var(--shade)/.94),rgb(var(--shade)/.66) 34%,rgb(var(--shade)/0) 70%)}}[data-world=quire] #title h1{font-weight:700;letter-spacing:0;font-size:clamp(56px,min(11.5vw,18.5vh),200px);line-height:.8}[data-world=quire] h1,[data-world=quire] #shout{font-weight:700;-webkit-text-stroke-width:8px;-webkit-text-stroke-color:#8a1f10;text-shadow:3px 6px 0 #2b1a12}`;

export default {
  id: 'quire', save: 'marginal-gains-', level: buildLevel, Game, seals: SEALS, ranks: RANKS, feats: 6, tune, map, build,
  marks: Object.fromEntries(LANDS.map(([n, b]) => [n, BADGE[b]])), moods: Object.fromEntries(LANDS.map(([n, , m]) => [n, m])),
  keep: ['wet', 'sealed', 'whisker', 'jonah', 'gallant', 'untouched'],
  look: { exposure: 1, bloom: [0.26, 0.5, 1.1], shade: { k: 0.8, tint: [0.22, 0.09, 0.03] }, grade: { lift: [0.01, 0.002, 0.0], gain: [1.01, 1.0, 0.985], rich: 0.1, punch: 0.12 }, css: CSS, lines: { k: 0.9, ink: [0.045, 0.018, 0.01], reach: [20, 90] } },
  text: TEXT,
};
void BEAT;
