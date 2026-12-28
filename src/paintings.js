// Pictures for the long middle of the course: the scroll, the chessboard, the wall, leaves, lava, stars. All painted at load time.
import * as THREE from 'three';
import { PAL } from './textures.js';
import { lend } from './bend.js';
import { paintScrolls } from './scrolls.js';

let seed = 4242;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, TAU = Math.PI * 2;
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, color = true, repeat = true) => { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const BRUSH = 'KaiTi,STKaiti,"Kaiti SC","Noto Serif SC","Noto Serif CJK SC",serif';

// The chessboard of the immortals. The first rank is where you come in.
function board() {
  const K = 40, W = 26 * K, H = 42 * K, [c, g] = canvas(W, H), X = (f) => W / 2 + (f - 4) * 3 * K, Y = (r) => H - (3 + r * 4) * K;
  const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#f1cf8d'); grd.addColorStop(1, '#e2b56a'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(122,66,22,${0.05 + rnd() * 0.1})`; g.lineWidth = 1 + rnd() * 4; const x = rnd() * W; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 30 * (rnd() - 0.5), H * 0.3, x + 50 * (rnd() - 0.5), H * 0.7, x + 20 * (rnd() - 0.5), H); g.stroke(); }
  g.fillStyle = 'rgba(44,130,150,.34)'; g.fillRect(X(0), Y(5), X(8) - X(0), Y(4) - Y(5));
  const line = (a, b, d, e, w = 6) => { g.lineWidth = w; g.strokeStyle = '#7c1d12'; g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); };
  for (let r = 0; r < 10; r++) line(X(0), Y(r), X(8), Y(r));
  for (let f = 0; f < 9; f++) for (const [a, b] of f % 8 ? [[0, 4], [5, 9]] : [[0, 9]]) line(X(f), Y(a), X(f), Y(b));
  line(X(3), Y(6), X(5), Y(8)); line(X(5), Y(6), X(3), Y(8));
  g.lineWidth = 12; g.strokeStyle = '#7c1d12'; g.strokeRect(X(0) - 26, Y(9) - 26, X(8) - X(0) + 52, Y(0) - Y(9) + 52); g.lineWidth = 4; g.strokeStyle = PAL.gold; g.strokeRect(X(0) - 40, Y(9) - 40, X(8) - X(0) + 80, Y(0) - Y(9) + 80);
  g.fillStyle = '#12485a'; g.font = `700 ${3.1 * K}px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, f] of [['楚', 1], ['河', 2.6], ['漢', 5.4], ['界', 7]]) g.fillText(t, X(f), (Y(4) + Y(5)) / 2 + 4);
  for (const [f, r] of [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3]]) { g.strokeStyle = '#7c1d12'; g.lineWidth = 5; for (const a of [-1, 1]) for (const b of [-1, 1]) { if (X(f) + a * 40 < X(0) - 10 || X(f) + a * 40 > X(8) + 10) continue; g.beginPath(); g.moveTo(X(f) + a * 38, Y(r) + b * 12); g.lineTo(X(f) + a * 12, Y(r) + b * 12); g.lineTo(X(f) + a * 12, Y(r) + b * 38); g.stroke(); } }
  return { map: tex(c, true, false) };
}
export function man(char, red) { // the top of a playing piece
  const [c, g] = canvas(256), m = 128, ink = red ? '#c4291a' : '#1c2a34', grd = g.createRadialGradient(m, m, 10, m, m, m); grd.addColorStop(0, '#fff0cc'); grd.addColorStop(1, '#e6bb74'); g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.arc(m, m, 101, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(m, m, 88, 0, 7); g.stroke();
  g.fillStyle = ink; g.font = `700 138px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(char, m, m + 8);
  return tex(c, true, false);
}

function brick() {
  const S = 512, [c, g] = canvas(S), [d, h] = canvas(S), n = 8, H = S / n, W = S / 4; g.fillStyle = '#8f7a62'; g.fillRect(0, 0, S, S); h.fillStyle = '#333'; h.fillRect(0, 0, S, S);
  for (let j = 0; j < n; j++) for (let i = -1; i < 4; i++) { const x = i * W + (j % 2 ? W / 2 : 0) + 4, y = j * H + 4, col = new THREE.Color(['#c9b08a', '#bda47f', '#d6bf98', '#b3a08a'][(i + 5 + j * 3) % 4]); for (const o of [0, S]) { g.fillStyle = '#' + col.getHexString(); g.fillRect(x + o, y, W - 8, H - 8); g.fillStyle = 'rgba(255,246,220,.35)'; g.fillRect(x + o, y, W - 8, 5); g.fillStyle = 'rgba(70,45,25,.22)'; g.fillRect(x + o, y + H - 14, W - 8, 6); h.fillStyle = '#bbb'; h.fillRect(x + o, y, W - 8, H - 8); } }
  for (let i = 0; i < 1500; i++) { g.globalAlpha = 0.08; g.fillStyle = rnd() < 0.5 ? '#fff' : '#3a2a1a'; g.fillRect(rnd() * S, rnd() * S, 4, 4); } g.globalAlpha = 1;
  return { map: tex(c), bump: tex(d, false) };
}

