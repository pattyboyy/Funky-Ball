// Who lives out here: Zib the alien cowhand, a great many cows in bubble helmets, mice in spacesuits, and cardboard outlaws.
import * as THREE from 'three';
import { jewel } from '../../glass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glassBall, landingMark } from '../../actors.js';
import { V, roomy, dye, lump, rod } from '../../kit.js';
import { canvas, tex } from '../../textures.js';
import { star } from './look.js';

const GLASS = { low: [0.55, 0.3, 0.95], high: [0.86, 1, 0.98], warm: [1, 0.72, 0.5], cool: [0.62, 0.85, 1], metal: [1, 0.66, 0.24] };

export function buildHero(time) {
  const root = new THREE.Group(), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
  const skin = std('#8fe05a', { emissive: '#3f8a1e', emissiveIntensity: 0.45 }), pale = std('#d6ff9e', { emissive: '#5a9a2a', emissiveIntensity: 0.35 }), hat = std('#b5652c', { roughness: 0.85, emissive: '#5a2a10', emissiveIntensity: 0.4 }), band = std('#fff0d6'), red = std('#ff5a34', { emissive: '#8a1c08', emissiveIntensity: 0.45 }), ink = std('#140a26', { roughness: 0.08 }), white = std('#ffffff', { roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.4 }), gold = std('#ffc23d', { metalness: 0.8, roughness: 0.3, emissive: '#a05a08', emissiveIntensity: 0.4 }), hide = std('#fff3dd', { emissive: '#8a7a60', emissiveIntensity: 0.35 }), spot = std('#2a1636'), bulb = std('#ffb52e', { emissive: '#ff8a1c', emissiveIntensity: 1.4 }), boot = std('#7a3a2a');
  const sph = new THREE.SphereGeometry(1, 20, 16), put = (p, geo, mat, x, y, z, s = 1, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; p.add(m); return m; };
  // He faces -z.
  const zib = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); zib.add(body); body.add(head);
  put(body, sph, skin, 0, -0.12, 0, [0.095, 0.13, 0.085]); put(body, sph, hide, 0, -0.1, 0.012, [0.108, 0.115, 0.09]); // a cowhide waistcoat
  for (const [x, y, z, s] of [[0.07, -0.06, 0.07, 0.035], [-0.06, -0.13, 0.08, 0.04], [0.1, -0.15, 0.01, 0.03], [-0.1, -0.05, 0.02, 0.028]]) put(body, sph, spot, x, y, z, [s, s, s * 0.6]);
  put(body, sph, red, 0, 0.0, -0.01, [0.095, 0.036, 0.09]); put(body, new THREE.ConeGeometry(0.06, 0.09, 4), red, 0, -0.045, -0.085, [1, 1, 0.4], [Math.PI, 0, 0]);
  put(body, new THREE.TorusGeometry(0.09, 0.017, 8, 24), boot, 0, -0.2, 0, 1, [Math.PI / 2, 0, 0]); put(body, new THREE.CylinderGeometry(0.03, 0.03, 0.015, 5), gold, 0, -0.2, -0.1, 1, [Math.PI / 2, 0, 0]);
  head.position.set(0, 0.13, -0.01); put(head, sph, skin, 0, 0.01, 0, [0.175, 0.145, 0.15]); put(head, sph, skin, 0, -0.06, -0.02, [0.12, 0.085, 0.115]);
  const lids = [];
  for (const s of [-1, 1]) {
    put(head, sph, ink, s * 0.078, 0.005, -0.115, [0.058, 0.076, 0.045], [0, 0, s * -0.35]); put(head, sph, white, s * 0.066, 0.035, -0.156, [0.017, 0.022, 0.01]); put(head, sph, white, s * 0.092, -0.022, -0.151, [0.008, 0.01, 0.006]);
    const l = put(head, sph, skin, s * 0.078, 0.005, -0.118, [0.063, 0.08, 0.047], [0, 0, s * -0.35]); l.visible = false; lids.push(l); put(head, sph, pale, s * 0.115, -0.06, -0.1, [0.024, 0.014, 0.012]);
  }
  put(head, new THREE.TorusGeometry(0.034, 0.007, 6, 16, Math.PI), ink, 0, -0.072, -0.137, 1, [0.25, 0, Math.PI]);
  const feelers = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.09, 0.1, 0.0); put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(s * 0.05, 0.07, 0.01), V(s * 0.1, 0.1, 0)]), 8, 0.008, 5), skin, 0, 0, 0); put(g, sph, bulb, s * 0.105, 0.105, 0, 0.026); head.add(g); return g; });
  const lid = new THREE.Group(); lid.position.set(0, 0.115, 0.01); lid.rotation.x = 0.12; head.add(lid); // a very small hat
  { const brim = new THREE.CylinderGeometry(0.15, 0.15, 0.012, 28, 1), p = brim.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + 1.7 * x * x); p.setZ(i, p.getZ(i) * 0.92); } brim.computeVertexNormals(); put(lid, brim, hat, 0, 0, 0); const crown = new THREE.CylinderGeometry(0.066, 0.085, 0.085, 24, 3), c = crown.attributes.position; for (let i = 0; i < c.count; i++) if (c.getY(i) > 0.03) { const x = c.getX(i); c.setY(i, c.getY(i) - 0.022 * Math.exp(-((x / 0.025) ** 2))); } crown.computeVertexNormals(); put(lid, crown, hat, 0, 0.045, 0); put(lid, new THREE.CylinderGeometry(0.0862, 0.0885, 0.018, 24), band, 0, 0.014, 0); put(lid, new THREE.CylinderGeometry(0.02, 0.02, 0.008, 5), gold, 0, 0.022, -0.088, 1, [Math.PI / 2, 0, 0]); }
  const limb = (x, y, len, w, mat, tip, foot) => { const g = new THREE.Group(); g.position.set(x, y, 0); put(g, new THREE.CapsuleGeometry(w, len, 4, 10), mat, 0, -len / 2, 0); put(g, sph, tip, 0, -len - 0.01, foot ? -0.02 : 0, foot ? [w * 1.3, w * 1.05, w * 2] : w * 1.5); body.add(g); return g; };
  const arms = [-1, 1].map((s) => limb(s * 0.105, -0.04, 0.12, 0.021, skin, pale)), legs = [-1, 1].map((s) => limb(s * 0.052, -0.215, 0.09, 0.027, skin, boot, true));
  const rope = put(arms[1], new THREE.TorusGeometry(0.075, 0.009, 6, 26), band, 0, -0.2, 0); // his lasso
  zib.position.y = -0.045; zib.scale.setScalar(1.22); root.add(zib);
  const { shell, outer } = glassBall(time, GLASS), mark = landingMark([0.1, 0.03, 0.2]); root.add(shell);
  let yaw = Math.PI, phase = 0, air = 0, cheer = 0;
  return {
    root, shell, mark, face(v) { yaw = v; },
    update(dt, t, game, pos, q, lean) {
      root.position.copy(pos); shell.quaternion.set(...q);
      const [vx, vy, vz] = game.ball.v, sp = Math.hypot(vx, vz), ease = (k) => 1 - Math.exp(-dt * k);
      if (sp > 0.5) { const d = Math.atan2(-vx, -vz) - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * ease(Math.min(12, sp * 1.8)); }
      const flying = game.ball.air > 0.18 || game.state === 'fall' || game.lifting; air += ((flying ? 1 : 0) - air) * ease(10); cheer += ((game.state === 'goal' ? 1 : 0) - cheer) * ease(6); phase += dt * Math.min(26, 3.4 * sp);
      const run = Math.min(1, sp / 2.5) * (1 - air) * (1 - cheer), sw = Math.sin(phase) * run, big = 0.75 + Math.min(0.6, sp / 25), up = Math.max(air, cheer);
      zib.rotation.set(0, yaw, 0); body.rotation.x = -(0.12 + Math.min(0.35, sp * 0.025)) * run + Math.sin(t * 9) * 0.1 * air; body.rotation.z = Math.sin(phase) * 0.07 * run - lean * 0.35; body.position.y = Math.abs(Math.cos(phase)) * 0.03 * run + Math.abs(Math.sin(t * 7)) * 0.05 * cheer;
      legs[0].rotation.x = sw * big + air * Math.sin(t * 17) * 0.7; legs[1].rotation.x = -sw * big - air * Math.sin(t * 17) * 0.7;
      arms[0].rotation.set(-sw * big, 0, -0.3 - up * 2.3 - Math.sin(t * 19) * 0.3 * air); arms[1].rotation.set(0.3 * run, 0, 0.5 + 2.1 * Math.max(up, run * 0.9) + Math.sin(t * 6) * 0.12); // one arm for running, one for the rope
      rope.rotation.set(1.3 + Math.sin(t * 9) * 0.2, 0, t * 11); rope.scale.setScalar(0.7 + 0.75 * Math.max(run, up)); rope.position.set(Math.cos(t * 9) * 0.03, -0.24, Math.sin(t * 9) * 0.03);
      head.rotation.set(-body.rotation.x * 0.7 + Math.sin(t * 1.6) * 0.04, Math.sin(t * 0.7) * 0.18 * (1 - run), lean * 0.3); lid.position.y = 0.115 + 0.05 * air + 0.09 * cheer * Math.abs(Math.sin(t * 7)); lid.rotation.z = Math.sin(t * 13) * 0.15 * air;
      feelers.forEach((f, i) => { f.rotation.set(-Math.min(0.7, sp * 0.04) + Math.sin(t * 5 + i) * 0.1, 0, Math.sin(t * 3.4 + i * 2) * 0.12); }); const blink = t % 3.7 < 0.12; for (const l of lids) l.visible = blink;
      outer.material.uniforms.boost.value = Math.max(0, Math.min(1, (Math.hypot(vx, vy, vz) - 13) / 9));
    },
  };
}

