// The Painted Scroll begins as plain ink on silk, and colour floods out round the monkey as he rolls over it.
// How far it has spread is kept in a small picture of the two sheets, a dozen dots across, which the silk's shader reads.
import * as THREE from 'three';
import { lend } from './bend.js';

const COLS = 12, ROWS = 160, WIDE = 8;

export class Ink {
  constructor(level, M) {
    const { panels, brushes, one, two } = level.zones.scroll; this.brushes = brushes;
    this.sheets = [one, two].map((fr) => ({ fr, L: fr.at(-1).s, at: level.track.find((t) => t.fr === fr).s }));
    this.k = new Float32Array(COLS * ROWS * 2); this.bytes = new Uint8Array(this.k.length); this.dry = true;
    const map = (this.map = new THREE.DataTexture(this.bytes, COLS, ROWS * 2, THREE.RedFormat)); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    this.tips = brushes.map(() => null);
    panels.forEach(({ mat, sheet, from, to }) => {
      const L = this.sheets[sheet].L, row = (s) => (sheet * ROWS + 0.5 + (s / L) * (ROWS - 1)) / (ROWS * 2), m = M[mat], tip = new THREE.Vector4(-99, 0, 1, 1);
      const uniforms = { inkMap: { value: map }, inkSpan: { value: new THREE.Vector2(row(from), row(to) - row(from)) }, inkTip: { value: tip }, inkLong: { value: to - from } };
      brushes.forEach((b, i) => { if (b.sheet === sheet && b.s >= from && b.s < to) { tip.x = b.s - from; tip.w = b.reach; this.tips[i] = tip; } });
      m.onBeforeCompile = (s) => {
        lend(m, s); Object.assign(s.uniforms, uniforms);
        s.fragmentShader = `uniform sampler2D inkMap; uniform vec2 inkSpan; uniform vec4 inkTip; uniform float inkLong;
          float inkN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1,0),vec2(12.99,78.23)),dot(i+vec2(0,1),vec2(12.99,78.23)),dot(i+vec2(1,1),vec2(12.99,78.23))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
          ` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { vec2 q=vec2((vMapUv.x-.5)*${WIDE.toFixed(1)}, vMapUv.y*inkLong); float wet=texture2D(inkMap,vec2(vMapUv.x,inkSpan.x+vMapUv.y*inkSpan.y)).r;
          float w=wet+(inkN(q*1.7)*.62+inkN(q*5.3)*.38-.5)*.8*wet*(1.-wet)*2.; float side=step(3.42,abs(q.x)), k=max(side,smoothstep(.36,.5,w)); // the brocade keeps its colour, so the edge is always plain to see
          vec3 C=diffuseColor.rgb; float l=sqrt(dot(C,vec3(.25,.6,.15))); vec3 ink=mix(vec3(.022,.026,.036),vec3(.88,.79,.62),smoothstep(.24,.9,l)); ink*=.94+.1*inkN(q*vec2(9.,2.));
          diffuseColor.rgb=mix(ink,C*1.04,k); diffuseColor.rgb*=1.-.34*(1.-side)*step(.02,wet)*(1.-smoothstep(0.,.1,abs(w-.45))); // paint gathers dark at its wet edge
          float back=(inkTip.y-q.x)*inkTip.z, d=q.y-inkTip.x+.1*sin(q.x*2.3), hair=inkN(vec2(q.x*1.1,d*21.)); // the stroke a brush leaves behind it, drying as it goes
          float a=step(0.,back)*exp(-back*.62)*smoothstep(.5,.38,abs(d))*smoothstep(.1,.5,exp(-back*.5)+hair*.7-.35)*step(abs(q.x),inkTip.w+.45); a=max(a,smoothstep(.72,.5,length(vec2(q.x-inkTip.y,q.y-inkTip.x)))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.014,.02),a*.93); }`);
      };
    });
  }
  update(dt, t, game) {
    this.brushes.forEach((b, i) => { const q = this.tips[i]; if (q) { q.y = b.x(t); q.z = b.v(t) < 0 ? -1 : 1; } });
    const { at, ball: { p, v }, state } = game, [first, last] = this.sheets;
    if (at < first.at - 24 || game.elapsed < 0.1) { if (!this.dry) { this.k.fill(0); this.bytes.fill(0); this.map.needsUpdate = this.dry = true; } return; } // a new run, a clean sheet
    if (at > last.at + last.L + 14 || state === 'fall') return;
    this.sheets.forEach(({ fr, L, at: from }, n) => {
      const s = at - from; if (s < -14 || s > L + 6) return;
      const f = fr[Math.min(fr.length - 1, Math.max(0, Math.round((s / L) * (fr.length - 1))))], x = (p[0] - f.p[0]) * f.r[0] + (p[1] - f.p[1]) * f.r[1] + (p[2] - f.p[2]) * f.r[2], go = Math.hypot(v[0], v[2]), c = s + 2 + go * 0.2, a = 5.5 + go * 0.35;
      let wet = false;
      for (let i = Math.max(0, Math.floor(((c - a) / L) * ROWS)); i < Math.min(ROWS, ((c + a) / L) * ROWS); i++) for (let j = 0; j < COLS; j++) {
        const q = 1 - (((i / (ROWS - 1)) * L - c) / a) ** 2 - ((((j + 0.5) / COLS - 0.5) * WIDE - x) / 6) ** 2, o = (n * ROWS + i) * COLS + j; if (q <= 0 || this.k[o] >= 1) continue;
        this.k[o] = Math.min(1, this.k[o] + dt * (0.5 + 3.2 * q)); this.bytes[o] = this.k[o] * 255; wet = true;
      }
      if (wet) { this.map.needsUpdate = true; this.dry = false; }
    });
  }
}
