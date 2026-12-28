// The room the book is in, which to a snail is most of the sky: a stone vault, a rose window with the evening sun behind it, tall lancets to either side, and shelf upon shelf of other books.
import * as THREE from 'three';
import { V } from '../../kit.js';
import { clamp } from '../../shapes.js';
import { AIR, HEAD, HASH, ROSE } from './look.js';

const lin = (h) => { const c = new THREE.Color(h); return V(c.r, c.g, c.b); };
// The light in each land: the haze, the sun, the light from above, what comes up from the page, and how thick the haze is.
const LIGHT = {
  capital: ['#e8b878', [1.12, 0.95, 0.70], [0.42, 0.40, 0.50], [0.46, 0.34, 0.20], 0.0034], quill: ['#e6b676', [1.10, 0.94, 0.70], [0.42, 0.40, 0.48], [0.46, 0.35, 0.21], 0.0034], letters: ['#e4b070', [1.12, 0.93, 0.68], [0.42, 0.39, 0.47], [0.47, 0.35, 0.20], 0.0036], cat: ['#e0aa6c', [1.10, 0.92, 0.68], [0.42, 0.39, 0.47], [0.46, 0.34, 0.20], 0.0038],
  wax: ['#d88a58', [1.14, 0.88, 0.62], [0.44, 0.36, 0.42], [0.48, 0.30, 0.18], 0.0040], vine: ['#d8b878', [1.08, 0.97, 0.68], [0.40, 0.43, 0.44], [0.42, 0.37, 0.20], 0.0036], dragon: ['#c89a60', [1.10, 0.92, 0.64], [0.38, 0.42, 0.46], [0.42, 0.33, 0.19], 0.0042], worm: ['#c08a50', [1.04, 0.86, 0.60], [0.42, 0.36, 0.36], [0.46, 0.33, 0.18], 0.0046],
  sea: ['#a8c0d0', [1.08, 0.98, 0.80], [0.40, 0.46, 0.60], [0.28, 0.36, 0.48], 0.0034], ship: ['#a4c0d8', [1.08, 1.00, 0.84], [0.40, 0.48, 0.62], [0.28, 0.38, 0.52], 0.0032], whale: ['#a0bcd8', [1.06, 0.99, 0.84], [0.40, 0.48, 0.62], [0.28, 0.38, 0.52], 0.0034], dial: ['#c0aac0', [1.10, 0.94, 0.72], [0.42, 0.42, 0.56], [0.40, 0.33, 0.30], 0.0036],
  lists: ['#c8c890', [1.10, 0.99, 0.72], [0.42, 0.46, 0.50], [0.36, 0.38, 0.20], 0.0034], fort: ['#d8b080', [1.12, 0.94, 0.68], [0.42, 0.41, 0.48], [0.44, 0.34, 0.22], 0.0036], siege: ['#d8a070', [1.12, 0.90, 0.64], [0.42, 0.40, 0.48], [0.44, 0.32, 0.21], 0.0036], babel: ['#d09a78', [1.12, 0.90, 0.66], [0.42, 0.40, 0.52], [0.44, 0.31, 0.24], 0.0038],
  mouth: ['#7a2a1c', [1.00, 0.66, 0.44], [0.40, 0.24, 0.26], [0.70, 0.24, 0.08], 0.0072], gold: ['#f0c070', [1.16, 1.00, 0.72], [0.48, 0.43, 0.46], [0.56, 0.42, 0.22], 0.0028], finis: ['#f8cc80', [1.18, 1.02, 0.74], [0.50, 0.45, 0.48], [0.58, 0.44, 0.24], 0.0024],
};

