// Light on paper. Everything in this world is flat facets of one sheet or another: a little rough, a little hairy, white where it has been cut and where it has been creased, white on the back,
// and thin enough for the sun to come through from behind. Things that pop up do so here too: they lie flat on the ground until the ball is near.
import * as THREE from 'three';
import { lend, BALL } from '../../bend.js';
import { varnish } from '../../glass.js';
import { paint } from './paint.js';

const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
// The state of the air: where the sun is; what it adds; what the sky adds from above, and the ground from below; the haze, where it begins, how thick, and how fast it thickens below; and how far on into the night it is.
export const AIR = { ballAt: BALL, airTime: { value: 0 }, sunW: v3(-0.4, 0.8, 0.45), keyC: v3(0.7, 0.62, 0.5), skyC: v3(0.5, 0.55, 0.68), lowC: v3(0.42, 0.36, 0.4), fogC: v3(0.8, 0.7, 0.66), fogD: { value: new THREE.Vector3(34, 0.0075, 0.004) }, dark: { value: 0 }, grainT: { value: null }, printsT: { value: null } };
export const HASH = 'float h1(float n){ return fract(sin(n*91.345)*47453.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }\n';
export const HEAD = 'uniform vec3 ballAt, sunW, keyC, skyC, lowC, fogC, fogD; uniform float airTime, dark; uniform sampler2D grainT;\n', HAZE = 'vec3 haze(vec3 c, float far, float y){ float k=1.-exp(-max(far-fogD.x,0.)*fogD.y-max(ballAt.y-14.-y,0.)*fogD.z); return mix(c,fogC,k); }\n';
export const RISE = [98, 74]; // how far off a thing begins to stand up, and where it is standing

