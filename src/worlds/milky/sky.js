// Deep space as an illustrator of 1958 saw it: bands of flat ink with dots between them, a river of milk, starbursts, and a cow going over the moon.
import * as THREE from 'three';
import { steady } from '../../bend.js';
import { V, rand } from '../../kit.js';

// Four skies, from the ranch at dusk to sunrise at the mothership: overhead, middle, glow at eye level, underfoot, and the clouds.
const SKIES = [['#170b33', '#4a1c63', '#ff6f45', '#24104a', '#8f2f74'], ['#08112f', '#123a5e', '#2bb7a8', '#0d1c46', '#1c6a86'], ['#1a1450', '#4c3f9c', '#ffd9c4', '#1f1a5c', '#8d79cf'], ['#331350', '#b53168', '#ffb347', '#3c1650', '#ff7a52']];
const lin = (h) => { const n = parseInt(h.slice(1), 16); return V((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }; // as it looks on screen
const KEY = SKIES.map((s) => s.map(lin));

const NOISE = `float hh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float nn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 h3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
// How far a point is from the middle of its printer's dot, 0 to about 1.
float inkdot(vec2 q){ q=mat2(.7071,-.7071,.7071,.7071)*q; q=fract(q)-.5; return length(q)*1.45; }
`;

export function skyMaterial(time, key = KEY[0].map((c) => c.clone())) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { time, top: { value: key[0] }, mid: { value: key[1] }, low: { value: key[2] }, deep: { value: key[3] }, haze: { value: key[4] }, spill: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float time, spill; uniform vec3 top,mid,low,deep,haze; ${NOISE}
      vec3 stars(vec3 p, float n, float keep, float size, vec3 ink){ vec3 q=p*n, c=floor(q), r=h3(c); if(r.x>keep) return vec3(0.); vec3 at=normalize(c+.3+.4*h3(c+7.)), U=normalize(cross(at,vec3(.13,1.,.21))), W=cross(at,U); vec2 e=vec2(dot(p,U),dot(p,W))*n/size; float tw=.75+.25*sin(time*(1.+r.y*2.)+r.z*40.);
        e=abs(e)/tw; float s=sqrt(e.x)+sqrt(e.y); vec2 g=abs(mat2(.7071,-.7071,.7071,.7071)*e); float s2=sqrt(g.x)+sqrt(g.y); float k=max(1.-smoothstep(.92,1.,s),(1.-smoothstep(.55,.62,s2))*step(.45,r.y)); return ink*k; }
      void main(){ vec3 p=normalize(d); float h=p.y; vec2 ll=vec2(atan(p.x,p.z)*57.3,asin(clamp(h,-1.,1.))*57.3), cell=ll*vec2(max(.2,cos(ll.y/57.3)),1.)*.62; float ink=inkdot(cell);
        // flat bands, with dots carrying one colour into the next
        float t=h>-.12?clamp((h+.12)/.86,0.,1.):clamp((-.12-h)/.7,0.,1.); t=pow(t,.72); float q=t*7., b=(floor(q)+step(ink*.92+.04,fract(q)))/7.;
        vec3 far=h>-.12?top:deep, c=b<.42?mix(low,mid,b/.42):mix(mid,far,(b-.42)/.58);
        // clouds of gas, cut from paper
        vec3 w=p*2.1+vec3(0.,time*.004,0.); w+=.8*vec3(nn(w*1.3),nn(w*1.3+5.),nn(w*1.3+9.)); float g=nn(w*1.4)*.62+nn(w*3.1)*.38, e=smoothstep(.46,.72,g)*3.; e=(floor(e)+step(ink*.9+.05,fract(e)))/3.; c=mix(c,mix(haze,low,e*.45),e*.62);
        // the river of milk itself, wide and lazy, with a wavering bank
        vec3 ax=normalize(vec3(.35,.72,.6)); float m=dot(p,ax)+.16*(nn(p*3.4+2.)-.5)+.05*(nn(p*11.)-.5), wide=.085+.09*spill; float r=1.-smoothstep(wide*.9,wide,abs(m)); float core=1.-smoothstep(wide*.42,wide*.5,abs(m+.02));
        vec3 milk=mix(mix(haze,vec3(1.,.9,.8),.55),vec3(1.,.97,.92),core); c=mix(c,milk,r*(.34+.5*spill)*(ink<.55+.6*core?1.:.72)); c=mix(c,vec3(1.,.95,.86),(1.-smoothstep(.006,.009,abs(abs(m)-wide*1.22)))*.5*(.4+spill));
        float dim=1.-r*.7; c+=(stars(p,11.,.17,.3,vec3(1.,.93,.8))+stars(p,23.,.2,.26,vec3(1.,.8,.6))+stars(p,47.,.15,.24,vec3(.8,.95,1.)))*dim;
        gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

// A planet printed in four inks. kind: 0 stripes, 1 craters, 2 cowhide, 3 swirls.
export function planet(kind, a, b, c, dark, sun) {
  return new THREE.ShaderMaterial({
    uniforms: { sun: { value: sun }, a: { value: lin(a) }, b: { value: lin(b) }, c: { value: lin(c) }, dark: { value: lin(dark) } },
    vertexShader: 'varying vec3 n,o,v; void main(){ o=normalize(position); n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); v=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*bend(w); }',
    fragmentShader: `varying vec3 n,o,v; uniform vec3 sun,a,b,c,dark; ${NOISE}
      void main(){ vec3 N=normalize(n), k; float ink=inkdot(gl_FragCoord.xy/9.);
        ${[
    'float y=o.y*7.+.5*nn(o*vec3(3.,9.,3.)); float f=fract(y); k=mod(floor(y),2.)<.5?a:b; k=mix(k,c,step(.8,f)); vec2 s=vec2(atan(o.x,o.z)-.6,o.y*3.+.75); k=mix(k,c,1.-smoothstep(.3,.32,length(s*vec2(1.,1.3)))); k=mix(k,a,1.-smoothstep(.17,.19,length(s*vec2(1.,1.3))));',
    'k=mix(a,b,step(.55,nn(o*3.))); vec3 q=o*3.2, ce=floor(q); float m=9.; for(int i=0;i<8;i++){ vec3 g=floor(q-.5)+vec3(i&1,(i>>1)&1,i>>2); vec3 h=h3(g); m=min(m,length(q-g-.5-(h-.5)*.7)/(.22+.3*h.x)); } k=mix(k,c,1.-smoothstep(.95,1.,m)); k=mix(k,b,1.-smoothstep(.72,.78,m));',
    'float g=nn(o*2.6+3.)+.35*nn(o*6.); k=mix(a,b,smoothstep(.68,.7,g)); k=mix(k,c,smoothstep(.93,.96,abs(o.y)));',
    'float g=nn(vec3(o.x*2.,o.y*5.+1.6*nn(o*2.5),o.z*2.)); k=mix(a,b,step(.42,g)); k=mix(k,c,step(.62,g));',
  ][kind]}
        float l=dot(N,sun)*.5+.5; float lit=smoothstep(.36,.62,l)*2.; lit=(floor(lit)+step(ink*.9+.05,fract(lit)))/2.; vec3 z=mix(dark,k,clamp(lit+.12,0.,1.)); z=mix(z,vec3(1.,.95,.84),step(.86,1.-abs(dot(N,normalize(v))))*.35*step(.45,l));
        gl_FragColor=vec4(pow(z,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
}
function hoops(inks, inner = 1.35, outer = 2.2) { // rings round a planet
  const rgb = (h) => { const c = lin(h); return `vec3(${c.x.toFixed(3)},${c.y.toFixed(3)},${c.z.toFixed(3)})`; };
  return new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, vertexShader: 'varying float r; void main(){ r=length(position); gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*vec4(position,1.)); }',
    fragmentShader: `varying float r; void main(){ float k=(r-${inner.toFixed(2)})/${(outer - inner).toFixed(2)}, b=k*9., f=fract(b), i=floor(b); if(f>.86||(i==5.)) discard; vec3 c=mod(i,3.)<.5?${rgb(inks[0])}:mod(i,3.)<1.5?${rgb(inks[1])}:${rgb(inks[2])}; gl_FragColor=vec4(pow(c,vec3(2.2)),.94);
      #include <colorspace_fragment>
      }`,
  }));
}
// A leaping cow, as on the side of a milk carton.
export function cowShape() {
  const s = new THREE.Shape(); s.moveTo(-1.5, 0.5); s.bezierCurveTo(-1, 0.85, 0.3, 0.72, 0.95, 0.85); s.lineTo(1.2, 1.12); s.lineTo(1.28, 1.42); s.lineTo(1.45, 1.12); s.lineTo(1.72, 1.02); s.lineTo(2.12, 0.62); s.lineTo(2, 0.42); s.lineTo(1.55, 0.5); s.bezierCurveTo(1.3, 0.2, 1.2, 0, 1.1, -0.08);
  s.lineTo(1.9, -0.42); s.lineTo(1.85, -0.66); s.lineTo(0.86, -0.4); s.lineTo(0.5, -0.32); s.bezierCurveTo(0, -0.42, -0.3, -0.36, -0.55, -0.3); s.bezierCurveTo(-0.62, -0.52, -0.82, -0.55, -0.9, -0.3); s.lineTo(-1.4, -0.5); s.lineTo(-2.15, -0.98); s.lineTo(-2.3, -0.76); s.lineTo(-1.62, -0.14); s.bezierCurveTo(-1.75, 0.2, -1.7, 0.4, -1.5, 0.5); return s;
}

export function buildSky(scene, time, T) {
  const key = KEY[0].map((c) => c.clone()), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skyMaterial(time, key)), root = new THREE.Group(), sun = V(-0.55, 0.62, 0.45).normalize(); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome, root); // the root goes where the camera goes, so these are never any nearer
  const globe = new THREE.SphereGeometry(1, 48, 32), spin = [], put = (mat, dir, R, tilt = 0) => { const g = new THREE.Group(), m = new THREE.Mesh(globe, mat); g.position.copy(V(...dir).normalize().multiplyScalar(900)); g.scale.setScalar(R); g.rotation.z = tilt; g.add(m); root.add(g); spin.push(m); return g; };
  put(planet(0, '#ff8a4d', '#ffb95a', '#fff0d6', '#5a1c55', sun), [-0.9, 0.16, -0.72], 150, 0.42).add(hoops(['#ffd18a', '#e8688a', '#fff0d6']));
  put(planet(2, '#fff3dd', '#2a1636', '#ff9aaa', '#4a2560', sun), [0.95, 0.1, -0.35], 96, -0.3);
  put(planet(3, '#1fb7a6', '#7fdccb', '#fff0d6', '#0e2f5a', sun), [0.62, -0.42, -0.85], 120, 0.6).add(hoops(['#8fdfe6', '#fff0d6', '#ffb52e'], 1.5, 1.95));
  put(planet(1, '#e8688a', '#c94a78', '#ffb0a8', '#3a1246', sun), [-0.5, -0.5, -0.95], 74); put(planet(1, '#ffcf52', '#f0a52c', '#ffe89a', '#7a3a2a', sun), [0.2, 0.44, 0.95], 60); put(planet(0, '#8d79cf', '#b79fd6', '#fff0d6', '#251454', sun), [-0.95, -0.22, 0.6], 110, -0.7);
  // the moon the cow jumps over: a crescent, and three cows for ever in mid-leap
  const moon = put(planet(1, '#fff0d6', '#f3d9ae', '#e6bd84', '#57306e', V(-0.95, 0.25, -0.1).normalize()), [0.3, 0.5, -1], 88), leap = new THREE.Group(); moon.add(leap); const cow = new THREE.ShapeGeometry(cowShape(), 6), white = new THREE.MeshBasicMaterial({ color: '#fff6e6', side: THREE.DoubleSide }), herd = [0, 1, 2].map((i) => { const m = new THREE.Mesh(cow, white); m.scale.setScalar(0.2 - i * 0.03); leap.add(m); return { m, off: i * 0.62 }; });
  const flare = new THREE.Mesh(new THREE.PlaneGeometry(330, 330), new THREE.MeshBasicMaterial({ map: T.star, transparent: true, depthWrite: false, color: new THREE.Color(1.5, 1.1, 0.6) })); flare.position.copy(sun).multiplyScalar(1000); flare.lookAt(0, 0, 0); root.add(flare);
  steady(root);
  // stardust drifting past, always the same distance from the eye
  const n = 320, seed = new Float32Array(n * 3), size = new Float32Array(n), r = rand(41); for (let i = 0; i < n; i++) { seed.set([r(), r(), r()], i * 3); size[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time, eye: { value: V(0, 0, 0) }, map: { value: T.star } },
    vertexShader: 'attribute float size; uniform float time; uniform vec3 eye; varying float k; varying float s; void main(){ vec3 box=vec3(60.,34.,60.), q=position*box+vec3(time*(.3+size*.5),time*.12*(size-.5),time*.2); q=mod(q-eye+box*.5,box)-box*.5; float d=length(q); k=smoothstep(30.,20.,d)*smoothstep(2.,5.,d)*(.55+.45*sin(time*2.+size*40.)); s=size; vec4 m=viewMatrix*vec4(q+eye,1.); gl_PointSize=(70.+130.*size)/max(.1,-m.z); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform sampler2D map; varying float k,s; void main(){ float a=texture2D(map,gl_PointCoord).a*k; if(a<.02) discard; gl_FragColor=vec4(mix(vec3(1.,.85,.55),vec3(.75,1.,.98),s)*1.2,a); }',
  })); dust.frustumCulled = false; dust.renderOrder = 4; scene.add(dust);
  return {
    sun, root,
    hour(k) { const x = Math.min(2.999, Math.max(0, k * 3)), i = Math.floor(x), f = x - i; key.forEach((c, j) => c.copy(KEY[i][j]).lerp(KEY[i + 1][j], f)); dome.material.uniforms.spill.value = Math.max(0, 1 - Math.abs(k - 0.7) / 0.28); },
    haze: () => key,
    update(t, camera) { root.position.copy(camera.position); dust.material.uniforms.eye.value.copy(camera.position); spin.forEach((m, i) => { m.rotation.y = t * (0.02 + 0.008 * (i % 3)); }); leap.lookAt(camera.position); for (const { m, off } of herd) { const a = ((t * 0.11 + off) % 1.9) / 1.9, u = a * Math.PI; m.visible = a < 1; m.position.set(-1.75 * Math.cos(u), -0.15 + 1.62 * Math.sin(u), 1.05); m.rotation.z = 1.05 * Math.cos(u); } },
  };
}
