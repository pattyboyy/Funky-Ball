// The water itself, from the sunny side to the bottom: its colour by depth, its surface from above and from below, shafts of
// light, far slopes, and all the small things that float in it.
import * as THREE from 'three';
import { steady } from '../../bend.js';
import { V, rand } from '../../kit.js';
import { SEA } from './course.js';
import { WATER, FOG, HASH, TRAIL } from './look.js';

const lin = (h) => { const n = parseInt(h.slice(1), 16); return V(((n >> 16) / 255) ** 2.2, (((n >> 8) & 255) / 255) ** 2.2, ((n & 255) / 255) ** 2.2); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// Height; water level with the eye, above, below; murk, dancing light, darkness; sunlight and its strength; light from all round and its strength.
const KEYS = [
  [-3, '#4fc4bb', '#c4f2dc', '#1b8296', 0.011, 1.15, 0, '#fff3d0', 2.9, '#e2f6ea', 1.35], [-16, '#2aa6ae', '#98e4d2', '#125f7e', 0.0125, 1, 0, '#f0fbe0', 2.7, '#c8f0e6', 1.28], [-38, '#1c7f9b', '#5cbcc4', '#0b3f62', 0.013, 0.55, 0.03, '#c4ece4', 1.9, '#9cd6e2', 1.08], [-62, '#145a86', '#2f8db0', '#082a4c', 0.0125, 0.22, 0.16, '#88c8e6', 1.1, '#6aa4d8', 0.85],
  [-95, '#0e3a6a', '#1c5f94', '#061a38', 0.012, 0.04, 0.42, '#6f9ed8', 0.75, '#5680cc', 0.75], [-131, '#0c2350', '#153c70', '#050f28', 0.0125, 0, 0.76, '#6c86d0', 0.55, '#5068b8', 0.66], [-150, '#0b1640', '#14245c', '#040920', 0.013, 0, 0.94, '#7480d8', 0.48, '#5a5cb4', 0.6], [-190, '#080d2c', '#121844', '#020412', 0.0135, 0, 1, '#8088e0', 0.45, '#5c58b0', 0.58],
].map(([y, a, b, c, ...r]) => ({ y, mid: lin(a), up: lin(b), low: lin(c), n: [r[0], r[1], r[2], r[4], r[6]], sun: new THREE.Color(r[3]), hemi: new THREE.Color(r[5]) }));
const AIR = { mid: lin('#d9ead2'), up: lin('#8fcad4'), low: lin('#6fc0b8'), murk: 0.0016 };
export const SUN = V(-0.42, 0.78, -0.46).normalize();

const LINES = 'float lines(float x, float w0){ float w=fwidth(x); float l=abs(fract(x)-.5)*2.; return smoothstep(1.-w0-w,1.-w0+w,l)*(1.-smoothstep(.5,1.2,w)); }\n';
export function skyMaterial() {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...WATER, sunAt: { value: SUN } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float seaTime, night, wet; uniform vec3 sunAt; ${FOG}${HASH}${LINES}
      void main(){ vec3 p=normalize(d); float h=p.y, az=atan(p.x,-p.z), t=seaTime; vec3 c=seaFog(p); vec3 ink=vec3(.012,.035,.05);
        if(wet<.5){ // a fine morning, ruled in ink
          float m=acos(clamp(dot(p,sunAt),-1.,1.)); vec3 s1=normalize(cross(vec3(0.,1.,0.),sunAt)), s2=cross(sunAt,s1); float ra=atan(dot(p,s1),dot(p,s2));
          c=mix(vec3(.95,.86,.6),vec3(.26,.57,.62),smoothstep(-.02,.62,h)); c+=vec3(.5,.36,.12)*exp(-m*3.2);
          float rays=lines(ra*12.73,.5)*smoothstep(.13,.17,m)*(1.-smoothstep(.3,.62,m+.09*step(.5,fract(ra*6.366)))); c=mix(c,vec3(1.,.8,.32),rays*.5); c=mix(c,vec3(1.25,1.02,.5),1.-smoothstep(.108,.112,m)); c=mix(c,ink,(1.-smoothstep(.0,.006,abs(m-.115)))*.8);
          c=mix(c,c*.72,lines(h*62.+.25*sin(az*3.+h*9.),.16+.2*smoothstep(0.,.7,h))*.55);
          for(int i=0;i<3;i++){ float fi=float(i), y0=.13+.12*fi, x=az*(2.1+.5*fi)+t*.006*(1.+fi)+fi*4.3, id=floor(x), f=fract(x)-.5, s=h1(id+fi*13.); if(s<.42) continue; float puff=.0; for(int k=0;k<5;k++){ float fk=float(k); vec2 o=vec2((fk-2.)*.13,.018*sin(fk*2.+s*9.)+.03*(1.-abs(fk-2.)*.35)); puff=max(puff,1.-length(vec2(f-o.x,(h-y0-o.y)*3.2))/(.1+.05*h1(fk+s*7.))); } puff*=step(y0-.004,h); if(puff>0.){ vec3 cl=mix(vec3(.95,.86,.68),vec3(1.05,1.02,.92),smoothstep(0.,.5,puff)); cl=mix(cl,cl*.55,lines((h*1.4+f*.12)*150.,.42)*(1.-smoothstep(.02,.075,h-y0))); cl=mix(ink*2.,cl,smoothstep(.0,.05,puff)); c=mix(c,cl,smoothstep(0.,.02,puff)); } }
        } else {
          float up=smoothstep(-.25,.95,h); // light coming down in shafts, and the far slopes of the mountain
          float r=n2(vec2(az*5.+t*.03,2.))*n2(vec2(az*13.-t*.05,7.)); c+=c*(1.-night)*r*up*2.2;
          for(int i=0;i<3;i++){ float fi=float(i), a=az*(1.6+fi*1.3)+fi*9.; float hh=(.16-.12*fi)+(.3-.05*fi)*(n2(vec2(a,fi*3.))-.5)+.05*(n2(vec2(a*5.,fi))-.5)-.14; float k=smoothstep(hh+.012,hh-.012,h); vec3 body=c*(.86-.11*fi); body*=1.-.22*(1.-night)*lines((h+az*.22)*(52.+12.*fi)+2.*n2(vec2(az*9.,h*9.)),.34)*smoothstep(hh-.42,hh,h); body+=vec3(.02,.1,.16)*night*lines((h-az*.16)*46.+3.*n2(vec2(az*7.,h*8.)),.1)*smoothstep(hh-.3,hh,h)*.5; c=mix(c,body,k*.85); }
          c*=1.-.1*(1.-night)*lines(h*46.+.6*sin(az*4.+t*.12)+.5*sin(az*9.),.34);
          if(night>.1){ // somebody out there is signalling
            vec2 g=vec2(az*17.,h*21.), id=floor(g), f=fract(g)-.5; float s=h2(id); if(s>.8){ vec2 o=f-(vec2(h2(id+3.),h2(id+7.))-.5)*.6; float b=pow(.5+.5*sin(t*(.4+s)+s*60.),6.); vec3 q=fract(s*77.)<.6?vec3(.1,.7,.9):fract(s*77.)<.85?vec3(.5,.25,1.):vec3(.9,.4,.3); c+=q*(exp(-dot(o,o)*160.)*1.1+exp(-dot(o,o)*22.)*.12)*b*night; } }
        }
        gl_FragColor=vec4(max(c,0.),1.);
        #include <colorspace_fragment>
      }` });
}

function surface() { // the top of the water: a page of waves from above, a bright moving ceiling from below
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...WATER, sunAt: { value: SUN } },
    vertexShader: 'uniform float seaTime; varying vec3 w; varying vec2 q; void main(){ vec4 p=modelMatrix*vec4(position,1.); q=p.xz; p.y+=.09*sin(q.x*.45+seaTime*1.3)+.08*sin(q.y*.6-seaTime*1.1+q.x*.2); p=bend(p); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; varying vec2 q; uniform float seaTime, wet; uniform vec3 sunAt; ${FOG}${HASH}${LINES}
      void main(){ vec3 to=w-cameraPosition; float l=length(to); vec3 d=to/l; float t=seaTime;
        float a=q.y*.55+1.3*n2(vec2(q.x*.18+t*.12,q.y*.12))+.45*sin(q.x*.5+t*.8), b=n2(q*.32+vec2(t*.2,-t*.13)); vec3 c; float k;
        if(wet<.5){ float g=1.-abs(d.y); c=mix(vec3(.10,.50,.50),vec3(.03,.27,.36),b); c=mix(c,vec3(.42,.78,.66),pow(g,5.)*.8); float ln=lines(a*1.15,.1+.16*b); c=mix(c,vec3(.01,.09,.13),ln*.62); float foam=lines(a*1.15+.16,.1)*smoothstep(.5,.75,b); c=mix(c,vec3(.95,1.,.9),foam*.8); vec3 rf=reflect(d,normalize(vec3(.12*(b-.5),1.,.12*(b-.5)))); c+=vec3(1.,.8,.45)*pow(max(dot(rf,sunAt),0.),60.)*1.2; c=mix(vec3(.80,.86,.66),c,exp(-l*.0045)); k=mix(.62,.97,smoothstep(3.,46.,l)); k=mix(k,1.,ln*.5); }
        else { float up=max(d.y,0.); float win=smoothstep(.62,.76,up+.07*(b-.5)); float n=lines(a*1.3+b*2.,.24); c=fogUp*(.75+.5*n); c=mix(c,vec3(1.15,1.2,.95),win*(.55+.45*n)); c=mix(seaFog(d),c,exp(-l*murk*1.1)); k=.94; }
        gl_FragColor=vec4(c,k);
        #include <colorspace_fragment>
      }` });
}

