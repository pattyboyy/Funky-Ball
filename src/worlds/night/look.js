// Paint and light for the underworld. The only sun down here is the one being rolled along, so every surface asks where the ball is: near it the plaster is
// warm, whatever stands in between throws a long shadow, and the gold ink lights up. Far from it there is only the blue of the night.
import * as THREE from 'three';
import { varnish } from '../../glass.js';
import { lend, BALL } from '../../bend.js';
import { paint, GOLD, LAPIS, TURQ, RED, CREAM, GREEN, OCHRE, WHITE, INK, NIGHT } from './paint.js';

export const POSTS = 12, FIRES = 6, v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
// What the light is doing: the ball's colour (already times its strength) and reach; the haze (colour, where it begins, how thick, and how fast it thickens below); things that throw shadows (x, z, radius, top); flames (place and strength); how bright gold ink is by itself.
export const SUN = { ballAt: BALL, sunC: { value: new THREE.Vector3(3, 2, 1) }, sunR: { value: 24 }, fogC: { value: new THREE.Vector3() }, fogD: { value: new THREE.Vector3(24, 0.02, 0.02) }, posts: { value: v4(POSTS) }, fires: { value: v4(FIRES) }, inkG: { value: 0.1 }, nightTime: { value: 0 }, grain: { value: null } };
const HEAD = `uniform vec3 ballAt, sunC, fogC, fogD; uniform float sunR, inkG, nightTime; uniform vec4 posts[${POSTS}], fires[${FIRES}]; uniform sampler2D grain;\n`;
// How much of the sun gets past whatever stands about: soft where the thing that hides it is far away, sharp where it is near.
export const SHADE = `float shadeOf(vec3 P, vec3 L){ vec2 d=L.xz-P.xz; float dd=dot(d,d)+1e-4, dl=sqrt(dd), s=1.; for(int i=0;i<${POSTS};i++){ vec4 q=posts[i]; if(q.z<=0.) break; vec2 c=q.xy-P.xz; float t=dot(c,d)/dd; if(t<=.02||t>=1.) continue; float e=abs(c.x*d.y-c.y*d.x)/dl, pen=clamp(.07+.42*t/(1.04-t),.07,1.1), y=mix(P.y,L.y,t); s*=1.-smoothstep(q.z+pen,max(q.z-pen,0.),e)*smoothstep(q.w+.25,q.w-.25,y)*min(1.,2.4*q.z/(q.z+pen)); } return s; }\n`;
export const LIGHT = `vec3 sunOn(vec3 P, vec3 N, float wrap){ vec3 o=ballAt+vec3(0.,1.15,0.)-P; float d=length(o); vec3 l=vec3(0.); if(d<sunR){ float f=1.-d*d/(sunR*sunR), k=clamp((dot(N,o)/d+wrap)/(1.+wrap),0.,1.); if(k>.001) l=sunC*f*f*k/(1.+.026*d*d)*shadeOf(P,ballAt+vec3(0.,.55,0.)); }
  for(int i=0;i<${FIRES};i++){ vec4 q=fires[i]; if(q.w<=0.) break; vec3 e=q.xyz-P; float r=dot(e,e); if(r<110.){ float f=1.-r/110.; l+=vec3(1.,.47,.13)*q.w*f*f/(1.+.2*r)*(.35+.65*max(dot(N,e)/sqrt(r+.01),0.)); } } return l; }\n`;

