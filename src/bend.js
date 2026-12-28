// The stage tilts about the ball. On a course this long a stiff tilt would swing the far end through the mountains,
// so the turn is bent instead: full beside the ball, and easing off with distance. Everything on the stage draws through bend().
import * as THREE from 'three';

export const BALL = { value: new THREE.Vector3() }, LEAN = { value: new THREE.Vector4(1, 0, 0, 0) }; // the pivot; axis and angle
export const SWAY = 17; // no point of the stage moves farther than this, which is what culling must allow for

const CODE = `
uniform vec3 bendAt; uniform vec4 bendBy;
vec3 bendTurn(vec3 v, vec3 w){ float d=length(w-bendAt)/55., a=bendBy.w*(d<.02?1.:tanh(d)/d), c=cos(a), s=sin(a); vec3 k=bendBy.xyz; return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
vec4 bend(vec4 w){ return vec4(bendAt+bendTurn(w.xyz-bendAt,w.xyz),1.); }
`, STILL = 'vec3 bendTurn(vec3 v, vec3 w){ return v; }\nvec4 bend(vec4 w){ return w; }\n';

const swap = (home, name, from, to) => { if (!home[name].includes(from)) throw new Error(`three.js changed: ${name}`); home[name] = home[name].replace(from, to); };
const C = THREE.ShaderChunk;
swap(C, 'project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', 'mvPosition = viewMatrix * bend( modelMatrix * mvPosition );');
swap(C, 'worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = bend( modelMatrix * worldPosition );');
swap(C, 'defaultnormal_vertex', 'transformedNormal = normalMatrix * transformedNormal;', `transformedNormal = normalMatrix * transformedNormal;
{ vec4 bw = vec4( position, 1. );
#ifdef USE_INSTANCING
bw = instanceMatrix * bw;
#endif
mat3 bv = mat3( viewMatrix ); transformedNormal = bv * bendTurn( transpose( bv ) * transformedNormal, ( modelMatrix * bw ).xyz ); }`);
swap(THREE.ShaderLib.sprite, 'vertexShader', 'modelViewMatrix[ 3 ]', 'viewMatrix * bend( modelMatrix[ 3 ] )');

// Whatever solid comes between the camera and the ball goes see-through there, so a swinging bell never hides him.
// `q` is the point seen from the camera; the hole is a cone that narrows toward the camera and stops short of the floor he is on.
// And whatever is right up against the lens dissolves altogether, so that passing under a beam never blots out the view.
export const CLEAR = { value: new THREE.Vector3(0, 0, -8) }; // the ball as the camera sees it
export const DOOR = `uniform vec3 clearAt;
void screenDoor(vec3 q){ float t=dot(q,clearAt)/dot(clearAt,clearAt), l=length(q), k=1.-smoothstep(1.1,2.3,l); if(t>.03&&t<.8){ float d=length(q-clearAt*t);
k=max(k,(1.-smoothstep(.7*t+.08,.95*t+.18,d))*(1.-smoothstep(.72,.8,t))*.86); } if(k>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<k) discard; }
`;

export function lend(mat, shader) {
  if (!mat.userData.steady && !mat.transparent && /varying vec3 vViewPosition|<lights_(lambert|phong|toon)_pars_fragment>/.test(shader.fragmentShader) && shader.fragmentShader.includes('#include <clipping_planes_fragment>')) {
    shader.uniforms.clearAt = CLEAR;
    shader.fragmentShader = DOOR + shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nscreenDoor(-vViewPosition);');
  }
  if (!/project_vertex|worldpos_vertex|defaultnormal_vertex|bend\s*\(/.test(shader.vertexShader)) return;
  shader.uniforms.bendAt = BALL; shader.uniforms.bendBy = LEAN;
  shader.vertexShader = (mat.userData.steady ? STILL : CODE) + shader.vertexShader;
}
THREE.Material.prototype.onBeforeCompile = function (shader) { lend(this, shader); };
THREE.Material.prototype.customProgramCacheKey = function () { return this.onBeforeCompile.toString() + (this.userData.steady ? 'steady' : this.transparent ? 'glass' : ''); };
// For what does not stand on the stage: the monkey himself, and the painted world behind.
export function steady(root) { root.traverse((o) => { for (const m of [o.material].flat()) if (m) m.userData.steady = true; }); return root; }