// ---------------------------------------------------------------- the herd
export function cowGeometry(gold = false) { // looks along +z
  const W = gold ? '#ffd45a' : '#fff6e6', K = gold ? '#ff9a2e' : '#2a1636', P = gold ? '#ffe9a8' : '#ff9aaa', H = gold ? '#fff2c0' : '#ffd18a', patch = (x, y, z) => (Math.sin(x * 15 + 1.3) + Math.sin(y * 13 + z * 9 + 0.5) + Math.sin(z * 15 + x * 6) > 0.62 ? K : W), out = [];
  out.push(dye(lump(0.15, 0.135, 0.215, 0, 0, -0.04, 16, 11), patch), dye(lump(0.055, 0.04, 0.06, 0, -0.125, -0.12, 8, 5), P));
  for (const x of [-1, 1]) for (const [z, a] of [[0.09, -0.5], [-0.17, 0.5]]) { out.push(dye(rod(0.036, 0.03, 0.13, x * 0.085, -0.16, z - a * 0.03, a * 0.6), W), dye(rod(0.034, 0.038, 0.04, x * 0.085, -0.235, z - a * 0.055, a * 0.6), K)); }
  out.push(dye(lump(0.088, 0.09, 0.095, 0, 0.115, 0.21, 12, 8), W), dye(lump(0.07, 0.052, 0.05, 0, 0.08, 0.29, 10, 7), P), dye(lump(0.045, 0.05, 0.03, 0.045, 0.15, 0.272, 8, 5), K));
  for (const s of [-1, 1]) out.push(dye(lump(0.014, 0.02, 0.012, s * 0.042, 0.142, 0.302, 6, 5), '#140a26'), dye(lump(0.01, 0.01, 0.008, s * 0.025, 0.088, 0.338, 5, 4), gold ? K : '#d8607a'), dye(lump(0.05, 0.022, 0.028, s * 0.115, 0.148, 0.185, 7, 5), s > 0 ? K : W), dye(rod(0.004, 0.016, 0.06, s * 0.05, 0.215, 0.2, 0, -s * 0.35, 6), H));
  out.push(dye(rod(0.008, 0.01, 0.16, 0, 0.0, -0.27, -0.7), W), dye(lump(0.024, 0.036, 0.024, 0, -0.06, -0.325, 6, 5), K));
  out.push(dye(new THREE.TorusGeometry(0.115, 0.017, 6, 18).rotateX(0.5).translate(0, 0.055, 0.155), gold ? '#ffffff' : '#ff6a3d')); // the collar of the helmet
  return mergeGeometries(out);
}
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export function buildCows(level, root) {
  const plain = [], gold = [], N = level.peaches.length; level.peaches.forEach((p, i) => (p.gold ? gold : plain).push({ ...p, i }));
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, ...o }), helmet = new THREE.SphereGeometry(0.165, 18, 12).translate(0, 0.125, 0.225), pane = new THREE.MeshStandardMaterial({ color: '#d8fbff', roughness: 0.04, transparent: true, opacity: 0.26, depthWrite: false });
  const mk = (g, mat, n, cast) => { const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = cast; m.frustumCulled = false; root.add(m); return m; };
  const sets = [[mk(cowGeometry(), std({ emissive: '#fff0d6', emissiveIntensity: 0.1 }), plain.length, true), mk(helmet, pane, plain.length, false), plain, 1.4], [mk(cowGeometry(true), jewel(std({ metalness: 0.5, roughness: 0.25, emissive: '#ffa01c', emissiveIntensity: 0.55 }), { k: 0.8, metal: 0.8, pane: 0.3 }), gold.length, true), mk(helmet, pane, gold.length, false), gold, 2.05]];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = V(0, 0, 0), size = Array(N).fill(1), s3 = V(1, 1, 1);
  return { update(dt, t, got, ball) {
    for (const [mesh, glass, list, base] of sets) {
      let k = 0; for (const { p, i } of list) {
        if (Math.hypot(p[0] - ball[0], p[2] - ball[2]) > 125) { size[i] = got[i] ? 0 : 1; continue; }
        if (got[i]) { size[i] = Math.max(0, size[i] - dt * 5); if (!size[i]) continue; } else size[i] = 1;
        const w = i * 1.7, s = base * size[i] * (1 + (1 - size[i]) * 1.2); e.set(Math.sin(t * 1.1 + w) * 0.28, t * 0.9 + w, Math.sin(t * 0.9 + w * 2) * 0.22); m4.compose(at.set(p[0], p[1] + Math.sin(t * 1.8 + w) * 0.07 + (1 - size[i]) * 0.6, p[2]), q.setFromEuler(e), s3.setScalar(s)); mesh.setMatrixAt(k, m4); glass.setMatrixAt(k++, m4);
      }
      mesh.count = glass.count = k; mesh.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    }
  } };
}

