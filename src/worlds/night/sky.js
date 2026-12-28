// The whole night, from the last of the evening to the first of the morning: a sky with nobody in it to light it, the goddess who bends over it with the hours
// along her back, the dark water a long way down, and the desert that is only there at either end.
import * as THREE from 'three';
import { steady } from '../../bend.js';
import { V, rand } from '../../kit.js';
import { SUN, LAMPLIT, HASH } from './look.js';

const lin = (h) => { const n = parseInt(h.slice(1), 16); return V(((n >> 16) / 255) ** 2.2, (((n >> 8) & 255) / 255) ** 2.2, ((n & 255) / 255) ** 2.2); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v3 = () => ({ value: V(0, 0, 0) });
export const SKY = { skyTop: v3(), skyLow: v3(), stars: { value: 0 }, nut: { value: 0 }, under: { value: 0 }, hours: { value: 0 }, face: { value: 0 }, rise: { value: 0 }, nightTime: SUN.nightTime };
export const LAND = { y: -26, on: { value: 1 } }; // where the desert lies, and whether it is there at all just now
// How far through the night; haze, top of the sky, glow along the horizon; moonlight and how much; light from all round and how much; the ball's own colour, strength and reach; where the haze begins, how thick, and how it thickens below;
// stars, goddess, how far this is the painted sky of below, how bright gold is by itself, where the moonlight comes from (degrees up, and round), how far the morning has got.
const KEYS = [
  [0, '#8a5068', '#24306e', '#f08a4a', '#ffa066', 1.35, '#a08ac0', 1.05, '#ffb45c', 1.5, 18, 60, 0.0055, 0, 0.35, 0.35, 0, 0.12, 16, -28, 0], [0.05, '#6a4470', '#1a2560', '#d86a52', '#e08a78', 1.2, '#8478bc', 0.95, '#ffb45c', 1.9, 20, 55, 0.0065, 0, 0.6, 0.55, 0, 0.12, 20, -34, 0], [0.12, '#3c3466', '#101a4a', '#8c4a66', '#8a90d8', 0.9, '#5a5ea6', 0.8, '#ffb052', 2.5, 23, 44, 0.009, 0, 0.9, 0.8, 0, 0.12, 40, -50, 0], [0.166, '#232a58', '#0c1540', '#4a3a68', '#7888d8', 0.8, '#4c549c', 0.7, '#ffae50', 2.8, 24, 34, 0.012, 0, 1, 0.9, 0.1, 0.12, 52, -58, 0],
  [0.18, '#14142e', '#0a1138', '#1a2050', '#7480c8', 0.42, '#3c3f78', 0.52, '#ffac4c', 3.2, 25, 16, 0.026, 0.01, 1, 1, 1, 0.1, 62, -40, 0], [0.285, '#171232', '#0a1138', '#221d50', '#7480c8', 0.4, '#40386e', 0.5, '#ffac4c', 3.3, 26, 18, 0.022, 0.01, 1, 1, 1, 0.12, 62, -30, 0], [0.345, '#0f1a44', '#0b1544', '#1c3070', '#7c92e0', 0.5, '#3a4a8c', 0.56, '#ffb050', 3.2, 27, 26, 0.013, 0.016, 1, 1, 1, 0.12, 60, 20, 0],
  [0.41, '#0e2a48', '#0a1846', '#1f5a78', '#8cb4e8', 0.62, '#36608e', 0.62, '#ffb456', 3, 28, 26, 0.012, 0.02, 1, 1, 1, 0.14, 55, -30, 0], [0.49, '#0c241f', '#081a30', '#1c5040', '#84c8b0', 0.5, '#2c5a50', 0.6, '#ffb050', 3.1, 27, 22, 0.017, 0.03, 0.9, 0.9, 1, 0.12, 58, 20, 0], [0.555, '#15144a', '#0b0f40', '#3a2c80', '#8c90f0', 0.5, '#443f96', 0.55, '#ffb456', 2.9, 27, 30, 0.011, 0.012, 1, 1, 1, 0.3, 62, -20, 0],
  [0.61, '#32101a', '#160c30', '#8a2c18', '#e07860', 0.55, '#7a3036', 0.7, '#ffa040', 3, 26, 22, 0.017, 0.012, 0.6, 0.7, 1, 0.12, 60, 30, 0], [0.65, '#1a1240', '#0c1040', '#3a2a6c', '#a0a0f0', 0.45, '#443c84', 0.55, '#ffb456', 2.8, 26, 26, 0.014, 0.016, 1, 1, 1, 0.14, 60, 40, 0], [0.735, '#24123c', '#120e3c', '#5a2c6c', '#c090e0', 0.5, '#5c3c80', 0.62, '#ffb050', 3, 27, 26, 0.013, 0.014, 1, 1, 1, 0.14, 58, -30, 0], [0.8, '#0e2434', '#0a163c', '#1c4c5c', '#88c0d8', 0.5, '#365c70', 0.62, '#ffb052', 3, 27, 24, 0.015, 0.018, 1, 0.9, 1, 0.12, 58, 20, 0],
  [0.865, '#1c1430', '#0c1038', '#382450', '#a094d8', 0.4, '#4c4070', 0.52, '#ffae50', 3.2, 27, 18, 0.022, 0.012, 1, 0.8, 1, 0.12, 60, 0, 0], [0.905, '#122048', '#0c1748', '#2c4888', '#90a8e8', 0.5, '#44569a', 0.6, '#ffb050', 3.1, 27, 24, 0.015, 0.02, 1, 1, 1, 0.12, 55, 30, 0.02], [0.932, '#3a2a48', '#182458', '#8c5a6a', '#e8b090', 0.7, '#86709c', 0.75, '#ffb860', 2.6, 25, 34, 0.009, 0.004, 0.7, 0.9, 0.7, 0.14, 40, 10, 0.12],
  [0.9455, '#c8808c', '#3a5a9c', '#ffa468', '#ffc890', 1.3, '#c8a4b8', 1.1, '#ffcf7a', 1.3, 18, 70, 0.0048, 0, 0.25, 0.9, 0, 0.14, 18, 4, 0.3], [0.97, '#eaa27c', '#5a8cc4', '#ffc47a', '#ffd9a0', 1.55, '#e0bcae', 1.2, '#ffdc96', 1, 16, 80, 0.0042, 0, 0.08, 0.55, 0, 0.16, 20, 4, 0.62], [1.001, '#f6c890', '#6cb0dc', '#ffe09a', '#ffe8bc', 1.9, '#f0d8c0', 1.3, '#ffeab4', 0.8, 15, 90, 0.0038, 0, 0, 0.25, 0, 0.2, 24, 4, 1],
].map(([k, a, b, c, d, si, e, hi, f, ...n]) => ({ k, v: [a, b, c, d, e, f].map(lin), n: [si, hi, ...n] }));

function dome() {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...SUN, ...SKY },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 fogC, skyTop, skyLow; uniform float stars, under, rise, nightTime; uniform sampler2D grain; ${HASH}
      float five(vec2 p, float r){ float a=atan(p.x,p.y), k=6.28318/5.; a=mod(a+k*.5,k)-k*.5; float l=length(p); vec2 q=l*vec2(cos(a),abs(sin(a))); return dot(q-vec2(r,0.),normalize(vec2(.95,1.35)))-.0; }
      void main(){ vec3 p=normalize(d); float h=p.y, az=atan(p.x,-p.z), t=nightTime; vec4 g=texture2D(grain,vec2(az*.9,h*1.6)); float hh=h+(g.r-.5)*.05; float band=floor(max(hh,0.)*26.+.5)/26.; hh=mix(max(hh,0.),band,.55); // laid on in strokes, a band at a time
        vec3 c=mix(skyLow,skyTop,smoothstep(0.,mix(.42,.30,under),hh)); float ahead=exp(-pow(az*1.05,2.)); c=mix(c,fogC,exp(-max(h,0.)*mix(9.,15.,under))*(1.-.55*ahead*(1.-under))); c+=skyLow*ahead*exp(-abs(h)*6.)*(1.-under)*(.35+.5*rise);
        if(rise>.15&&rise<1.01){ float a=atan(p.x+.0,max(h+.09,.001)); float ray=smoothstep(.1,.5,sin(a*22.+t*.12))*smoothstep(-.02,.1,h)*exp(-h*2.6)*exp(-pow(az*.9,2.)); c+=vec3(1.,.72,.36)*ray*.20*smoothstep(.15,.6,rise); }
        if(stars>.01&&h>.02){ float R=mix(20.,17.,under), j=floor(h*R), y=(j+.5)/R, n=floor(mix(44.,40.,under)*sqrt(max(0.,1.-y*y))); float u=(az/6.28318+.5)*n+j*.5, i=floor(u), s=h2(vec2(mod(i,n),j)); vec2 o=vec2(fract(u)-.5,h*R-j-.5); o.x*=1.25; o-=(vec2(h1(s*91.),h1(s*57.))-.5)*mix(.5,.08,under); float r=mix(.10+.13*s*s,.21,under), on=mix(step(.42,s),1.,under); float k=smoothstep(.022,-.012,five(o,r))*on*(.62+.38*sin(t*(.7+s)+s*50.)); k*=smoothstep(.02,.14,h); c=mix(c,vec3(1.,.72,.24)*mix(1.15,.8,under),k*stars*mix(.95,.8,under)); }
        c*=.94+.12*g.r; gl_FragColor=vec4(max(c,0.),1.);
        #include <colorspace_fragment>
      }` });
}
// The goddess, painted on the sky ahead wherever you are heading. Twelve suns along her back: one for every hour that has gone.
function goddess(map) {
  const g = new THREE.PlaneGeometry(1, 1, 40, 1), p = g.attributes.position; const A = (35 * Math.PI) / 180, y0 = -0.045, y1 = 0.262; for (let i = 0; i < p.count; i++) { const a = p.getX(i) * 2 * A, y = y0 + (p.getY(i) + 0.5) * (y1 - y0); p.setXYZ(i, Math.sin(a), y, -Math.cos(a)); }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...SUN, ...SKY, map: { value: map } },
    vertexShader: 'uniform float face; varying vec2 u; void main(){ u=uv; float c=cos(face), s=sin(face); vec3 q=vec3(c*position.x+s*position.z,position.y,-s*position.x+c*position.z); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(q,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec2 u; uniform sampler2D map, grain; uniform vec3 fogC, skyTop, skyLow; uniform float nut, hours, nightTime, under;
      void main(){ vec4 c=texture2D(map,u); float gold=smoothstep(.55,.8,c.r-c.b)*smoothstep(.2,.4,c.g), a=c.a; vec3 q=mix(c.rgb*mix(vec3(.62,.62,.7),vec3(.30,.34,.52),under)+skyTop*.55+skyLow*.10,vec3(1.,.70,.24)*(.55+.12*sin(nightTime*1.3+u.x*40.)),gold);
        for(int i=0;i<12;i++){ float fi=float(i); vec2 at=vec2(.285+.0415*fi,.782-.0016*fi*0.+.012*sin(fi*.3+.6)); vec2 o=(u-at)*vec2(4.,1.); float r=length(o), on=smoothstep(fi-.05,fi+.35,hours-.5); float d1=smoothstep(.040,.034,r), ring=smoothstep(.008,.003,abs(r-.040)); q=mix(q,mix(vec3(.10,.14,.34),vec3(1.35,.78,.24)*(1.+.12*sin(nightTime*2.+fi)),on),d1); q=mix(q,vec3(.95,.62,.20),ring*.9); if(a>.5) q+=vec3(1.,.5,.12)*on*exp(-r*20.)*.5; }
        q=mix(q,fogC,smoothstep(.26,.02,u.y)*.85); a*=nut*(.72+.16*under)*smoothstep(.0,.16,u.y+.05); if(a<.01) discard; gl_FragColor=vec4(q,a);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = -9; return m;
}
// Water with nobody on it, a long way down, painted the way water is painted.
function deep() {
  return new THREE.ShaderMaterial({ uniforms: { ...SUN, ...SKY }, vertexShader: 'varying vec3 w; varying vec3 q; void main(){ vec4 p=modelMatrix*vec4(position,1.); q=p.xyz; p=bend(p); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w, q; ${LAMPLIT} uniform vec3 skyTop, skyLow; uniform float under; ${HASH}
      void main(){ float l=length(w-cameraPosition), t=nightTime; vec2 p=q.xz*.16; float z=abs(fract(p.x+.25*sin(t*.2+p.y*.3))-.5)*2.; float row=fract(p.y*1.4+z*.42+t*.05), line=smoothstep(.10,.03,abs(row-.5)); vec4 g=texture2D(grain,q.xz*.013); vec3 c=mix(skyTop*.8,skyLow*.55,g.g*.7); c+=skyLow*line*.55*(.3+.7*g.b); float o=distance(q.xz,ballAt.xz); c+=vec3(1.,.55,.18)*exp(-o*.055)*.24*(.35+.65*line); gl_FragColor=vec4(mix(fogC,c,exp(-max(l-30.,0.)*.0125)),1.);
        #include <colorspace_fragment>
      }` });
}
// What hangs in the air: dust that shows gold near the sun, and sparks where there is fire.
function motes(n = 380) {
  const r = rand(77), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => r())), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...SUN, ...SKY },
    vertexShader: `attribute vec4 at; uniform float nightTime, under, rise; uniform vec3 ballAt; varying vec2 u; varying vec4 k; void main(){ u=position.xy; vec3 B=vec3(30.,18.,30.); float t=nightTime; vec3 p=at.xyz*B; p+=vec3(sin(t*.23+at.w*40.),sin(t*.31+at.x*40.)*.7+t*.05,cos(t*.19+at.y*40.)); p=mod(p-cameraPosition,B)-B*.5; float l=length(p); vec4 m=vec4(mat3(viewMatrix)*p,1.); float near=exp(-distance(p+cameraPosition,ballAt)*.24); m.xy+=position.xy*(.011+.022*at.x*at.x); float a=smoothstep(1.2,3.,l)*(1.-smoothstep(10.,14.5,l))*(.4+.6*sin(t*(.6+at.y)+at.w*60.)); k=vec4(mix(vec3(.30,.42,.85)*(.35+.3*under),vec3(1.5,.92,.32),clamp(near*2.2,0.,1.)),a*(.35+1.2*near)); gl_Position=projectionMatrix*m; }`,
    fragmentShader: 'varying vec2 u; varying vec4 k; void main(){ float r=length(u); if(r>1.||k.a<=.01) discard; gl_FragColor=vec4(k.rgb*k.a*smoothstep(1.,.2,r),1.); }' })); m.frustumCulled = false; m.renderOrder = 4; return m;
}

