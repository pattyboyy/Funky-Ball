// Lacquer, chrome and lit plastic, in a dark room. Hardly any of the light in here comes from a lamp overhead: it comes from hundreds of small coloured bulbs, and they are real ones as far as the
// table is concerned. Each has thrown its light into a chart of the whole course beforehand, in two parts that take turns, so everything that stands or rolls near one is lit by it, in step with the
// music; and none of them comes on until the machine has woken up that far.
import * as THREE from 'three';
import { varnish } from '../../glass.js';
import { lend, BALL } from '../../bend.js';
import { paint } from './paint.js';

const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
// Where the ball is; the time, and the time by the table's own clock; the light from above and what lies in the shade; the haze, where it begins and how thick; how far along the course the lamps are on; whether there is any
// current; how bright each half of the lamps is just now; whether she is under the playfield; and the charts of the lamps: two of colours, and one that says how high up the nearest road is and how far along the course.
export const AIR = { ballAt: BALL, airTime: { value: 0 }, simT: { value: 0 }, sunW: v3(0.2, 0.9, 0.3), keyC: v3(1, 1, 1), skyC: v3(0.4, 0.4, 0.5), lowC: v3(0.2, 0.15, 0.2), fogC: v3(0.05, 0.02, 0.08), fogD: { value: new THREE.Vector2(40, 0.006) }, lead: { value: 60 }, power: { value: 1 }, chase: { value: new THREE.Vector2(1, 1) }, underW: { value: 0 }, lampA: { value: null }, lampB: { value: null }, lampI: { value: null }, lampBox: { value: new THREE.Vector4(-215, -480, 1 / 265, 1 / 510) }, lampL: { value: 2100 } };
export const HEAD = 'uniform vec3 ballAt, sunW, keyC, skyC, lowC, fogC; uniform vec2 fogD, chase; uniform float airTime, simT, lead, power, underW, lampL; uniform sampler2D lampA, lampB, lampI; uniform vec4 lampBox;\n';
export const LAMPS = `float awake(float s){ return smoothstep(lead+4.,lead-6.,s); }
vec3 lampsAt(vec3 w, out float on){ vec2 q=(w.xz-lampBox.xy)*lampBox.zw; vec4 i=texture2D(lampI,q); float h=i.x*80.-40.; on=awake(i.y*lampL); vec3 a=texture2D(lampA,q).rgb, b=texture2D(lampB,q).rgb; return (a*a*chase.x+b*b*chase.y)*1.75*(.1+.9*on)*power*exp(-max(0.,abs(w.y-h-.6)-1.4)*.3); }\n`;
export const HAZE = 'vec3 haze(vec3 c, float far){ return mix(c,fogC,1.-exp(-max(far-fogD.x,0.)*fogD.y)); }\n', HASH = 'float h1(float n){ return fract(sin(n*91.345)*47453.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }\n';
// What a polished thing sees when it looks that way: the lit glass at the head of the table, two neon tubes on the ceiling, a strip light, and rows of bulbs. `b`: how blurred, from 0 to 1.
export const ENV = `vec3 env(vec3 d, float b){ float e=.02+b*.42, up=d.y, az=atan(d.x,-d.z); vec3 c=mix(vec3(.075,.04,.075),vec3(.06,.07,.17),smoothstep(-.4,.9,up));
  if(underW<.999){ float g=smoothstep(.62+e,.62-e,abs(az))*smoothstep(-.03-e,.05+e,up)*smoothstep(.6+e,.6-e,up); vec3 a=c+mix(vec3(2.1,1.05,.3),vec3(1.4,.3,.95),smoothstep(.08,.55,up))*g*(.25+.75*power)*mix(1.,.5,b);
    vec2 k=d.xz/max(up,.08); float sky=smoothstep(.1,.32,up)*mix(1.,.45,b); a+=vec3(2.7,.4,1.4)*smoothstep(.1+e*1.7,.0,abs(k.x+1.15))*sky+vec3(.25,1.7,2.4)*smoothstep(.1+e*1.7,.0,abs(k.x-1.15))*sky; a+=vec3(1.5,1.45,1.6)*smoothstep(.9-e,.985,up);
    float n=az*8., fine=smoothstep(.2,.8,fwidth(n)), soft=max(b,fine); a+=mix(vec3(2.,1.35,.5),vec3(2.,.5,.45),step(.5,fract(floor(n+.5)*.5)))*smoothstep(.05+e*.4,.0,abs(up-.14))*pow(.5+.5*cos(n*6.2832),mix(9.,1.,soft))*power*mix(1.,.45,soft); c=mix(a,c,underW); }
  if(underW>.001){ vec2 k=d.xz/max(abs(up),.1)*1.4; vec2 f=fract(k)-.5; c+=mix(vec3(2.6,1.3,.4),vec3(2.2,.35,.2),step(.6,h2(floor(k))))*smoothstep(.2+e*.6,.02,length(f))*smoothstep(.05,.3,up)*underW*mix(1.,.5,b); c+=vec3(.55,.24,.08)*smoothstep(-.2,.6,up)*underW; }
  return c; }\n`;