// Paints a material (a Lambert one: the light in the scene only says how much sun there is on it). `own`: a light of its own. `thin`: how much sun comes through from behind. `rough`: how much of the fibre shows.
// `creased`: its uv is the distance to the nearest fold, as origami.js makes it, and its back is white. `rise`: it pops up. `sway`: it hangs, and swings from its origin. `flow`: its picture runs along v. `foil`: gold leaf. `hero`: no haze, and light of its own.
export function leaf(m, { own = 0, thin = 0, rough = 1, creased = 0, rise = 0, sway = 0, flow = 0, foil = 0, hero = 0, printed = 0, tile = 0.34, extra = '' } = {}) {
  const f = (x) => x.toFixed(3), key = `leaf${[own, thin, rough, creased, rise, sway, flow, foil, hero, printed, tile, extra].join('|')}`;
  m.onBeforeCompile = function (s) {
    lend(this, s); Object.assign(s.uniforms, AIR);
    s.vertexShader = 'varying vec3 vOwn, vOwnN; varying vec2 vFold; varying float vHigh; uniform float airTime; uniform vec3 ballAt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvOwn=position; vOwnN=normal; vFold=uv; vHigh=(cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz).y;');
    if (rise || sway) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec4 o4=vec4(0.,0.,0.,1.);\n#ifdef USE_INSTANCING\no4=instanceMatrix*o4;\n#endif\nvec3 o=(modelMatrix*o4).xyz; float seed=fract(sin(o.x*12.9+o.z*78.2)*4375.5);
      ${rise ? `float d=distance(o.xz,ballAt.xz)+seed*14., k=1.-smoothstep(${f(RISE[1])},${f(RISE[0])},d), a=(1.-k-.16*sin(k*3.1416)*k)*1.5; float c=cos(a), n=sin(a); transformed=vec3(transformed.x,transformed.y*c+transformed.z*n*.2,transformed.z*mix(1.,.15,1.-k)-transformed.y*n);` : ''}
      ${sway ? `float w=${f(sway)}*sin(airTime*(.7+seed*.5)+seed*40.), z=${f(sway * 0.7)}*sin(airTime*(.55+seed*.3)+seed*17.); transformed.x+=-transformed.y*w; transformed.z+=-transformed.y*z;` : ''} }`);
    if (printed) s.vertexShader = 'attribute vec2 print; varying vec2 vPrint;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPrint=print;');
    if (flow) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `diffuseColor*=texture2D(map,vMapUv-vec2(0.,airTime*${f(flow)}));`);
    s.fragmentShader = `${printed ? 'varying vec2 vPrint; uniform sampler2D printsT;' : ''} varying vec3 vOwn, vOwnN; varying vec2 vFold; varying float vHigh; ${HEAD}${HAZE}` + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 raw=max(diffuseColor.rgb,vec3(.004)), base=raw, N=normalize(normal), E=normalize(vViewPosition), L=normalize((viewMatrix*vec4(sunW,0.)).xyz), U=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float nl=dot(reflectedLight.directDiffuse,vec3(.3333))/dot(raw,vec3(.3333)), far=length(vViewPosition), up=dot(N,U);
      vec3 an=abs(vOwnN); vec2 q=(an.y>.6?vOwn.xz:(an.x>an.z?vOwn.zy:vOwn.xy))*${f(hero ? 1.7 : tile)}; float gr=(texture2D(grainT,q).r-.5)*${f(rough)};
      ${creased ? 'if(!gl_FrontFacing) base=mix(base,vec3(.94,.91,.85),.84);' : ''}
      ${creased ? `{ float w=max(fwidth(vFold.x),1e-5), k=vFold.y*(1.-smoothstep(${hero ? '30.,60.' : '34.,110.'},far)); float ln=1.-smoothstep(w*.55,w*1.5,vFold.x), halo=1.-smoothstep(w*1.5,w*6.,vFold.x); base=mix(base,base*.55+vec3(.44,.43,.41),ln*.62*k); base*=1.+halo*(1.-ln)*.07*k; }` : ''}
      ${printed ? `{ float id=floor(vPrint.x+.5); vec2 g=vOwn.xz*.085; if(id<15.5){ vec2 c=vec2(mod(id,4.),floor(id*.25)); float m=textureGrad(printsT,(fract(g)*.97+.015+c)*.25,dFdx(g)*.25,dFdy(g)*.25).r; base=mix(base,mix(base*.82,base*.5+.5,step(.5,vPrint.y)),m*.62*(1.-smoothstep(60.,170.,far))); } }` : ''}
      base*=1.+gr*.34;
      vec3 lit=${hero ? 'vec3(.36,.36,.42)*(.86+.3*up)+vec3(.66,.62,.56)*(.25+.75*nl)' : 'mix(lowC,skyC,smoothstep(-.7,.8,up))+keyC*nl'}; vec3 col=base*lit${own ? `+base*${f(own)}` : ''};
      ${thin ? `{ float through=max(dot(-N,L),0.); col+=raw*(raw*.55+.45)*${hero ? 'vec3(.6,.55,.45)' : 'keyC'}*through*${f(thin)}; }` : ''}
      ${foil ? `{ vec3 n=normalize(N+(gr*.5)*vec3(1.,-1.,.6)), R=(transpose(mat3(viewMatrix))*reflect(-E,n)); float a=.5+.5*sin(R.x*5.+R.y*7.+1.2)*sin(R.z*4.-R.y*3.); vec3 leaf=mix(vec3(.52,.25,.04),vec3(1.5,1.12,.46),a*a)*(.55+.5*lit); col=mix(col,leaf*(.6+.4*raw/vec3(.9,.7,.3)),${f(foil)}); col+=vec3(1.3,1.1,.7)*pow(max(dot(reflect(-E,n),L),0.),24.)*${f(foil)}; }` : ''} ${extra}
      outgoingLight=${hero ? 'col' : 'haze(col,far,vHigh)'}; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = function () { return key + (this.userData.steady ? 's' : '') + (this.transparent ? 't' : '') + (this.side === THREE.DoubleSide ? '2' : ''); };
  return m;
}
export const bright = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

export function materials() {
  const T = paint(); AIR.grainT.value = T.grain; AIR.printsT.value = T.prints; const std = (color, o = {}, p = {}) => leaf(new THREE.MeshLambertMaterial({ color, ...p }), o), of = (map, o = {}, p = {}) => leaf(new THREE.MeshLambertMaterial({ map, ...p }), o), two = { side: THREE.DoubleSide }, scaled = (t, x, y = x) => { const q = t.clone(); q.repeat.set(x, y); q.needsUpdate = true; return q; };
  const folded = (o = {}, p = {}) => leaf(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...two, ...p }), { creased: 1, thin: 0.5, ...o });
  const M = {
    T, cut: std('#f4efe4'), hem: std('#fffdf6', { own: 0.04 }), graph: of(T.graph), graphb: of(T.graphb), news: of(scaled(T.news, 0.5)), newsa: of(scaled(T.newsa, 0.5), { thin: 0.4 }), newsb: of(scaled(T.newsb, 0.5), { thin: 0.4 }), gate: std('#e5483c', { own: 0.12 }), street: of(T.street), awning0: of(T.awning0, { thin: 0.5 }), awning1: of(T.awning1, { thin: 0.5 }), awning2: of(T.awning2, { thin: 0.5 }), meadow: of(T.meadow), pages: of(T.pages), hurdle: of(scaled(T.hurdle, 0.6, 1)), lily: of(T.lily, { thin: 0.3 }), wrap: of(T.wrap), atlas: of(scaled(T.atlas, 0.5)), atlasa: of(scaled(T.atlasa, 0.5), { thin: 0.4 }), atlasb: of(scaled(T.atlasb, 0.5), { thin: 0.4 }), key: of(T.key, { own: 0.1 }),
    washi: of(T.washi), fana: of(T.fana, { thin: 0.5 }), fanb: of(T.fanb, { thin: 0.5 }), fanc: of(T.fanc, { thin: 0.5 }), fanw: of(T.fanw, { thin: 0.5 }), airmail: of(T.airmail), punch: of(T.punch), carbon: of(T.carbon), chiyo: of(T.chiyo), chiyoring: of(T.chiyoring), dotty: of(T.dotty), tatami: of(T.tatami), quay: of(T.quay), river: of(T.river, { flow: 1.2, rough: 0.6, own: 0.04 }), bank: of(T.bank), foam: std('#f4fbff', { own: 0.05 }), lockgate: of(T.lockgate), board: of(T.board), kraft: of(T.kraft), envelope: of(T.envelope), envelopeside: of(T.envelopeside), indigo: of(T.indigo, { own: 0.1 }),
    lantern: of(T.lantern, { own: 0.75 }), lanternside: of(T.lanternside, { own: 0.8 }), lanternrim: std('#b8322a', { own: 0.2 }), gold1: of(T.gold1, { foil: 0.45 }), gold: std('#eab63e', { foil: 0.8 }), gilt: std('#eab63e', { foil: 0.8 }),
    // scenery
    fold: folded(), popup: folded({ rise: 1 }), hang: folded({ sway: 0.05, own: 0.12 }), glow: folded({ own: 0.85, thin: 0 }), foil: folded({ foil: 0.85 }), card: folded({ creased: 0, thin: 0 }), ground: folded({ printed: 1, thin: 0, tile: 0.09 }, { side: THREE.FrontSide }), tiger: of(T.tiger, { own: 0.16, thin: 0.9 }, two), cardboard: of(T.cardboard, {}, two), steps: of(T.steps, { rise: 1 }, two), pond: of(scaled(T.river, 1), { flow: 0.05, rough: 0.6 }), target: leaf(new THREE.MeshLambertMaterial({ map: T.target, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), {}), postmark: leaf(new THREE.MeshLambertMaterial({ map: T.postmark, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), {}), thread: bright(0.5, 0.42, 0.4),
  };
  varnish(M, 'river pond', { k: 0.6, soft: 1 }); varnish(M, 'gold1', { k: 0.6, soft: 1.4, metal: 0.8 }); varnish(M, 'airmail punch', { k: 0.22, soft: 3 });
  M.border = M.hem; M.under = M.cut; return M;
}
