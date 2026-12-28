// The four paintings of the Painted Scroll: mountains, river, plum blossom and dragon. Travel runs up each picture.
import * as THREE from 'three';
import { PAL } from './textures.js';

let seed = 90210;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, TAU = Math.PI * 2, W = 1024, H = 3072;
const BRUSH = 'KaiTi,STKaiti,"Kaiti SC","Noto Serif SC","Noto Serif CJK SC",serif', TEAL = '#1d6b74', INK = '#26303a';
const path = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const both = (g, fill, line, w) => { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };

function silk(g) {
  const base = g.createLinearGradient(0, 0, W, 0); base.addColorStop(0, '#e9cf9a'); base.addColorStop(0.5, '#f8e8c4'); base.addColorStop(1, '#e9cf9a'); g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3600; i++) { g.globalAlpha = 0.05 + rnd() * 0.06; g.fillStyle = rnd() < 0.5 ? '#b98d4a' : '#fffaf0'; g.fillRect(rnd() * W, rnd() * H, rnd() < 0.5 ? 14 : 2, rnd() < 0.5 ? 2 : 10); } g.globalAlpha = 1;
}
function mount(g) { // brocade down both sides, and across where one painting is joined to the next
  g.lineJoin = 'round';
  const strip = (x, y, w, h, up) => {
    g.fillStyle = TEAL; g.fillRect(x, y, w, h); g.strokeStyle = PAL.gold; g.lineWidth = 6; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.lineWidth = 4;
    const n = Math.round((up ? h : w) / 64), m = Math.min(w, h) * 0.3; for (let i = 0; i < n; i++) { const a = x + (up ? w / 2 : (i + 0.5) * w / n), b = y + (up ? (i + 0.5) * h / n : h / 2); path(g, [[a, b - m], [a + m, b], [a, b + m], [a - m, b]], true); g.stroke(); }
  };
  strip(0, 0, W, 48, false); strip(0, H - 48, W, 48, false); strip(0, 0, 74, H, true); strip(W - 74, 0, 74, H, true);
}
function cloud(g, x, y, s, fill = '#fff6e0', line = '#cf6a4a') {
  g.lineWidth = 5; g.strokeStyle = line;
  for (const [a, b, r] of [[-70, 0, 36], [0, -22, 52], [74, 2, 38]]) { g.fillStyle = fill; g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); g.stroke(); g.beginPath(); for (let t = 0; t < 8; t += 0.3) { const k = r * s * (0.7 - t * 0.075); g.lineTo(x + a * s + Math.cos(t) * k, y + b * s + Math.sin(t) * k); } g.stroke(); }
}
const bird = (g, x, y, s) => { g.strokeStyle = INK; g.lineWidth = 6 * s; g.beginPath(); g.moveTo(x - 34 * s, y - 14 * s); g.quadraticCurveTo(x - 12 * s, y - 24 * s, x, y); g.quadraticCurveTo(x + 12 * s, y - 24 * s, x + 34 * s, y - 14 * s); g.stroke(); };
function mountain(g, x, y, w, h, far) { // foot at y, peak above it
  const pts = []; for (let i = 0; i <= 26; i++) { const u = i / 26, k = Math.sin(u * Math.PI) ** 0.7; pts.push([x + (u - 0.5) * w, y - h * k * (0.82 + 0.3 * Math.sin(i * 1.7 + x)) * (i % 26 ? 1 : 0)]); }
  const grd = g.createLinearGradient(0, y - h, 0, y); for (const [k, col] of far ? [[0, 'rgba(82,142,160,.7)'], [0.6, 'rgba(120,176,160,.4)'], [1, 'rgba(200,190,150,0)']] : [[0, '#1b4f92'], [0.35, '#1f7f8c'], [0.7, '#5fae84'], [1, 'rgba(214,190,130,0)']]) grd.addColorStop(k, col);
  path(g, pts); both(g, grd); if (far) return; path(g, pts); both(g, null, '#e8b13c', 5);
  g.strokeStyle = 'rgba(16,44,88,.45)'; g.lineWidth = 4; for (let i = 3; i < 24; i += 2) { const [a, b] = pts[i]; g.beginPath(); g.moveTo(a, b + 10); g.quadraticCurveTo(a + (rnd() - 0.5) * 40, b + (y - b) * 0.3, a + (rnd() - 0.5) * 60, b + (y - b) * 0.65); g.stroke(); }
}
function pine(g, x, y, s) { g.strokeStyle = '#4a2c1c'; g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 26 * s, y - 50 * s, x - 6 * s, y - 110 * s); g.stroke(); for (const [a, b, q] of [[-30, -112, 52], [34, -84, 44], [-6, -146, 40]]) { g.beginPath(); g.ellipse(x + a * s, y + b * s, q * s, q * 0.42 * s, 0, 0, 7); both(g, '#1e6b5c', 'rgba(232,177,60,.8)', 3 * s); } }
function words(g, text, x, y, size = 92) { g.fillStyle = INK; g.font = `700 ${size}px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...text].forEach((ch, i) => g.fillText(ch, x, y + i * size * 1.17)); const b = y + text.length * size * 1.17 + 10; g.fillStyle = '#c4291a'; g.fillRect(x - 42, b - 42, 84, 84); g.fillStyle = '#fbe6c2'; g.font = `700 66px ${BRUSH}`; g.fillText('桃', x, b + 3); }

function mountains(g) {
  for (let y = H; y > 300; y -= 760) {
    for (const [x, w, h] of [[180, 420, 420], [700, 520, 500]]) mountain(g, x + rnd() * 80, y - 190, w, h, true);
    mountain(g, 170 + rnd() * 120, y - 40, 470, 400 + rnd() * 90); mountain(g, 800 + rnd() * 60, y - 110, 430, 330 + rnd() * 120); mountain(g, 500 + rnd() * 60, y + 20, 300, 180);
    pine(g, 330 + rnd() * 80, y - 90, 0.9); pine(g, 700 + rnd() * 90, y - 60, 0.7); cloud(g, 560 + rnd() * 120, y - 560, 0.95); cloud(g, 230 + rnd() * 80, y - 640, 0.7);
    for (let i = 0; i < 5; i++) bird(g, 380 + i * 52 + rnd() * 20, y - 610 + Math.abs(i - 2) * 22, 0.7);
  }
  words(g, '蟠桃勝境', 878, 1500);
}

function river(g) {
  const L = (y) => 236 + 74 * Math.sin(y * 0.0043) + 26 * Math.sin(y * 0.013), R = (y) => W - 232 + 66 * Math.sin(y * 0.0037 + 2) + 24 * Math.sin(y * 0.011 + 1), ys = Array.from({ length: 97 }, (_, i) => i * 32);
  const shore = () => path(g, [...ys.map((y) => [L(y), y]), ...ys.slice().reverse().map((y) => [R(y), y])], true);
  const land = g.createLinearGradient(0, 0, W, 0); land.addColorStop(0, '#4f9a72'); land.addColorStop(0.24, '#b9c98a'); land.addColorStop(0.76, '#b9c98a'); land.addColorStop(1, '#4f9a72'); g.globalAlpha = 0.8; g.fillStyle = land; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  const wet = g.createLinearGradient(200, 0, W - 200, 0); wet.addColorStop(0, '#2f8f9c'); wet.addColorStop(0.5, '#a5dccb'); wet.addColorStop(1, '#2b7fa0'); shore(); both(g, wet, '#e8b13c', 9);
  g.save(); shore(); g.clip(); // overlapping ripples, like fish scales
  for (let y = 0, k = 0; y < H + 60; y += 34, k++) for (let x = (k % 2) * 48; x < W + 60; x += 96) for (const r of [46, 32, 18]) { g.strokeStyle = r === 46 ? 'rgba(20,86,118,.42)' : 'rgba(255,250,232,.4)'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, Math.PI, TAU); g.stroke(); }
  g.restore();
  for (let i = 0; i < 44; i++) { const y = 80 + rnd() * (H - 160), left = i % 2, x = left ? 90 + rnd() * (L(y) - 130) : R(y) + 30 + rnd() * (W - 90 - R(y) - 30); g.beginPath(); g.ellipse(x, y, 34 + rnd() * 26, 20 + rnd() * 10, 0, 0, 7); both(g, ['#1e6b5c', '#3a8f68', '#7fb27a'][i % 3], 'rgba(232,177,60,.75)', 4); }
  const pad = (x, y, r) => { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, 0.5 + x, 0.5 + x + 5.7); g.closePath(); both(g, '#2c9c80', '#e8b13c', 4); };
  const flower = (x, y, r) => { for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, -r * 0.6, r * 0.24, r * 0.62, 0, 0, 7); both(g, i % 2 ? '#ffd3d0' : '#ff9fae', '#c94a5c', 3); g.restore(); } };
  for (const [x, y] of [[L(2740) + 90, 2740], [R(2050) - 100, 2050], [L(1010) + 95, 1010], [R(420) - 110, 420]]) { pad(x, y, 56); pad(x + 84, y + 46, 42); pad(x - 24, y + 78, 38); flower(x + 26, y - 12, 54); }
  const koi = (x, y, a, s, col) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(0, -78); g.bezierCurveTo(44, -50, 36, 34, 8, 74); g.quadraticCurveTo(36, 100, 44, 128); g.quadraticCurveTo(8, 112, 0, 104); g.quadraticCurveTo(-10, 114, -46, 126); g.quadraticCurveTo(-30, 98, -8, 74); g.bezierCurveTo(-36, 34, -44, -50, 0, -78); both(g, '#fff4e2', '#8a3a22', 4); g.fillStyle = col; for (const [u, v, r] of [[2, -44, 19], [-8, 6, 22], [6, 46, 13]]) { g.beginPath(); g.ellipse(u, v, r, r * 1.1, 0, 0, 7); g.fill(); } for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 28, -22); g.quadraticCurveTo(k * 66, -4, k * 58, 26); g.quadraticCurveTo(k * 40, 14, k * 30, 4); both(g, '#ffe0c4', '#8a3a22', 3); } g.restore(); };
  koi(470, 2560, 0.4, 1, '#e2452b'); koi(620, 2420, -0.3, 0.86, '#f0962a'); koi(560, 860, 0.2, 1, '#e2452b'); koi(430, 700, -0.5, 0.8, '#2b3a4a'); koi(520, 300, 0.5, 0.9, '#f0962a');
  const boat = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.moveTo(-150, -12); g.quadraticCurveTo(0, 66, 158, -26); g.lineTo(128, 28); g.quadraticCurveTo(0, 88, -122, 30); g.closePath(); both(g, '#7a3a20', '#e8b13c', 5);
    g.strokeStyle = '#4a2c1c'; g.lineWidth = 9; g.beginPath(); g.moveTo(10, 36); g.lineTo(10, -250); g.stroke();
    g.beginPath(); g.moveTo(10, -246); g.quadraticCurveTo(128, -200, 116, -20); g.lineTo(10, -6); g.quadraticCurveTo(-34, -130, 10, -246); both(g, '#d6452c', '#ffe3a6', 5); g.strokeStyle = '#ffe3a6'; g.lineWidth = 4; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-12 + Math.abs(i - 3) * 6, -246 + i * 40); g.lineTo(112 - Math.abs(i - 4) * 5, -232 + i * 38); g.stroke(); }
    g.beginPath(); g.ellipse(-70, 6, 50, 34, 0, Math.PI, TAU); both(g, '#c79a55', '#4a2c1c', 4); g.restore(); };
  boat(540, 2230, 1); boat(470, 1180, 0.86);
  { // the red bridge, half way
    const y0 = 1700, a = L(y0) - 90, b = R(y0) + 90, up = (x, h) => y0 - h * Math.sin(((x - a) / (b - a)) * Math.PI), n = 28, at = (h, d) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, up(x, h) + d]; });
    path(g, [...at(190, 0), ...at(120, 46).reverse()], true); both(g, '#d0391f', '#ffe3a6', 6); g.strokeStyle = '#8c1f1c'; g.lineWidth = 9; for (let i = 1; i < n; i += 2) { const [x, y] = at(190, 0)[i]; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 62); g.stroke(); g.fillStyle = PAL.gold; g.beginPath(); g.arc(x, y - 68, 11, 0, 7); g.fill(); } path(g, at(190, -46)); both(g, null, '#d0391f', 11);
  }
  for (let i = 0; i < 6; i++) bird(g, 360 + i * 56, 1420 + Math.abs(i - 2.5) * 20, 0.8);
}

function plum(g) {
  const sun = g.createRadialGradient(610, 940, 40, 610, 940, 300); sun.addColorStop(0, '#f0543a'); sun.addColorStop(1, '#d8321f'); g.beginPath(); g.arc(610, 940, 300, 0, 7); both(g, sun, PAL.gold, 8); g.beginPath(); g.arc(610, 940, 326, 0, 7); both(g, null, 'rgba(242,182,55,.6)', 4);
  cloud(g, 330, 1160, 1.5); cloud(g, 830, 800, 1.2); cloud(g, 760, 2660, 1.3); cloud(g, 260, 330, 1.3);
  const crane = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(k * 90, -96, k * 212, -40); g.quadraticCurveTo(k * 130, -6, k * 104, 34); g.quadraticCurveTo(k * 50, 26, 0, 34); both(g, '#fffaf0', INK, 5); g.fillStyle = INK; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(k * (212 - i * 22), -40 + i * 8); g.lineTo(k * (186 - i * 20), 22 + i * 6); g.lineTo(k * (176 - i * 18), -10 + i * 9); g.fill(); } }
    g.beginPath(); g.ellipse(0, 20, 26, 62, 0, 0, 7); both(g, '#fffaf0', INK, 5); g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(14, -90, 0, -140); g.stroke(); g.fillStyle = '#d8321f'; g.beginPath(); g.arc(0, -144, 13, 0, 7); g.fill(); path(g, [[-7, -152], [0, -204], [7, -152]], true); both(g, '#e8b13c'); g.lineWidth = 6; for (const k of [-6, 6]) { g.beginPath(); g.moveTo(k, 76); g.lineTo(k * 1.6, 168); g.stroke(); } g.restore(); };
  crane(620, 980, 0.95, 0.2); crane(390, 640, 0.7, -0.15); crane(790, 1330, 0.62, 0.35);
  // The old branch climbs the whole picture, and twigs break from it left and right.
  const C = [[150, H + 40], [330, 2700], [640, 2420], [560, 2060], [300, 1780], [260, 1480], [470, 1240], [420, 900], [220, 640], [330, 380], [520, 150]], P = (t) => { const f = Math.min(0.9999, Math.max(0, t)) * (C.length - 1), i = Math.floor(f), k = f - i, q = (n) => C[Math.min(C.length - 1, Math.max(0, n))], h = (d) => 0.5 * (2 * q(i)[d] + (q(i + 1)[d] - q(i - 1)[d]) * k + (2 * q(i - 1)[d] - 5 * q(i)[d] + 4 * q(i + 1)[d] - q(i + 2)[d]) * k * k + (3 * q(i)[d] - q(i - 1)[d] - 3 * q(i + 1)[d] + q(i + 2)[d]) * k * k * k); return [h(0), h(1)]; };
  g.lineCap = 'round'; const blooms = [];
  const limb = (pts, w0, w1) => { for (const [dx, col, f] of [[0, '#2f1c1a', 1], [-0.16, '#6b4334', 0.5], [-0.26, 'rgba(236,178,80,.5)', 0.12]]) for (let i = 1; i < pts.length; i++) { const w = w0 + (w1 - w0) * (i / pts.length), rough = 1 + 0.16 * Math.sin(i * 1.9); g.strokeStyle = col; g.lineWidth = Math.max(2, w * f * rough); g.beginPath(); g.moveTo(pts[i - 1][0] + dx * w, pts[i - 1][1]); g.lineTo(pts[i][0] + dx * w, pts[i][1]); g.stroke(); } };
  for (let i = 0; i < 19; i++) { const t = 0.05 + i * 0.049, [x, y] = P(t), side = i % 2 ? 1 : -1, len = 190 + rnd() * 190, a = side * (0.5 + rnd() * 0.5), pts = Array.from({ length: 9 }, (_, k) => { const u = k / 8, b = a + side * u * 0.7 * Math.sin(i); return [x + Math.sin(b) * len * u, y - Math.cos(b) * len * u * 0.9]; }); limb(pts, 26, 7); for (let k = 2; k < 9; k++) for (let q = 0; q < 2; q++) blooms.push([pts[k][0] + (rnd() - 0.5) * 78, pts[k][1] + (rnd() - 0.5) * 66, 17 + rnd() * 21]); }
  limb(Array.from({ length: 90 }, (_, i) => P(i / 89)), 92, 22); for (let i = 0; i < 46; i++) { const [x, y] = P(rnd()); blooms.push([x + (rnd() - 0.5) * 90, y + (rnd() - 0.5) * 60, 20 + rnd() * 20]); }
  for (const [x, y, r] of blooms) { const a0 = rnd() * 6, kind = rnd(); if (kind < 0.16) { g.beginPath(); g.arc(x, y, r * 0.42, 0, 7); both(g, '#d8405a', '#8c1f34', 3); continue; } for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * TAU; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56, r * 0.46, 0, 7); both(g, kind < 0.55 ? '#ff9fb4' : kind < 0.8 ? '#ffd9dc' : '#f0607c', 'rgba(150,34,60,.55)', 2.5); } g.fillStyle = PAL.gold; g.beginPath(); g.arc(x, y, r * 0.24, 0, 7); g.fill(); g.strokeStyle = '#b5304a'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = i * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); g.stroke(); } }
  for (let i = 0; i < 70; i++) { g.save(); g.translate(100 + rnd() * (W - 200), rnd() * H); g.rotate(rnd() * 6); g.beginPath(); g.ellipse(0, 0, 13, 7, 0, 0, 7); both(g, '#ffb3c0', 'rgba(150,34,60,.4)', 2); g.restore(); }
  words(g, '寒梅報春', 872, 1700);
}

function dragon(g) {
  for (let i = 0; i < 26; i++) cloud(g, 130 + rnd() * (W - 260), 90 + (i / 26) * (H - 120), 0.8 + rnd() * 0.8, i % 3 ? '#fdeccb' : '#dff0e2', i % 3 ? 'rgba(207,106,74,.55)' : 'rgba(44,140,128,.55)');
  const N = 300, top = 640, mid = (t) => [512 + 236 * Math.sin(t * TAU * 1.75 + 0.4) * Math.min(1, 0.55 + t) * (1 - 0.72 * Math.max(0, (t - 0.86) / 0.14)), H - 130 - t * (H - 130 - top)], wide = (t) => 14 + 88 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) - 30 * Math.max(0, (t - 0.8) / 0.2);
  const pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, [x, y] = mid(t), [a, b] = mid(Math.max(0, t - 0.004)), [c, d] = mid(t + 0.004), l = Math.hypot(c - a, d - b); return { x, y, nx: -(d - b) / l, ny: (c - a) / l, tx: (c - a) / l, ty: (d - b) / l, w: wide(t) }; }), off = (p, k) => [p.x + p.nx * p.w * k, p.y + p.ny * p.w * k];
  for (let i = 8; i < N - 8; i += 6) { const p = pts[i], q = pts[i + 5], a = off(p, -0.9), b = off(q, -0.9), h = p.w * 0.72; path(g, [a, [(a[0] + b[0]) / 2 - p.nx * h - p.tx * h * 0.5, (a[1] + b[1]) / 2 - p.ny * h - p.ty * h * 0.5], b], true); both(g, '#e2452b', '#ffd26a', 4); } // the fins on his back
  for (const i of [92, 118, 196, 222]) { // legs, with clouds at the claws
    const p = pts[i], s = i % 4 ? 1 : -1, a = off(p, s * 0.7), kx = a[0] + p.nx * s * 110 + p.tx * 40, ky = a[1] + p.ny * s * 110 + p.ty * 40, fx = Math.min(W - 130, Math.max(130, kx + p.nx * s * 60 - p.tx * 90)), fy = ky + p.ny * s * 40 - p.ty * 90; g.lineCap = 'round';
    for (const [w, col] of [[66, '#e8b13c'], [54, '#1f7f8c']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(kx, ky, fx, fy); g.stroke(); } for (let c = -1.5; c <= 1.5; c++) { g.strokeStyle = '#ffe3a6'; g.lineWidth = 15; g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + c * 34, fy - 34, fx + c * 46, fy + 6); g.stroke(); }
  }
  const hide = g.createLinearGradient(0, H, 0, top); hide.addColorStop(0, '#1b4f92'); hide.addColorStop(0.5, '#1f8f8c'); hide.addColorStop(1, '#2c9c70');
  path(g, [...pts.map((p) => off(p, 1)), ...pts.slice().reverse().map((p) => off(p, -1))], true); both(g, hide, '#e8b13c', 9);
  path(g, [...pts.map((p) => off(p, 0.97)), ...pts.slice().reverse().map((p) => off(p, 0.46))], true); both(g, '#ffe9bd'); g.strokeStyle = '#d9823a'; g.lineWidth = 4; for (let i = 2; i < N; i += 3) { const p = pts[i]; g.beginPath(); g.moveTo(...off(p, 0.46)); g.lineTo(...off(p, 0.97)); g.stroke(); }
  for (let i = 4, k = 0; i < N - 2; i += 4, k++) { const p = pts[i], a = Math.atan2(p.ty, p.tx); for (let u = -0.82 + (k % 2) * 0.16; u < 0.42; u += 0.32) { const [x, y] = off(p, u); g.beginPath(); g.arc(x, y, p.w * 0.2, a - 1.5, a + 1.5); both(g, k % 2 ? 'rgba(143,224,189,.24)' : null, '#a8ead0', 3.4); } }
  { // the head, turned up the road toward the pearl
    const p = pts[N], x = p.x, y = p.y + 20; g.lineCap = 'round';
    for (let i = 0; i < 13; i++) { const a = Math.PI * (0.08 + (i / 12) * 0.84), l = 190 + 40 * Math.sin(i * 2.3), ex = x + Math.cos(a) * l * 1.05, ey = y + Math.sin(a) * l * 0.62; path(g, [[x + Math.cos(a - 0.2) * 80, y + Math.sin(a - 0.2) * 40], [ex, ey], [x + Math.cos(a + 0.2) * 80, y + Math.sin(a + 0.2) * 40]], true); both(g, i % 2 ? '#e2452b' : '#f0862a', '#ffd26a', 4); }
    for (const k of [-1, 1]) { g.strokeStyle = '#e8b13c'; for (const [w, col] of [[30, '#8a5a1c'], [20, '#ffe3a6']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x + k * 52, y - 60); g.quadraticCurveTo(x + k * 150, y - 60, x + k * 168, y + 70); g.moveTo(x + k * 118, y - 34); g.quadraticCurveTo(x + k * 176, y - 60, x + k * 196, y - 20); g.stroke(); } }
    g.beginPath(); g.moveTo(x - 96, y + 10); g.bezierCurveTo(x - 112, y - 96, x - 78, y - 150, x - 78, y - 214); g.bezierCurveTo(x - 74, y - 270, x + 74, y - 270, x + 78, y - 214); g.bezierCurveTo(x + 78, y - 150, x + 112, y - 96, x + 96, y + 10); g.quadraticCurveTo(x, y + 62, x - 96, y + 10); both(g, '#2a9a86', '#e8b13c', 9);
    g.beginPath(); g.ellipse(x, y - 212, 62, 38, 0, 0, 7); both(g, '#8fe0bd', '#e8b13c', 6); for (const k of [-1, 1]) { g.fillStyle = INK; g.beginPath(); g.ellipse(x + k * 26, y - 226, 10, 14, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + k * 52, y - 84, 32, 25, k * 0.4, 0, 7); both(g, '#fffaf0', '#c4291a', 7); g.fillStyle = INK; g.beginPath(); g.arc(x + k * 50, y - 92, 13, 0, 7); g.fill(); g.strokeStyle = '#ffd26a'; g.lineWidth = 15; g.beginPath(); g.moveTo(x + k * 18, y - 112); g.quadraticCurveTo(x + k * 60, y - 146, x + k * 100, y - 106); g.stroke(); g.strokeStyle = '#e8b13c'; g.lineWidth = 9; g.beginPath(); g.moveTo(x + k * 62, y - 216); g.bezierCurveTo(x + k * 190, y - 300, x + k * 220, y - 160, x + k * 310, y - 260); g.stroke(); }
  }
  { const x = 512, y = 220; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, l = 150 + 34 * (i % 2); path(g, [[x + Math.cos(a - 0.3) * 74, y + Math.sin(a - 0.3) * 74], [x + Math.cos(a + 0.35) * l, y + Math.sin(a + 0.35) * l], [x + Math.cos(a + 0.3) * 74, y + Math.sin(a + 0.3) * 74]], true); both(g, i % 2 ? '#f0862a' : '#e2452b', '#ffd26a', 4); } const pearl = g.createRadialGradient(x - 24, y - 26, 8, x, y, 84); pearl.addColorStop(0, '#fffdf4'); pearl.addColorStop(1, '#ffc9a0'); g.beginPath(); g.arc(x, y, 82, 0, 7); both(g, pearl, PAL.gold, 8); }
  for (const [x, y, s] of [[270, 2500, 1.3], [760, 1960, 1.4], [250, 1440, 1.3], [790, 1130, 1.1]]) cloud(g, x, y, s);
}

export function paintScrolls(small = matchMedia('(pointer: coarse)').matches) {
  return [mountains, river, plum, dragon].map((paint) => {
    const c = document.createElement('canvas'), k = small ? 0.5 : 1; c.width = W * k; c.height = H * k; const g = c.getContext('2d'); g.scale(k, k);
    silk(g); g.save(); paint(g); g.restore(); mount(g);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
  });
}
