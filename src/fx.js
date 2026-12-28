// Particles: bursts, trails, confetti, the ribbon behind a fast ball, and the petals always on the wind.
// What shines strongly is not a round dot but a star or a streak along the way it flies; `shape` picks one: DOT is the world's own picture.
import * as THREE from 'three';

export const DOT = 0, STAR = 1, STREAK = 2, RING = 3;

export class Fx {
  constructor(parent, dot, n = 1400) {
    this.n = n; this.next = 0;
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    this.info = new Float32Array(n * 4); // size, opacity, shape, turn
    this.life = new Float32Array(n); this.span = new Float32Array(n).fill(1); this.size = new Float32Array(n); this.grav = new Float32Array(n); this.drag = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('info', new THREE.BufferAttribute(this.info, 4)); g.setAttribute('vel', new THREE.BufferAttribute(this.vel, 3));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: dot }, scale: { value: 600 } },
      vertexShader: `attribute vec3 col, vel; attribute vec4 info; varying vec4 c; varying vec3 s; uniform float scale;
        void main(){ c=vec4(col,info.y); vec4 m=viewMatrix*bend(modelMatrix*vec4(position,1.)); float size=info.x, kind=info.z, turn=info.w, thin=1.;
          if(kind>.5&&kind<1.5) size*=1.9; // stars and streaks need room for their points
          if(kind>1.5&&kind<2.5){ vec2 v=(viewMatrix*vec4(vel,0.)).xy+(m.xy/m.z)*(viewMatrix*vec4(vel,0.)).z*-1.; float l=length(v); turn=atan(v.y,v.x); thin=1.+min(5.,l*.55); size*=thin*.8; }
          s=vec3(kind,turn,thin); gl_PointSize=min(size*scale/max(.1,-m.z),420.); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec4 c; varying vec3 s; uniform sampler2D map;
        void main(){ float a; vec3 k=c.rgb; if(s.x<.5) a=texture2D(map,gl_PointCoord).a; else { vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; float q=cos(s.y), r=sin(s.y); p=vec2(p.x*q+p.y*r,p.y*q-p.x*r); float l=length(p);
            if(s.x<1.5){ p=abs(p); float ray=max(smoothstep(.10,.0,p.y*(1.+5.*p.x)*1.4)*smoothstep(1.,.1,p.x),smoothstep(.10,.0,p.x*(1.+5.*p.y)*1.4)*smoothstep(1.,.1,p.y)), core=smoothstep(.42,.0,l); a=max(ray,core*core); k*=1.+core*1.2; }
            else if(s.x<2.5){ float w=abs(p.y)*s.z*1.1, u=p.x; a=smoothstep(1.,.1,w)*smoothstep(-1.,.7,u)*smoothstep(1.,.75,u); k*=1.+.8*smoothstep(.5,0.,w); }
            else { float d=abs(l-.8); a=smoothstep(.16,.0,d)*.85+smoothstep(.8,.3,.8-l)*step(l,.8)*.12; } }
          a*=c.a; if(a<.01) discard; gl_FragColor=vec4(k,a); }`,
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    parent.add(this.points);
  }
  emit(p, v, color, { size = 0.2, life = 0.7, grav = 0, drag = 1.5, glow = 1, shape } = {}) {
    const i = this.next; this.next = (i + 1) % this.n;
    const c = Fx.c.set(color);
    this.pos.set(p, i * 3); this.vel.set(v, i * 3); this.col.set([c.r * glow, c.g * glow, c.b * glow], i * 3);
    this.life[i] = this.span[i] = life; this.size[i] = size; this.grav[i] = grav; this.drag[i] = drag;
    this.info[i * 4 + 2] = shape ?? (glow < 1.5 ? DOT : i % 3 === 0 ? STAR : v[0] * v[0] + v[1] * v[1] + v[2] * v[2] > 30 ? STREAK : DOT); this.info[i * 4 + 3] = shape === undefined ? (i % 7) * 0.11 : 0;
  }
  burst(p, n, colors, speed, opt = {}) {
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = speed * (0.35 + Math.random() * 0.75);
      this.emit(p, [Math.cos(a) * r * s, (opt.up ?? 0) + u * s, Math.sin(a) * r * s], colors[i % colors.length], { ...opt, life: (opt.life ?? 0.7) * (0.6 + Math.random() * 0.7), size: (opt.size ?? 0.2) * (0.6 + Math.random() * 0.8) });
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.info[i * 4 + 1] = 0; continue; }
      this.life[i] -= dt;
      const k = Math.max(0, this.life[i] / this.span[i]), d = Math.exp(-this.drag[i] * dt), j = i * 3;
      this.vel[j] *= d; this.vel[j + 1] = this.vel[j + 1] * d - this.grav[i] * dt; this.vel[j + 2] *= d;
      for (let q = 0; q < 3; q++) this.pos[j + q] += this.vel[j + q] * dt;
      const ring = this.info[i * 4 + 2] === RING; this.info[i * 4] = this.size[i] * (ring ? 1 - 0.8 * k * k : 0.4 + 0.6 * k); this.info[i * 4 + 1] = ring ? k : Math.min(1, k * 1.8);
    }
    for (const a of Object.values(this.points.geometry.attributes)) a.needsUpdate = true;
  }
}
Fx.c = new THREE.Color();

