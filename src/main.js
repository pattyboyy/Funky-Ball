// The machine every world runs in: camera, input, screens, main loop. The worlds themselves are in src/worlds/.
import * as THREE from 'three';
import { BALL, CLEAR, LEAN, finely } from './bend.js';
import { Bot, PEACH, GOLD, PER_SECOND, FALL_COST, FEAT, AGAIN_COST } from './core.js';
import { buildMap } from './map.js';
import { earned, sealRow } from './seals.js';
import { Tape, courseId } from './ghost.js';
import { Sound } from './audio.js';
import { buildLens } from './lens.js';
import { buildTouch } from './glass.js';
import { buildGlints, buildRibbon, RING, STAR } from './fx.js';
import { WORLDS } from './worlds/index.js';

const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- renderer
const time = { value: 0 }, canvas = $('view');
const say = (text) => { $('load').textContent = text; $('load').hidden = false; };
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); } catch (e) { say('This browser has no 3D graphics to spare just now. Close this tab and open the page again.'); throw e; }
// Should the graphics card let go of the page, it is picked up again where it was; if it cannot be, that is said.
canvas.addEventListener('webglcontextlost', () => { if (mode === 'play') { mode = 'pause'; show('paused'); } const t = setTimeout(() => say('The graphics card has dropped the picture. Close this tab and open the page again.'), 4000); canvas.addEventListener('webglcontextrestored', () => clearTimeout(t), { once: true }); });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);

// The world in play. `pack` is what src/worlds/ gives us, `view` everything it has built to look at.
let pack = null, view = null, scene = null, level = null, game = null, demo = null, entering = null, touch = null, ribbon = null, glints = null;

const lens = buildLens(renderer), draw = () => lens.render(scene, camera, view?.beam ?? view?.sky?.beam);

let quality = 1;
function resize() {
  const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, pr = Math.min(devicePixelRatio || 1, 2) * quality;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  lens.size(w * pr, h * pr);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (view) view.fx.points.material.uniforms.scale.value = h * pr * 0.9;
}
new ResizeObserver(resize).observe(canvas); resize();

