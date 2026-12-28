// The sheet of paper the garden is painted on: a sky washed in wet, clouds left bare, a day that goes by from dew to dusk, one good
// shower with a rainbow after it, and far down below, more garden.
import * as THREE from 'three';
import { steady } from '../../bend.js';
import { V, rand } from '../../kit.js';
import { PAGE, SHEET, HASH } from './look.js';

const lin = (h) => { const n = parseInt(h.slice(1), 16); return V(((n >> 16) / 255) ** 2.2, (((n >> 8) & 255) / 255) ** 2.2, ((n & 255) / 255) ** 2.2); }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const GROUND = -40;
export const SKY = { skyTop: { value: V(0, 0, 0) }, skyLow: { value: V(0, 0, 0) }, warm: { value: V(1, 0.7, 0.3) }, sunAt: { value: V(0, 1, 0) }, cloud: { value: 0.4 }, bow: { value: 0 } };
// How far through the day; paper, shadow glaze, top and bottom of the sky; sunlight and its strength; light from all round and its strength; dusk, damp, cloud, rainbow; where the sun stands (degrees up, and round).
const KEYS = [
  [0, '#f6e6d8', '#8f8cc4', '#8fbcd8', '#f6c4ae', '#ffd8ae', 2.2, '#f6e8ec', 1.12, 0, 0, 0.35, 0, 20, -62], [0.08, '#f7efdc', '#8a90c4', '#6cb0da', '#f4e6c6', '#ffeec8', 2.7, '#f2f0ea', 1.2, 0, 0, 0.4, 0, 38, -48], [0.27, '#f8f3e4', '#8792c6', '#4a9cd2', '#d6e9ea', '#fffae6', 3, '#eef4f2', 1.3, 0, 0, 0.42, 0, 60, -20], [0.44, '#f4efe2', '#8a92bc', '#6c9cc0', '#e2e2d4', '#fff6e0', 2.6, '#e8eef0', 1.28, 0, 0, 0.62, 0, 58, 8],
  [0.505, '#dcdfe0', '#7f8ab0', '#66788f', '#b4bec6', '#e4ecf4', 1.25, '#d6e0ea', 1.4, 0.1, 1, 1, 0, 56, 12], [0.56, '#dfe1de', '#7f8ab0', '#6e86a0', '#c4cac8', '#eef0ea', 1.4, '#d8e2e8', 1.4, 0.06, 0.85, 0.9, 0.2, 54, 16], [0.59, '#f5efdc', '#8a90c0', '#5aa0cc', '#f0e6c4', '#fff2cc', 2.8, '#eef0ea', 1.25, 0, 0.12, 0.45, 1, 48, 24], [0.67, '#f8f0da', '#8c8cbc', '#62a4cc', '#f6e4b4', '#ffecba', 2.9, '#f2ecdc', 1.2, 0, 0, 0.36, 0.25, 40, 34],
  [0.77, '#fbecce', '#9484b4', '#7fa8c0', '#ffd490', '#ffd592', 2.9, '#f8e6cc', 1.08, 0.05, 0, 0.34, 0, 28, 44], [0.86, '#f3cdb0', '#7f6ca8', '#8a80b0', '#ff9e68', '#ffa566', 2.4, '#e8b8b0', 0.98, 0.34, 0, 0.42, 0, 15, 52], [0.93, '#9c8fb8', '#5a5494', '#46508c', '#dd8a8c', '#d89ac0', 1.2, '#a294d0', 0.95, 0.78, 0, 0.4, 0, 22, 40], [0.978, '#74709e', '#4e4a88', '#2a3066', '#9a709a', '#b0a4e0', 1, '#908acc', 0.95, 0.9, 0, 0.35, 0, 32, 27], [0.99, '#8a7468', '#5f4436', '#2a2e60', '#96709a', '#ffd08a', 1.1, '#ffc47c', 1.8, 0.7, 0, 0.35, 0, 40, 24], [1.001, '#a08468', '#6a4a34', '#2a2e60', '#96709a', '#ffd08a', 1.2, '#ffca84', 2.2, 0.55, 0, 0.35, 0, 44, 22], // indoors at last, among the lamps
].map(([k, a, b, c, d, e, si, f, hi, dusk, damp, cloud, bow, el, az]) => ({ k, v: [a, b, c, d, e, f].map(lin), n: [si, hi, dusk, damp, cloud, bow, el, az] }));

