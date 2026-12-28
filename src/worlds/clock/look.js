// Metal, glass and polish. Nothing in a clock is dull, so nearly everything here is drawn by what it reflects: a dark walnut case with a lamp shining in at the glass door, or, once she is out,
// a hall at one in the morning with the moon at one end and the last of the fire at the other. Enamel is coloured glass over engraved brass, and flashes from underneath.
import * as THREE from 'three';
import { varnish } from '../../glass.js';
import { lend, BALL } from '../../bend.js';
import { paint } from './paint.js';

const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
// The state of the light: where it comes from; what it adds; what comes from above and from below; the haze, where it begins, how thick, and how fast it thickens below; whether she is out of the clock yet; and the time by the clock itself, which goes in ticks.
export const AIR = { ballAt: BALL, airTime: { value: 0 }, tickT: { value: 0 }, simT: { value: 0 }, hushW: { value: 0 }, sunW: v3(0.3, 0.6, 0.7), keyC: v3(1, 0.8, 0.5), skyC: v3(0.4, 0.3, 0.2), lowC: v3(0.2, 0.12, 0.08), fogC: v3(0.12, 0.06, 0.03), fogD: { value: new THREE.Vector3(26, 0.012, 0.004) }, outW: { value: 0 } };
export const HEAD = 'uniform vec3 ballAt, sunW, keyC, skyC, lowC, fogC, fogD; uniform float airTime, tickT, outW, hushW;\nvec3 still(vec3 c){ return mix(c,dot(c,vec3(.35,.5,.15))*vec3(.62,.9,1.35),hushW); } // while the clock is stopped, everything but her loses its colour\n', HAZE = 'vec3 haze(vec3 c, float far, float y){ float k=1.-exp(-max(far-fogD.x,0.)*fogD.y-max(ballAt.y-16.-y,0.)*fogD.z); return still(mix(c,fogC,k)); }\n';
export const HASH = 'float h1(float n){ return fract(sin(n*91.345)*47453.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }\n';
// What a polished thing sees when it looks that way. `b`: how blurred, from 0 to 1.
export const ENV = `vec3 env(vec3 d, float b){ float e=.03+b*.45, az=atan(d.x,d.z), up=d.y; vec3 a=vec3(0.), o=vec3(0.);
  if(outW<.999){ a=mix(vec3(.05,.03,.026),vec3(.2,.14,.11),smoothstep(-.7,.9,up)); // walnut, with a little light in it
    float door=smoothstep(.62+e,.62-e,abs(az))*smoothstep(-.35-e,-.35+e,up)*smoothstep(.78+e,.78-e,up), bar=1.-.75*(1.-b)*smoothstep(.05,.0,abs(abs(az)-.2)); a+=vec3(1.9,1.42,.9)*door*bar*mix(1.,.5,b); a+=vec3(.22,.42,.95)*smoothstep(.34+e,.34-e,length(vec2(abs(atan(sin(az-1.571),cos(az-1.571))),up-.3))); // and the round window, with the moon outside
    a+=vec3(.82,.6,.36)*pow(.5+.5*cos(az*7.+.8),mix(16.,2.,b))*smoothstep(-.45,.1,up)*smoothstep(.95,.5,up); // the edges of other wheels
    a+=vec3(1.25,1.08,.84)*smoothstep(.86-e,.9+e,up); }
  if(outW>.001){ o=mix(vec3(.035,.022,.02),vec3(.07,.1,.2),smoothstep(-.5,.8,up));
    float wa=abs(atan(sin(az-1.3),cos(az-1.3))), win=smoothstep(.42+e,.42-e,wa)*smoothstep(-.1-e,-.1+e,up)*smoothstep(.8+e,.8-e,up); o+=vec3(.9,1.25,2.)*win*(1.-.7*(1.-b)*smoothstep(.04,.0,wa));
    o+=vec3(2.,.72,.2)*smoothstep(.6+e,.1,abs(az))*smoothstep(-.45-e,-.3+e,up)*smoothstep(.12+e,.0,up); o+=vec3(.3,.42,.75)*smoothstep(.7-e,1.,up); }
  return mix(a,o,outW); }\n`;