// ---------------------------------------------------------------- mice in rolling bubbles
export function mouse(M) {
  const g = new THREE.Group(), put = (geo, mat, x, y, z, s = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s); m.castShadow = true; g.add(m); return m; }, sph = new THREE.SphereGeometry(1, 16, 12); // looks along +x
  put(sph, M.fur, 0, -0.18, 0, [0.3, 0.27, 0.24]); put(sph, M.fur, 0.22, 0.1, 0, [0.22, 0.2, 0.2]); put(sph, M.white, 0.02, -0.2, 0, [0.29, 0.22, 0.25]); put(sph, M.rose, 0.44, 0.07, 0, 0.045);
  for (const s of [-1, 1]) { put(sph, M.fur, 0.12, 0.32, s * 0.17, [0.05, 0.14, 0.14]); put(sph, M.rose, 0.15, 0.32, s * 0.17, [0.03, 0.1, 0.1]); put(sph, M.ink, 0.37, 0.15, s * 0.09, [0.025, 0.04, 0.032]); }
  const feet = [-1, 1].flatMap((s) => [-0.14, 0.14].map((x) => put(sph, M.rose, x, -0.44, s * 0.13, [0.09, 0.05, 0.06])));
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.26, -0.24, 0), V(-0.42, -0.2, 0.1), V(-0.46, 0.0, 0), V(-0.36, 0.14, -0.08)]), 14, 0.022, 6), M.rose, 0, 0, 0);
  return { g, run(p) { feet.forEach((f, i) => { f.position.x = (i % 2 ? 0.14 : -0.14) + 0.09 * Math.sin(p + i * 1.7); f.position.y = -0.44 + 0.05 * Math.max(0, Math.cos(p + i * 1.7)); }); } };
}