const WET = `#define LAWN (paper*vec3(.80,.90,.70)) // how the garden looks where it runs out, a long way off
float wet2(vec2 p){ return .55*n2(p)+.3*n2(p*2.3+7.)+.15*n2(p*5.1+3.); }\n`;
function dome() {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...PAGE, ...SKY },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; ${SHEET} uniform vec3 skyTop, skyLow, warm, sunAt; uniform float cloud, bow; ${HASH}${WET}
      vec3 leafOf(vec3 p, float az){ float h=p.y, t=pageTime; vec2 q=vec2(az*2.2,h*3.4); vec2 warp=vec2(wet2(q*1.6+t*.004),wet2(q*1.6+31.))-.5; float grit=texture2D(grain,gl_FragCoord.xy/256.).r-.47;
        float up=smoothstep(-.12,.78,h+warp.y*.34), low=exp(-pow(max(h+.04+warp.x*.12,0.)*3.4,1.4)); vec3 c=mix(paper,skyTop,up*(.80+.5*(wet2(q*2.4+9.)-.5))); c=mix(c,skyLow,low*.8);
        float m=acos(clamp(dot(p,sunAt),-1.,1.)); c=mix(c,warm*vec3(1.05,1.,.9),exp(-m*3.6)*.62*(1.-.7*damp)*(1.-.5*dusk)); // the sun is a place where the paper shows
        { float disc=smoothstep(.074,.066,m+warp.x*.012); vec3 bare=mix(vec3(1.04,.98,.80),vec3(.98,.97,1.02),dusk); c=mix(c,bare,disc*(1.-.85*damp)); c*=1.-.2*smoothstep(.012,.0,abs(m-.074-warp.x*.012))*(1.-damp); }
        if(bow>.01){ float a=acos(clamp(dot(p,normalize(vec3(-sunAt.x,-sunAt.y*.55,-sunAt.z))),-1.,1.)); float r=(a-.62)/.13+warp.x*.5; float on=smoothstep(0.,.12,r)*smoothstep(1.,.88,r)*smoothstep(-.1,.12,h)*(.55+.6*wet2(q*3.)); vec3 hue=clamp(abs(mod(r*4.6+vec3(3.6,1.6,5.6),6.)-3.)-1.,0.,1.); c=mix(c,mix(vec3(1.),hue,.62)*paper,on*bow*.75); }
        { float drift=t*.0035; float acc=0., sh=0.; for(int i=0;i<3;i++){ float fi=float(i), y0=.13+.2*fi, sz=1.2+fi*.5; vec2 u=vec2(az*sz+drift*(1.+fi)+fi*3.7,(h-y0)*(5.2-fi)*1.5); float puff=wet2(u*vec2(1.7,1.)+fi*13.)+.24*n2(u*vec2(5.,4.)); float body=puff-abs(u.y)*.36-(.70-.30*cloud); float a=smoothstep(0.,.05,body); acc=max(acc,a); sh=max(sh,a*smoothstep(.34,-.3,u.y+.6*(puff-.6))*smoothstep(0.,.16,body)); } // clouds are paper left dry, glazed underneath
          vec3 bare=mix(paper*1.05,vec3(.80,.72,.86),dusk*.75); vec3 under=mix(pool*1.25+.16,skyTop*.9,.5); under=mix(under,skyLow,.34*(1.-damp)); c=mix(c,mix(bare,under,clamp(sh*(.42+.5*cloud),0.,1.)),acc*smoothstep(-.02,.1,h)*.92); }
        for(int i=0;i<3;i++){ float fi=float(i), a=az*(3.+fi*2.2)+fi*11.; float top=.105-.055*fi+(.12-.02*fi)*(n2(vec2(a,fi))-.4)+.035*n2(vec2(a*4.,fi+5.))+.012*n2(vec2(a*17.,fi)); float k=smoothstep(top+.006,top-.006,h); vec3 tree=mix(vec3(.30,.44,.30),vec3(.36,.46,.62),.75-.25*fi); tree=mix(tree*(1.-.55*dusk),paper,.46-.15*fi)*(1.-.12*smoothstep(.02,.0,abs(h-top)))*(.94+.2*wet2(vec2(a*2.,h*20.))); tree=mix(tree,LAWN,smoothstep(top-.02,top-.26,h)*.94); c=mix(c,tree,k*(.9-.1*damp)); }
        if(dusk>.35){ vec2 g=vec2(az*21.,h*24.), id=floor(g), f=fract(g)-.5; float s=h2(id); if(s>.86&&h>.12){ vec2 o=f-(vec2(h2(id+3.),h2(id+7.))-.5)*.7; c+=vec3(1.,.95,.8)*smoothstep(.05,.0,length(o))*(dusk-.35)*1.5*(.6+.4*sin(t*2.+s*90.)); } }
        return max(c*(1.+grit*.09),0.); }
      void main(){ vec3 p=normalize(d); float az=atan(p.x,-p.z); vec3 c=leafOf(p,az); if(az>2.7) c=mix(c,leafOf(p,az-6.28318),smoothstep(2.7,3.13,az)); gl_FragColor=vec4(c,1.); // the ends of the sheet overlap, so that the join does not show
        #include <colorspace_fragment>
      }` });
}

function meadow() { // the beds and the grass, a long way down
  return new THREE.ShaderMaterial({ transparent: false, uniforms: { ...PAGE, ...SKY }, vertexShader: 'varying vec3 w; varying vec2 q; void main(){ vec4 p=modelMatrix*vec4(position,1.); q=p.xz; p=bend(p); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; varying vec2 q; ${SHEET} uniform vec3 skyLow; ${HASH}${WET}
      void main(){ float l=length(w-cameraPosition), off=distance(w.xz,ballAt.xz); vec4 g1=texture2D(grain,q*.021), g2=texture2D(grain,q*.11); float bed=wet2(q*.035); vec3 c=mix(vec3(.20,.34,.10),vec3(.42,.52,.17),smoothstep(.25,.7,wet2(q*.09+4.))); c=mix(c,vec3(.30,.19,.12),smoothstep(.60,.66,bed)*.8); c=mix(c,paper,clamp((g1.g-.42)*1.1,0.,.62)); c*=1.-(g2.r-.46)*.5;
        { vec2 g=q*.34, id=floor(g), f=fract(g)-.5; float s=h2(id); vec2 o=f-(vec2(h2(id+3.),h2(id+7.))-.5)*.5; float k=step(.42,s)*smoothstep(.27,.2,length(o)+.1*n2(q*2.3)); vec3 dab=fract(s*17.)<.3?vec3(.78,.13,.08):fract(s*17.)<.55?vec3(.25,.33,.72):fract(s*17.)<.8?vec3(.95,.67,.12):vec3(.86,.45,.66); c=mix(c,dab*(1.-.3*smoothstep(.16,.24,length(o))),k*.8); }
        c*=mix(vec3(1.),pool*1.1,.18+.6*dusk); float k=1.-smoothstep(52.,135.,off+(g1.b-.5)*46.); { // the garden beyond: beds and lawns in one thin wash each, with paths of bare paper between them
          vec2 bent=q+26.*(vec2(wet2(q*.012),wet2(q*.012+9.))-.5), g=bent/vec2(52.,34.); g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g), f=fract(g); float edge=min(min(f.x,1.-f.x)*52.,min(f.y,1.-f.y)*34.)+2.2*(g1.g-.5), s=h2(id+.5), turn=h2(id+4.5);
          vec3 green=mix(vec3(.47,.66,.24),vec3(.32,.56,.34),turn), hue=s<.42?green:s<.56?vec3(.55,.44,.80):s<.70?vec3(.96,.76,.26):s<.84?vec3(.93,.47,.44):vec3(.92,.60,.76);
          float r=dot(bent,turn<.5?vec2(.94,.34):vec2(-.34,.94))*.42, w=fwidth(r), row=smoothstep(.30-w,.30+w,abs(fract(r)-.5))*(1.-smoothstep(.3,.9,w)); vec3 pale=s<.42?green*(1.-.10*row):mix(hue,vec3(.42,.58,.26),.18+.62*row);
          pale*=(.86+.30*wet2(q*.05))*(1.-.24*smoothstep(4.6,2.6,edge)); pale=mix(pale,paper,.10+.42*g1.g); pale=mix(paper*vec3(.96,.92,.86),pale,smoothstep(1.7,2.7,edge)); pale*=(1.-.14*(g2.r-.4))*mix(vec3(1.),pool*1.15,.10+.62*dusk); c=mix(pale,c,k*.92); } c*=1.-.14*smoothstep(0.,.2,k)*(1.-smoothstep(.2,.6,k)); gl_FragColor=vec4(mix(LAWN,c,exp(-max(l-40.,0.)*.0028)*(1.-smoothstep(190.,305.,l))),1.);
        #include <colorspace_fragment>
      }` });
}