// Finishes a material (a Lambert one: the light in the scene only says how much sun there is on it).
// `metal`: its colour is in the reflection. `blur`: how far from a mirror. `coat`: varnish or glass on top. `cut`: an engraving, `deep` how strongly it is felt, `tile` metres to the repeat when it is laid flat (0: by uv).
// `glass`: coloured enamel over the engraving. `round`: turned on a lathe, so the light fans out from the middle. `own`: a light of its own. `spin`: it goes round with the clock. `hero`: no haze. `fur`: soft at the edges. `heat`: steel blued in the fire.
export function finish(m, { metal = 0, blur = 0.25, coat = 0, cut = null, deep = 1, tile = 0, glass = 0, round = 0, own = 0, spin = 0, hero = 0, fur = 0, heat = 0, sway = 0, extra = '' } = {}) {
  const f = (x) => x.toFixed(3), key = `finish${[metal, blur, coat, !!cut, deep, tile, glass, round, own, spin, hero, fur, heat, sway, extra].join('|')}`, flat = tile || round;
  m.onBeforeCompile = function (s) {
    lend(this, s); Object.assign(s.uniforms, AIR); if (cut) s.uniforms.cutT = { value: cut };
    s.vertexShader = `varying vec3 vOwn, vTx, vTz; varying vec2 vCut; varying float vHigh; uniform float airTime, tickT;${spin ? ' attribute vec2 spin;' : ''}\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vOwn=position; vCut=uv; vHigh=(cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz).y;
      ${flat ? `{ mat3 im=mat3(modelMatrix);\n#ifdef USE_INSTANCING\nim=im*mat3(instanceMatrix);\n#endif\nvec3 X=normalize(im*vec3(1.,0.,0.)), Y=normalize(im*vec3(0.,0.,1.)); vTx=mat3(viewMatrix)*X; vTz=mat3(viewMatrix)*Y; }` : 'vTx=vTz=vec3(0.);'}`);
    if (spin) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float a=spin.y+spin.x*tickT, c=cos(a), n=sin(a); objectNormal.xz=mat2(c,-n,n,c)*objectNormal.xz; }').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float a=spin.y+spin.x*tickT, c=cos(a), n=sin(a); transformed.xz=mat2(c,-n,n,c)*transformed.xz; }');
    if (sway) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float k=-position.y*${f(sway)}; transformed.x+=k*sin(airTime*.8+modelMatrix[3].x); }`);
    s.fragmentShader = `varying vec3 vOwn, vTx, vTz; varying vec2 vCut; varying float vHigh; ${cut ? 'uniform sampler2D cutT;' : ''} ${HEAD}${HAZE}${HASH}${ENV}` + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 base=max(diffuseColor.rgb,vec3(.003)), N=normalize(normal), E=normalize(vViewPosition), U=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), L=normalize((viewMatrix*vec4(sunW,0.)).xyz); float nl=dot(reflectedLight.directDiffuse,vec3(.3333))/dot(base,vec3(.3333)), far=length(vViewPosition), nv=max(dot(N,E),0.), up=dot(N,U);
      mat3 back=transpose(mat3(viewMatrix)); vec3 G=N; float groove=.6, gilt=0.;
      ${cut ? `{ ${tile ? `vec2 q=vOwn.xz/${f(tile)}; vec3 A=vTx, B=vTz;` : `vec2 q=vCut; vec3 p0=dFdx(-vViewPosition), p1=dFdy(-vViewPosition); vec2 s0=dFdx(q), s1=dFdy(q); vec3 A=p0*s1.y-p1*s0.y, B=p1*s0.x-p0*s1.x; float w=sign(s0.x*s1.y-s1.x*s0.y+1e-20); A=normalize(A*w+1e-9); B=normalize(B*w+1e-9);`}
        vec4 t=texture2D(cutT,q); vec2 k=(t.xy*2.-1.)*${f(deep)}; G=normalize(N+A*k.x+B*k.y); groove=t.z; gilt=t.w; }` : ''}
      ${round ? `{ float r=length(vOwn.xz); vec3 O=normalize(vTx*vOwn.x+vTz*vOwn.z+1e-5); float g=h1(floor(r*34.))-.5, fw=fwidth(r*34.); G=normalize(G+O*g*${f(round)}*(1.-smoothstep(.5,2.5,fw))); }` : ''}
      vec3 lit=mix(lowC,skyC,smoothstep(-.8,.8,up))+keyC*nl, H=normalize(L+E), col; float shade=mix(.62,1.,min(1.,nl*1.4));
      ${metal || glass ? `vec3 foil=env(back*reflect(-E,G),${f(blur)})*shade+keyC*nl*pow(max(dot(G,H),0.),${f(12 + 60 * (1 - blur))})*2.2;` : ''}
      ${glass ? `vec3 deepC=base*base*1.5+base*.18; col=mix(deepC,base,.35+.5*groove)*(lit*.62+foil*.92); vec3 au=vec3(1.,.72,.3)*(foil*1.2+lit*.3); col=mix(col,au,gilt*.95);` : metal ? `vec3 tint=base;${heat ? ' tint=mix(base,vec3(.42,.2,.62),smoothstep(.55,.05,nv)*.7); tint=mix(tint,vec3(.75,.42,.16),pow(1.-nv,6.)*.6);' : ''} col=tint*(foil*${f(0.75 + 0.45 * metal)}+lit*.34)*(.72+.4*groove); col=mix(col,vec3(1.)*foil,.25*pow(1.-nv,5.));` : 'col=base*lit*(.8+.33*groove);'}
      ${coat ? `{ float F=(.05+.75*pow(1.-nv,5.))*${f(coat)}; col=col*(1.-F*.5)+env(back*reflect(-E,N),.07)*F*shade+keyC*nl*pow(max(dot(N,H),0.),150.)*1.5*${f(coat)}; }` : ''}
      ${fur ? `col+=base*lit*pow(1.-nv,2.5)*${f(fur)};` : ''} ${own ? `col+=base*${f(own)};` : ''} ${extra}
      outgoingLight=${hero ? 'col' : 'haze(col,far,vHigh)'}; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = function () { return key + (this.userData.steady ? 's' : '') + (this.transparent ? 't' : '') + (this.side === THREE.DoubleSide ? '2' : ''); };
  return m;
}
export const bright = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

export function materials() {
  const T = paint(), std = (color, o = {}, p = {}) => finish(new THREE.MeshLambertMaterial({ color, ...p }), o), of = (map, o = {}, p = {}) => finish(new THREE.MeshLambertMaterial({ map, ...p }), o), enamel = (color, cut, o = {}) => std(color, { glass: 1, coat: 1, blur: 0.38, cut: T[cut], deep: 0.95, ...o }), brass = (o = {}, c = '#e0a94e') => std(c, { metal: 1, blur: 0.3, ...o }), tone = (o, p = {}) => finish(new THREE.MeshLambertMaterial({ vertexColors: true, ...p }), o), big = (t, x, y = x) => { const q = t.clone(); q.repeat.set(x, y); q.needsUpdate = true; return q; };
  const M = {
    T, parquet: of(T.parquet, { coat: 0.6 }), skirting: std('#5a2f1a', { coat: 0.7 }), case: of(T.walnut, { coat: 0.8 }), slate: of(T.slate, { coat: 0.35 }), carpet: of(T.carpet, { fur: 0.35 }), pine: of(T.pine, { coat: 0.3 }),
    emerald: enamel('#0fa268', 'barley'), royal: enamel('#2458d8', 'waves'), amber: enamel('#ee8f16', 'rays'), crimson: enamel('#d01c34', 'basket'), violet: enamel('#7a34c8', 'hobnail'), teal: enamel('#0f9aa6', 'scales'), rose: enamel('#e85a8c', 'flame'), ivory: std('#dcc896', { coat: 0.7, cut: T.linen, deep: 0.8 }), night: enamel('#18246e', 'heavens', { deep: 0.7 }),
    brass: brass({ cut: T.brushed, deep: 0.5 }), gold: brass({ blur: 0.2 }, '#f0b752'), gilt: brass({ blur: 0.2 }, '#f2bd5c'), rail: brass({ blur: 0.14 }, '#e8b053'), gate: std('#d8283a', { coat: 1, own: 0.12 }), wheel: brass({ cut: T.perlage, tile: 3.2, deep: 0.6, blur: 0.38 }, '#e6c07c'), steel: std('#9db2d2', { metal: 1, cut: T.perlage, tile: 2.4, deep: 0.5, blur: 0.3 }), spring: std('#3f62c8', { metal: 1, blur: 0.18, heat: 1 }), tooth: std('#c4cede', { metal: 1, cut: T.brushed, deep: 0.6, blur: 0.26 }), hand: std('#2c4cc0', { metal: 1, blur: 0.2, heat: 1, coat: 0.5 }),
    ...Object.fromEntries(['mercury', 'venus', 'earth', 'mars', 'jove', 'saturn', 'uranus', 'neptune'].map((k) => [k, of(T[k], { coat: 1, own: 0.1 })])), sunface: of(T.sun, { coat: 0.8, own: 0.35 }), face: of(T.face, { coat: 1, own: 0.05 }), jack: brass({}, '#d8843e'), markStop: of(T.markStop, { coat: 1, own: 0.35 }), markS: of(T.markS, { coat: 1, own: 0.35 }), markF: of(T.markF, { coat: 1, own: 0.35 }),
    // for the scenery: whatever colour the shape itself has
    metal: tone({ metal: 1, blur: 0.28 }), paint: tone({ coat: 0.8 }), matt: tone({}), fur: tone({ fur: 0.9 }), glow: tone({ own: 1.1 }), blued: tone({ metal: 1, blur: 0.18, heat: 1 }), gears: tone({ metal: 1, blur: 0.4, spin: 1, round: 0.5 }), turned: tone({ metal: 1, blur: 0.25, round: 0.35 }), clockface: of(T.face, { coat: 1, own: 0.12 }), wire: std('#c8d0dc', { metal: 1, blur: 0.15 }), bait: std('#ffcf3a', { coat: 0.4, own: 0.12 }), walnut: of(T.walnut, { coat: 0.8 }), woody: of(big(T.walnut, 0.25), { coat: 0.7 }), plate: std('#b98a48', { metal: 1, blur: 0.4, cut: T.perlage, tile: 6, deep: 0.8 }), rug: of(T.carpet, { fur: 0.3 }), glass: new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
    pane: tone({ coat: 1, own: 0.3 }, { transparent: true, opacity: 0.55, depthWrite: false }),
    rubyg: std('#ff1f45', { glass: 1, coat: 1, blur: 0.12, own: 0.22 }, { flatShading: true }),
  };
  varnish(M, 'emerald royal amber crimson violet teal rose night ivory', { k: 0.85, soft: 0.5 }); varnish(M, 'parquet slate', { k: 0.55, soft: 1.2 }); varnish(M, 'wheel steel brass gold', { k: 0.5, soft: 0.9, metal: 0.8 });
  M.border = M.edge = M.brass; M.under = M.case; return M;
}
