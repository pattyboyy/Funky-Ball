// Turns the level data into meshes and dresses it: rails, lanterns, gates, trees, clouds, the dragon.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from './textures.js';
import { HAZE_RAW, NIGHT } from './sky.js';
import { onPath } from './level.js';
import { CLEAR, DOOR } from './bend.js';
import { V, rand, Kit, roomy, buildSurfaces, buildBeacons, buildChevrons, poser } from './kit.js';
export { Kit, roomy };
import { dressJourney } from './dress.js';
import { journeyMaterials, man } from './paintings.js';


export function makeMaterials(T) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const tx = (t, o) => std({ map: t.map, bumpMap: t.bump ?? null, bumpScale: 1.4, ...o });
  return {
    tile: tx(T.tile, { roughness: 0.46 }), tileRed: tx(T.tileRed, { roughness: 0.46 }), plank: tx(T.plank, { roughness: 0.5 }),
    scales: tx(T.scales, { roughness: 0.42, metalness: 0.1 }), hide: tx(T.hide, { roughness: 0.35, metalness: 0.2 }), belly: tx(T.belly, { roughness: 0.55 }),
    parasol0: tx(T.parasol0, { roughness: 0.42 }), parasol1: tx(T.parasol1, { roughness: 0.42 }), parasol2: tx(T.parasol2, { roughness: 0.42 }),
    nimbus: tx(T.nimbus, { roughness: 0.6, emissive: '#ff9a20', emissiveIntensity: 0.16 }), petal: std({ color: '#ff9fae', roughness: 0.5, side: THREE.DoubleSide }),
    plaza: tx(T.plaza, { roughness: 0.3 }), drumSkin: tx(T.drumSkin, { roughness: 0.6 }), drumSide: tx(T.drumSide, { roughness: 0.3 }),
    border: std({ color: '#fff0cf', roughness: 0.35 }), lacquer: std({ color: '#c02a1b', roughness: 0.3 }), wine: std({ color: PAL.wine, roughness: 0.4 }),
    gilt: std({ color: '#f7b53c', metalness: 0.3, roughness: 0.42, emissive: '#c86a10', emissiveIntensity: 0.12 }), // gold leaf on broad flat tops, which would mirror the green cliffs if it were metal
    gold: std({ color: '#ffc648', metalness: 1, roughness: 0.26, emissive: '#e07a10', emissiveIntensity: 0.2 }), bronze: std({ color: '#b98240', metalness: 0.95, roughness: 0.34, emissive: '#9a4a10', emissiveIntensity: 0.14 }), // a little warmth of its own, or it turns olive in the shade of green hills
    under: std({ color: '#8c5a2c', roughness: 0.8 }), white: std({ color: '#fff7e6', roughness: 0.5 }), ink: std({ color: PAL.ink, roughness: 0.3 }),
    mane: std({ color: '#f0552c', roughness: 0.55 }), wood: std({ color: '#5d3b2a', roughness: 0.85 }), leaf: std({ color: '#2f9f6b', roughness: 0.6 }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.25, 0.38) }),
    lantern: std({ color: '#e2341c', roughness: 0.55, emissive: '#ff4a16', emissiveIntensity: 0.85 }),
    ...journeyMaterials(T.journey),
  };
}

