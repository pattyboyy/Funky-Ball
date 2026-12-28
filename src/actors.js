// The hero in his ball, and the peaches he is here to steal.
import * as THREE from 'three';
import { Swarm } from './kit.js';
import { lend } from './bend.js';
import { AROUND, SEEN, jewel, paleShadow } from './glass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BALL_R } from './physics.js';
import { PAL } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const rgb = (c) => `vec3(${c.map((v) => v.toFixed(3)).join(',')})`;
// Glass shell: clear above, tinted below, metal belt and studs so the spin reads.
export function glassBall(time, { low = [1, 0.36, 0.2], high = [0.82, 0.97, 1], warm = [1, 0.8, 0.5], cool = [0.55, 0.85, 0.9], metal = [1, 0.74, 0.24], clear = 1, studs = 1, band = 0.05 } = {}) { // for somebody small and thin, `clear` glass with less metal on it
  const glass = (side) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side, uniforms: { time, boost: { value: 0 }, ...SEEN },
    vertexShader: 'varying vec3 o,n,w; varying float ground; void main(){ o=normalize(position); n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; ground=modelMatrix[3].y-.5; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 o,n,w; varying float ground; uniform float boost; ${AROUND}
      void main(){ vec3 N=normalize(n), V=normalize(cameraPosition-w); bool back=dot(N,V)<0.; if(back) N=-N; // (not gl_FrontFacing: that is turned round along with the side that is drawn)
      float f=pow(1.-clamp(dot(N,V),0.,.9999),2.6); vec3 R=reflect(-V,N);
      float half_=step(0.,o.y);
      vec3 tint=mix(${rgb(low)},${rgb(high)},half_); float a=mix(.2,.05,half_)*${clear.toFixed(2)};
      if(back) a*=.7;
      vec3 sky=mix(${rgb(warm)},${rgb(cool)},smoothstep(-.2,.7,R.y));
      vec3 c=mix(tint,sky,f*.85); a=max(a,f*.8);
      float belt=smoothstep(${band.toFixed(3)},${(band * 0.84).toFixed(3)},abs(o.y));
      float lon=atan(o.z,o.x), st=length(vec2((fract(lon*1.2732+.5)-.5)*.785,abs(o.y)-.42));
      float stud=smoothstep(.075,.064,st)*${studs.toFixed(1)}; float pole=smoothstep(.965,.972,abs(o.y))*${studs.toFixed(1)};
      float g=max(belt,max(stud,pole)); vec3 au=${rgb(metal)}*(.7+.5*max(dot(N,normalize(vec3(-.5,.8,.4))),0.))+.5*pow(max(dot(R,normalize(vec3(-.5,.8,.4))),0.),12.);
      c=mix(c,au,g); a=mix(a,back?.75:.96,g);
      float sp=pow(max(dot(R,normalize(vec3(-.45,.85,.35))),0.),70.); if(!back){ c+=sp*2.2; a=max(a,sp); }
      c+=vec3(1.,.5,.15)*boost*f*1.6; vec3 lin=pow(max(c,0.),vec3(2.2));
      if(!back){ float nv=clamp(dot(N,V),0.,1.), rim=smoothstep(.62,.12,nv), open=1.-g*.75; // the thick edge bends what is behind it, and mirrors what is before it
        vec4 far=through(w,N,.62*rim*rim); float e=far.a*rim*open; lin=mix(lin,far.rgb*mix(vec3(1.),tint,.35)+lin*.18*f,e*.8); a=max(a,e*.86);
        vec4 m=around(w,R,ground); float k=m.a*open*(.10+.75*f); lin=mix(lin,m.rgb*1.08,k*.7); a=max(a,k*.62);
        lin+=m.rgb*m.a*g*.35; // and the metal on it shines with it
        float shine=glint(N)*open; lin+=shine*vec3(1.1); a=max(a,shine); }
      gl_FragColor=vec4(lin,a);
      #include <colorspace_fragment>
      }`,
  });
  const shell = new THREE.Group(), sg = new THREE.SphereGeometry(BALL_R, 48, 32);
  const inner = new THREE.Mesh(sg, glass(THREE.BackSide)), outer = new THREE.Mesh(sg, glass(THREE.FrontSide));
  inner.renderOrder = 1; outer.renderOrder = 3; paleShadow(outer);
  shell.add(inner, outer); return { shell, inner, outer };
}
// Everything in one joint of a figure becomes a single shape: the colour, glow, roughness and metal of each piece go along with its points. `loose` pieces stay on their own.
export function fuse(root, loose = new Set()) {
  const coat = new THREE.MeshStandardMaterial({ vertexColors: true });
  coat.onBeforeCompile = function (shader) {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', 'attribute vec3 glow; attribute vec2 finish; varying vec3 vGlow; varying vec2 vFinish;\n#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow; vFinish=finish;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', 'varying vec3 vGlow; varying vec2 vFinish;\n#include <common>').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFinish.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vGlow;');
    lend(this, shader);
  };
  const joints = []; root.traverse((o) => { if (!o.isMesh) joints.push(o); });
  for (const j of joints) {
    const list = j.children.filter((m) => m.isMesh && !loose.has(m) && !m.material.transparent); if (!list.length) continue;
    const g = mergeGeometries(list.map((m) => {
      m.updateMatrix(); const g = m.geometry.clone().applyMatrix4(m.matrix), n = g.attributes.position.count, { color: c, emissive: e, emissiveIntensity: k, roughness, metalness } = m.material, all = (v) => new THREE.Float32BufferAttribute(Array.from({ length: n * v.length }, (_, i) => v[i % v.length]), v.length);
      for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); g.setAttribute('color', all([c.r, c.g, c.b])); g.setAttribute('glow', all([e.r * k, e.g * k, e.b * k])); g.setAttribute('finish', all([roughness, metalness])); return g;
    }));
    j.remove(...list); const m = new THREE.Mesh(g, coat); m.castShadow = true; j.add(m);
  }
  return root;
}

// A soft landing marker, so jumps can be judged.
export function landingMark(c = [0.16, 0.05, 0.03]) {
  return new THREE.Mesh(new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*vec4(position,1.)); }',
    fragmentShader: `varying vec2 u; uniform float k; void main(){ float r=length(u); float a=smoothstep(1.,.2,r)*.35+smoothstep(.1,.0,abs(r-.86))*.6; gl_FragColor=vec4(${rgb(c)},a*k); }`,
  }));
}

export function buildHero(time) {
  const root = new THREE.Group();
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  const fur = std('#d07a26', { roughness: 0.9, emissive: '#7a3408', emissiveIntensity: 0.5 }), face = std('#ffe6c6', { emissive: '#8a5a34', emissiveIntensity: 0.4 }), red = std('#e02a18', { roughness: 0.5, emissive: '#8a1208', emissiveIntensity: 0.5 }), gold = std('#ffc648', { metalness: 1, roughness: 0.25 }), ink = std('#20150f', { roughness: 0.2 }), white = std('#ffffff', { roughness: 0.3 }), blush = std('#ff9d80');
  const sph = new THREE.SphereGeometry(1, 20, 16);
  const put = (p, geo, mat, x, y, z, s = 1, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s); m.rotation.set(...r); m.castShadow = true; p.add(m); return m; };
  // The monkey faces -z.
  const monkey = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  monkey.add(body); body.add(head);
  put(body, sph, red, 0, -0.09, 0, [0.115, 0.125, 0.1]);
  put(body, sph, gold, 0, -0.165, 0, [0.118, 0.035, 0.103]);
  put(body, sph, fur, 0, -0.2, 0.005, [0.105, 0.07, 0.095]);
  put(body, new THREE.TorusGeometry(0.075, 0.03, 8, 20), gold, 0, 0.0, 0, 1, [Math.PI / 2, 0, 0]);
  head.position.set(0, 0.14, -0.01);
  put(head, sph, fur, 0, 0, 0, [0.165, 0.155, 0.155]);
  for (const s of [-1, 1]) {
    put(head, sph, fur, s * 0.17, 0.0, 0.01, [0.06, 0.07, 0.03]); put(head, sph, face, s * 0.175, 0, -0.012, [0.038, 0.047, 0.02]);
    put(head, sph, face, s * 0.052, 0.022, -0.098, [0.068, 0.07, 0.058]);
    put(head, sph, ink, s * 0.056, 0.028, -0.147, [0.024, 0.033, 0.014]); put(head, sph, white, s * 0.049, 0.04, -0.159, 0.008);
    put(head, sph, blush, s * 0.1, -0.025, -0.122, [0.022, 0.013, 0.012]);
  }
  put(head, sph, face, 0, -0.045, -0.11, [0.088, 0.058, 0.066]);
  put(head, sph, ink, 0, -0.02, -0.174, [0.016, 0.01, 0.008]);
  put(head, new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), ink, 0, -0.052, -0.17, 1, [0.15, 0, Math.PI]);
  put(head, new THREE.TorusGeometry(0.158, 0.015, 8, 32), gold, 0, 0.06, 0, [1, 0.96, 1], [Math.PI / 2 - 0.12, 0, 0]);
  put(head, sph, red, 0, 0.082, -0.156, [0.022, 0.022, 0.012]);
  put(head, new THREE.ConeGeometry(0.05, 0.11, 8), fur, 0, 0.17, 0.01, 1, [0.3, 0, 0]);
  // twin pheasant plumes
  const plumes = [-1, 1].map((s) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.05, 0.1, -0.06), V(s * 0.08, 0.18, -0.02), V(s * 0.12, 0.2, 0.1), V(s * 0.16, 0.1, 0.2)]), 14, 0.013, 6); return put(head, g, red, 0, 0, 0); });
  const limb = (x, y, len, w, mat, tip) => { const g = new THREE.Group(); g.position.set(x, y, 0); put(g, new THREE.CapsuleGeometry(w, len, 4, 10), mat, 0, -len / 2, 0); put(g, sph, tip, 0, -len - 0.01, -0.012, [w * 1.35, w * 1.1, w * 1.6]); body.add(g); return g; };
  const arms = [-1, 1].map((s) => limb(s * 0.115, -0.03, 0.12, 0.028, fur, face)), legs = [-1, 1].map((s) => limb(s * 0.06, -0.22, 0.09, 0.034, fur, face));
  const tail = new THREE.Mesh(new THREE.BufferGeometry(), fur); body.add(tail);
  fuse(monkey, new Set([...plumes, tail]));
  monkey.position.y = -0.04; monkey.scale.setScalar(1.26);
  root.add(monkey);

  const { shell, outer } = glassBall(time), mark = landingMark(); root.add(shell);

  let yaw = Math.PI, phase = 0, air = 0, cheer = 0;
  return {
    root, shell, mark,
    face(v) { yaw = v; },
    update(dt, t, game, pos, q, lean) {
      root.position.copy(pos);
      shell.quaternion.set(...q);
      const [vx, vy, vz] = game.ball.v, sp = Math.hypot(vx, vz);
      if (sp > 0.5) { const want = Math.atan2(-vx, -vz); let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * (1 - Math.exp(-dt * Math.min(12, sp * 1.8))); }
      const flying = game.ball.air > 0.18 || game.state === 'fall';
      air += ((flying ? 1 : 0) - air) * (1 - Math.exp(-dt * 10));
      cheer += ((game.state === 'goal' ? 1 : 0) - cheer) * (1 - Math.exp(-dt * 6));
      phase += dt * Math.min(26, 3.4 * sp);
      const run = Math.min(1, sp / 2.5) * (1 - air) * (1 - cheer), sw = Math.sin(phase) * run, big = 0.7 + Math.min(0.6, sp / 25);
      monkey.rotation.set(0, yaw, 0);
      body.rotation.x = -(0.12 + Math.min(0.35, sp * 0.025)) * run + Math.sin(t * 9) * 0.1 * air;
      body.rotation.z = Math.sin(phase) * 0.06 * run - lean * 0.35;
      body.position.y = Math.abs(Math.cos(phase)) * 0.03 * run + Math.abs(Math.sin(t * 7)) * 0.05 * cheer;
      legs[0].rotation.x = sw * big + air * Math.sin(t * 17) * 0.7; legs[1].rotation.x = -sw * big - air * Math.sin(t * 17) * 0.7;
      const up = Math.max(air, cheer) * 2.5;
      arms[0].rotation.set(-sw * big, 0, -0.28 - up - Math.sin(t * 19) * 0.3 * air); arms[1].rotation.set(sw * big, 0, 0.28 + up + Math.sin(t * 17) * 0.3 * air);
      head.rotation.set(-body.rotation.x * 0.7 + Math.sin(t * 1.6) * 0.04, Math.sin(t * 0.7) * 0.18 * (1 - run), lean * 0.3);
      plumes.forEach((p, i) => { p.rotation.x = -Math.min(0.5, sp * 0.03) + Math.sin(t * 5 + i) * 0.06; });
      tail.geometry.dispose();
      const wag = Math.sin(t * 3 + phase * 0.3) * 0.05;
      tail.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.2, 0.08), V(wag, -0.22, 0.17), V(wag * 2, -0.1, 0.24), V(wag, 0.0, 0.2), V(0, 0.02, 0.26)]), 12, 0.018, 6);
      outer.material.uniforms.boost.value = Math.max(0, Math.min(1, (Math.hypot(vx, vy, vz) - 13) / 9));
    },
  };
}

// The same monkey, seen as a spirit: the run you are trying to beat.
export function buildGhost(time, make = buildHero) {
  const h = make(time), k = { value: 0 };
  const mist = (shell) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: !shell, uniforms: { time, k, boost: { value: 0 } },
    vertexShader: 'varying vec3 n,w,o; void main(){ o=normalize(position); n=normalize(mat3(modelMatrix)*normal); vec4 p=bend(modelMatrix*vec4(position,1.)); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 n,w,o; uniform float time,k;
      void main(){ vec3 N=normalize(n), V=normalize(cameraPosition-w); float f=pow(1.-clamp(abs(dot(N,V)),0.,.9999),1.7), s=.5+.5*sin(w.y*16.-time*5.);
      vec3 c=mix(vec3(.16,.68,.62),vec3(.86,1.,.92),clamp(f*1.2+${shell ? '0.' : '.35*max(N.y,0.)'},0.,1.)); float a=${shell ? 'max(.07+f*.85,smoothstep(.06,.045,abs(o.y))*.7)' : '.62+.3*f'}*(.86+.14*s);
      gl_FragColor=vec4(pow(c,vec3(2.2)),a*k);
      #include <colorspace_fragment>
      }`,
  });
  const inner = mist(false), glass = mist(true), roll = new THREE.Quaternion(), turn = new THREE.Quaternion(), ax = V(0, 0, 0), at = V(0, 0, 0);
  h.root.traverse((o) => { if (o.isMesh) { const sh = o.parent === h.shell; o.material = sh ? glass : inner; o.castShadow = false; o.renderOrder = sh ? 2 : 1; } });
  h.shell.children[0].visible = false; h.root.visible = false;
  return {
    root: h.root,
    // Fades out when it would sit on top of the player.
    update(dt, t, pose, mine) {
      const far = pose && !pose.done ? Math.hypot(pose.p[0] - mine[0], pose.p[1] - mine[1], pose.p[2] - mine[2]) : 0;
      k.value += (Math.min(1, Math.max(0, (far - 0.7) / 1.6)) * 0.85 - k.value) * (1 - Math.exp(-dt * 9));
      h.root.visible = k.value > 0.01; if (!pose || !h.root.visible) return;
      const [x, , z] = pose.v, sp = Math.hypot(x, z);
      if (sp > 0.05) { roll.premultiply(turn.setFromAxisAngle(ax.set(z / sp, 0, -x / sp), (sp * dt) / BALL_R)); }
      h.update(dt, t, { ball: { v: pose.v, air: pose.v[1] < -7 ? 1 : 0 }, state: 'play' }, at.set(...pose.p), roll.toArray(), 0);
    },
  };
}

