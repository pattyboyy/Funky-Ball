// Paint and light for the kitchen: a cartoon from the days when they were painted on celluloid. Every colour comes in three flat shades with hard edges between them,
// the edges break up into printers' dots, food shines in hard white spots, and the outlines (see pen.js) are inked on last.
import * as THREE from 'three';
import { varnish } from '../../glass.js';
import { lend, BALL } from '../../bend.js';
import { paint } from './paint.js';

const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
// The state of the room: where the lamp is; lit, half-lit and shaded, as factors on every colour; the light along the edge of what is in shadow; the haze, where it begins, how thick, and how fast it thickens below.
export const ROOM = { ballAt: BALL, roomTime: { value: 0 }, lampW: v3(-0.4, 0.8, 0.45), keyC: v3(1.08, 1, 0.9), midC: v3(0.74, 0.66, 0.76), shadeC: v3(0.36, 0.29, 0.52), rimC: v3(0.3, 0.55, 0.7), fogC: v3(0.12, 0.08, 0.16), fogD: { value: new THREE.Vector3(26, 0.008, 0.016) } };
export const HASH = 'float h1(float n){ return fract(sin(n*91.345)*47453.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }\n';
export const HEAD = 'uniform vec3 ballAt, lampW, keyC, midC, shadeC, rimC, fogC, fogD; uniform float roomTime;\n', HAZE = 'vec3 haze(vec3 c, float far, float y){ return mix(fogC,c,exp(-max(far-fogD.x,0.)*fogD.y-max(ballAt.y-9.-y,0.)*fogD.z)); }\n';