// Specks: bubbles near the top, drifting snow further down, living sparks at the bottom. They fill a box that goes along with the camera.
function motes(n = 420) {
  const r = rand(77), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => r())), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: WATER,
    vertexShader: `attribute vec4 at; uniform float seaTime, night, wet; varying vec2 u; varying vec2 k; void main(){ u=position.xy; vec3 B=vec3(44.,26.,44.); float bub=step(at.w,.24*(1.-night)); vec3 p=at.xyz*B; p.y+=seaTime*mix(-.25-.3*at.w,1.6+at.x,bub); p.x+=sin(seaTime*.5+at.w*40.)*.6; p.z+=cos(seaTime*.4+at.x*40.)*.6; p=mod(p-cameraPosition,B)-B*.5; float l=length(p); vec4 m=vec4(mat3(viewMatrix)*p,1.); float s=mix(.018+.03*at.w*at.w*4.,.05+.09*at.x,bub)*(1.+night*.7); k=vec2(bub,wet*smoothstep(1.2,4.,l)*(1.-smoothstep(13.,21.,l))*(.35+.65*sin(seaTime*(1.+at.x*2.)+at.y*50.)*night+.3*(1.-night))); m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }`,
    fragmentShader: 'varying vec2 u, k; uniform float night; void main(){ float r=length(u); if(r>1.||k.y<=0.) discard; float ring=smoothstep(.62,.8,r)*(1.-smoothstep(.88,1.,r))+.6*smoothstep(.25,.1,length(u-vec2(-.35,.4))); float dot1=exp(-r*r*4.); vec3 c=mix(vec3(.75,.95,.9)*.4,vec3(.15,.85,1.1),night); gl_FragColor=vec4(c*mix(dot1,ring*.9,k.x)*k.y,1.); }' })); m.frustumCulled = false; m.renderOrder = 4; return m;
}
function shafts(n = 9) { // light let down from the surface, standing about in the water
  const r = rand(31), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, 1, 6); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => r())), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...WATER, bright: { value: 1 } },
    vertexShader: `attribute vec4 at; uniform float seaTime; varying vec2 u; varying float k; void main(){ u=uv; vec3 B=vec3(90.,1.,90.); vec3 c=mod(at.xyz*B-vec3(cameraPosition.x,0.,cameraPosition.z),B)-B*.5; float l=length(c.xz); vec2 s=normalize(vec2(-c.z,c.x)); float wide=2.2+3.*at.w, y=(uv.y-.5)*64.; vec3 p=vec3(c.x+s.x*position.x*wide-y*.42,y,c.z+s.y*position.x*wide-y*.38); k=smoothstep(7.,20.,l)*(1.-smoothstep(30.,45.,l))*(.5+.5*sin(seaTime*.35+at.w*30.)); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.); }`,
    fragmentShader: 'varying vec2 u; varying float k; uniform float caust, seaTime, wet; uniform vec3 fogUp; void main(){ float x=abs(u.x-.5)*2.; float s=.6+.4*sin(u.x*24.+seaTime*.7); gl_FragColor=vec4(fogUp*.34*(1.-x*x)*s*k*caust*wet*smoothstep(0.,.25,u.y)*smoothstep(1.,.75,u.y),1.); }' })); m.frustumCulled = false; m.renderOrder = 3; return m;
}