function moss() { // jade paving strewn with bamboo leaves
  const S = 1024, [c, g] = canvas(S), T = S / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#4fa67a' : '#6fbd8a'; g.fillRect(i * T, j * T, T, T); }
  g.strokeStyle = '#d9b14a'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 4; i++) { g.moveTo(i * T, 0); g.lineTo(i * T, S); g.moveTo(0, i * T); g.lineTo(S, i * T); } g.stroke();
  for (let i = 0; i < 190; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * 7, l = 34 + rnd() * 44; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -90 || x + ox > S + 90 || y + oy < -90 || y + oy > S + 90) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = ['#1f6f4c', '#cfe08a', '#2c8a5c', '#e7d27a'][i % 4]; g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(0, -l * 0.17, l / 2, 0); g.quadraticCurveTo(0, l * 0.17, -l / 2, 0); g.fill(); g.restore(); } }
  return { map: tex(c) };
}

function basalt() { // black rock with fire in the cracks
  const S = 512, [c, g] = canvas(S), [e, k] = canvas(S), pts = []; for (let i = 0; i < 26; i++) pts.push([rnd() * S, rnd() * S, 0.75 + rnd() * 0.5]);
  const a = g.createImageData(S, S), b = k.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9, w = 1; for (const [px, py, q] of pts) { let dx = Math.abs(px - x), dy = Math.abs(py - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; w = q; } else if (d < d2) d2 = d; }
    const gap = d2 - d1, hot = Math.max(0, 1 - gap / 5.5), warm = Math.max(0, 1 - gap / 22), i = (y * S + x) * 4, n = (rnd() - 0.5) * 10, r = 64 * w + n;
    a.data.set([r + 90 * warm, r * 0.86 + 12 * warm, r * 0.95, 255], i); b.data.set([255 * Math.min(1, hot + warm * warm * 0.35), 120 * hot + 22 * warm * warm, 22 * hot, 255], i);
  }
  g.putImageData(a, 0, 0); k.putImageData(b, 0, 0); return { map: tex(c), glow: tex(e) };
}