// Paints a standard material. `wrap`: how far round corners the light creeps; `gild`: how strongly gold ink answers; `own`: a light of its own; `gloss`: wet or polished; `rim`: a bright edge.
// `sand`: raked by the wind into ripples that catch the light, with grains that glint.
// `clean`: no weathering, for small things; `sway`: moves in the draught, more towards uv.y = 1; `swirl`: its picture turns, faster in the middle; `flow`: its picture drifts along v; `hero`: carried inside the ball.
export function tomb(m, { wrap = 0.3, gild = 1, own = 0, gloss = 0, rim = 0.35, clean = 0, sway = 0, swirl = 0, flow = 0, hero = 0, sand = 0, tint = [1, 1, 1], extra = '' } = {}) {
  const key = `tomb${[wrap, gild, own, gloss, rim, clean, sway, swirl, flow, hero, sand, tint, extra.length, extra.slice(0, 40)].join('|')}`, f = (x) => x.toFixed(3);
  m.onBeforeCompile = function (s) {
    lend(this, s); Object.assign(s.uniforms, SUN);
    s.vertexShader = `varying vec3 vStage, vStageN, vEye; uniform float nightTime;\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec3 sn=objectNormal; vec4 sp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      sn=mat3(instanceMatrix)*sn; sp=instanceMatrix*sp;
      #endif
      vStageN=mat3(modelMatrix)*sn; vStage=(modelMatrix*sp).xyz; vEye=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz; }`);
    if (sway) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 o=position;
      #ifdef USE_INSTANCING
      o+=instanceMatrix[3].xyz;
      #endif
      float h=uv.y; transformed.x+=${f(sway)}*h*(sin(nightTime*1.1+o.x*.4+o.z*.3)+.4*sin(nightTime*2.7+o.z)); transformed.z+=${f(sway * 0.6)}*h*sin(nightTime*.9+o.z*.5+o.x*.2); }`);
    if (swirl) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `{ vec2 q=vMapUv-.5; float r=length(q), a=nightTime*${f(swirl)}*(1.3-1.7*r); q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; vec4 near=texture2D(map,q+.5), still=texture2D(map,vMapUv); diffuseColor*=mix(near,still,smoothstep(.38,.47,r)); }`);
    if (flow) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `{ vec2 q=vMapUv; q.y+=nightTime*${f(flow)}; q.x+=.02*sin(q.y*6.+nightTime); diffuseColor*=texture2D(map,q); }`);
    s.fragmentShader = `varying vec3 vStage, vStageN, vEye; ${HEAD}${SHADE}${LIGHT}` + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 base=diffuseColor.rgb, N=normalize(vStageN);
        #ifdef DOUBLE_SIDED
        if(!gl_FrontFacing) N=-N;
        #endif
        ${clean ? '' : `{ vec3 w=abs(N); vec2 gu=w.y>.6?vStage.xz:(w.x>w.z?vStage.zy:vStage.xy); vec4 g=texture2D(grain,gu*.11); float k=.86+.28*g.r; base*=k; outgoingLight*=k; }`}
        ${sand ? `float glints=0.; { vec2 p=vStage.xz; float flat_=smoothstep(.5,.85,N.y), w1=texture2D(grain,p*.021).b*13., w2=texture2D(grain,p*.09).g*2.4, a=dot(p,vec2(.52,.85))*7.6+w1+w2, b=dot(p,vec2(-.30,.95))*2.1+w1*.6, fa=1.-smoothstep(.6,2.4,fwidth(a)), fb=1.-smoothstep(.6,2.4,fwidth(b));
          float crest=sin(a)+.28*sin(2.*a+.9); vec2 g=vec2(.52,.85)*(cos(a)+.5*cos(2.*a+.9))*.30*fa+vec2(-.30,.95)*cos(b)*.20*fb; N=normalize(N-vec3(g.x,0.,g.y)*flat_*${f(sand)}); base*=1.+flat_*(.13*crest*fa+.10*sin(b)*fb)*${f(sand)};
          vec2 q=p*46., i=floor(q); float r=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453), fw=max(fwidth(q.x),fwidth(q.y)); vec3 V=normalize(cameraPosition-vEye); glints=step(.955,r)*smoothstep(.5,.2,length(q-i-.5))*pow(.5+.5*sin(r*4000.+dot(V,vec3(31.,17.,23.))*3.),18.)*(1.-smoothstep(.35,1.1,fw))*flat_*${f(sand)}; }` : ''}
        vec3 L=${hero ? 'vec3(1.15,.86,.55)*(.55+.6*clamp(N.y*.5+.5,0.,1.))' : `sunOn(vStage,N,${f(wrap)})`}; float nv=abs(dot(normalize(normal),normalize(vViewPosition))), near=distance(vStage,ballAt), far=length(vEye-cameraPosition);
        vec3 col=outgoingLight*vec3(${tint.map(f).join(',')})+base*L; ${rim ? `col+=(base+.06)*L*pow(1.-nv,3.)*${f(rim * 2)};` : ''} ${own ? `col+=base*${f(own)};` : ''}
        ${sand ? 'col+=(vec3(1.,.82,.5)*(L*.9+.10)+fogC*.5)*glints*2.6;' : ''}
        ${gild ? `{ float g=smoothstep(.60,.84,base.r-base.b)*smoothstep(.22,.42,base.g); col+=vec3(1.,.60,.12)*g*${f(gild)}*(inkG+1.25*exp(-near*.26)*(.88+.12*sin(nightTime*3.+vStage.x*2.1+vStage.z*1.7))); }` : ''}
        ${gloss ? `{ vec3 V=normalize(cameraPosition-vEye), o=normalize(ballAt+vec3(0.,.9,0.)-vStage); float sp=pow(max(dot(reflect(-V,N),o),0.),${f(18 + 60 * gloss)}); col+=vec3(1.,.72,.36)*sp*${f(gloss)}*2.2/(1.+.03*near*near); col+=fogC*pow(1.-nv,4.)*${f(gloss)}; }` : ''} ${extra}
        float low=max(ballAt.y-5.-vStage.y,0.); outgoingLight=${hero ? 'col' : 'mix(fogC,col,exp(-max(far-fogD.x,0.)*fogD.y-low*fogD.z))'}; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = function () { return key + (this.userData.steady ? 's' : '') + (this.transparent ? 't' : ''); };
  return m;
}
// For shaders written from scratch that want the same light and haze.
export const LAMPLIT = HEAD + SHADE + LIGHT, HASH = 'float h1(float n){ return fract(sin(n*91.345)*47453.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }\n';

function grainTexture() {
  const N = 256, d = new Uint8Array(N * N * 4), lat = (n, s) => { let k = s; const q = Array.from({ length: n * n }, () => ((k = (k * 16807) % 2147483647) - 1) / 2147483646); return (x, y) => { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), f = u - i, e = v - j, a = f * f * (3 - 2 * f), b = e * e * (3 - 2 * e), at = (p, r) => q[(r % n) * n + (p % n)]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const f1 = lat(128, 3), m1 = lat(9, 7), m2 = lat(23, 11), b1 = lat(4, 17), b2 = lat(11, 19); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = 255 * (0.3 * f1(x, y) + 0.4 * m2(x, y) + 0.3 * m1(x, y)); d[i + 1] = 255 * m1(x, y); d[i + 2] = 255 * (b1(x, y) * 0.6 + b2(x, y) * 0.4); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export const bright = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
export function materials() {
  const T = paint(); SUN.grain.value = T.grain = grainTexture(); const std = (color, o = {}, p = {}) => tomb(new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...p }), { clean: 1, ...o }), of = (map, o = {}, p = {}) => tomb(new THREE.MeshStandardMaterial({ map, roughness: 0.85, ...p }), o), two = { side: THREE.DoubleSide }, dyed = (o, p = {}) => tomb(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...p }), { clean: 1, ...o }), scaled = (t, x, y) => { const q = t.clone(); q.repeat.set(x, y); q.needsUpdate = true; return q; }, metal = { roughness: 0.28, metalness: 0.75 };
  const M = {
    T, slab: of(T.slab), block: of(T.block), brick: of(T.brick), brickwall: of(scaled(T.brick, 0.5, 0.5)), trim: of(T.trim, { gild: 0.8 }), tile: of(T.tile, { gild: 1.15 }), basalt: of(T.basalt, { gloss: 0.12 }, { roughness: 0.6 }), granite: of(T.granite, { gloss: 0.4, gild: 1.2 }, { roughness: 0.35 }), ink: of(T.ink, { gloss: 0.6, gild: 1.7 }, { roughness: 0.2 }),
    sand: of(T.sand, { sand: 1, gild: 0 }), dune: of(T.dune, { sand: 0.7, gild: 0 }), mire: of(T.mire, { swirl: 1.5 }), plate: of(T.plate, { gild: 1.5, own: 0.16 }), eye: of(T.eye, { gild: 1.5, own: 0.16 }), skull: of(T.skull, { own: 0.16 }), platerim: std('#8a5a2c', {}, { roughness: 0.4, metalness: 0.4 }), door: of(scaled(T.door, 1 / 3, 1), { gild: 1.3 }), relief: of(scaled(T.relief, 0.5, 1)), mural: of(T.mural), stela: of(scaled(T.stela, 2 / 3, 1), { gild: 1.3 }),
    reed: of(T.reed), deck: of(T.deck), linen: of(T.linen, { own: 0.08, wrap: 0.6 }), linenroll: of(T.linen, { own: 0.06, wrap: 0.6 }), column: of(T.column), board: of(T.board, { gloss: 0.5 }, { roughness: 0.3 }), ivory: of(T.ivory, { gloss: 0.3 }, { roughness: 0.4 }), pan: of(T.bronze, { gloss: 0.6 }, metal), beam: of(scaled(T.deck, 1, 0.6)), plume: of(T.plume, { gloss: 0.35, gild: 0.7 }, { roughness: 0.5 }), ceiling: of(T.ceiling, { gild: 0.9, own: 0.12 }), scroll: of(T.scroll, { own: 0.1, wrap: 0.6 }, two), sail: of(T.scroll, { own: 0.1, wrap: 0.8, sway: 0.16 }, two), hanging: of(T.linen, { own: 0.08, wrap: 0.8, sway: 0.14 }, two),
    mirror: of(T.bronze, { gloss: 1, own: 0.12 }, { roughness: 0.12, metalness: 0.9 }), gold: std('#d9962e', { gild: 0.5, gloss: 0.7 }, metal), gilt: std('#f0b23c', { gild: 0.6, gloss: 0.7 }, metal), goldleaf: of(null, { gild: 0.55, gloss: 0.8 }, { color: '#f2b440', ...metal }), silk: std(CREAM), lamp: std('#a8743a', { gloss: 0.5 }, metal), drum: of(T.column), spike: std('#c9c4d8', { gloss: 0.8 }, { roughness: 0.25, metalness: 0.7 }),
    ray: new THREE.MeshBasicMaterial({ color: '#ffffff' }), glass: null, pool: null,
    // plain colours for the dressing, and some that take their colours from the shape
    dyed: dyed({ own: 0.05 }), wet: dyed({ own: 0.06, gloss: 0.8 }, { roughness: 0.2 }), sheer: dyed({ own: 0.1, wrap: 0.7 }, two), reeds: dyed({ own: 0.05, wrap: 0.7, sway: 0.35 }, two), metalwork: dyed({ gild: 0.5, gloss: 0.7, own: 0.06 }, metal),
    red: std(RED), blue: std(LAPIS), teal: std(TURQ), green: std(GREEN), white: std(WHITE), cream: std(CREAM), ochre: std(OCHRE), brown: std('#6b4226'), black: std('#2a2433'), night: std(NIGHT), stone: std('#c39a64'), rock: std('#5a4c62'),
    flame: bright(3, 1.5, 0.4), ember: bright(2.6, 0.8, 0.2), dark: bright(0.012, 0.01, 0.03), dawn: bright(2.2, 1.6, 0.8),
  };
  for (const k of ['red', 'blue', 'teal', 'green', 'white', 'cream', 'ochre', 'brown', 'black', 'night', 'stone', 'rock']) M[k].userData.into = 'dyed';
  varnish(M, 'tile granite ink basalt', { k: 0.6, soft: 0.6 }); varnish(M, 'plate eye board ivory', { k: 0.5, soft: 0.8 }); varnish(M, 'mirror', { k: 1.1, soft: 0.12, metal: 0.7 });
  M.lacquer = M.basalt; M.border = M.trim; M.under = M.basalt; return M;
}
