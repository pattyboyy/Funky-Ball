// From the bare drawing of a world to the finished picture. In order: the world is drawn once, with smooth edges; soft shade is worked out for every corner
// and wherever one thing stands on another; shade, ink lines and storm go on in one go; what is bright glows; and the colours are graded for the screen.
// A small copy of each picture is kept for the next one, so that glass and polished floors can show what is round them.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { PEN } from './pen.js';

export const BEFORE = { value: null }; // the last picture, small, in linear light. Its alpha is how far away each spot is, or 0 while there is none
const VERT = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const DEPTH = `uniform sampler2D tDepth; uniform vec2 lens, field; // the depth picture; what turns it into distance; how wide the view is at 1 m
  float closer(vec2 p){ return lens.x-lens.y*texture2D(tDepth,p).r; }
  vec3 place(vec2 p){ float z=1./closer(p); return vec3((p*2.-1.)*field*z,z); }`;
const screen = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 u;\n' + fragmentShader, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
const val = (value) => ({ value });

export function buildLens(renderer) {
  const HALF = THREE.HalfFloatType, target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HALF, depthBuffer: false, ...o });
  const raw = target({ depthBuffer: true, samples: 4 }), whole = target(), small = [target({ format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), target({ format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })], kept = target({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), graded = target({ type: THREE.UnsignedByteType }), rays = [target(), target()];
  raw.depthTexture = new THREE.DepthTexture(4, 4);
  const depth = { tDepth: val(raw.depthTexture), lens: val(new THREE.Vector2()), field: val(new THREE.Vector2(1, 1)) }, px = val(new THREE.Vector2()), halfPx = val(new THREE.Vector2()), quad = new FullScreenQuad();

  // How shut in is each spot? Look at a dozen places round it and count what stands up out of its surface close by.
  const reachOf = val(1.6), sure = val(4.5), shut = screen({ ...depth, halfPx, reachOf, sure }, `${DEPTH} uniform vec2 halfPx; uniform float reachOf, sure;
    void main(){ vec3 p=place(u); if(p.z>150.){ gl_FragColor=vec4(1.,p.z,0.,1.); return; }
      vec3 r=place(u+vec2(halfPx.x,0.))-p, l=p-place(u-vec2(halfPx.x,0.)), t=place(u+vec2(0.,halfPx.y))-p, b=p-place(u-vec2(0.,halfPx.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); if(dot(n,p)>0.) n=-n;
      float R=reachOf*(1.+p.z*.03), wide=min(.16,.5*R/(p.z*field.y)), turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), sum=0.;
      for(int i=0;i<12;i++){ float k=pow((float(i)+.5)/12.,1.4), a=turn+float(i)*2.39996; vec2 v=u+vec2(cos(a)*field.y/field.x,sin(a))*wide*k; if(min(min(v.x,v.y),min(1.-v.x,1.-v.y))<0.) continue; vec3 q=place(v)-p;
        float d=dot(q,q), f=max(0.,1.-d/(R*R)); sum+=f*max(0.,dot(q,n)-.012-.0022*p.z)/sqrt(d+1e-4); }
      gl_FragColor=vec4(clamp(1.-sum/12.*sure,0.,1.),p.z,0.,1.); }`);
  const way = val(new THREE.Vector2()), tShut = val(null), smooth = screen({ tShut, way }, `uniform sampler2D tShut; uniform vec2 way;
    void main(){ vec2 c=texture2D(tShut,u).rg; float s=c.r, w=1.; for(int i=1;i<4;i++) for(int k=-1;k<2;k+=2){ vec2 q=texture2D(tShut,u+way*float(i*k)).rg; float f=max(0.,1.-abs(q.g-c.g)/(.05*c.g+.03)); s+=q.r*f; w+=f; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`);

  // Shafts of light: what is bright round the sun is drawn out away from it, so whatever stands in front leaves a streak of shade.
  const sunU = val(new THREE.Vector3(0.5, 0.5, 1)), tRays = val(null), beamC = val(new THREE.Vector3()), tight = val(5), beamOf = new THREE.Vector4();
  const open = screen({ ...depth, tRaw: val(raw.texture), sunU, tight }, `uniform sampler2D tRaw; uniform vec3 sunU; uniform float tight; ${DEPTH}
    void main(){ vec2 d=(u-sunU.xy)*vec2(sunU.z,1.); float sky=smoothstep(.0055,.002,closer(u)); vec3 c=min(texture2D(tRaw,u).rgb,vec3(1.6)); gl_FragColor=vec4(c*sky*exp(-dot(d,d)*tight),1.); }`);
  const pull = val(0.85), draw = screen({ tRays, sunU, pull }, `uniform sampler2D tRays; uniform vec3 sunU; uniform float pull; void main(){ vec2 s=(sunU.xy-u)*pull/12.; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 c=vec3(0.); for(int i=0;i<12;i++) c+=texture2D(tRays,u+s*(float(i)+j)).rgb; gl_FragColor=vec4(c/12.,1.); }`);

  const tRaw = val(raw.texture), storm = val(0), flash = val(0), shadeBy = val(new THREE.Vector4(0, 0, 0, 1)), nib = val(new THREE.Vector2()), ink = val(new THREE.Vector4()), reach = val(new THREE.Vector2(30, 150)), fine = val(0.01);
  const join = screen({ ...depth, tRaw, tShut: val(small[0].texture), halfPx, storm, flash, shadeBy, nib, ink, reach, fine, tBeams: val(rays[0].texture), beamC }, `uniform sampler2D tRaw, tShut, tBeams; uniform vec3 beamC; uniform vec2 halfPx; uniform vec4 shadeBy; uniform float storm, flash;\n${DEPTH}\n#ifdef INK\n${PEN}\n#endif
    void main(){ vec3 c=texture2D(tRaw,u).rgb;
      #ifdef SHADE
      { float z=1./closer(u); if(z<150.){ float s=0., w=1e-4; for(int i=0;i<4;i++){ vec2 q=texture2D(tShut,u+(vec2(i&1,i>>1)-.5)*halfPx).rg; float f=max(.0005,1.-abs(q.g-z)/(.04*z+.02)); s+=q.r*f; w+=f; }
        float k=(1.-s/w)*shadeBy.w*(1.-smoothstep(60.,150.,z))*(1.-smoothstep(.9,2.2,max(c.r,max(c.g,c.b)))); c*=mix(vec3(1.),shadeBy.rgb,k);
          #ifdef BARE
          c=vec3(1.-k)*.7;
          #endif
        } } // what shines by itself has no shade on it
      #endif
      #ifdef INK
      c=drawn(c,u);
      #endif
      #ifdef BEAMS
      { vec3 b=texture2D(tBeams,u).rgb*beamC; c+=b*(1.-.65*min(c,vec3(1.))); } // most on what is dark, so that nothing bleaches
      #endif
      float m=max(c.r,max(c.g,c.b)), k=storm*(1.-smoothstep(2.,3.,m)); // the storm darkens the painting to indigo, but leaves alone anything that shines, such as the lightning
      c=mix(c,c*vec3(.2,.25,.52)+vec3(.0,.004,.014),k); c*=1.+flash*vec3(1.5,1.3,.8)*(1.-smoothstep(1.5,3.,m)); gl_FragColor=vec4(c,1.); }`);
  const keep = screen({ ...depth, tWhole: val(whole.texture) }, `uniform sampler2D tWhole; ${DEPTH} void main(){ gl_FragColor=vec4(min(texture2D(tWhole,u).rgb,vec3(6.)),1./closer(u)); }`);

  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.26, 0.55, 1.05); bloom.renderToScreen = false;
  // One bad pixel would be smeared across the screen by the blur, so the bloom input is clamped.
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace(/vec4 texel = (.*);/, 'vec4 texel = clamp( $1, 0.0, 40.0 );');

  // Grading: `lift` tints the darks, `gain` the lights; `rich` brings up dull colours more than strong ones; `punch` steepens the middle.
  const exposure = val(1), lift = val(new THREE.Vector3()), gain = val(new THREE.Vector3(1, 1, 1)), rich = val(0), punch = val(0);
  // Behind words the picture is set aside. iris: how wide a lens it is seen through, so that only what is as far away as `focus` stays sharp; still: how much the side with the words on it is deepened, and to what colour; low: the words are along the bottom.
  const iris = val(0), focus = val(9), still = val(0), veil = val(new THREE.Vector3(0.4, 0.2, 0.3)), low = val(0);
  const grade = screen({ ...depth, tWhole: val(whole.texture), tKept: val(kept.texture), halfPx, iris, focus, still, veil, low, toneMappingExposure: exposure, lift, gain, rich, punch }, `uniform sampler2D tWhole, tKept; uniform vec2 halfPx; uniform vec3 lift, gain, veil; uniform float rich, punch, iris, focus, still, low;
    #ifdef IRIS
    ${DEPTH}
    float ring(float z){ float k=1.-focus/max(z,.05); return k>0.?smoothstep(.42,1.,k):.6*smoothstep(.3,1.2,-k); }
    vec3 seen(vec2 p, vec3 c){ float z=1./closer(p), r=ring(z)*iris; if(r<.0005) return c; float lod=log2(max(1.,r*.42/halfPx.y)), w=0.; vec3 s=vec3(0.);
      for(int i=0;i<24;i++){ float a=float(i)*2.39996, k=sqrt((float(i)+.5)/24.)*r; vec4 t=textureLod(tKept,p+vec2(cos(a)*halfPx.x/halfPx.y,sin(a))*k,lod); float f=t.a<z*.9?clamp(ring(t.a)*iris/r,.01,1.):1.; s+=t.rgb*f; w+=f; }
      return mix(c,s/w,smoothstep(.0005,.002,r)); }
    #endif
    ${THREE.ShaderChunk.tonemapping_pars_fragment}
    void main(){ vec3 c=texture2D(tWhole,u).rgb;
      #ifdef IRIS
      c=seen(u,c);
      #endif
      c=NeutralToneMapping(c); c=mix(1.055*pow(max(c,0.),vec3(1./2.4))-.055,12.92*c,step(c,vec3(.0031308))); c=clamp(c,0.,1.);
      c=c*gain+lift*(1.-c)*(1.-c); float l=dot(c,vec3(.3,.59,.11)), s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); c=mix(vec3(l),c,1.+rich*(1.-s)); c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),punch);
      if(still>.004){ float m=mix(max(1.-smoothstep(.38,.66,length((u-vec2(.02,.26))*vec2(1.,.72))),(1.-smoothstep(.07,.19,u.y))*(1.-smoothstep(.72,1.,u.x))*.85),1.-smoothstep(.42,.88,u.y),low); c*=mix(vec3(1.),veil,m*still); }
      float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; gl_FragColor=vec4(c+n/255.,1.); }`); // a hair of noise, so that long soft skies do not show steps
  const rush = val(0), dim = val(0), blaze = val(0), edge = val(0.3), finish = screen({ tDone: val(graded.texture), px, rush, dim, blaze, edge }, `uniform sampler2D tDone; uniform vec2 px; uniform float rush, dim, blaze, edge;
    float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
    void main(){ vec2 d=u-.5; float r=length(d); vec3 c=texture2D(tDone,u).rgb;
      #ifdef INK
      { // the pen works dot by dot, so its lines are smoothed along their length here
        float m=lum(c), a=lum(texture2D(tDone,u+px*vec2(-.5,-.5)).rgb), b=lum(texture2D(tDone,u+px*vec2(.5,-.5)).rgb), e=lum(texture2D(tDone,u+px*vec2(-.5,.5)).rgb), f=lum(texture2D(tDone,u+px*vec2(.5,.5)).rgb), lo=min(m,min(min(a,b),min(e,f))), hi=max(m,max(max(a,b),max(e,f)));
        if(hi-lo>max(.05,hi*.12)){ vec2 g=vec2(-((a+b)-(e+f)),(a+e)-(b+f)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+e+f)*.03,.008)),-8.,8.)*px;
          vec3 x=.5*(texture2D(tDone,u-g/6.).rgb+texture2D(tDone,u+g/6.).rgb), y=x*.5+.25*(texture2D(tDone,u-g*.5).rgb+texture2D(tDone,u+g*.5).rgb); float t=lum(y); c=t<lo||t>hi?x:y; } }
      #endif
      if(rush>.01){ float k=rush*.2*smoothstep(.2,.75,r), j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); for(int i=0;i<12;i++) c+=texture2D(tDone,u-d*k*(float(i)+j)/12.).rgb; c/=13.; }
      c*=1.-edge*smoothstep(.4,.88,r); c=mix(c,c*vec3(.68,.55,.52),dim); c=mix(c,vec3(1.,.97,.9),clamp(blaze*(1.4-r),0.,1.)); gl_FragColor=vec4(c,1.); }`);

  let W = 4, H = 4, rich_ = true, look = {};
  const define = (m, name, on) => { if (!!m.defines[name] !== !!on) { if (on) m.defines[name] = 1; else delete m.defines[name]; m.needsUpdate = true; } };
  const put = (m, to) => { renderer.setRenderTarget(to); quad.material = m; quad.render(renderer); };
  const lens = {
    raw, bloom, storm, flash, rush, dim, blaze, iris, focus, still, veil, low,
    get rich() { return rich_; }, set rich(on) { rich_ = on; lens.use(look); }, // the first thing to go on a slow machine: soft shade and what the glass shows
    size(w, h) {
      W = Math.max(1, Math.round(w)); H = Math.max(1, Math.round(h)); const w2 = Math.ceil(W / 2), h2 = Math.ceil(H / 2);
      for (const t of [raw, whole, graded]) t.setSize(W, H); for (const t of [...small, kept]) t.setSize(w2, h2); for (const t of rays) t.setSize(Math.ceil(W / 4), Math.ceil(H / 4)); bloom.setSize(W, H); px.value.set(1 / W, 1 / H); halfPx.value.set(1 / w2, 1 / h2); BEFORE.value = null;
    },
    // How a world wants its picture. shade: { k: how dark, tint: the colour (linear) that shade goes towards, reach: how far it spreads, in metres }; lines: { k, ink, reach } or none; grade: { lift, gain, rich, punch, edge }
    bare(on) { define(join, 'BARE', on); }, // for checks: the shade by itself
    use(L) {
      look = L; exposure.value = L.exposure ?? 1; [bloom.strength, bloom.radius, bloom.threshold] = L.bloom ?? [0.26, 0.55, 1.05];
      const s = L.shade ?? {}, g = L.grade ?? {}, n = L.lines; shadeBy.value.set(...(s.tint ?? [0.1, 0.08, 0.16]), s.k ?? 0.8); reachOf.value = s.reach ?? 1.6;
      lift.value.set(...(g.lift ?? [0, 0, 0])); gain.value.set(...(g.gain ?? [1, 1, 1])); rich.value = g.rich ?? 0.12; punch.value = g.punch ?? 0.12; edge.value = g.edge ?? 0.3;
      if (n) { ink.value.set(...(n.ink ?? [0.02, 0.012, 0.035]), n.k ?? 1); reach.value.set(...(n.reach ?? [30, 150])); }
      define(join, 'INK', n); define(finish, 'INK', n); define(join, 'SHADE', rich_ && shadeBy.value.w > 0); if (!rich_) BEFORE.value = null;
    },
    // beam: { dir: where the sun stands, or at: where in the world the light comes in, color: [r, g, b], k: how strong, tight: how close to the sun the sky counts (more where all of it is bright) }, or nothing.
    render(scene, camera, beam) {
      const { near, far } = camera, ty = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom, thick = Math.max(1, H / 860); // lines are as thick on a big screen as on a small one
      depth.lens.value.set(1 / near, (far - near) / (far * near)); depth.field.value.set(ty * camera.aspect, ty); nib.value.set(thick / W, thick / H); fine.value = (2 * ty * thick) / H;
      renderer.setRenderTarget(raw); renderer.render(scene, camera);
      if (join.defines.SHADE) { put(shut, small[0]); tShut.value = small[0].texture; way.value.set(halfPx.value.x, 0); put(smooth, small[1]); tShut.value = small[1].texture; way.value.set(0, halfPx.value.y); put(smooth, small[0]); }
      let much = 0; if (beam && rich_ && beam.k > 0.01) { const o = beam.at ?? beam.dir; beamOf.set(o.x, o.y, o.z, beam.at ? 1 : 0).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix); if (beamOf.w > 0.05) { const x = beamOf.x / beamOf.w, y = beamOf.y / beamOf.w, out = Math.max(Math.abs(x), Math.abs(y)); sunU.value.set(x / 2 + 0.5, y / 2 + 0.5, camera.aspect); much = beam.k * Math.min(1, Math.max(0, (1.7 - out) / 0.6)); } }
      define(join, 'BEAMS', much > 0.01); if (much > 0.01) { beamC.value.set(...beam.color).multiplyScalar(much); tight.value = beam.tight ?? 5; put(open, rays[0]); tRays.value = rays[0].texture; pull.value = 0.85; put(draw, rays[1]); tRays.value = rays[1].texture; pull.value = 0.09; put(draw, rays[0]); }
      const wide = rich_ && iris.value > 0.0006; define(grade, 'IRIS', wide);
      put(join, whole); if (rich_ && !wide) put(keep, kept);
      bloom.render(renderer, null, whole); if (wide) put(keep, kept); if (rich_) BEFORE.value = kept.texture; // seen through a wide lens, what glows is a disc of light, so its glow has to be in the small copy
      put(grade, graded); put(finish, null);
    },
  };
  return lens;
}
