// The sky, which is eight sheets of paper with a hole cut in each, one behind the other, round a paper sun; the hills along the edge of it; and the ground, which is one very large sheet with the
// creases of a map in it, and follows the road down a little way below. It is dawn when Millie falls off the table, and dawn again when she gets back.
import * as THREE from 'three';
import { V } from '../../kit.js';
import { clamp } from '../../shapes.js';
import { AIR, HEAD, HASH, bright } from './look.js';
import { fold } from './origami.js';
import { NAMES } from './paint.js';

const lin = (h) => { const n = parseInt(h.slice(1), 16); return V(((n >> 16) / 255) ** 2.2, (((n >> 8) & 255) / 255) ** 2.2, ((n & 255) / 255) ** 2.2); }, hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// The light half way through each land: the haze, what the sun adds, what the sky adds and what the ground gives back; the sheets of the sky from the sun outwards; how thick the haze is; how high the sun is as a lamp, how high it hangs, and which way round (180 is straight ahead at the start); and how dark it has got.
const LIGHT = {
  first: ['#f6cbb4', [0.8, 0.6, 0.42], [0.47, 0.47, 0.6], [0.5, 0.36, 0.38], ['#fff3cf', '#fbb594', '#8db2dc'], 0.0078, 40, 8, 160, 0], press: ['#f3d8c0', [0.8, 0.64, 0.47], [0.47, 0.5, 0.62], [0.47, 0.38, 0.38], ['#fff5d6', '#f9cda4', '#7db4e0'], 0.0074, 44, 11, 166, 0], shops: ['#e6e2d2', [0.8, 0.68, 0.52], [0.46, 0.53, 0.64], [0.44, 0.41, 0.4], ['#fff8dc', '#c4e2e2', '#5aa8de'], 0.0074, 48, 14, 172, 0],
  leap: ['#c8e8e2', [0.79, 0.72, 0.54], [0.44, 0.56, 0.62], [0.36, 0.45, 0.38], ['#fffce4', '#a6dfe4', '#3f9cde'], 0.0070, 52, 16, 178, 0], mills: ['#d2eaf2', [0.8, 0.73, 0.56], [0.45, 0.55, 0.67], [0.43, 0.42, 0.4], ['#fffde6', '#96d6f2', '#2f86da'], 0.0064, 54, 17, 184, 0], atlas: ['#ecE6ce', [0.8, 0.71, 0.52], [0.46, 0.54, 0.6], [0.44, 0.42, 0.36], ['#fff9de', '#f4dfa8', '#52a6cc'], 0.0068, 54, 17, 188, 0],
  fans: ['#f6d6da', [0.8, 0.68, 0.54], [0.5, 0.5, 0.64], [0.5, 0.38, 0.42], ['#fff6e8', '#fac4ce', '#8ea4e0'], 0.0068, 52, 16, 192, 0], plane: ['#c4e2f6', [0.82, 0.75, 0.6], [0.44, 0.55, 0.7], [0.4, 0.46, 0.52], ['#ffffff', '#8bccf6', '#1f76d2'], 0.0056, 56, 18, 196, 0], holes: ['#f0eac8', [0.8, 0.71, 0.5], [0.45, 0.54, 0.58], [0.44, 0.42, 0.34], ['#fffdea', '#f2e49c', '#62b6b4'], 0.0070, 52, 16, 200, 0],
  cut: ['#8088b8', [0.62, 0.58, 0.62], [0.42, 0.44, 0.64], [0.34, 0.32, 0.46], ['#f6e8f2', '#9694cc', '#333c80'], 0.0088, 50, 14, 204, 0.25], dolls: ['#f6c2a0', [0.84, 0.62, 0.42], [0.5, 0.45, 0.56], [0.52, 0.36, 0.36], ['#fff4c8', '#fbaa7a', '#c65a80'], 0.0074, 46, 12, 208, 0], fortune: ['#f8d292', [0.86, 0.64, 0.38], [0.5, 0.46, 0.5], [0.54, 0.38, 0.3], ['#fff8c4', '#fcc35c', '#e6705e'], 0.0072, 42, 10, 212, 0],
  tiger: ['#ec9a6c', [0.9, 0.55, 0.3], [0.48, 0.38, 0.48], [0.54, 0.3, 0.28], ['#ffeca4', '#f78c4a', '#a63a58'], 0.0076, 36, 6, 216, 0.05], boat: ['#ae90c4', [0.8, 0.5, 0.44], [0.44, 0.4, 0.6], [0.42, 0.3, 0.44], ['#ffdab2', '#da8cb6', '#4d4a9e'], 0.0076, 34, 6, 220, 0.25], dice: ['#7a70b4', [0.62, 0.44, 0.5], [0.42, 0.4, 0.62], [0.34, 0.27, 0.44], ['#ffcaaa', '#9870ba', '#2c388a'], 0.0078, 36, 6, 214, 0.5],
  post: ['#4c559e', [0.44, 0.4, 0.54], [0.38, 0.4, 0.62], [0.28, 0.26, 0.42], ['#f0bab2', '#665eb0', '#1c286a'], 0.0078, 42, 8, 204, 0.75], lamps: ['#26306e', [0.32, 0.36, 0.54], [0.3, 0.34, 0.58], [0.34, 0.24, 0.3], ['#90a0e6', '#36469a', '#0c1444'], 0.0082, 50, 13, 190, 1], last: ['#fccf9a', [0.92, 0.68, 0.42], [0.52, 0.48, 0.56], [0.56, 0.42, 0.36], ['#fffce4', '#ffd184', '#f58c7c'], 0.0066, 42, 8, 176, 0],
};
// The ground of each land: three papers, and which prints are on them.
const LAND = { first: ['#d8e8ee', '#f4efe0', '#bcd9e6', 'grid', 'plain'], press: ['#e6ddcb', '#d2c6b2', '#c9d3d8', 'stripes', 'crosses'], shops: ['#c2dcb4', '#f2d9a4', '#a9cfd0', 'checks', 'dots'], leap: ['#8fd0b4', '#b7e08c', '#6fc0b8', 'waves', 'leaves'], mills: ['#a8d878', '#f6dc7c', '#86c866', 'dots', 'petals'], atlas: ['#e4e2ae', '#c0dca0', '#a6d2dc', 'waves', 'grid'], fans: ['#f7ccd2', '#fae6d2', '#c9d2ee', 'petals', 'waves'], plane: ['#a9d4ec', '#cfe8c0', '#e8f2f6', 'plain', 'hexes'], holes: ['#f4e6a4', '#c9e4d4', '#f6cfae', 'dots', 'rings'], cut: ['#6b74aa', '#8a90c0', '#57609a', 'scales', 'slants'], dolls: ['#f4b48e', '#f7d8a6', '#e58e8e', 'asanoha', 'petals'], fortune: ['#f9cf6a', '#f7a878', '#f6e2a0', 'dots', 'checks'], tiger: ['#d9905a', '#c96f56', '#e8b46c', 'scales', 'asanoha'], boat: ['#8f86c0', '#c08ab0', '#6f8ac0', 'waves', 'hexes'], dice: ['#6f78b8', '#9a80bc', '#5a9a98', 'checks', 'stars'], post: ['#5a64a4', '#7a6ca6', '#4a5a98', 'slants', 'stars'], lamps: ['#3f4c94', '#54549c', '#344486', 'stars', 'asanoha'], last: ['#f6cf90', '#f8e2b8', '#f2b08c', 'petals', 'waves'] };