export function buildSky(level, root) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...AIR }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }', fragmentShader: `varying vec3 d; ${HEAD}${HASH}${ROSE}
    vec3 stone(vec2 q, vec3 c){ vec2 k=vec2(q.x+step(.5,fract(q.y*.5))*.5,q.y); vec2 f=abs(fract(k)-.5); float j=smoothstep(.455,.49,max(f.x,f.y)); return c*(.88+.24*h2(floor(k)))*(1.-.42*j); }
    // a tall pointed window: q.x across it from -1 to 1, q.y up it from 0 to 1
    vec4 lancet(vec2 q, float w){ float top=1.-.22*(1.-sqrt(max(0.,1.-q.x*q.x*.98))); float in1=smoothstep(1.,1.-w*3.,abs(q.x))*smoothstep(top,top-w,q.y)*smoothstep(0.,w,q.y); vec2 k=vec2(q.x*3.,q.y*15.); vec2 r=vec2(k.x+k.y,k.x-k.y)*.5, f=abs(fract(r)-.5); float lead=smoothstep(.5,.44-w*3.,max(f.x,f.y)); vec2 id=floor(r); vec3 c=mix(vec3(.10,.22,.85),glassHue(h2(id)),.25+.5*h2(id+3.));
      // three medallions, one above another, and a figure in each: a halo, a head, a robe
      { float y=q.y*3.3-.12, n=floor(y); vec2 m=vec2(q.x*.95,(fract(y)-.5)*1.28); float d=length(m), pane=smoothstep(.60,.57,d)*step(n,2.); vec3 a=glassHue(n*.4+.05), b=glassHue(n*.4+.45); vec3 g=mix(vec3(1.,.72,.2),a*.55+vec3(0.,.02,.12),smoothstep(.50,.48,d)); g=mix(g,vec3(1.,.78,.25),smoothstep(.21,.19,length(m-vec2(0.,.17)))); g=mix(g,vec3(1.,.80,.62),smoothstep(.12,.10,length(m-vec2(0.,.16)))); g=mix(g,b,smoothstep(.02,.0,abs(m.x)-.10-.22*smoothstep(.06,-.46,m.y))*smoothstep(.07,.04,m.y)*step(d,.48)); c=mix(c,g,pane); lead=mix(lead,smoothstep(.0,.03+w,abs(d-.58)),smoothstep(.70,.62,d)*step(n,2.)); }
      return vec4(c,in1*lead); }
    void main(){ vec3 q=normalize(d); float up=q.y, az=atan(q.x,-q.z), px=max(length(fwidth(q)),.0008); vec3 s=normalize(vec3(sunW.x,.30,sunW.z)), r=normalize(cross(vec3(0.,1.,0.),s)), u=cross(s,r); float z=dot(q,s); vec2 k=vec2(dot(q,r),dot(q,u))/max(z,.05)/.42; float l=length(k), a0=az-atan(s.x,-s.z); a0=atan(sin(a0),cos(a0));
      vec3 wall=mix(vec3(.46,.27,.15),vec3(.15,.09,.075),smoothstep(0.,.8,up)); vec3 c=stone(vec2(az*9.,up*15.),wall);
      // ribs of the vault, springing from between the windows
      { float n=az*8./6.28318, f=abs(fract(n+.5)-.5), v=smoothstep(.42,1.,up); float rib=smoothstep(.045+v*.12,.02+v*.05,abs(f-.5+.36*pow(max(0.,(up-.34)/.66),.7)))*smoothstep(.30,.36,up); c=mix(c,vec3(.50,.33,.20)*(1.-.45*v),rib); c=mix(c,vec3(.44,.29,.18),smoothstep(.05,.035,abs(f-.5))*smoothstep(.36,.34,up)); }
      // tall windows, but not where the rose is
      { float n=az*16./6.28318, id=floor(n), f=(fract(n)-.5)*2.; float m0=(id+.5)*6.28318/16.-atan(s.x,-s.z), side=abs(atan(sin(m0),cos(m0))); vec2 w=vec2(f/.58,(up-.045)/.30); if(side>.62&&side<2.35&&abs(w.x)<1.25&&w.y>-.1&&w.y<1.15){ vec2 e=vec2(abs(w.x),w.y); float edge=1.-.22*(1.-sqrt(max(0.,1.-min(1.,w.x*w.x/1.44)))); c=mix(c,vec3(.54,.36,.22),smoothstep(1.2,1.16,e.x)*smoothstep(edge+.1,edge+.07,w.y)*smoothstep(-.06,-.04,w.y)); vec4 g=lancet(w,.012+px*2.); c=mix(c,vec3(.06,.035,.03),smoothstep(1.02,1.,e.x)*smoothstep(edge+.01,edge,w.y)*step(0.,w.y)); c=mix(c,g.rgb*(1.02-.34*smoothstep(.9,2.2,side)),g.a); } c+=vec3(.20,.16,.20)*exp(-pow((fract(n)-.5)*3.,2.)-pow((up-.2)*5.,2.))*step(.62,side)*step(side,2.35)*.5; }
      // books, on the wall behind
      if(abs(a0)>2.3){ float y=(up-.03)*11., n=floor(y), f=fract(y); if(n>=0.&&n<6.){ float x=az*46.+n*7.3, b=floor(x), h=.62+.3*h2(vec2(b,n)), t=abs(fract(x)-.5); vec3 spine=h2(vec2(b,n+9.))<.4?vec3(.34,.09,.05):h2(vec2(b,n+9.))<.7?vec3(.28,.17,.08):vec3(.10,.12,.20); spine*=.8+.5*smoothstep(.5,.1,t); spine+=vec3(.5,.34,.1)*step(abs(f-h*.75),.02)+vec3(.5,.34,.1)*step(abs(f-h*.3),.02); vec3 m=f<h?spine*smoothstep(.5,.44,t):vec3(.05,.03,.025); m=mix(vec3(.30,.17,.08),m,smoothstep(.0,.03,f)*smoothstep(1.,.95,f)); c=mix(c,m,.92); } }
      // the rose
      if(z>0.){ c=mix(c,vec3(.60,.40,.24)*(.7+.5*smoothstep(1.2,1.04,l)),smoothstep(1.22,1.20,l)); c=mix(c,vec3(.36,.22,.13),smoothstep(.02,.0,abs(l-1.12))); vec4 g=roseAt(k,px*1.6/.52*.14); c=mix(c,vec3(.075,.04,.035)+vec3(.30,.18,.08)*smoothstep(.2,1.,l),smoothstep(1.04,1.02,l)); vec3 sd=normalize(sunW); float sun=max(dot(q,sd),0.); c=mix(c,g.rgb*g.rgb*.35+g.rgb*(.95+.25*sin(l*9.))+vec3(1.7,1.25,.7)*pow(sun,90.)*1.3,g.a);
        // and the light falling in through it
        float ang=atan(k.y,k.x), ray=.5+.5*sin(ang*12.+.6*sin(ang*5.+airTime*.07)); c+=vec3(1.,.70,.36)*(exp(-l*l*.5)*.20+exp(-l*.9)*(.10+.16*ray*smoothstep(.7,1.6,l)))*(1.-.86*g.a*smoothstep(1.03,1.,l)); }
      { vec2 m=vec2(az*22.,up*26.+airTime*.05); vec2 id=floor(m); float dust=smoothstep(.09,.0,length(fract(m+.2*sin(airTime*.3+id.yx))-.5)); c+=vec3(1.,.8,.5)*dust*step(.93,h2(id))*.4*smoothstep(1.8,.2,abs(a0)); } // motes in it
      c=mix(c,vec3(.55,.11,.045)*(.6+.5*n2(vec2(az*5.,up*7.-airTime*.35))),fire*.72*smoothstep(1.,.1,up)); c=mix(fogC,c,smoothstep(-.03,.13,up)*.92); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky'; root.add(dome);

  const zones = Object.values(level.zones), cols = zones.map((z) => { const [f, a, b, c, n] = LIGHT[z.id]; return { mid: (z.a + z.b) / 2, f: lin(f), a: V(...a), b: V(...b), c: V(...c), n, h: z.id === 'mouth' ? 1 : 0 }; }), sun = V(-0.17, 0.72, -0.67).normalize(), fog = new THREE.Color(); cols[0].mid = 0; cols.at(-1).mid = level.length - 25; AIR.sunW.value.copy(sun);
  return {
    root: dome, sun, fog, dome, beam: { dir: V(sun.x, 0.3, sun.z).normalize(), color: [1, 0.76, 0.48], k: 0.7 },
    at(m) { let i = 0; while (i < cols.length - 2 && m > cols[i + 1].mid) i++; const A = cols[i], B = cols[i + 1]; let k = clamp((clamp((m - A.mid) / (B.mid - A.mid), 0, 1) - 0.2) / 0.6, 0, 1); k = k * k * (3 - 2 * k); const mix = (key, to) => to.copy(A[key]).lerp(B[key], k); mix('f', AIR.fogC.value); mix('a', AIR.keyC.value); mix('b', AIR.skyC.value); mix('c', AIR.lowC.value); AIR.fogD.value.y = A.n + (B.n - A.n) * k; AIR.fire.value = A.h + (B.h - A.h) * k; fog.setRGB(...AIR.fogC.value.toArray()); },
    update() {}, dispose() { dome.geometry.dispose(); dome.material.dispose(); },
  };
}
