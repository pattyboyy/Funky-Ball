// Overhead there is a sheet of glass, and above that the arcade, a hundred times as big, with the lights off: two neon tubes, a moon at the window, a mirror ball that nobody has remembered to stop. Round
// about there is the cabinet; and at the far end, as tall as a cathedral, the head of the machine with its painted glass and the score. All of it is looked up for every pixel from where the camera really is.
import * as THREE from 'three';
import { V } from '../../kit.js';
import { clamp } from '../../shapes.js';
import { AIR, HEAD, HASH } from './look.js';
import { WINDOWS } from './paint.js';

export const BOX = [[-215, -35, -392], [50, 62, 66]], HEADBOX = [[-215, 0, -486], [50, 226, -392]], FACE = [58, 165]; // the cabinet, up to the glass; the head; and how far up the picture begins and how tall it is
const lin = (h) => { const c = new THREE.Color(h); return V(c.r, c.g, c.b); };
// The light in each land: the haze, the strip light, what comes from above and from below, and how thick the haze is.
const LIGHT = {
  coin: ['#2a1038', [0.68, 0.65, 0.70], [0.32, 0.29, 0.40], [0.21, 0.14, 0.18], 0.0052], lane: ['#301040', [0.67, 0.62, 0.68], [0.30, 0.26, 0.40], [0.22, 0.13, 0.19], 0.0042], skill: ['#341048', [0.68, 0.62, 0.71], [0.30, 0.26, 0.42], [0.22, 0.12, 0.21], 0.0050], crop: ['#0c2c3c', [0.67, 0.67, 0.68], [0.26, 0.32, 0.40], [0.14, 0.18, 0.19], 0.0050], spin: ['#28104a', [0.65, 0.61, 0.73], [0.30, 0.24, 0.45], [0.20, 0.11, 0.23], 0.0050], flip: ['#14204e', [0.70, 0.67, 0.68], [0.27, 0.30, 0.45], [0.18, 0.14, 0.21], 0.0046], drop: ['#0e2a36', [0.68, 0.67, 0.67], [0.27, 0.31, 0.38], [0.16, 0.16, 0.18], 0.0046], hook: ['#2c0e4c', [0.67, 0.62, 0.70], [0.30, 0.25, 0.46], [0.20, 0.11, 0.23], 0.0044],
  wire: ['#0e1440', [0.65, 0.65, 0.74], [0.25, 0.26, 0.46], [0.16, 0.12, 0.22], 0.0036], pins: ['#0a2a22', [0.71, 0.70, 0.62], [0.27, 0.33, 0.34], [0.14, 0.18, 0.14], 0.0048], hood: ['#1c0a06', [0.53, 0.38, 0.25], [0.32, 0.22, 0.16], [0.24, 0.12, 0.08], 0.0110], magnet: ['#0a1450', [0.65, 0.65, 0.74], [0.25, 0.27, 0.50], [0.15, 0.12, 0.25], 0.0046], cradle: ['#0e2a3a', [0.70, 0.68, 0.68], [0.28, 0.31, 0.40], [0.18, 0.16, 0.19], 0.0044], kick: ['#381040', [0.70, 0.64, 0.68], [0.32, 0.26, 0.40], [0.24, 0.13, 0.19], 0.0044], multi: ['#3c0c30', [0.71, 0.64, 0.65], [0.33, 0.26, 0.37], [0.26, 0.13, 0.18], 0.0044], tilt: ['#2c1c0c', [0.73, 0.67, 0.59], [0.32, 0.29, 0.34], [0.24, 0.16, 0.13], 0.0050], roll: ['#0c2832', [0.70, 0.67, 0.67], [0.29, 0.31, 0.37], [0.19, 0.16, 0.18], 0.0048], head: ['#401808', [0.74, 0.64, 0.52], [0.35, 0.27, 0.27], [0.29, 0.17, 0.12], 0.0062],
};

