// What makes the ball look like glass: it shows what is round it, taken from the picture before (see lens.js), and lets light through where it stands.
import * as THREE from 'three';
import { BEFORE } from './lens.js';
import { lend } from './bend.js';

export const SEEN = { tBefore: BEFORE };
export const GLOSS = { value: 1 }; // how much polished floors mirror: 0 to compare without
// around(w, R): the colour a mirror at `w` would show when it reflects towards `R`, in linear light, and how far that can be trusted.
// through(w, N, k): what is behind `w` when the glass there bends the view by `k`, as it does near the rim of a ball.
export const AROUND = `uniform sampler2D tBefore; uniform mat4 projectionMatrix;
  vec4 onPicture(vec4 c){ if(c.w<.1) return vec4(0.); vec2 p=c.xy/c.w*.5+.5, e=min(p,1.-p); vec4 t=texture2D(tBefore,clamp(p,.002,.998)); return vec4(t.rgb,step(.001,t.a)*smoothstep(0.,.1,min(e.x,e.y))); }
  vec4 around(vec3 w, vec3 R, float floorY){ float d=R.y<-.03?min((w.y-floorY)/-R.y,12.):12.; return onPicture(projectionMatrix*viewMatrix*vec4(w+R*max(d,.3),1.)); }
  vec4 through(vec3 w, vec3 N, float k){ vec4 v=viewMatrix*vec4(w,1.); v.xy+=(viewMatrix*vec4(N,0.)).xy*k; return onPicture(projectionMatrix*v); }
  // A window reflected high on the ball, and the ground's light low on the other side: how one draws glass.
  float glint(vec3 N){ vec3 q=(viewMatrix*vec4(N,0.)).xyz; float r=length(q.xy), a=atan(q.y,q.x), pane=smoothstep(.60,.66,r)*smoothstep(.86,.80,r)*smoothstep(.52,.44,abs(a-2.25)); pane*=1.-.85*smoothstep(.035,.02,abs(a-2.42)); return pane*.62+.26*smoothstep(.74,.82,r)*smoothstep(.95,.88,r)*smoothstep(.62,.40,abs(a+.75)); }`;

// polish(material, how): a floor so smooth that the world stands on its head in it. The reflected ray is followed through the picture before until it meets something there.
// k: how strong; soft: how quickly what is mirrored blurs with distance; metal: 1 if the colour of the floor tints it; wet: 0 for an even polish, up to 1 for puddles with damp ground between them; long: how much lights are drawn out towards the eye, as on wet streets.
const MIRROR = `uniform sampler2D tBefore; uniform float gloss; uniform mat4 projectionMatrix; varying vec3 vLies;
  float puddle(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
  float away(vec2 w){ return texelFetch(tBefore,ivec2(w*vec2(textureSize(tBefore,0))),0).a; } // not blended: half way between near and far there is nothing
  vec4 mirrored(vec3 p, vec3 R, float soft, float draw){ vec4 a=projectionMatrix*vec4(p,1.), d=projectionMatrix*vec4(R,0.), q; vec2 w=vec2(.5), e; float t=.2, last=.02, z, hit=0., out_=0., was=-1.;
    if(away(vec2(.5))<=0.) return vec4(0.);
    for(int i=0;i<18;i++){ q=a+d*t; if(q.w<.15){ out_=1.; break; } w=q.xy/q.w*.5+.5; e=min(w,1.-w); if(min(e.x,e.y)<0.){ out_=1.; break; } z=away(w);
      float over=q.w-z-.012*z; if(over>0.&&was<=0.){ float lo=last, hi=t; vec2 v=w; for(int k=0;k<5;k++){ float m=.5*(lo+hi); vec4 p=a+d*m; vec2 y=p.xy/p.w*.5+.5; float g=p.w-away(y)*1.012; if(g>0.){ hi=m; over=g; v=y; } else lo=m; }
        if(over<.12+.03*z){ w=v; t=hi; hit=1.; break; } } // it came up against something; otherwise it only slipped behind it, and goes on
      was=q.w-z-.012*z;
      if(i<17){ last=t; t*=1.4; } }
    // what lies outside the picture can only be guessed at: the nearest edge of it, very blurred
    vec2 g=clamp(w,.06,.94); vec3 far=textureLod(tBefore,g,5.).rgb*.75; e=min(w,1.-w); float sure=out_>.5?0.:smoothstep(0.,.14,min(e.x,e.y))*(hit>.5||z>14.?1.:.35);
    float lod=clamp(log2(1.+soft*t),0.,5.); w=clamp(w,.004,.996); vec3 c=textureLod(tBefore,w,lod).rgb; if(draw>0.){ vec2 s=vec2(0.,draw*min(t,8.)*.012); c=c*.4+.2*textureLod(tBefore,w+s,lod+.5).rgb+.2*textureLod(tBefore,w-s,lod+.5).rgb+.1*textureLod(tBefore,w+2.*s,lod+1.).rgb+.1*textureLod(tBefore,w-2.*s,lod+1.).rgb; }
    return vec4(mix(far,c,sure),mix(.38,1.,sure)); }`;
