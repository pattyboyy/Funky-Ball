// The painted world around the course: silk sky, sea of clouds, blue-green peaks, cranes, sky lanterns.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from './textures.js';
import { steady } from './bend.js';
import { Troupe } from './kit.js';

const NOISE = /* glsl */ `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
`;
export const SUN_DIR = new THREE.Vector3(0, 0.17, -1).normalize(); // the red disc, dead ahead down the course
const HAZE = new THREE.Color('#f6d49a');
// Shaders below write colours as they should look on screen, then convert to linear once at the end.
export const HAZE_RAW = HAZE.clone().convertLinearToSRGB();
// Dusk falls along the course: 0 is the golden evening at the start, 1 the moonlit night at the gate.
export const NIGHT = { value: 0 };
const DAY = HAZE_RAW.clone(), DARK = new THREE.Color(0.23, 0.31, 0.52), ROSE = new THREE.Color(0.86, 0.5, 0.5), MOON_DIR = new THREE.Vector3(0, -0.2, -1).normalize();

const rand = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

export function skyMaterial(time) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time, night: NIGHT, sun: { value: SUN_DIR.clone() }, moon: { value: MOON_DIR }, haze: { value: HAZE_RAW } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: /* glsl */ `
      varying vec3 d; uniform float time, night; uniform vec3 sun, moon, haze; ${NOISE}
      float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,r=b-a; return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.)); }
      float bands(float a,float h){ vec2 q=vec2(a*2.6+time*.004,h*17.); return fbm(q)+.25*noise(q*vec2(1.,.4)+9.); }
      void main(){
        vec3 n=normalize(d); float h=n.y;
        vec3 c=mix(vec3(1.,.74,.42),vec3(.98,.84,.55),smoothstep(-.05,.12,h));
        c=mix(c,vec3(.68,.83,.68),smoothstep(.1,.38,h));
        c=mix(c,vec3(.2,.5,.6),smoothstep(.32,.95,h));
        vec3 dark=mix(vec3(.2,.3,.52),vec3(.07,.15,.36),smoothstep(-.02,.3,h)); dark=mix(dark,vec3(.02,.05,.17),smoothstep(.25,.9,h));
        c=mix(c,dark,night); c+=vec3(.3,.02,.1)*4.*night*(1.-night)*smoothstep(.4,.0,h);
        float a=acos(clamp(dot(n,sun),-1.,1.));
        c+=vec3(1.,.42,.16)*.55*exp(-a*3.2)*(1.-night);
        vec3 disc=mix(vec3(1.35,.2,.09),vec3(1.5,.46,.16),smoothstep(-.12,.12,n.y-sun.y));
        c=mix(c,disc,1.-smoothstep(.142,.1445,a));
        float az=atan(n.x,-n.z);
        if(night>.02){
          float mo=acos(clamp(dot(n,moon),-1.,1.)); // the moon, with the rabbit's grey shadow on it
          c+=vec3(.5,.55,.62)*.75*night*exp(-mo*4.5);
          vec3 face=vec3(1.5,1.42,1.12)*(1.-.2*smoothstep(.45,.62,fbm(vec2(az*16.+3.,(n.y-moon.y)*18.+5.))));
          c=mix(c,face,1.-smoothstep(.15,.1525,mo));
          // stars, and the Dipper drawn as on the old star charts: gold dots joined by thin lines
          vec2 g=vec2(az*34.,h*36.), id=floor(g); float r=hash(id+7.), tw=.65+.35*sin(time*(1.+r*3.)+r*40.);
          float star=(1.-smoothstep(.04,.11+.08*r,length(fract(g)-.5-.3*(vec2(hash(id+3.),hash(id+5.))-.5))))*step(.72,r)*tw;
          float up=smoothstep(.02,.16,h)*smoothstep(.16,.24,mo)*night;
          c+=vec3(1.,.93,.7)*star*up;
          // (it hangs behind the start, where the victory pose looks)
          vec2 q=vec2(-atan(n.x,n.z),h); vec2 P[7]; P[0]=vec2(.3,.4); P[1]=vec2(.39,.39); P[2]=vec2(.46,.36); P[3]=vec2(.54,.335); P[4]=vec2(.555,.27); P[5]=vec2(.67,.265); P[6]=vec2(.68,.335);
          float ln=1., dt=1.; for(int i=0;i<7;i++){ dt=min(dt,length(q-P[i])); if(i<6) ln=min(ln,seg(q,P[i],P[i+1])); } ln=min(ln,seg(q,P[6],P[3]));
          c=mix(c,vec3(.95,.74,.32),(1.-smoothstep(.0008,.0018,ln))*.6*up); c=mix(c,vec3(1.5,1.2,.6),(1.-smoothstep(.005,.0072,dt))*up);
        }
        // long brushed bands of cloud, edged in gold
        // (the two ends of the painting are blended where they meet, behind the start)
        float join=smoothstep(2.3,3.14159,abs(az))*.5, f=bands(az,h);
        if(join>0.) f=mix(f,bands(az-sign(az)*6.28318,h),join);
        float m=smoothstep(.02,.1,h)*smoothstep(.62,.2,h);
        float edge=smoothstep(.665,.68,f), core=smoothstep(.685,.75,f);
        c=mix(c,mix(vec3(.95,.62,.24),vec3(.72,.6,.42),night),edge*m*.75);
        c=mix(c,mix(vec3(1.,.95,.82),vec3(.36,.45,.68),night),core*m*.9);
        c=mix(haze,c,smoothstep(-.045,.1,h)); // the sea of clouds and the sky melt into each other
        float weave=sin(gl_FragCoord.x*1.6)*sin(gl_FragCoord.y*1.6);
        c*=1.+.012*weave;
        gl_FragColor=vec4(c,1.);
        gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));
        #include <colorspace_fragment>
      }`,
  });
}

