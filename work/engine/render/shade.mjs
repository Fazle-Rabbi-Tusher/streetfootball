// The shadow picture of the one light on a pitch that casts shadows. It is a depth picture, which the graphics chip compares
// and smooths by itself: a few such readings are softer than the seventeen that three.js takes, and cost a quarter.
import * as THREE from 'three';

export const tShade = { value: null };
/** Gives the shadow of a light its picture, n by n points. */
export function shadeMap(shadow, n) {
  const depth = new THREE.DepthTexture(n, n), near = THREE.NearestFilter; depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
  shadow.map?.dispose(); shadow.mapSize.set(n, n); shadow.map = new THREE.WebGLRenderTarget(n, n, { minFilter: near, magFilter: near, depthTexture: depth }); tShade.value = depth;
}
// softShadow(size, power, bias, radius, at): 1 in the light, 1 - power in the shade. Each entry of the list is a reading, in radii from the middle.
const reader = (list) => `
uniform highp sampler2DShadow tShade;
float softShadow(vec2 size, float power, float bias, float radius, vec4 at){
  vec3 s = at.xyz/at.w; s.z += bias; if(max(max(abs(s.x-.5), abs(s.y-.5)), s.z-.5) > .5) return 1.;
  vec2 e = radius/size; return 1. - power*(1. - (${list.map((p) => `texture(tShade, vec3(s.xy+e*vec2(${p.map((v) => v.toFixed(3))}), s.z))`).join('+')})/${list.length.toFixed(1)});
}`;
const ring = (n, r, turn) => Array.from({ length: n }, (_, i) => [Math.cos(turn + i * 2 * Math.PI / n) * r, Math.sin(turn + i * 2 * Math.PI / n) * r]);
/** For the hard edge of the summer sun, and for the wide, soft one of a lamp over a table. */
export const SUNREADER = reader(ring(4, 1, 1.22)), LAMPREADER = reader([...ring(3, 0.42, 0.5), ...ring(5, 1, 0)]) + '\n#define getShadow(a,b,c,d,e,f) softShadow(b,c,d,e,f)\n';