export function polish(m, { k = 0.5, soft = 0.6, metal = 0, wet = 0, long = 0 } = {}) {
  const was = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, mine = `polish${[k, soft, metal, wet, long]}`, f = (v) => v.toFixed(3);
  m.onBeforeCompile = function (s, r) {
    was.call(this, s, r); if (!s.fragmentShader.includes('#include <tonemapping_fragment>') || !s.vertexShader.includes('#include <project_vertex>')) return; s.uniforms.tBefore = BEFORE; s.uniforms.gloss = GLOSS;
    s.vertexShader = 'varying vec3 vLies;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 lies=vec4(transformed,1.);
#ifdef USE_INSTANCING
lies=instanceMatrix*lies;
#endif
vLies=(modelMatrix*lies).xyz; }`);
    s.fragmentShader = MIRROR + '\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', `{ vec3 at=-vViewPosition, V=normalize(at), up=normalize(normal); float level=smoothstep(.72,.95,dot(up,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)), c=clamp(-dot(V,up),0.,1.), much=gloss*${f(k)}*level*(.55+.60*pow(1.-c,2.));
      ${wet ? `float pool=smoothstep(.44,.54,puddle(vLies.xz*.42)*.62+puddle(vLies.zx*1.1+7.)*.38); much*=mix(${f(1 - wet)},1.35,pool); gl_FragColor.rgb*=1.-.40*pool*level; up=normalize(mix(up,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,pool));` : ''}
      if(much>.012){ vec4 r=mirrored(at+up*.02,reflect(V,up),${f(soft)}${wet ? '*mix(2.4,.35,pool)' : ''},${f(long)}); float g=much*r.a; gl_FragColor.rgb=gl_FragColor.rgb*(1.-g*.55)+r.rgb*g${metal ? `*mix(vec3(1.),diffuseColor.rgb*1.7,${f(metal)})` : ''}; } }
#include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : was.toString() + (this.userData.steady ? 'steady' : this.transparent ? 'glass' : '')) + mine; };
  return m;
}

