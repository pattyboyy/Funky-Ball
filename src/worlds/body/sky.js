// There is no sky inside anybody. There is more of them: out of focus, warm, with the light coming through it as it comes through a hand held over a torch, and little vessels that brighten with every beat.
// And at the very end there is a bedroom, at a quarter past three in the morning, which after all that seems very large and very quiet.
import * as THREE from 'three';
import { V } from '../../kit.js';
import { clamp } from '../../shapes.js';
import { AIR, HEAD, HASH } from './look.js';

const lin = (h) => { const n = parseInt(h.slice(1), 16), c = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return V(c((n >> 16) / 255), c(((n >> 8) & 255) / 255), c((n & 255) / 255)); };
// The light half way through each land: the haze; the far wall high up, low down, and the vessels in it; what the lamp adds; what comes from above and from below; the edges of things; how thick the haze is;
// and what the road is built up of there: the flesh, its lip, and the rail.
const LIGHT = {
  toe: ['#d2523f', '#ff9a68', '#8a1f34', '#a81432', '#fff0dc', '#c98a7c', '#a03a48', '#ffc08a', 0.011, '#c23a4a', '#ffc09a', '#ffcfa8'], vein: ['#a01238', '#e8455a', '#4a0626', '#ff5a5a', '#ffe4d8', '#b8606c', '#8a1a40', '#ff9a8a', 0.012, '#9a1238', '#ff9a90', '#ffab9a'], knee: ['#1f8f9c', '#8fe8dc', '#0a4460', '#f0607a', '#f2fff8', '#78b8b8', '#2a7888', '#a8fff0', 0.0095, '#c8485e', '#c8fff0', '#d8fff4'], marrow: ['#b83c48', '#ffb070', '#5a1030', '#ffd070', '#fff4dc', '#c09078', '#8a3a48', '#ffe0a0', 0.0105, '#b8384e', '#fff2d8', '#ffe2b8'], hip: ['#2a66a8', '#a8dcff', '#141f5a', '#e8506a', '#f4f8ff', '#86a4d0', '#3a4a90', '#c0e4ff', 0.0085, '#b0486a', '#d0f4ff', '#c8f0ff'],
  gut: ['#c03a72', '#ff9f8a', '#5a0f4a', '#ff5a7a', '#fff0e4', '#c8809a', '#9a2a62', '#ffc0b0', 0.0115, '#b02a5c', '#ffb8c4', '#ffc4ca'], stomach: ['#7f9a1c', '#ffd25a', '#33500a', '#e87a3a', '#fff6d0', '#b8b068', '#7a9a20', '#e8ff7a', 0.0095, '#c0602c', '#ffd08a', '#ffe09a'], heart: ['#7a0f48', '#ff4a7a', '#2a0428', '#ff6a8a', '#ffe8ec', '#b05a80', '#7a1450', '#ff8ab8', 0.0105, '#8a0f44', '#ff9abc', '#ffa8c4'], arm: ['#251f86', '#7a6aff', '#0c0838', '#ffd860', '#fff2d8', '#7a78d0', '#3a2aa0', '#ffe08a', 0.0085, '#4a38b8', '#ffe49a', '#ffe8a8'], hand: ['#3f9a88', '#ffd9a8', '#1c5a5a', '#f0806a', '#fffaf0', '#98b8a0', '#5a8a78', '#ffe8c8', 0.0085, '#c8605a', '#ffd0b0', '#ffdcc0'],
  lungs: ['#4f9fdc', '#e0f6ff', '#3a4ab0', '#ff7aa0', '#fffafa', '#98b8dc', '#8a5aa0', '#ffffff', 0.008, '#d0487c', '#ffd0e4', '#ffd8e8'], spine: ['#116a6c', '#7af0cc', '#062c3e', '#ffb06a', '#f6fff2', '#78b0a4', '#2a6a70', '#b0ffe4', 0.009, '#2f8a88', '#d8fff0', '#d0fff0'], throat: ['#93123e', '#ff7a5a', '#3a0428', '#ff9a7a', '#fff0e8', '#b8687c', '#8a1a44', '#ffb09a', 0.0115, '#8f143e', '#ffa49a', '#ffb4a4'], mouth: ['#e0588e', '#ffd0dc', '#8a1f58', '#ff4a78', '#fffaf4', '#d0909c', '#b04a70', '#ffe8f0', 0.0085, '#c03060', '#ffc0d0', '#ffd0dc'],
  ear: ['#6a4cb4', '#ffd890', '#2a1c60', '#ff8ac0', '#fff6e0', '#a48cc8', '#6a48a0', '#ffe8b0', 0.0095, '#8a5ac0', '#ffe4b0', '#fff0c0'], brain: ['#3d1a9e', '#ff7ae8', '#12063e', '#70f0ff', '#fff0ff', '#8a70d8', '#4a28b0', '#a8f0ff', 0.0085, '#5a28b8', '#ffb0f4', '#c8b0ff'], eye: ['#2fa6c6', '#f0ffff', '#0e4a7a', '#ff6a78', '#ffffff', '#98c4d4', '#4a90a8', '#ffffff', 0.0085, '#e0708a', '#ffffff', '#e8ffff'], nose: ['#7f9a3a', '#ffc0a0', '#3a4a1c', '#ff6a78', '#fff6e8', '#b0a888', '#8a7a50', '#e8ffb0', 0.0105, '#d04a68', '#ffc8c0', '#ffd4c8'],
  out: ['#1c2658', '#0c1238', '#3a1c30', '#000000', '#ffe2b0', '#5a66a0', '#8a5a48', '#ffd8a0', 0.0016, '#d04a68', '#ffc8c0', '#ffd4c8'],
};
const KEYS = ['fog', 'top', 'low', 'vein', 'key', 'sky', 'under', 'rim', 'n', 'flesh', 'lip', 'rail'], SUN = [0.3, 0.8, 0.52], LAMP = [-0.62, 0.62, 0.3];