function cloudSea(time) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { time, night: NIGHT, eye: { value: new THREE.Vector3() }, haze: { value: HAZE_RAW } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */ `
      varying vec3 w; uniform float time, night; uniform vec3 eye, haze; ${NOISE}
      void main(){
        float dist=length(w.xz-eye.xz);
        vec2 p=w.xz*.014+vec2(time*.012,time*.005);
        vec2 warp=vec2(fbm(p+3.1),fbm(p+8.7+time*.008));
        float f=fbm(p*1.3+warp*1.9);
        // stepped tones with a gold contour between them, like layered paper
        float s=f*8.5, k=floor(s), e=fract(s), aa=fwidth(s);
        vec3 lo=mix(vec3(.42,.66,.7),vec3(.06,.13,.3),night), mid=mix(vec3(.96,.78,.6),vec3(.2,.29,.5),night), hi=mix(vec3(1.,.965,.87),vec3(.52,.62,.82),night);
        float t=clamp((k+smoothstep(.0,1.,e)*.55)/6.4,0.,1.);
        vec3 c=mix(lo,mid,smoothstep(.12,.5,t)); c=mix(c,hi,smoothstep(.48,.86,t));
        float line=(1.-smoothstep(.0,.055+aa,e))*(1.-smoothstep(90.,330.,dist));
        c=mix(c,mix(vec3(.93,.62,.22),vec3(.78,.64,.38),night),line*.75);
        c=mix(c,haze,smoothstep(120.,620.,dist));
        gl_FragColor=vec4(c,1.);
        gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), mat);
  m.position.y = -62;
  return m;
}

// Smooth 3D value noise on the CPU, for carving the peaks.
const h3 = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w);
}

function peaks(time, line, end) {
  const r = rand(4211), tops = [], pines = [], falls = { pos: [], uv: [], idx: [] }, clusters = [];
  let pos, hgt, low, idx, few, least;
  // Nearest point of the course, seen from above.
  const nearest = (x, z) => { let d = 1e9, q = line[0].p; for (let i = 0; i < line.length; i += 2) { const { p } = line[i], e = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (e < d) { d = e; q = p; } } return [Math.sqrt(d), q]; };
  // Karst towers: sheer walls that step in at ledges, under a rounded crown.
  const peak = (x, z, R, H, k, main) => {
    if (z < end[2] - 33) { const lane = 0.18 * (end[2] + 7 - z) + R * 1.1; if (Math.abs(x - end[0]) < lane) x = end[0] + (main && x < end[0] ? -lane : lane); } // leave the moon a clear view of the gate
    for (let k = 0; ; k++) { // stand clear of the course
      const [d, q] = nearest(x, z), room = R * 1.2 + 13; if (d >= room) break; if (k > 5) return;
      const l = Math.max(d, 0.1); x = q[0] + ((x - q[0]) / l) * (room + 2); z = q[2] + ((z - q[2]) / l) * (room + 2);
    }
    const by = nearest(x, z)[1][1], sunk = Math.min(1, Math.max(0, -by / 44)); // the course sinks toward the clouds, and the colours of the cliffs sink with it
    const seg = main ? 56 : 40, ring = main ? 40 : 28, base = pos.length / 3, bands = 3 + Math.floor(k % 3), lean = Math.sin(k * 3) * R * 0.55;
    const surf = (v, a, out = 0) => {
      const c = Math.cos(a), s = Math.sin(a), b = v * bands + k * 0.37, f = b - Math.floor(b);
      const step = (Math.floor(b) - Math.floor(k * 0.37) + Math.min(1, Math.max(0, (f - 0.02) / 0.2))) / bands;
      const crown = Math.sqrt(Math.max(0, 1 - Math.pow(v, 5)));
      const lump = noise3(c * 1.5 + k, v * 3.4 + k, s * 1.5) - 0.5, rib = Math.abs(noise3(c * 4.2 + k * 2, v * 1.7, s * 4.2) - 0.5) * 2;
      const rad = R * crown * (1.08 - 0.56 * step) * (1 + lump * 0.62 - (1 - rib) ** 3 * 0.17) + out;
      return [x + c * rad + lean * v * v, -72 + H * v, z + s * rad];
    };
    for (let i = 0; i <= ring; i++) for (let j = 0; j <= seg; j++) {
      const v = i / ring; pos.push(...surf(v, ((j % seg) / seg) * Math.PI * 2)); hgt.push(v + 0.24 * sunk * (1 - v)); low.push(by);
      if (i < ring && j < seg) { const q = base + i * (seg + 1) + j; idx.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); if (i % 2 + j % 2 === 0) { const w = 2 * (seg + 1); few.push(q, q + w, q + 2, q + 2, q + w, q + w + 2); } if (i % 4 + j % 4 === 0) { const w = 4 * (seg + 1); least.push(q, q + w, q + 4, q + 4, q + w, q + w + 4); } }
    }
    tops.push([x + lean, -72 + H, z, R]);
    // Pines cling to the crown and the ledges.
    const n = main ? 11 : 6;
    for (let i = 0; i < n; i++) {
      const v = i < n * 0.45 ? 0.94 + r() * 0.05 : (Math.floor(r() * bands) + 0.27 - (k * 0.37) % 1 + 1) / bands, a = r() * Math.PI * 2;
      if (v > 0.4 && v < 1) { const p = surf(v, a, -0.4); pines.push([...p, (0.09 + r() * 0.07) * R]); }
    }
    if (!main || r() < 0.45) return;
    // A waterfall from a high ledge, on the side that faces the course.
    const [, near] = nearest(x, z), A = Math.atan2(near[2] - z, near[0] - x) + (r() - 0.5) * 0.9, top = 0.72 + r() * 0.1, wide = 0.1 + r() * 0.05, q0 = falls.pos.length / 3;
    for (let i = 0; i <= 26; i++) for (let j = 0; j <= 4; j++) {
      const t = i / 26, v = top * (1 - t) + 0.12 * t, u = j / 4, p = surf(v, A + (u - 0.5) * 2 * wide * (1 + t * 0.35), 0.5 + 1.1 * Math.min(1, t * 6));
      falls.pos.push(...p); falls.uv.push(u, t);
      if (i < 26 && j < 4) { const q = q0 + i * 5 + j; falls.idx.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); }
    }
  };
  // Clusters placed clear of the course, taller toward the horizon.
  const spots = [[-62, -30, 1], [-78, -120, 1.2], [-58, -212, 1.15], [120, -20, 1], [128, -150, 1.25], [24, -282, 1.35], [124, -258, 1.5], [-140, -210, 1.7], [215, -90, 1.6], [-150, -20, 1.5],
    [70, 80, 1.2], [-60, 90, 1.3], [-36, -232, 0.8], [106, -205, 0.85], [235, -260, 2.1], [-120, -330, 2.2], [142, -390, 2.3], [-260, -110, 2.1], [190, 90, 1.8], [330, -190, 2.4], [-92, -440, 2.6], [200, -430, 2.6]];
  // Then more of them all the way along the rest of the course, near on both sides and grander behind.
  for (let i = line.findIndex((q) => q.s > 285), side = 1, k = 0; i < line.length + 60; i += 20, side = -side, k++) {
    const a = line[Math.min(i, line.length - 1)].p, b = line[Math.max(0, Math.min(i, line.length - 1) - 12)].p, l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, f = [(a[0] - b[0]) / l, (a[2] - b[2]) / l], past = Math.max(0, i - line.length + 1) * 3;
    const put = (d, s) => spots.push([a[0] + f[0] * past - f[1] * side * d, a[2] + f[1] * past + f[0] * side * d, s]);
    put(46 + r() * 34, 0.75 + r() * 0.5); if (k % 3 === 0) put(150 + r() * 90, 1.6 + r() * 0.8);
  }
  for (const [x, z, s] of spots) {
    pos = []; hgt = []; low = []; idx = []; few = []; least = []; clusters.push([pos, hgt, idx, low, few, least]);
    const n = 3 + (r() * 3 | 0);
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = i ? (13 + r() * 13) * s : 0, big = i ? 0.45 + r() * 0.4 : 1; peak(x + Math.cos(a) * d, z + Math.sin(a) * d, (12 + r() * 5) * s * (0.55 + big * 0.45), (72 + r() * 26) * s * big + 12, r() * 9, !i); }
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: { time, night: NIGHT, haze: { value: HAZE_RAW } },
    vertexShader: 'attribute float hgt,low; varying float v,l; varying vec3 n,w; void main(){ v=hgt; l=low; n=normalize(normal); w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `
      varying float v,l; varying vec3 n,w; uniform float time, night; uniform vec3 haze; ${NOISE}
      void main(){
        vec3 N=normalize(n), V=normalize(cameraPosition-w);
        float a=atan(N.z,N.x);
        float streak=fbm(vec2(a*7.+w.x*.12,w.y*.05+w.z*.02));
        float t=v+streak*.38-.19;
        vec3 ochre=vec3(.86,.6,.3), mal=vec3(.13,.55,.42), azu=vec3(.055,.24,.52);
        vec3 c=mix(ochre,mal,smoothstep(.22,.5,t)); c=mix(c,azu,smoothstep(.56,.8,t));
        float lit=dot(N,normalize(vec3(-.55,.6,.45)));
        c*=mix(.66,1.28,smoothstep(-.5,.9,lit));
        c*=.86+.28*smoothstep(.35,.7,streak);
        // Up close: strata, axe-cut brush strokes, and moss on every ledge.
        float dist=length(cameraPosition-w), close=1.-smoothstep(55.,190.,dist);
        if(close>.01){
          vec2 q=pow(abs(N.xz)+.001,vec2(4.)); q/=q.x+q.y;
          float cut=fbm(w.zy*vec2(.34,.11)+3.)*q.x+fbm(w.xy*vec2(.34,.11))*q.y, bed=fbm(vec2(w.y*.42+cut*2.6,cut*1.5));
          float fine=noise(w.zy*vec2(2.6,.7))*q.x+noise(w.xy*vec2(2.6,.7))*q.y;
          vec3 k=c*mix(.72,1.2,smoothstep(.28,.62,bed));
          k=mix(k,k*vec3(.34,.36,.46),(1.-smoothstep(.0,.035,abs(cut-.47)))*(.35+.65*fine));
          k=mix(k,k*vec3(.5,.52,.6),(1.-smoothstep(.0,.03,abs(bed-.5)))*.6*smoothstep(.3,.6,fine));
          float moss=smoothstep(.12,.5,N.y+(bed-.45)*.9+(fine-.5)*.25);
          k=mix(k,mix(vec3(.16,.6,.4),vec3(.42,.74,.36),fine)*mix(.75,1.15,smoothstep(-.3,.9,lit))*mix(vec3(1.),vec3(.34,.46,.74),night),moss*.85);
          c=mix(c,k,close);
        }
        c*=mix(vec3(1.),vec3(.34,.46,.74),night);
        // gold leaf on the outline and along the washes
        float rim=1.-abs(dot(N,V));
        float wash=abs(fract(t*4.2)-.5);
        c=mix(c,vec3(1.,.76,.3)*(1.-.3*night),smoothstep(.035,.0,wash)*.55);
        c=mix(c,mix(vec3(1.05,.8,.35),vec3(.74,.76,.72),night),smoothstep(.72,.93,rim)*.85);
        c=mix(c,haze,clamp(smoothstep(60.,640.,dist)*.86+smoothstep(560.,740.,dist)*.14,0.,1.));
        c=mix(mix(vec3(1.,.93,.8),vec3(.4,.5,.72),night),c,smoothstep(max(l-58.,-62.),max(l-22.,-53.)+7.*noise(w.xz*.05+time*.05),w.y));
        gl_FragColor=vec4(c,1.);
        gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));
        #include <colorspace_fragment>
      }`,
  });
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(falls.pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(falls.uv, 2)); fg.setIndex(falls.idx);
  const water = new THREE.Mesh(fg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time, night: NIGHT, haze: { value: HAZE_RAW } },
    vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; varying vec3 w; uniform float time, night; uniform vec3 haze; ${NOISE}
      void main(){ float s=noise(vec2(u.x*9.+w.x*.1,u.y*7.-time*1.1)), t=noise(vec2(u.x*22.,u.y*16.-time*2.)), e=abs(u.x-.5)*2.;
      float a=smoothstep(1.,.55,e+(1.-s)*.35)*smoothstep(0.,.03,u.y)*(1.-smoothstep(.72,1.,u.y)*.8);
      vec3 c=mix(vec3(.62,.86,.9),vec3(1.,1.,.97),smoothstep(.3,.7,s*.6+t*.4)); c=mix(c,vec3(1.,.82,.45),smoothstep(.62,.9,e)*.35); c*=mix(vec3(1.),vec3(.55,.66,.9),night);
      c=mix(c,haze,clamp(smoothstep(60.,640.,length(cameraPosition-w))*.8,0.,1.)); gl_FragColor=vec4(pow(c,vec3(2.2)),a*.94);
      #include <colorspace_fragment>
      }`,
  }));
  const group = new THREE.Group(); group.add(water); water.frustumCulled = false;
  // All the peaks go to the graphics card in one call, which still leaves out those not in sight. A quarter of the triangles will do from afar, and a sixteenth on the horizon.
  const slim = (g, ix) => { // only the points that these triangles use
    const to = new Map(), idx = ix.map((i) => to.get(i) ?? (to.set(i, to.size), to.size - 1)), o = new THREE.BufferGeometry();
    for (const k in g.attributes) { const { array, itemSize: n } = g.attributes[k], a = new Float32Array(to.size * n); for (const [i, j] of to) for (let c = 0; c < n; c++) a[j * n + c] = array[i * n + c]; o.setAttribute(k, new THREE.BufferAttribute(a, n)); }
    return o.setIndex(idx);
  };
  const made = clusters.filter(([p]) => p.length).map(([p, h, q, lo, fw, lw]) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('hgt', new THREE.Float32BufferAttribute(h, 1)); g.setAttribute('low', new THREE.Float32BufferAttribute(lo, 1)); g.setIndex(q); g.computeVertexNormals(); g.computeBoundingSphere();
    return { ball: g.boundingSphere, forms: [g, slim(g, fw), slim(g, lw)] };
  });
  const sum = (f) => made.reduce((n, m) => n + m.forms.reduce((k, g) => k + f(g), 0), 0), range = new THREE.BatchedMesh(made.length, sum((g) => g.attributes.position.count), sum((g) => g.index.count), mat), still = new THREE.Matrix4();
  const parts = made.map(({ ball, forms }) => { const ids = forms.map((g) => range.addGeometry(g)), id = range.addInstance(ids[2]); range.setMatrixAt(id, still); for (const g of forms) g.dispose(); let form = 2, seen = true; return { ball, show(k) { if ((k >= 0) !== seen) range.setVisibleAt(id, (seen = k >= 0)); if (seen && k !== form) range.setGeometryIdAt(id, ids[(form = k)]); } }; });
  range.frustumCulled = false; group.add(range);
  return { mesh: group, parts, tops, pines };
}