function lotus() {
  const S = 512, [c, g] = canvas(S), m = S / 2, grd = g.createRadialGradient(m, m, 8, m, m, m); grd.addColorStop(0, '#d8efa0'); grd.addColorStop(0.25, '#63bd78'); grd.addColorStop(0.85, '#23855f'); grd.addColorStop(1, '#e6c25a'); g.fillStyle = grd; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; g.strokeStyle = 'rgba(226,244,170,.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(m, m); g.quadraticCurveTo(m + Math.cos(a + 0.08) * m * 0.5, m + Math.sin(a + 0.08) * m * 0.5, m + Math.cos(a) * m * 0.66, m + Math.sin(a) * m * 0.66); g.stroke(); g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(m + Math.cos(a) * m * 0.66, m + Math.sin(a) * m * 0.66); g.lineTo(m + Math.cos(a + s * 0.11) * m * 0.93, m + Math.sin(a + s * 0.11) * m * 0.93); g.stroke(); } }
  for (let i = 0; i < 22; i++) { const a = rnd() * TAU, r = m * (0.2 + rnd() * 0.65); g.fillStyle = 'rgba(240,255,250,.8)'; g.beginPath(); g.arc(m + Math.cos(a) * r, m + Math.sin(a) * r, 3 + rnd() * 6, 0, 7); g.fill(); }
  return { map: tex(c, true, false) };
}
function bloom() { const S = 256, [c, g] = canvas(S), m = S / 2; g.fillStyle = '#ffd1d6'; g.fillRect(0, 0, S, S); for (let q = 3; q > 0; q--) for (let i = 0; i < 10; i++) { const a = ((i + q * 0.5) / 10) * TAU; g.fillStyle = ['', '#fff2e6', '#ffb7c4', '#ff8fa6'][q]; g.strokeStyle = 'rgba(200,60,100,.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(m + Math.cos(a) * q * 26, m + Math.sin(a) * q * 26, 38, 19, a, 0, 7); g.fill(); g.stroke(); } g.fillStyle = PAL.gold; g.beginPath(); g.arc(m, m, 30, 0, 7); g.fill(); g.fillStyle = '#8a5a14'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(m + Math.cos(i * 0.785) * 17, m + Math.sin(i * 0.785) * 17, 4, 0, 7); g.fill(); } return { map: tex(c, true, false) }; }

function dial() { // an old star chart on a bronze disc
  const S = 1024, [c, g] = canvas(S), m = S / 2, grd = g.createRadialGradient(m, m, 20, m, m, m); grd.addColorStop(0, '#2c4f9a'); grd.addColorStop(0.7, '#16275f'); grd.addColorStop(1, '#101b45'); g.fillStyle = grd; g.fillRect(0, 0, S, S);
  const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(m, m, m * r, 0, 7); g.stroke(); };
  g.fillStyle = '#c99a3c'; g.beginPath(); g.arc(m, m, m, 0, 7); g.arc(m, m, m * 0.84, 0, 7, true); g.fill(); ring(0.985, 10, '#fff0b8'); ring(0.84, 8, '#fff0b8'); ring(0.56, 4, '#e8b848'); ring(0.3, 4, '#e8b848');
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; g.strokeStyle = 'rgba(232,184,72,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(m + Math.cos(a) * m * 0.3, m + Math.sin(a) * m * 0.3); g.lineTo(m + Math.cos(a) * m * 0.84, m + Math.sin(a) * m * 0.84); g.stroke(); g.save(); g.translate(m, m); g.rotate(a + TAU / 56); g.translate(m * 0.91, 0); g.rotate(Math.PI / 2); g.fillStyle = '#3a1410'; g.font = `700 62px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'[i], 0, 0); g.restore(); }
  for (let i = 0; i < 24; i++) { const a = i * 0.83 + rnd() * 0.4, r = m * (0.36 + 0.42 * rnd()), n = 3 + (rnd() * 4 | 0); let x = m + Math.cos(a) * r, y = m + Math.sin(a) * r, d = rnd() * 7; const P = [[x, y]]; for (let k = 1; k < n; k++) { d += (rnd() - 0.5) * 1.8; x += Math.cos(d) * 42; y += Math.sin(d) * 42; P.push([x, y]); } g.strokeStyle = 'rgba(255,226,150,.7)'; g.lineWidth = 3; g.beginPath(); P.forEach(([p, q], k) => (k ? g.lineTo(p, q) : g.moveTo(p, q))); g.stroke(); g.fillStyle = '#fff3c4'; for (const [p, q] of P) { g.beginPath(); g.arc(p, q, 7, 0, 7); g.fill(); } }
  return { map: tex(c, true, false) };
}

function stars() { // the surface of the Milky Way: a stream of light with gold banks
  const W = 512, H = 1024, [c, g] = canvas(W, H), [e, k] = canvas(W, H), grd = g.createLinearGradient(0, 0, W, 0); for (const [q, col] of [[0, '#1a2a70'], [0.3, '#3a56a8'], [0.5, '#7f9ad8'], [0.7, '#3a56a8'], [1, '#1a2a70']]) grd.addColorStop(q, col); g.fillStyle = grd; g.fillRect(0, 0, W, H); k.fillStyle = '#000'; k.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { const x0 = W * (0.12 + 0.76 * rnd()), a = 14 + rnd() * 30, f = rnd() * 7; g.strokeStyle = i % 3 ? 'rgba(200,224,255,.3)' : 'rgba(240,200,110,.7)'; g.lineWidth = i % 3 ? 7 : 3; g.beginPath(); for (let y = 0; y <= H; y += 16) { const x = x0 + a * Math.sin((y / H) * TAU + f); if (y) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  for (let i = 0; i < 520; i++) { const u = (rnd() + rnd()) / 2, x = u * W, y = rnd() * H, r = 1 + rnd() ** 4 * 7, col = rnd() < 0.3 ? '#ffe2a0' : '#ffffff'; for (const [t, q] of [[g, 1], [k, 1]]) { t.globalAlpha = q * (0.5 + rnd() * 0.5); t.fillStyle = col; t.beginPath(); if (r > 5) { for (let j = 0; j < 8; j++) { const b = (j / 8) * TAU, z = j % 2 ? r * 0.35 : r * 1.9; t.lineTo(x + Math.cos(b) * z, y + Math.sin(b) * z); } } else t.arc(x, y, r, 0, 7); t.fill(); } } g.globalAlpha = k.globalAlpha = 1;
  return { map: tex(c), glow: tex(e) };
}

function jar() { const [c, g] = canvas(256), m = 128; g.fillStyle = '#8f3a1c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6d2712'; g.fillRect(0, 0, 256, 60); g.fillRect(0, 196, 256, 60); g.fillStyle = PAL.gold; g.fillRect(0, 58, 256, 8); g.fillRect(0, 190, 256, 8); g.save(); g.translate(m, m); g.rotate(Math.PI / 4); g.fillStyle = '#e23a22'; g.fillRect(-42, -42, 84, 84); g.strokeStyle = PAL.gold; g.lineWidth = 6; g.strokeRect(-36, -36, 72, 72); g.restore(); g.fillStyle = '#2a120a'; g.font = `700 66px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(m, m); g.fillText('酒', 0, 4); g.restore(); return { map: tex(c) }; }

export const paintJourney = () => ({ scrolls: paintScrolls(), board: board(), brick: brick(), moss: moss(), basalt: basalt(), lotus: lotus(), bloom: bloom(), dial: dial(), stars: stars(), jar: jar() });

export function journeyMaterials(T) {
  const std = (o) => new THREE.MeshStandardMaterial(o), M = {
    ...Object.fromEntries([0, 1, 2, 3, 2, 0, 1, 3].map((k, i) => [`scroll${i}`, std({ map: T.scrolls[k], roughness: 0.72 })])), board: std({ map: T.board.map, roughness: 0.42 }), brick: std({ map: T.brick.map, bumpMap: T.brick.bump, bumpScale: 2, roughness: 0.82 }), stone: std({ color: '#c3ab86', roughness: 0.85 }), moss: std({ map: T.moss.map, roughness: 0.62 }),
    basalt: std({ map: T.basalt.map, emissiveMap: T.basalt.glow, emissive: '#ffffff', emissiveIntensity: 1.5, roughness: 0.72 }), rock: std({ color: '#43323a', roughness: 0.85 }), ember: std({ color: '#8a2a12', emissive: '#ff5a14', emissiveIntensity: 0.9, roughness: 0.6 }),
    lotus: std({ map: T.lotus.map, roughness: 0.42 }), leafSide: std({ color: '#2f8f62', roughness: 0.6, side: THREE.DoubleSide }), bloom: std({ map: T.bloom.map, roughness: 0.5 }), piece: std({ color: '#dba75c', roughness: 0.4 }), jar: std({ map: T.jar.map, roughness: 0.34 }), jarLid: std({ color: '#e8c27a', roughness: 0.7 }),
    dial: std({ map: T.dial.map, roughness: 0.4, metalness: 0.15, emissive: '#ffffff', emissiveMap: T.dial.map, emissiveIntensity: 0.22 }), stars: std({ map: T.stars.map, emissiveMap: T.stars.glow, emissive: '#ffffff', emissiveIntensity: 1.6, roughness: 0.3 }), starSkin: std({ color: '#223a86', emissive: '#3454c0', emissiveIntensity: 0.35, roughness: 0.4, side: THREE.DoubleSide }),
    bambooGreen: std({ color: '#6fb04a', roughness: 0.45 }), bambooNode: std({ color: '#d9d98a', roughness: 0.6 }), frond: std({ color: '#3f9a4e', roughness: 0.7, side: THREE.DoubleSide }), black: std({ color: '#20242c', roughness: 0.7 }), banner: std({ color: '#c4291a', roughness: 0.7, side: THREE.DoubleSide }),
    pale: std({ color: '#ffe9cf', roughness: 0.8 }), robe: std({ color: '#2b6fa8', roughness: 0.7 }), robe2: std({ color: '#b8402c', roughness: 0.7 }), fanLeaf: std({ color: '#58b368', roughness: 0.55, side: THREE.DoubleSide }), fire: new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 1.5, 0.3) }), star: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.3) }),
  };
  // Bamboo, or a battlement, that comes between you and the ball is screened out, in a fine dither.
  for (const m of [M.bambooGreen, M.bambooNode, M.frond, M.stone, M.banner, M.jar, M.jarLid]) m.onBeforeCompile = (s) => { lend(m, s); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ vec2 g=mod(floor(gl_FragCoord.xy),4.); float d=mod(g.x*5.+g.y*7.+floor(g.x*.5)*3.,16.)/16.; if(d+.03>smoothstep(3.6,7.5,length(vViewPosition))) discard; }'); };
  return M;
}
