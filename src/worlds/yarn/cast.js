// Who is made of wool up here: Purl the penguin, puffins, seals, bear cubs, hares, a fox with a mitten, and rather a lot of buttons.
import * as THREE from 'three';
import { jewel } from '../../glass.js';
import { glassBall, landingMark } from '../../actors.js';
import { V, dye, lump, rod, merge, Swarm } from '../../kit.js';
import { canvas } from '../../textures.js';
import { fuzzy, relief, YARN as Y } from './look.js';

const GLASS = { low: [0.62, 0.86, 1], high: [0.95, 0.99, 1], warm: [1, 0.86, 0.72], cool: [0.7, 0.9, 1], metal: [1, 0.78, 0.36] };
const sph = new THREE.SphereGeometry(1, 24, 18);

export const purl = (M) => function buildHero(time) {
  const wool = (color, glow = 0.3, o = {}) => fuzzy(new THREE.MeshStandardMaterial({ map: M.T.plain, normalMap: M.N.knit, normalScale: new THREE.Vector2(0.8, 0.8), color, emissive: color, emissiveIntensity: glow, roughness: 0.95, ...o })), felt = (color, glow = 0.35) => fuzzy(new THREE.MeshStandardMaterial({ map: M.T.plush, normalMap: M.N.felt, color, emissive: color, emissiveIntensity: glow, roughness: 0.95 })), shiny = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.12, ...o });
  const navy = wool('#35508f', 0.42), cream = wool('#fff4e0', 0.28), red = wool('#f0415c', 0.4), teal = wool('#27a3a6', 0.4), orange = felt('#ff9a3c'), pink = felt('#ff9fb0'), pom = felt('#fff4e0', 0.3), ink = shiny('#141a30'), white = shiny('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), wood = shiny('#e8b070', { roughness: 0.5, emissive: '#8a5a2a', emissiveIntensity: 0.3 });
  const root = new THREE.Group(), bird = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), put = (p, geo, mat, x, y, z, s = 1, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; p.add(m); return m; };
  // He faces -z.
  bird.add(body); body.add(head); root.add(bird);
  put(body, new THREE.LatheGeometry([[0.001, -0.255], [0.09, -0.25], [0.145, -0.21], [0.166, -0.13], [0.158, -0.03], [0.128, 0.06], [0.1, 0.11]].map(([x, y]) => new THREE.Vector2(x, y)), 28), navy, 0, 0, 0); put(body, sph, cream, 0, -0.105, -0.036, [0.127, 0.142, 0.138]); put(body, new THREE.ConeGeometry(0.05, 0.12, 10), navy, 0, -0.2, 0.15, [1, 1, 0.5], [2, 0, 0]);
  for (const [x, y] of [[0, -0.06], [0, -0.13]]) put(body, sph, red, x, y, -0.17, [0.016, 0.016, 0.008]);
  head.position.set(0, 0.17, -0.005); put(head, sph, navy, 0, 0, 0, [0.142, 0.132, 0.134]); for (const k of [-1, 1]) { put(head, sph, cream, k * 0.05, -0.012, -0.052, [0.077, 0.086, 0.09]); put(head, sph, ink, k * 0.058, 0.016, -0.131, [0.023, 0.028, 0.014]); put(head, sph, white, k * 0.051, 0.027, -0.144, 0.0072); put(head, sph, white, k * 0.064, 0.007, -0.143, 0.0036); put(head, sph, pink, k * 0.096, -0.034, -0.105, [0.023, 0.015, 0.014]); }
  const lids = [-1, 1].map((k) => { const m = put(head, sph, cream, k * 0.058, 0.016, -0.128, [0.027, 0.032, 0.019]); m.visible = false; return m; });
  put(head, new THREE.ConeGeometry(0.036, 0.085, 14), orange, 0, -0.022, -0.168, [1.15, 1, 0.8], [-Math.PI / 2 - 0.1, 0, 0]);
  const hat = new THREE.Group(); hat.position.set(0, 0.05, 0.012); hat.rotation.x = 0.16; head.add(hat); put(hat, new THREE.SphereGeometry(1, 24, 12, 0, 6.2832, 0, Math.PI / 2), teal, 0, 0.02, 0, [0.137, 0.125, 0.134]); put(hat, new THREE.TorusGeometry(0.131, 0.024, 10, 32), cream, 0, 0.02, 0, 1, [Math.PI / 2, 0, 0]); const bob = put(hat, new THREE.IcosahedronGeometry(1, 2), pom, 0, 0.158, 0, 0.046);
  put(body, new THREE.TorusGeometry(0.108, 0.038, 12, 30), red, 0, 0.068, 0, [1, 1, 0.9], [Math.PI / 2, 0, 0]); put(body, sph, red, 0.085, 0.055, 0.07, [0.04, 0.036, 0.036]);
  const wings = [-1, 1].map((k) => { const g = new THREE.Group(); g.position.set(k * 0.135, 0.035, 0); put(g, sph, navy, k * 0.012, -0.095, 0, [0.022, 0.115, 0.056]); body.add(g); return g; }), feet = [-1, 1].map((k) => { const g = new THREE.Group(); g.position.set(k * 0.065, -0.245, 0); for (const a of [-0.5, 0, 0.5]) put(g, sph, orange, Math.sin(a) * 0.04, -0.012, -0.045 * Math.cos(a) - 0.012, [0.018, 0.014, 0.042], [0, -a, 0]); put(g, sph, orange, 0, -0.008, -0.01, [0.034, 0.018, 0.04]); body.add(g); return g; });
  // The loose end of his scarf: a strip that streams out behind him.
  const N = 9, tail = new THREE.PlaneGeometry(1, 1, 1, N), P = tail.attributes.position, flag = red.clone(); fuzzy(flag); flag.side = THREE.DoubleSide; const end = new THREE.Mesh(tail, flag); end.castShadow = true; end.frustumCulled = false; body.add(end); { const u = tail.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.3, u.getY(i) * 1.1); }
  // When there is nothing to do, he knits.
  const work = new THREE.Group(); body.add(work); work.position.set(0, -0.03, -0.2); const pins = [-1, 1].map((k) => { const g = new THREE.Group(); put(g, new THREE.CylinderGeometry(0.0055, 0.0035, 0.2, 6), wood, 0, 0, 0); put(g, sph, red, 0, 0.1, 0, 0.012); g.rotation.z = k * 0.9; g.position.x = k * 0.05; work.add(g); return g; }); put(work, new THREE.BoxGeometry(0.085, 0.075, 0.014, 4, 4, 1), teal, 0, -0.055, 0);
  bird.position.y = -0.03; bird.scale.setScalar(1.16); const { shell, outer } = glassBall(time, GLASS), mark = landingMark([0.05, 0.12, 0.3]); root.add(shell);
  let yaw = Math.PI, phase = 0, air = 0, cheer = 0, slide = 0, idle = 0, knit = 0, spin = 0;
  return {
    root, shell, mark, face(v) { yaw = v; },
    update(dt, t, game, pos, q, lean) {
      root.position.copy(pos); shell.quaternion.set(...q); const [vx, vy, vz] = game.ball.v, sp = Math.hypot(vx, vz), ease = (k) => 1 - Math.exp(-dt * k), to = (v, on, k) => v + ((on ? 1 : 0) - v) * ease(k);
      if (sp > 0.5) { const d = Math.atan2(-vx, -vz) - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * ease(Math.min(12, sp * 1.8)); }
      const fly = !!game.gliding, ice = game.ball.on === 'ice' && game.ball.air < 0.15 && sp > 2.5, loop = !!game.whirl; idle = sp < 0.25 && game.state === 'play' && game.ball.air === 0 ? idle + dt : 0;
      air = to(air, !fly && !loop && (game.ball.air > 0.2 || game.state === 'fall'), 10); cheer = to(cheer, game.state === 'goal', 6); slide = to(slide, fly || ice || loop, 7); knit = to(knit, idle > 2.2, 7); spin += dt * 9; phase += dt * Math.min(24, 3.2 * sp);
      const run = Math.min(1, sp / 2.5) * (1 - air) * (1 - cheer) * (1 - slide), sw = Math.sin(phase) * run, up = Math.max(air, cheer), flap = Math.sin(t * 21);
      bird.rotation.set(0, yaw, 0); body.rotation.x = -(0.05 + Math.min(0.28, sp * 0.02)) * run - slide * 1.36 + Math.sin(t * 9) * 0.1 * air; body.rotation.z = sw * 0.24 - lean * (0.3 + slide * 0.5); body.rotation.y = -sw * 0.18; // a waddle
      body.position.set(0, Math.abs(Math.cos(phase)) * 0.022 * run - 0.07 * slide * (fly ? 0 : 1) + Math.abs(Math.sin(t * 7)) * 0.07 * cheer, 0.03 * slide);
      feet.forEach((f, i) => { const k = i ? 1 : -1; f.rotation.set(k * sw * 0.8 + slide * (1.2 + 0.35 * Math.sin(t * 11 + i * 3) * (ice ? 1 : 0.2)) + air * k * Math.sin(t * 16) * 0.5, 0, 0); f.position.y = -0.245 + Math.max(0, k * sw) * 0.03; });
      wings.forEach((w, i) => { const k = i ? 1 : -1; w.rotation.set(slide * (loop ? -0.6 : 0.15) + knit * 1.15, 0, k * (0.22 + 0.25 * run + 0.12 * sw * k + up * (1.5 + 0.55 * flap) + slide * (fly ? 1.28 + 0.07 * Math.sin(t * 13 + i) : 0.5) - knit * 0.3)); });
      head.rotation.set(-body.rotation.x * 0.62 + Math.sin(t * 1.6) * 0.03 - knit * 0.42, Math.sin(t * 0.7) * 0.2 * (1 - run) * (1 - slide) * (1 - knit), lean * 0.25 - sw * 0.1); hat.position.y = 0.05 + 0.03 * air + 0.05 * cheer * Math.abs(Math.sin(t * 7)); bob.position.set(Math.sin(t * 6 + phase) * 0.006, 0.158, Math.min(0.02, sp * 0.0012));
      work.visible = knit > 0.02; work.scale.setScalar(Math.max(0.01, knit)); pins.forEach((p, i) => { p.rotation.x = Math.sin(t * 13 + i * 3.1) * 0.25; p.rotation.z = (i ? 1 : -1) * (0.9 + 0.12 * Math.sin(t * 13 + i * 2)); }); const blink = (t % 3.3 < 0.11) || cheer > 0.7; for (const l of lids) l.visible = blink;
      const blow = Math.min(1, sp / 9), len = 0.26; for (let j = 0; j <= N; j++) { const u = j / N, wave = Math.sin(u * 5 - t * (5 + blow * 9)) * u * (0.022 + 0.04 * blow), fall = u * len * (1 - blow * 0.75), back = u * len * (0.25 + blow * 0.72); for (let i = 0; i < 2; i++) { const w = (i - 0.5) * 0.062; P.setXYZ(j * 2 + i, 0.095 + w * 0.8 + wave, 0.062 - fall + w * 0.35 * blow, 0.09 + back + Math.abs(wave) * 0.3); } } P.needsUpdate = true; tail.computeVertexNormals();
      outer.material.uniforms.boost.value = Math.max(0, Math.min(1, (Math.hypot(vx, vy, vz) - 13) / 9));
    },
  };
};

