// Draws an ink line round everything solid, for worlds that are meant to look drawn. It works from the finished picture's depth alone: across a flat surface one over the
// distance changes evenly, so wherever it does not there is an edge, either the outline of something or a crease in it. Costs the same however much is on screen.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function buildPen(composer, camera) {
  const pen = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2() }, lens: { value: new THREE.Vector4() }, ink: { value: new THREE.Vector3() }, reach: { value: new THREE.Vector2(30, 150) } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse, tDepth; uniform vec2 px, reach; uniform vec4 lens; uniform vec3 ink;
      float I(vec2 o){ return lens.x-lens.y*texture2D(tDepth,u+o*px).r; } // one over the distance
      float bent(float a, float b, float c){ float p=a-c, q=b-c; return p*q>0.&&min(abs(p),abs(q))>.03*c?0.:abs(p+q)/c; } // a speck by itself, or what has been made see-through by leaving out every other dot, gets no line
      void main(){ vec4 col=texture2D(tDiffuse,u); float c=I(vec2(0.)), z=1./c; if(z>reach.y*2.){ gl_FragColor=col; return; }
        float e=max(bent(I(vec2(-1.,0.)),I(vec2(1.,0.)),c),bent(I(vec2(0.,-1.)),I(vec2(0.,1.)),c)); e=max(e,.8*max(bent(I(vec2(-.75)),I(vec2(.75)),c),bent(I(vec2(-.75,.75)),I(vec2(.75,-.75)),c)));
        float line=smoothstep(.012,.04,e), crease=smoothstep(.55,1.3,e/lens.z)*.62, k=max(line,crease)*(1.-smoothstep(reach.x,reach.y,z)*.85);
        gl_FragColor=vec4(mix(col.rgb,min(col.rgb,vec3(1.))*.10+ink,k*lens.w),col.a); }`,
  });
  const draw = pen.render, U = pen.uniforms;
  pen.render = function (renderer, out, from, ...rest) {
    const { near, far, fov } = camera, w = Math.max(1, from.height / 860); U.tDepth.value = from.depthTexture; U.px.value.set(w / from.width, w / from.height); // as thick on a big screen as on a small one
    U.lens.value.set(1 / near, (far - near) / (far * near), (2 * Math.tan((fov * Math.PI) / 360) * w) / from.height, U.lens.value.w); draw.call(this, renderer, out, from, ...rest);
  };
  pen.enabled = false;
  // `lines` is null for worlds without, or how dark the ink is, its colour (linear), and from where to where it fades with distance.
  pen.use = (lines) => {
    pen.enabled = !!lines; if (lines) { U.lens.value.w = lines.k ?? 1; U.ink.value.set(...(lines.ink ?? [0.02, 0.012, 0.035])); U.reach.value.set(...(lines.reach ?? [30, 150])); }
    for (const t of [composer.renderTarget1, composer.renderTarget2]) if (!!t.depthTexture !== !!lines) { t.dispose(); t.depthTexture?.dispose(); t.depthTexture = lines ? new THREE.DepthTexture(t.width, t.height) : null; }
  };
  return pen;
}
