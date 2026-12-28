// Things that live beside the course: heavenly guards asleep on duty, and carp that leap the dragon gate.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, Puffs, roomy } from './stage.js';
import { lend } from './bend.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ball = new THREE.SphereGeometry(1, 20, 14);
const ease = (k, dt) => 1 - Math.exp(-k * dt);

function glyph(draw) { // a brush mark that always faces the camera
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  for (const [w, col] of [[34, '#8c1f1c'], [17, '#fff3d2']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); draw(g); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- guards
function buildGuard(M, art, side) { // faces +z, feet at the origin, about three units tall with the helmet
  const G = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), spear = new THREE.Group(), shut = new THREE.Group(), open = new THREE.Group();
  G.add(body); body.add(head, spear); head.add(shut, open); head.position.y = 1.55;
  const F = new Kit(), B = new Kit(), H = new Kit(), S = new Kit(), C = new Kit(), O = new Kit();
  const ring = (r, w) => new THREE.TorusGeometry(r, w, 10, 32).rotateX(Math.PI / 2);
  for (const s of [-1, 1]) F.put('ink', ball, s * 0.28, 0.15, 0.08, 0, 0, 0, [0.25, 0.17, 0.34]);
  B.put('lacquer', new THREE.CylinderGeometry(0.44, 0.82, 0.72, 24), 0, 0.56, 0); B.put('gold', ring(0.8, 0.06), 0, 0.24, 0);
  B.put('armor', ball, 0, 1.08, 0, 0, 0, 0, [0.66, 0.6, 0.56]); B.put('gold', ring(0.58, 0.075), 0, 0.86, 0);
  B.put('gold', ball, 0, 1.18, 0.5, -0.25, 0, 0, [0.22, 0.22, 0.09]); B.put('lacquer', ball, 0, 1.18, 0.57, -0.25, 0, 0, [0.09, 0.09, 0.05]);
  B.put('mane', ring(0.36, 0.13), 0, 1.5, 0);
  for (const s of [-1, 1]) { B.put('gold', ball, s * 0.6, 1.36, 0, 0, 0, s * -0.4, [0.3, 0.17, 0.33]); B.put('armor', ball, s * 0.68, 1.2, 0, 0, 0, s * -0.3, [0.23, 0.2, 0.26]); }
  B.tube('lacquer', [V(side * 0.7, 1.2, 0), V(side * 0.92, 0.98, 0.14), V(side * 0.9, 1.1, 0.34)], 0.13, 12, 10); B.put('skin', ball, side * 0.9, 1.14, 0.36, 0, 0, 0, 0.16);
  B.tube('lacquer', [V(-side * 0.7, 1.2, 0), V(-side * 0.88, 0.92, 0.1), V(-side * 0.62, 0.8, 0.44)], 0.13, 12, 10); B.put('skin', ball, -side * 0.56, 0.82, 0.5, 0, 0, 0, 0.15);
  H.put('skin', ball, 0, 0.36, 0, 0, 0, 0, [0.52, 0.45, 0.46]);
  H.put('gold', new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.5, -0.02, -0.12, 0, 0, [0.58, 0.46, 0.55]); H.put('armor', ring(0.56, 0.07), 0, 0.5, -0.02, -0.12);
  H.put('gold', new THREE.ConeGeometry(0.07, 0.34, 10), 0, 1.06, -0.08, -0.12); H.put('mane', ball, 0, 1.3, -0.12, 0, 0, 0, [0.16, 0.2, 0.16]);
  for (const s of [-1, 1]) {
    H.tube('mane', [V(s * 0.03, 1.26, -0.12), V(s * 0.14, 1.52, -0.3), V(s * 0.22, 1.3, -0.62), V(s * 0.24, 0.92, -0.74)], 0.055, 16, 7);
    H.put('armor', ball, s * 0.52, 0.28, -0.02, 0, 0, s * 0.12, [0.1, 0.3, 0.26]); H.put('gold', ball, s * 0.6, 0.34, 0, 0, 0, 0, 0.075);
    H.put('blush', ball, s * 0.29, 0.24, 0.375, 0, s * 0.6, 0, [0.1, 0.065, 0.03]);
    H.tube('ink', [V(s * 0.03, 0.17, 0.46), V(s * 0.17, 0.2, 0.44), V(s * 0.31, 0.06, 0.37), V(s * 0.36, -0.1, 0.33)], 0.032, 14, 6);
    C.add('ink', new THREE.TorusGeometry(0.085, 0.02, 6, 14, Math.PI).rotateZ(Math.PI).translate(s * 0.18, 0.38, 0.435));
    O.put('white', ball, s * 0.18, 0.39, 0.4, 0, 0, 0, [0.125, 0.14, 0.07]); O.put('ink', ball, s * 0.17, 0.39, 0.465, 0, 0, 0, [0.05, 0.065, 0.02]);
  }
  H.put('skin', ball, 0, 0.27, 0.47, 0, 0, 0, [0.09, 0.075, 0.08]); O.put('ink', ball, 0, 0.07, 0.42, 0, 0, 0, [0.075, 0.085, 0.05]);
  S.rod('wood', V(0, -1.14, 0), V(0, 2.3, 0), 0.05); S.put('gold', new THREE.ConeGeometry(0.17, 0.75, 4), 0, 2.72, 0, 0, 0, 0, [1, 1, 0.35]); S.put('gold', ball, 0, 2.32, 0, 0, 0, 0, 0.11); S.put('mane', new THREE.ConeGeometry(0.17, 0.42, 10), 0, 2.08, 0);
  F.build(G, M); B.build(body, M); H.build(head, M); S.build(spear, M); C.build(shut, M); O.build(open, M);
  spear.position.set(side * 0.92, 1.14, 0.46);
  const sprite = (map) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; G.add(s); return s; };
  return { G, body, head, spear, shut, open, zed: [0, 1, 2].map(() => sprite(art.z)), bang: sprite(art.bang), awake: 0, on: false, since: 0, toss: 9, glee: 9 };
}