// Finishes a material (a Lambert one: the light in the scene only says how much of the strip light falls on it).
// `metal`: its colour is in the reflection. `blur`: how far from a mirror. `coat`: lacquer on top. `print`: stencils, printed in `inks` over whatever is there; `size` metres to the repeat each way, or 0 to go by uv.
// `lit`: plastic with a lamp behind it, which is on once the machine is awake there. `own`: a light of its own, always on. `bulb`: every copy says how far along the course it is and which half of the lamps it belongs to.
// `hero`: no haze, and always lit. `fur`: soft at the edges. `line`: how strong the black line is.
const rgb = (h) => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(',')})`; };
export function finish(m, { metal = 0, blur = 0.25, coat = 0, print = null, inks = null, size = 0, lit = 0, own = 0, bulb = 0, hero = 0, fur = 0, line = 1, grain = null, extra = '' } = {}) {
  const f = (x) => x.toFixed(3), key = `tilt${[metal, blur, coat, !!print, inks, size, lit, own, bulb, hero, fur, line, !!grain, extra].join('|')}`;
  m.onBeforeCompile = function (s) {
    lend(this, s); Object.assign(s.uniforms, AIR); if (print) s.uniforms.printT = { value: print }; if (grain) s.uniforms.grainT = { value: grain };
    s.vertexShader = `varying vec3 vWorld; varying vec2 vCut; varying vec2 vLamp; ${bulb ? 'attribute vec2 lamp;' : ''}\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vCut=uv; vLamp=${bulb ? 'lamp' : 'vec2(0.)'}; { vec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvWorld=(modelMatrix*wp).xyz; }`);
    s.fragmentShader = `varying vec3 vWorld; varying vec2 vCut; varying vec2 vLamp; ${print ? 'uniform sampler2D printT;' : ''} ${grain ? 'uniform sampler2D grainT;' : ''} ${HEAD}${LAMPS}${HAZE}${HASH}${ENV}` + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 base=max(diffuseColor.rgb,vec3(.003)); float nl=dot(reflectedLight.directDiffuse,vec3(.3333))/dot(base,vec3(.3333)); vec3 N=normalize(normal), E=normalize(vViewPosition), U=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), L=normalize((viewMatrix*vec4(sunW,0.)).xyz); float steep=max(dot(N,L),0.), sun=mix(1.,clamp(nl/max(steep,.01),0.,1.),smoothstep(.4,.65,steep)), shade=mix(.58,1.,sun); nl=min(steep,1.)*sun; float far=length(vViewPosition), nv=max(dot(N,E),0.), up=dot(N,U), on; mat3 back=transpose(mat3(viewMatrix));
      ${grain ? `base*=texture2D(grainT,vCut*${size ? '.42' : 'vec2(1.,1.)'}).rgb*1.12;` : ''}
      ${print ? `{ vec2 q=${size ? `vCut*vec2(${size.map((w) => f(3 / w)).join(',')})+.5` : 'vCut'}; vec4 p=texture2D(printT,q), w=clamp(fwidth(p)*.75,.015,.5), a=smoothstep(.5-w,.5+w,p), o=smoothstep(.2-w,.2+w,p)*${f(line)}; vec3 ink=vec3(.018,.008,.022);
        ${inks.map((c, i) => (c ? `base=mix(mix(base,ink,o.${'xyzw'[i]}),${rgb(c)},a.${'xyzw'[i]});` : '')).join('\n')} }` : ''}
      vec3 lamps=${hero ? 'vec3(0.)' : 'lampsAt(vWorld,on)'}; ${hero ? 'on=1.;' : ''} vec3 glow=lamps*(.55+.45*max(up,0.)), lit=mix(lowC,skyC,smoothstep(-.9,.8,up))+keyC*nl+glow, H=normalize(L+E), col; 
      ${metal ? `{ vec3 foil=env(back*reflect(-E,N),${f(blur)})*shade+keyC*nl*pow(max(dot(N,H),0.),${f(16 + 70 * (1 - blur))})*2.4+glow*.8; vec3 body=base*(foil*${f(0.8 + 0.4 * metal)}+lit*.3); col=mix(base*lit,body,${f(metal)}); col=mix(col,foil,.3*pow(1.-nv,5.)); }` : 'col=base*lit;'}
      ${coat ? `{ float F=(.035+.42*pow(1.-nv,5.))*${f(coat)}; col=col*(1.-F*.6)+env(back*reflect(-E,N),.05)*F*shade+keyC*nl*pow(max(dot(N,H),0.),170.)*1.6*${f(coat)}+lamps*F*.7; }` : ''}
      ${lit ? `col+=base*(.06+power*on*(.55+.45*chase.x))*${f(lit)};` : ''} ${bulb ? `{ float k=awake(vLamp.x)*power*(vLamp.y<.5?chase.x:vLamp.y<1.5?chase.y:1.); col=base*(.16+${f(bulb)}*k)+vec3(1.)*k*pow(nv,3.)*${f(bulb * 0.32)}+env(back*reflect(-E,N),.1)*.12; }` : ''}
      ${fur ? `col+=base*lit*pow(1.-nv,2.5)*${f(fur)};` : ''} ${own ? `col+=base*${f(own)};` : ''} ${extra}
      outgoingLight=${hero ? 'col' : 'haze(col,far)'}; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = function () { return key + (this.userData.steady ? 's' : '') + (this.transparent ? 't' : '') + (this.side === THREE.DoubleSide ? '2' : ''); };
  return m;
}

// Works out the charts. Each lamp is { p, c, r, half }: where, its colour, how far it reaches, and which half of the lamps it goes with.
export function chart(level, lamps) {
  const W = 256, H = 512, x0 = -215, z0 = -480, dx = 265 / W, dz = 510 / H, sum = [new Float32Array(W * H * 3), new Float32Array(W * H * 3)], info = new Uint8Array(W * H * 4), c = new THREE.Color();
  for (const q of lamps) { c.set(q.c); const R = q.r ?? 6, A = sum[q.half ? 1 : 0], k = q.k ?? 1, i0 = Math.max(0, Math.floor((q.p[0] - R - x0) / dx)), i1 = Math.min(W - 1, Math.ceil((q.p[0] + R - x0) / dx)), j0 = Math.max(0, Math.floor((q.p[2] - R - z0) / dz)), j1 = Math.min(H - 1, Math.ceil((q.p[2] + R - z0) / dz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(x0 + (i + 0.5) * dx - q.p[0], z0 + (j + 0.5) * dz - q.p[2]) / R; if (d >= 1) continue; const v = k * (1 - d * d) ** 2, n = (j * W + i) * 3; A[n] += c.r * v; A[n + 1] += c.g * v; A[n + 2] += c.b * v; } }
  // how high the nearest road is, and how far along it one would be
  const pts = level.line.filter((q, i) => i % 3 === 0 && !q.open), cell = 16, grid = new Map(); for (const q of pts) { const k = `${Math.floor(q.p[0] / cell)},${Math.floor(q.p[2] / cell)}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + (i + 0.5) * dx, z = z0 + (j + 0.5) * dz, a = Math.floor(x / cell), b = Math.floor(z / cell); let best = null, d = 1e9; for (let r = 0; r < 12 && (!best || d > ((r - 1) * cell) ** 2); r++) for (let u = a - r; u <= a + r; u++) for (let v = b - r; v <= b + r; v++) { if (Math.max(Math.abs(u - a), Math.abs(v - b)) !== r) continue; for (const q of grid.get(`${u},${v}`) ?? []) { const e = (q.p[0] - x) ** 2 + (q.p[2] - z) ** 2 + (q.p[1] < -5 ? 400 : 0); if (e < d) { d = e; best = q; } } } const n = (j * W + i) * 4; info[n] = Math.min(255, Math.max(0, (((best?.p[1] ?? 0) + 40) / 80) * 255)); info[n + 1] = ((best?.s ?? 0) / level.length) * 255; info[n + 3] = 255; }
  const tex = (a) => { const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, pack = (A) => { const o = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.min(255, 255 * Math.sqrt(A[i * 3 + k] / 2.6)); o[i * 4 + 3] = 255; } return tex(o); };
  AIR.lampA.value = pack(sum[0]); AIR.lampB.value = pack(sum[1]); AIR.lampI.value = tex(info); AIR.lampL.value = level.length;
}