// ---------------------------------------------------------------- things to collect
export function buttonGeometry(R = 0.3, holes = 4, seg = 26, curve = 9) { // stands on its edge, facing z
  const s = new THREE.Shape(); const TAU = Math.PI * 2; s.absarc(0, 0, R * 0.8, 0, TAU); for (let i = 0; i < holes; i++) { const a = (i + 0.5) * (TAU / holes), h = new THREE.Path(); h.absarc(Math.cos(a) * R * 0.27, Math.sin(a) * R * 0.27, R * 0.13, 0, TAU, true); s.holes.push(h); }
  const face = new THREE.ExtrudeGeometry(s, { depth: R * 0.16, bevelEnabled: false, curveSegments: curve }).translate(0, 0, -R * 0.08), rim = new THREE.LatheGeometry([[0.78, -0.14], [0.93, -0.17], [1, -0.08], [1, 0.08], [0.93, 0.17], [0.78, 0.14], [0.76, 0.05]].map(([r, z]) => new THREE.Vector2(r * R, z * R)), seg).rotateX(Math.PI / 2); return merge([face, rim.toNonIndexed()].map((g) => { g.deleteAttribute('uv'); return g; }));
}
function thimble() { return new THREE.LatheGeometry([[0.2, -0.24], [0.255, -0.25], [0.275, -0.215], [0.25, -0.18], [0.235, -0.1], [0.212, 0.06], [0.185, 0.17], [0.12, 0.235], [0.001, 0.25]].map(([r, y]) => new THREE.Vector2(r, y)), 30); }
export function buildLoot(level, root) {
  const plain = [], gold = [], size = level.peaches.map(() => 1), inks = ['#ff5a70', '#35c1bb', '#ffcd45', '#ff9fb6', '#fff3df', '#79aef5'].map((c) => new THREE.Color(c)); level.peaches.forEach((p, i) => (p.gold ? gold : plain).push({ ...p, i }));
  const [c, g] = canvas(256); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 10; j++) for (let i = 0; i < 16; i++) { const x = (i + (j % 2) * 0.5) * 16, y = 14 + j * 15, r = g.createRadialGradient(x, y, 0, x, y, 6); r.addColorStop(0, '#000'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(x - 6, y - 6, 12, 12); }
  const A = new Swarm(root, buttonGeometry(), jewel(new THREE.MeshStandardMaterial({ roughness: 0.16, emissive: '#ffffff', emissiveIntensity: 0.05 }), { k: 0.6, pane: 0.5 }), plain.length, { tint: true, far: buttonGeometry(0.3, 4, 12, 3), reach: 32 }), B = new Swarm(root, thimble(), jewel(new THREE.MeshStandardMaterial({ color: '#ffcf57', metalness: 0.92, roughness: 0.22, normalMap: relief(c, 1.6), emissive: '#ff9a1a', emissiveIntensity: 0.55 }), { k: 0.8, metal: 0.8, pane: 0.5 }), gold.length), at = [0, 0, 0], q = [0, 0, 0, 1];
  return { update(dt, t, got, ball) {
    for (const [S, list, base] of [[A, plain, 1], [B, gold, 1.9]]) {
      S.begin(ball); for (const { p, i } of list) {
        if (Math.hypot(p[0] - ball[0], p[2] - ball[2]) > 125) { size[i] = got[i] ? 0 : 1; continue; } if (got[i]) { size[i] = Math.max(0, size[i] - dt * 5); if (!size[i]) continue; } else size[i] = 1;
        const a = t * 1.5 + i * 0.5, k = S === B ? 0.12 * Math.sin(t * 1.3 + i) : 0.16; at[0] = p[0]; at[1] = p[1] + Math.sin(t * 2.1 + i * 0.7) * 0.06 + (1 - size[i]) * 0.7; at[2] = p[2]; const ca = Math.cos(a / 2), sa = Math.sin(a / 2), ck = Math.cos(k / 2), sk = Math.sin(k / 2); q[0] = ca * sk; q[1] = sa * ck; q[2] = -sa * sk; q[3] = ca * ck; S.put(at, q, base * size[i] * (1 + (1 - size[i]) * 0.9), S === A ? inks[i % 6] : undefined);
      } S.end();
    }
  } };
}

