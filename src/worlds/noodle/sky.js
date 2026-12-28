// The kitchen itself, which is all the sky there is: a tiled room the size of a town, with a window on the rain, a shelf the whole way round, lamps, and the chef.
import * as THREE from 'three';
import { V, Kit, roomy, rand, PROP as G } from '../../kit.js';
import { onPath, clamp } from '../../shapes.js';
import { ROOM, HEAD, HAZE, HASH, bright } from './look.js';
import { FLOOR } from './pile.js';
import * as C from './cast.js';

export const X0 = -186, X1 = 86, Z0 = -166, Z1 = 96, TOP = 64, LEDGE = -38; void onPath;
export const CHEF = [-131, FLOOR, -66];
const lin = (h) => { const n = parseInt(h.slice(1), 16); return V(((n >> 16) / 255) ** 2.2, (((n >> 8) & 255) / 255) ** 2.2, ((n & 255) / 255) ** 2.2); };
// The light of each land: the haze, then lit, shaded and edge-of-shade colours; how thick the haze is, and where the lamp stands (degrees up, and round).
const LIGHT = {
  fridge: ['#86b8c8', [0.98, 1.08, 1.14], [0.36, 0.46, 0.7], [0.5, 0.8, 0.95], 0.0140, 58, -40], belt: ['#6a3a4a', [1.12, 1.0, 0.86], [0.42, 0.27, 0.46], [0.9, 0.45, 0.4], 0.0130, 52, 30], chop: ['#4a4568', [1.08, 1.02, 0.92], [0.37, 0.31, 0.54], [0.4, 0.55, 0.85], 0.0116, 55, -35], grate: ['#3c5a72', [1.02, 1.04, 1.02], [0.32, 0.34, 0.6], [0.4, 0.7, 0.9], 0.0130, 54, 40], skip: ['#5a4a70', [1.08, 1.0, 0.94], [0.4, 0.3, 0.56], [0.6, 0.5, 0.9], 0.0130, 56, -30], wok: ['#8a3422', [1.18, 0.98, 0.76], [0.5, 0.24, 0.34], [1.1, 0.45, 0.2], 0.0145, 48, 25],
  steam: ['#a89a94', [1.1, 1.03, 0.94], [0.46, 0.38, 0.52], [0.7, 0.6, 0.6], 0.0217, 60, -20], grill: ['#7a4a30', [1.14, 1.0, 0.82], [0.46, 0.27, 0.4], [1.0, 0.5, 0.3], 0.0145, 52, 35], sticks: ['#4a2440', [1.1, 0.98, 0.92], [0.38, 0.22, 0.48], [0.9, 0.35, 0.5], 0.0130, 54, -30], oil: ['#7a5424', [1.14, 1.02, 0.8], [0.46, 0.28, 0.36], [1.0, 0.65, 0.25], 0.0130, 50, 30], stir: ['#5a6280', [1.04, 1.04, 1.02], [0.36, 0.34, 0.6], [0.5, 0.65, 0.95], 0.0145, 58, -35], sink: ['#2f6a74', [0.98, 1.07, 1.07], [0.28, 0.4, 0.6], [0.35, 0.9, 0.95], 0.0174, 56, 30],
  spice: ['#7a3c28', [1.14, 1.0, 0.84], [0.46, 0.25, 0.38], [1.0, 0.5, 0.25], 0.0145, 53, -28], dough: ['#8c7a70', [1.1, 1.04, 0.96], [0.46, 0.37, 0.54], [0.8, 0.7, 0.7], 0.0174, 57, 28], slurp: ['#8a3a50', [1.14, 1.0, 0.94], [0.48, 0.25, 0.46], [1.0, 0.45, 0.6], 0.0145, 54, -32], tray: ['#3c3a66', [1.08, 1.0, 0.94], [0.34, 0.28, 0.58], [0.5, 0.5, 1.0], 0.0130, 54, 32], susan: ['#7a302a', [1.14, 1.0, 0.84], [0.46, 0.22, 0.38], [1.0, 0.45, 0.3], 0.0130, 52, -30], soup: ['#a8703a', [1.16, 1.04, 0.84], [0.52, 0.31, 0.4], [1.0, 0.65, 0.35], 0.0130, 50, 24],
};
const panel = (w, h, s) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / s, (uv.getY(i) * h) / s); return g; };

