// How the guards' firecrackers look: a target ring on the planks, a sizzling red ball, and a bang.
import * as THREE from 'three';
import { Kit } from './stage.js';
import { FLIGHT, BLAST } from './game.js';

export function buildBombs(level, root, M, time) {
  const A = level.ambush, ball = new THREE.SphereGeometry(1, 20, 14), pool = [];
  for (let n = 0; n < 4; n++) {
    const G = new THREE.Group(), K = new Kit();
    K.put('lacquer', ball, 0, 0, 0, 0, 0, 0, 0.36);
    for (const r of [0, Math.PI / 2]) K.put('gold', new THREE.TorusGeometry(0.36, 0.035, 8, 28), 0, 0, 0, 0, r, 0);
    K.put('gold', new THREE.CylinderGeometry(0.1, 0.13, 0.12, 12), 0, 0.38, 0); K.tube('wood', [new THREE.Vector3(0, 0.42, 0), new THREE.Vector3(0.03, 0.55, 0), new THREE.Vector3(0.13, 0.62, 0.02)], 0.025, 8, 5);
    K.build(G, M); const tip = new THREE.Mesh(ball, M.glow); tip.scale.setScalar(0.07); tip.position.set(0.14, 0.63, 0.02); G.add(tip); root.add(G); G.visible = false;
    // The ring is laid over the curve of the bridge and trimmed at its edges.
    const g = new THREE.PlaneGeometry(1, 1, 14, 14), mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, uniforms: { time, k: { value: 0 } },
      vertexShader: 'attribute vec2 at; varying vec2 u; void main(){ u=at; gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*vec4(position,1.)); }',
      fragmentShader: `varying vec2 u; uniform float time,k; void main(){ float r=length(u), a=atan(u.y,u.x);
        float in_=smoothstep(1.,.97,r), rim=in_*smoothstep(.83,.87,r), dash=smoothstep(.3,.34,fract(a*1.9099+time*.9)), wave=smoothstep(.06,.02,abs(r-(1.-k)*.86)), hot=step(.72,k)*(.5+.5*sin(time*38.));
        // a dark scorch closing in under a bright rim, so it shows on red planks
        vec3 c=mix(vec3(.2,.02,.05),vec3(1.,.96,.72),max(wave,rim*dash)); c=mix(c,vec3(1.,.8,.2),hot*rim); float al=max(in_*(.42+.25*k),max(rim*.95,wave))*smoothstep(0.,.06,k); if(al<.01) discard;
        gl_FragColor=vec4(pow(c,vec3(2.2))*(1.+.8*wave+.5*rim*dash),al);
        #include <colorspace_fragment>
        }`,
    });
    g.setAttribute('at', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const ring = new THREE.Mesh(g, mat); ring.frustumCulled = false; ring.visible = false; ring.renderOrder = 1; root.add(ring);
    pool.push({ G, ring, id: 0 });
  }
  const lay = (ring, [cx, , cz]) => {
    const p = ring.geometry.attributes.position, at = ring.geometry.attributes.at, uv = ring.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = Math.max(-1.68, Math.min(1.68, cx + (uv.getX(i) * 2 - 1) * BLAST)), z = cz + (uv.getY(i) * 2 - 1) * BLAST; p.setXYZ(i, x, A.floor(z) + 0.035, z); at.setXY(i, (x - cx) / BLAST, (z - cz) / BLAST); }
    p.needsUpdate = at.needsUpdate = true;
  };
  return {
    update(dt, game, fx) {
      for (const s of pool) if (!game.bombs.some((b) => b.id === s.id)) { s.id = 0; s.G.visible = s.ring.visible = false; }
      for (const b of game.bombs) {
        let s = pool.find((q) => q.id === b.id);
        if (!s) { s = pool.find((q) => !q.id); if (!s) continue; s.id = b.id; lay(s.ring, b.to); }
        const u = b.t / FLIGHT, p = [0, 1, 2].map((i) => b.from[i] + (b.to[i] + (i === 1 ? 0.36 : 0) - b.from[i]) * u + (i === 1 ? 4 * 2.6 * u * (1 - u) : 0));
        s.G.visible = s.ring.visible = true; s.G.position.set(...p); s.G.rotation.set(b.t * 7, b.id, b.t * 4); s.ring.material.uniforms.k.value = u;
        if (dt) fx.emit([p[0], p[1] + 0.3, p[2]], [(Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3], Math.random() < 0.5 ? '#fff0a8' : '#ffb13a', { size: 0.16, life: 0.35, glow: 2.4, grav: 6 });
      }
    },
    bang(p, fx) {
      const at = [p[0], p[1] + 0.35, p[2]];
      fx.burst(at, 34, ['#ffe9a0', '#ffc13d', '#ff7a2a'], 9, { size: 0.4, life: 0.32, glow: 2.6, drag: 4 });
      fx.burst(at, 54, ['#e2321c', '#ff5a3a', '#ffd35a', '#c42c1a'], 6.5, { size: 0.2, life: 1.5, up: 4, grav: 7, drag: 1.6 }); // shredded red paper
      fx.burst(at, 12, ['#fff3dc', '#f3d9b5'], 1.8, { size: 1.1, life: 0.9, up: 1.2, drag: 2 });
    },
  };
}