// How high the ground is at a place: a good way below whatever road is near, and never close under any.
export function lie(level) {
  const L = level.line.filter((_, i) => i % 5 === 0), memo = new Map(), Z = Object.values(level.zones);
  const at = (x, z) => { const key = Math.round(x * 2) * 8192 + Math.round(z * 2); if (memo.has(key)) return memo.get(key); let w = 0, y = 0, cap = 1e9, near = 1e9, s = 0; for (const q of L) { const d = (q.p[0] - x) ** 2 + (q.p[2] - z) ** 2, k = 1 / (d + 260) ** 2; w += k; y += k * q.p[1]; if (d < near) { near = d; s = q.s; } if (d < 1200) cap = Math.min(cap, q.p[1] - 13.5 + Math.max(0, Math.sqrt(d) - 9) * 0.5); } const v = [Math.min(y / w - 16.5 - Math.min(16, Math.max(0, Math.sqrt(near) - 60) * 0.1), cap), s, Math.sqrt(near)]; memo.set(key, v); return v; };
  return { at, land: (s) => Z.find((q) => s < q.b) ?? Z.at(-1) };
}

export function buildSky(level, root, M, ground) {
  const all = new THREE.Group(), box = level.line.reduce((b, { p }) => [Math.min(b[0], p[0]), Math.max(b[1], p[0]), Math.min(b[2], p[2]), Math.max(b[3], p[2])], [1e9, -1e9, 1e9, -1e9]); root.add(all);
  // ---- the ground, folded the way they fold the sails of a satellite, so that the whole of it opens with one pull
  { const X = 15, Z = 13, x0 = box[0] - 170, z0 = box[2] - 190, nx = Math.ceil((box[1] - box[0] + 340) / X), nz = Math.ceil((box[3] - box[2] + 330) / Z), P = Array.from({ length: nz + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => { const x = x0 + i * X + (j % 2 ? 5.5 : -0), z = z0 + j * Z; return [x, ground.at(x, z)[0] - (i % 2 ? 0 : 3.2) - (j % 2 ? 0.5 : 0), z]; })), faces = [], prints = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [, s, far] = ground.at(P[j][i][0] + 7, P[j][i][2] + 6), id = ground.land(s).id, G = LAND[id], u = Math.floor(i / 4), v = Math.floor(j / 4), h = hash(u + 3, v + 7), c = G[h < 0.45 ? 0 : h < 0.75 ? 1 : 2]; if (far > 175) continue; faces.push([[P[j][i], P[j + 1][i], P[j + 1][i + 1], P[j][i + 1]], c, 0.8]); const k = NAMES.indexOf(G[hash(u, v) < 0.5 ? 3 : 4]); prints.push([k < 0 ? 16 : k, hash(u + 9, v)]); }
    const g = fold(faces), a = new Float32Array((g.attributes.position.count) * 2); prints.forEach(([k, l], f) => { for (let i = 0; i < 12; i++) { a[(f * 12 + i) * 2] = k; a[(f * 12 + i) * 2 + 1] = l; } }); g.setAttribute('print', new THREE.BufferAttribute(a, 2)); const m = new THREE.Mesh(g, M.ground); m.name = 'ground'; m.frustumCulled = false; all.add(m); }
  // ---- the sky
  const ramp = [0, 1, 2].map(() => ({ value: V(1, 1, 1) })), disc = { value: V(0, 0.3, -1) }, dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...AIR, c0: ramp[0], c1: ramp[1], c2: ramp[2], disc }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 c0, c1, c2, disc; ${HEAD}${HASH}
    vec3 sheet(float k){ return k<.5?mix(c0,c1,k*2.):mix(c1,c2,k*2.-1.); }
    // The crest of a range of folded hills: how high it is this way round, and whether this side of the peak is lit.
    vec2 crest(float a, float n, float seed){ float x=a*n, i=floor(x), f=x-i; float h0=h1(mod(i,n*6.2832)+seed), h=h1(mod(i+1.,n*6.2832)+seed); h0=mod(i,2.)<.5?h0*.5+.5:h0*.35; h=mod(i+1.,2.)<.5?h*.5+.5:h*.35; return vec2(mix(h0,h,f),h>h0?1.:0.); }
    void main(){ vec3 q=normalize(d), S=normalize(disc), T=normalize(cross(S,vec3(0.,1.,0.))), B=cross(T,S); float ang=acos(clamp(dot(q,S),-1.,1.)), th=atan(dot(q,T),dot(q,B)), aa=fwidth(ang)*1.2+1e-4;
      vec3 c=c0*1.04; for(int j=0;j<8;j++){ float i=float(j), R=.13+.155*i+.017*i*i, w=(.018+.011*i)*(sin(th*3.+i*2.1+airTime*.02)+.6*sin(th*5.-i*1.7)+.45*sin(th*9.+i*4.3)+.25*sin(th*16.+i*2.)); float e=ang-R-w; c*=1.-.3*exp(min(0.,e)*22.)*step(e,0.); c=mix(c,sheet((i+1.)/8.)*(1.+.05*smoothstep(.035,.0,e)),smoothstep(-aa,aa,e)); }
      // the sun: a pleated ring round a disc. At night it is a moon.
      { float p=abs(fract(th*3.8197)-.5)*2., r1=.052, r2=.072+.02*p; vec3 g=mix(vec3(1.,.72,.2),vec3(1.,.86,.42),step(.5,fract(th*3.8197))); g=mix(g,c0*1.1,dark); float moon=smoothstep(-aa,aa,length(vec2(ang*sin(th)-.02,ang*cos(th)-.014))-.043); c*=1.-.24*smoothstep(.115,.07,ang)*(1.-dark); c=mix(c,g,smoothstep(aa,-aa,ang-r2)*(1.-dark)); c=mix(c,mix(vec3(1.25,1.12,.78),vec3(1.05,1.05,.92)*mix(.0,1.,moon)+c2*(1.-moon),dark),smoothstep(aa,-aa,ang-r1)); }
      // stars, which are holes made with a pin
      if(dark>.02&&q.y>.02){ vec2 g=vec2(atan(q.x,q.z)*16.,asin(q.y)*16.), id=floor(g); vec2 o=vec2(h2(id),h2(id+7.))*.7+.15; float r=.05+.075*h2(id+3.), l=length((fract(g)-o)*vec2(cos(asin(q.y)),1.)); float tw=.7+.3*sin(airTime*(1.+2.*h2(id))+h2(id+2.)*6.); c=mix(c,vec3(1.25,1.15,.85)*tw,smoothstep(r,r-.02-fwidth(l),l)*step(.55,h2(id+11.))*smoothstep(.25,.8,dark)*step(.12,ang)); }
      float gr=texture2D(grainT,vec2(th*1.3,ang*1.6)).r-.5; c*=1.+gr*.1;
      // hills, three cut-outs deep
      float a=atan(q.x,q.z)+3.1416, y=q.y; vec3 hill=mix(c2,c1,.35); for(int j=0;j<3;j++){ float i=float(j), n=i==0.?7.:i==1.?5.:3.5; vec2 k=crest(a,n,i*13.+2.); float top=(i==0.?.125:i==1.?.085:.05)*(.35+.65*k.x)-.012; vec3 h=mix(fogC,hill,.62-.18*i)*mix(.86,1.06,k.y); c=mix(c,c*.8,smoothstep(.02,0.,y-top)*step(top,y)*.6); c=mix(c,mix(h,vec3(1.)*max(max(fogC.x,fogC.y),fogC.z),smoothstep(.0055,.004,top-y)*.7),step(y,top)); }
      c=mix(c,fogC,smoothstep(.045,-.012,y)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky'; all.add(dome);

  const zones = Object.values(level.zones), cols = zones.map((z) => { const [f, a, b, c, r, d, up, hang, az, dark] = LIGHT[z.id]; return { mid: (z.a + z.b) / 2, f: lin(f), a: V(...a), b: V(...b), c: V(...c), r: r.map(lin), n: [d, up, hang, (az * Math.PI) / 180, dark] }; }), sun = V(0, 1, 0), fog = new THREE.Color();
  const beam = { dir: disc.value, color: [1, 0.86, 0.62], k: 0.5, tight: 14 };
  // The day goes by steadily, but the lands with a mood of their own keep it for the middle half.
  cols[0].mid = 0; cols.at(-1).mid = level.length - 60; const last = zones.at(-1);
  return {
    root: all, sun, fog, dome, beam,
    at(m) {
      let i = 0; while (i < cols.length - 2 && m > cols[i + 1].mid) i++; const A = cols[i], B = cols[i + 1]; let k = clamp((m - A.mid) / (B.mid - A.mid), 0, 1); k = i === cols.length - 2 ? clamp((m - last.a + 14) / 60, 0, 1) : clamp((k - 0.18) / 0.64, 0, 1); k = k * k * (3 - 2 * k); const mix = (key, to) => to.copy(A[key]).lerp(B[key], k), num = A.n.map((v, j) => v + (B.n[j] - v) * k), [d, up, hang, az, dark] = num;
      mix('f', AIR.fogC.value); mix('a', AIR.keyC.value); mix('b', AIR.skyC.value); mix('c', AIR.lowC.value); AIR.fogD.value.y = d; AIR.dark.value = dark; ramp.forEach((u, j) => u.value.copy(A.r[j]).lerp(B.r[j], k)); fog.setRGB(...AIR.fogC.value.toArray());
      const e = (up * Math.PI) / 180, h = (hang * Math.PI) / 180; sun.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)); disc.value.set(Math.sin(az) * Math.cos(h), Math.sin(h), Math.cos(az) * Math.cos(h)); AIR.sunW.value.copy(sun); beam.k = 0.5 - 0.15 * dark;
    },
    update() {}, dispose() {}, bright,
  };
}
