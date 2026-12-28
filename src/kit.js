// Tools every level draws with: course surfaces, small dressing gathered into few draws, checkpoint beacons, speed chevrons.
import * as THREE from 'three';
import { settled, World } from './physics.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { onPath, yawOf } from './shapes.js';
import { frameAt } from './pieces.js';
import { SWAY } from './bend.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rand = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const UP = V(0, 1, 0);

export function geometryOf(part) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(part.pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(part.uv, 2));
  g.setIndex(part.idx);
  g.computeVertexNormals();
  // Weld normals where a patch closes on itself, so round things have no seam.
  const n = g.attributes.normal, p = part.pos, sum = new Map();
  const id = (i) => `${p[i * 3].toFixed(3)},${p[i * 3 + 1].toFixed(3)},${p[i * 3 + 2].toFixed(3)}`;
  for (let i = 0; i < n.count; i++) { const k = id(i), v = sum.get(k) ?? sum.set(k, V(0, 0, 0)).get(k); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
  for (let i = 0; i < n.count; i++) { const v = sum.get(id(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

// The course exactly as the physics sees it. Moving bodies get a group each in `movers`; `material(name)` finds or makes a material.
export function buildSurfaces(level, root, movers, material) {
  const groups = {};
  for (const part of level.parts) ((groups[part.group] ??= {})[part.mat] ??= []).push(geometryOf(part));
  const moving = new Set(level.bodies.filter((b) => b.pose).map((b) => b.name));
  for (const [name, mats] of Object.entries(groups)) {
    const g = name === 'static' ? root : (movers[name] = new THREE.Group()); if (g !== root) root.add(g);
    for (const [mat, list] of Object.entries(mats)) {
      const m = material(mat); if (!m) throw new Error(`no material called ${mat}`);
      const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = !m.userData.shadeless; mesh.name = `${name}/${mat}`; g.add(roomy(mesh));
    }
  }
  return moving;
}
// Puts every moving body where it is at time t, leaving alone those too far off to matter.
export function poser(level, movers, { seen = 260, tall = 1e9 } = {}) { // how far off, and how far above or below, a moving thing is still drawn
  let list, moved = false;
  return (t, at, each) => {
    list ??= level.bodies.filter((b) => b.pose && movers[b.name]).map((b) => ({ b, g: movers[b.name] })); // looked up late, since the dressing adds some of its own
    for (const { b, g } of list) {
      const away = Math.hypot(at.x - b.home[0], at.z - b.home[2]) - b.range; g.visible = away < seen && Math.abs(at.y - b.home[1]) < tall && !b.hidden; if (away > 150 && moved) continue;
      const s = b.give?.cue || b.give?.glide ? World.prototype.where(b, t) : b.give ? settled(b.pose(t), b.dip, b.tip, b.lean) : b.pose(t); g.position.set(...s.p); g.quaternion.set(...s.q); if (s.k) g.scale.setScalar(s.k); each?.(b, g);
    }
    moved = true;
  };
}

// Gathers small static pieces by material so the whole set draws in a handful of calls.
export class Kit {
  constructor() { this.by = {}; }
  add(mat, geo, m) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (m) g.applyMatrix4(m);
    if (this.base) g.applyMatrix4(this.base);
    (this.by[mat] ??= []).push(g);
  }
  put(mat, geo, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) {
    this.add(mat, geo, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s)));
  }
  rod(mat, a, b, r, seg = 8) {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), seg);
    this.add(mat, g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1)));
  }
  tube(mat, pts, r, seg = 40, rad = 8) { this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rad)); }
  build(group, M, shadow = true) {
    for (const mat of Object.keys(this.by)) { const t = M[mat].userData.into; if (!t) continue; (this.by[t] ??= []).push(...this.by[mat].map((g) => dye(g, `#${M[mat].color.getHexString()}`))); delete this.by[mat]; } // plain colours all go into one pot
    for (const [mat, list] of Object.entries(this.by)) { if (list.some((g) => !g.attributes.uv)) for (const g of list) g.deleteAttribute('uv'); for (const g of list) if (!M[mat].vertexColors) g.deleteAttribute('color'); else if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const m = new THREE.Mesh(mergeGeometries(list), M[mat]); m.castShadow = shadow; m.receiveShadow = true; roomy(m); group.add(m); }
  }
}
// The stage sways, so nothing on it may be culled by its resting place alone.
export function roomy(m) { const g = m.isInstancedMesh ? (m.computeBoundingSphere(), m) : (m.geometry.computeBoundingSphere(), m.geometry); g.boundingSphere.radius += SWAY; return m; }

