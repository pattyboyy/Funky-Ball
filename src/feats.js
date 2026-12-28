// What feats look like: the painted storm the drums call up, the pearl that flees down the dragon's back,
// the captured general, the smashed jars, and the seven stars that rise into the sky as the Northern Dipper.
import * as THREE from 'three';
import { Kit } from './stage.js';
import { onPath } from './level.js';
import { PEARL_START } from './game.js';
import { NIGHT } from './sky.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const STRIKES = [0.12, 0.66, 1.2, 1.86, 2.6]; // seconds after the last drum. Never more than two flashes a second.

export function buildFeats(level, stage, M, time, dot) {
  const root = stage.root;
  // ---- a glowing hoop on every drum already struck
  const hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.95, 0.1) }), hoop = new THREE.TorusGeometry(1.12, 0.12, 10, 44).rotateX(Math.PI / 2);
  const hoops = level.drums.map(({ body }) => { const m = new THREE.Mesh(hoop, hot); m.position.y = 1.33; m.visible = false; stage.movers[body].add(m); return { m, k: 0 }; });

  // ---- lightning: a jagged gold ribbon with an ink edge, like the clouds in the old scrolls
  const N = 13, bolts = Array.from({ length: 4 }, () => {
    const make = (color, order) => {
      const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 2 * 3 * 3), 3));
      for (let b = 0; b < 3; b++) for (let i = 0; i < N; i++) { const o = b * (N + 1) * 2 + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.frustumCulled = false; m.visible = false; m.renderOrder = order; root.add(m); return m;
    };
    return { edge: make(new THREE.Color('#16225c'), 2), core: make(new THREE.Color(5.2, 3.3, 0.7), 3), life: 0 };
  });
  let next = 0;
  function strike(x, y, z, eye) {
    const b = bolts[next++ % bolts.length], side = V(eye.z - z, 0, x - eye.x).normalize();
    const trunk = Array.from({ length: N + 1 }, (_, i) => { const k = i / N; return V(x, y + 34 * (1 - k) - 14 * k, z).addScaledVector(side, i && i < N ? (i % 2 ? 1 : -1) * (0.7 + Math.random() * 1.5) : 0); });
    const lines = [trunk, ...[4, 7].map((from, j) => { const s = j ? 1 : -1; return Array.from({ length: N + 1 }, (_, i) => trunk[from].clone().addScaledVector(side, s * i * 0.62 + (i % 2 ? 0.45 : -0.45) * Math.min(1, i)).add(V(0, -i * 1.05, 0))); })];
    for (const [mesh, grow] of [[b.edge, 0.5], [b.core, 0]]) {
      const p = mesh.geometry.attributes.position; let q = 0;
      lines.forEach((line, l) => line.forEach((c, i) => { const w = ((l ? 0.3 : 0.62) * (1 - (i / N) * 0.8) + grow) * 0.5 * (i === N ? 0.2 : 1); for (const s of [-1, 1]) p.setXYZ(q++, c.x + side.x * w * s, c.y + w * s * 0.6, c.z + side.z * w * s); }));
      p.needsUpdate = true; mesh.visible = true;
    }
    b.life = 0.5;
  }

  // ---- the flaming pearl
  const pearl = new THREE.Group(), turn = new THREE.Group(), K = new Kit(), tongue = new THREE.ConeGeometry(0.17, 1, 7, 6).translate(0, 0.5, 0), tp = tongue.attributes.position;
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) * (1 + Math.sin(y * 3) * 0.6) + Math.sin(y * 4.2) * 0.2); } tongue.computeVertexNormals();
  for (let i = 0; i < 9; i++) { // flame tongues stream out behind, along +z
    const a = (i / 9) * Math.PI * 2, r = 0.36, m = new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(0, r, 0.12)).multiply(new THREE.Matrix4().makeRotationX(1.36)).scale(V(1, i % 2 ? 1.15 : 0.8, 1));
    K.add(i % 2 ? 'mane' : 'gold', tongue, m);
  }
  K.build(turn, M);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.52, 32, 24), new THREE.MeshPhysicalMaterial({ color: '#fff4ea', roughness: 0.16, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 520], emissive: '#ffe3d0', emissiveIntensity: 0.55 }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(1.5, 1.05, 0.5), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(3.4); pearl.scale.setScalar(1.4);
  orb.castShadow = true; pearl.add(turn, orb, halo); pearl.visible = false; root.add(pearl);
  const rest = onPath(level.paths.dragon, PEARL_START, 0, 0.95), was = V(0, 0, 0), dir = V(0, 0, 1), to = new THREE.Quaternion(), Z = V(0, 0, 1);

  // ---- the seven stars over the river, and their places in the sky
  const five = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? 0.25 : 0.58; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
  const starGeo = new THREE.ExtrudeGeometry(five, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.07, bevelSegments: 2 }).translate(0, 0, -0.06), starMat = new THREE.MeshStandardMaterial({ color: '#ffd35a', metalness: 0.4, roughness: 0.25, emissive: '#ffb52e', emissiveIntensity: 1.1 });
  const shine = (c, o) => new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(...c), transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const hung = level.zones.river.stars.map((p) => { const G = new THREE.Group(), m = new THREE.Mesh(starGeo, starMat), h = shine([1.4, 1.05, 0.45], 0.6); h.scale.setScalar(1.9); m.castShadow = true; G.add(m, h); G.position.set(...p); root.add(G); return { G, m }; });
  const FAR = 88, U = 5.4, sky = new THREE.Group(), lamp = [[-3.3, 1.5], [-2.2, 1.75], [-1.25, 1.35], [-0.25, 0.95], [0, -0.1], [1.35, -0.25], [1.55, 0.95]].map(([x, y]) => { const s = shine([1.3, 0.95, 0.45], 0); s.position.set(x * U, y * U, 0); s.face = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.02, 0.6), transparent: true, opacity: 0, fog: false })); s.face.position.copy(s.position); sky.add(s, s.face); return s; });
  const rods = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]].map(([a, b]) => { const p = lamp[a].position, q = lamp[b].position, d = q.clone().sub(p), m = new THREE.Mesh(new THREE.PlaneGeometry(d.length() - 2.4, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.85, 0.42), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.copy(p).add(q).multiplyScalar(0.5); m.rotation.z = Math.atan2(d.y, d.x); m.frustumCulled = false; sky.add(m); return { m, a, b, k: 0 }; });
  const heaven = V(-0.31, 0.165, -1).normalize().multiplyScalar(FAR); root.add(sky);
  const risers = level.zones.river.stars.map(() => { const s = shine([1.6, 1.2, 0.6], 0.9); s.visible = false; root.add(s); return { s, k: -1 }; }), spot = V(0, 0, 0), general = stage.movers[level.zones.chess.general], tumble = new THREE.Quaternion(), foot = new THREE.Mesh(new THREE.CircleGeometry(1.19, 32).rotateX(Math.PI / 2), M.piece), axis = V(0, 0, 0); let since = 0;

  general.add(foot); // so there is something to see when he is upside down
  let storm = -1, due = 0, flash = 0;
  return {
    dark: 0, flash: 0,
    storm() { storm = 0; due = 0; },
    clear() { storm = -1; flash = 0; since = 0; for (const b of bolts) b.life = 0; for (const r of risers) { r.k = -1; r.s.visible = false; } },
    update(dt, t, game, fx, eye, thunder) {
      hoops.forEach((h, i) => { h.k = game.struck[i] ? Math.min(1, h.k + dt * 5) : 0; h.m.visible = h.k > 0; h.m.scale.setScalar(0.6 + 0.4 * h.k + (game.thunder ? 0.05 * Math.sin(t * 9 + i) : 0)); });
      if (storm >= 0) {
        storm += dt;
        if (due < STRIKES.length && storm > STRIKES[due]) {
          const [bx, y, bz] = game.ball.p, fx0 = bx - eye.x, fz0 = bz - eye.z, l = Math.hypot(fx0, fz0) || 1, f = [fx0 / l, fz0 / l], s = (due % 2 ? 1 : -1) * (7 + Math.random() * 6), far = 17 + Math.random() * 9; // always in view, well clear of the ball
          const x = bx + f[0] * far - f[1] * s, z = bz + f[1] * far + f[0] * s;
          strike(x, y, z, eye); flash = 1; thunder(due++);
          fx.burst([x, y - 6, z], 26, ['#fff6c8', '#ffd35a', '#9fc4ff'], 9, { size: 0.5, life: 0.6, glow: 2 });
        }
        if (storm > 5) storm = -1;
      }
      const want = storm >= 0 && storm < 3.6 ? 1 : 0;
      this.dark += (want - this.dark) * (1 - Math.exp(-(want ? 7 : 1.8) * dt)); flash *= Math.exp(-6.5 * dt); this.flash = flash;
      for (const b of bolts) { b.life -= dt; const k = Math.max(0, b.life / 0.5); for (const m of [b.core, b.edge]) { m.visible = k > 0; m.material.opacity = Math.min(1, k * 2.4); } }

      for (const b of game.world.gone) if (stage.movers[b.name] !== general) stage.movers[b.name].visible = false;
      since = game.mated ? since + dt : 0;
      if (game.mated) { // off the board he goes, head over heels
        const { p, v } = game.mated, s = since; general.visible = s < 4; general.position.set(p[0] + v[0] * 1.1 * s, p[1] + 13 * s - 9 * s * s, p[2] + v[2] * 1.1 * s); axis.set(v[2], 0.4, -v[0]).normalize(); general.quaternion.copy(tumble.setFromAxisAngle(axis, s * 6.5));
      }
      const [px, , pz] = game.ball.p, river = level.zones.river.stars, close = Math.hypot(px - river[0][0], pz - river[0][2]) < 260;
      hung.forEach(({ G, m }, i) => { G.visible = close && !game.stars[i]; if (G.visible) { m.rotation.y = t * 1.8 + i; m.position.y = 0.1 * Math.sin(t * 2.4 + i); if (dt && Math.random() < dt * 5) fx.emit([river[i][0] + (Math.random() - 0.5), river[i][1] + (Math.random() - 0.5), river[i][2] + (Math.random() - 0.5)], [0, 0.8, 0], '#ffe9a0', { size: 0.16, life: 0.8, glow: 2 }); } });
      const dark = Math.min(1, Math.max(0, (NIGHT.value - 0.72) / 0.2)), whole = game.stars.every(Boolean); sky.visible = dark > 0.01; sky.position.copy(eye).add(heaven); sky.lookAt(eye);
      lamp.forEach((s, i) => { const lit = game.stars[i] && (risers[i].k < 0 || risers[i].k > 1), tw = 0.85 + 0.15 * Math.sin(t * 3 + i * 2); s.material.opacity = dark * (lit ? 0.6 : 0.4) * tw; s.scale.setScalar((lit ? (whole ? 6.4 : 5) : 1.8) * (0.9 + 0.1 * tw)); s.face.visible = lit; s.face.material.opacity = dark; s.face.scale.setScalar((whole ? 2 : 1.6) * (0.92 + 0.08 * tw)); s.face.rotation.z = 0.12 * Math.sin(t * 1.3 + i); });
      for (const r of rods) { r.k += ((game.stars[r.a] && game.stars[r.b] ? 1 : 0) - r.k) * (1 - Math.exp(-2.5 * dt)); r.m.material.opacity = dark * r.k * (whole ? 0.95 : 0.6); }
      risers.forEach((r, i) => { // a caught star flies up to its place
        if (!game.stars[i]) { r.k = -1; r.s.visible = false; return; } if (r.k === -1) r.k = 0; if (r.k > 1) { r.s.visible = false; return; }
        r.k += dt / 1.3; const k = r.k * r.k; sky.updateMatrixWorld(); lamp[i].getWorldPosition(spot); r.s.visible = true; r.s.position.set(river[i][0], river[i][1] + 30 * r.k * (1 - r.k), river[i][2]).lerp(spot, k * k); r.s.scale.setScalar(2.2 + 4.2 * k * k);
      });

      const q = game.pearl, on = q ? !q.gone && !game.pearled : !game.pearled && game.ball.p[2] < -49 && game.ball.p[2] > -120 && game.ball.p[0] < 40;
      pearl.visible = on; if (!on) return;
      const p = q ? q.p : [rest[0], rest[1] + Math.sin(t * 2.2) * 0.12, rest[2]];
      if (q && dt) { dir.set(was.x - p[0], was.y - p[1], was.z - p[2]); if (dir.lengthSq() < 1e-6 || dir.lengthSq() > 9) dir.set(0, 0.2, 1); dir.normalize(); } else if (!q) dir.set(0, 1, 0.15).normalize(); // at rest the flames rise
      was.set(...p); pearl.position.copy(was); to.setFromUnitVectors(Z, dir); turn.quaternion.slerp(to, 1 - Math.exp(-9 * dt));
      const f = 1 + 0.12 * Math.sin(t * 13) + 0.07 * Math.sin(t * 21); turn.scale.set(1, 1, f * (q ? 1.35 : 1)); orb.rotation.y = t * 2; halo.material.opacity = 0.42 + 0.1 * Math.sin(t * 5);
      for (let i = 0; i < (q ? 3 : 1); i++) if (dt && Math.random() < dt * 55) fx.emit([p[0] + dir.x * 1.3 + (Math.random() - 0.5) * 0.6, p[1] + dir.y * 1.3 + (Math.random() - 0.5) * 0.6, p[2] + dir.z * 1.3 + (Math.random() - 0.5) * 0.6], [dir.x * 2 + (Math.random() - 0.5), dir.y * 2 + 0.6, dir.z * 2 + (Math.random() - 0.5)], ['#ffd35a', '#ff8a3a', '#a8ffe0'][i], { size: 0.24, life: 0.8, glow: 1.8, drag: 1 });
    },
  };
}
