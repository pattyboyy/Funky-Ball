// The city at night, cut out of paper: a moon with grooves in it, searchlights, three rows of far towers, the avenues
// far below with their two streams of lights, and the blocks that stand about the course, some of which are watching the music.
import * as THREE from 'three';
import { steady, CLEAR, DOOR } from '../../bend.js';
import { V, rand, Kit, Swarm, roomy } from '../../kit.js';
import { canvas, tex } from '../../textures.js';
import { star } from './look.js';

// From dusk to midnight: overhead, middle, eye level, far towers, clouds.
const SKIES = [['#33267e', '#9a3f96', '#ffa05e', '#4a2c7c', '#d9588e'], ['#1f1a63', '#5b2f97', '#ff5f8f', '#33226c', '#7f3f9e'], ['#120f42', '#2b2478', '#2f8fa6', '#1d1a55', '#3a3490'], ['#0f0b38', '#38186c', '#ff4f8b', '#1e1448', '#4f2580']];
const lin = (h) => { const n = parseInt(h.slice(1), 16); return V((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }; // as it looks on screen
const KEY = SKIES.map((s) => s.map(lin)), glsl = (v) => `vec3(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)})`;
export const MOON = V(0.27, 0.235, -0.92).normalize(), BLOCK = 24;
const HASH = 'float h1(float n){ return fract(sin(n*91.345)*47453.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }\n';

export function skyMaterial(time, key = KEY[0].map((c) => c.clone()), beat = { value: 0 }) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { time, beat, top: { value: key[0] }, mid: { value: key[1] }, low: { value: key[2] }, far: { value: key[3] }, puff: { value: key[4] }, night: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform float time, beat, night; uniform vec3 top,mid,low,far,puff; ${HASH}
      float edge(float a, float w){ return smoothstep(-w,w,a); }
      void main(){ vec3 p=normalize(d); float h=p.y, az=atan(p.x,-p.z), w=length(fwidth(p))*.7+.0004;
        // the sky in bands of paper, each torn along its top
        float t=clamp(h*1.35+.05+.018*sin(az*5.+h*9.)+.01*sin(az*13.),0.,1.)*9.; float b=floor(t), f=t-b; vec3 c=mix(low,mid,clamp(b/3.5,0.,1.)); c=mix(c,top,clamp((b-3.)/5.,0.,1.)); c*=.93+.09*smoothstep(0.,.25,f);
        // cut-out stars
        vec2 g=vec2(az*14.,h*20.), id=floor(g), q=fract(g)-.5; float r=h2(id); if(r>.72&&h>.12){ vec2 o=q-(vec2(h2(id+3.),h2(id+7.))-.5)*.5; float s=.03+.055*fract(r*31.), k=abs(o.x)+abs(o.y)+2.6*sqrt(abs(o.x*o.y)+.00001); c=mix(c,vec3(1.,.93,.78),(1.-smoothstep(s,s+.03,k))*(.35+.65*night)*(.7+.3*sin(time*(1.+r*3.)+r*40.))); }
        // the moon is a record: grooves go out from it on the beat
        vec3 M=${glsl(MOON)}; float m=acos(clamp(dot(p,M),-1.,1.)), R=.135; float u=(m-R)*17.-beat*.25, gr=smoothstep(.42,.5,abs(fract(u)-.5))*exp(-(m-R)*5.)*step(R,m); c=mix(c,c*1.18+vec3(.10,.07,.12),gr*(.55+.45*night)); c+=vec3(.32,.22,.2)*exp(-max(m-R,0.)*9.)*.55;
        vec3 mx=normalize(cross(vec3(0.,1.,0.),M)), my=cross(M,mx); vec2 z=vec2(dot(p,mx),dot(p,my))/R; float inside=1.-edge(m-R,w);
        vec3 mc=vec3(1.,.93,.77); float cr=1.; for(int i=0;i<5;i++){ float fi=float(i); vec2 a=vec2(sin(fi*2.4+.6),cos(fi*2.4+.6))*(.28+.12*fi); cr=min(cr,smoothstep(-.02,.02,length(z-a)-(.13+.05*sin(fi*5.)))); } mc=mix(vec3(.95,.8,.6),mc,cr); mc*=1.-.16*smoothstep(.45,.5,length(z-vec2(-.34,.2))*.55); c=mix(c,mc*1.12,inside);
        // searchlights, swinging from one side to the other in two bars
        for(int i=0;i<3;i++){ float fi=float(i), a0=-1.1+fi*1.05+.25*sin(fi*4.), lean=.42*sin(beat*.3927+fi*2.1); float x=(az-a0)*cos(asin(clamp(h,0.,.99))), along=h; float ax=x-along*lean; float wd=.012+along*.1; float k=(1.-smoothstep(wd*.8,wd,abs(ax)))*smoothstep(.02,.06,h)*(1.-smoothstep(.35,.75,h)); c+=vec3(.5,.46,.62)*k*.2*(.35+.65*night); }
        // clouds with flat bottoms, one behind another
        for(int i=0;i<3;i++){ float fi=float(i), y0=.2+.13*fi, sp=az*(2.2+fi*.6)+time*(.008+.004*fi)+fi*7.; float n=floor(sp), x=fract(sp)-.5, s=h1(n+fi*17.); if(s>.45){ float y=(h-y0-.05*s)*9., top1=.32*sqrt(max(0.,1.-pow(abs(x)/.42,2.)))*(.75+.25*cos(x*30.+s*9.)); float k=edge(top1-y,w*9.)*edge(y+.04,w*9.)*step(abs(x),.42); c=mix(c,puff*(.86+.16*fi),k*.8); } }
        // three rows of towers, all the way round
        for(int i=0;i<3;i++){ float fi=float(i), n=26.+fi*13., sp=az*n/6.28318*2.+fi*3.7, cell=floor(sp), x=fract(sp); float s=h1(cell+fi*31.), hh=(.15-.035*fi)*(.35+s*s*1.15); float wide=.86-.3*h1(cell*3.+fi); if(abs(x-.5)<wide*.27) hh+=.03*s; if(abs(x-.5)<.035&&s>.6) hh+=.045; float on=step(abs(x-.5),wide*.5+.07); float k=edge(hh*on-h,w); vec3 col=mix(far*(1.25-.32*fi),mix(low,mid,.3),.34-.15*fi);
          vec2 wv=vec2(x*(9.-fi),h*(260.-50.*fi)), wi=floor(wv), wf=fract(wv); float lit=step(.62,h2(wi+cell*7.+fi*3.))*step(.25,wf.x)*step(.3,wf.y)*step(h,hh-.008); float seen=1.-smoothstep(.12,.45,fwidth(wv.y)); col=mix(col,mix(vec3(1.,.74,.36),vec3(1.,.9,.7),h1(cell+wi.x)),mix(.13,lit*.8,seen)); c=mix(c,col,k); }
        gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

// The avenues, seen from up here: dark roofs, street lamps, and headlights going one way and tail lights the other.
function streets(time, key, beat) {
  return new THREE.ShaderMaterial({
    uniforms: { time, beat, far: { value: key[3] }, low: { value: key[2] }, mid: { value: key[1] } }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float time, beat; uniform vec3 far,low,mid; ${HASH}
      vec3 road(float across, float along, float id, float px){ float s=abs(across); if(s>3.4) return vec3(0.); float dir=sign(across), lane=smoothstep(.75+px,.75-px*.2,abs(s-1.7)); float x=along*dir-time*(9.+3.*h1(id))+h1(id+dir)*90.; float c=floor(x/7.), f=fract(x/7.); float car=step(.38,h2(vec2(c,id+dir*3.)))*smoothstep(.0,.05,f)*(1.-smoothstep(.12,.42,f)); vec3 k=dir>0.?vec3(1.,.86,.55):vec3(1.,.2,.28); return k*mix(lane*car*1.7,.2,smoothstep(.5,2.6,px)); }
      void main(){ float B=${BLOCK}.; vec2 g=w.xz/B, id=floor(g), f=(fract(g)-.5)*B; float dist=length(w-cameraPosition), px=max(length(dFdx(w.xz)),length(dFdy(w.xz)))*.7; vec2 e=B*.5-abs(f); float road1=step(min(e.x,e.y),3.4); float r=h2(id);
        vec3 c=far*(.62+.34*r); c*=1.+.22*step(.5,fract(r*7.))*step(max(abs(f.x),abs(f.y)),4.5); c=mix(c,far*.42,road1);
        // a lamp every eight metres along the kerb
        vec2 l=vec2(min(e.x,e.y)-3.9,mod(e.x<e.y?w.z:w.x,8.)-4.); c+=vec3(1.,.62,.26)*exp(-dot(l,l)*.55)*(1.-smoothstep(.6,3.,px))*.85+vec3(1.,.62,.26)*.05*smoothstep(1.,3.,px);
        vec2 n=floor(g+.5), a=(g-n)*B; c+=road(a.x,w.z,n.x*3.+1.,px)+road(a.y,w.x,n.y*3.+2.,px);
        c=mix(c,mix(low,mid,.35)*.62,smoothstep(220.,1250.,dist)); gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

// One building, or one step of it, is a stretched box; the windows are worked out in metres.
function blocks(time, beat, haze, moonlight) {
  return new THREE.ShaderMaterial({ alphaToCoverage: true,
    uniforms: { time, beat, haze, moonlight, clearAt: CLEAR },
    vertexShader: `attribute vec4 look; varying vec3 n, q, w, eye, sight; flat varying vec4 k; flat varying vec3 size; void main(){ mat4 m=instanceMatrix; size=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz)); n=normal; q=position*size; k=look; vec4 p=modelMatrix*m*vec4(position,1.); w=p.xyz; sight=(w-cameraPosition)*mat3(m[0].xyz/size.x,m[1].xyz/size.y,m[2].xyz/size.z); p=viewMatrix*bend(p); eye=p.xyz; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 n, q, w, eye, sight; flat varying vec3 size; flat varying vec4 k; uniform float time, beat, moonlight; uniform vec3 haze; ${DOOR}${HASH}
      vec3 ink(float i){ return i<1.?vec3(.23,.17,.50):i<2.?vec3(.34,.20,.56):i<3.?vec3(.13,.31,.47):i<4.?vec3(.44,.18,.46):i<5.?vec3(.17,.20,.52):vec3(.10,.38,.46); }
      // What is behind a lit pane: a room with a lamp in it, curtains or blinds, and now and then a cat who hears the music. p: metres from the pane's upper left corner; s: its size; go: how far one looks sideways for every metre into the room.
      vec3 room(vec2 p, vec2 s, vec2 go, vec3 glow, float h, float mp){ float deep=2.2+1.6*fract(h*17.); vec2 lo=vec2(-.45,-.5), hi=s+vec2(.45,.75), g=go+vec2(1e-4)*(step(0.,go)*2.-1.), t2=mix(lo-p,hi-p,step(0.,g))/g; float t=min(deep,min(t2.x,t2.y)); vec2 at=p+go*t;
        float shade=t>=deep?1.04:t2.x<t2.y?.84:go.y>0.?.60:.93; vec3 c=glow*shade; float z=t/deep;
        if(t>=deep){ vec2 b=(at-s*.5)/s; float kind=fract(h*31.); if(kind<.45) c=mix(c,glow*vec3(.62,.5,.62),step(abs(b.x-.16),.16)*step(abs(b.y+.02),.15)); else if(kind<.8) c=mix(c,glow*vec3(.55,.42,.5),step(abs(b.x+.22),.13)*step(-.18,b.y)); }
        c*=.82+.26*exp(-2.2*length((at-vec2(s.x*.5,-.1))/s)); vec2 l=p+go*deep*.45-vec2(s.x*(.35+.3*fract(h*7.)),.28); c+=vec3(1.,.85,.6)*(.55*exp(-14.*dot(l,l))+.5*(1.-smoothstep(.10,.13+mp,length(l*vec2(.8,1.3)))));
        float who=fract(h*53.); if(who<.2){ vec2 a=p+go*.5; a=vec2(a.x-s.x*(.36+.28*fract(h*11.)),s.y-a.y); a/=min(1.,s.y/1.75); a.x+=.05*sin(3.1416*beat)*smoothstep(.3,1.2,a.y); a.y+=.05*abs(sin(3.1416*beat)); float d=min(length(vec2(a.x,(a.y-.28)*.62))-.36,length(a-vec2(0.,.95))-.27), x=abs(a.x); d=min(d,max(abs(x-.17)*1.6+(a.y-1.38)*.8,1.0-a.y)*.6); c=mix(c,vec3(.13,.06,.24),1.-smoothstep(-mp,mp,d)); }
        float dress=fract(h*91.); if(dress<.42){ float x=min(p.x,s.x-p.x)/s.x, y=p.y/s.y, open=.13+.10*y*y; c=mix(c,mix(glow,vec3(.95,.3,.42),.55)*(.62+.14*sin(x*s.x*46.)),1.-smoothstep(open-.02,open+.02,x)); } else if(dress<.66){ float end=.2+.5*fract(h*23.); c=mix(c,glow*(.72+.2*smoothstep(.2,.5,abs(fract(p.y/.17)-.5))),step(p.y/s.y,end)); }
        return c; }
      void main(){ // a building that comes between the camera and the ball opens up
        float ct=dot(eye,clearAt)/dot(clearAt,clearAt); if(ct<.9){ float d=length(eye-clearAt*max(ct,0.)), kk=(1.-smoothstep(2.6*max(ct,0.)+.05,4.*max(ct,0.)+.4,d))*(1.-smoothstep(.8,.9,ct)); dissolve(kk); }
        vec3 wall=ink(k.z*6.); float dist=length(w-cameraPosition); vec3 c;
        if(n.y>.5){ vec2 e=size.xz*.5-abs(q.xz); float r=min(e.x,e.y); c=wall*1.32; c=mix(c,wall*1.75+.06,step(r,.55)); c*=.94+.1*step(.5,fract((q.x+q.z)*.12+k.x*3.)); c*=1.-.3*step(.55,r)*smoothstep(1.7,.55,r); }
        else { bool side=abs(n.x)>.5; float u=side?q.z:q.x, W=side?size.z:size.x, top=size.y*.5-q.y; c=wall*(side?(n.x*.3>0.?1.18:.8):(n.z>0.?1.02:.74));
          float cw=k.y<.4?2.1:k.y<.7?1.5:2.9, ch=3.1, cols=max(1.,floor((W-1.4)/cw)); cw=(W-1.4)/cols; vec2 g=vec2((u+W*.5-.7)/cw,top/ch-.35), id=floor(g), f=fract(g); vec2 px=vec2(length(vec2(dFdx(g.x),dFdy(g.x))),length(vec2(dFdx(g.y),dFdy(g.y)))); float seen=1.-smoothstep(.22,.7,max(px.x,px.y));
          float in1=step(0.,id.y)*step(0.,id.x)*step(id.x,cols-1.); vec2 lo=k.y<.4?vec2(.22,.2):k.y<.7?vec2(.26,.06):vec2(.1,.28), hi=k.y<.4?vec2(.78,.78):k.y<.7?vec2(.74,.94):vec2(.9,.74); vec2 aa=px+.001; vec2 a=smoothstep(lo-aa,lo+aa,f)*(1.-smoothstep(hi-aa,hi+aa,f)); float win=a.x*a.y*in1;
          float h=h2(id+vec2(floor(k.x*91.),(side?7.:3.)+(n.x+n.z>0.?2.:-2.))), swap=floor(time*.11+h*13.), on=step(h2(vec2(h*77.,swap)),.36); vec3 glow=h<.62?vec3(1.,.72,.32):h<.84?vec3(1.,.9,.66):h<.93?vec3(.35,.9,.92):vec3(1.,.42,.6);
          if(k.w>.5){ // this one is a level meter
            float n1=floor(size.y/ch), b=floor(beat+.02), dec=exp(-fract(beat+.02)*2.2), v=h2(vec2(id.x+k.x*50.,b)), lev=mix(.22,.3+.66*v,dec); float row=(n1-id.y)/min(n1,22.); row=1.-(id.y+1.)/min(n1,18.); on=step(row,lev)*step(0.,row); glow=row<.5?vec3(.25,.95,.78):row<.76?vec3(1.,.8,.3):vec3(1.,.28,.45); }
          vec3 dark=wall*.52, flat_=c, pane=mix(dark,glow*1.06,on); float close_=1.-smoothstep(45.,120.,dist);
          if(close_>0.&&k.w<.5&&id.y>=0.){ // near enough to see how it is built
            vec2 cell=vec2(cw,ch), m=(f-lo)*cell, s=(hi-lo)*cell, e=min(m,s-m), go; float mp=max(px.x*cw,px.y*ch)+.002, open=min(e.x,e.y), out_=length(max(-e,0.)); vec3 v=normalize(sight), b=c; go=vec2(side?v.z:v.x,-v.y)/max(-dot(v,n),.12);
            float edge=in1*smoothstep(0.,.35,min(min(f.x,1.-f.x)*cw,min(f.y,1.-f.y)*ch));
            if(k.y<.4){ vec2 r=vec2(u/.62,top/.24); r.x+=.5*mod(floor(r.y),2.); vec2 j=min(fract(r),1.-fract(r))*vec2(.62,.24); float fine=1.-smoothstep(.02,.09,mp); b*=1.+fine*(.10*(h2(floor(r)+k.x*7.)-.5)-.12*(1.-smoothstep(.008,.022+mp,min(j.x,j.y)))); b=mix(b,wall*1.3,step(-.24,m.y)*step(m.y,0.)*step(-.1,m.x)*step(m.x,s.x+.1)*.55*in1); }
            else if(k.y<.7){ float x=(f.x-step(.5,f.x))*cw, fin=1.-smoothstep(.15,.15+mp,abs(x)); b=mix(b,c*(x>0.?.74:1.34),fin); float zig=abs(fract((u*sign(.5-f.x)+0.)/.5)-.5)*.5, y=(1.-f.y)*ch+lo.y*ch; b*=1.+.22*(1.-fin)*(1.-smoothstep(.02,.04+mp,abs(fract((top+zig)/.3)-.5)*.3))*step(e.y,-.02); }
            else { float y=m.y+.38; b=mix(b,c*1.32,smoothstep(-mp,mp,y)*(1.-smoothstep(.13-mp,.13+mp,y))); b*=1.-.26*step(.13,y)*exp(-(y-.13)*7.); }
            float under=m.y-s.y, wide_=in1*smoothstep(-.14-mp,-.14+mp,m.x)*(1.-smoothstep(s.x+.14-mp,s.x+.14+mp,m.x)); b*=1.-.34*wide_*step(.12,under)*exp(-max(under-.12,0.)*5.); b=mix(b,wall*1.62+.03,wide_*smoothstep(-mp,mp,under)*(1.-smoothstep(.12-mp,.12+mp,under)));
            b+=glow*on*.30*exp(-out_*3.4)*edge;
            vec3 g2=pane; if(win>.01){ vec2 p=m+go*.2, e2=min(p,s-p); // the wall is as thick as this
              if(min(e2.x,e2.y)<0.) g2=e2.y<e2.x?(p.y<0.?wall*.42:wall*1.2+glow*on*.4):wall*(p.x<0.?.86:.62)+glow*on*.22;
              else { float bar=min(e2.x,e2.y); bar=min(bar,k.y<.4?abs(p.y-s.y*.47)+.02:k.y<.7?abs(mod(p.y+.5,1.05)-.525)+.03:abs(mod(p.x+s.x/6.,s.x/3.)-s.x/6.)+.025);
                float up=v.y+(h-.5)*.22, sheen=smoothstep(.55,-.12,up)*(.35+.65*pow(1.-max(-dot(v,n),0.),2.)), slash=smoothstep(.0,.05,abs(fract((p.x+p.y*.55+go.x*1.1)/(s.x*1.9)+h*3.)-.5)-.33);
                g2=mix(dark*(1.-.25*p.y/s.y),haze*.72,sheen*.6+.16*slash); if(on>.5) g2=room(p,s,go,glow,fract(h*77.7+.13),mp)*1.04+haze*.10*slash;
                g2=mix(wall*mix(.95,1.25,on),g2,smoothstep(.05-mp,.05+mp,bar)); } }
            c=mix(flat_,b,close_); pane=mix(pane,g2,close_); }
          vec3 z=mix(c,pane,win); vec3 avg=mix(c,mix(dark,vec3(1.,.72,.36),.36),.36); if(k.w>.5) avg=mix(c,glow*on+dark*(1.-on),.5*in1); c=mix(avg,z,seen);
          { float den=1.-smoothstep(60.,140.,dist); float gap=step(.5,fract(u/.42))*step(.58,top); c=mix(c,wall*mix(1.42,.86,gap),den*step(.5,top)*step(top,.8)); c*=1.-.36*den*step(.8,top)*exp(-(top-.8)*3.); } c=mix(c,wall*1.6+.05,step(top,.5)); c*=.72+.28*smoothstep(-70.,10.,w.y); }
        c*=moonlight; c=mix(c,haze,smoothstep(120.,900.,dist)*.9); gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),doorway);
        #include <colorspace_fragment>
      }`,
  });
}

// ---------------------------------------------------------------- signs
export const WORDS = ['HOTEL', 'RECORDS', 'CATS WELCOME', 'PIANOS', 'ALL NIGHT', 'FRESH FISH', 'MILK BAR', 'DANCING', 'TAXI', 'SHOES', 'LAUNDRY', 'DRUMS', 'UPTOWN', 'THE GRAND HOTEL', 'TONIGHT', 'POCKETS', 'AND HIS BAND', 'THE MIDNIGHT SET', 'NO DOGS (ONE DOG)', 'CHORUS LINE', 'BRASS & SONS', 'STAGE DOOR', 'JAZZ', 'NOODLES'];
const NEON = ['#ff4f8b', '#38e0e2', '#ffc04d', '#ffeccb', '#ff6a4a', '#a6f06a'];
export function signSheet() { // every sign in town on one sheet: glowing letters with a line round them
  const H = 128, [c, g] = canvas(1024, H * WORDS.length); g.fillStyle = '#1a1140'; g.fillRect(0, 0, 1024, c.height); WORDS.forEach((w, i) => { const y = i * H, col = NEON[i % NEON.length]; g.save(); g.beginPath(); g.rect(0, y, 1024, H); g.clip(); g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.roundRect(14, y + 12, 996, H - 24, 26); g.stroke(); g.font = '78px Limelight, "Lilita One", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [b, k] of [[26, 0.7], [0, 1]]) { g.shadowColor = col; g.shadowBlur = b; g.globalAlpha = k; g.fillStyle = b ? col : '#fffaf0'; g.fillText(w, 512, y + H / 2 + 6, 830); } g.shadowBlur = 0; g.fillStyle = col; star(g, 70, y + H / 2, 25, 9, 5); star(g, 954, y + H / 2, 25, 9, 5); g.restore(); }); return tex(c, { repeat: false });
}
export const signGeo = (i, w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / WORDS.length); return g; };

// Sets blocks down on the street plan wherever the course leaves room, and hangs signs on those that face it.
export function buildCity(level, root, M, U, extra = []) {
  const L = level.line, Z = level.zones, r = rand(41), depth = Math.min(...L.map((q) => q.p[1])) - 34, box = [], tanks = [], posts = [], signs = [], keep = [[Z.cross.start, 34], [Z.tower.core, 26], [Z.club.c, 34], [Z.hotel.lob(0, 0, 5), 24], [Z.drums.W(0, 0, 20), 20], [Z.train.from[0].p, 12], [Z.brass.from, 22], [Z.chorus.o(0, 0, 9), 18]]; for (const q of Z.train.fr) if (Math.round(q.s) % 12 === 0) keep.push([q.p, 13]);
  const line = L.filter((_, i) => i % 2 === 0).map((q) => q.p), xs = line.map((p) => p[0]), zs = line.map((p) => p[2]), B = BLOCK, REACH = 150;
  for (let i = Math.floor((Math.min(...xs) - REACH) / B); i <= (Math.max(...xs) + REACH) / B; i++) for (let j = Math.floor((Math.min(...zs) - REACH) / B); j <= (Math.max(...zs) + REACH) / B; j++) {
    const x = (i + 0.5) * B, z = (j + 0.5) * B; let d = 1e9, y = 0, near = null; for (const p of line) { const e = Math.hypot(p[0] - x, p[2] - z); if (e < d) { d = e; y = p[1]; near = p; } } if (d > REACH) continue;
    const room = d - 9, size = Math.min(16.4, room * 1.25); if (size < 6 || keep.some(([p, q]) => Math.hypot(p[0] - x, p[2] - z) < q + size * 0.55)) continue;
    const w = size * (0.78 + 0.22 * r()), dd = size * (0.78 + 0.22 * r()), close = d < 44, tall = r(), top = close ? (tall < 0.48 ? y - 3.5 - r() * 9 : y + 5 + r() * 24) : y - 8 + r() * r() * 70, seed = r(), style = r(), hue = r(), meter = top > y + 7 && r() < 0.24 ? 1 : 0, put = (a, b, lo, hi, m = meter) => box.push({ p: [x, (lo + hi) / 2, z], s: [a, hi - lo, b], k: [seed, style, hue, m] }); put(w, dd, depth, top);
    let up = top, f = 0.66; if (w > 9) for (let n = 0; n < 2 && r() < 0.62; n++) { const h = 2 + r() * (top > y ? 11 : 4); put(w * f, dd * f, up, up + h, 0); up += h; f *= 0.62; }
    if (top < y + 2 && w > 9 && r() < 0.55) tanks.push([[x + w * 0.24, top, z + dd * 0.24], 0.8 + r() * 0.5]); if (up > y + 22 && r() < 0.6) posts.push([[x, up, z], 5 + r() * 9]);
    if (close && top > y + 5 && near) { const dx = near[0] - x, dz = near[2] - z, ex = Math.abs(dx) / w > Math.abs(dz) / dd, s = ex ? [Math.sign(dx) * (w / 2 + 0.25), 0] : [0, Math.sign(dz) * (dd / 2 + 0.25)], yaw = ex ? Math.sign(dx) * Math.PI / 2 : dz > 0 ? 0 : Math.PI; signs.push({ p: [x + s[0], Math.min(top - 2, y + 3.4 + r() * 4), z + s[1]], yaw, w: Math.min(11, (ex ? dd : w) * 0.82), up: r() < 0.4 && top - y > 9 }); }
  }
  box.push(...extra); const geo = new THREE.BoxGeometry(1, 1, 1, 1, 3, 1), m = new THREE.InstancedMesh(geo, blocks(U.time, U.beat, U.haze, U.moonlight), box.length), look = new Float32Array(box.length * 4), at = new THREE.Matrix4(); box.forEach((q, i) => { m.setMatrixAt(i, at.makeScale(...q.s).setPosition(...q.p)); look.set(q.k, i * 4); }); geo.setAttribute('look', new THREE.InstancedBufferAttribute(look, 4)); m.frustumCulled = false; m.name = 'city'; root.add(m);
  const K = new Kit(), cyl = new THREE.CylinderGeometry(1, 1, 1, 14), cone = new THREE.ConeGeometry(1, 1, 14); for (const [[x, y, z], s] of tanks) { K.put('tank', cyl, x, y + 3.2 * s, z, 0, 0, 0, [1.4 * s, 2.6 * s, 1.4 * s]); K.put('tankTop', cone, x, y + 5.1 * s, z, 0, 0, 0, [1.6 * s, 1.2 * s, 1.6 * s]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.put('steel', cyl, x + a * 0.9 * s, y + s, z + b * 0.9 * s, 0, 0, 0, [0.09, 2 * s, 0.09]); } for (const [[x, y, z], h] of posts) { K.put('steel', cone, x, y + h / 2, z, 0, 0, 0, [0.4, h, 0.4]); K.put('ruby', new THREE.SphereGeometry(0.34, 8, 6), x, y + h, z); }
  const ads = [[], []]; signs.forEach((q, i) => { const n = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 18, 22, 23][Math.floor(r() * 14)], w = q.up ? 6.4 : q.w; K.base = new THREE.Matrix4().makeRotationY(q.yaw).setPosition(...q.p); K.put('night', new THREE.BoxGeometry(1, 1, 1), 0, 0, 0, 0, 0, q.up ? Math.PI / 2 : 0, [w + 0.3, w / 8 + 0.35, 0.3]); K.put(i % 2 ? 'signs' : 'signsB', signGeo(n, w, w / 8), 0, 0, 0.17, 0, 0, q.up ? Math.PI / 2 : 0); }); void ads; K.base = null; const g = new THREE.Group(); K.build(g, M, false); for (const c of g.children) c.frustumCulled = false; root.add(g);
  return { count: box.length, signs: signs.length, mesh: m };
}

export function buildSky(scene, time, M, level, beat) {
  const key = KEY[0].map((c) => c.clone()), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), skyMaterial(time, key, beat)), root = new THREE.Group(), depth = Math.min(...level.line.map((q) => q.p[1])) - 34, haze = new THREE.Fog('#ffffff', 90, 1500), hz = { value: V(0, 0, 0) }, moonlight = { value: 1 }; dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome, root); scene.fog = haze;
  const ground = new THREE.Mesh(new THREE.RingGeometry(1, 1500, 72, 1).rotateX(-Math.PI / 2), streets(time, key, beat)); ground.frustumCulled = false; ground.renderOrder = -9; root.add(ground); steady(root);
  return {
    sun: V(0.42, 0.72, -0.34).normalize(), beam: { dir: MOON, color: [1, 0.66, 0.42], k: 0.75 }, root, haze, U: { time, beat, haze: hz, moonlight },
    hour(k) { const x = Math.min(2.999, Math.max(0, k * 3)), i = Math.floor(x), f = x - i; key.forEach((c, j) => c.copy(KEY[i][j]).lerp(KEY[i + 1][j], f)); dome.material.uniforms.night.value = Math.min(1, k * 2.2); hz.value.copy(key[2]).lerp(key[1], 0.45).multiplyScalar(0.72); haze.color.setRGB(hz.value.x, hz.value.y, hz.value.z, THREE.SRGBColorSpace); moonlight.value = 1.12 - 0.16 * k; },
    update(t, camera) { const e = camera.position; root.position.set(e.x, depth, e.z); }, dispose() { scene.fog = null; },
  };
}