const O = '#f0641a', Y = '#f8b81e', TEAL = '#12a09a', PINK = '#e0246e', PURPLE = '#6a2cb0', CREAM = '#fff0d0', SKY = '#2f86e0', RED = '#e0251f', BROWN = '#7a2f12', LIME = '#9ac81e', NAVY = '#1c2468';
// The inks for each road, in the order they go on, the size of the pattern, and what is underneath: maple, a painted board, or steel.
const INKS = { lane: [[O, Y, RED, CREAM], 0, 'maple'], skill: [[PINK, SKY, Y, CREAM], [13.2, 13.2], 'maple'], crop: [[O, PINK, Y, CREAM], [12, 12], '#2a8f8a'], spin: [[PURPLE, O, Y, CREAM], [12, 12], 'maple'], apron: [[RED, Y, CREAM, NAVY], [12, 12], '#2f6fd0'], bank: [[RED, Y, TEAL, CREAM], [12, 12], 'maple'], hook: [[Y, PINK, SKY, CREAM], [12, 12], '#5a2aa0'], wireend: [[RED, Y, null, null], [12, 12], 'steel'], magnet: [[SKY, PINK, Y, CREAM], [12, 16], '#1f2f7a'], steelway: [[TEAL, Y, PINK, null], [12, 12], CREAM], kick: [[PINK, Y, TEAL, CREAM], [13, 16], 'maple'], multi: [[O, SKY, Y, CREAM], [12, 12], '#c81e5a'], tiltway: [['#241a20', RED, CREAM, null], [12, 12], Y], reelway: [[TEAL, Y, NAVY, null], [12, 12], CREAM], head: [[O, RED, Y, CREAM], [12, 12], '#f8a01e'], tray: [[RED, Y, NAVY, RED], [12, 12], 'steel'], hood: [[RED, SKY, Y, '#3a2418'], [12, 12], 'ply'], baize: [[Y, null, CREAM, null], [18, 18], '#0f7a4a'], tiltring: [[Y, O, '#241a20', CREAM], 0, '#c81e2a'], table: [['#3a2aa8', '#e0246e', '#f0801e', '#ffd860'], 0, '#241a78'] };
export const LAMPC = { coin: ['#ffb040', '#ff5a30'], lane: ['#ffb040', '#ff4a6a'], skill: ['#ff5aa0', '#4ab0ff'], crop: ['#ffc040', '#40e0c8'], spin: ['#c070ff', '#ffa030'], flip: ['#ff5040', '#ffd860'], drop: ['#40e0c0', '#ff6040'], hook: ['#ffe04a', '#e060ff'], wire: ['#ffb858', '#58c8ff'], pins: ['#ffd070', '#70ff9a'], hood: ['#ff9a40', '#ff4020'], magnet: ['#50a0ff', '#ff50b0'], cradle: ['#40e8d0', '#ffd060'], kick: ['#ff50a0', '#ffd040'], multi: ['#ff9030', '#50b0ff'], tilt: ['#ffd030', '#ff3020'], roll: ['#40e0c8', '#ffb840'], head: ['#ffc840', '#ff6030'] };

