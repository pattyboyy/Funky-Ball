// Every texture is painted on a canvas at load time, so the game ships no image files.
import * as THREE from 'three';

export const PAL = {
  silk: '#f0cf8e', azurite: '#1f5f9f', malachite: '#2c9c80', jade: '#8fd0b0', ivory: '#fdf3dc',
  vermilion: '#d63a22', wine: '#8c1f1c', gold: '#f2b637', ink: '#1d2630', peach: '#ff8f78', bronze: '#a9742f',
};

export function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
export function tex(c, { color = true, repeat = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export function speckle(g, w, h, n, colors, size = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = colors[(rnd() * colors.length) | 0]; g.globalAlpha = 0.05 + rnd() * 0.1; g.fillRect(rnd() * w, rnd() * h, size * (0.5 + rnd()), size * (0.5 + rnd())); }
  g.globalAlpha = 1;
}
// The square spiral found on old bronze and temple walls.
function fret(g, x, y, s) {
  const u = s / 8;
  g.beginPath();
  g.moveTo(x + u, y + 7 * u);
  for (const [a, b] of [[1, 1], [7, 1], [7, 7], [3, 7], [3, 3], [5, 3], [5, 5]]) g.lineTo(x + a * u, y + b * u);
  g.stroke();
}

// Two-by-two checker with inlaid gold joints. Returns { map, bump }.
function tiles(a, b, line) {
  const S = 512, [c, g] = canvas(S), [d, h] = canvas(S), T = S / 2;
  h.fillStyle = '#aaa'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * T, y = j * T, dark = (i + j) % 2;
    const grd = g.createLinearGradient(x, y, x + T, y + T);
    const base = new THREE.Color(dark ? a : b);
    grd.addColorStop(0, '#' + base.clone().offsetHSL(0, 0, 0.03).getHexString());
    grd.addColorStop(1, '#' + base.clone().offsetHSL(0, 0, -0.03).getHexString());
    g.fillStyle = grd; g.fillRect(x, y, T, T);
    g.lineWidth = 7; g.strokeStyle = dark ? 'rgba(255,255,255,.13)' : 'rgba(60,30,10,.09)';
    h.lineWidth = 7; h.strokeStyle = '#777';
    for (const k of [g, h]) fret(k, x + T * 0.27, y + T * 0.27, T * 0.46);
  }
  speckle(g, S, S, 1500, ['#fff', '#000'], 3);
  for (const [k, col, w] of [[g, line, 7], [h, '#333', 9]]) {
    k.strokeStyle = col; k.lineWidth = w; k.beginPath();
    for (const v of [0, T, S]) { k.moveTo(v, 0); k.lineTo(v, S); k.moveTo(0, v); k.lineTo(S, v); }
    k.stroke();
  }
  return { map: tex(c), bump: tex(d, { color: false }) };
}

function planks() {
  const S = 512, [c, g] = canvas(S), [d, h] = canvas(S), n = 6, H = S / n;
  h.fillStyle = '#aaa'; h.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    const base = new THREE.Color(i % 2 ? '#c8412a' : '#b03222').offsetHSL(0, 0, (rnd() - 0.5) * 0.04);
    g.fillStyle = '#' + base.getHexString(); g.fillRect(0, i * H, S, H);
    g.strokeStyle = 'rgba(70,8,4,.2)'; g.lineWidth = 2;
    for (let k = 0; k < 9; k++) { const y = i * H + rnd() * H; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(S * 0.3, y + 8 * rnd(), S * 0.7, y - 8 * rnd(), S, y); g.stroke(); }
    g.fillStyle = 'rgba(40,4,2,.75)'; g.fillRect(0, i * H, S, 6);
    g.fillStyle = 'rgba(255,190,140,.35)'; g.fillRect(0, i * H + 6, S, 3);
    h.fillStyle = '#222'; h.fillRect(0, i * H, S, 7);
    g.fillStyle = PAL.gold;
    for (const x of [0.12, 0.88]) { g.beginPath(); g.arc(x * S, (i + 0.55) * H, 7, 0, 7); g.fill(); }
  }
  return { map: tex(c), bump: tex(d, { color: false }) };
}