// Upturned-roof pavilions on a few summits.
const TOWER = {};
function pagoda(tiers) {
  const G = new THREE.Group(), walls = [], roofs = [], trim = [], { wall, roof, gold } = Object.assign(TOWER, TOWER.wall ? {} : { wall: new THREE.MeshStandardMaterial({ color: '#c8321f', roughness: 0.6 }), roof: new THREE.MeshStandardMaterial({ color: '#1c6f78', roughness: 0.45 }), gold: new THREE.MeshStandardMaterial({ color: PAL.gold, metalness: 0.9, roughness: 0.3 }) });
  for (let i = 0; i < tiers; i++) {
    const s = 1 - i * 0.17, y = i * 2.1;
    walls.push(new THREE.CylinderGeometry(1.5 * s, 1.55 * s, 1.5, 8).translate(0, y + 0.75, 0));
    const pts = [[0.5, 1.25], [1.3, 0.75], [2, 0.42], [2.75, 0.4], [2.8, 0.3], [1.4, 0.2]].map(([a, b]) => new THREE.Vector2(a * s, b));
    const f = new THREE.LatheGeometry(pts, 8), p = f.attributes.position;
    for (let k = 0; k < p.count; k++) { const R = Math.hypot(p.getX(k), p.getZ(k)), a = Math.atan2(p.getZ(k), p.getX(k)); p.setY(k, p.getY(k) + Math.max(0, R / s - 1.6) * 0.5 * Math.abs(Math.cos(a * 4))); }
    f.computeVertexNormals();
    roofs.push(f.translate(0, y + 1.3, 0)); trim.push(new THREE.TorusGeometry(1.52 * s, 0.07, 6, 8).rotateX(Math.PI / 2).translate(0, y + 0.1, 0));
  }
  trim.push(new THREE.ConeGeometry(0.16, 2, 8).translate(0, tiers * 2.1 + 1, 0)); for (const [list, m] of [[walls, wall], [roofs, roof], [trim, gold]]) G.add(new THREE.Mesh(mergeGeometries(list), m));
  return G;
}