// A ball of dry twigs.
export function tumbleweed() {
  const out = []; for (let i = 0; i < 15; i++) { const g = new THREE.TorusGeometry(0.74 + 0.1 * Math.sin(i * 2.3), 0.028, 4, 22, 4 + (i % 3)); g.rotateX(i * 1.1).rotateY(i * 2.4).rotateZ(i * 0.7).translate(0.08 * Math.sin(i), 0.08 * Math.cos(i * 1.7), 0.08 * Math.sin(i * 2.9)); out.push(g); } return mergeGeometries(out);
}

// Wanted, in cardboard: six of the least frightening outlaws in the galaxy, all in one picture.
export function outlawSheet() {
  const [c, g] = canvas(1536, 384), skins = ['#e8688a', '#8fdfe6', '#b79fd6', '#ffb52e', '#9be15d', '#ff8a4d'], coats = ['#2a1446', '#7d1a1c', '#125a66', '#3a1d74', '#5a2f3e', '#1e0f33'];
  for (let i = 0; i < 6; i++) { const x = i * 256 + 128; g.save(); const cut = (fat) => { g.beginPath(); g.ellipse(x, 262, 78 + fat, 118 + fat, 0, 0, TAU2); g.ellipse(x, 132, 66 + fat, 58 + fat, 0, 0, TAU2); g.ellipse(x, 88, 108 + fat, 17 + fat, 0, 0, TAU2); g.rect(x - 46 - fat, 26 - fat, 92 + 2 * fat, 64); g.fill(); };
    g.beginPath(); g.rect(i * 256, 0, 256, 384); g.clip(); g.fillStyle = '#fff0d6'; cut(11); g.fillStyle = coats[i]; g.beginPath(); g.ellipse(x, 262, 78, 118, 0, 0, TAU2); g.fill(); g.fillStyle = skins[i]; g.beginPath(); g.ellipse(x, 132, 64, 56, 0, 0, TAU2); g.fill();
    g.fillStyle = '#1e0f33'; const eyes = [1, 2, 3, 2, 1, 4][i]; for (let k = 0; k < eyes; k++) { const ex = x + (k - (eyes - 1) / 2) * (eyes > 3 ? 27 : 36), r = eyes === 1 ? 24 : 12; g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, 124, r, 0, TAU2); g.fill(); g.fillStyle = '#1e0f33'; g.beginPath(); g.arc(ex + 4, 127, r * 0.55, 0, TAU2); g.fill(); g.fillStyle = skins[i]; g.fillRect(ex - r - 2, 124 - r - 3, 2 * r + 4, r * 0.75); } // scowling
    g.fillStyle = ['#ff6a3d', '#ffb52e', '#d8402f', '#1fb7a6', '#b02a6b', '#8fdfe6'][i]; g.beginPath(); g.moveTo(x - 62, 146); g.quadraticCurveTo(x, 164, x + 62, 146); g.lineTo(x, 226); g.fill(); g.fillStyle = '#fff0d6'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x - 30 + k * 15, 168, 3.6, 0, TAU2); g.fill(); }
    g.fillStyle = '#1e0f33'; g.beginPath(); g.ellipse(x, 88, 106, 15, 0, 0, TAU2); g.fill(); g.beginPath(); g.moveTo(x - 46, 88); g.lineTo(x - 38, 30); g.quadraticCurveTo(x, 50, x + 38, 30); g.lineTo(x + 46, 88); g.fill(); g.fillStyle = '#ffb52e'; g.fillRect(x - 46, 72, 92, 9);
    g.fillStyle = '#fff0d6'; g.beginPath(); g.arc(x, 288, 46, 0, TAU2); g.fill(); g.fillStyle = '#d8402f'; g.beginPath(); g.arc(x, 288, 36, 0, TAU2); g.fill(); g.fillStyle = '#fff0d6'; g.beginPath(); g.arc(x, 288, 23, 0, TAU2); g.fill(); g.fillStyle = '#d8402f'; star(g, x, 288, 17, 7, 5); g.restore(); }
  return tex(c, { repeat: false });
}
const TAU2 = Math.PI * 2;
export function outlaw(sheet, i) { // a board with the picture cut out of it, front and back, facing +z
  const g = new THREE.Group(), front = new THREE.PlaneGeometry(1.36, 2.04).translate(0, 1.02, 0.095), uv = front.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 6);
  const m = new THREE.Mesh(front, sheet); m.castShadow = true; g.add(roomy(m)); const back = new THREE.Mesh(front.clone().scale(-1, 1, 1).rotateY(Math.PI).scale(-1, 1, 1), sheet); back.scale.x = -1; g.add(roomy(back)); return g;
}
export { far };