// A ribbon of light that a fast ball draws behind it: two bright edges and a faint middle, lying along the road.
export function buildRibbon(colors, n = 46) {
  const P = new Float32Array(n * 6), S = new Float32Array(n * 4), g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(P, 3), st = new THREE.BufferAttribute(S, 2), idx = [], trail = [], c = colors.map((q) => new THREE.Color(q)), v3 = (q) => new THREE.Vector3(q.r, q.g, q.b);
  for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(idx); g.setAttribute('position', at); g.setAttribute('st', st);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { one: { value: v3(c[0]) }, two: { value: v3(c[1] ?? c[0]) }, k: { value: 0 } },
    vertexShader: 'attribute vec2 st; varying vec2 q; void main(){ q=st; gl_Position=projectionMatrix*viewMatrix*bend(vec4(position,1.)); }',
    fragmentShader: 'varying vec2 q; uniform vec3 one, two; uniform float k; void main(){ float e=abs(q.x), rim=smoothstep(.55,.86,e)*smoothstep(1.,.92,e), mid=smoothstep(.9,.0,e)*.22, t=1.-q.y; gl_FragColor=vec4(mix(two,one,t)*(1.1+rim*1.1*t),(rim*.85+mid)*t*t*k); }' }));
  m.frustumCulled = false; m.renderOrder = 2; m.visible = false; let gone = 0;
  return { mesh: m, clear() { trail.length = 0; m.visible = false; },
    update(dt, ball, on) { // `on` runs from 0 to 1
      const k = m.material.uniforms.k; k.value += (on - k.value) * (1 - Math.exp(-dt * 6)); const [x, y, z] = ball.p, last = trail[0], d = last ? Math.hypot(x - last[0], y - last[1], z - last[2]) : 1; if (d > 4) trail.length = 0; // he has been put somewhere else
      if (d > 0.28 || !trail.length) { trail.unshift([x - ball.n[0] * 0.3, y - ball.n[1] * 0.3, z - ball.n[2] * 0.3, ...ball.n]); if (trail.length > n - 1) trail.pop(); } else gone += dt;
      m.visible = k.value > 0.02 && trail.length > 2; if (!m.visible) return; const L = trail.length;
      for (let i = 0; i < n; i++) { const a = i === 0 ? [x - ball.n[0] * 0.3, y - ball.n[1] * 0.3, z - ball.n[2] * 0.3, ...ball.n] : trail[Math.min(i - 1, L - 1)], b = trail[Math.min(i, L - 1)], p = i === 0 ? a : trail[Math.max(0, i - 2)] ?? a; let dx = p[0] - b[0], dy = p[1] - b[1], dz = p[2] - b[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        let sx = dy * a[5] - dz * a[4], sy = dz * a[3] - dx * a[5], sz = dx * a[4] - dy * a[3]; const u = Math.min(1, i / (L - 1)), w = 0.42 * (1 - 0.55 * u); P.set([a[0] + sx * w, a[1] + sy * w, a[2] + sz * w, a[0] - sx * w, a[1] - sy * w, a[2] - sz * w], i * 6); S.set([1, u, -1, u], i * 4); }
      at.needsUpdate = st.needsUpdate = true; } };
}

export function buildPetals(scene, time, n = 420) {
  const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(0.16, 0.22, 2, 3), p = base.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.22 + 0.5; p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(0.96, 0.12 + v * 0.8))); p.setZ(i, Math.abs(p.getX(i)) * 0.6 + v * v * 0.05); }
  g.index = base.index; g.attributes.position = p;
  const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, uniforms: { time, eye: { value: new THREE.Vector3() } },
    vertexShader: `attribute vec4 seed; uniform float time; uniform vec3 eye; varying float k, s;
      mat3 rot(vec3 a,float t){ float c=cos(t),d=sin(t),o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*d,o*a.z*a.x-a.y*d,o*a.x*a.y-a.z*d,o*a.y*a.y+c,o*a.y*a.z+a.x*d,o*a.z*a.x+a.y*d,o*a.y*a.z-a.x*d,o*a.z*a.z+c); }
      void main(){ vec3 box=vec3(46.,26.,46.);
      vec3 q=seed.xyz*box+vec3(time*(1.1+seed.w),-time*(.7+seed.x*.6),time*.5)+vec3(sin(time*.9+seed.w*20.),sin(time*.6+seed.y*9.)*.5,cos(time*.8+seed.x*20.))*.9;
      q=mod(q-eye+box*.5,box)-box*.5; k=smoothstep(23.,15.,length(q.xz))*smoothstep(1.2,3.,length(q)); s=seed.w;
      vec3 r=rot(normalize(seed.xyz-.5),time*(1.+seed.w*2.)+seed.x*30.)*position*(.8+seed.w*.8);
      gl_Position=projectionMatrix*viewMatrix*vec4(q+eye+r,1.); }`,
    fragmentShader: 'varying float k,s; void main(){ gl_FragColor=vec4(pow(mix(vec3(1.,.62,.66),vec3(1.,.9,.88),s),vec3(2.2)),k*.95); }',
  }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  return m;
}