function cranes() {
  const G = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.8, side: THREE.DoubleSide }), black = new THREE.MeshStandardMaterial({ color: '#232a33', side: THREE.DoubleSide }), red = new THREE.MeshStandardMaterial({ color: PAL.vermilion });
  const wing = (mat, pts) => { const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), mat); };
  const flock = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8).scale(1, 0.85, 2.6), white); b.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.3, 6).rotateX(Math.PI / 2), black); neck.position.set(0, 0.12, -1.3); b.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), red); head.position.set(0, 0.16, -2); b.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5, 5).rotateX(-Math.PI / 2), black); beak.position.set(0, 0.13, -2.35); b.add(beak);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 4).rotateX(Math.PI / 2), black); legs.position.set(0, 0, 1.2); b.add(legs);
    const wings = [-1, 1].map((s) => {
      const w = new THREE.Group();
      w.add(wing(white, [[0, -0.55], [s * 1.7, -0.45], [s * 2.5, 0.05], [s * 1.6, 0.42], [0, 0.6]]), wing(black, [[s * 1.6, 0.42], [s * 2.5, 0.05], [s * 3, 0.5], [s * 1.8, 0.75], [0, 0.95], [0, 0.6]]));
      b.add(w); return w;
    });
    b.scale.setScalar(1.25);
    flock.push({ b, wings, a: i });
  }
  const troupe = new Troupe(G, flock.map((q) => q.b));
  return {
    group: G,
    update(t, focus) {
      G.position.set(focus[0] - 28, focus[1], focus[2] + 96);
      flock.forEach(({ b, wings }, i) => {
        const side = i % 2 ? 1 : -1, row = Math.ceil(i / 2), a = t * 0.05 + 2.6 - row * 0.085, R = 72 + side * row * 6.2;
        b.position.set(28 + Math.cos(a) * R, 14 + Math.sin(t * 0.5 + i) * 0.8 + row, -96 + Math.sin(a) * R * 1.25);
        b.rotation.set(0, -a + Math.PI, 0.14);
        const f = Math.sin(t * 3.4 + i * 0.7);
        wings[0].rotation.z = -f * 0.5 - 0.1; wings[1].rotation.z = f * 0.5 + 0.1;
      });
      troupe.update();
    },
  };
}

