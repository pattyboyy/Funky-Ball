// Particles: bursts, trails, confetti, and the petals always on the wind.
import * as THREE from 'three';

export class Fx {
  constructor(parent, dot, n = 1400) {
    this.n = n; this.next = 0;
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    this.info = new Float32Array(n * 2); // size, opacity
    this.life = new Float32Array(n); this.span = new Float32Array(n).fill(1); this.size = new Float32Array(n); this.grav = new Float32Array(n); this.drag = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('info', new THREE.BufferAttribute(this.info, 2));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: dot }, scale: { value: 600 } },
      vertexShader: 'attribute vec3 col; attribute vec2 info; varying vec4 c; uniform float scale; void main(){ c=vec4(col,info.y); vec4 m=viewMatrix*bend(modelMatrix*vec4(position,1.)); gl_PointSize=info.x*scale/max(.1,-m.z); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec4 c; uniform sampler2D map; void main(){ float a=texture2D(map,gl_PointCoord).a*c.a; if(a<.01) discard; gl_FragColor=vec4(c.rgb,a); }',
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    parent.add(this.points);
  }
  emit(p, v, color, { size = 0.2, life = 0.7, grav = 0, drag = 1.5, glow = 1 } = {}) {
    const i = this.next; this.next = (i + 1) % this.n;
    const c = Fx.c.set(color);
    this.pos.set(p, i * 3); this.vel.set(v, i * 3); this.col.set([c.r * glow, c.g * glow, c.b * glow], i * 3);
    this.life[i] = this.span[i] = life; this.size[i] = size; this.grav[i] = grav; this.drag[i] = drag;
  }
  burst(p, n, colors, speed, opt = {}) {
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = speed * (0.35 + Math.random() * 0.75);
      this.emit(p, [Math.cos(a) * r * s, (opt.up ?? 0) + u * s, Math.sin(a) * r * s], colors[i % colors.length], { ...opt, life: (opt.life ?? 0.7) * (0.6 + Math.random() * 0.7), size: (opt.size ?? 0.2) * (0.6 + Math.random() * 0.8) });
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.info[i * 2 + 1] = 0; continue; }
      this.life[i] -= dt;
      const k = Math.max(0, this.life[i] / this.span[i]), d = Math.exp(-this.drag[i] * dt), j = i * 3;
      this.vel[j] *= d; this.vel[j + 1] = this.vel[j + 1] * d - this.grav[i] * dt; this.vel[j + 2] *= d;
      for (let q = 0; q < 3; q++) this.pos[j + q] += this.vel[j + q] * dt;
      this.info[i * 2] = this.size[i] * (0.4 + 0.6 * k); this.info[i * 2 + 1] = Math.min(1, k * 1.8);
    }
    for (const a of Object.values(this.points.geometry.attributes)) a.needsUpdate = true;
  }
}
Fx.c = new THREE.Color();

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