// Stylised puffs: clouds, peach blossom and pine, all in one instanced draw.
export class Puffs {
  constructor(time) {
    this.items = [];
    this.mat = new THREE.ShaderMaterial({ alphaToCoverage: true,
      uniforms: { time, night: NIGHT, haze: { value: HAZE_RAW }, clearAt: CLEAR },
      vertexShader: `attribute float kind; varying float k, dist; varying vec3 n, v, o, q; uniform float time;
        void main(){ k=kind; vec3 p=position; vec4 c=instanceMatrix[3];
        float w=sin(time*.8+c.x+c.z*.7); p*=1.+.035*w; if(k>.5) p*=1.+.075*sin(p.x*9.+c.x*3.)*sin(p.y*8.+c.y*3.)*sin(p.z*9.+c.z*3.)+.03*sin(p.x*17.+c.z)*sin(p.z*19.+c.x); // foliage has a ragged outline
        o=position*2.+c.xyz; vec4 wp=bend(modelMatrix*instanceMatrix*vec4(p,1.)), mv=viewMatrix*wp;
        n=normalize((modelMatrix*instanceMatrix*vec4(normal,0.)).xyz); v=normalize(cameraPosition-wp.xyz);
        dist=-mv.z; q=mv.xyz; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `${DOOR} varying float k, dist; varying vec3 n, v, o, q; uniform vec3 haze; uniform float night;
        float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
        vec3 h33(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
        // The nearest blossom: how far out on it we are (over 1 is between blossoms), and a number of its own.
        vec2 bloom(vec3 x, vec3 N){ vec3 b=floor(x-.5), at=vec3(0.); float m=9., id=0.; for(int i=0;i<8;i++){ vec3 g=b+vec3(i&1,(i>>1)&1,i>>2), h=h33(g), d=x-(g+.5+(h-.5)*.8); float e=dot(d,d); if(e<m){ m=e; at=d; id=h.x; } }
          vec3 U=normalize(cross(N,vec3(.31,.2,.93))), W=cross(N,U); vec2 f=vec2(dot(at,U),dot(at,W)); float a=atan(f.y,f.x)+id*6.283; return vec2(length(f)/(.3+.26*abs(cos(a*2.5))),id); }
        void main(){ if(k>.5&&k<2.5) screenDoor(q); vec3 N=normalize(n); float l=dot(N,normalize(vec3(-.5,.8,.35)))*.5+.5, tex=n3(o*(k<.5?1.2:5.5));
        l+= (tex-.5)*(k<.5?.12:.42);
        if(k>.5&&k<2.5) l+=(n3(o*15.)-.5)*.34*smoothstep(46.,14.,dist); // petals and needles show up close
        float a=smoothstep(.3,.42,l), b=smoothstep(.62,.74,l), rim=smoothstep(.62,.95,1.-abs(dot(N,normalize(v))));
        vec3 c;
        if(k<.5){ c=mix(vec3(.93,.68,.6),vec3(1.,.9,.74),a); c=mix(c,vec3(1.,.985,.94),b); c=mix(c,vec3(.95,.66,.27),rim*.55); }
        else if(k<1.5){ c=mix(vec3(.8,.27,.4),vec3(.98,.52,.58),a); c=mix(c,vec3(1.,.84,.83),b); c=mix(c,vec3(1.,.9,.8),rim*.4);
          if(dist<42.){ vec2 f=bloom(o*2.3,N); float near=smoothstep(42.,16.,dist), pet=1.-smoothstep(.9,1.,f.x); vec3 g=mix(vec3(1.,.72,.75),vec3(1.,.93,.9),smoothstep(.2,.85,f.x))*mix(.8,1.03,a*.5+b*.5); g=mix(g,vec3(.86,.2,.36),1.-smoothstep(.2,.36,f.x)); g=mix(g,vec3(1.05,.8,.3),1.-smoothstep(.09,.16,f.x));
            c=mix(mix(c,c*vec3(.93,.74,.8),near*.5),g,pet*near*(.45+.55*fract(f.y*7.))); } }
        else if(k>2.5){ c=mix(vec3(.93,.5,.13),vec3(1.,.74,.27),a); c=mix(c,vec3(1.08,.93,.56),b); c=mix(c,vec3(1.1,.95,.7),rim*.6); }
        else { c=mix(vec3(.05,.27,.3),vec3(.11,.5,.4),a); c=mix(c,vec3(.36,.72,.5),b); c=mix(c,vec3(.95,.74,.3),rim*.35); }
        if(k>.5&&k<2.5){ float to=max(-dot(normalize(v),normalize(vec3(-.5,.78,.4))),0.); c+=(k<1.5?vec3(1.,.55,.38):vec3(.62,.72,.18))*to*to*(.10+.42*rim)*(1.-night); } // the sun behind it
        c*=mix(vec3(1.),k>2.5?vec3(.8,.72,.7):vec3(.42,.52,.8),night);
        c=mix(c,haze,smoothstep(70.,520.,dist));
        gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),doorway);
        #include <colorspace_fragment>
        }`,
    });
  }
  add(kind, x, y, z, sx, sy = sx, sz = sx) { if (this.base) { const v = V(x, y, z).applyMatrix4(this.base); x = v.x; y = v.y; z = v.z; } this.items.push([kind, x, y, z, sx, sy, sz]); }
  build(group, detail = 3, shadow = true, cell = 42) { // one draw to a patch of ground, so the patches out of sight cost nothing
    const G = new THREE.Group(), ball = new THREE.IcosahedronGeometry(1, detail), some = new THREE.IcosahedronGeometry(1, detail > 2 ? 2 : detail), plain = new THREE.IcosahedronGeometry(1, detail > 1 ? 1 : 0), cells = new Map(), M = new THREE.Matrix4(); group.add(G);
    for (const q of this.items) { const id = `${Math.floor(q[1] / cell)},${Math.floor(q[3] / cell)}`; if (!cells.has(id)) cells.set(id, []); cells.get(id).push(q); }
    for (const list of cells.values()) {
      const g = new THREE.BufferGeometry(), mid = new THREE.BufferGeometry(), rough = new THREE.BufferGeometry(), m = new THREE.InstancedMesh(g, this.mat, list.length), k = new Float32Array(list.length); for (const a of ['position', 'normal']) { g.setAttribute(a, ball.attributes[a]); mid.setAttribute(a, some.attributes[a]); rough.setAttribute(a, plain.attributes[a]); }
      list.forEach(([kind, x, y, z, a, b, c], i) => { k[i] = kind; m.setMatrixAt(i, M.makeScale(a, b, c).setPosition(x, y, z)); });
      g.setAttribute('kind', new THREE.InstancedBufferAttribute(k, 1)); mid.setAttribute('kind', g.attributes.kind); rough.setAttribute('kind', g.attributes.kind); m.castShadow = shadow; m.userData = { near: g, mid, rough }; G.add(roomy(m));
    }
    G.userData.lod = (eye, far, gone = 1e9) => { for (const m of G.children) { const { center, radius } = m.boundingSphere; const d = Math.hypot(center.x - eye.x, center.y - eye.y, center.z - eye.z) - radius; m.visible = d < gone; m.geometry = d > far ? m.userData.rough : d > far * 0.28 ? m.userData.mid : m.userData.near; } }; // plainer shapes for the distance
    return G;
  }
}

function rock(seed) { // hanging crag for a floating island, flat on top
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V(p.getX(i), p.getY(i), p.getZ(i)), a = Math.atan2(v.z, v.x), k = 0.8 + 0.3 * Math.abs(Math.sin(a * 2.5 + seed)) + 0.16 * Math.abs(Math.sin(a * 6 + seed * 3));
    if (v.y > 0) v.y *= 0.16; else { const d = -v.y; v.y *= 2.1 + 0.5 * Math.sin(a * 3 + seed); v.x *= 1 - d * 0.35; v.z *= 1 - d * 0.35; }
    p.setXYZ(i, v.x * k, v.y, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

function sign(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#14506f'; g.fillRect(0, 0, 512, 192);
  g.strokeStyle = PAL.gold; g.lineWidth = 14; g.strokeRect(12, 12, 488, 168);
  g.fillStyle = '#ffd978'; g.font = '700 128px KaiTi, STKaiti, "Kaiti SC", "Noto Serif SC", "Noto Serif CJK SC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...text].forEach((ch, i, all) => g.fillText(ch, 256 + (i - (all.length - 1) / 2) * (all.length > 2 ? 146 : 156), 102));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 });
}

// Everything needed to dress one stretch of the course: its own meshes, lanterns and helpers, drawn only when near.
export function dresser(parent, M, time, seed) {
  const root = new THREE.Group(), kit = new Kit(), puffs = new Puffs(time), r = rand(seed); parent.add(root);
  const lanterns = [];
  const lantern = (x, y, z, s = 1) => { const v = V(x, y, z); if (kit.base) v.applyMatrix4(kit.base); lanterns.push([v.x, v.y, v.z, s]); };
  const post = new THREE.CylinderGeometry(0.11, 0.13, 1, 10), ball = new THREE.SphereGeometry(1, 14, 10), small = new THREE.SphereGeometry(1, 9, 6), box = new THREE.BoxGeometry(1, 1, 1);
  const roofGeo = (w, d, h) => { // curved hip roof with lifted corners
    const g = new THREE.PlaneGeometry(2, 2, 16, 10).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), e = Math.max(Math.abs(x) ** 3, Math.abs(z));
      p.setXYZ(i, x * w, h * (1 - Math.abs(z)) ** 1.5 * (1 - 0.35 * x * x) + 0.42 * h * Math.abs(x) ** 5 * e, z * d);
    }
    g.computeVertexNormals();
    return g;
  };
  M.roof ??= new THREE.MeshStandardMaterial({ color: '#15707a', roughness: 0.38, side: THREE.DoubleSide });
  const gate = (x, y, z, w, text, h = 6.3, foot = 5) => {
    for (const s of [-1, 1]) {
      kit.put('lacquer', post, x + s * w, y + h / 2 - foot / 2, z, 0, 0, 0, [2, h + foot, 2]);
      kit.put('gold', post, x + s * w, y + 0.2, z, 0, 0, 0, [2.5, 0.35, 2.5]);
      kit.put('gold', post, x + s * w, y + h - 0.5, z, 0, 0, 0, [2.4, 0.2, 2.4]);
      lantern(x + s * (w + 0.95), y + h - 1.75, z, 1.05);
      kit.rod('gold', V(x + s * (w + 0.95), y + h - 0.95, z), V(x + s * (w + 0.95), y + h - 0.2, z), 0.02, 4);
    }
    kit.put('lacquer', box, x, y + h - 0.12, z, 0, 0, 0, [w * 2 + 2.6, 0.3, 0.36]);
    kit.put('lacquer', box, x, y + h - 0.95, z, 0, 0, 0, [w * 2, 0.22, 0.26]);
    kit.put('gold', box, x, y + h + 0.06, z, 0, 0, 0, [w * 2 + 2.7, 0.08, 0.42]);
    kit.put('roof', roofGeo(w + 1.9, 1.15, 0.95), x, y + h + 0.12, z);
    kit.put('gold', post, x, y + h + 1.06, z, 0, 0, Math.PI / 2, [0.9, w * 1.5, 0.9]);
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.82, 0.12), sign(text));
    p.position.set(x, y + h - 0.55, z + 0.2); if (kit.base) p.applyMatrix4(kit.base); root.add(p);
  };
  const cloudBed = (x, y, z, w, d, n) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.3, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)), q = 0.9 + r() * 1.1;
      puffs.add(0, x + (c * k * w) / 2 * 0.95, y - 1.1 - q * 0.75 - r() * 0.5, z + (s * k * d) / 2 * 0.95, q * 1.25, q * 0.82, q * 1.1);
    }
    for (let i = 0; i < n / 3; i++) puffs.add(0, x + (r() - 0.5) * w * 0.7, y - 3 - r(), z + (r() - 0.5) * d * 0.7, 1.7 + r(), 1.3, 1.7 + r());
  };
  const tree = (x, y, z, s, lean = 0.4) => {
    const at = (a, b, c) => V(x + a * s, y + b * s, z + c * s);
    kit.tube('wood', [at(0, -0.3, 0), at(lean * 0.3, 0.7, 0.1), at(-lean * 0.3, 1.4, 0), at(lean, 2.3, 0.1)], 0.17 * s, 14, 7);
    for (const [a, b, c] of [[-1.1, 2.4, 0.4], [1.4, 2.6, -0.4], [0.2, 2.9, -1], [0.4, 2.3, 1.1]]) kit.tube('wood', [at(-lean * 0.2, 1.4, 0), at(a * 0.6, 1.9, c * 0.6), at(a, b, c)], 0.08 * s, 8, 5);
    for (const [a, b, c, q] of [[-1.2, 2.6, 0.4, 0.85], [1.5, 2.8, -0.4, 0.9], [0.2, 3.3, -0.8, 1], [0.4, 2.6, 1.1, 0.8], [0.3, 3.7, 0.2, 0.85], [-0.8, 3.2, -0.5, 0.75], [1, 3.4, 0.7, 0.7], [-1.9, 2.3, -0.1, 0.5], [2.2, 2.5, 0.2, 0.52]])
      puffs.add(1, x + a * s, y + b * s, z + c * s, q * s, q * 0.8 * s, q * s);
    for (let i = 0; i < 5; i++) { const a = r() * 6.28; kit.put('peach', small, x + Math.cos(a) * 1.5 * s, y + (2 + r() * 0.5) * s, z + Math.sin(a) * 1.4 * s, 0, 0, 0, 0.17 * s); }
  };
  M.peach ??= new THREE.MeshStandardMaterial({ color: '#ff9a7c', roughness: 0.5, emissive: '#ff5a3c', emissiveIntensity: 0.15 });
  M.crag ??= new THREE.ShaderMaterial({
    uniforms: { night: NIGHT, haze: { value: HAZE_RAW } },
    vertexShader: 'varying vec3 n,w,o; varying float d; void main(){ o=position; n=normalize(mat3(modelMatrix)*normal); vec4 p=bend(modelMatrix*vec4(position,1.)); w=p.xyz; vec4 m=viewMatrix*p; d=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec3 n,w,o; varying float d; uniform vec3 haze; uniform float night;
      void main(){ vec3 N=normalize(n); float a=atan(N.z,N.x), s=.5+.5*sin(a*9.+o.x*1.7+sin(o.y*2.+o.z)*1.2);
      float t=N.y*.55+.45+.2*(s-.5); vec3 c=mix(vec3(.06,.26,.52),vec3(.12,.5,.45),smoothstep(.15,.5,t)); c=mix(c,vec3(.55,.8,.48),smoothstep(.72,.9,t));
      c*=.75+.45*max(dot(N,normalize(vec3(-.5,.6,.5))),0.); c=mix(c,vec3(1.,.77,.32),smoothstep(.86,.97,s)*.45);
      float rim=1.-abs(dot(N,normalize(cameraPosition-w))); c=mix(c,vec3(1.,.8,.35),smoothstep(.75,.95,rim)*.7); c*=mix(vec3(1.),vec3(.4,.52,.78),night);
      c=mix(c,haze,smoothstep(70.,520.,d)); gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
      #include <colorspace_fragment>
      }`,
  });
  let isle = 0;
  const island = (x, y, z, s, trees = 1) => {
    kit.put('crag', rock(++isle * 1.7), x, y, z, 0, isle, 0, [s, s * 0.9, s]);
    if (trees) tree(x, y + 0.1 * s, z, s * 0.42 * trees, isle % 2 ? 0.5 : -0.5);
    for (let i = 0; i < 6; i++) { const a = r() * 6.28, q = (0.25 + r() * 0.2) * s; puffs.add(0, x + Math.cos(a) * s, y - 0.5 * s - r() * s * 0.5, z + Math.sin(a) * s, q * 1.4, q * 0.8, q * 1.2); }
    if (s > 3) for (let i = 0; i < 4; i++) { const a = r() * 6.28; puffs.add(2, x + Math.cos(a) * s * 0.7, y + 0.2 * s, z + Math.sin(a) * s * 0.7, 0.13 * s, 0.12 * s, 0.13 * s); }
  };
  // Work in the frame of a place on the course: x right, y up, -z ahead.
  const within = (p, yaw, make) => { kit.base = puffs.base = new THREE.Matrix4().makeRotationY(yaw).setPosition(...p); make(); kit.base = puffs.base = null; };
  const finish = () => {
    kit.build(root, M); const tufts = puffs.build(root);
    const body = new THREE.SphereGeometry(0.42, 24, 9).scale(1, 0.82, 1), bp = body.attributes.position;
    for (let i = 0; i < bp.count; i++) { const a = Math.atan2(bp.getZ(i), bp.getX(i)), k = 1 - 0.06 * Math.abs(Math.sin(a * 6)); bp.setX(i, bp.getX(i) * k); bp.setZ(i, bp.getZ(i) * k); }
    body.computeVertexNormals();
    const caps = mergeGeometries([new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14).translate(0, 0.35, 0), new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14).translate(0, -0.35, 0), new THREE.CylinderGeometry(0.02, 0.02, 0.4, 5).translate(0, 0.55, 0)]);
    const tassel = new THREE.CylinderGeometry(0.03, 0.09, 0.55, 8).translate(0, -0.68, 0);
    const lamp = [[body, M.lantern], [caps, M.gold], [tassel, M.mane]].map(([g, m]) => { const q = new THREE.InstancedMesh(g, m, lanterns.length); q.castShadow = true; root.add(q); return q; });
    const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const swing = (t) => { lanterns.forEach(([x, y, z, s], i) => { q.setFromEuler(e.set(Math.sin(t * 1.3 + i * 1.7) * 0.07, i, Math.sin(t * 1.1 + i) * 0.09)); mat4.compose(V(x, y, z), q, V(s, s, s)); for (const m of lamp) m.setMatrixAt(i, mat4); }); for (const m of lamp) m.instanceMatrix.needsUpdate = true; };
    swing(0); if (lanterns.length) lamp.forEach(roomy);
    const ball = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
    return { root, update(t, at) { const d = Math.hypot(at.x - ball.center.x, at.z - ball.center.z) - ball.radius; root.visible = d < 330; if (d < 60 && lanterns.length) swing(t); if (d < 330) tufts.userData.lod(at, 34); } };
  };
  return { root, kit, puffs, r, lanterns, lantern, post, ball, box, roofGeo, gate, cloudBed, tree, island, within, finish };
}