// ---------------------------------------------------------------- carp
function koiGeometry() { // swims toward +z
  const col = new THREE.Color(), tint = (g, f) => {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { col.set(f(p.getX(i), p.getY(i), p.getZ(i))); c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
  };
  const body = new THREE.SphereGeometry(1, 28, 40).rotateX(Math.PI / 2), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z < 0 ? 1 - 0.62 * (-z) ** 1.3 : 1 - 0.12 * z; p.setXYZ(i, p.getX(i) * 0.33 * k, p.getY(i) * 0.4 * k + 0.05 * z * z, z); }
  body.computeVertexNormals();
  const patch = (x, y, z) => (y > -0.12 && Math.sin(z * 5.4 + 0.8) + 0.7 * Math.sin(x * 11 + z * 4) + 0.35 * Math.sin(z * 17 + x * 6) > 0.25 ? '#f2441d' : '#fff4e4');
  const fin = (f) => { // a rippled fan: f maps u (root to edge) and v (-1..1) to a point
    const g = new THREE.PlaneGeometry(1, 1, 8, 8), q = g.attributes.position, uv = g.attributes.uv, c = [];
    for (let i = 0; i < q.count; i++) { const u = uv.getX(i), v = uv.getY(i) * 2 - 1; q.setXYZ(i, ...f(u, v)); col.set('#f2441d').lerp(new THREE.Color('#fff0d8'), u * u * 0.9); c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g.toNonIndexed();
  };
  const rip = (v) => 0.035 * Math.sin(v * 9);
  return mergeGeometries([
    tint(body, patch),
    fin((u, v) => [rip(v) * u, v * (0.1 + 0.52 * u), -0.86 - u * (0.42 + 0.46 * v * v)]),
    fin((u, v) => [rip(v) * u, 0.34 + 0.3 * u * (1 - 0.45 * v), 0.05 + 0.42 * v - 0.28 * u]),
    ...[-1, 1].map((s) => fin((u, v) => [s * (0.22 + 0.52 * u), -0.16 - 0.16 * u + rip(v) * u, 0.42 + 0.14 * v * (1 + u) - 0.34 * u])),
    ...[-1, 1].map((s) => tint(new THREE.SphereGeometry(0.055, 10, 8).translate(s * 0.225, 0.12, 0.72), () => '#1a100c')),
  ]);
}

export function buildLife(level, root, M, time) {
  M.armor ??= new THREE.MeshStandardMaterial({ color: '#1a7f8c', roughness: 0.4, metalness: 0.25 });
  M.skin ??= new THREE.MeshStandardMaterial({ color: '#ffd3a6', roughness: 0.7 }); M.blush ??= new THREE.MeshStandardMaterial({ color: '#ff8f74', roughness: 0.8 });
  const art = { z: glyph((g) => { g.moveTo(36, 34); g.lineTo(92, 34); g.lineTo(36, 94); g.lineTo(92, 94); }), bang: glyph((g) => { g.moveTo(64, 22); g.lineTo(64, 74); g.moveTo(64, 104); g.lineTo(64, 105); }) };
  const still = new Puffs(time), [px, py, pz] = level.plaza.c;
  const bed = (x, y, z, s, beds = still) => { for (let i = 0; i < 9; i++) { const a = i * 0.698, q = s * (0.75 + 0.25 * Math.sin(i * 2.3)); beds.add(0, x + Math.cos(a) * s * 0.95, y - q * 0.62, z + Math.sin(a) * s * 0.85, q, q * 0.66, q * 0.9); } beds.add(0, x, y - s * 0.72, z, s * 1.4, s * 0.72, s * 1.25); };

  const guards = [
    { at: [-6.7, 0, -5.3], face: 0.45, side: -1, post: level.ambush.posts[0], wake: (g) => g.alarm >= 0 }, { at: [6.7, 0, -5.3], face: -0.45, side: 1, post: level.ambush.posts[1], wake: (g) => g.alarm > 0.18 },
    { at: [px - 11.4, py + 0.2, pz - 0.5], face: 0.9, side: -1, wake: (g) => g.state === 'goal' }, { at: [px + 11.4, py + 0.2, pz - 0.5], face: -0.9, side: 1, wake: (g) => g.state === 'goal' && g.clock > 0.25 },
  ].map((o) => { const g = buildGuard(M, art, o.side); g.G.position.set(...o.at); g.G.rotation.y = g.yaw = o.face; root.add(g.G);
    if (o.post) { const own = new Puffs(time); bed(0, 0, 0, 1.25, own); own.build(g.G, 3, false); } else bed(...o.at, 1.25); // these two can fly
    g.G.traverse((m) => m.isMesh && roomy(m)); return Object.assign(g, o); });

  // Arcs over the bridge and the Bell Walk, between the bells; and a pair that makes an arch over the last gap as you fly through.
  const [ex, ey, ez] = level.end, E = (x, y, z) => [ex + x, ey + y, ez + z];
  const leaps = [
    { a: [-8.4, -5, -17], b: [8.4, -5, -17], top: 11.5, every: 11, off: 3, s: 1.5 },
    { a: [53.6, -22, -135.2], b: [68.4, -22, -135.2], top: 10.9, every: 7, off: 0, s: 1.7 }, { a: [68.4, -22, -142.8], b: [53.6, -22, -142.8], top: 10.9, every: 7, off: 3.4, s: 1.7 },
    { a: E(-9.4, -8.8, -18.6), b: E(9.4, -8.8, -19.6), top: 12.6, escort: 0, s: 1.9 }, { a: E(9.4, -8.8, -22.4), b: E(-9.4, -8.8, -21.4), top: 14.4, escort: 0.16, s: 1.9 },
  ];
  leaps.forEach((l) => { l.long = 0.62 * Math.sqrt(l.top); l.u = 9; for (const p of [l.a, l.b]) bed(p[0], p[1] + 1.4, p[2], 1.5); });
  still.build(root, 3, false);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05, side: THREE.DoubleSide, emissive: '#5a1608', emissiveIntensity: 0.35 });
  mat.onBeforeCompile = (s) => {
    lend(mat, s); s.uniforms.time = time;
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; { float k=clamp((1.-position.z)*.5,0.,1.4); transformed.x+=sin(time*11.+position.z*2.6+instanceMatrix[3].z)*.26*k*k; }');
  };
  const koi = new THREE.InstancedMesh(koiGeometry(), mat, leaps.length); koi.castShadow = true; koi.frustumCulled = false; root.add(koi);
  leaps.forEach((_, i) => koi.setColorAt(i, new THREE.Color(['#ffffff', '#ffffff', '#ffd66b', '#ffd66b', '#ffffff'][i])));

  const m4 = new THREE.Matrix4(), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0);
  let chased = false;
  return {
    guards, leaps,
    sleep() { for (const g of guards) { g.on = false; g.since = 0; g.toss = g.glee = 9; } },
    toss(i) { guards[i].toss = 0; },
    laugh() { guards[0].glee = guards[1].glee = 0; },
    update(t, dt, game, on) {
      const b = game.ball.p;
      guards.forEach((g, i) => {
        g.G.visible = Math.hypot(b[0] - g.at[0], b[2] - g.at[2]) < 170; if (!g.G.visible) return;
        if (!g.on && (game.state === 'play' || game.state === 'goal') && g.wake(game)) { g.on = true; g.since = 0; on.wake?.(g.at); }
        g.since += dt; g.awake += ((g.on ? 1 : 0) - g.awake) * ease(g.on ? 14 : 5, dt);
        const k = g.awake, nod = Math.sin(t * 1.25 + i * 2.1), hop = g.on ? Math.max(0, Math.sin(Math.min(Math.PI, g.since * 7.5))) * 0.55 : 0;
        let want = g.face; if (g.on) want = Math.atan2(b[0] - g.at[0], b[2] - g.at[2]);
        g.yaw += Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)) * ease(g.on ? 6 : 2, dt);
        g.toss += dt; g.glee += dt;
        const fly = g.post && g.on ? Math.min(1, Math.max(0, (g.since - 0.45) / 1.2)) : 0, f = fly * fly * (3 - 2 * fly), away = f; // off to the far end of the bridge
        const giggle = g.glee < 1.1 ? Math.abs(Math.sin(g.glee * 11)) * 0.28 * (1 - g.glee / 1.1) : 0, swing = g.toss < 0.5 ? Math.sin((g.toss / 0.5) * Math.PI * 2) * -0.34 : 0;
        if (g.post) g.G.position.set(g.at[0] + (g.post[0] - g.at[0]) * away + g.side * Math.sin(f * Math.PI) * 2.4, g.at[1] + (g.post[1] - g.at[1]) * away + Math.sin(f * Math.PI) * 1.8 + hop + giggle + Math.sin(t * 1.9 + i * 2) * 0.12 * f, g.at[2] + (g.post[2] - g.at[2]) * away);
        else g.G.position.y = g.at[1] + hop;
        g.G.rotation.set(fly > 0 && fly < 1 ? 0.22 : 0, g.yaw, 0);
        g.body.rotation.set(0.05 * (1 - k) + swing, 0, g.side * -0.07 * (1 - k)); g.body.scale.set(1 + 0.012 * nod * (1 - k), 1 + 0.022 * nod * (1 - k) - hop * 0.1, 1 + 0.02 * nod * (1 - k));
        g.head.rotation.set((0.42 + Math.max(0, nod) * 0.14) * (1 - k) - 0.1 * k, 0, g.side * -0.16 * (1 - k) + Math.sin(t * 13) * 0.05 * k * Math.max(0, 1 - g.since));
        g.spear.rotation.set(0, 0, g.side * -0.1 * (1 - k) + (g.on ? Math.sin(t * 16) * 0.1 * Math.max(0, 1.6 - g.since) : 0)); g.spear.position.y = 1.14 + hop * 0.2;
        g.shut.visible = k < 0.5; g.open.visible = !g.shut.visible;
        g.zed.forEach((s, j) => { const u = (t * 0.34 + j / 3 + i * 0.2) % 1; s.visible = k < 0.3; s.position.set(g.side * (0.35 + u * 0.75 + Math.sin(u * 9) * 0.08), 2.75 + u * 1.7, 0.3); s.scale.setScalar(0.24 + u * 0.4); s.material.opacity = Math.min(1, u * 5) * Math.min(1, (1 - u) * 2.5) * (1 - k); });
        g.bang.visible = g.on && g.since < 1.7; g.bang.position.set(0, 3.75 + hop, 0); g.bang.scale.setScalar(1.25 * Math.min(1, g.since * 9) * Math.min(1, (1.7 - g.since) * 6) + 0.001);
      });

      const near = game.state === 'play' && Math.abs(b[0] - ex) < 6 && b[2] < ez - 1.5 && b[2] > ez - 19; // rolling down the last ramp
      if (near && !chased) leaps.forEach((l) => { if (l.escort !== undefined) l.u = -l.escort / l.long; });
      chased = near || (chased && b[2] < ez && Math.abs(b[0] - ex) < 30);
      leaps.forEach((l, i) => {
        const was = l.u; l.u = l.every ? ((t + l.off) % l.every) / l.long : l.u + dt / l.long;
        const u = l.u, at = (w) => [0, 1, 2].map((q) => l.a[q] + (l.b[q] - l.a[q]) * w + (q === 1 ? 4 * l.top * w * (1 - w) : 0));
        const crossed = (w) => (was < w || was > u + 0.5) && u >= w && u < w + 0.3;
        if (crossed(0.09)) on.splash?.(at(0.09), l); if (crossed(0.93)) on.splash?.(at(0.93), l);
        if (u <= 0 || u >= 1) { koi.setMatrixAt(i, m4.makeScale(0, 0, 0)); return; }
        const p = at(u);
        Z.set(l.b[0] - l.a[0], l.b[1] - l.a[1] + 4 * l.top * (1 - 2 * u), l.b[2] - l.a[2]).normalize(); X.crossVectors(V(0, 1, 0), Z).normalize(); Y.crossVectors(Z, X);
        koi.setMatrixAt(i, m4.makeBasis(X, Y, Z).scale(V(l.s, l.s, l.s)).setPosition(...p));
      });
      koi.instanceMatrix.needsUpdate = true;
    },
  };
}