export function buildSky(scene, time, stage) {
  WATER.seaTime = time; WATER.sunward.value.copy(SUN); const root = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skyMaterial()); dome.material.uniforms.seaTime = time; dome.frustumCulled = false; dome.renderOrder = -10; root.add(dome, motes(), shafts()); scene.add(steady(root));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(760, 760, 54, 54).rotateX(-Math.PI / 2), surface()); top.position.y = SEA; top.frustumCulled = false; top.renderOrder = 2; stage.add(top); const light = { sun: new THREE.Color(), hemi: new THREE.Color(), si: 1, hi: 1 };
  let next = 0, last = V(0, 0, 0);
  return {
    root, dome, top, sun: SUN, light,
    // Whatever the camera is in decides how everything looks.
    update(t, camera, bend) {
      const y = camera.position.y - (bend ?? 0), wet = y < SEA ? 1 : 0; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].y > y) i++; const a = KEYS[i], b = KEYS[i + 1], k = clamp((a.y - y) / (a.y - b.y), 0, 1), n = a.n.map((v, j) => v + (b.n[j] - v) * k);
      if (wet) { WATER.fogMid.value.copy(a.mid).lerp(b.mid, k); WATER.fogUp.value.copy(a.up).lerp(b.up, k); WATER.fogLow.value.copy(a.low).lerp(b.low, k); } else { WATER.fogMid.value.copy(AIR.mid); WATER.fogUp.value.copy(AIR.up); WATER.fogLow.value.copy(AIR.low); }
      WATER.murk.value = wet ? n[0] : AIR.murk; WATER.caust.value = wet ? n[1] : 0.5; WATER.night.value = wet ? n[2] : 0; WATER.wet.value = wet; light.sun.copy(a.sun).lerp(b.sun, k); light.hemi.copy(a.hemi).lerp(b.hemi, k); light.si = wet ? n[3] : 2.9; light.hi = wet ? n[4] : 1.2; top.position.x = Math.round(camera.position.x / 14) * 14; top.position.z = Math.round(camera.position.z / 14) * 14; top.visible = y > -75;
    },
    // Where the ball has been: the water remembers it for a few seconds, once it is dark enough to see.
    wake(p, dt) { const w = WATER.trail.value; for (const q of w) q.w = Math.max(0, q.w - dt * 0.24); if (p && last.distanceToSquared(p) > 0.8) { last.copy(p); const q = w[next++ % TRAIL]; q.set(p.x, p.y - 0.5, p.z, 1); } },
    still() { for (const q of WATER.trail.value) q.w = 0; }, dispose() { root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}