export function buildStage(level, M, T, time) {
  const root = new THREE.Group(), movers = {};

  buildSurfaces(level, root, movers, (mat) => { if (mat.startsWith('man:')) M[mat] ??= new THREE.MeshStandardMaterial({ map: man(mat.slice(6), mat[4] === 'r'), roughness: 0.4 }); return M[mat]; });

  const D = dresser(root, M, time, 77), { kit, puffs, r, lantern, post, ball, box, roofGeo, gate, cloudBed, tree, island } = D;

  // ---- 1. terrace
  cloudBed(0, 0, -0.5, 10, 13, 26); cloudBed(-12.5, 0, -1.5, 3, 3, 9);
  { // the peach of the immortals, inlaid where he lands, and a stone peach on a post at each corner
    const seal = new THREE.Mesh(new THREE.RingGeometry(0, 2.35, 64, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: T.emblem.map, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    seal.position.set(0, 0.012, 2.6); seal.receiveShadow = true; root.add(roomy(seal));
    const fruit = new THREE.SphereGeometry(1, 22, 16), fp = fruit.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), up = Math.max(0, y) ** 3, groove = 1 - 0.13 * Math.exp(-((Math.atan2(x, z) / 0.3) ** 2)) * (1 - y * y); fp.setXYZ(i, x * groove * (1 - 0.25 * up), y * 0.95 + 0.28 * up, z * groove * (1 - 0.25 * up)); } fruit.computeVertexNormals();
    for (const s of [-1, 1]) for (const z of [5.75, -6.75]) {
      const x = s * 5.32; kit.put('lacquer', box, x, 0.1, z, 0, 0, 0, [0.5, 2.2, 0.5]); kit.put('gold', box, x, 1.22, z, 0, 0, 0, [0.62, 0.1, 0.62]); kit.put('gold', box, x, 0.05, z, 0, 0, 0, [0.58, 0.1, 0.58]);
      kit.put('peach', fruit, x, 1.66, z, 0, s * 0.5, 0, 0.42); for (const k of [-1, 1]) kit.put('leafSide', ball, x + k * 0.3, 1.4, z + 0.1, 0, k * 0.5, k * 0.7, [0.3, 0.05, 0.13]);
    }
  }
  gate(0, 0, -7.7, 2.55, '桃園');
  island(13.4, -2.4, -6.5, 4, 1.2); island(-9.4, -1.8, 5.5, 3.6, 1.1); island(-10.5, -2.2, -9, 3, 1); island(14.5, -3.8, -17, 3.4, 1.1); // kept clear of the opening sweep of the camera
  // ---- 2. bridge rails
  const bridge = level.paths.bridge, L = bridge.at(-1).s;
  for (const s of [-1, 1]) {
    const at = (d, h) => V(...onPath(bridge, d, s * 1.8, h));
    for (let d = 0.4; d <= L; d += (L - 0.8) / 14) { const a = at(d, -0.35), b = at(d, 0.98); kit.rod('lacquer', a, b, 0.09); kit.put('gold', ball, b.x, b.y + 0.07, b.z, 0, 0, 0, 0.12); }
    for (const [h, w] of [[0.8, 0.07], [0.42, 0.045]]) kit.tube('lacquer', Array.from({ length: 25 }, (_, i) => at((i / 24) * L, h)), w, 48, 6);
    for (let i = 0; i < 4; i++) {
      const p = at(2.6 + i * (L - 5.2) / 3, -0.3), q = V(p.x + s * 0.55, p.y + 3, p.z);
      kit.tube('lacquer', [p, V(p.x + s * 0.12, p.y + 1.8, p.z), V(p.x + s * 0.2, p.y + 2.9, p.z), V(p.x + s * 0.55, p.y + 3.15, p.z), V(p.x + s * 0.85, p.y + 2.95, p.z)], 0.06, 20, 6);
      lantern(q.x + s * 0.3, q.y - 0.85, q.z, 0.8);
    }
  }
  for (const z of [-11, -17, -23]) for (const s of [-1, 1]) { const q = 1.6 + r(); puffs.add(0, s * (1 + r()), -2.6 - r(), z, q * 1.3, q * 0.8, q); }
  // ---- 3. parasol handles and floating supports
  level.parasols.forEach(({ c }, i) => {
    kit.rod('wood', V(c[0], c[1] + 0.3, c[2]), V(c[0], c[1] - 7, c[2]), 0.16);
    kit.put('gold', ball, c[0], c[1] - 7, c[2], 0, 0, 0, 0.32);
    const g = movers[`parasol${i}`];
    const ribs = new Kit();
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ribs.rod('wood', V(0.1, -2.6, 0), V(Math.cos(a) * 3.1, -0.02, Math.sin(a) * 3.1), 0.045, 5); }
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; ribs.rod(k % 2 ? 'gold' : 'lacquer', V(Math.cos(a) * 4.34, -0.16, Math.sin(a) * 4.34), V(Math.cos(a) * 4.34, -0.75 - 0.2 * (k % 2), Math.sin(a) * 4.34), 0.035, 4); }
    ribs.put('gold', ball, 0, 0.5, 0, 0, 0, 0, [0.42, 0.1, 0.42]);
    ribs.build(g, M);
    cloudBed(c[0], c[1] - 6, c[2], 2.6, 2.6, 7);
  });
  island(-8.5, -3, -35, 3.6, 1.2); island(14.5, -4, -45, 3.8, 1.2);
  // ---- 4. drums
  cloudBed(0, -2, -53, 8, 8, 20);
  gate(0, -2, -57.6, 6.2, '雷鼓', 6.8);
  cloudBed(0, -7.2, -89, 9, 8, 22);
  for (const [z, y] of [[-63, -3.6], [-70, -5.4], [-77, -7.2]]) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const q = 1.4 + r(); puffs.add(0, s * (4.4 + r()), y - 1.2 - q * 0.8, z + r() * 5, q * 1.3, q * 0.8, q * 1.2); }
  island(-12.5, -7, -66, 4, 1.1); island(13, -6, -70, 3.6, 1.2);
  // ---- 5. the dragon
  const dragon = level.paths.dragon, DL = dragon.at(-1).s, W = level.dragonW;
  const fin = new THREE.ConeGeometry(0.34, 1.25, 5, 1).translate(0, 0.5, 0).scale(0.35, 1, 1);
  for (let d = 5; d < DL - 4; d += 1.3) for (const s of [-1, 1]) {
    const h = level.dragonRim(d), a = onPath(dragon, d, s * (W + 0.2), h - 0.1), f = dragon[Math.min(dragon.length - 1, Math.round(d / 0.7))];
    const m = new THREE.Matrix4().makeBasis(V(...f.r).multiplyScalar(s), V(...f.u), V(...f.f).multiplyScalar(-s)).setPosition(...a);
    m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s * 0.7, 0, -0.55))).scale(V(1, 0.75 + 0.35 * Math.sin(d * 0.8) ** 2, 1).multiplyScalar(0.6 + 0.4 * Math.min(1, d / 30)));
    kit.add(Math.round(d / 1.3) % 2 ? 'gold' : 'mane', fin, m);
  }
  const thick = (mat, pts, r0, r1, seg = 60, rad = 14, tag) => { // tapering tube
    const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, rad), p = g.attributes.position;
    for (let i = 0; i <= seg; i++) { const o = c.getPointAt(i / seg), k = r0 + (r1 - r0) * (i / seg); for (let j = 0; j <= rad; j++) { const q = i * (rad + 1) + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } }
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 4, uv.getX(i) * seg * 0.22);
    g.computeVertexNormals(); kit.add(mat, g); return c;
  };
  // tail curling out from under the first court
  const tail = thick('hide', [V(0, -9.2, -97), V(-1, -9.8, -91), V(-6, -10.6, -87), V(-11, -9, -90), V(-13, -5.5, -95), V(-11, -3.2, -99), V(-8.6, -4, -100)], 1.7, 0.18);
  for (let i = 0; i < 16; i++) { const p = tail.getPointAt(0.35 + i * 0.04); kit.put('mane', fin, p.x, p.y + 0.9 - i * 0.045, p.z, 0.5, i, 0, 0.8 - i * 0.025); }
  for (let i = 0; i < 7; i++) kit.put('mane', new THREE.ConeGeometry(0.22, 2, 6).translate(0, 0.9, 0), -8.6, -4, -100, Math.sin(i * 2) * 0.8, 0, -1.6 + Math.cos(i * 2.3) * 0.8);
  // neck rising beside the court beyond
  const neck = thick('hide', [V(61, -19.6, -114), V(61, -21.5, -120), V(56, -23.5, -126), V(49.5, -21, -128), V(47.5, -16, -126), V(49, -12.6, -122.6)], 2.3, 1.35);
  for (let i = 0; i < 18; i++) { const p = neck.getPointAt(0.45 + i * 0.03), t = neck.getTangentAt(0.45 + i * 0.03); kit.put(i % 2 ? 'gold' : 'mane', fin, p.x - 1.2, p.y + 0.4, p.z - 1, 0.6 - t.y, 0.8, 0.9, 1.35); }
  const head = dragonHead(M); head.position.set(50, -11.4, -121); root.add(head);
  cloudBed(61, -17.2, -122, 8, 8, 22);
  for (let i = 0; i < 12; i++) { const p = onPath(dragon, 12 + i * 8.5, (i % 2 ? 1 : -1) * 3.6, -3.4), q = 1.6 + r() * 1.3; puffs.add(0, ...p, q * 1.4, q * 0.85, q * 1.2); }
  island(16, -14, -104, 4.4, 1.2); island(44, -18, -108, 4.6, 1.2); island(48, -19, -78, 4.2, 1.2); island(72, -20, -100, 4, 1.2);
  // ---- 5b. nimbus crossing
  level.nimbus.forEach((c, i) => {
    const p = new Puffs(time), n = 15;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, q = 0.62 + 0.3 * Math.abs(Math.sin(k * 2.7 + i)); p.add(3, Math.cos(a) * 2.2, -0.38 - q * 0.25, Math.sin(a) * 2.2, q * 1.15, q * 0.8, q); }
    for (const [x, y, z, q] of [[-3, -0.6, 0.2, 0.55], [-3.7, -0.7, 0, 0.36], [0, -1.05, 0, 1.6], [1, -1, 0.8, 1.1], [-1, -1, -0.8, 1.1]]) p.add(3, x, y, z, q * 1.2, q * 0.75, q);
    p.build(movers[`nimbus${i}`]);
  });
  const LO = level.lotus;
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 10; k++) {
    const a = ((k + ring * 0.5) / 10) * Math.PI * 2, R2 = LO.r + 0.1 + ring * 0.3;
    kit.put('petal', new THREE.SphereGeometry(1, 10, 8, 0, Math.PI).rotateX(-Math.PI / 2), LO.c[0] + Math.cos(a) * R2, LO.c[1] - 0.42 - ring * 0.25, LO.c[2] + Math.sin(a) * R2, 0, -a - Math.PI / 2, 0, [0.72, 0.42, 1.05]);
  }
  kit.rod('leaf', V(LO.c[0], LO.c[1] - 0.4, LO.c[2]), V(LO.c[0] + 0.8, LO.c[1] - 26, LO.c[2] + 1), 0.24, 8);
  for (const [x, y] of [[4.9, -7.2], [34.2, -9.9]]) for (const s of [-1, 1]) { const z = LO.c[2] + s * (x > 9 ? 1.55 : 2.6), t = y + 1.9; kit.rod('lacquer', V(x, y - 1.2, z), V(x, t, z), 0.09); kit.put('gold', ball, x, t + 0.08, z, 0, 0, 0, 0.16); lantern(x + 0.42, t - 1, z, 0.7); kit.rod('gold', V(x, t - 0.2, z), V(x + 0.42, t - 0.25, z), 0.03, 5); }
  for (const x of [5.3, 7.5]) kit.rod('lacquer', V(x, -9.5, -85.4), V(x, -4.7, -85.4), 0.09);
  kit.put('lacquer', box, 6.4, -4.6, -85.4, 0, 0, 0, [3.2, 0.14, 0.24]);
  { const p = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.79, 0.1), sign('筋斗雲')); p.position.set(6.4, -5.15, -85.38); root.add(p); }
  for (const [x, y, z] of [[36, -11.4, -88.6], [38.6, -11.8, -88.8]]) puffs.add(0, x, y, z, 1.4, 0.7, 1.1);

  // ---- 6. bell frames
  for (const { pivot: [x, y, z] } of level.bells) {
    for (const s of [-1, 1]) { kit.tube('lacquer', [V(x + s * 6.6, y - 14, z), V(x + s * 6.1, y - 6, z), V(x + s * 5.6, y + 0.9, z)], 0.24, 16, 10); lantern(x + s * 6.6, y - 1.6, z, 1); kit.rod('gold', V(x + s * 6.6, y - 0.75, z), V(x + s * 6.6, y + 0.3, z), 0.02, 4); puffs.add(0, x + s * 6.4, y - 12, z, 2, 1.2, 1.8); }
    kit.put('lacquer', box, x, y + 0.42, z, 0, 0, 0, [15, 0.4, 0.5]); kit.put('gold', box, x, y + 0.66, z, 0, 0, 0, [15.2, 0.1, 0.56]);
    kit.put('gold', post, x, y + 0.1, z, Math.PI / 2, 0, 0, [2.6, 0.9, 2.6]);
    kit.put('roof', roofGeo(8.4, 1.3, 0.9), x, y + 0.72, z);
  }
  gate(61, -17.2, -126.7, 2.3, '鐘');
  for (const z of [-131, -137, -143, -149]) { const q = 1.4 + r(); puffs.add(0, 61 + (r() - 0.5) * 2, -19.4, z, q * 1.4, q * 0.8, q * 1.2); }
  island(49, -19, -140, 4, 1.2); island(74, -20, -134, 4.4, 1.2);
  // ---- 7. the leap and the moon gate
  cloudBed(61, -17.2, -154.5, 6.5, 5, 16);
  const end = dresser(root, M, time, 78); finale(end);
  function finale({ kit, puffs, r, lantern, ball, box, roofGeo, cloudBed, island, gate, root }) {
  const [ex, ey, ez] = level.end; cloudBed(ex, ey, ez - 3.5, 7, 7, 18); gate(ex, ey, ez - 0.7, 3.9, '月門');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = onPath(level.paths.ramp, 1 + i * 7.4, s * 2.5, -0.4); kit.rod('lacquer', V(...p), V(p[0], p[1] + 2.4, p[2]), 0.07); kit.put('gold', ball, p[0], p[1] + 2.45, p[2], 0, 0, 0, 0.14); lantern(p[0] + s * 0.42, p[1] + 1.35, p[2], 0.75); kit.rod('gold', V(p[0], p[1] + 2.2, p[2]), V(p[0] + s * 0.42, p[1] + 2.15, p[2]), 0.03, 5); }
  const [px, py, pz] = level.plaza.c;
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, q = 1.3 + r() * 1.2; puffs.add(0, px + Math.cos(a) * 8.4, py - 1.3 - q * 0.8, pz + Math.sin(a) * 8.4, q * 1.3, q * 0.85, q * 1.2); }
  island(px - 15, py - 3, pz - 13, 6, 1.4); island(px + 15.5, py - 3, pz - 12, 6, 1.4); island(px + 16, py - 2, pz + 7, 3.6, 1.2); island(px - 15, py - 2, pz + 6, 3.6, 1.2);
  const G = level.goal, gy = G.p[1] + G.r - 0.3;
  kit.add('lacquer', new THREE.TorusGeometry(G.r + 0.42, 0.42, 16, 64).scale(1, 1, 0.95).translate(G.p[0], gy, G.p[2]));
  for (const z of [-0.36, 0.36]) kit.add('gold', new THREE.TorusGeometry(G.r + 0.1, 0.09, 10, 64).translate(G.p[0], gy, G.p[2] + z));
  for (let i = 0; i < 14; i++) { const a = 0.15 + (i / 13) * (Math.PI - 0.3); kit.put('gold', ball, G.p[0] + Math.cos(a) * (G.r + 0.86), gy + Math.sin(a) * (G.r + 0.86), G.p[2], 0, 0, 0, 0.14); }
  for (const s of [-1, 1]) { kit.put('lacquer', box, G.p[0] + s * 2.75, G.p[1] + 1.05, G.p[2], 0, 0, 0, [0.95, 2.1, 0.95]); kit.put('gold', box, G.p[0] + s * 2.75, G.p[1] + 2.16, G.p[2], 0, 0, 0, [1.1, 0.14, 1.1]); kit.put('gold', box, G.p[0] + s * 2.75, G.p[1] + 0.1, G.p[2], 0, 0, 0, [1.1, 0.2, 1.1]); lantern(G.p[0] + s * 3.9, gy + 1.2, G.p[2], 1.2); kit.tube('gold', [V(G.p[0] + s * 2.4, gy + 1.9, G.p[2]), V(G.p[0] + s * 3.3, gy + 2.7, G.p[2]), V(G.p[0] + s * 3.9, gy + 2.15, G.p[2])], 0.05, 14, 6); }
  kit.put('roof', roofGeo(3.2, 1.1, 1), G.p[0], gy + G.r + 0.75, G.p[2]);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(2, 0.75, 0.12), sign('月門')); plate.position.set(G.p[0], gy + G.r + 0.45, G.p[2] + 0.5); root.add(plate);
  }
  const G = level.goal, gy = G.p[1] + G.r - 0.3, veil = new THREE.Mesh(new THREE.CircleGeometry(G.r + 0.1, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time, open: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p=position.xy/2.4; gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*vec4(position,1.)); }',
    fragmentShader: 'varying vec2 p; uniform float time, open; void main(){ float r=length(p), a=atan(p.y,p.x); float s=.5+.5*sin(a*3.+r*9.-time*2.2), q=.5+.5*sin(a*5.-r*14.+time*1.6); float k=mix(.28,.6,s*q)+smoothstep(.7,1.,r)*.5; vec3 c=mix(vec3(1.,.86,.5),vec3(1.4,1.35,1.1),s); gl_FragColor=vec4(c*(1.+open*2.),k*(1.-open*.6)); }',
  }));
  veil.position.set(G.p[0], gy, G.p[2]); root.add(veil);

  const sets = [D.finish(), end.finish()];

  const beacons = buildBeacons(level, root, time); buildChevrons(level, root, time);
  const pulse = {}, move = poser(level, movers), journey = dressJourney(level, { root, movers, sets }, M, time);
  return {
    root, movers, head, veil, beacons, journey,
    hit(name) { pulse[name] = 1; },
    update(t, dt, simT, ballPos) {
      move(simT, ballPos, (b, g) => { if (b.tag === 'drum') { const k = (pulse[b.name] = Math.max(0, (pulse[b.name] ?? 0) - dt * 3.2)), w = Math.sin(k * 16) * k * 0.16; g.scale.set(1 + w, 1 - w * 1.2, 1 + w); } });
      for (const d of sets) d.update(t, ballPos);
      journey.update(t, dt, simT, ballPos);
      head.userData.update(t, ballPos);
    },
  };
}