export function buildSky(scene, time, stage, T) {
  SUN.nightTime.value = 0; const tick = (m) => { m.uniforms.nightTime = time; return m; }; for (const o of [SUN, SKY]) o.nightTime = time;
  const root = new THREE.Group(), sheet = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), tick(dome())), nut = goddess(T.nut), air = motes(); tick(nut.material); tick(air.material); sheet.frustumCulled = false; sheet.renderOrder = -10; root.add(sheet, nut, air); scene.add(steady(root));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 30, 30).rotateX(-Math.PI / 2), tick(deep())); water.frustumCulled = false; stage.add(water);
  const light = { moon: new THREE.Color(), hemi: new THREE.Color(), si: 1, hi: 1 }, moon = V(0, 1, 0), a = V(0, 0, 0), sunC = V(0, 0, 0); let base = 1;
  return {
    root, light, sun: moon, water,
    at(k) {
      let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].k < k) i++; const A = KEYS[i], B = KEYS[i + 1], u = clamp((k - A.k) / (B.k - A.k), 0, 1), c = (j) => a.copy(A.v[j]).lerp(B.v[j], u), n = A.n.map((v, j) => v + (B.n[j] - v) * u);
      SUN.fogC.value.copy(c(0)); SKY.skyTop.value.copy(c(1)); SKY.skyLow.value.copy(c(2)); c(3); light.moon.setRGB(a.x, a.y, a.z); c(4); light.hemi.setRGB(a.x, a.y, a.z); sunC.copy(c(5)); let el, az; [light.si, light.hi, base, SUN.sunR.value, SUN.fogD.value.x, SUN.fogD.value.y, SUN.fogD.value.z, SKY.stars.value, SKY.nut.value, SKY.under.value, SUN.inkG.value, el, az, SKY.rise.value] = n; SKY.hours.value = 12 * k;
      SUN.sunC.value.copy(sunC).multiplyScalar(base); el *= Math.PI / 180; az *= Math.PI / 180; moon.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    },
    // `glow` is how bright the ball is just now: it flares when it goes fast, and gutters when it falls.
    shine(glow) { SUN.sunC.value.copy(sunC).multiplyScalar(base * glow); },
    update(t, camera, ball, low) { water.position.set(Math.round(camera.position.x / 16) * 16, low, Math.round(camera.position.z / 16) * 16); const d = V(ball.x - camera.position.x, 0, ball.z - camera.position.z); if (d.lengthSq() > 0.5) { const want = Math.atan2(-d.x, -d.z), turn = Math.atan2(Math.sin(want - SKY.face.value), Math.cos(want - SKY.face.value)); SKY.face.value += Math.abs(turn) > 1.6 ? turn : turn * 0.035; } },
    dispose() { root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}