// ---------------------------------------------------------------- input
const keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
const KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'soft', ShiftRight: 'soft' };
addEventListener('keydown', (e) => {
  if (!view) return;
  if (KEY[e.code] && mode !== 'title') { keys.add(KEY[e.code]); e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyM') mute();
  else if (e.code === 'KeyG') toggleGhost();
  else if (e.code === 'KeyR' && mode !== 'title') begin(practice);
  else if (!$('flags').hidden) { if (e.code === 'Escape') show('title'); }
  else if (e.code === 'Escape' || e.code === 'KeyP') pause();
  else if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (mode === 'title' || mode === 'result') carryOn(); else if (mode === 'pause') pause(); }
});
addEventListener('keyup', (e) => keys.delete(KEY[e.code]));
addEventListener('blur', () => { keys.clear(); if (mode === 'play') pause(); });
canvas.addEventListener('pointerdown', (e) => { if (stick.id !== null) return; Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); try { canvas.setPointerCapture(e.pointerId); } catch {} drawStick(); });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; const R = 72; let x = (e.clientX - stick.ox) / R, y = (e.clientY - stick.oy) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; drawStick(); });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; drawStick(); } });
function drawStick() {
  const s = $('stick'); s.hidden = stick.id === null || mode !== 'play';
  s.style.transform = `translate(${stick.ox}px,${stick.oy}px)`; s.firstElementChild.style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`;
}
let padStart = false;
function readInput() { // x right, y forward, inside the unit circle
  let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + stick.x, y = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0) - stick.y;
  for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) {
    const d = (v) => (Math.abs(v) < 0.14 ? 0 : v); x += d(p.axes[0] ?? 0); y -= d(p.axes[1] ?? 0);
    const s = p.buttons[9]?.pressed || (mode !== 'play' && p.buttons[0]?.pressed);
    if (s && !padStart) { if (mode === 'title' || mode === 'result') carryOn(); else pause(); } padStart = s;
  }
  const l = Math.hypot(x, y), k = (l > 1 ? 1 / l : 1) * (keys.has('soft') ? 0.45 : 1);
  return [x * k, y * k];
}

// ---------------------------------------------------------------- flow
const sound = new Sound();
let mode = 'title', shake = 0, rush = 0, blaze = 0, lastTick = 0, toastT = 0, hour = 0;
const cam = { yaw: 0, slope: 0, roll: 0, pos: new THREE.Vector3(0, 12, 20), look: new THREE.Vector3(), fov: 60, shot: 0, cut: 0 };

// The best run of each world is kept in this browser when it allows that, and otherwise until the page closes.
const spare = {}, keep = { get(k) { try { return localStorage.getItem(k) ?? spare[k] ?? null; } catch { return spare[k] ?? null; } }, set(k, v) { spare[k] = v; try { localStorage.setItem(k, v); } catch {} } };
const store = { get: (k) => keep.get(pack.save + k), set: (k, v) => keep.set(pack.save + k, v) };
let course = '', map = () => {}, best = 0, rival = null, tape = null, seals = new Set(), racing = keep.get('peach-heist-race') !== 'off', splitT = 0, totals = { plain: 0, gold: 0 }, flagNames = [];
let practice = -1, lead = 0, reached = -1; // the flag practised from, how far into its run the ghost was there, and the farthest flag ever reached
const elapsed = () => game.elapsed;

// What a world may ask of the machine.
const ui = {
  shout, toast, calm,
  cheer(text, ms = 1700) { toastT = 0; shout(text, ms, 'go'); },
  shake(v) { shake = Math.max(shake, v); }, rush(v) { rush = Math.max(rush, v); },
  turn(yaw) { cam.yaw = yaw; cam.slope = 0; cam.jump = true; view.hero.face(yaw); }, flash(v) { if (!calm) blaze = v; }, // a new heading all at once, and a burst of white to hide the join
  gauge(label) { const d = document.createElement('div'); d.id = 'gauge'; d.innerHTML = `<small>${label}</small> <b></b>`; $('bag').after(d); const b = d.lastChild; return { set(v) { b.textContent = v; }, remove() { d.remove(); } }; }, // one more dial beside the usual ones
  near: (p, r) => near(p, r), live: () => mode === 'play', get mode() { return mode; }, get hour() { return hour; },
};

const pause4 = () => new Promise((go) => { let done = false; const f = () => { if (!done) { done = true; go(); } }; requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 120); }); // let the cover be painted first
function dispose() { // give back everything the last world held on the graphics card
  if (!view) return;
  const seen = new Set(), drop = (x) => { if (x && !seen.has(x)) { seen.add(x); x.dispose?.(); } };
  scene.traverse((o) => {
    if (o.isInstancedMesh || o.isLight) o.dispose?.();
    drop(o.geometry); for (const g of Object.values(o.userData)) if (g?.isBufferGeometry) drop(g);
    for (const m of [o.material].flat()) if (m && !seen.has(m)) { for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u?.value)]) if (v?.isTexture) drop(v); drop(m); }
  });
  for (const t of Object.values(view.M?.T ?? {})) if (t?.isTexture) drop(t); // the ones only a shader knows about
  view.dispose?.(); scene.clear(); renderer.renderLists.dispose(); view = null;
}
async function enter(id) {
  const w = WORLDS.find((q) => q.id === id) ?? WORLDS[0], cover = $('load'), ticket = (entering = {}); mode = 'title';
  document.documentElement.dataset.world = w.id; cover.innerHTML = `<div><i style="--c:${w.colors[2]}"><svg viewBox="0 0 64 64" aria-hidden="true">${w.emblem}</svg></i><span>${w.wait}</span></div>`; cover.style.background = `radial-gradient(circle at 50% 42%,${w.colors[0]},${w.colors[1]} 78%)`; cover.hidden = false; await pause4();
  const face = Promise.race([Promise.all(['64px "Lilita One"', w.font && `64px "${w.font}"`].filter(Boolean).map((f) => document.fonts?.load(f))).catch(() => {}), new Promise((go) => setTimeout(go, 1500))]); // signs are painted once, so their lettering has to be here first
  const [next] = [(await w.load()).default, await face]; if (entering !== ticket) return;
  dispose(); pack = next; keep.set('tumbleworlds-world', w.id);
  scene = new THREE.Scene(); time.value = 0;
  level = pack.level(); game = new pack.Game(level); demo = new Bot(level); level.pack = pack;
  lens.use(pack.look);
  view = pack.build({ renderer, scene, camera, time, level, game, sound, ui });
  touch = buildTouch(pack.look.shade?.tint); ribbon = buildRibbon(pack.look.ribbon ?? view.palette.boost); glints = buildGlints(level.peaches, [view.palette.loot[1] ?? view.palette.loot[0], view.palette.gold[0]], time, pack.look.glint); scene.add(touch.mesh, ribbon.mesh, glints.mesh); finely(scene);
  sound.tune(pack.tune); course = courseId(level); map = buildMap(level, $('map').firstElementChild, pack.map?.(level));
  best = +store.get('best') || 0; rival = Tape.load(store.get('ghost'), course); seals = new Set((store.get('seals') ?? '').split(',').filter((s) => pack.seals.some((q) => q.id === s)));
  reached = rival ? level.checkpoints.length - 1 : Math.min(level.checkpoints.length - 1, parseInt(store.get('flag') ?? -1, 10));
  flagNames = level.checkpoints.map((c) => level.sections.filter((q) => q.at !== undefined && q.at <= c.s + 6).at(-1).name);
  totals = { plain: level.peaches.filter((p) => !p.gold).length, gold: level.peaches.filter((p) => p.gold).length };
  const T = pack.text; $('skin').textContent = pack.look.css ?? ''; lens.veil.value.set(...getComputedStyle(document.documentElement).getPropertyValue('--shade').trim().split(/\s+/).map((v) => +v / 255 * 1.15 + 0.09)); $('loot').innerHTML = T.symbol; $('name').innerHTML = T.title; $('blurb').textContent = T.blurb; $('rest').textContent = T.paused;
  $('goldRow').innerHTML = Array.from({ length: totals.gold }, () => '<svg viewBox="0 0 24 24"><use href="#loot"/></svg>').join(''); $('goldRow').className = totals.gold > 10 ? 'many' : ''; $('goldRow').style.setProperty('--n', Math.ceil(totals.gold / 2)); $('total').textContent = '/' + totals.plain;
  $('toast').textContent = ''; resize(); toTitle(); advance(1 / 60);
  // Every shader the world has is made ready behind the cover, as many at once as the machine can manage, so nothing stops to be built on the way round.
  renderer.setRenderTarget(lens.raw); const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await Promise.race([ready, new Promise((go) => setTimeout(go, 12000))]); if (entering !== ticket) return;
  draw(); cover.hidden = true; if (mode === 'title') { const had = document.activeElement?.closest?.('#worlds'); show('title'); if (had) $('worlds').querySelector('[aria-current]')?.focus({ preventScroll: true }); } settled = false; slow = frames = before = 0;
}
function showWorlds() {
  $('worlds').innerHTML = WORLDS.map((w, i) => { const s = +keep.get(w.save + 'best') || 0, n = (keep.get(w.save + 'seals') ?? '').split(',').filter(Boolean).length; return `<li><button class="world" data-id="${w.id}" style="--a:${w.colors[0]};--b:${w.colors[1]};--c:${w.colors[2]}" ${w.id === pack.id ? 'aria-current="true"' : ''}><svg viewBox="0 0 64 64" aria-hidden="true">${w.emblem}</svg><span><b>${w.name}</b><small>${s ? `Best ${s.toLocaleString('en')}${n ? `, ${n} seal${n > 1 ? 's' : ''}` : ''}` : 'Not finished yet'}</small></span></button></li>`; }).join(''); [...$('worlds').children].forEach((li, i) => li.style.setProperty('--i', i));
}

function split(i) { // how you stand against the ghost at this checkpoint
  const now = elapsed() + lead, was = rival?.splits[i]; if (tape) tape.splits[i] = now;
  if (!racing || !(was > 0) || (practice >= 0 && !lead)) return;
  const d = now - was; $('split').textContent = Math.abs(d) < 0.05 ? 'Neck and neck' : `${Math.abs(d).toFixed(1)} s ${d < 0 ? 'ahead' : 'behind'}`; $('split').className = 'on ' + (d < 0.05 ? 'up' : 'down'); splitT = 3;
}
function race(on = !racing) { racing = on; $('race').textContent = on ? 'Ghost on' : 'Ghost off'; $('race').setAttribute('aria-pressed', String(on)); if (!on) $('split').className = ''; }
function toggleGhost() { race(); keep.set('peach-heist-race', racing ? 'on' : 'off'); }
function showSeals() { $('shelf').hidden = !seals.size; $('shelf').innerHTML = sealRow(seals, [], false, pack.seals); $('shelf').setAttribute('aria-label', `${seals.size} seals earned`); }
function showFlags() {
  $('flagList').innerHTML = flagNames.map((name, i) => { const open = i <= reached; return `<li><button class="flag" data-i="${i}" ${open ? '' : 'disabled'}><b aria-hidden="true">${open ? pack.marks[name] ?? i + 1 : '?'}</b><span>${open ? name + (flagNames.indexOf(name) < i ? `, part ${i - flagNames.indexOf(name) + 1}` : '') : 'Not reached yet'}</span></button></li>`; }).join('');
  show('flags'); $('flagList').querySelector(`[data-i="${reached}"]`)?.focus({ preventScroll: true });
}
let lift = 0.34; // how far above the middle he stands while the words are along the bottom: half way between them and the list of worlds
function clearWords() { const w = $('worlds'), top = $('name').offsetTop; if (top > 0) lift = clamp(1 - (w.offsetTop + w.offsetHeight + top) / innerHeight, 0.1, 0.72); }
addEventListener('resize', () => mode === 'title' && clearWords());
function show(id) { if (id === 'title') { $('title').hidden = true; void $('title').offsetWidth; /* so that its entrance plays again */ showSeals(); showWorlds(); $('practice').hidden = reached < 0; } for (const s of ['title', 'flags', 'paused', 'result']) $(s).hidden = s !== id; if (id === 'title') { clearWords(); const box = $('worlds'), on = box.querySelector('[aria-current]'); if (on) box.scrollLeft = on.parentElement.offsetLeft - (box.clientWidth - on.offsetWidth) / 2; } // the chosen world in view when they lie in a row
  document.body.classList.toggle('playing', id === null); }
function begin(from = -1) {
  sound.start(); practice = from; if (from < 0) game.reset(); else game.startAt(from); lead = from < 0 ? 0 : rival?.splits[from] ?? 0; $('tag').hidden = from < 0;
  view.clear(); fresh(); tape = from < 0 ? new Tape(course) : null; splitT = 0; $('split').className = ''; mode = 'play'; show(null); lastTick = 0;
  view.beacons.forEach((b, i) => b.lit(i <= from));
  setHour(view.hourAt(game.at)); behind(); shout('Ready', 1400); hud(true); canvas.focus?.();
}
function fresh() { ribbon?.clear(); }
function setHour(k) { hour = k; view.hour(k); }
function behind() { cam.yaw = game.yaw; cam.slope = 0; view.hero.face(game.yaw); }
function carryOn() { // time ran out, but the way back to the last flag is open
  if (game.state !== 'timeup') return begin(practice);
  sound.start(); game.carryOn(); mode = 'play'; show(null); lastTick = 0; keys.clear(); behind(); shout('Ready', 1300); hud(true); canvas.focus?.();
}
function pause() {
  if (mode === 'play') { mode = 'pause'; show('paused'); } else if (mode === 'pause') { sound.start(); mode = 'play'; show(null); keys.clear(); }
}
function toTitle() { mode = 'title'; lens.still.value = 1; lens.iris.value = 0.011; tape = null; practice = -1; game.reset(); view.clear(); setHour(0); demo.go(0, 0); show('title'); }
function mute() { const on = sound.toggle(); for (const b of document.querySelectorAll('[data-mute]')) { b.setAttribute('aria-pressed', String(!on)); b.textContent = on ? 'Sound on' : 'Sound off'; } }
$('play').onclick = () => begin(); $('again').onclick = $('retry').onclick = () => begin(practice); $('carry').onclick = carryOn;
$('practice').onclick = showFlags; $('flagsBack').onclick = () => { show('title'); $('practice').focus({ preventScroll: true }); }; $('flagList').onclick = (e) => { const b = e.target.closest('.flag'); if (b && !b.disabled) begin(+b.dataset.i); };
$('worlds').onclick = (e) => { const id = e.target.closest('.world')?.dataset.id; if (id && id !== pack.id) enter(id).then(() => $('worlds').querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true })); };
$('resume').onclick = pause; $('race').onclick = () => toggleGhost(); race(racing); for (const b of document.querySelectorAll('[data-mute]')) b.onclick = mute; $('pauseBtn').onclick = pause; $('quit').onclick = toTitle; $('home').onclick = toTitle;

function shout(text, ms = 900, cls = '') { const e = $('shout'); e.textContent = text; e.className = ''; void e.offsetWidth; e.className = 'on ' + cls; e.style.animationDuration = ms + 'ms'; }
function toast(text) { $('toast').textContent = text; $('toast').className = 'on'; toastT = 2.4; }
const fmt = (s) => { s = Math.max(0, s); return `${Math.floor(s)}<small>.${String(Math.floor((s % 1) * 100)).padStart(2, '0')}</small>`; }, minutes = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
let seen = '';
function hud(force) {
  const k = `${game.count}|${game.gold}|${game.time.toFixed(2)}`;
  if (k === seen && !force) return;
  if (force || !seen.startsWith(`${game.count}|${game.gold}|`)) {
    $('count').textContent = game.count; [...$('goldRow').children].forEach((c, i) => c.classList.toggle('got', i < game.gold));
    if (!force) { const p = $('bag'); p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
  }
  seen = k; $('clock').innerHTML = fmt(game.time); $('plaque').classList.toggle('late', game.time < 10);
}
function gain(s) { const e = $('plus'); e.textContent = `+${s} s`; e.className = ''; void e.offsetWidth; e.className = 'on'; }

function tally(to) { // the points are counted out
  const e = $('score'), from = performance.now(), say = (n) => { e.textContent = n.toLocaleString('en'); }; e.className = ''; if (to <= 0 || matchMedia('(prefers-reduced-motion:reduce)').matches) return say(to);
  say(0); const step = (now) => { const k = clamp((now - from - 250) / 950, 0, 1); if (mode !== 'result') return; say(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); else e.className = 'pop'; }; requestAnimationFrame(step);
}
function result(won) {
  mode = 'result';
  const T = pack.text, drill = practice >= 0, s = game.score, [, rank, line] = won ? (drill ? [0, 'Practice done', T.drill] : pack.ranks.find(([n]) => s >= n)) : [0, 'Out of time', `You made it ${Math.round((100 * game.at) / level.length)}% of the way. Carry on from the last flag${drill ? '' : `, for ${AGAIN_COST.toLocaleString('en')} points`}.`];
  const record = won && !drill && s > best, first = !rival;
  if (won && tape && s > (rival?.score ?? -1)) { tape.score = s; rival = tape; store.set('ghost', tape.save()); }
  if (won) tape = null;
  $('rank').textContent = rank; $('line').textContent = line;
  const rows = [[T.many, `${game.count} of ${totals.plain}`, game.count * PEACH], [T.golds, `${game.gold} of ${totals.gold}`, game.gold * GOLD]];
  if (won) rows.push(['Time taken', minutes(game.elapsed), '']);
  if (won) rows.push(['Time left', `${game.time.toFixed(2)} s`, Math.floor(game.time * PER_SECOND)]);
  const did = game.feats; if (did) rows.push(['Feats', `${did} of ${pack.feats}`, did * FEAT]);
  if (game.falls) rows.push(['Falls', game.falls, -game.falls * FALL_COST]);
  if (game.again) rows.push(['Carried on', game.again, -game.again * AGAIN_COST]);
  $('rows').innerHTML = rows.map(([a, b, c], i) => `<tr style="--i:${i}"><th>${a}</th><td>${b}</td><td>${c.toLocaleString('en')}</td></tr>`).join('');
  $('result').classList.toggle('won', won && !drill); $('way').hidden = won; $('way').style.setProperty('--at', Math.min(1, game.at / level.length)); tally(s);
  $('best').className = record ? 'new' : ''; $('best').textContent = drill ? 'Practice runs are not saved' : record ? (first && racing ? 'New best! Race its ghost next time.' : 'New best!') : best ? `Best ${best.toLocaleString('en')}` : '';
  if (record) { best = s; store.set('best', s); }
  const now = earned(game, pack.seals), fresh = now.filter((id) => !seals.has(id));
  fresh.forEach((id, i) => { seals.add(id); setTimeout(() => mode === 'result' && sound.play('stamp', i), 480 + i * 260); });
  if (fresh.length) store.set('seals', [...seals].join(','));
  $('seals').innerHTML = sealRow(seals, fresh, true, pack.seals);
  $('carry').hidden = won; $('again').textContent = won ? 'Play again' : 'Start over'; $('again').classList.toggle('main', won);
  show('result'); $(won ? 'again' : 'carry').focus({ preventScroll: true });
}


// ---------------------------------------------------------------- what happens when something happens
function handle(ev) {
  const live = mode === 'play', { fx, palette: P } = view, T = pack.text;
  for (const e of ev) {
    if (view.handle(e, live)) continue; // the world knows best
    if (e.type === 'peach') { const c = e.gold ? P.gold : P.loot; fx.emit(e.p, [0, 0, 0], c[0], { size: e.gold ? 4.2 : 2, life: e.gold ? 0.55 : 0.32, glow: e.gold ? 2.2 : 1.3, shape: RING }); for (let i = 0; i < (e.gold ? 14 : 4); i++) { const a = i * 2.4, s = e.gold ? 3.4 : 2.2; fx.emit(e.p, [Math.cos(a) * s, 1 + (i % 3) * 1.3, Math.sin(a) * s], i % 2 ? c[1 % c.length] : '#fffbe8', { size: e.gold ? 0.5 : 0.34, life: 0.55 + (i % 4) * 0.12, glow: 1.9, grav: 1.5, drag: 2.4, shape: STAR }); } fx.burst(e.p, e.gold ? 46 : 16, e.gold ? P.gold : P.loot, e.gold ? 7 : 4, { size: e.gold ? 0.3 : 0.22, life: 0.6, glow: e.gold ? 2 : 1.2, grav: 4 }); if (live) { sound.play(e.gold ? 'gold' : 'peach'); if (e.gold) toast(T.gold); } }
    else if (e.type === 'hit') {
      if (e.speed > 3.5) { const k = clamp((e.speed - 3) / 12, 0.1, 1); shake = Math.max(shake, k * 0.3); const d = view.dust(game.ball); fx.burst(e.p, Math.round(4 + 8 * k), d.c, 2 + 3 * k, { size: 0.3, life: 0.45, up: 0.6 }); if (e.n[1] > 0.6) for (let i = 0; i < 12 + 10 * k; i++) { const a = Math.random() * 6.283, s = 2.4 + 4 * k; fx.emit([e.p[0] + Math.cos(a) * 0.3, e.p[1] + 0.08, e.p[2] + Math.sin(a) * 0.3], [Math.cos(a) * s, 0.4, Math.sin(a) * s], d.c[i % d.c.length], { size: d.size * 1.5, life: 0.5, drag: 4, glow: d.glow }); } if (live) sound.play('hit', k); }
    } else if (e.type === 'boost') {
      for (let i = 0; i < 34; i++) fx.emit([e.p[0] + (Math.random() - 0.5), e.p[1] - 0.3 + Math.random() * 0.7, e.p[2] + (Math.random() - 0.5)], e.dir.map((v) => v * (4 + Math.random() * 12) + (Math.random() - 0.5) * 4), P.boost[i % P.boost.length], { size: 0.26, life: 0.55, glow: 2, drag: 2.5 });
      rush = Math.max(rush, 0.8); shake = Math.max(shake, 0.12); if (live) sound.play('boost');
    }
    else if (!live) continue;
    else if (e.type === 'go') { shout('Go!', 800, 'go'); sound.play('go'); }
    else if (e.type === 'section') toast(e.name);
    else if (e.type === 'checkpoint') { gain(e.bonus); split(e.i); if (e.i > reached) { reached = e.i; store.set('flag', reached); } const b = view.beacons[e.i]; b.mat.uniforms.flash.value = 1.4; b.lit(true); const p = level.checkpoints[e.i].p; for (let i = 0; i < 40; i++) { const a = i * 0.157; fx.emit([p[0] + Math.cos(a) * 1.7, p[1] + 0.1, p[2] + Math.sin(a) * 1.7], [Math.cos(a), 3 + Math.random() * 3, Math.sin(a)], P.flag[i % 2], { size: 0.22, life: 0.9, glow: 1.6, grav: 2 }); } sound.play('checkpoint'); }
    else if (e.type === 'fall') { shout(T.fall ?? 'Fall out!', 1250, 'bad'); sound.play('fall'); }
    else if (e.type === 'respawn') { behind(); shout('Ready', 1300); }
    else if (e.type === 'timeup') { shout('Time over', 1700, 'bad'); sound.play('timeup'); }
    else if (e.type === 'goal') { split(level.checkpoints.length); shout(T.win, 2600, 'go'); toastT = 0; sound.play('goal'); }
  }
}

// ---------------------------------------------------------------- frame
const ballPos = new THREE.Vector3(), want = new THREE.Vector3(), tmp = new THREE.Vector3(), lookAt = new THREE.Vector3(), axis = new THREE.Vector3(0, 0, -1), turned = new THREE.Quaternion();
const near = (p, r) => clamp(1 - Math.hypot(p[0] - game.ball.p[0], p[1] - game.ball.p[1], p[2] - game.ball.p[2]) / r, 0, 1);

function advance(dt) {
  time.value += dt;
  const t = time.value, ev = [], { fx, hero } = view;
  let steer = [0, 0], alpha = 1, inX = 0;
  if (mode === 'title') {
    steer = demo.steer(game);
    if (game.state === 'goal' && game.clock > 3 || game.state === 'timeup') { game.reset(); demo.go(0, 0); }
  } else if (mode !== 'pause') {
    const [x, y] = readInput(); inX = x;
    if (window.__game.auto) steer = demo.steer(game); else steer = [-Math.sin(cam.yaw) * y + Math.cos(cam.yaw) * x, -Math.cos(cam.yaw) * y - Math.sin(cam.yaw) * x];
  } else readInput();
  if (mode !== 'pause') { alpha = game.update(dt, steer, ev); sound.clock(game.world.t, game.world.rate); }
  if (mode === 'title' || window.__game.auto) for (const e of ev) if (e.type === 'respawn') demo.restart(game.ball, game.world.t);
  handle(ev);
  const pose = rival && racing && (mode === 'play' || mode === 'pause') && (practice < 0 || lead > 0) ? rival.at(elapsed() + lead) : null;
  if (mode === 'play') {
    if (game.state === 'play') tape?.add(elapsed(), game.ball.p);
    map(game.ball.p, pose?.p, game); if ((splitT -= dt) < 0 && $('split').className) $('split').className = '';
    hud();
    sound.gust = game.wind; sound.mood = pack.moods[level.sections[game.section]?.name];
    const sec = Math.ceil(game.time); if (game.state === 'play' && sec <= 10 && sec !== lastTick) { lastTick = sec; sound.play('tick', sec <= 3 ? 2 : 1); }
    if (game.state === 'goal' && game.clock > 2.6) result(true);
    if (game.state === 'timeup' && game.clock > 1.8) result(false);
    if (game.state === 'goal' && Math.random() < dt * 26) { const g = level.goal; fx.burst([g.p[0] + (Math.random() - 0.5) * 11, g.p[1] + 4 + Math.random() * 5, g.p[2] + (Math.random() - 0.5) * 9], 16, view.palette.party, 5, { size: 0.3, life: 1.7, grav: 3, drag: 1.2, glow: 1.2 }); }
  }
  if (game.state === 'goal' && mode !== 'title' && Math.random() < dt * 2.6) { // fireworks, over the gate and all around it
    const g = level.goal.p, p = [g[0] + (Math.random() - 0.5) * 44, g[1] + 11 + Math.random() * 10, g[2] + 20 + Math.random() * 16], c = view.palette.party[(Math.random() * 5) | 0];
    for (let i = 0; i < 90; i++) { // two clean shells, one inside the other
      const y = 1 - (2 * i + 1) / 90, a = i * 2.39996, r = Math.sqrt(1 - y * y), v = i % 3 ? 15 : 8; fx.emit(p, [Math.cos(a) * r * v, y * v, Math.sin(a) * r * v], i % 3 ? c : '#fff2b8', { size: 0.62, life: 1.5, grav: 2.6, drag: 1.5, glow: 2.6 });
    } if (mode === 'play') sound.play('rocket', 0.7);
  }
  toastT -= dt; if (toastT < 0) $('toast').className = '';

  // Stage tilts about the ball; the world behind it stays put.
  const b = game.ball, P = game.prev;
  ballPos.set(P[0] + (b.p[0] - P[0]) * alpha, P[1] + (b.p[1] - P[1]) * alpha, P[2] + (b.p[2] - P[2]) * alpha);
  const [tx, tz] = game.tilt, a = Math.hypot(tx, tz);
  if (a > 1e-5) LEAN.value.set(tz / a, 0, -tx / a, a * (calm ? 0.35 : 0.72)); else LEAN.value.set(1, 0, 0, 0);
  BALL.value.copy(ballPos);
  view.frame({ dt, t, sim: game.world.t - ((1 - alpha) / 240) * game.world.rate, ballPos, pose, paused: mode === 'pause', hour });
  for (const c of view.beacons) { c.mat.uniforms.flash.value *= 1 - damp(2.5, dt); if (c.parts) { const near = Math.hypot(c.p[0] - b.p[0], c.p[2] - b.p[2]) < 170; for (const m of c.parts) m.visible = near; } } // a flag too far off to make out is not worth drawing

  const speed = Math.hypot(...b.v), rolling = b.air < 0.1 && (game.state === 'play');
  hero.update(dt, t, game, ballPos, b.q, inX);
  const dust = view.dust(b);
  if (rolling && speed > dust.from && Math.random() < dt * (speed + 6) * 1.8) fx.emit([b.p[0] - b.n[0] * 0.45 + (Math.random() - 0.5) * 0.4, b.p[1] - b.n[1] * 0.45, b.p[2] - b.n[2] * 0.45 + (Math.random() - 0.5) * 0.4], [b.v[0] * 0.25, 0.6 + Math.random(), b.v[2] * 0.25], speed > 17 ? '#ffc55a' : dust.c[(Math.random() * dust.c.length) | 0], { size: dust.size, life: 0.5, glow: speed > 17 ? 1.7 : dust.glow });
  const mk = hero.mark.material.uniforms.k; let shown = 0;
  if (b.air > 0.12 && game.state !== 'goal' && game.state !== 'fall') { const y = game.world.groundBelow(b.p[0], b.p[1] - 0.1, b.p[2], 16); if (y !== null) { hero.mark.position.set(b.p[0], y + 0.04, b.p[2]); shown = 1; } }
  mk.value += (shown - mk.value) * damp(16, dt);
  touch.set(b, b.air < 0.06 && game.state !== 'fall'); if (mode !== 'pause') ribbon.update(dt, b, game.state === 'fall' ? 0 : clamp((speed - 8) / 9, 0, 1));
  fx.update(mode === 'pause' ? 0 : dt);
  sound.frame(speed, rolling, mode === 'play' && game.state === 'play', view.feel(b));
  drive(dt, t, speed);

  { const k = hour + (view.hourAt(game.at) - hour) * damp(1.1, dt); if (Math.abs(k - hour) > 1e-4) setHour(k); }
  view.scenery(t, ballPos); glints.update(game.got);
  // Snap the shadow frustum to whole texels so edges do not crawl.
  const { sun, sunDir } = view, texel = 48 / 2048 * 4; sun.target.position.set(Math.round(ballPos.x / texel) * texel, Math.round(ballPos.y / texel) * texel, Math.round((ballPos.z - 5) / texel) * texel);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 70);
  const { dark = 0, flash = 0 } = view.storm ?? {}; lens.storm.value = dark; lens.flash.value = calm ? 0 : flash;
  blaze *= 1 - damp(3.2, dt); lens.blaze.value = blaze < 0.01 ? 0 : blaze; lens.rush.value = calm ? 0 : rush; lens.dim.value += ((mode === 'pause' || game.state === 'timeup' ? 1 : 0) - lens.dim.value) * damp(6, dt);
  // Behind the title only the hero is in focus, and behind a pause nothing is.
  const wide = mode === 'title' ? 0.011 : mode === 'pause' ? 0.013 : 0; lens.iris.value += (wide - lens.iris.value) * damp(5, dt); if (!wide && lens.iris.value < 0.0008) lens.iris.value = 0; lens.focus.value = mode === 'pause' ? 0.01 : camera.position.distanceTo(ballPos);
  lens.still.value += ((mode === 'title' ? 1 : 0) - lens.still.value) * damp(5, dt); lens.low.value = innerWidth > 900 && innerWidth >= innerHeight ? 0 : 1;
}

function drive(dt, t, speed) {
  const [vx, vy, vz] = game.ball.v, flat = Math.hypot(vx, vz);
  rush += (clamp((speed - 14) / 10, 0, 1) - rush) * damp(4, dt);
  shake *= 1 - damp(7, dt);
  if (mode === 'title') { // slow cinematic orbit around the demo run
    cam.cut += dt;
    const o = t * 0.13 + 0.6, R = 9 + Math.sin(t * 0.21) * 2.2;
    want.set(ballPos.x + Math.sin(o) * R, ballPos.y + 3.4 + Math.sin(t * 0.17) * 1.4, ballPos.z + Math.cos(o) * R);
    cam.pos.lerp(want, damp(1.8, dt)); cam.look.lerp(tmp.copy(ballPos).setY(ballPos.y + 1.1), damp(5, dt));
  } else if (game.state === 'fall') cam.look.lerp(ballPos, damp(9, dt));
  else if (game.state === 'goal') {
    // Swing round to the front, so his face, the gate and the horrified guards are all in the picture; or, where there is something behind the gate worth seeing, draw back.
    const k = clamp(game.clock / 1.5, 0, 1), e = k * k * (3 - 2 * k), E = view.ending, o = (E ? 0 : Math.PI * e) + Math.sin(game.clock * 0.5) * 0.22 * e, R = E ? 6.4 + (E.back - 6.4) * e : 6.4 - e * 1.6 + 2.8 * Math.sin(Math.PI * e);
    want.set(ballPos.x + Math.sin(o) * R, ballPos.y + 2.2 + e * (E ? E.up : -1.7), ballPos.z + Math.cos(o) * R);
    cam.pos.lerp(want, damp(12, dt)); cam.look.lerp(tmp.copy(ballPos).setY(ballPos.y + 0.15 + (E ? E.look * e : 0)), damp(12, dt));
  } else {
    // Swing round behind the direction of travel, but do not whip about when reversing.
    if (flat > 0.6 && game.state === 'play') { const d = wrap(Math.atan2(-vx, -vz) - cam.yaw), back = Math.abs(d) > 2.2 ? 0.22 : 1; cam.yaw += d * damp(2.9 * Math.min(1, flat / 7) * back, dt); }
    const s = flat > 1 && game.ball.air < 0.3 ? clamp(Math.atan2(vy, flat), -0.6, 0.5) : 0; cam.slope += (s - cam.slope) * damp(2.4, dt);
    const intro = game.state === 'ready' ? Math.max(0, 1 - game.clock / 1.35) ** 2 : 0, y = cam.yaw + intro * 1.5;
    const pitch = 0.4 - cam.slope * 0.55 + intro * 0.25, D = 6.3 + Math.min(2.2, speed * 0.075) + intro * 7;
    const base = game.state === 'ready' ? game.footing + 0.5 : ballPos.y;
    want.set(ballPos.x + Math.sin(y) * Math.cos(pitch) * D, base + 0.55 + Math.sin(pitch) * D, ballPos.z + Math.cos(y) * Math.cos(pitch) * D);
    lookAt.set(ballPos.x - Math.sin(y) * 2.2, base + 1.05 + cam.slope * 1.6, ballPos.z - Math.cos(y) * 2.2);
    const hard = cam.jump || (game.state === 'ready' && game.clock < 0.05); cam.jump = false;
    cam.pos.lerp(want, hard ? 1 : damp(20, dt)); cam.look.lerp(lookAt, hard ? 1 : damp(20, dt));
  }
  camera.position.copy(cam.pos); camera.up.set(0, 1, 0);
  // Where something holds the ball to a road that turns over, the view turns over with it.
  { const f = game.flows?.held?.f, on = f && mode !== 'title' && Math.hypot(f.r[1], f.u[1]) > 0.6, l = on ? Math.hypot(f.f[0], f.f[2]) || 1 : 1; if (on) axis.set(f.f[0] / l, 0, f.f[2] / l);
    cam.roll = wrap(cam.roll + wrap((on ? Math.atan2(-f.r[1], f.u[1]) : 0) - cam.roll) * (game.state === 'ready' && game.clock < 0.05 ? 1 : damp(on ? 9 : 4, dt))); tmp.copy(cam.look);
    if (Math.abs(cam.roll) > 0.004) { turned.setFromAxisAngle(axis, cam.roll); camera.position.sub(ballPos).applyQuaternion(turned).add(ballPos); tmp.sub(ballPos).applyQuaternion(turned).add(ballPos); camera.up.applyQuaternion(turned); } }
  if (!calm && shake > 0.004) { camera.position.x += Math.sin(t * 71) * shake * 0.4; camera.position.y += Math.sin(t * 83 + 2) * shake * 0.4; }
  camera.lookAt(tmp);
  if (mode === 'title') { const ty = Math.tan((camera.fov * Math.PI) / 360); if (innerWidth > 900 && innerWidth >= innerHeight) camera.rotateY(Math.atan(0.125 * ty * camera.aspect)); else camera.rotateX(-Math.atan(lift * ty)); } // he stands clear of the words
  const f = 60 + rush * 13 + (camera.aspect < 0.8 ? 12 : 0);
  cam.fov += (f - cam.fov) * damp(4, dt);
  if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld(); CLEAR.value.copy(ballPos).applyMatrix4(camera.matrixWorldInverse);
}

let last = 0, slow = 0, frames = 0, before = 0, settled = false;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000; last = now;
  if (window.__game.hold || !view || !$('load').hidden) return;
  advance(clamp(raw, 0, 0.05));
  draw();
  // If the machine is struggling, do without the soft shade first, and then trade sharpness for speed.
  if (settled || raw > 0.2 || time.value < 4) return;
  slow += raw;
  if (++frames < 90) return;
  const ms = (slow / 90) * 1000; slow = frames = 0;
  if (before && ms > before * 0.9) { quality = Math.min(1, quality + 0.17); settled = true; resize(); } // it did not help, so the limit is elsewhere
  else if (ms > 23 && lens.rich) lens.rich = false;
  else if (ms > 23 && quality > 0.5) { before = ms; quality = Math.max(0.5, quality - 0.17); resize(); }
  else before = 0;
}

// Hooks for automated checks: step the game by hand and draw single frames.
window.__peach = window.__game = {
  hold: false, auto: false, cam, camera, renderer, lens, sound, begin, enter, keys, resize, setHour, ui,
  get game() { return game; }, get scene() { return scene; }, get level() { return level; }, get demo() { return demo; }, get view() { return view; }, get pack() { return pack; },
  get mode() { return mode; }, get quality() { return quality; }, get seals() { return seals; }, get rival() { return rival; }, set rival(v) { rival = v; },
  step(sec, dt = 1 / 60, each) { for (let s = 0; s < sec; s += dt) { each?.(); advance(dt); } draw(); },
  draw() { draw(); if (lens.rich) draw(); }, // twice, since glass shows the picture before
};
const hot = window.claude?.hot, KEEP = ['checkpoint', 'time', 'got', 'count', 'gold', 'falls', 'elapsed', 'again', 'section', 'singed'];
enter(keep.get('tumbleworlds-world') ?? WORLDS[0].id).then(() => {
  requestAnimationFrame((n) => { last = n; loop(n); });
  // If the page is updated while someone is playing, hand them back their run, paused.
  const keys2 = () => [...KEEP, ...(pack.keep ?? [])];
  hot?.snapshot?.(() => (mode === 'play' || mode === 'pause') && game.state !== 'goal' && game.state !== 'timeup' ? { world: pack.id, run: Object.fromEntries(keys2().map((k) => [k, game[k]])) } : {});
  hot?.ready?.(async (d) => {
    if (!d?.run?.got) return; if (d.world && d.world !== pack.id) await enter(d.world); if (!(d.run.checkpoint < level.checkpoints.length)) return;
    for (const k of keys2()) if (d.run[k] !== undefined) game[k] = d.run[k];
    if (d.run.got.length !== level.peaches.length) game.got = level.peaches.map(() => false); // the level itself changed
    game.spawn(); mode = 'pause'; show('paused'); hud(true);
  });
});