export function materials() {
  const T = paint(), std = (color, o = {}, p = {}) => finish(new THREE.MeshLambertMaterial({ color, ...p }), o), tone = (o, p = {}) => finish(new THREE.MeshLambertMaterial({ vertexColors: true, ...p }), o), chrome = (c = '#cdd4e2', o = {}) => std(c, { metal: 1, blur: 0.1, ...o });
  const road = ([inks, size, under], k) => { const wood = under === 'maple' || under === 'ply'; return std(wood ? '#ffffff' : under === 'steel' ? '#b8c0d0' : under, { print: T[k], inks, size, grain: wood ? T[under] : null, coat: k === 'baize' || k === 'hood' ? 0 : 1, fur: k === 'baize' ? 0.6 : 0, metal: under === 'steel' ? 0.7 : 0, blur: 0.45, line: k === 'baize' ? 0 : 1 }); };
  const M = {
    T, ...Object.fromEntries(Object.entries(INKS).map(([k, q]) => [k, road(q, k)])),
    ply: std('#ffffff', { grain: T.ply, coat: 0.15 }), cabinet: std('#c8203a', { coat: 1 }), rail: chrome('#d4dbe8', { blur: 0.06 }), guide: chrome('#cdd6e6'), trim: std('#f4c040', { metal: 0.8, blur: 0.25, coat: 0.5 }), gold: chrome('#ffd27a', { blur: 0.2 }), gilt: chrome('#e8ecf6', { blur: 0.05 }), brass: chrome('#f0b04a', { blur: 0.2 }), wire: chrome('#dfe5f0', { blur: 0.08, own: 0.06 }), solenoid: std('#b85a24', { metal: 0.7, blur: 0.3 }), rubber: std('#f4efe4', { fur: 0.2 }),
    lift: std('#e8353a', { coat: 1 }), reel: finish(new THREE.MeshLambertMaterial({ map: T.digits }), { coat: 0.8, own: 0.12 }), reelside: std('#3a3f4c', { metal: 0.7, blur: 0.4 }), chime: chrome('#ffd884', { blur: 0.16, own: 0.08 }), chimeside: chrome('#e0a040'),
    // for the scenery: whatever colour the shape itself has
    chromes: tone({ metal: 1, blur: 0.08 }), metal: tone({ metal: 0.9, blur: 0.3 }), paint: tone({ coat: 1 }), matt: tone({}), plastic: tone({ coat: 1, lit: 1.1 }), glow: tone({ own: 1.5 }), bulb: tone({ bulb: 3 }), insert: tone({ bulb: 1.5 }), band: tone({ fur: 0.25 }), skin: tone({ fur: 0.35, own: 0.1 }),
    glasses: new THREE.MeshBasicMaterial({ color: '#bcd0ff', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }),
  };
  for (const k of Object.keys(INKS)) if (k !== 'baize' && k !== 'hood') varnish(M, k, { k: INKS[k][2] === 'steel' ? 0.8 : 0.72, soft: 0.4, metal: INKS[k][2] === 'steel' ? 0.6 : 0 }); // under a dozen coats of varnish
  M.border = M.edge = M.trim; M.under = M.ply; M.tile = M.lane; return M;
}