// What is in the air: pollen and fluff by day, rain while it rains, fireflies after dark. They fill a box that goes along with the camera.
function motes(n = 360) {
  const r = rand(77), g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n * 4 }, () => r())), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: PAGE,
    vertexShader: `attribute vec4 at; uniform float pageTime, dusk, damp; varying vec2 u; varying vec3 k; void main(){ u=position.xy; vec3 B=vec3(38.,24.,38.); float t=pageTime, wet=step(at.w,damp*1.2), fly=(1.-wet)*step(at.w,dusk*.62); vec3 p=at.xyz*B; p.y+=mix(sin(t*.4+at.w*40.)*1.1-t*.12,-t*(19.+7.*at.x),wet); p.x+=mix(t*.55+sin(t*.5+at.w*40.)*.8,t*1.4,wet); p.z+=cos(t*.4+at.x*40.)*.8*(1.-wet); p=mod(p-cameraPosition,B)-B*.5; float l=length(p); vec4 m=vec4(mat3(viewMatrix)*p,1.);
      float s=mix(.016+.03*at.x*at.x,.05,fly); vec3 up=mat3(viewMatrix)*vec3(.05,1.,0.); vec2 along=normalize(up.xy+vec2(0.,1e-4)); if(wet>.5) m.xy+=along*position.y*.62*length(up.xy)+vec2(along.y,-along.x)*position.x*.012; else m.xy+=position.xy*s; k=vec3(wet,fly,smoothstep(1.4,4.,l)*(1.-smoothstep(12.,18.5,l))*mix(1.,.18+.82*pow(.5+.5*sin(t*(1.2+at.x*1.5)+at.y*50.),3.),fly)); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying vec2 u; varying vec3 k; uniform float dusk; uniform vec3 inkC, pool; void main(){ if(k.z<=.01) discard; if(k.x>.5){ float a=(1.-abs(u.x))*(1.-abs(u.y))*k.z*.55; gl_FragColor=vec4((pool*.75+.1)*a,a); return; } float r=length(u); if(r>1.) discard; if(k.y>.5){ float g=exp(-r*r*5.)*k.z; gl_FragColor=vec4(vec3(1.5,1.25,.35)*g,g*.25); return; } float a=smoothstep(1.,.55,r)*k.z*.7*(1.-.6*dusk); gl_FragColor=vec4(mix(vec3(.95,.66,.16),vec3(1.,.97,.9),step(.5,fract(k.z*7.)))*a,a); }` })); m.frustumCulled = false; m.renderOrder = 4; return m;
}