// The dragon whose back you have just rolled down. It watches the ball.
function dragonHead(M) {
  const H = new THREE.Group(), K = new Kit(), ball = new THREE.SphereGeometry(1, 20, 14);
  const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s).translate(0, h / 2, 0);
  // Facing +z.
  K.put('hide', ball, 0, 0, -0.2, 0, 0, 0, [1.35, 1.15, 1.6]);
  K.put('hide', ball, 0, 0.1, 1.5, 0, 0, 0, [0.95, 0.62, 1.5]);
  K.put('hide', ball, 0, 0.36, 2.55, 0, 0, 0, [0.72, 0.42, 0.5]);
  for (const s of [-1, 1]) {
    K.put('gold', ball, s * 0.36, 0.5, 2.85, 0, 0, 0, [0.24, 0.2, 0.24]);
    K.put('ink', ball, s * 0.36, 0.5, 3.04, 0, 0, 0, [0.11, 0.09, 0.08]);
    K.put('white', ball, s * 0.78, 0.68, 0.78, 0, 0, 0, 0.42);
    K.put('gold', ball, s * 0.8, 1.02, 0.7, 0.3, 0, s * -0.5, [0.6, 0.2, 0.55]);
    K.tube('gold', [V(s * 0.5, 0.9, -0.3), V(s * 0.9, 1.9, -0.9), V(s * 0.8, 2.7, -1.9), V(s * 1.3, 3.5, -2.4)], 0.16, 20, 8);
    K.tube('gold', [V(s * 0.85, 2.0, -1), V(s * 1.5, 2.5, -1.1), V(s * 1.8, 3.1, -1)], 0.11, 12, 7);
    K.put('hide', cone(0.3, 1.2), s * 1.2, 0.5, -0.5, -0.9, 0, s * -1.1);
    for (let i = 0; i < 5; i++) K.put('white', cone(0.09, 0.34, 6), s * (0.72 - i * 0.03), -0.18, 2.4 - i * 0.42, Math.PI, 0, 0);
    for (let i = 0; i < 6; i++) K.put(i % 2 ? 'gold' : 'mane', cone(0.34, 1.9 - i * 0.12, 6), s * 1.15, 0.7 - i * 0.34, -0.7 - (i % 2) * 0.3, -1.5, 0, s * (-0.6 - i * 0.12), [1, 1, 0.6]);
  }
  for (let i = 0; i < 5; i++) K.put(i % 2 ? 'gold' : 'mane', cone(0.3, 1.7, 6), 0, 1 - i * 0.05, -0.4 - i * 0.35, -0.9, 0, (i - 2) * 0.25);
  K.build(H, M);
  const eyes = [-1, 1].map((s) => { const m = new THREE.Mesh(ball, M.ink); m.scale.set(0.17, 0.24, 0.12); m.position.set(s * 0.94, 0.7, 1.12); H.add(m); return m; });
  const jaw = new THREE.Group(), J = new Kit();
  J.put('belly', ball, 0, -0.08, 1.2, 0, 0, 0, [0.72, 0.25, 1.35]);
  J.put('lacquer', ball, 0, 0.1, 1.3, 0, 0, 0, [0.42, 0.12, 1.1]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) J.put('white', cone(0.08, 0.28, 6), s * 0.55, 0.08, 2.05 - i * 0.4);
  for (let i = 0; i < 5; i++) J.put('mane', cone(0.16, 1.1, 6), (i - 2) * 0.22, -0.2, 1.7 - Math.abs(i - 2) * 0.2, Math.PI - 0.3, 0, 0);
  J.build(jaw, M); jaw.position.set(0, -0.42, 0); H.add(jaw);
  const whisk = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), M.gold); H.add(m); return { m, s }; });
  H.scale.setScalar(1.45);
  let look = 0.4;
  H.userData.update = (t, ball) => {
    const dx = ball.x - H.position.x, dz = ball.z - H.position.z;
    let want = Math.atan2(dx, dz); want = Math.max(-0.2, Math.min(2.2, want));
    look += (want - look) * 0.03;
    H.rotation.set(0.12 + Math.sin(t * 0.9) * 0.06, look, Math.sin(t * 0.7) * 0.06);
    H.position.y = -11.4 + Math.sin(t * 0.8) * 0.35;
    jaw.rotation.x = 0.28 + Math.sin(t * 1.1) * 0.13;
    for (const { m, s } of whisk) {
      const w = (k) => Math.sin(t * 1.7 + k + s) * 0.3;
      m.geometry.dispose();
      m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.5, 0.25, 2.7), V(s * 1.4, 0.5 + w(0), 3), V(s * 2.4, -0.1 + w(1.2), 2.4), V(s * 3.3, 0.3 + w(2.4), 1.4), V(s * 4, -0.2 + w(3.6), 0.4)]), 24, 0.06, 5);
    }
    eyes.forEach((e2, i) => { e2.position.z = 1.12 + 0.02 * Math.sin(t * 2 + i); });
  };
  return H;
}