// A ring and a column of light on every checkpoint: one colour while it waits, another once claimed. Colours are linear RGB for the light, CSS for the ring.
export function buildBeacons(level, root, time, { wait = [1, 0.62, 0.18], done = [0.25, 1, 0.62], ring: [c0, e0, c1, e1] = ['#ffc648', '#ff9a2a', '#59e6b0', '#17c98a'] } = {}) {
  const rgb = (c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`;
  return level.checkpoints.map(({ p }) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time, on: { value: 0 }, flash: { value: 0 } },
      vertexShader: 'varying vec2 u; varying float d; void main(){ u=uv; vec4 m=viewMatrix*bend(modelMatrix*vec4(position,1.)); d=-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: `varying vec2 u; varying float d; uniform float time,on,flash; void main(){ float s=.6+.4*sin(u.x*50.+time*1.5+u.y*7.); float k=pow(clamp(1.-u.y,0.,1.),2.2)*s*(.3-on*.24+flash)*smoothstep(4.,9.,d); gl_FragColor=vec4(mix(${rgb(wait)},${rgb(done)},on)*k,1.); }`,
    });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.6, 48, 1, true).translate(0, 1.32, 0), mat);
    m.position.set(...p); root.add(m);
    const ringMat = new THREE.MeshStandardMaterial({ color: c0, metalness: 0.6, roughness: 0.3, emissive: e0, emissiveIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
    const ring = new THREE.Mesh(mergeGeometries([new THREE.RingGeometry(1.58, 1.78, 64), new THREE.RingGeometry(1.25, 1.3, 64)]).rotateX(-Math.PI / 2), ringMat);
    ring.position.set(p[0], p[1] + 0.012, p[2]); ring.receiveShadow = true; root.add(ring);
    return { p, parts: [m, ring], mat, ringMat, lit(on) { mat.uniforms.on.value = +on; ringMat.color.set(on ? c1 : c0); ringMat.emissive.set(on ? e1 : e0); } };
  });
}

// Speed chevrons, laid on whatever curve the road has. Three colours as they look on screen: ground, stripe, bright stripe.
export function buildChevrons(level, root, time, [c0, c1, c2] = [[0.78, 0.13, 0.08], [1.2, 0.55, 0.14], [1.65, 1.35, 0.6]]) {
  const rgb = (c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`;
  const chevron = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { time },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*vec4(position,1.)); }',
    fragmentShader: `varying vec2 u; uniform float time; void main(){ float x=abs(u.x-.5)*2., k=fract(u.y*3.+x*.75-time*2.4);
      float band=smoothstep(.0,.05,k)*(1.-smoothstep(.56,.61,k)), edge=(1.-smoothstep(.93,1.,x))*smoothstep(0.,.06,u.y)*(1.-smoothstep(.94,1.,u.y));
      vec3 c=mix(${rgb(c0)},mix(${rgb(c1)},${rgb(c2)},k*1.6),band); c=mix(c,${rgb(c2)}*.8,smoothstep(.86,.9,x));
      gl_FragColor=vec4(pow(c,vec3(2.2)),edge*.96);
      #include <colorspace_fragment>
      }`,
  });
  for (const { s, half, long, path, lift } of level.boosts) {
    const g = new THREE.PlaneGeometry(1, 1, 10, 14), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = (uv.getX(i) - 0.5) * 2 * half, d = s + (uv.getY(i) - 0.5) * 2 * long; p.setXYZ(i, ...onPath(path, d, x, lift(x, d) + 0.035)); }
    root.add(roomy(new THREE.Mesh(g, chevron)));
  }
}