// ---------------------------------------------------------------- the menagerie. All stand on y = 0 and look along -z.
const eyes = (x, y, z, r, c = '#141a30') => [-1, 1].flatMap((k) => [dye(lump(r, r * 1.15, r * 0.6, k * x, y, z, 7, 5), c), dye(lump(r * 0.3, r * 0.3, r * 0.3, k * x - r * 0.3, y + r * 0.45, z - r * 0.5, 4, 3), '#ffffff')]);
const muffler = (r, y, c, w = 0.13) => [dye(new THREE.TorusGeometry(r, w, 7, 18).rotateX(Math.PI / 2).scale(1, 1, 0.95).translate(0, y, 0), (a) => c), dye(new THREE.BoxGeometry(w * 1.7, r * 1.1, w * 0.7).rotateZ(0.18).translate(r * 0.55, y - r * 0.62, -r * 0.82), c), dye(new THREE.BoxGeometry(w * 1.75, r * 0.2, w * 0.75).rotateZ(0.18).translate(r * 0.63, y - r * 1.05, -r * 0.82), '#fff4e0')];
const skates = (x) => [-1, 1].flatMap((k) => [dye(lump(0.17, 0.1, 0.27, k * x, 0.16, -0.03, 8, 5), '#6b3f7f'), dye(new THREE.BoxGeometry(0.035, 0.12, 0.62).translate(k * x, 0.06, -0.05), '#dfe8f2')]);
export function puffin() {
  const K = '#27305a', W = '#fff6e6', O = '#ff8a3c'; return merge([dye(lump(0.42, 0.62, 0.4, 0, 0.66, 0, 14, 10), (x, y, z) => (z < -0.02 && Math.abs(x) < 0.33 && y < 1.02 ? W : K)), dye(lump(0.31, 0.29, 0.3, 0, 1.28, 0, 14, 10), (x, y, z) => (z < 0.02 && Math.abs(x) > 0.055 && y < 1.44 ? W : K)),
    dye(new THREE.ConeGeometry(0.17, 0.42, 8, 4).rotateX(-Math.PI / 2).scale(0.62, 1.15, 1).translate(0, 1.24, -0.44), (x, y, z) => (z < -0.5 ? '#e23a55' : z < -0.4 ? '#ffd071' : z < -0.34 ? '#e23a55' : '#5b78b8')), ...eyes(0.17, 1.35, -0.23, 0.045), dye(new THREE.ConeGeometry(0.06, 0.12, 3).rotateZ(-0.4).translate(0.19, 1.45, -0.22), K), dye(new THREE.ConeGeometry(0.06, 0.12, 3).rotateZ(0.4).translate(-0.19, 1.45, -0.22), K),
    ...[-1, 1].flatMap((k) => [dye(lump(0.07, 0.36, 0.2, 0, 0, 0, 7, 6).rotateZ(k * 0.28).translate(k * 0.42, 0.72, 0.02), K), dye(lump(0.14, 0.05, 0.2, k * 0.17, 0.05, -0.12, 7, 4), O)])]);
}
export function seal(c = '#7ea6cf', s = Y.red) {
  const W = '#fff1dc'; return merge([dye(lump(0.68, 0.78, 0.6, 0, 0.88, 0, 16, 11), (x, y, z) => (z < -0.22 && Math.abs(x) < 0.44 ? W : (Math.sin(x * 9 + 1) * Math.sin(y * 8) * Math.sin(z * 9 + 2) > 0.35 ? '#6690bd' : c))), dye(lump(0.45, 0.41, 0.43, 0, 1.62, -0.04, 14, 10), c), ...[-1, 1].map((k) => dye(lump(0.17, 0.13, 0.13, k * 0.11, 1.5, -0.42, 8, 6), W)), dye(lump(0.08, 0.055, 0.06, 0, 1.6, -0.54, 7, 5), '#2a3350'), ...eyes(0.2, 1.72, -0.38, 0.075), ...[-1, 1].flatMap((k) => [dye(lump(0.09, 0.42, 0.2, 0, 0, 0, 8, 6).rotateZ(k * 1.05).translate(k * 0.82, 1.06, -0.06), c), dye(rod(0.008, 0.008, 0.36, 0, 0, 0, 0, 1.5 + k * 0.1, 3).translate(k * 0.36, 1.5, -0.44), W)]), dye(lump(0.36, 0.09, 0.22, 0, 0.3, 0.62, 8, 5), c), ...muffler(0.45, 1.26, s), ...skates(0.3)]);
}
export function cub(s = Y.teal) {
  const W = '#fffaf0', D = '#eadfcf'; return merge([dye(lump(0.66, 0.7, 0.58, 0, 0.88, 0, 16, 11), (x, y, z) => (z < -0.3 && Math.abs(x) < 0.38 ? W : '#f8efe0')), dye(lump(0.52, 0.46, 0.46, 0, 1.62, -0.02, 14, 10), W), dye(lump(0.23, 0.18, 0.2, 0, 1.5, -0.43, 9, 7), D), dye(lump(0.09, 0.065, 0.06, 0, 1.58, -0.61, 7, 5), '#2a3350'), ...eyes(0.19, 1.7, -0.41, 0.06), ...[-1, 1].flatMap((k) => [dye(lump(0.16, 0.16, 0.08, k * 0.38, 1.99, 0, 8, 6), W), dye(lump(0.09, 0.09, 0.05, k * 0.38, 1.98, -0.06, 7, 5), '#ffb0bd'), dye(lump(0.17, 0.42, 0.19, 0, 0, 0, 8, 6).rotateZ(k * 0.95).translate(k * 0.76, 1.08, -0.08), W), dye(lump(0.19, 0.17, 0.19, k * 1.06, 0.88, -0.08, 7, 5), s), dye(lump(0.22, 0.24, 0.24, k * 0.3, 0.3, 0, 8, 6), W)]), ...muffler(0.44, 1.24, s), ...skates(0.3)]);
}
export function hare(s = Y.mustard) {
  const W = '#ffffff', P = '#ffb0bd'; return merge([dye(lump(0.52, 0.68, 0.5, 0, 0.86, 0, 14, 10), (x, y, z) => (z < -0.24 && Math.abs(x) < 0.3 ? '#fff3dc' : W)), dye(lump(0.42, 0.4, 0.4, 0, 1.55, -0.03, 14, 10), W), ...[-1, 1].flatMap((k) => [dye(lump(0.12, 0.46, 0.08, 0, 0, 0, 8, 7).rotateZ(-k * 0.2).rotateX(0.12).translate(k * 0.2, 2.2, 0.04), (x, y) => (y > 2.5 ? '#2a3350' : W)), dye(lump(0.065, 0.32, 0.05, 0, 0, 0, 6, 6).rotateZ(-k * 0.2).rotateX(0.12).translate(k * 0.2, 2.16, -0.03), P), dye(lump(0.12, 0.1, 0.1, k * 0.09, 1.45, -0.38, 7, 5), W), dye(lump(0.13, 0.36, 0.15, 0, 0, 0, 7, 6).rotateZ(k * 0.85).translate(k * 0.6, 1.02, -0.1), W), dye(lump(0.15, 0.15, 0.15, k * 0.84, 0.8, -0.1, 7, 5), s), dye(lump(0.08, 0.05, 0.03, k * 0.24, 1.47, -0.36, 5, 4), P)]), dye(lump(0.055, 0.04, 0.04, 0, 1.53, -0.45, 6, 4), '#e23a55'), ...eyes(0.17, 1.64, -0.35, 0.06), dye(lump(0.17, 0.17, 0.17, 0, 0.6, 0.5, 8, 6), W), ...muffler(0.36, 1.22, s, 0.11), ...skates(0.24)]);
}
export function fox(M) { // runs along -z; .run(phase), .mitten
  const O = '#ff8138', W = '#fff6e6', K = '#3a2a3f', g = new THREE.Group(), add = (geo) => { const m = new THREE.Mesh(geo, M.plush); m.castShadow = true; g.add(m); return m; };
  add(merge([dye(lump(0.29, 0.28, 0.62, 0, 0.62, 0.1, 14, 10), (x, y) => (y < 0.46 ? W : O)), dye(lump(0.3, 0.26, 0.28, 0, 0.95, -0.55, 14, 10), (x, y, z) => (y < 0.92 && z < -0.5 ? W : O)), dye(new THREE.ConeGeometry(0.13, 0.34, 10).rotateX(-Math.PI / 2).translate(0, 0.88, -0.88), (x, y) => (y < 0.88 ? W : O)), dye(lump(0.05, 0.045, 0.045, 0, 0.9, -1.06, 6, 5), K), ...eyes(0.13, 1.03, -0.76, 0.038), ...[-1, 1].flatMap((k) => [dye(new THREE.ConeGeometry(0.12, 0.28, 5).rotateZ(-k * 0.22).translate(k * 0.18, 1.27, -0.5), (x, y) => (y > 1.3 ? K : O)), dye(lump(0.13, 0.1, 0.07, k * 0.16, 0.86, -0.74, 7, 5), W)])]));
  const legs = [[-0.16, -0.32], [0.16, -0.32], [-0.16, 0.5], [0.16, 0.5]].map(([x, z]) => { const m = add(merge([dye(rod(0.085, 0.06, 0.46, 0, -0.2, 0), O), dye(lump(0.08, 0.07, 0.11, 0, -0.44, -0.03, 7, 5), K)])); m.position.set(x, 0.5, z); return m; }), brush = add(merge([dye(lump(0.21, 0.2, 0.52, 0, 0, 0.45, 12, 9), (x, y, z) => (z > 0.66 ? W : O))])); brush.position.set(0, 0.72, 0.62);
  const mitten = add(merge([dye(lump(0.17, 0.2, 0.12, 0, -0.16, 0, 9, 7), Y.red), dye(lump(0.07, 0.11, 0.07, 0.19, -0.12, 0, 6, 5), Y.red), dye(rod(0.15, 0.15, 0.1, 0, 0.03, 0, 0, 0, 10), Y.cream)])); mitten.position.set(0, 0.76, -1.06); g.scale.setScalar(1.25);
  return { g, mitten, run(p, t) { legs.forEach((l, i) => { l.rotation.x = Math.sin(p + [0, 0.6, 2.9, 3.5][i]) * 0.85; }); brush.rotation.set(0.35 + Math.sin(p) * 0.16, Math.sin(p * 0.5) * 0.3, 0); mitten.rotation.z = Math.sin(t * 9) * 0.25; g.children[0].rotation.x = Math.sin(p) * 0.05; } };
}
// A ball of wool: wound this way and that.
export function woolBall(R = 1, turns = 26, a = 5, b = 30) { const out = [new THREE.SphereGeometry(R * 0.94, 20, 14)]; for (let i = 0; i < turns; i++) { const k = Math.floor(i / 5) * 1.3, off = ((i % 5) - 2) * 0.21, r = Math.sqrt(1 - off * off); out.push(new THREE.TorusGeometry(R * 0.95 * r, R * 0.065, a, b).translate(0, 0, off * R * 0.95).rotateX(k * 1.7 + 0.3).rotateY(k * 2.3)); } return merge(out.map((g) => g.toNonIndexed())); }