export function buildSky(scene, time, stage) {
  PAGE.pageTime = time; const root = new THREE.Group(), sheet = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), dome()), air = motes(); sheet.material.uniforms.pageTime = time; air.material.uniforms.pageTime = time; sheet.frustumCulled = false; sheet.renderOrder = -10; root.add(sheet, air); scene.add(steady(root));
  const beds = new THREE.Mesh(new THREE.PlaneGeometry(620, 620, 40, 40).rotateX(-Math.PI / 2), meadow()); beds.material.uniforms.pageTime = time; beds.position.y = GROUND; beds.frustumCulled = false; stage.add(beds);
  const light = { sun: new THREE.Color(), hemi: new THREE.Color(), si: 1, hi: 1 }, sun = V(0, 1, 0), a = V(0, 0, 0);
  return {
    root, sun, light, beam: { dir: sun, color: [1, 0.85, 0.55], k: 0 },
    at(k) {
      let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].k < k) i++; const A = KEYS[i], B = KEYS[i + 1], u = clamp((k - A.k) / (B.k - A.k), 0, 1), c = (j) => a.copy(A.v[j]).lerp(B.v[j], u), n = A.n.map((v, j) => v + (B.n[j] - v) * u);
      PAGE.paper.value.copy(c(0)); PAGE.pool.value.copy(c(1)); SKY.skyTop.value.copy(c(2)); SKY.skyLow.value.copy(c(3)); c(4); light.sun.setRGB(a.x, a.y, a.z); SKY.warm.value.copy(a); c(5); light.hemi.setRGB(a.x, a.y, a.z); [light.si, light.hi, PAGE.dusk.value, PAGE.damp.value, SKY.cloud.value, SKY.bow.value] = n;
      const el = (n[6] * Math.PI) / 180, az = (n[7] * Math.PI) / 180; sun.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); SKY.sunAt.value.copy(sun); PAGE.sunward.value.copy(sun); const { x, y, z } = SKY.warm.value; this.beam.color = [x, y, z]; this.beam.k = 0.9 * (1 - PAGE.damp.value) * (1 - 0.55 * PAGE.dusk.value);
    },
    update(t, camera) { beds.position.x = Math.round(camera.position.x / 16) * 16; beds.position.z = Math.round(camera.position.z / 16) * 16; }, dispose() { root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}