// ---------------------------------------------------------------- soft toys and crowds
const shade = new THREE.Color();
// Paints a geometry in plain colours, one to a triangle; `paint` is a colour or a function of the middle of the triangle.
export function dye(g, paint) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i += 3) { shade.set(typeof paint === 'string' ? paint : paint((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3)); for (let k = 0; k < 3; k++) c.push(shade.r, shade.g, shade.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
}
// The same with soft edges between the colours, for things big enough to look at closely: `paint` gets each corner and answers with a colour, or with two and how far to go from one to the other.
const shadeB = new THREE.Color();
export function blend(g, paint) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = paint(p.getX(i), p.getY(i), p.getZ(i)); if (typeof v === 'string') shade.set(v); else shade.set(v[0]).lerp(shadeB.set(v[1]), Math.min(1, Math.max(0, v[2]))); c.set([shade.r, shade.g, shade.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g;
}
export const lump = (sx, sy, sz, x, y, z, w = 10, h = 7) => new THREE.SphereGeometry(1, w, h).scale(sx, sy, sz).translate(x, y, z);
export const rod = (r0, r1, l, x, y, z, rx = 0, rz = 0, s = 6) => new THREE.CylinderGeometry(r0, r1, l, s).rotateX(rx).rotateZ(rz).translate(x, y, z);
export const merge = (list) => mergeGeometries(list);

// Keeps count of how far a crowd reaches, so that a crowd wholly out of sight, or out of the sunlit patch that casts shadows, is not drawn at all.
class Reach {
  constructor(mesh, geo) { geo.boundingSphere ?? geo.computeBoundingSphere(); this.mesh = mesh; this.one = geo.boundingSphere.center.length() + geo.boundingSphere.radius; mesh.boundingSphere = new THREE.Sphere(); this.clear(); }
  clear() { this.x0 = this.y0 = this.z0 = 1e9; this.x1 = this.y1 = this.z1 = -1e9; this.big = 0; }
  add(x, y, z, s) { if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; if (z < this.z0) this.z0 = z; if (z > this.z1) this.z1 = z; if (s > this.big) this.big = s; }
  done() { const b = this.mesh.boundingSphere; b.center.set((this.x0 + this.x1) / 2, (this.y0 + this.y1) / 2, (this.z0 + this.z1) / 2); b.radius = Math.hypot(this.x1 - this.x0, this.y1 - this.y0, this.z1 - this.z0) / 2 + this.one * this.big + SWAY; }
}
// Small things a long way off cover a pixel or two and cost as much as near ones. thin(root) finds the crowds of small standing things under it; call what it returns with the camera, and each crowd is left out
// once it is farther off than `near` metres and `per` more for every metre one of them measures. Only for crowds that stand still.
export function thin(root, { near = 50, per = 75, over = 3 } = {}) {
  const list = [], m = new THREE.Matrix4(), c = new THREE.Sphere(); root.updateMatrixWorld(true);
  root.traverse((o) => { if (!o.isInstancedMesh || o.count < 6 || !o.frustumCulled || o.name.endsWith('…') || o.instanceMatrix.usage === THREE.DynamicDrawUsage) return; o.geometry.computeBoundingSphere(); let big = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); big = Math.max(big, m.getMaxScaleOnAxis()); } big *= o.geometry.boundingSphere.radius; if (big > over || !big) return; const s = new THREE.Sphere(), g = o.boundingSphere; o.boundingSphere = null; o.computeBoundingSphere(); s.copy(o.boundingSphere); if (g) o.boundingSphere = g; list.push({ o, s, d: near + per * big }); });
  return (cam) => { for (const q of list) q.o.layers.mask = c.copy(q.s).applyMatrix4(q.o.matrixWorld).distanceToPoint(cam) < q.d ? 1 : 0; };
}
// Many copies of one thing in a single draw. Each frame: begin(), put() whatever is near enough to see, end().
// With `far` (a plainer shape) and `reach`, copies farther than that from the point given to begin() are drawn as the plain one.
export class Swarm {
  constructor(root, geo, mat, max, { cast = true, tint = false, far = null, reach = 40 } = {}) {
    this.far = far && new Swarm(root, far, mat, max, { cast: false, tint }); this.reach = reach * reach; this.eye = [0, 0, 0];
    this.m = new THREE.InstancedMesh(geo, mat, max); this.m.castShadow = cast; this.m.receiveShadow = true; this.m.count = 0; this.n = 0; this.reached = new Reach(this.m, geo); root.add(this.m);
    if (tint) this.m.setColorAt(0, shade.set('#fff')); this.p = V(0, 0, 0); this.q = new THREE.Quaternion(); this.s = V(1, 1, 1); this.w = new THREE.Matrix4();
  }
  begin(eye) { this.n = 0; this.reached.clear(); if (this.far) { this.far.begin(); if (eye) this.eye = eye; } }
  put(p, q, s = 1, color) { if (this.far && (p[0] - this.eye[0]) ** 2 + (p[1] - this.eye[1]) ** 2 + (p[2] - this.eye[2]) ** 2 > this.reach) return this.far.put(p, q, s, color); this.p.set(p[0], p[1], p[2]); this.q.set(q[0], q[1], q[2], q[3]); typeof s === 'number' ? this.s.setScalar(s) : this.s.set(...s); this.m.setMatrixAt(this.n, this.w.compose(this.p, this.q, this.s)); if (color) this.m.setColorAt(this.n, color); this.n++; this.reached.add(p[0], p[1], p[2], Math.max(Math.abs(this.s.x), Math.abs(this.s.y), Math.abs(this.s.z))); }
  end() { this.far?.end(); this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) this.reached.done(); this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}

// Moving bodies made exactly alike, drawn together: `which` says whose (by name). Call it once the dressing is done, so that whatever has been hung on them comes too; then call what it returns every frame, after the poser.
export function twins(level, movers, root, which, { least = 3, reach = 130 } = {}) {
  const sets = new Map(), mark = (g) => { const a = g.attributes.position.array, step = Math.max(1, Math.floor(a.length / 90)); let k = `${a.length}`; for (let i = 0; i < a.length; i += step) k += `|${Math.round(a[i] * 200)}`; return k; };
  for (const b of level.bodies) { const g = b.pose && which.test(b.name) && movers[b.name]; if (g) for (const o of g.children) if (o.isMesh && !o.isInstancedMesh && !o.children.length) { o.updateMatrix(); const k = `${o.material.uuid}|${o.castShadow}|${mark(o.geometry)}`; (sets.get(k) ?? sets.set(k, []).get(k)).push({ b, g, o }); } }
  const none = new THREE.Matrix4().makeScale(0, 0, 0), w = new THREE.Matrix4(), out = [];
  for (const list of sets.values()) {
    if (list.length < least) continue; const { geometry, material, castShadow } = list[0].o, geo = geometry.clone(), own = new Float32Array(list.length * 4); list.forEach(({ b }, i) => own.set([b.home[0], b.home[1], b.home[2], 0], i * 4)); geo.setAttribute('own', new THREE.InstancedBufferAttribute(own, 4)); geo.computeBoundingSphere();
    const m = new THREE.InstancedMesh(geo, material, list.length); m.castShadow = castShadow; m.receiveShadow = list[0].o.receiveShadow; m.renderOrder = list[0].o.renderOrder; m.name = `${list[0].b.name}…`; for (const { g, o } of list) g.remove(o); root.add(m); out.push({ m, list, r: new Reach(m, geo) });
  }
  return (ball) => { for (const { m, list, r } of out) { let n = 0; r.clear(); for (let i = 0; i < list.length; i++) { const { b, g, o } = list[i], p = g.position; if (!g.visible || Math.hypot(p.x - ball.x, p.z - ball.z) > reach || b.away) { m.setMatrixAt(i, none); continue; } g.updateMatrix(); m.setMatrixAt(i, w.multiplyMatrices(g.matrix, o.matrix)); r.add(p.x, p.y, p.z, 1 + o.position.length() / r.one); n++; } m.visible = n > 0; if (n) { r.done(); m.instanceMatrix.needsUpdate = true; } } };
}

// Things that are planted and stay put: drawn a kind at a time wherever they stand, and only those within `reach` and not a long way behind.
export class Grove {
  constructor(root, reach = 100, behind = 34, deep = 1e9) { this.root = root; this.deep = deep; // `deep`: how far below the ball a thing may stand and still be worth drawing
    this.reach = reach; this.behind = behind; this.kinds = []; this.eye = V(1e9, 0, 0); this.way = V(0, 0, 0); this.now = V(0, 0, 0); }
  add(geo, mat, places) { const m = new THREE.InstancedMesh(geo, mat, places.length); m.frustumCulled = false; m.receiveShadow = false; m.castShadow = false; this.root.add(m); this.kinds.push({ m, places, at: places.map((p) => [p.elements[12], p.elements[14], Math.hypot(p.elements[0], p.elements[1], p.elements[2]), p.elements[13]]) }); return m; }
  update(ball, cam) {
    const w = this.now.set(ball.x - cam.x, 0, ball.z - cam.z); if (w.lengthSq() < 0.01) w.set(0, 0, -1); w.normalize(); if (this.eye.distanceToSquared(ball) < 12 && this.way.dot(w) > 0.985) return; this.eye.copy(ball); this.way.copy(w);
    for (const { m, places, at } of this.kinds) { let n = 0; for (let i = 0; i < places.length; i++) { const x = at[i][0] - ball.x, z = at[i][1] - ball.z, r = 4 * at[i][2]; if (x * x + z * z > this.reach * this.reach || at[i][3] < ball.y - this.deep || x * w.x + z * w.z < -this.behind - r) continue; const s = x * w.x + z * w.z, e = Math.abs(x * w.z - z * w.x); if (e > 24 + r + Math.max(0, s + 14) * 1.35) continue; m.setMatrixAt(n++, places[i]); } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }
}

// Several copies of the same little puppet, each with its own pose: every one of its pieces is drawn once for all of them.
// Move the puppets as usual (they need not be in the scene), then call update().
export class Troupe {
  constructor(parent, puppets, { cast = false } = {}) {
    this.puppets = puppets; this.home = parent; this.lists = puppets.map((g) => { const l = []; g.traverse((o) => { if (o.isMesh) l.push(o); }); return l; });
    this.sets = this.lists[0].map(({ geometry, material }) => { const m = new THREE.InstancedMesh(geometry, material, puppets.length); m.castShadow = cast; parent.add(m); return m; }); this.bounds = this.sets.map((m) => new Reach(m, m.geometry)); this.update();
  }
  update() { for (const b of this.bounds) b.clear(); this.puppets.forEach((g, i) => { g.updateMatrixWorld(true); this.lists[i].forEach((o, k) => { const e = o.matrixWorld.elements; this.sets[k].setMatrixAt(i, o.matrixWorld); this.bounds[k].add(e[12], e[13], e[14], Math.sqrt(Math.max(e[0] ** 2 + e[1] ** 2 + e[2] ** 2, e[4] ** 2 + e[5] ** 2 + e[6] ** 2, e[8] ** 2 + e[9] ** 2 + e[10] ** 2))); }); }); for (const m of this.sets) m.instanceMatrix.needsUpdate = true; for (const b of this.bounds) b.done(); }
}

// ---------------------------------------------------------------- dressing a level land by land
export const PROP = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 18), cone: new THREE.ConeGeometry(1, 1, 16), ball: new THREE.SphereGeometry(1, 18, 12), hoop: (r, w, n = 40, arc = 6.2832) => new THREE.TorusGeometry(r, w, 8, n, arc), turn: (pts, n = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), plate: (pts, depth, o = {}) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, ...o }); } };
// Returns land(id, make): `make` furnishes one zone through a Kit. Positions are "right, up, back" from where the zone begins, or from any point of a path.
export function landscaper(level, M, movers, ticks, extras = () => ({})) {
  return function land(id, make) {
    const g = movers[id], still = new THREE.Matrix4(), at = () => kit.base ?? still, kit = new Kit(), z = level.zones[id], base = (p, yaw = 0) => { kit.base = new THREE.Matrix4().makeRotationY(yaw).setPosition(...p); return kit; };
    base(z.start, z.yaw);
    const T = {
      kit, z, g, r: rand(id.length * 977 + id.charCodeAt(0)), base, tick: (f) => ticks.push({ g, f }), home: () => base(z.start, z.yaw), along: (fr, s, x = 0, y = 0) => base(onPath(fr, s, x, y), yawOf(frameAt(fr, s).f)),
      world(f) { const b = kit.base; kit.base = null; f(); kit.base = b; }, place: (x, y, z2) => V(x, y, z2).applyMatrix4(at()).toArray(), facing: () => Math.atan2(at().elements[8], at().elements[10]),
      mesh(geo, mat, p = [0, 0, 0]) { const m = new THREE.Mesh(geo, mat); m.position.set(...p).applyMatrix4(at()); m.quaternion.setFromRotationMatrix(at()); g.add(roomy(m)); return m; },
      group(p = [0, 0, 0], fill) { const h = new THREE.Group(), K = new Kit(); fill(K, h); K.build(h, M); h.position.set(...p).applyMatrix4(at()); h.quaternion.setFromRotationMatrix(at()); g.add(h); return h; }, // something that moves as one
    };
    Object.assign(T, extras(T)); make(T); kit.build(g, M); return T;
  };
}
// Calls back with each land's group and whether it is near enough to be worth drawing. `wide` lists lands whose scenery reaches far beyond the road.
export function curtains(level, movers, wide = {}, reach = 230, tall = 1e9) { // `tall`: how far above or below a road may be and still have its shadow drawn
  const where = Object.values(level.zones).map((z) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { p, s } of level.line) if (s >= z.a - 2 && s <= z.b + 2) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); } return { g: movers[z.id], c: V((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), r: Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2 + (wide[z.id] ?? 0) }; });
  // Nothing in a land whose road is more than fifty metres off can throw a shadow anywhere near the ball, so it is left out of that drawing.
  Object.values(level.zones).forEach((z, i) => { const pts = level.line.filter((q) => q.s >= z.a && q.s <= z.b), step = Math.max(1, Math.round(8 / Math.max(0.1, (z.b - z.a) / Math.max(1, pts.length)))); where[i].pts = pts.filter((q, k) => k % step === 0).map((q) => q.p); where[i].on = true; });
  return (ball) => { for (const w of where) { const { g, c, r } = w; g.visible = ball.distanceTo(c) - r < reach; if (!g.visible) continue; let on = false; for (const p of w.pts) if ((p[0] - ball.x) ** 2 + (p[2] - ball.z) ** 2 < 2500 && Math.abs(p[1] - ball.y) < tall) { on = true; break; } if (on === w.on) continue; w.on = on; w.casts ??= (() => { const l = []; g.traverse((o) => o.isMesh && o.castShadow && l.push(o)); return l; })(); for (const o of w.casts) o.castShadow = on; } };
}