function skyLanterns(time) {
  const r = rand(99), n = 90, g = new THREE.InstancedBufferGeometry();
  const base = new THREE.LatheGeometry([[0.001, 1.35], [0.5, 1.3], [0.78, 1], [0.8, 0.5], [0.58, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 12);
  g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.normal = base.attributes.normal;
  const off = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { let x, z; x = r() * 320; z = r() * 320; off.set([x, r() * 90, z, 0.7 + r() * 1.3], i * 4); }
  g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { time, night: NIGHT, haze: { value: HAZE_RAW } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 off; varying float h, k; varying vec3 n; uniform float time;
      void main(){ h=position.y; n=normalMatrix*normal; float y=mod(off.y+time*(.5+off.w*.3),90.)-50.;
      // a flight of lanterns that is always around you, parting where you pass
      vec2 q=mod(off.xz-cameraPosition.xz,320.)-160.; float away=length(q); q+=cameraPosition.xz;
      vec3 p=position*off.w+vec3(q.x+sin(time*.3+off.y)*1.5,y,q.y+cos(time*.23+off.y)*1.5);
      k=smoothstep(-50.,-38.,y)*(1.-smoothstep(30.,40.,y))*smoothstep(15.,24.,away)*(1.-smoothstep(140.,158.,away)); p=mix(vec3(q.x,y,q.y),p,k);
      vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; k=smoothstep(60.,420.,-mv.z); }`,
    fragmentShader: `varying float h,k; varying vec3 n; uniform vec3 haze; uniform float night;
      void main(){ vec3 c=mix(vec3(2.1,1.0,.32),vec3(1.05,.26,.1),smoothstep(0.,1.1,h)); c*=(.75+.35*abs(normalize(n).z))*(1.+.35*night); gl_FragColor=vec4(mix(c,haze,k*(1.-.45*night)),1.);
      gl_FragColor.rgb=pow(max(gl_FragColor.rgb,0.),vec3(2.2));
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  return m;
}

export function buildSky(scene, tex, time, level) {
  const line = level.line, course = line.filter((_, i) => i % 5 === 0).map((q) => q.p);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), skyMaterial(time));
  sky.frustumCulled = false; sky.renderOrder = -10;
  const sea = cloudSea(time), { mesh, parts, tops, pines } = peaks(time, line, level.end), birds = cranes(), lamps = skyLanterns(time);
  scene.add(sky, sea, mesh, birds.group, lamps);
  scene.fog = new THREE.Fog(HAZE.clone(), 70, 620);

  // Homes for the immortals on the steadiest summits.
  const homes = new THREE.Group(), all = new Map(); scene.add(homes);
  tops.filter(([, y, , R]) => y > 12 && y < 95 && R > 11).filter((_, i) => i < 9 || i % 4 === 0).slice(0, 22).forEach(([x, y, z, R], i) => { const p = pagoda(3 + (i % 3)); p.scale.setScalar(R * 0.12); p.position.set(x, y - R * 0.1, z); p.rotation.y = i; p.updateMatrixWorld(true); for (const o of p.children) { if (!all.has(o.material)) all.set(o.material, []); all.get(o.material).push(o.geometry.applyMatrix4(o.matrixWorld)); } });
  for (const [m, list] of all) homes.add(new THREE.Mesh(mergeGeometries(list), m)); // none of them ever moves, so they are one thing
  steady(homes); steady(birds.group);

  // Painted clouds drifting between the peaks.
  const r = rand(31), curls = [];
  const m0 = new THREE.MeshBasicMaterial({ map: tex.curl, transparent: true, depthWrite: false, fog: true }); m0.userData.steady = true;
  for (let i = 0; i < 96; i++) {
    let x, y, z, s, k = 0; // keep them well clear of the course, and low where they would hide the finish
    do {
      const a = r() * Math.PI * 2, R = 60 + r() * 200; s = 24 + r() * 36 + R * 0.12;
      const c = i < 34 ? [28, 0, -95] : line[Math.floor(line.length * (0.16 + 0.84 * r()))].p;
      x = c[0] + Math.cos(a) * R * 1.1; z = c[2] + Math.sin(a) * R * (i < 34 ? 1.35 : 1); y = -42 + r() * 34 + (R - 60) * 0.06;
      if (z < level.end[2] - 45 && Math.abs(x - level.end[0]) < 60) y = -54 - r() * 6;
    } while (k++ < 60 && course.some((p) => Math.hypot(p[0] - x, p[2] - z) < 34 + s * 0.6));
    curls.push({ p: new THREE.Vector3(x, y, z), s, x, v: 0.4 + r() * 0.8, k: r() * 6, d: 0 });
  }
  const puffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.5), m0, curls.length), at = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); puffs.frustumCulled = false; puffs.renderOrder = -1; scene.add(puffs);
  const warm = new THREE.Color('#ffffff'), cool = new THREE.Color(0.2, 0.28, 0.6), sunAt = sky.material.uniforms.sun.value;
  const beam = { dir: new THREE.Vector3(), color: [1, 1, 1], k: 0, tight: 9 };
  return {
    pines, beam,
    // Set the hour. The red sun sinks into the clouds, and then the moon climbs out of them.
    night(k) {
      NIGHT.value = k; const s = Math.min(1, k / 0.6), m = Math.max(0, (k - 0.5) / 0.5), e = m * m * (3 - 2 * m);
      sunAt.set(0, 0.17 - 0.42 * s, -1).normalize(); MOON_DIR.set(0.02, -0.2 + 0.315 * e, -1).normalize();
      const day = k < 0.5; beam.dir.copy(day ? sunAt : MOON_DIR); beam.color = day ? [1, 0.6, 0.3] : [0.55, 0.72, 1.1]; beam.k = day ? 1 - k * 1.8 : 0.2 * e;
      HAZE_RAW.copy(DAY).lerp(ROSE, Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.45).lerp(DARK, k * k * (3 - 2 * k)); scene.fog.color.copy(HAZE_RAW).convertSRGBToLinear();
      m0.color.copy(warm).lerp(cool, k);
    },
    update(t, camera, focus) {
      sea.position.x = camera.position.x; sea.position.z = camera.position.z; sea.material.uniforms.eye.value.copy(camera.position);
      sky.position.copy(camera.position);
      birds.update(t, focus);
      const eye = camera.position, far = (p, d) => Math.hypot(p.x - eye.x, p.z - eye.z) < d;
      for (const { ball: { center, radius }, show } of parts) show(!far(center, 790) ? -1 : far(center, 105 + Math.min(70, radius * 0.5)) ? 0 : far(center, 390) ? 1 : 2);
      let n = 0; for (const q of curls) { q.p.x = q.x + Math.sin(t * 0.03 * q.v + q.k) * 9; q.d = Math.hypot(q.p.x - eye.x, q.p.z - eye.z); } curls.sort((a, b) => b.d - a.d); // the farthest first, since one shows through another
      for (const q of curls) if (q.d < 480) puffs.setMatrixAt(n++, at.compose(q.p, turn.setFromAxisAngle(up, Math.atan2(eye.x - q.p.x, eye.z - q.p.z)), size.setScalar(q.s))); puffs.count = n; puffs.instanceMatrix.needsUpdate = true;
    },
  };
}