function scales(top, low, rimCol, rows = 8, cols = 8, S = 512) {
  const [c, g] = canvas(S), [d, h] = canvas(S), w = S / cols, r = S / rows;
  g.fillStyle = low; g.fillRect(0, 0, S, S); h.fillStyle = '#333'; h.fillRect(0, 0, S, S);
  for (let j = -1; j <= rows + 1; j++) for (let i = -1; i <= cols; i++) {
    const x = (i + (j & 1 ? 0.5 : 0) + 0.5) * w, y = j * r;
    for (const [k, isH] of [[g, 0], [h, 1]]) {
      const grd = k.createRadialGradient(x, y - r * 0.2, 2, x, y, w * 0.72);
      if (isH) { grd.addColorStop(0, '#555'); grd.addColorStop(1, '#eee'); } else { grd.addColorStop(0, low); grd.addColorStop(1, top); }
      k.fillStyle = grd; k.beginPath(); k.ellipse(x, y, w * 0.56, r * 1.1, 0, 0, Math.PI); k.fill();
      k.lineWidth = isH ? 5 : 5; k.strokeStyle = isH ? '#444' : rimCol; k.stroke();
    }
  }
  return { map: tex(c), bump: tex(d, { color: false }) };
}

function blossom(g, x, y, r, col) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + x;
    g.fillStyle = col; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.55, r * 0.42, a, 0, 7); g.fill();
  }
  g.fillStyle = PAL.gold; g.beginPath(); g.arc(x, y, r * 0.24, 0, 7); g.fill();
}

function parasol(main, dark, ring, petal) {
  const S = 1024, [c, g] = canvas(S), m = S / 2, N = 24;
  g.fillStyle = main; g.fillRect(0, 0, S, S);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    g.fillStyle = i % 2 ? main : dark;
    g.beginPath(); g.moveTo(m, m); g.arc(m, m, m, a, a + (Math.PI * 2) / N); g.fill();
  }
  const band = (r, w, col) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(m, m, r, 0, 7); g.stroke(); };
  band(m * 0.66, m * 0.2, ring);
  band(m * 0.77, 8, PAL.gold); band(m * 0.55, 8, PAL.gold); band(m * 0.98, 18, PAL.gold); band(m * 0.16, 40, ring); band(m * 0.2, 8, PAL.gold);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; blossom(g, m + Math.cos(a) * m * 0.66, m + Math.sin(a) * m * 0.66, i % 2 ? 44 : 30, petal); }
  g.lineWidth = 3; g.strokeStyle = 'rgba(40,20,10,.35)';
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); g.stroke(); }
  return { map: tex(c, { repeat: false }) };
}