// Paints a material (a Lambert one: the light in the scene only says what is lit and what is not). `own`: a light of its own. `gloss`: hard white shine, `tight`: how small it is. `rim`: a line of cool light round the dark side, for round things.
// `dots`: how much the edges of shadows break up. `sway`: moves in the steam, more towards uv.y = 1. `flow`: its picture runs along v. `spin`: its picture turns. `hero`: neither hazed nor shaded by the room.
export function cel(m, { own = 0, gloss = 0, tight = 0.94, rim = 0, dots = 1, sway = 0, flow = 0, spin = 0, hero = 0, extra = '' } = {}) {
  const f = (x) => x.toFixed(3), key = `cel${[own, gloss, tight, rim, dots, sway, flow, spin, hero, extra].join('|')}`;
  m.onBeforeCompile = function (s) {
    lend(this, s); Object.assign(s.uniforms, ROOM);
    s.vertexShader = 'varying vec3 vOwn, vOwnN; varying float vHigh; uniform float roomTime;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvOwn=position; vOwnN=normal; vHigh=(cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz).y;');
    if (sway) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float h=uv.y; vec3 o=position; transformed.x+=${f(sway)}*h*(sin(roomTime*1.3+o.x*.5+o.z*.4)+.4*sin(roomTime*3.1+o.z)); transformed.z+=${f(sway * 0.7)}*h*sin(roomTime*1.1+o.z*.6+o.x*.3); }`);
    if (flow || spin) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', flow ? `diffuseColor*=texture2D(map,vMapUv-vec2(0.,roomTime*${f(flow)}));` : `{ vec2 q=vMapUv-.5; float a=roomTime*${f(spin)}; diffuseColor*=texture2D(map,mat2(cos(a),-sin(a),sin(a),cos(a))*q+.5); }`);
    s.fragmentShader = `varying vec3 vOwn, vOwnN; varying float vHigh; ${HEAD}${HAZE}` + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 base=max(diffuseColor.rgb,vec3(.004)), N=normalize(normal), E=normalize(vViewPosition), L=normalize((viewMatrix*vec4(lampW,0.)).xyz); float nl=dot(reflectedLight.directDiffuse,vec3(.3333))/dot(base,vec3(.3333)), nv=abs(dot(N,E)), far=length(vViewPosition);
      ${dots ? `{ vec3 an=abs(vOwnN); vec2 q=an.y>.6?vOwn.xz:(an.x>an.z?vOwn.zy:vOwn.xy); q=mat2(.7071,-.7071,.7071,.7071)*q*${f(hero ? 34 : 5.2)}; float w=fwidth(q.x)+fwidth(q.y); nl+=(.42-length(fract(q)-.5))*.42*${f(dots)}*(1.-smoothstep(.3,.8,w)); }` : ''}
      float a=smoothstep(.13,.17,nl), b=smoothstep(.50,.54,nl); vec3 col=base*mix(mix(${hero ? 'vec3(.52,.44,.62)' : 'shadeC'},${hero ? 'vec3(.84,.78,.84)' : 'midC'},a),${hero ? 'vec3(1.06,1.02,.98)' : 'keyC'},b)${own ? `+base*${f(own)}` : ''};
      ${rim ? `col+=rimC*(base*.7+.3)*smoothstep(.66,.70,1.-nv)*${f(rim)}*(1.-.7*b);` : ''}
      ${gloss ? `{ float sp=dot(reflect(-E,N),L); float hi=smoothstep(${f(tight)},${f(tight + 0.012)},sp)*step(.08,nl); col=mix(col,vec3(1.12,1.10,1.02),hi*${f(gloss)}); col+=base*.22*smoothstep(${f(tight - 0.2)},${f(tight - 0.17)},sp)*${f(gloss)}*step(.08,nl); }` : ''} ${extra}
      outgoingLight=${hero ? 'col' : 'haze(col,far,vHigh)'}; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = function () { return key + (this.userData.steady ? 's' : '') + (this.transparent ? 't' : ''); };
  return m;
}
export const bright = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

export function materials() {
  const T = paint(), std = (color, o = {}, p = {}) => cel(new THREE.MeshLambertMaterial({ color, ...p }), o), of = (map, o = {}, p = {}) => cel(new THREE.MeshLambertMaterial({ map, ...p }), o), two = { side: THREE.DoubleSide }, dyed = (o = {}, p = {}) => cel(new THREE.MeshLambertMaterial({ vertexColors: true, ...p }), o), scaled = (t, x, y) => { const q = t.clone(); q.repeat.set(x, y); q.needsUpdate = true; return q; };
  const M = {
    T, carton: of(T.carton), cartonside: std('#a3968a'), glass: of(T.glass, { gloss: 0.7, own: 0.12 }), steel: of(T.steel, { gloss: 0.55, tight: 0.9 }), steelside: of(T.steelside, { gloss: 0.3, tight: 0.9 }), trim: std('#e8392c', { gloss: 0.8 }), board: of(T.board), boardside: std('#c08c50'), shelf: of(T.shelf), shelfside: std('#6b3a26'), cloth: of(T.cloth), clothside: std('#f4ead2'), table: of(T.table, { gloss: 0.6, tight: 0.92 }), tableside: std('#5e1714', { gloss: 0.4 }), gilt: std('#f6bd3a', { gloss: 0.8, own: 0.06 }), gold: std('#f6bd3a', { gloss: 0.8, own: 0.06 }),
    dough: of(T.dough), flour: std('#fffaf0', { own: 0.05 }), noodle: of(T.noodle, { gloss: 0.8, tight: 0.95, own: 0.06 }), slurp: of(T.slurp, { gloss: 0.8, tight: 0.94, own: 0.1, flow: 0.9 }), plate: of(T.plate, { gloss: 0.7 }), platerim: std('#2f58b8', { gloss: 0.7 }), radish: of(T.radish, { gloss: 0.5 }), grater: of(T.grater, { gloss: 0.4, tight: 0.9 }), tooth: std('#dfe8f4', { gloss: 0.9, tight: 0.85 }), rope: of(scaled(T.noodle, 1, 0.5), { gloss: 0.8, own: 0.08 }), iron: of(T.iron, { gloss: 0.8, tight: 0.93 }), soot: std('#2a2838', { rim: 0.8 }), sieve: of(T.sieve, { gloss: 0.3 }),
    bamboo: of(T.bamboo), weave: of(T.weave), cane: std('#d9a654'), vent: of(T.vent, { own: 0.25 }), griddled: of(T.griddled), batter: std('#f9dfa0'), lacquer: of(T.lacquer, { gloss: 0.9 }), lacquerb: of(T.lacquerb, { gloss: 0.9 }), chute: of(T.chute, { gloss: 0.9, tight: 0.92, own: 0.05 }), bowl: of(T.bowl, { gloss: 0.5 }), bowlrim: std('#c3d0e2', { gloss: 0.8, tight: 0.9 }), saucer: of(T.saucer, { gloss: 0.7 }), sponge: of(T.sponge), scour: std('#3f9a5a'), pot: of(T.pot, { gloss: 0.7 }), foam: of(T.foam, { own: 0.12 }),
    tray: of(T.tray, { gloss: 0.8, tight: 0.92 }), trayrim: std('#d8332a', { gloss: 0.8 }), susana: of(T.susana, { gloss: 0.5, tight: 0.93 }), susanb: of(T.susanb, { gloss: 0.5, tight: 0.93 }), nori: of(T.nori, { gloss: 0.4 }), wakame: std('#2f7a4a', { gloss: 0.7 }), gate: std('#ff5a36', { own: 0.25, gloss: 0.6 }), topping: of(T.naruto, { gloss: 0.6 }),
    chashu: of(T.chashu, { gloss: 0.8 }), naruto: of(T.naruto, { gloss: 0.6 }), corn: of(T.corn, { gloss: 0.8 }), menma: of(T.menma, { gloss: 0.6 }),
    // the room and what stands about in it
    floor: of(T.floor, { gloss: 0.35, tight: 0.9 }), tiles: of(T.tiles, { gloss: 0.4, tight: 0.92 }), panel: of(T.panel), menu: of(T.menu, { dots: 0.4, own: 0.08 }), goods: cel(new THREE.MeshLambertMaterial({ map: T.goods, vertexColors: true }), { rim: 0.35, gloss: 0.35, tight: 0.95 }), noren: of(T.noren, { sway: 0.16, own: 0.08 }, two), lamp: of(T.lantern, { own: 0.9, dots: 0 }), paper: of(T.paper, { own: 0.1 }, two), sign: of(T.sign, { own: 0.5, dots: 0 }),
    dyed: dyed({ rim: 0.35, own: 0.03 }), wet: dyed({ rim: 0.4, gloss: 0.85, own: 0.05 }), sheer: dyed({ own: 0.1 }, two), metalwork: dyed({ gloss: 0.8, tight: 0.88, rim: 0.4 }),
    white: std('#fffaf0'), cream: std('#f6e8c8'), red: std('#d8332a'), black: std('#2a2436'), wood: std('#a8683a'), brown: std('#6b3a26'), jade: std('#2f9a7a'), blue: std('#2f58b8'), yellow: std('#f8c83a'), green: std('#4f9a3f'), pink: std('#f78fa8'), chrome: std('#cfdaea', { gloss: 0.9, tight: 0.88, rim: 0.4 }),
    frostrib: std('#dff2fa'), flourdot: std('#fffaf0'), dyedtint: std('#ffffff', { rim: 0.3 }), butter: std('#ffe27a', { gloss: 0.9, own: 0.08 }), plateset: std('#f4f9ff', { gloss: 0.8, tight: 0.9 }), china: std('#fffaf0', { gloss: 0.6, tight: 0.94, rim: 0.4 }), bubble: std('#e6fbff', { gloss: 1, tight: 0.86, own: 0.3, dots: 0 }, { transparent: true, opacity: 0.38, depthWrite: false }),
    ember: bright(2.2, 0.55, 0.12), glowcold: bright(1.5, 2.1, 2.3), dark: bright(0.02, 0.014, 0.03), glow: bright(2.4, 1.5, 0.6), flame: bright(0.5, 1.1, 2.6),
  };
  for (const k of ['white', 'cream', 'red', 'black', 'wood', 'brown', 'jade', 'blue', 'yellow', 'green', 'pink', 'frostrib', 'flourdot']) M[k].userData.into = 'dyed';
  varnish(M, 'table lacquer lacquerb tray susana susanb chute', { k: 0.55, soft: 0.5 }); varnish(M, 'steel iron plate slurp noodle', { k: 0.45, soft: 1 });
  M.lacquerw = M.lacquer; M.goodsw = M.goods; M.border = M.trim; M.under = M.steelside; return M;
}
