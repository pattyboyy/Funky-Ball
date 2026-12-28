// A sky somebody embroidered: thousands of little crosses, a felt sea, knitted mountains, and a sun and a moon let down on strings.
import * as THREE from 'three';
import { steady } from '../../bend.js';
import { V, rand, Kit, Swarm, merge } from '../../kit.js';
import { fuzzy } from './look.js';

// Four skies from breakfast to the northern lights: overhead, middle, eye level, the sea, and the clouds.
const SKIES = [['#4aa3d6', '#8accea', '#e4f4f0', '#2f8fae', '#ffffff'], ['#3a93d0', '#7cc4e8', '#fbf3d8', '#2580ab', '#ffffff'], ['#6c63b5', '#f0909c', '#ffd592', '#3f6ba6', '#ffe3cf'], ['#121a48', '#2b3f86', '#6fb6c4', '#1b3f74', '#4a62a8']];
const lin = (h) => { const n = parseInt(h.slice(1), 16); return V((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }; // as it looks on screen
const KEY = SKIES.map((s) => s.map(lin));
const NOISE = `float h1(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float nn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;

export function skyMaterial(time, key = KEY[0].map((c) => c.clone())) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { time, top: { value: key[0] }, mid: { value: key[1] }, low: { value: key[2] }, puff: { value: key[4] }, night: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float time, night; uniform vec3 top,mid,low,puff; ${NOISE}
      const float N=84.;
      // The colour of one stitch, asked at its middle.
      vec3 floss(vec3 p, float r){ float h=p.y; float t=clamp(h*1.25+.04,0.,1.); t=(floor(t*11.+r*.9))/11.; vec3 c=t<.4?mix(low,mid,t/.4):mix(mid,top,(t-.4)/.6);
        float g=nn(p*vec3(3.,7.,3.)+vec3(time*.012,0.,0.))*.65+nn(p*vec3(8.,17.,8.)+3.)*.35; float cl=smoothstep(.52,.66,g+r*.07)*smoothstep(-.02,.1,h)*(1.-smoothstep(.45,.8,h)); c=mix(c,puff,cl*(.8-.45*night));
        if(night>.01){ float az=atan(p.x,p.z); for(int i=0;i<3;i++){ float f=float(i), y0=.17+.13*f+.07*sin(az*(2.+f)+time*(.09+.03*f)+f*2.1)+.03*sin(az*7.-time*.17+f); float k=(h-y0)/(.24+.05*f); if(k>0.&&k<1.){ float s=.55+.45*sin(az*(34.+f*9.)+time*(.5+.2*f)+4.*sin(az*3.)); float a=smoothstep(0.,.07,k)*pow(1.-k,1.4)*s*(.6+.4*sin(az*2.+f*1.7+time*.13)); vec3 q=k<.34?vec3(.36,1.,.68):k<.62?vec3(.24,.78,.92):vec3(.86,.42,.86); c=mix(c,q,clamp(a*night*1.15,0.,.95)); } } }
        return c; }
      void main(){ vec3 p=normalize(d), a=abs(p), u, v, w; if(a.y>a.x&&a.y>a.z){ w=vec3(0.,sign(p.y),0.); u=vec3(1.,0.,0.); v=vec3(0.,0.,1.); } else if(a.x>a.z){ w=vec3(sign(p.x),0.,0.); u=vec3(0.,0.,1.); v=vec3(0.,1.,0.); } else { w=vec3(0.,0.,sign(p.z)); u=vec3(1.,0.,0.); v=vec3(0.,1.,0.); }
        vec2 q=atan(vec2(dot(p,u),dot(p,v))/dot(p,w))*1.27324, g=(q*.5+.5)*N, cell=floor(g), f=g-cell; vec2 m=tan((((cell+.5)/N)*2.-1.)/1.27324); vec3 at=normalize(w+u*m.x+v*m.y); float r=h1(vec3(cell,dot(w,vec3(1.,3.,5.))+7.));
        vec3 c=floss(at,r); float px=length(fwidth(p))*N*.64+.0001;
        // stars, five stitches each
        if(night>.01&&at.y>.05){ vec2 sc=floor(cell/9.), sm=floor(vec2(h1(vec3(sc,dot(w,vec3(2.,5.,3.)))),h1(vec3(sc,dot(w,vec3(4.,1.,6.))+9.)))*7.)+1., sd=abs(cell-sc*9.-sm); if(h1(vec3(sc,11.+w.x*3.+w.z))>.45){ float tw=.6+.4*sin(time*1.7+sc.x*3.+sc.y*5.); if(sd.x+sd.y<.5) c=mix(c,vec3(1.,.97,.84),night); else if(sd.x+sd.y<1.5) c=mix(c,vec3(1.,.9,.6),night*tw*.75); } }
        // two strokes of thread crossing, the second lying over the first, on a cloth with holes at the corners
        float d1=abs(f.x-f.y)*.707, d2=abs(f.x+f.y-1.)*.707, e=length(f-.5), W=.225, k=1.-smoothstep(.56,.62,e); float s1=(1.-smoothstep(W-px,W+px,d1))*k, s2=(1.-smoothstep(W-px,W+px,d2))*k;
        vec3 cloth=c*.9; cloth=mix(cloth,c*.76,(1.-smoothstep(.1-px*.5,.16+px*.5,length(fract(g+.5)-.5)))*.8); float sh=smoothstep(W+.12,W,d2)*k;
        vec3 z=mix(cloth,c*(.93+.13*(1.-d1/W)),s1); z=mix(z,z*.84,sh*(1.-s2)); z=mix(z,c*(1.+.15*(1.-d2/W))+.012,s2); z=mix(z,c*.965,smoothstep(.35,.8,px));
        gl_FragColor=vec4(pow(max(z,0.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

// Row upon row of felt waves, each tucked behind the next, rocking the way they do in a toy theatre.
function seaMaterial(time, key) {
  return new THREE.ShaderMaterial({
    uniforms: { time, sea: { value: key[3] }, low: { value: key[2] }, mid: { value: key[1] }, night: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float time, night; uniform vec3 sea,low,mid; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 p=w.xz/22.; float far=length(w-cameraPosition), px=max(length(dFdx(p)),length(dFdy(p))); float k0=ceil(2.*p.y-1.), dd=9., front=9.; vec2 at=vec2(0.); float kk=k0; bool hit=false;
        for(int i=0;i<4;i++){ float k=k0+float(i); float x=p.x+.5*mod(k,2.)+.07*sin(time*.7+k*1.9); vec2 c=vec2(floor(x)+.5,k*.5); vec2 e=vec2(x-c.x,p.y-c.y); float l=length(e); if(l<.5){ if(!hit){ hit=true; dd=l; kk=k; at=e; } } else if(!hit) front=min(front,l-.5); }
        float t=mod(kk,3.); vec3 c=t<.5?sea:t<1.5?sea*1.13+.02:sea*.86; c*=.94+.12*hh(floor(w.xz*3.)); float ang=atan(at.y,at.x);
        float rim=smoothstep(.5,.485,dd)*smoothstep(.455,.47,dd), st=smoothstep(.028,.02,abs(dd-.41))*step(.35,fract(ang*7.)), st2=smoothstep(.02,.012,abs(dd-.27))*step(.4,fract(ang*4.5));
        c=mix(c,mix(c,vec3(1.,.98,.92),.55),max(max(rim*.8,st),st2*.6)*(1.-smoothstep(.02,.09,px))); c*=.74+.26*smoothstep(0.,.16,front); 
        c=mix(c,sea*.97,smoothstep(.07,.32,px)); c=mix(c,mix(low,mid,.35),smoothstep(260.,1250.,far)*.92); gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

const still = (m, o) => { const c = m.clone(); Object.assign(c, o); c.userData = { steady: true }; return fuzzy(c); };
const BIG = new THREE.SphereGeometry(1, 32, 20);

// A felt face on a string: the sun has rays, the moon a nightcap.
function face(M, night) {
  const g = new THREE.Group(), K = new Kit(), disc = (mat, r, z, x = 0, y = 0, sx = 1) => K.put(mat, BIG, x, y, z, 0, 0, 0, [r * sx, r, r * 0.16]);
  const body = night ? 'cream' : 'mustard', ink = 'coal';
  if (!night) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; K.put(i % 2 ? 'orange' : 'mustard', new THREE.ConeGeometry(0.2, 0.62, 4), 1.36 * Math.cos(a), 1.36 * Math.sin(a), 0, 0, 0, a - Math.PI / 2, [1, 1, 0.3]); }
  disc(body, 1.04, 0); K.put('stitch', new THREE.TorusGeometry(1.01, 0.05, 6, 60), 0, 0, 0.02);
  for (const k of [-1, 1]) { disc('pink', 0.16, 0.13, k * 0.55, -0.12); K.put(ink, new THREE.TorusGeometry(0.13, 0.032, 6, 14, Math.PI), k * 0.34, night ? 0.12 : 0.1, 0.17, 0, 0, night ? Math.PI : 0); } K.put(ink, new THREE.TorusGeometry(0.2, 0.034, 6, 18, Math.PI), 0, -0.2, 0.17, 0, 0, Math.PI);
  if (night) { K.put('teal', new THREE.ConeGeometry(0.72, 1.15, 20), 0.2, 1.05, 0, 0, 0, -0.35, [1, 1, 0.35]); K.put('hem', new THREE.TorusGeometry(0.62, 0.1, 8, 30), 0.03, 0.66, 0.02, 1.35, 0.12, -0.2, [1, 0.45, 1]); K.put('red', BIG, 0.62, 1.56, 0, 0, 0, 0, 0.16); }
  K.put('string', new THREE.CylinderGeometry(0.012, 0.012, 9, 5), 0, 5.4, 0); const mats = new Proxy({}, { get: (_, k) => still(M[k], { emissive: new THREE.Color(night ? '#8f9fd0' : '#ffb84a'), emissiveIntensity: night ? 0.35 : 0.42, fog: false }) }); K.build(g, mats, false); return g;
}

export function buildSky(scene, time, M, level) {
  const key = KEY[0].map((c) => c.clone()), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skyMaterial(time, key)), root = new THREE.Group(), sun = V(-0.55, 0.62, 0.45).normalize(), depth = Math.min(...level.line.map((q) => q.p[1])) - 34; dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome, root);
  const haze = new THREE.Fog('#ffffff', 120, 2100); scene.fog = haze;
  const sea = new THREE.Mesh(new THREE.RingGeometry(1, 1500, 72, 1).rotateX(-Math.PI / 2), seaMaterial(time, key)); sea.frustumCulled = false; sea.renderOrder = -9; root.add(sea);
  // mountains all the way round, each knitted from its own pattern, with a cotton-wool top
  const r = rand(29), K = new Kit(), wavy = (g, top = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), y = p.getY(i); const k = 1 + 0.12 * Math.sin(a * 3 + top) + 0.07 * Math.sin(a * 5 + y * 4); p.setX(i, x * k); p.setZ(i, z * k); if (top && y < -0.45) p.setY(i, y + 0.12 * Math.sin(a * 6)); } g.computeVertexNormals(); return g; }, uvs = (g, u, v) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * u, t.getY(i) * v); return g; };
  const N = 26; for (let i = 0; i < N; i++) { const a = (i / N) * 6.283 + (r() - 0.5) * 0.16, d = i % 2 ? 720 : 900, h = (i % 2 ? 130 : 230) * (0.75 + r() * 0.6), w = h * (0.95 + r() * 0.35), x = d * Math.sin(a), z = -d * Math.cos(a), t = r() * 6;
    K.put(['knit', 'knitB', 'cardi', 'knitB', 'knit'][i % 5], uvs(wavy(new THREE.ConeGeometry(1, 1, 22, 5)), 4, 1.6), x, h / 2 - 8, z, 0, t, 0, [w, h, w]); K.put('fur', wavy(new THREE.ConeGeometry(0.37, 0.36, 22, 4), 1), x, h * 0.83 - 8, z, 0, t, 0, [w, h, w]); }
  const peaks = new THREE.Group(), PM = {}; for (const k of ['knit', 'knitB', 'cardi', 'fur']) PM[k] = still(M[k]); K.build(peaks, PM, false); root.add(peaks);
  // the sun and the moon change places while you are busy with the scissors
  const day = face(M, false), night = face(M, true), hang = (g, dir, R) => { g.scale.setScalar(R); g.userData.dir = V(...dir).normalize(); root.add(g); }; hang(day, [-0.62, 0, 0.5], 92); hang(night, [0.34, 0, -0.95], 82);
  steady(root);
  // cotton-wool clouds, on strings like everything else up here
  const puff = (w, h) => merge([[0, 0, 0, 1.5, 1.05, 1.1], [1.5, -0.2, 0.1, 1.05, 0.75, 0.85], [-1.5, -0.25, 0, 1.1, 0.72, 0.85], [0.7, 0.5, -0.2, 1, 0.85, 0.8], [-0.75, 0.42, 0.2, 0.95, 0.8, 0.8], [2.4, -0.4, 0, 0.55, 0.42, 0.5]].map(([x, y, z, a, b, c]) => new THREE.SphereGeometry(1, w, h).scale(a, b, c).translate(x, y, z))), clouds = new Swarm(scene, puff(14, 10), fuzzy(M.fur.clone()), 80, { cast: false, far: puff(9, 6), reach: 75 }), wires = new Swarm(scene, new THREE.CylinderGeometry(0.035, 0.035, 60, 5).translate(0, 30, 0), M.string, 80, { cast: false }), spots = [], L = level.line, clear = (p, d) => L.every((q, i) => i % 3 || Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) > d);
  for (let i = 6; i < L.length; i += Math.round(L.length / 150)) { const q = L[i].p, a = r() * 6.283, d = 26 + r() * 34, s = 1.6 + r() * r() * 5, p = [q[0] + d * Math.cos(a), q[1] - 9 + r() * 30, q[2] + d * Math.sin(a)]; if (clear(p, 13 + s * 2.6) && spots.every((o) => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) > 16)) spots.push({ p, s, q: [0, Math.sin(a / 2), 0, Math.cos(a / 2)], w: r() * 6 }); }
  // crocheted snowflakes, always the same distance from the eye
  const n = 420, seed = new Float32Array(n * 3), size = new Float32Array(n); for (let i = 0; i < n; i++) { seed.set([r(), r(), r()], i * 3); size[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const snow = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time, eye: { value: V(0, 0, 0) }, map: { value: M.T.flake } },
    vertexShader: 'attribute float size; uniform float time; uniform vec3 eye; varying float k, a; void main(){ vec3 box=vec3(56.,34.,56.), q=position*box+vec3(sin(time*.5+size*30.)*1.4+time*.5,-time*(.9+size*.8),cos(time*.4+size*20.)*1.4); q=mod(q-eye+box*.5,box)-box*.5; float d=length(q); k=smoothstep(28.,19.,d)*smoothstep(2.,5.,d); a=time*(size-.5)*1.6+size*9.; vec4 m=viewMatrix*vec4(q+eye,1.); gl_PointSize=(110.+190.*size)/max(.1,-m.z); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform sampler2D map; varying float k, a; void main(){ vec2 p=gl_PointCoord-.5; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p*1.3+.5; if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) discard; float z=texture2D(map,p).a*k; if(z<.03) discard; gl_FragColor=vec4(vec3(1.),z*.92); }',
  })); snow.frustumCulled = false; snow.renderOrder = 4; scene.add(snow);
  const low = new THREE.Color(); let dusk = 0; const swing = (g, up, t, w) => { const { dir } = g.userData, R = 1000; g.visible = up > -0.35; g.position.set(dir.x * R, up * R, dir.z * R); g.lookAt(root.position); g.rotation.z += Math.sin(t * w) * 0.05; };
  return {
    sun, root, sea, haze, beam: { dir: night.position, color: [0.7, 0.8, 1.1], k: 0.6 },
    hour(k) { const x = Math.min(2.999, Math.max(0, k * 3)), i = Math.floor(x), f = x - i; key.forEach((c, j) => c.copy(KEY[i][j]).lerp(KEY[i + 1][j], f)); dusk = k; const n = Math.min(1, Math.max(0, (k - 0.68) / 0.24)); dome.material.uniforms.night.value = n; const c = low.setRGB(key[2].x * 0.6 + key[1].x * 0.4, key[2].y * 0.6 + key[1].y * 0.4, key[2].z * 0.6 + key[1].z * 0.4, THREE.SRGBColorSpace); haze.color.copy(c); },
    update(t, camera) {
      const e = camera.position; root.position.set(e.x, depth, e.z); snow.material.uniforms.eye.value.copy(e); const s = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      const h = (e.y - depth) / 1000; swing(day, h + 0.5 - 0.95 * s((dusk - 0.5) / 0.2), t, 0.5); swing(night, h + 0.46 + 0.9 * (1 - s((dusk - 0.62) / 0.16)), t, 0.4);
      clouds.begin([e.x, e.y, e.z]); wires.begin(); for (const q of spots) { if (Math.hypot(q.p[0] - e.x, q.p[2] - e.z) > 240) continue; const y = q.p[1] + Math.sin(t * 0.5 + q.w) * 0.5, p = [q.p[0], y, q.p[2]]; clouds.put(p, q.q, q.s); wires.put(p, q.q, 1); } clouds.end(); wires.end();
    },
    dispose() { scene.fog = null; },
  };
}