// jewel(material, how): for small round shining things. They take the light of what is round them out of the picture before, very blurred, and have a window in them, as a painter would put it.
// k: how strong; metal: 1 if their own colour tints it; pane: how bright the window is; pearl: the colours that play in mother-of-pearl.
export function jewel(m, { k = 0.6, metal = 0, pane = 0.7, pearl = 0, rim = 0.35 } = {}) {
  const was = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null, mine = `jewel${[k, metal, pane, pearl, rim]}`, f = (v) => v.toFixed(3);
  m.onBeforeCompile = function (s, r) {
    was.call(this, s, r); if (!s.fragmentShader.includes('#include <tonemapping_fragment>')) return; s.uniforms.tBefore = BEFORE; s.uniforms.gloss = GLOSS;
    s.fragmentShader = 'uniform sampler2D tBefore; uniform float gloss; uniform mat4 projectionMatrix;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', `{ vec3 V=normalize(vViewPosition), J=normalize(normal), R=reflect(-V,J); float nv=clamp(dot(V,J),0.,1.), far=length(vViewPosition), much=gloss*exp(-far*.022), edge=pow(1.-nv,3.);
      vec4 q=projectionMatrix*vec4(-vViewPosition+R*vec3(1.,1.,.5)*3.,1.); vec2 w=q.w>.2?q.xy/q.w*.5+.5:vec2(.5)+R.xy*.45; vec3 room=textureLod(tBefore,clamp(w,.04,.96),4.).rgb, tint=mix(vec3(1.),diffuseColor.rgb*1.6,${f(metal)});
      gl_FragColor.rgb+=(room*tint*(.16+${f(rim)}*2.*edge)*${f(k)}+tint*mix(room,vec3(1.),.5)*${f(rim)}*.35*edge)*much;
      ${pearl ? `{ vec3 hue=.5+.5*cos(6.2832*(nv*1.35+J.y*.35+vec3(0.,.33,.67))); gl_FragColor.rgb*=mix(vec3(1.),.62+.76*hue,${f(pearl)}*(.35+.65*(1.-nv))*gloss); }` : ''}
      { vec2 p=(R.xy-vec2(-.34,.62))*mat2(.94,.34,-.34,.94); vec2 e=smoothstep(vec2(.19,.23),vec2(.13,.17),abs(p)); float bars=smoothstep(.012,.03,abs(p.x))*smoothstep(.012,.03,abs(p.y)); gl_FragColor.rgb+=vec3(1.,.98,.94)*e.x*e.y*mix(1.,bars,step(far,6.))*step(0.,R.z+.35)*${f(pane)}*gloss*(1.-smoothstep(14.,34.,far)); } }
#include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : was.toString() + (this.userData.steady ? 'steady' : this.transparent ? 'glass' : '')) + mine; };
  return m;
}

export const varnish = (M, names, how) => { for (const n of names.split(' ')) if (M[n]) polish(M[n], how); else console.error(`no material called ${n} to polish`); return M; };

// Glass throws a pale shadow with a darker rim. (Every other dot is left out of the middle; the soft edge of all shadows does the rest.)
export function paleShadow(mesh) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mesh.castShadow = true; mesh.customDepthMaterial = m;
  m.onBeforeCompile = function (s) { s.vertexShader = 'varying float facing;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nfacing=abs(normalize((modelViewMatrix*vec4(normal,0.)).xyz).z);'); s.fragmentShader = 'varying float facing;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(facing>.42&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard;'); lend(this, s); };
  return mesh;
}

// Where the ball touches the ground it is dark, however the light falls.
export function buildTouch(tint = [0.1, 0.08, 0.16]) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { k: { value: 0 }, tint: { value: new THREE.Vector3(...tint) } },
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*bend(modelMatrix*vec4(position,1.)); }',
    fragmentShader: 'varying vec2 u; uniform float k; uniform vec3 tint; void main(){ float r=length(u); gl_FragColor=vec4(tint*.35,k*smoothstep(1.,0.,r)*smoothstep(1.1,0.,r)*.72); }' }));
  m.renderOrder = 0; const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
  return { mesh: m, set(ball, on) { const k = m.material.uniforms.k; k.value += ((on ? 1 : 0) - k.value) * 0.35; m.visible = k.value > 0.02; n.set(...ball.n); m.quaternion.setFromUnitVectors(up, n); m.position.set(ball.p[0] - ball.n[0] * 0.485, ball.p[1] - ball.n[1] * 0.485, ball.p[2] - ball.n[2] * 0.485); } };
}