function nimbus() { // the somersault cloud, seen from above
  const S = 512, [c, g] = canvas(S), m = S / 2, grd = g.createRadialGradient(m, m, 10, m, m, m);
  grd.addColorStop(0, '#fff8df'); grd.addColorStop(0.6, '#ffe08c'); grd.addColorStop(1, '#ffb93a');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  g.lineCap = 'round'; g.strokeStyle = '#e08a1e';
  for (const [x, y, r, d] of [[m, m, 104, 0], [m - 128, m - 84, 58, 1], [m + 134, m - 70, 58, 3], [m - 110, m + 116, 58, 5], [m + 118, m + 112, 62, 2], [m, m - 178, 46, 4], [m, m + 186, 42, 0]]) {
    g.lineWidth = 11; g.beginPath();
    for (let a = 0; a < 11; a += 0.12) { const k = r * (1 - a * 0.08), px = x + Math.cos(a + d) * k, py = y + Math.sin(a + d) * k; if (a) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  }
  return { map: tex(c, { repeat: false }) };
}

function emblem() { // the peach of immortality in a ring of clouds, inlaid in the first terrace
  const S = 1024, [c, g] = canvas(S), m = S / 2, disc = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(m, m, m * r, 0, 7); g.fill(); }, ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(m, m, m * r, 0, 7); g.stroke(); };
  disc(1, PAL.vermilion); disc(0.7, PAL.ivory); ring(0.975, 26, PAL.gold); ring(0.71, 14, PAL.gold); ring(0.64, 5, PAL.gold);
  g.lineCap = 'round';
  for (let i = 0; i < 10; i++) { // curling clouds round the rim
    g.save(); g.translate(m, m); g.rotate((i / 10) * Math.PI * 2); g.translate(0, -m * 0.835); g.strokeStyle = '#ffe3a6'; g.lineWidth = 11;
    for (const [x, r, d] of [[0, 44, 1], [-62, 28, -1], [62, 28, 1]]) { g.beginPath(); for (let a = 0; a < 9; a += 0.15) { const k = r * (1 - a * 0.1), px = x + d * Math.cos(a - 1.6) * k, py = Math.sin(a - 1.6) * k * 0.86 + (x ? 14 : 0); if (a) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
    g.restore();
  }
  const leaf = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fillStyle = PAL.malachite; g.fill(); g.lineWidth = 7; g.strokeStyle = PAL.gold; g.stroke(); g.beginPath(); g.moveTo(8, 0); g.lineTo(l * 0.86, 0); g.lineWidth = 4; g.stroke(); g.restore(); };
  leaf(m - 20, m + 158, Math.PI - 0.25, 218, 62); leaf(m + 20, m + 158, 0.25, 218, 62); leaf(m - 8, m + 150, Math.PI - 0.95, 190, 54); leaf(m + 8, m + 150, 0.95, 190, 54);
  const fruit = () => { g.beginPath(); g.moveTo(m + 16, m - 214); g.bezierCurveTo(m + 70, m - 150, m + 186, m - 110, m + 186, m + 24); g.bezierCurveTo(m + 186, m + 140, m + 86, m + 184, m, m + 172); g.bezierCurveTo(m - 86, m + 184, m - 186, m + 140, m - 186, m + 24); g.bezierCurveTo(m - 186, m - 100, m - 60, m - 150, m + 16, m - 214); };
  const skin = g.createRadialGradient(m - 60, m + 40, 30, m, m, 240); skin.addColorStop(0, '#ffd9a0'); skin.addColorStop(0.55, '#ffa583'); skin.addColorStop(1, '#ee5a4a');
  fruit(); g.fillStyle = skin; g.fill(); g.lineWidth = 12; g.strokeStyle = PAL.gold; g.stroke();
  g.beginPath(); g.moveTo(m + 14, m - 196); g.bezierCurveTo(m - 74, m - 70, m - 70, m + 90, m - 4, m + 164); g.lineWidth = 9; g.strokeStyle = '#d8483c'; g.stroke();
  return { map: tex(c, { repeat: false }) };
}

function plaza() {
  const S = 1024, [c, g] = canvas(S), m = S / 2;
  g.fillStyle = PAL.ivory; g.fillRect(0, 0, S, S);
  const rings = [[1, 24, '#2c9c80', '#c9ecd8'], [0.78, 24, '#c9ecd8', '#2c9c80'], [0.56, 12, PAL.vermilion, PAL.ivory], [0.34, 12, PAL.ivory, PAL.vermilion]];
  for (const [r, n, a, b] of rings) {
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(m, m); g.arc(m, m, m * r, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2); g.fill(); }
    g.strokeStyle = PAL.gold; g.lineWidth = 9; g.beginPath(); g.arc(m, m, m * r, 0, 7); g.stroke();
  }
  g.fillStyle = PAL.gold; g.beginPath(); g.arc(m, m, m * 0.14, 0, 7); g.fill();
  blossom(g, m, m, m * 0.1, PAL.ivory);
  return { map: tex(c, { repeat: false }) };
}