function peachGeometry(w = 28, h = 22, lw = 4, lh = 8) {
  const g = new THREE.SphereGeometry(0.3, w, h), p = g.attributes.position, col = [];
  const a = new THREE.Color('#ffd98a'), b = new THREE.Color('#ff6f61'), c = new THREE.Color('#ffb08a'), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ang = Math.atan2(z, x), h = y / 0.3, cleft = Math.exp(-((ang - 0.2) ** 2) * 16) * Math.sqrt(Math.max(0, 1 - Math.abs(h)));
    const r = 1 - 0.11 * cleft + 0.05 * (h < 0 ? h : 0);
    x *= r * 1.05; z *= r * 1.05;
    if (h > 0.6) y += (h - 0.6) ** 2 * 0.42; if (h < -0.75) y += (-0.75 - h) * 0.28;
    p.setXYZ(i, x, y, z);
    q.copy(a).lerp(c, Math.min(1, Math.max(0, h + 0.9))).lerp(b, Math.min(1, Math.max(0, h * 1.2 + 0.25 + 0.3 * Math.sin(ang * 2))));
    col.push(q.r, q.g, q.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const leaf = (s) => {
    const l = new THREE.PlaneGeometry(0.17, 0.42, lw, lh), w = l.attributes.position, cs = [], green = new THREE.Color(s > 0 ? '#2fae6f' : '#1f8f63');
    for (let i = 0; i < w.count; i++) { const v = (w.getY(i) + 0.21) / 0.42, x = w.getX(i) * Math.sin(Math.PI * Math.min(0.98, v + 0.05)) ** 0.8; w.setXYZ(i, x, Math.abs(x) * 0.5 - v * v * 0.13, v * 0.42); cs.push(green.r, green.g, green.b); }
    l.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); l.computeVertexNormals();
    return l.rotateX(-0.25).rotateY(s * 1.1 + 0.4).translate(0, -0.2, 0).rotateX(0).translate(0, 0.02, 0);
  };
  return mergeGeometries([g.toNonIndexed(), leaf(1).toNonIndexed(), leaf(-1).toNonIndexed()]);
}