export function buildSky(level, root, M) {
  const box = (n, b) => `const vec3 ${n}0=vec3(${b[0].map((v) => v.toFixed(1))}), ${n}1=vec3(${b[1].map((v) => v.toFixed(1))});`, wide = BOX[1][0] - BOX[0][0], score = { value: [0, 0, 0, 0, 0] }, headW = { value: 0 }, sign = M.T.word('ARCADE', 5, 0.95);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...AIR, plyT: { value: M.T.ply }, glassT: { value: M.T.glass }, digitT: { value: M.T.digits }, signT: { value: sign }, score, headW }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }', fragmentShader: `varying vec3 d; uniform sampler2D plyT, glassT, digitT, signT; uniform float score[5], headW; ${HEAD}${HASH}
    ${box('C', BOX)} ${box('H', HEADBOX)} float far0;
    float aa(){ return far0*.0014+.03; } float bar(float x, float w){ return smoothstep(w+aa(),w-aa(),abs(x)); }
    vec3 hue(float k){ return k<.25?vec3(.95,.13,.05):k<.5?vec3(.95,.48,.03):k<.75?vec3(.03,.34,.33):vec3(.72,.03,.2); }
    vec3 ply(vec2 q){ return textureLod(plyT,q/26.,max(0.,log2(far0*.0016*256./26.))).rgb; }
    // the picture on the glass, with the score showing through it
    vec3 glass(vec2 q){ vec2 u=q/vec2(${wide.toFixed(1)},${FACE[1].toFixed(1)}); vec3 c=textureLod(glassT,u,max(0.,log2(far0*.0016*1024./177.))).rgb; float blink=.86+.14*chase.x; c*=blink*(.75+.35*n2(u*vec2(9.,6.)));
      for(int i=0;i<5;i++){ vec2 k=(u-vec2(.5+float(i-2)*${(150 / 1536).toFixed(5)},${(1 - WINDOWS[0][1] / 1024).toFixed(5)}))/vec2(${(WINDOWS[0][2] / 1536).toFixed(5)},${(WINDOWS[0][3] / 1024).toFixed(5)})+.5; if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){ float n=score[i]; float y=fract((n+k.y)/10.); c=textureLod(digitT,vec2(k.x,y),max(0.,log2(far0*.0016*128./26.))).rgb*(1.15-1.1*pow(abs(k.y-.5)*2.,3.)); } }
      return c; }
    // the front of the head
    vec3 front(vec3 p){ vec2 q=vec2(p.x-H0.x,p.y); vec3 c; if(q.y>${FACE[0].toFixed(1)}&&q.y<${(FACE[0] + FACE[1]).toFixed(1)}){ c=glass(vec2(q.x,q.y-${FACE[0].toFixed(1)}))*(.09+1.2*power); }
      else { c=vec3(.42,.02,.07)*(.75+.4*smoothstep(44.,58.,q.y)); c+=vec3(.9,.8,.7)*(bar(q.y-57.,.7)+bar(q.y-44.8,.8))*.7; vec2 b=vec2(fract(q.x/6.)*6.-3.,q.y-51.); float n=floor(q.x/6.); float on=power*(mod(n,2.)<.5?chase.x:chase.y); c+=vec3(1.9,1.1,.35)*(smoothstep(1.3+aa(),1.3-aa(),length(b))*1.4+exp(-length(b)*.6)*.32)*(.08+on); }
      return c; }
    // the inside of the cabinet: painted sides, a lit rail along the top, and bare ply below the table
    vec3 within(vec3 p, vec3 n){ vec3 c; float deck=-11.-p.z*.032; vec2 q=abs(n.x)>.5?p.zy:p.xy; if(abs(n.y)>.5) return ply(p.xz)*vec3(.3,.18,.11);
      if(p.y<deck){ c=ply(q)*vec3(.36,.22,.13); for(int i=0;i<4;i++){ float y=-28.+float(i)*4.2+1.3*sin(q.x*.05+float(i)*2.); c=mix(c,hue(float(i)*.25)*.45,bar(q.y-y,.24)); } return c; }
      float h=q.y-deck; c=mix(vec3(.05,.012,.075),vec3(.10,.02,.12),smoothstep(0.,60.,h)); float w=q.x*.03+1.1*sin(q.x*.013+(abs(n.x)>.5?sign(n.x):0.)); float y=h-24.-13.*sin(w); for(int i=0;i<4;i++) c=mix(c,hue(float(i)*.25)*(.42+.34*power),bar(y-float(i)*4.6,1.9));
      vec2 s=fract(q/vec2(46.,38.))-.5, id=floor(q/vec2(46.,38.)); s=(s-(vec2(h2(id),h2(id+7.))-.5)*.62)*vec2(46.,38.); float a=atan(s.y,s.x), r=length(s), R=(2.+3.*h2(id+3.)); c=mix(c,vec3(.95,.72,.35)*(.35+.4*power),smoothstep(aa(),-aa(),r-R*(.45+.55*pow(.5+.5*cos(a*5.),2.)))*step(4.,abs(y-6.9)-6.));
      float z=q.y-55.; vec2 b=vec2(fract(q.x/7.)*7.-3.5,z); float on=power*(mod(floor(q.x/7.),2.)<.5?chase.x:chase.y); c+=vec3(.5,.5,.6)*bar(z,2.4)*.35+vec3(1.9,1.05,.4)*(smoothstep(1.2+aa(),1.2-aa(),length(b))*1.3+exp(-length(b)*.55)*.35)*(.1+on); c+=vec3(.7,.7,.8)*bar(q.y-61.,.9); return c; }
    // beyond the glass
    vec3 room(vec3 o, vec3 q){ vec3 c; float up=q.y; vec3 far=vec3(.022,.014,.05); float t=(330.-o.y)/max(q.y,.02); vec2 k=o.xz+q.xz*t+vec2(82.,170.); c=mix(vec3(.05,.022,.075),vec3(.03,.026,.075),smoothstep(0.,.7,up)); float fall=exp(-length(k)*.0011);
      vec2 tile=abs(fract(k/90.)-.5); c+=vec3(.02,.016,.034)*step(.485,max(tile.x,tile.y))*fall; // ceiling tiles
      c+=(vec3(3.,.4,1.5)*smoothstep(7.,3.,abs(k.x+230.))+vec3(.5,.05,.24)*exp(-abs(k.x+230.)*.012)+vec3(.3,2.,2.8)*smoothstep(7.,3.,abs(k.x-230.))+vec3(.04,.24,.42)*exp(-abs(k.x-230.)*.012))*step(abs(k.y),760.)*fall*1.1; c+=vec3(.55,.52,.62)*smoothstep(30.,16.,abs(k.x))*step(abs(fract(k.y/420.)-.5),.36)*fall*.9; // two neon tubes, and strip lights nobody has cleaned
      { float az=atan(q.x,-q.z), row=az*2.6; vec2 g=vec2(row+simT*.09,up*2.6+.2*sin(row)); vec2 f=fract(g*2.2)-.5, id=floor(g*2.2); float r=h2(id); c+=mix(vec3(.9,.7,1.),vec3(.7,.95,1.),r)*smoothstep(.13,.02,length(f+.3*(vec2(r,h2(id+9.))-.5)))*.34*step(.35,r)*smoothstep(.05,.4,up); } // what the mirror ball throws about
      float az=atan(q.x,-q.z); { vec2 m=vec2(abs(atan(q.x,q.z)+.55),up); float win=step(m.x,.34)*smoothstep(.62,.61,up); vec2 s=vec2(atan(q.x,q.z)+.55,up-.3); vec3 sk=mix(vec3(.05,.09,.2),vec3(.12,.2,.42),up); sk+=vec3(1.6,1.65,1.5)*smoothstep(.062,.056,length(s-vec2(.09,.07)))+vec3(.3,.38,.6)*exp(-length(s-vec2(.09,.07))*7.); sk*=1.-.85*step(.45,abs(fract(s.x*4.4)-.5)); c=mix(c,sk,win*.95); }
      { vec2 s=vec2(atan(-q.z,-q.x),up-.27)/vec2(1.05,.21); if(abs(s.x)<.5&&abs(s.y)<.5&&q.x<0.){ float m=textureLod(signT,vec2(.5+s.x,.5+s.y),0.).r; float tube=smoothstep(.12,.3,m)*smoothstep(.85,.5,m); c+=vec3(3.2,.55,1.5)*tube*(.85+.15*step(.08,fract(sin(floor(airTime*9.))*43.)))+vec3(.35,.04,.18)*m; } c+=vec3(.2,.02,.1)*exp(-dot(s,s)*2.2)*step(q.x,0.); }
      { float n=floor(az*7.), f=fract(az*7.)-.5, top=.1+.055*h1(n+3.); float cab=step(abs(f),.4)*smoothstep(top+.004,top-.004,up); vec3 m=vec3(.012,.008,.022); float sc=step(abs(f),.3)*step(abs(up-top*.62),top*.2); m+=hue(h1(n))*sc*(.35+.4*h1(n+floor(simT*2.)))+hue(h1(n+5.))*step(abs(f),.34)*step(abs(up-top+.014),.009)*.9; c=mix(c,m,cab); } // the other machines, along the walls
      vec3 g=o+q*((C1.y-o.y)/max(q.y,.02)); c+=vec3(.10,.09,.14)*smoothstep(.04,.0,abs(fract((g.x+g.z*.6)*.0065)-.5)-.09)*.35; return c; } // and the glass itself
    vec2 thrown(vec3 o, vec3 i, vec3 a, vec3 b){ vec3 t0=(a-o)*i, t1=(b-o)*i, lo=min(t0,t1), hi=max(t0,t1); return vec2(max(max(lo.x,lo.y),lo.z),min(min(hi.x,hi.y),hi.z)); }
    vec3 side(vec3 p, vec3 a, vec3 b){ vec3 m=(a+b)*.5, h=(b-a)*.5, k=abs((p-m)/h); return -sign(p-m)*step(k.yzx,k)*step(k.zxy,k); } // looking inwards
    // the inside of the head: a board of bulbs on one side, the back of the picture on the other
    vec3 inner(vec3 p, vec3 n){ vec3 c; if(abs(n.y)>.5) return vec3(.10,.04,.03); vec2 q=abs(n.x)>.5?vec2(p.z-H0.z,p.y):vec2(p.x-H0.x,p.y); if(n.z<-.5){ c=vec3(1.,.7,.45)*.0+glass(vec2(q.x,q.y-${FACE[0].toFixed(1)}))*vec3(.6,.4,.32)*(.2+.6*power)*step(${FACE[0].toFixed(1)},q.y); return c+vec3(.1,.035,.02); }
      c=ply(q)*vec3(.34,.2,.13); vec2 k=q/vec2(11.,11.), id=floor(k), f=(fract(k)-.5)*11.; float r=h2(id), on=power*(r<.5?chase.x:chase.y); vec3 lamp=mix(vec3(2.4,1.35,.45),mix(vec3(2.2,.4,.3),vec3(.5,1.4,2.),step(.86,r)),step(.7,r)); c+=lamp*(smoothstep(1.4+aa(),1.4-aa(),length(f))*1.2+exp(-length(f)*.55)*.42)*(.12+on); c=mix(c,vec3(.12,.02,.02),bar(f.y+4.8,.18)); return c; }
    void main(){ vec3 q=normalize(d), i=1./(q+vec3(1e-5)), o=cameraPosition, c; bool head=o.z<H1.z-.5;
      if(head){ float t=thrown(o,i,H0,H1).y; vec3 p=o+q*t; far0=t; vec3 n=side(p,H0,H1); if(n.z<-.5&&p.y<44.){ float u=thrown(p,i,C0,C1).y; vec3 w=p+q*u; far0=t+u; c=within(w,side(w,C0,C1)); c=mix(c,fogC,(1.-exp(-max(t+u-30.,0.)*fogD.y*.6))*.75); } else { c=inner(p,n); c=mix(c,fogC,(1.-exp(-max(t-30.,0.)*.004))*.5); } }
      else { float tz=(C0.z-o.z)*i.z; vec3 h=o+q*max(tz,0.); if(tz>0.&&h.x>C0.x&&h.x<C1.x&&h.y<H1.y&&h.y>0.){ far0=tz; float pen=44.-9.*(1.-abs(fract((h.x-H0.x)/13.25)-.5)*2.); if(h.y<pen){ vec3 g=h+q*.05; float u=thrown(g,i,H0,H1).y; vec3 p=g+q*u; far0=tz+u; c=inner(p,side(p,H0,H1))*.9; } else if(h.y<44.) c=hue(fract(floor((h.x-H0.x)/13.25)*.25))*(.5+.5*power); else c=front(h); vec2 e=min(vec2(h.x-C0.x,C1.x-h.x),vec2(H1.y-h.y)); c=mix(c,vec3(1.1,.85,.4),bar(min(e.x,e.y),1.6)*.7*step(44.,h.y)); c=mix(c,fogC,(1.-exp(-max(tz-60.,0.)*fogD.y*.3))*.55); }
        else { float t=thrown(o,i,C0,C1).y; vec3 p=o+q*t; far0=t; if(q.y>0.&&p.y>C1.y-.02) c=room(o,q); else { c=within(p,side(p,C0,C1)); c=mix(c,fogC,(1.-exp(-max(t-30.,0.)*fogD.y*.6))*.75); } } }
      gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky'; root.add(dome);

  const zones = Object.values(level.zones), cols = zones.map((z) => { const [f, a, b, c, n] = LIGHT[z.id]; return { mid: (z.a + z.b) / 2, f: lin(f), a: V(...a), b: V(...b), c: V(...c), n }; }), sun = V(0.22, 0.93, 0.3).normalize(), fog = new THREE.Color(); cols[0].mid = 0; cols.at(-1).mid = level.length - 40; AIR.sunW.value.copy(sun); let under = 0, shown = -1;
  return {
    root: dome, sun, fog, dome,
    at(m) { let i = 0; while (i < cols.length - 2 && m > cols[i + 1].mid) i++; const A = cols[i], B = cols[i + 1]; let k = clamp((clamp((m - A.mid) / (B.mid - A.mid), 0, 1) - 0.2) / 0.6, 0, 1); k = k * k * (3 - 2 * k); const mix = (key, to) => to.copy(A[key]).lerp(B[key], k); mix('f', AIR.fogC.value); mix('a', AIR.keyC.value); mix('b', AIR.skyC.value); mix('c', AIR.lowC.value); AIR.fogD.value.y = A.n + (B.n - A.n) * k; fog.setRGB(...AIR.fogC.value.toArray()); },
    update(t, dt, eye, points) { const to = eye.y < -11 - eye.z * 0.032 - 0.6 ? 1 : 0; under += (to - under) * (dt > 0.5 ? 1 : 1 - Math.exp(-dt * 6)); AIR.underW.value = under < 0.002 ? 0 : under > 0.998 ? 1 : under; shown = shown < 0 || points < shown ? points : Math.min(points, shown + Math.max(1, (points - shown) * dt * 2.4)); for (let i = 0; i < 5; i++) { const v = shown / 10 ** (4 - i), low = i === 4 ? 0 : clamp((((shown % 10 ** (4 - i)) / 10 ** (4 - i)) - 0.96) / 0.04, 0, 1); score.value[i] = (Math.floor(v) % 10) + low; } }, // the drums roll on like real ones
    dispose() { dome.geometry.dispose(); dome.material.dispose(); },
  };
}