function drumSkin() {
  const S = 512, [c, g] = canvas(S), m = S / 2;
  const grd = g.createRadialGradient(m, m, 10, m, m, m);
  grd.addColorStop(0, '#fff6df'); grd.addColorStop(1, '#eccf97');
  g.fillStyle = grd; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 3; i++) { // three comma swirl
    g.save(); g.translate(m, m); g.rotate((i / 3) * Math.PI * 2); g.fillStyle = [PAL.vermilion, PAL.azurite, PAL.gold][i];
    g.beginPath(); g.arc(0, -m * 0.3, m * 0.25, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-m * 0.25, -m * 0.3); g.quadraticCurveTo(-m * 0.3, m * 0.12, m * 0.12, m * 0.16); g.quadraticCurveTo(-m * 0.02, -m * 0.02, m * 0.1, -m * 0.12); g.fill();
    g.restore();
  }
  g.lineWidth = 12; g.strokeStyle = PAL.wine; g.beginPath(); g.arc(m, m, m * 0.74, 0, 7); g.stroke();
  return { map: tex(c, { repeat: false }) };
}

function drumSide() {
  const S = 256, [c, g] = canvas(S);
  g.fillStyle = '#d23a24'; g.fillRect(0, 0, S, S);
  g.fillStyle = '#a82318'; for (let i = 0; i < 8; i += 2) g.fillRect((i * S) / 8, 0, S / 8, S);
  g.fillStyle = PAL.gold;
  for (const y of [0.4, 0.92]) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(((i + 0.5) * S) / 6, y * S, 9, 0, 7); g.fill(); }
  g.fillStyle = PAL.ivory; g.fillRect(0, S * 0.6, S, S * 0.12);
  return { map: tex(c) };
}

function cloudCurl() { // an auspicious cloud, drawn like the ones on old silk
  const [c, g] = canvas(1024, 512);
  const puff = (x, y, r) => {
    const grd = g.createRadialGradient(x - r * 0.2, y - r * 0.4, r * 0.1, x, y, r);
    grd.addColorStop(0, '#fffdf4'); grd.addColorStop(0.7, '#fdeccb'); grd.addColorStop(1, '#f7c9a0');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = '#dd9a3a'; g.lineWidth = 7; g.beginPath(); g.arc(x, y, r - 3, 0, 7); g.stroke();
    g.lineWidth = 5; g.beginPath();
    for (let a = 0; a < 9; a += 0.15) { const k = r * (0.72 - a * 0.068), px = x + Math.cos(a + 2) * k, py = y + Math.sin(a + 2) * k; if (a) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  };
  for (const [x, y, r] of [[180, 330, 74], [850, 340, 66], [320, 250, 104], [710, 260, 98], [510, 190, 134], [250, 370, 66], [780, 375, 60], [420, 340, 92], [610, 345, 88]]) puff(x, y, r);
  g.fillStyle = '#fdeccb';
  g.beginPath(); g.moveTo(20, 405); g.quadraticCurveTo(512, 380, 1004, 405); g.quadraticCurveTo(700, 455, 512, 440); g.quadraticCurveTo(300, 455, 20, 405); g.fill();
  g.strokeStyle = '#dd9a3a'; g.lineWidth = 6; g.stroke();
  return tex(c, { repeat: false });
}

function softDot() {
  const [c, g] = canvas(64), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return tex(c, { color: false, repeat: false });
}

export function paintAll() {
  return {
    tile: tiles('#2f9f86', '#e9f3df', '#e0a62f'),
    tileRed: tiles('#c23a26', '#fbe6c2', '#e0a62f'),
    plank: planks(),
    scales: scales('#8fe0bd', '#1d8a72', '#f0c04a', 6, 6),
    hide: scales('#2f9f9a', '#144f86', '#d9a437', 4, 4, 256),
    belly: scales('#ffe9bd', '#f0b87a', '#d9823a', 6, 2, 256),
    parasol0: parasol('#e2452b', '#c93420', '#fff1d6', '#ff9d92'),
    parasol1: parasol('#2a72b5', '#1f5f9f', '#fff1d6', '#ff8f78'),
    parasol2: parasol('#f3b93d', '#e6a32a', '#d63a22', '#fff1d6'),
    plaza: plaza(), emblem: emblem(), nimbus: nimbus(), drumSkin: drumSkin(), drumSide: drumSide(), curl: cloudCurl(), dot: softDot(),
  };
}