export function buildSky(level, root, M) {
  const S = { topC: { value: V(0, 0, 0) }, deepC: { value: V(0, 0, 0) }, veinC: { value: V(0, 0, 0) }, cobT: { value: M.T.cobble }, netT: { value: M.T.net } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...AIR, ...S }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 topC, deepC, veinC; uniform sampler2D cobT, netT; ${HEAD}${HASH}
    vec4 allDim(sampler2D t, vec3 p, vec3 w, float l){ return textureLod(t,p.zy,l)*w.x+textureLod(t,p.xz,l)*w.y+textureLod(t,p.xy,l)*w.z; }
    vec3 within(vec3 q){ vec3 w=pow(abs(q),vec3(6.)); w/=w.x+w.y+w.z; vec3 at=cameraPosition*.0032, p=q*1.15; float up=q.y;
      vec3 c=mix(deepC,fogC,smoothstep(-.85,.02,up)); c=mix(c,topC,smoothstep(.05,.95,up)*.85);
      vec4 a=allDim(cobT,p*.42+at,w,4.6), b=allDim(cobT,p*.95+at*2.3+.37,w,3.2); vec4 v=allDim(netT,p*.5+at*1.3,w,1.6), v2=allDim(netT,p*.23+at*.7+.21,w,2.4);
      c*=.74+.5*(a.x*.6+a.y*.4)+.18*(b.y-.5); c+=fogC*a.z*.42; c=mix(c,c*c*1.6+deepC*.25,a.a*.55); // cells, a long way out of focus
      float wake=.55+.75*beatK; c=mix(c,veinC*(.35+.65*wake),v2.z*.42); c+=veinC*v.z*v.z*.3*wake;
      float s=max(dot(q,sunW),0.); c+=keyC*fogC*pow(s,3.)*.8+keyC*(.16*pow(s,9.)+.14*pow(s,40.)); return c; }
    float star(vec2 p){ vec2 i=floor(p), f=fract(p)-.5; float h=h2(i); return step(.965,h)*smoothstep(.2,.0,length(f))*(.5+.5*sin(airTime*(1.+3.*h)+h*40.)); }
    // The room: a papered wall a long way off with the moon in a window, the light of one small lamp on the left, and shadows.
    vec3 room(vec3 q){ float az=atan(q.x,-q.z), el=q.y/max(.05,length(q.xz)); vec3 c=mix(vec3(.018,.02,.06),vec3(.03,.035,.1),smoothstep(-.3,.9,el)); vec2 g=vec2(az*7.,el*7.); float stripe=smoothstep(.42,.5,abs(fract(g.x*.5)-.5)); c*=1.+.3*stripe; vec2 k=fract(vec2(g.x*.5+.25,g.y*.5+.5*step(.5,fract(g.x*.25+.125))))-.5; c+=vec3(.02,.02,.045)*smoothstep(.13,.09,length(k)*(1.+.35*cos(atan(k.y,k.x)*5.)));
      vec2 w=vec2(az-.62,el-.62); float fr=max(abs(w.x)-.42,abs(w.y)-.42); float bars=min(min(abs(w.x),abs(w.y)),99.); if(fr<0.){ vec3 n=mix(vec3(.05,.09,.26),vec3(.1,.17,.42),smoothstep(.45,-.4,w.y)); vec2 mo=w-vec2(.13,.12); float r=length(mo), cr=length(mo-vec2(.045,.028)); n+=vec3(.5,.62,.95)*exp(-r*7.)*.55; n+=vec3(1.7,1.65,1.45)*smoothstep(.105,.1,r)*smoothstep(.083,.09,cr); n+=vec3(1.1,1.15,1.3)*star(w*42.); c=mix(n,vec3(.05,.045,.09),smoothstep(.022,.018,bars)); } c=mix(c,vec3(.09,.085,.15),smoothstep(.05,.045,abs(fr-.02))*step(0.,fr)); float cu=smoothstep(.03,.0,abs(abs(w.x)-.55)-.13)*step(abs(w.y+.04),.62); c=mix(c,vec3(.09,.03,.1)*(.6+.7*pow(.5+.5*sin(w.x*90.),2.)),cu);
      c+=vec3(.16,.22,.42)*exp(-length(w)*2.2)*.3; vec3 lm=normalize(vec3(-.74,.16,-.66)); float s=max(dot(q,lm),0.); c+=vec3(1.,.55,.2)*(.42*pow(s,5.)+.2*pow(s,22.)); c=mix(c,vec3(.03,.014,.02),smoothstep(-.02,-.4,el)*.7); return c; }
    void main(){ vec3 q=normalize(d), c=vec3(0.); if(outW<.999) c=within(q); if(outW>.001) c=mix(c,room(q),outW); c+=(h2(gl_FragCoord.xy)-.5)*.006; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky'; root.add(dome);

  const read = (id) => { const o = {}; KEYS.forEach((k, i) => (o[k] = typeof LIGHT[id][i] === 'number' ? V(LIGHT[id][i], 0, 0) : lin(LIGHT[id][i]))); o.key.multiplyScalar(0.92); o.sky.multiplyScalar(0.95); o.under.multiplyScalar(0.8); return o; };
  const zones = Object.values(level.zones), cols = zones.map((z) => ({ mid: (z.a + z.b) / 2, ...read(z.id) })), OUT = read('out'), sun = V(...SUN).normalize(), day = sun.clone(), lamp = V(...LAMP).normalize(), fog = new THREE.Color(), now = Object.fromEntries(KEYS.map((k) => [k, V(0, 0, 0)])), paint = (m, v) => m.color.setRGB(v.x, v.y, v.z, THREE.LinearSRGBColorSpace); cols[0].mid = 0; cols.at(-1).mid = level.zones.nose.a + 30; let out = 0, hour = 0, set = -1;
  function at(m) { hour = m; let i = 0; while (i < cols.length - 2 && m > cols[i + 1].mid) i++; const A = cols[i], B = cols[i + 1]; let k = clamp((clamp((m - A.mid) / (B.mid - A.mid), 0, 1) - 0.3) / 0.4, 0, 1); k = k * k * (3 - 2 * k);
    for (const n of KEYS) { now[n].copy(A[n]).lerp(B[n], k); if (out > 0 && !['flesh', 'lip', 'rail'].includes(n)) now[n].lerp(OUT[n], out); }
    AIR.fogC.value.copy(now.fog); S.topC.value.copy(now.top); S.deepC.value.copy(now.low); S.veinC.value.copy(now.vein); AIR.keyC.value.copy(now.key); AIR.skyC.value.copy(now.sky); AIR.lowC.value.copy(now.under); AIR.rimC.value.copy(now.rim); AIR.fogD.value.y = now.n.x; AIR.fogD.value.z = 0.012 * (1 - out); fog.setRGB(now.fog.x, now.fog.y, now.fog.z); paint(M.flesh, now.flesh); paint(M.lip, now.lip); paint(M.rail, now.rail); sun.copy(day).lerp(lamp, out).normalize(); AIR.sunW.value.copy(sun); }
  return { root: dome, sun, fog, dome, at, out: () => out,
    // `sneezed`: she is through the nostril and in the open
    update(t, dt, sneezed) { const to = sneezed ? 1 : 0; out += (to - out) * (dt > 0.5 ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(to - out) < 0.002) out = to; AIR.outW.value = out; if (out !== set) { set = out; at(hour); } }, dispose() { dome.geometry.dispose(); dome.material.dispose(); },
  };
}
