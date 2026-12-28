// Scenery for the nine lands in the middle of the course, and whatever moves in them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dresser, Kit, Puffs, roomy } from './stage.js';
import { onPath, indexAt, yawOf } from './shapes.js';
import { gust } from './journey.js';
import { NIGHT, HAZE_RAW } from './sky.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, UP = V(0, 1, 0);
const PLACE = 'gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*vec4(position,1.));', OUT = 'gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),a);\n#include <colorspace_fragment>\n';

export function dressJourney(level, { root, movers, sets }, M, time) {
  const Z = level.zones, sim = { value: 0 }, live = [], line = level.line;
  const ball = new THREE.SphereGeometry(1, 18, 12), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  // Is there room for something of radius R here, without touching any stretch of the course at about this height?
  const free = ([x, y, z], R, high = 9) => line.every(({ p }, i) => i % 3 || Math.hypot(p[0] - x, p[2] - z) > R + 4 || Math.abs(p[1] - y) > high + R);
  const crags = (D, fr, step, side0 = 13, trees = 1.15, drop = 3.4) => { const L = fr.at(-1).s; let k = 0; for (let s = step * 0.6; s < L; s += step, k++) { const s2 = k % 2 ? 1 : -1, q = 3.2 + D.r() * 1.8, p = onPath(fr, s, s2 * (side0 + D.r() * 4), 0); p[1] = fr[indexAt(fr, s)].p[1] - drop - D.r() * 2; if (free(p, q + 1)) D.island(...p, q, trees); } };
  const mist = (D, fr, step, out, down = 1.8) => { const L = fr.at(-1).s; for (let s = 2; s < L; s += step) for (const k of [-1, 1]) { const q = 1.2 + D.r() * 1.3, p = onPath(fr, s + D.r() * 2, k * (out + D.r() * 1.4)), y = fr[indexAt(fr, s)].p[1]; D.puffs.add(0, p[0], y - down - q * 0.7 - D.r(), p[2], q * 1.35, q * 0.8, q * 1.15); } };
  const start = (D, z, text, w = 4.3) => D.within(z.start, z.yaw, () => { D.gate(0, 0, -0.7, w, text); D.cloudBed(0, 0, -4, 8.5, 8.5, 18); });
  const along = (fr, s, make, D) => { const f = fr[indexAt(fr, s)]; D.within(f.p, yawOf(f.f), make); };
  const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o, uniforms: { time, sim, night: NIGHT, ...o.uniforms } });

  { // ---- the scroll: great rollers at each end
    const D = dresser(root, M, time, 501), { one, two } = Z.scroll; D.within(Z.scroll.start, Z.scroll.yaw, () => D.gate(0, 0, 0.5, 4.7, '畫卷'));
    for (const [fr, s, y] of [[one, 0.2, -0.75], [one, one.at(-1).s - 0.1, -0.7], [two, 0.1, -0.7], [two, two.at(-1).s - 0.2, -0.75]]) along(fr, s, () => {
      D.kit.put('wood', cyl, 0, y, 0, 0, 0, Math.PI / 2, [0.5, 10.4, 0.5]); for (const k of [-1, 1]) { D.kit.put('gold', cyl, k * 5.2, y, 0, 0, 0, Math.PI / 2, [0.62, 0.3, 0.62]); D.kit.put('lacquer', ball, k * 5.7, y, 0, 0, 0, 0, [0.4, 0.5, 0.5]); D.kit.rod('mane', V(k * 5.5, y, 0.1), V(k * 5.5, y - 2.4, 0.2), 0.05); D.kit.put('mane', new THREE.ConeGeometry(0.2, 0.9, 10), k * 5.5, y - 2.7, 0.2); }
    }, D);
    for (const fr of [one, two]) { crags(D, fr, 21, 14); mist(D, fr, 7.5, 5.2, 2.4); for (let s = 14; s < fr.at(-1).s - 8; s += 17) for (const k of [-1, 1]) { const p = onPath(fr, s, k * 5), y = p[1]; D.kit.rod('lacquer', V(p[0], y - 2.2, p[2]), V(p[0], y + 2.3, p[2]), 0.09); D.kit.put('gold', ball, p[0], y + 2.36, p[2], 0, 0, 0, 0.16); D.lantern(p[0], y + 1.35, p[2] + 0.45, 0.85); } }
    sets.push(D.finish());
  }

  { // ---- the chess game: two old immortals who have not looked up in a thousand years
    const D = dresser(root, M, time, 502), z = Z.chess, { board } = z; start(D, z, '棋局');
    const sage = (robe, k) => {
      const K = D.kit; K.put(robe, new THREE.CylinderGeometry(1.5, 3.4, 5, 28), 0, 0.4, 0); K.put(robe, ball, 0, 3, 0, 0, 0, 0, [1.9, 1.5, 1.6]); K.put('gold', new THREE.TorusGeometry(2.05, 0.16, 8, 36).rotateX(Math.PI / 2), 0, 1.1, 0);
      K.put('pale', ball, 0, 5.4, 0.15, 0, 0, 0, [1.25, 1.35, 1.2]); K.put('pale', ball, 0, 6.35, 0, 0, 0, 0, [1, 0.95, 0.95]); K.put('white', new THREE.ConeGeometry(0.85, 3.6, 16).rotateX(Math.PI), 0, 3.3, 1.15, -0.16); K.put('white', ball, 0, 5.05, 1, 0, 0, 0, [0.95, 0.42, 0.5]);
      for (const s of [-1, 1]) { K.put('white', ball, s * 0.45, 5.85, 1.12, 0, 0, s * -0.35, [0.38, 0.12, 0.14]); K.put('ink', new THREE.TorusGeometry(0.17, 0.045, 6, 12, Math.PI).rotateZ(Math.PI), s * 0.42, 5.55, 1.24); K.put('white', ball, s * 1.15, 5.5, -0.15, 0, 0, 0, [0.32, 0.6, 0.55]); K.put('blush', ball, s * 0.66, 5.2, 0.98, 0, 0, 0, [0.22, 0.14, 0.1]); K.tube(robe, [V(s * 1.6, 3.4, 0.2), V(s * 2.3, 2.1, 1.2), V(s * (k > 0 === s > 0 ? 1.5 : 1.2), k > 0 === s > 0 ? 3.1 : 1.5, 2.4)], 0.62, 18, 12); K.put('pale', ball, s * (k > 0 === s > 0 ? 1.4 : 1.1), k > 0 === s > 0 ? 3.35 : 1.5, 2.95, 0, 0, 0, 0.42); }
      K.put('pale', ball, 0, 5.35, 1.35, 0, 0, 0, [0.2, 0.24, 0.24]); K.put('lacquer', cyl, 0, 7.2, -0.1, 0, 0, 0, [0.5, 0.5, 0.5]); K.rod('gold', V(-0.95, 7.25, -0.1), V(0.95, 7.25, -0.1), 0.07);
    };
    M.blush ??= new THREE.MeshStandardMaterial({ color: '#ff8f74', roughness: 0.8 });
    along(board, 21, () => D.cloudBed(0, -0.3, 0, 27, 42, 46), D);
    for (const k of [-1, 1]) { const f = board[indexAt(board, 21)], p = onPath(board, 21, k * 18.6); D.within([p[0], p[1] - 0.6, p[2]], yawOf(f.f) - (k * Math.PI) / 2, () => { sage(k > 0 ? 'robe' : 'robe2', k); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, q = 1.7 + D.r() * 0.9; D.puffs.add(0, Math.cos(a) * 3.9, -2.4, Math.sin(a) * 3.5, q * 1.3, q * 0.85, q * 1.1); } D.puffs.add(0, 0, -3.6, 0, 5, 2.2, 4.6); }); }
    for (const [s, x] of [[2, -17.5], [2, 17.5], [40, -17.5], [40, 17.5]]) { const p = onPath(board, s, x); if (free([p[0], p[1] - 3, p[2]], 3)) D.island(p[0], p[1] - 2.6, p[2], 3.6, 1.25); }
    sets.push(D.finish());
  }

  { // ---- the wall, on its ridge: battlements, towers with beacon fires, banners
    const D = dresser(root, M, time, 503), z = Z.wall, { fr, crest, W } = z, L = fr.at(-1).s, K = D.kit; start(D, z, '長城');
    for (let s = 1.2; s < L; s += 1.95) for (const k of [-1, 1]) { const f = fr[indexAt(fr, s)], p = onPath(fr, s, k * (W / 2 - 0.22), 1.36); K.put('stone', box, ...p, 0, yawOf(f.f), 0, [0.46, 0.64, 1.05]); }
    crest.forEach((s, i) => along(fr, s, () => {
      for (const k of [-1, 1]) { K.put('brick', box, k * 4.05, 0.6, 0, 0, 0, 0, [2.3, 11.6, 7.4]); K.put('stone', box, k * 4.05, 5.3, 0, 0, 0, 0, [2.5, 0.3, 7.7]); }
      K.put('brick', box, 0, 7.4, 0, 0, 0, 0, [10.4, 3.6, 7.4]); K.put('stone', box, 0, 5.55, 0, 0, 0, 0, [10.8, 0.4, 7.8]); K.put('stone', box, 0, 9.2, 0, 0, 0, 0, [10.9, 0.35, 7.9]);
      for (const side of [-1, 1]) for (const x of [-3.2, 0, 3.2]) { K.put('black', box, x, 7.5, side * 3.72, 0, 0, 0, [1.1, 1.5, 0.08]); K.put('gold', box, x, 8.32, side * 3.74, 0, 0, 0, [1.4, 0.14, 0.12]); }
      K.put('roof', D.roofGeo(6.6, 5, 2.1), 0, 9.35, 0); K.put('gold', cyl, 0, 11.45, 0, 0, 0, Math.PI / 2, [0.16, 9, 0.16]); K.put('lacquer', cyl, 0, 11.7, 0, 0, 0, 0, [0.8, 0.9, 0.8]); K.put('gold', cyl, 0, 12.2, 0, 0, 0, 0, [1.05, 0.2, 1.05]);
      for (const k of [-1, 1]) { D.lantern(k * 2.2, 4.3, 3.95, 1.1); D.lantern(k * 2.2, 4.3, -3.95, 1.1); K.rod('wood', V(k * 5.1, 9, 3.4), V(k * 5.1, 14, 3.4), 0.09); K.put('banner', new THREE.PlaneGeometry(1, 1, 8, 1), k * 5.1 + 0.95, 12.6, 3.4, 0, 0.2, 0, [1.9, 2.4, 1]); }
    }, D));
    const f0 = crest.map((s) => { const f = fr[indexAt(fr, s)].p; return [f[0], f[1] + 12.3, f[2]]; }); live.push({ at: f0[0], far: 260, update: (t, dt, b, fx) => { if (!fx || !dt) return; for (const p of f0) if (Math.hypot(p[0] - b.x, p[2] - b.z) < 130) for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) fx.emit([p[0] + (Math.random() - 0.5) * 0.9, p[1], p[2] + (Math.random() - 0.5) * 0.9], [(Math.random() - 0.5) * 0.7, 2.6 + Math.random() * 2, (Math.random() - 0.5) * 0.7], ['#ffd35a', '#ff8a2a', '#ff5a1c'][i % 3], { size: 1.1, life: 0.75, glow: 2.6, drag: 0.4 }); } });
    for (const s of [17, 131]) along(fr, s, () => { K.put('black', box, 0, 0.012, 0.1, 0, 0, 0, [4.6, 0.02, 1.9]); for (let i = -4; i <= 4; i++) K.put('gold', box, i * 0.52, 0.03, 0.1, 0, 0, 0, [0.08, 0.03, 1.9]); for (const e of [-0.85, 1.05]) K.put('gold', box, 0, 0.03, e, 0, 0, 0, [4.7, 0.04, 0.12]); }, D);
    for (let s = 9, k = 0; s < L; s += 13, k++) { const f = fr[indexAt(fr, s)], p = f.p; D.island(p[0], p[1] - 3.3, p[2], 5.4 + D.r(), 0); const side = k % 2 ? 1 : -1, q = onPath(fr, s, side * 3.05); if (crest.every((c) => Math.abs(c - s) > 8)) { K.rod('wood', V(q[0], q[1] - 0.5, q[2]), V(q[0], q[1] + 5.2, q[2]), 0.08); K.put('banner', new THREE.PlaneGeometry(1, 1, 6, 1), q[0] + f.f[0] * -0.72, q[1] + 4, q[2] + f.f[2] * -0.72, 0, yawOf(f.f) + Math.PI / 2, 0, [1.4, 2.1, 1]); K.put('gold', ball, q[0], q[1] + 5.3, q[2], 0, 0, 0, 0.16); } }
    crags(D, fr, 24, 15, 1.2, 6); mist(D, fr, 8, 5.4, 4.4);
    sets.push(D.finish());
  }

  { // ---- the lotus pond, spilling from pool to pool
    const D = dresser(root, M, time, 504), z = Z.lotus, { leaves } = z, K = D.kit; start(D, z, '荷塘', 3.9);
    const water = mat({ transparent: true, uniforms: { haze: { value: HAZE_RAW } }, vertexShader: 'varying vec3 w; varying vec2 u; varying float d; void main(){ u=uv; w=position; vec4 p=viewMatrix*bend(modelMatrix*vec4(position,1.)); d=-p.z; gl_Position=projectionMatrix*p; }',
      fragmentShader: `varying vec3 w; varying vec2 u; varying float d; uniform float time,night; uniform vec3 haze; float n(vec2 p){ return sin(p.x)*sin(p.y); }
        void main(){ vec2 p=w.xz*.55; float f=n(p+vec2(time*.35,sin(time*.2+p.y)))+n(p*1.9+vec2(-time*.3,time*.22))*.5+n(p*3.7+time*.4)*.22; float k=fract(f*1.7), l=smoothstep(.0,.05,k)*(1.-smoothstep(.07,.13,k));
        vec3 c=mix(vec3(.10,.46,.52),vec3(.36,.74,.68),smoothstep(-1.,1.,f)); c*=mix(1.,.62,night); c=mix(c,vec3(1.,.93,.7),l*.6); c=mix(c,haze,smoothstep(70.,420.,d)); float a=.9; ${OUT} }` });
    const fall = mat({ vertexShader: `varying vec2 u; void main(){ u=uv; ${PLACE} }`, fragmentShader: `varying vec2 u; uniform float time,night; void main(){ float s=.5+.5*sin(u.x*150.+sin(u.y*5.+time*2.)*1.4), q=.5+.5*sin(u.x*61.-u.y*3.+1.7), m=.5+.5*sin((1.-u.y)*9.-time*7.+s*3.); vec3 c=mix(vec3(.5,.84,.88),vec3(1.),s*q*.7+m*.3); c*=mix(1.,.72,night); float a=(.5+.45*s*q)*smoothstep(0.,.12,u.y); ${OUT} }` });
    const stone = (n, R, x, y, zz) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = 0.75 + D.r() * 0.5; K.put(i % 3 ? 'stone' : 'rock', ball, x + Math.cos(a) * R, y - 0.12, zz + Math.sin(a) * R, D.r(), a, 0, [q, q * 0.62, q * 0.85]); } };
    D.within(z.start, z.yaw, () => {
      const pools = [[1, 3], [4, 6], [8, 10]].map(([a, b]) => { const p = [leaves[a], leaves[b]]; return { x: 0, d: (p[0].d + p[1].d) / 2 + 7, y: Math.min(p[0].y, p[1].y) - 1.15 }; });
      pools.forEach(({ x, d, y }, i) => {
        const R = 13.5, add = (g, m) => { const q = new THREE.Mesh(g, m); q.applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, -d).premultiply(D.kit.base)); D.root.add(roomy(q)); };
        add(new THREE.CircleGeometry(R, 56).rotateX(-Math.PI / 2), water); add(new THREE.CylinderGeometry(R + 0.35, R + 0.6, 4.6, 72, 1, true).translate(0, -2.3, 0), fall); stone(46, R + 0.3, x, y, -d);
        for (let k = 0; k < 9; k++) { const a = D.r() * TAU, r = 8.4 + D.r() * 4, px = x + Math.cos(a) * r, pz = -d + Math.sin(a) * r; if (Math.abs(px) < 7.6 && leaves.some((l) => Math.hypot(l.x - px, -l.d - pz) < 4)) continue; const q = 0.7 + D.r() * 0.8; K.put('leafSide', disc, px, y + 0.05, pz, 0, a, 0, q * 1.2); if (k % 2) blossom(K, px, y + 0.3 + q * 0.6, pz, q * 0.62); }
        for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, q = 1.6 + D.r(); D.puffs.add(0, x + Math.cos(a) * (R - 1), y - 5 - D.r(), -d + Math.sin(a) * (R - 1), q * 1.5, q, q * 1.3); }
        if (i === 1) for (const k of [-1, 1]) D.tree(x + k * 13.4, y + 0.1, -d + 2, 1.5, -0.5 * k);
      });
      leaves.forEach((l) => K.tube('leafSide', [V(l.x, l.y - 0.2, -l.d), V(l.x + 0.3, l.y - 1.2, -l.d + 0.3), V(l.x - 0.1, l.y - 3, -l.d)], 0.17, 10, 8));
    });
    leaves.forEach((l, i) => { if (!l.bloom) return; const k = new Kit(); for (let ring = 0; ring < 2; ring++) for (let n = 0; n < 9; n++) { const a = ((n + ring * 0.5) / 9) * TAU, R = l.r + ring * 0.25; k.put('petal', new THREE.SphereGeometry(1, 10, 8, 0, Math.PI).rotateX(-Math.PI / 2), Math.cos(a) * R, -0.28 - ring * 0.2, Math.sin(a) * R, 0, -a - Math.PI / 2, 0, [0.55, 0.4, 0.85]); } k.build(movers[`leaf${i}`], M); });
    sets.push(D.finish());
  }

  { // ---- the bamboo sea and its pandas
    const D = dresser(root, M, time, 505), z = Z.bamboo, { fr, stalks, pandas } = z, L = fr.at(-1).s; start(D, z, '竹海');
    const all = stalks.map(({ p }) => [p, 1]); // the ones you can bump into, then the groves on either side
    for (let s = 4; s < L; s += 8.4) for (const k of [-1, 1]) { const y = fr[indexAt(fr, s)].p[1], c = onPath(fr, s, k * 12.2); if (!free([c[0], y - 20, c[2]], 0) && !free([c[0], y, c[2]], 1)) continue; D.island(c[0], y - 1.5, c[2], 4 + D.r(), 0); for (let i = 0; i < 6; i++) { const a = D.r() * TAU, r = D.r() * 3.1; const p = [c[0] + Math.cos(a) * r, y - 1.2, c[2] + Math.sin(a) * r]; if (free(p, 4.6)) all.push([p, 0.8 + D.r() * 0.6]); } }
    const H = 11, stem = [], node = [], leaf = []; stem.push(new THREE.CylinderGeometry(0.24, 0.3, H, 12, 1, true).translate(0, H / 2 - 0.3, 0)); for (let y = 0.5; y < H; y += 1.35) node.push(new THREE.CylinderGeometry(0.31 - y * 0.005, 0.335 - y * 0.005, 0.1, 11, 1, true).translate(0, y, 0));
    const blade = new THREE.PlaneGeometry(0.36, 1.7, 1, 4).translate(0, 0.85, 0), bp = blade.attributes.position; for (let i = 0; i < bp.count; i++) { const v = bp.getY(i) / 1.7; bp.setX(i, bp.getX(i) * Math.sin(Math.PI * Math.min(0.97, 0.1 + v * 0.9))); bp.setZ(i, -v * v * 0.5); }
    for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 5.6 + (i / 34) * 5.4, out = 0.35 + D.r() * 0.9; leaf.push(blade.clone().applyMatrix4(new THREE.Matrix4().compose(V(Math.cos(a) * out, y, Math.sin(a) * out), new THREE.Quaternion().setFromEuler(new THREE.Euler(1.5 + D.r() * 0.7, -a + Math.PI / 2, 0, 'YXZ')), V(1, 0.8 + D.r() * 0.5, 1)))); }
    leaf.forEach((g) => g.computeVertexNormals());
    const groves = new Map(); for (const q of all) { const id = `${Math.floor(q[0][0] / 26)},${Math.floor(q[0][2] / 26)}`; (groves.get(id) ?? groves.set(id, []).get(id)).push(q); } // a patch at a time, so that only the stalks near by cast shadows
    for (const [geo, m] of [[mergeGeometries(stem), M.bambooGreen], [mergeGeometries(node), M.bambooNode], [mergeGeometries(leaf), M.frond]]) for (const some of groves.values()) { const I = new THREE.InstancedMesh(geo, m, some.length), m4 = new THREE.Matrix4(); some.forEach(([p, k], i) => I.setMatrixAt(i, m4.compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(k === 1 ? 0 : 0.06 * Math.sin(i), i * 1.9, k === 1 ? 0 : 0.06 * Math.cos(i * 1.3))), V(1, k, 1)))); I.castShadow = I.receiveShadow = true; D.root.add(roomy(I)); }
    mist(D, fr, 9, 9.4, 3);
    pandas.forEach((_, i) => { // a panda curled up in a ball
      root.add((movers[`panda${i}`] = new THREE.Group()));
      const K = new Kit(), R = 1.12; K.put('white', ball, 0, 0, 0, 0, 0, 0, R * 0.985); const on = (m, a, h, s, lift = 1) => { const n = V(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h)); K.add(m, ball, new THREE.Matrix4().compose(n.clone().multiplyScalar(R * lift), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), V(...s))); };
      for (const s of [-1, 1]) { on('black', s * 0.62, 0.98, [0.27, 0.27, 0.16], 1.06); on('black', s * 0.33, 0.36, [0.2, 0.25, 0.07], 0.97); on('white', s * 0.3, 0.39, [0.075, 0.085, 0.05], 1.02); on('black', s * 0.29, 0.385, [0.04, 0.05, 0.03], 1.06); on('black', s * 0.85, -0.34, [0.34, 0.27, 0.17]); on('black', s * 0.5, -0.95, [0.3, 0.3, 0.17]); on('blush', s * 0.55, 0.12, [0.12, 0.08, 0.04], 0.985); }
      on('black', 0, 0.13, [0.1, 0.07, 0.07], 1.02); on('ink', 0, -0.06, [0.1, 0.035, 0.03], 0.99); on('black', Math.PI, 0.15, [0.95, 0.2, 0.05], 0.97); on('white', Math.PI, -0.75, [0.17, 0.17, 0.12], 1.03); K.build(movers[`panda${i}`], M);
    });
    sets.push(D.finish());
  }

  const fire = { value: 0 };
  { // ---- the flaming mountain
    const D = dresser(root, M, time, 506), z = Z.fire, { fr } = z, L = fr.at(-1).s, F = level.flames; start(D, z, '火焰山', 3.9);
    const lath = new THREE.LatheGeometry([[0.62, 0], [0.86, 0.1], [0.9, 0.24], [0.74, 0.46], [0.46, 0.7], [0.2, 0.88], [0.001, 1]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
    const beat = new Float32Array(F.length * 4), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); F.forEach((f, i) => beat.set([f.P, f.off, f.on, f.warn], i * 4));
    const BEAT = 'attribute vec4 beat; uniform float sim,time; varying vec3 o; varying float k,g,near; void main(){ near=smoothstep(3.,7.2,distance(cameraPosition,(modelMatrix*instanceMatrix*vec4(0.,1.2,0.,1.)).xyz)); float u=mod(sim+beat.y,beat.x), left=beat.x-u; float on=u<beat.z?smoothstep(0.,.1,u)*(1.-smoothstep(beat.z-.12,beat.z,u)):0.; float w=u<beat.z?1.:smoothstep(beat.w,0.,left); k=on; g=w; o=position; ';
    const inst = (g, m) => { g.setAttribute('beat', new THREE.InstancedBufferAttribute(beat, 4)); const I = new THREE.InstancedMesh(g, m, F.length); F.forEach((f, i) => I.setMatrixAt(i, m4.compose(V(...f.p).addScaledVector(V(...f.u), 0.02), q.setFromUnitVectors(UP, V(...f.u)), V(1, 1, 1)))); D.root.add(roomy(I)); I.renderOrder = 2; return I; };
    inst(lath, mat({ vertexShader: `${BEAT} float h=o.y; vec3 p=position; float s=max(on,.0); float tall=mix(.0,3.9,s)+.5*g*(1.-s); p.y*=tall; float wob=sin(time*13.+h*7.+instanceMatrix[3].x)*.14*h+sin(time*21.+h*12.)*.05*h; p.xz*=.55+.45*s; p.x+=wob*s*1.6; p.z+=cos(time*11.+h*6.)*.12*h*s; gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*instanceMatrix*vec4(p,1.)); }`,
      fragmentShader: `varying vec3 o; varying float k,g,near; uniform float time; void main(){ float a0=atan(o.z,o.x), h=o.y; float n=sin(a0*3.+h*9.-time*15.)*.5+sin(a0*5.-h*14.-time*21.)*.3; float t=h+n*.16; vec3 c=mix(vec3(1.22,1.02,.4),vec3(1.2,.6,.06),smoothstep(.02,.3,t)); c=mix(c,vec3(1.08,.17,.02),smoothstep(.3,.78,t)); float a=(1.-smoothstep(.72,1.02,t))*max(k,g*.75)*(.16+.84*near); if(a<.02) discard; gl_FragColor=vec4(pow(c,vec3(2.2)),a*.93); #include <colorspace_fragment>\n }`.replace(' #include', '\n#include') }));
    inst(new THREE.RingGeometry(0, 1.02, 40).rotateX(-Math.PI / 2), mat({ polygonOffset: true, polygonOffsetFactor: -4, vertexShader: `${BEAT} gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*instanceMatrix*vec4(position,1.)); }`,
      fragmentShader: 'varying vec3 o; varying float k,g; uniform float time; void main(){ float r=length(o.xz), a0=atan(o.z,o.x); float rim=smoothstep(.8,.84,r)*(1.-smoothstep(.97,1.01,r)), bar=smoothstep(.55,.7,abs(sin(a0*4.)))*step(r,.8); vec3 c=mix(vec3(.12,.04,.04),vec3(.85,.62,.24),max(rim,bar*.75)); vec3 hot=mix(vec3(1.2,.26,.04),vec3(1.25,.95,.3),k); c=mix(c,hot,g*(1.-rim*.35)*(.6+.4*sin(time*30.)*(1.-k))); float a=1.-smoothstep(.99,1.02,r);\ngl_FragColor=vec4(pow(c,vec3(2.2)),a);\n#include <colorspace_fragment>\n}' }));
    // The mountain itself stands in the crook of the road.
    let best = [0, 0, 0]; const mid = fr[fr.length >> 1].p; for (let x = -70; x <= 70; x += 4) for (let zz = -70; zz <= 70; zz += 4) { const p = [mid[0] + x, mid[1], mid[2] + zz]; let d = 1e9; for (const { p: c } of line) d = Math.min(d, Math.hypot(c[0] - p[0], c[2] - p[2])); const v = Math.min(d, 34) - Math.hypot(x, zz) * 0.12; if (v > (best[3] ?? -99)) best = [p[0], p[1], p[2], v, d]; }
    const R = Math.max(12, best[4] - 6), base = -70, top = mid[1] + 24, cone = new THREE.CylinderGeometry(0.24, 1, 1, 72, 40, true).translate(0, 0.5, 0), cp = cone.attributes.position;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), zz = cp.getZ(i), a = Math.atan2(zz, x), k = (0.86 + 0.14 * Math.abs(Math.sin(a * 4.5 + y * 3)) + 0.06 * Math.sin(a * 13 + y * 9)) * (0.24 + 0.76 * (1 - y) ** 1.35) / (0.24 + 0.76 * (1 - y)); cp.setXYZ(i, x * k * R, y * (top - base), zz * k * R); }
    cone.computeVertexNormals(); const V0 = new THREE.Mesh(cone, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time, night: NIGHT, haze: { value: HAZE_RAW } }, vertexShader: 'varying vec3 n,w,o; varying vec2 u; void main(){ u=uv; o=position; n=normalize(normal); vec4 p=bend(modelMatrix*vec4(position,1.)); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 n,w,o; varying vec2 u; uniform float time,night; uniform vec3 haze; float N(vec2 p){ return sin(p.x)*sin(p.y+sin(p.x*.7)); }
        void main(){ vec3 M=normalize(n); float a0=u.x*6.2832, y=u.y; float s=N(vec2(a0*9.+sin(y*14.)*.8,y*22.)); vec3 c=mix(vec3(.17,.1,.16),vec3(.42,.2,.2),.5+.5*dot(M,normalize(vec3(-.5,.5,.5)))); c+=.05*s; c=mix(c,vec3(.95,.55,.24),smoothstep(.86,.93,s)*.45);
        float path=abs(sin(a0*3.5+sin(y*9.)*.55+sin(y*23.)*.14)), wide=.05+.1*y; float lava=(1.-smoothstep(wide,wide+.05,path))*smoothstep(.12,.4,y); float f=.5+.5*sin(y*46.+time*2.3+sin(a0*20.)*2.); vec3 L=mix(vec3(1.08,.2,.03),vec3(1.22,.68,.1),f*(1.-path/(wide+.05))); c=mix(c,L,lava); c=mix(c,vec3(1.22,.55,.08),smoothstep(.93,1.,y));
        c=mix(c,haze,smoothstep(90.,560.,length(cameraPosition-w))*.8); c=mix(mix(vec3(1.,.8,.62),vec3(.4,.42,.62),night),c,smoothstep(-62.,-44.,w.y)); gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
        #include <colorspace_fragment>
        }` })); V0.position.set(best[0], base, best[2]); D.root.add(roomy(V0));
    const mouth = [best[0], top - 1, best[2]];
    live.push({ at: mid, far: 210, update: (t, dt, b, fx) => { if (!fx || !dt) return; // the mountain breathes sparks and smoke
      for (let i = 0; i < 3; i++) if (Math.random() < dt * 26) fx.emit([mouth[0] + (Math.random() - 0.5) * R * 0.34, mouth[1], mouth[2] + (Math.random() - 0.5) * R * 0.34], [(Math.random() - 0.5) * 5, 7 + Math.random() * 9, (Math.random() - 0.5) * 5], ['#ffd35a', '#ff7a2a', '#5a3a4a'][i], { size: i === 2 ? 3.4 : 0.7, life: 2.2, glow: i === 2 ? 0.7 : 2.8, grav: i === 2 ? -1 : 6, drag: 0.5 });
      if (Math.hypot(mid[0] - b.x, mid[2] - b.z) < 95 && Math.random() < dt * 22) fx.emit([b.x + (Math.random() - 0.5) * 22, b.y - 3 + Math.random() * 3, b.z + (Math.random() - 0.5) * 22], [(Math.random() - 0.5) * 1.6, 1.8 + Math.random() * 2, (Math.random() - 0.5) * 1.6], Math.random() < 0.5 ? '#ffb13a' : '#ff6a22', { size: 0.17, life: 2.4, glow: 2.8, drag: 0.1 }); } });
    for (let s = 6, k = 0; s < L; s += 12, k++) { const f = fr[indexAt(fr, s)].p, h = 9 + D.r() * 4; D.kit.put('rock', new THREE.ConeGeometry(1, 1, 9).rotateX(Math.PI), f[0], f[1] - 1.5 - h / 2, f[2], 0, k, 0, [2.8 + D.r() * 0.6, h, 2.8 + D.r() * 0.6]); for (const e of [-1, 1]) { const p = onPath(fr, s + 4, e * (6 + D.r() * 4)), y = 3 + D.r() * 6; if (free([p[0], f[1] - 6, p[2]], 1.4, 2)) D.kit.put('rock', new THREE.ConeGeometry(1, 1, 7), p[0], f[1] - 5 + y / 2, p[2], 0.1, k * 2, 0.12 * e, [1.5 + D.r(), y + 4, 1.5 + D.r()]); } }
    for (let s = 12; s < L; s += 21) for (const e of [-1, 1]) { const p = onPath(fr, s, e * (z.W / 2 + 0.35)); D.kit.rod('gold', V(p[0], p[1] - 0.6, p[2]), V(p[0], p[1] + 2.2, p[2]), 0.08); D.kit.put('bronze', new THREE.CylinderGeometry(0.42, 0.22, 0.4, 14), p[0], p[1] + 2.35, p[2]); D.kit.put('fire', new THREE.ConeGeometry(0.26, 0.8, 10), p[0], p[1] + 2.85, p[2]); }
    sets.push(D.finish());
  }

  const fans = [], fan = (scale) => { // a banana-leaf fan, handle at the origin, leaf above
    const G = new THREE.Group(), K = new Kit(), leaf = new THREE.PlaneGeometry(2, 1, 28, 16).translate(0, 0.5, 0), p = leaf.attributes.position, wide = (v) => 1.75 * Math.sin(Math.PI * Math.min(1, 0.05 + v * 0.95) ** 0.72) + 0.02;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), w = wide(v) * (1 - 0.06 * Math.abs(Math.sin(v * 26)) * Math.abs(u) ** 3); p.setXYZ(i, u * w, 1 + v * 5.4, 0.16 * Math.cos(u * 22) * Math.abs(u) - 0.35 * u * u); } leaf.computeVertexNormals(); K.add('fanLeaf', leaf);
    K.tube('gold', Array.from({ length: 30 }, (_, i) => { const a = i / 29, side = a < 0.5 ? 1 : -1, v = a < 0.5 ? a * 2 : (1 - a) * 2; return V(side * wide(v), 1 + v * 5.4, -0.35); }), 0.07, 90, 6); K.rod('gold', V(0, 0.4, 0.05), V(0, 6.3, 0.05), 0.07); for (const s of [-1, 1]) for (let i = 1; i < 7; i++) { const v = i / 8; K.rod('bambooNode', V(0, 1 + v * 4.6, 0.06), V(s * wide(v + 0.12) * 0.9, 1 + (v + 0.12) * 5.4, -0.2), 0.028, 5); }
    K.rod('lacquer', V(0, -2.4, 0), V(0, 1.2, 0), 0.17); K.put('gold', ball, 0, 1.1, 0, 0, 0, 0, [0.34, 0.24, 0.26]); K.put('gold', ball, 0, -2.45, 0, 0, 0, 0, 0.26); K.put('mane', new THREE.ConeGeometry(0.2, 0.9, 10), 0, -3.1, 0); K.build(G, M); G.scale.setScalar(scale); return G;
  };
  let flung = 9;
  { // ---- the gale
    const D = dresser(root, M, time, 507), z = Z.gale, { fr, pad, soft, Rc } = z, K = D.kit, end = fr.at(-1); start(D, z, '芭蕉扇', 3.9);
    level.winds.forEach((w) => { const c = w.at, f = fr[indexAt(fr, (w.a + w.b) / 2)], y = f.p[1], G = fan(1.15), H = new THREE.Group(); H.position.set(c[0], y - 0.4, c[2]); H.rotation.y = Math.atan2(w.dir[0], w.dir[2]); H.add(G); root.add(H); fans.push({ w, G, H }); D.island(c[0] - w.dir[0] * 1.2, y - 4.4, c[2] - w.dir[2] * 1.2, 3.3, 0); });
    for (let s = 8; s < fr.at(-1).s; s += 11) for (const e of [-1, 1]) { const p = onPath(fr, s, e * 2.65, -0.3); K.rod('lacquer', V(...p), V(p[0], p[1] + 2.5, p[2]), 0.075); K.put('gold', ball, p[0], p[1] + 2.55, p[2], 0, 0, 0, 0.14); K.put('banner', new THREE.PlaneGeometry(1, 1, 4, 1), p[0], p[1] + 1.95, p[2] + 0.42, 0, Math.PI / 2, 0, [0.75, 0.9, 1]); }
    crags(D, fr, 26, 16, 1.2, 5); mist(D, fr, 8.5, 4, 2.2);
    for (const w of level.winds) live.push({ at: w.at, far: 60, update: (t, dt, b, fx) => { // streaks show which way it blows, and when
      const k = gust(w, sim.value); if (!fx || !dt || k < 0.05) return;
      for (let i = 0; i < 5; i++) if (Math.random() < dt * 60 * k) { const p = onPath(fr, w.a + Math.random() * (w.b - w.a), 0, 0.2 + Math.random() * 2.2), o = -4 + Math.random() * 3; fx.emit([p[0] + w.dir[0] * o, p[1], p[2] + w.dir[2] * o], [w.dir[0] * 17, (Math.random() - 0.5) * 0.8, w.dir[2] * 17], i % 2 ? '#e8fff4' : '#9ff0c8', { size: 0.2 + Math.random() * 0.2, life: 0.62, glow: 1.3, drag: 0.4 }); }
    } });
    const yaw = yawOf(end.f), great = fan(2.6), H = new THREE.Group(); H.position.set(pad[0], pad[1] - 4.5, pad[2]); H.rotation.y = yaw; H.add(great); root.add(H); fans.push({ great, G: great, H });
    D.within(pad, yaw, () => { D.cloudBed(0, -0.6, 0, 9.5, 9.5, 16); for (const s of [-1, 1]) { K.rod('gold', V(s * 5.3, -2, -1), V(s * 5.3, 4.2, -1), 0.14); K.put('gold', ball, s * 5.3, 4.4, -1, 0, 0, 0, 0.3); D.lantern(s * 5.3, 3.2, -0.4, 1.2); } });
    const swirl = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48).rotateX(-Math.PI / 2), mat({ blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: `varying vec2 u; void main(){ u=uv*2.-1.; ${PLACE} }`, fragmentShader: 'varying vec2 u; uniform float time; void main(){ float r=length(u), a=atan(u.y,u.x), k=.5+.5*sin(a*5.+r*13.-time*9.); float al=smoothstep(.35,.6,k)*smoothstep(1.,.8,r)*smoothstep(.05,.3,r); gl_FragColor=vec4(vec3(.55,1.5,1.15)*al,al); }' })); swirl.position.set(pad[0], pad[1] + 0.03, pad[2]); root.add(roomy(swirl));
    const draft = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.1, 15, 40, 1, true).translate(0, 7.5, 0), mat({ blending: THREE.AdditiveBlending, vertexShader: `varying vec2 u; void main(){ u=uv; ${PLACE} }`, fragmentShader: 'varying vec2 u; uniform float time; float h(float x){ return fract(sin(x*91.7)*431.3); } void main(){ float i=floor(u.x*34.), f=fract(u.x*34.), v=fract(u.y*.8-time*(1.1+h(i))+h(i+9.)); float al=smoothstep(.0,.3,f)*smoothstep(1.,.7,f)*smoothstep(0.,.5,v)*smoothstep(1.,.92,v)*step(.45,h(i+3.))*(1.-u.y)*.5; gl_FragColor=vec4(vec3(.75,1.25,1.1)*al,al); }' })); draft.position.set(...pad); root.add(roomy(draft)); live.push({ at: pad, far: 300, shows: [swirl, draft, H, ...fans.map((f) => f.H)], update() {} });
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 26; i++) { const a = ((i + ring * 0.5) / 26) * TAU, q = 1.5 + D.r() * 0.9, R = Rc - 0.6 - ring * 2.2; D.puffs.add(3, soft[0] + Math.cos(a) * R, soft[1] - 0.7 - q * 0.55 - ring * 1.3, soft[2] + Math.sin(a) * R, q * 1.25, q * 0.8, q * 1.1); }
    D.puffs.add(3, soft[0], soft[1] - 3.4, soft[2], 8, 2.6, 8);
    sets.push(D.finish());
  }

  { // ---- the star dial: gears with teeth, inside the rings of an old armillary sphere
    const D = dresser(root, M, time, 508), z = Z.dial, { gears } = z; start(D, z, '渾天儀');
    gears.forEach((g, i) => { const K = new Kit(), n = 30; for (let k = 0; k < n; k++) { const a = (k / n) * TAU; K.put('gold', box, Math.cos(a) * (g.R + 0.25), 0.02, Math.sin(a) * (g.R + 0.25), 0, -a, 0, [0.62, 0.5, 0.75]); } K.build(movers[`gear${i}`], M); const A = new Kit(); A.put('star', new THREE.OctahedronGeometry(0.42, 0), 5.95, 0.62, 0); A.put('gold', new THREE.TorusGeometry(0.55, 0.07, 8, 26), 5.95, 0.62, 0, 0, Math.PI / 2); A.build(movers[`arm${i}`], M);
      D.kit.rod('bronze', V(g.c[0], g.c[1] - 1.2, g.c[2]), V(g.c[0], g.c[1] - 12, g.c[2]), 0.55); D.kit.put('gold', ball, g.c[0], g.c[1] - 12, g.c[2], 0, 0, 0, 1.1); for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, q = 1.7 + D.r(); D.puffs.add(0, g.c[0] + Math.cos(a) * 3, g.c[1] - 8 - D.r() * 3, g.c[2] + Math.sin(a) * 3, q * 1.4, q * 0.9, q * 1.3); } });
    const G = new THREE.Group(), c = gears[1].c; G.position.set((gears[0].c[0] + c[0]) / 2, c[1], c[2]); G.rotation.y = z.yaw; root.add(G); const rings = [25, 26.4, 27.8].map((R, i) => { const K = new Kit(), g = new THREE.Group(); K.add(i === 1 ? 'bronze' : 'gold', new THREE.TorusGeometry(R, 0.32, 10, 140)); K.add('gold', new THREE.TorusGeometry(R, 0.1, 6, 140).translate(0, 0, 0.5)); for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; K.put(k % 4 ? 'gold' : 'star', new THREE.OctahedronGeometry(k % 4 ? 0.42 : 0.85, 0), Math.cos(a) * R, Math.sin(a) * R, 0); } K.build(g, M, false); G.add(g); return g; });
    live.push({ at: c, far: 330, shows: [G], update: (t) => rings.forEach((g, i) => { g.rotation.x = Math.sin(t * (0.16 + i * 0.05) + i * 2.1) * 0.85; g.rotation.z = t * (i % 2 ? -0.1 : 0.13); }) });
    sets.push(D.finish());
  }

  { // ---- the silver river, winding about two tall pagodas
    const D = dresser(root, M, time, 509), z = Z.river, { fr, W, h, loops } = z, L = fr.at(-1).s, K = D.kit; start(D, z, '銀河');
    const star = new THREE.OctahedronGeometry(0.2, 0); for (let s = 5; s < L - 3; s += 3.4) for (const k of [-1, 1]) K.put('star', star, ...onPath(fr, s, k * (W + 0.12), h(s) + 0.3), 0, s, 0, [1, 1.7, 1]);
    const roof = (R) => { const g = new THREE.LatheGeometry([[0.3, 1.5], [R * 0.55, 0.85], [R * 0.95, 0.42], [R * 1.35, 0.34], [R * 1.38, 0.18], [R * 0.7, 0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 32), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.hypot(p.getX(i), p.getZ(i)), a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + Math.max(0, q / R - 0.7) * 1.1 * Math.abs(Math.cos(a * 4)) ** 3); } g.computeVertexNormals(); return g; };
    loops.forEach(([x, y, zz], i) => { const foot = -58, n = 9, high = (y + 15 - foot) / n; for (let k = 0; k < n; k++) { const R = 6.6 - k * 0.42, yy = foot + k * high; K.put('lacquer', new THREE.CylinderGeometry(R * 0.86, R * 0.92, high, 8), x, yy + high / 2, zz); K.put('gold', new THREE.CylinderGeometry(R * 0.98, R * 0.98, 0.3, 8), x, yy + 0.3, zz); K.put('roof', roof(R), x, yy + high - 1.3, zz); for (let q = 0; q < 8; q++) { const a = ((q + 0.5) / 8) * TAU; K.put('fire', box, x + Math.cos(a) * R * 0.835, yy + high * 0.45, zz + Math.sin(a) * R * 0.835, 0, -a, 0, [0.1, high * 0.34, 1.1]); if (k > 3) D.lantern(x + Math.cos(a - 0.39) * R * 1.34, yy + high - 1.75, zz + Math.sin(a - 0.39) * R * 1.34, 0.9); } } K.put('gold', new THREE.ConeGeometry(0.5, 6, 10), x, foot + n * high + 2.6, zz); for (let k = 0; k < 3; k++) K.put('gold', new THREE.TorusGeometry(1 - k * 0.24, 0.12, 8, 24).rotateX(Math.PI / 2), x, foot + n * high + 1.2 + k * 0.9, zz); });
    mist(D, fr, 15, 5.4, 3.4); crags(D, fr, 40, 17, 1.2, 6);
    sets.push(D.finish());
  }

  const near = (p, b, d) => Math.hypot(p[0] - b.x, p[2] - b.z) < d;
  return {
    sim,
    fling() { flung = 0; },
    update(t, dt, simT, b, fx) {
      sim.value = simT; flung += dt; M.stars.emissiveMap.offset.y = M.stars.map.offset.y = (t * 0.06) % 1; M.basalt.emissiveIntensity = 1.1 + 0.3 * Math.sin(t * 1.7);
      for (const f of fans) { // each leans back, then sweeps as its gust blows
        if (f.great) { const k = flung < 1.1 ? Math.sin(Math.min(1, flung / 0.32) * Math.PI * 0.5) * (1 - Math.max(0, flung - 0.5) / 0.6) : 0; f.G.rotation.set(-1.32 + 1.05 * k + 0.03 * Math.sin(t * 1.3), 0, 0); f.G.position.z = 6 * 0.9; continue; }
        const k = gust(f.w, simT), u = simT * 9; f.G.rotation.set(-0.18 + k * (0.24 + 0.42 * Math.sin(u)), 0, 0.04 * Math.sin(t * 1.4));
      }
      for (const l of live) { const on = near(l.at, b, l.far); if (l.shows) for (const o of l.shows) o.visible = on; if (on) l.update(t, dt, b, this.fx); }
    },
  };
}

function blossom(K, x, y, z, s) { // a lotus flower, open to the sky
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 8; i++) { const a = ((i + ring * 0.5) / 8) * TAU, tilt = 0.35 + ring * 0.42; K.put('petal', new THREE.SphereGeometry(1, 8, 6), x + Math.cos(a) * (0.35 + ring * 0.2) * s, y + (0.42 - ring * 0.14) * s, z + Math.sin(a) * (0.35 + ring * 0.2) * s, 0, -a, -1.2 + tilt * 0.9, [0.62 * s, 0.09 * s, 0.3 * s]); }
  K.put('gold', ball0, x, y + 0.2 * s, z, 0, 0, 0, 0.2 * s); K.rod('leafSide', V(x, y, z), V(x + 0.1, y - 1.4, z), 0.05, 6);
}
const ball0 = new THREE.SphereGeometry(1, 12, 8);