export function buildPeaches(level, root) {
  const g = peachGeometry(), far = peachGeometry(12, 9, 2, 3), plain = [], gold = [];
  level.peaches.forEach((p, i) => (p.gold ? gold : plain).push({ ...p, i }));
  const A = [jewel(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, emissive: '#ff5a34', emissiveIntensity: 0.12 }), { k: 0.5, pane: 0.34, rim: 0.5 }), plain.length];
  const B = [jewel(new THREE.MeshStandardMaterial({ color: '#ffd25a', metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide, emissive: '#ff9a1a', emissiveIntensity: 0.75 }), { k: 0.8, metal: 0.8 }), gold.length];
  const [a, b] = [A, B].map(([mat, n]) => new Swarm(root, g, mat, n, { far, reach: 34 })), at = [0, 0, 0], q = [0, 0, 0, 1], size = level.peaches.map(() => 1);
  return {
    update(dt, t, got, ball) {
      for (const [swarm, list, base] of [[a, plain, 1.02], [b, gold, 1.55]]) {
        swarm.begin(ball);
        list.forEach(({ p, i }) => {
          if (Math.hypot(p[0] - ball[0], p[2] - ball[2]) > 170) { size[i] = got[i] ? 0 : 1; return; }
          size[i] += ((got[i] ? 0 : 1) - size[i]) * (1 - Math.exp(-dt * (got[i] ? 22 : 9)));
          const s = size[i] * base, half = (t * 1.9 + i * 0.6) / 2; if (s < 0.01) return;
          q[1] = Math.sin(half); q[3] = Math.cos(half); at[0] = p[0]; at[1] = p[1] + Math.sin(t * 2.4 + i * 0.7) * 0.07; at[2] = p[2]; swarm.put(at, q, s);
        });
        swarm.end();
      }
    },
  };
}