export function buildSky(level, root, M) {
  const room = new THREE.Group(), kit = new Kit(), W = X1 - X0, D = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, r = rand(31); root.add(room); M.sky = {};
  const walls = [[W, cx, Z0, 0], [D, X1, cz, -Math.PI / 2], [W, cx, Z1, Math.PI], [D, X0, cz, Math.PI / 2]], HOLE = [-96, -4, -26, 44]; // the window
  kit.put('floor', panel(W, D, 24), cx, FLOOR, cz, -Math.PI / 2); kit.put('panel', panel(W, D, 60), cx, TOP, cz, Math.PI / 2);
  walls.forEach(([w, x, z, a], i) => { kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z); kit.put('tiles', panel(w, LEDGE - FLOOR, 26), 0, (LEDGE + FLOOR) / 2, 0); if (i) kit.put('panel', panel(w, TOP - LEDGE, 44), 0, (TOP + LEDGE) / 2, 0); else { const [a0, a1, b0, b1] = HOLE, wall = (x0, x1, y0, y1) => { const g = panel(x1 - x0, y1 - y0, 44); kit.put('panel', g, (x0 + x1) / 2 - cx, (y0 + y1) / 2, 0); }; wall(X0, a0, LEDGE, TOP); wall(a1, X1, LEDGE, TOP); wall(a0, a1, LEDGE, b0); wall(a0, a1, b1, TOP); }
    kit.put('wood', G.box, 0, LEDGE, 6, 0, 0, 0, [w, 2, 12]); kit.put('red', G.box, 0, LEDGE + 1.6, 0.4, 0, 0, 0, [w, 1.2, 0.8]); for (let k = -3; k <= 3; k++) kit.put('brown', G.box, (k / 7) * w, LEDGE - 4, 4, 0, 0, 0, [2, 8, 8]); if (i !== 1) kit.put('brown', G.box, 0, TOP - 3, 2, 0, 0, 0, [w, 6, 4]);
    // what there is to eat tonight
    const strips = i === 0 ? [[96, 8], [-104, 8]] : i === 2 ? [[60, 12], [0, 12], [-60, 12]] : i === 1 ? [[-60, 10], [50, 10]] : [[70, 12]]; for (const [u, y] of strips) kit.put('menu', new THREE.PlaneGeometry(52, 26), u, y + 12, 0.7); });
  kit.base = null; for (let i = 0; i < 6; i++) kit.put('brown', G.box, X0 + ((i + 0.5) / 6) * W, TOP - 4, cz, 0, 0, 0, [5, 8, D]);
  // window frame, and the night behind it
  { const [a0, a1, b0, b1] = HOLE, z = Z0 + 1.4; for (let k = 0; k <= 4; k++) kit.put('cream', G.box, a0 + ((a1 - a0) * k) / 4, (b0 + b1) / 2, z, 0, 0, 0, [k % 4 ? 1.8 : 4, b1 - b0 + 4, 3]); for (const [y, h] of [[b0, 4], [b1, 4], [(b0 + b1) / 2 + 9, 1.8]]) kit.put('cream', G.box, (a0 + a1) / 2, y, z, 0, 0, 0, [a1 - a0 + 4, h, 3]);
    const night = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, b1 - b0).translate((a0 + a1) / 2, (b0 + b1) / 2, Z0 - 2), new THREE.ShaderMaterial({ uniforms: ROOM, vertexShader: 'varying vec2 u; varying float d, y; void main(){ u=uv; vec4 p=modelMatrix*vec4(position,1.); y=p.y; p=viewMatrix*bend(p); d=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: `varying vec2 u; varying float d, y; ${HEAD}${HAZE}${HASH}
      float town(vec2 p, float n, float lo, float hi){ return lo+(hi-lo)*h1(floor(p.x*n)+n); }
      void main(){ vec2 p=u; float t=roomTime; vec3 c=mix(vec3(.30,.07,.22),vec3(.02,.03,.16),smoothstep(.05,.8,p.y+.06*n2(vec2(p.x*5.,p.y*9.)))); vec2 m=(p-vec2(.70,.72))*vec2(1.31,1.); float r=length(m); c=mix(c,vec3(1.35,1.2,.72),smoothstep(.115,.112,r)); c+=vec3(.5,.35,.3)*smoothstep(.24,.12,r)*.35; c=mix(c,vec3(1.1,.92,.5),smoothstep(.03,.028,length(m-vec2(-.03,.02)))*.6); float cl=smoothstep(.55,.57,n2(vec2(p.x*4.+t*.02,p.y*16.))*(1.-abs(p.y-.62)*2.2)); c=mix(c,vec3(.16,.09,.26),cl*.8);
        for(int i=0;i<2;i++){ float fi=float(i), n=i==0?15.:9., h=town(p,n,i==0?.22:.08,i==0?.52:.34); float k=step(p.y,h); vec3 b=i==0?vec3(.075,.05,.16):vec3(.03,.02,.075); vec2 g=vec2(p.x*n*4.,p.y*26.), q=fract(g); float on=step(.52,h2(floor(g)+fi*7.))*step(.22,q.x)*step(q.x,.78)*step(.28,q.y)*step(q.y,.76); vec3 lamp=mix(vec3(1.3,.75,.24),vec3(.35,.9,1.1),step(.8,h2(floor(g)*1.7))); c=mix(c,b+lamp*on*(i==0?.45:.85),k); }
        for(int i=0;i<3;i++){ float fi=float(i); vec2 q=vec2(p.x*(26.+fi*14.)+p.y*5.,p.y*(2.2+fi)+t*(2.4+fi*.7)); vec2 id=floor(q); q=fract(q+vec2(0.,h1(id.x+fi*31.))); float s=smoothstep(.09,.03,abs(q.x-.5))*step(.55,q.y)*step(.5,h1(id.x*1.3+fi)); c+=vec3(.34,.42,.62)*s*.45; } // rain
        gl_FragColor=vec4(haze(c,d*.45,y+60.),1.);\n#include <colorspace_fragment>\n}` })); night.name = 'night'; room.add(roomy(night)); }
  // the stove along one wall, a door with a curtain in another, a clock
  kit.base = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(X1, LEDGE, cz - 10); for (const [x, s] of [[-52, 1], [-10, 1.25], [34, 1]]) { kit.put('chrome', G.turn([[13, 1], [14, 3], [14, 20], [14.6, 20.4]], 32), x, 0, 18, 0, 0, 0, s); kit.put('chrome', G.turn([[14.4, 20.4], [9, 23], [2, 24], [0, 24]], 32), x, 0, 18, 0, 0, 0, s); kit.put('black', G.ball, x, 25 * s, 18, 0, 0, 0, [2 * s, 1.4 * s, 2 * s]); for (const k of [-1, 1]) kit.put('black', G.box, x + k * 15.6 * s, 15 * s, 18, 0, 0, 0, [3 * s, 1.6 * s, 6 * s]); } kit.put('black', G.box, -10, 0, 17, 0, 0, 0, [130, 3, 34]);
  kit.put('chrome', new THREE.CylinderGeometry(20, 46, 22, 4, 1).rotateY(Math.PI / 4), -10, 62, 14, 0, 0, 0, [1.6, 1, 0.8]); kit.put('chrome', G.box, -10, 86, 12, 0, 0, 0, [40, 30, 20]);
  kit.base = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(X0 + 0.8, 0, 40); kit.put('dark', new THREE.PlaneGeometry(56, 60), 0, LEDGE + 30, 0.1); kit.base = null; const noren = new THREE.Mesh(new THREE.PlaneGeometry(58, 26, 16, 6).rotateY(Math.PI / 2).translate(X0 + 3, 18, 40), M.noren); room.add(roomy(noren)); kit.put('wood', G.box, X0 + 2, 32, 40, 0, 0, 0, [3, 3, 66]); for (const k of [-1, 1]) kit.put('wood', G.box, X0 + 2, -2, 40 + k * 30, 0, 0, 0, [3, 70, 3]);
  const clock = new THREE.Group(), hands = [V(0.9, 11, 0), V(1.3, 7.5, 0)].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.6).translate(0, 0.42, 0), M.black); m.scale.set(s.x, s.y, 1); clock.add(m); return m; }); clock.position.set(30, 34, Z1 - 1.6); clock.rotation.y = Math.PI; room.add(clock); kit.base = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(30, 34, Z1 - 0.6); kit.put('white', new THREE.CylinderGeometry(15, 15, 1, 40).rotateX(Math.PI / 2), 0, 0, 0); kit.put('red', G.hoop(15, 1.4, 48), 0, 0, 0.4); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; kit.put('black', G.box, 12 * Math.sin(a), 12 * Math.cos(a), 0.7, 0, 0, -a, [i % 3 ? 0.6 : 1.1, i % 3 ? 1.6 : 2.6, 0.4]); } kit.base = null;
  kit.base = new THREE.Matrix4().setPosition((HOLE[0] + HOLE[1]) / 2, HOLE[3] + 11, Z0 + 1.6); kit.put('sign', new THREE.PlaneGeometry(56, 14), 0, 0, 0.6); kit.put('black', G.box, 0, 0, 0, 0, 0, 0, [58, 16, 1]); kit.base = null;
  // lamps: four enamelled shades over the room, and paper lanterns on strings between the beams
  for (const [x, z] of [[-10, -40], [-60, -110], [-112, -30], [-52, 40]]) { kit.put('red', new THREE.CylinderGeometry(3, 13, 10, 28, 1, true), x, 34, z); kit.put('cream', new THREE.CylinderGeometry(2.8, 12.7, 9.8, 28, 1, true).scale(-1, 1, 1), x, 33.9, z); kit.put('glow', G.ball, x, 30, z, 0, 0, 0, 3.4); kit.rod('black', V(x, 39, z), V(x, TOP, z), 0.3, 6); }
  { const g = new THREE.SphereGeometry(1, 20, 12).scale(4.2, 5.2, 4.2), spots = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; spots.push([X0 + 20 + u * (W - 40), 30 - 7 * Math.sin(u * Math.PI) + 3 * r(), Z0 + 30 + j * 66 + 6 * Math.sin(i)]); } for (const [x, y, z] of spots) { kit.put('lamp', g, x, y, z, 0, r() * 6, 0); kit.put('black', G.cyl, x, y + 5.3, z, 0, 0, 0, [1.8, 0.7, 1.8]); kit.put('black', G.cyl, x, y - 5.3, z, 0, 0, 0, [1.8, 0.7, 1.8]); kit.rod('black', V(x, y + 5.5, z), V(x, TOP, z), 0.07, 4); } }
  kit.build(room, M, false);
  // the lucky cat, on the shelf under the sign
  const lucky = new THREE.Group(), arm = new THREE.Group(); lucky.add(new THREE.Mesh(C.cat(), M.dyed), arm); arm.add(new THREE.Mesh(C.catArm(), M.dyed)); arm.position.set(4.6, 9.4, -1); lucky.position.set(-140, LEDGE + 1, Z0 + 10); lucky.rotation.y = Math.PI; lucky.scale.setScalar(2.4); room.add(lucky);
  // the chef, behind the bowl he is waiting to finish
  const chef = new THREE.Group(), head = new THREE.Group(), ladle = new THREE.Group(), eyes = [-1, 1].map((k) => { const m = new THREE.Mesh(C.chefEye(), M.dyed); m.position.set(k * 4.6, 0.4, -10.3); m.rotation.y = k * -0.28; head.add(m); return m; }); const mouth = new THREE.Mesh(C.chefMouth(), M.dyed); head.add(new THREE.Mesh(C.chefHead(), M.dyed), mouth); head.position.set(0, 72, -2); ladle.position.set(19, 50, 0); ladle.add(new THREE.Mesh(C.chefArm(), M.dyed)); chef.add(new THREE.Mesh(C.chefBody(), M.dyed), head, ladle); chef.position.set(...CHEF); chef.rotation.y = Math.PI; room.add(chef);
  room.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; roomy(o); } });

  const cols = Object.fromEntries(Object.entries(LIGHT).map(([k, [f, a, b, c, d, up, az]]) => [k, { f: lin(f), a: V(...a), b: V(...b), c: V(...c), d, up, az }])), now = { up: 55, az: 0 }, sun = V(0, 1, 0), zones = Object.values(level.zones), fog = new THREE.Color();
  return {
    root: room, sun, fog, chef,
    // How the light stands `at` metres along: each land has its own, and they run into one another over the flags.
    at(m) {
      let i = zones.findIndex((z) => m < z.b); if (i < 0) i = zones.length - 1; const A = cols[zones[i].id], next = zones[i + 1], B = next ? cols[next.id] : A, k = next ? clamp((m - (zones[i].b - 9)) / 18, 0, 0.5) : 0, prev = zones[i - 1], P = prev ? cols[prev.id] : A, j = prev ? clamp((zones[i].a + 9 - m) / 18, 0, 0.5) : 0, blend = (key) => A[key].clone().lerp(B[key], k).lerp(P[key], j), num = (key) => A[key] + (B[key] - A[key]) * k + (P[key] - A[key]) * j;
      ROOM.fogC.value.copy(blend('f')).multiplyScalar(0.85); ROOM.keyC.value.copy(blend('a')); ROOM.shadeC.value.copy(blend('b')); ROOM.midC.value.copy(ROOM.keyC.value).lerp(ROOM.shadeC.value, 0.42); ROOM.rimC.value.copy(blend('c')).multiplyScalar(0.55); ROOM.fogD.value.y = num('d'); now.up = num('up'); now.az = num('az'); fog.setRGB(...ROOM.fogC.value.toArray());
      const e = (now.up * Math.PI) / 180, a = (now.az * Math.PI) / 180; sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); ROOM.lampW.value.copy(sun);
    },
    update(t, dt, ball, game) {
      hands[0].rotation.z = -t * 0.02 - 1.1; hands[1].rotation.z = -t * 0.0017 - 0.62; arm.rotation.x = -0.5 + 0.55 * Math.sin(t * 2.2);
      const near = game.at > level.zones.tray.a, dx = ball.x - chef.position.x, dz = ball.z - chef.position.z, dy = ball.y - (FLOOR + 72), l = Math.hypot(dx, dz), yaw = clamp(Math.atan2(dx, dz), -0.7, 0.7), nod = clamp(Math.atan2(dy, l), -0.55, 0.45); void near;
      head.rotation.set(-nod * 0.8 + 0.03 * Math.sin(t * 1.4), yaw * 0.8, 0.03 * Math.sin(t * 0.9)); head.position.y = 72 + 0.5 * Math.sin(t * 1.4); for (const o of eyes) o.scale.y = t % 5.3 < 0.16 ? 0.12 : game.state === 'fall' ? 1.25 : 1; mouth.scale.y = game.state === 'goal' ? 1.8 + Math.sin(t * 8) * 0.5 : game.state === 'fall' ? 1.6 : 0.7; ladle.rotation.set(0.08 * Math.sin(t * 1.1), 0.22 * Math.sin(t * 0.8), 0);
    },
    dispose() {}, bright,
  };
}
