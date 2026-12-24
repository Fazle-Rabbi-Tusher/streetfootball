// The leather ball. Its panels and stitches are computed on the sphere itself, so they turn exactly with it.
import * as THREE from 'three';
import { BALL } from '../config.mjs';
import { patch } from './materials.mjs';

const PHI = (1 + Math.sqrt(5)) / 2, V = []; for (const a of [-1, 1]) for (const b of [-1, 1]) V.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]);
const F = []; for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) F.push([a, b, c]); F.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI]); }
const gl = (L, n) => `vec3[${n}](${L.map((v) => { const l = Math.hypot(...v); return `vec3(${v.map((c) => (c / l).toFixed(5)).join(',')})`; }).join(',')})`;
const LEATHER = `const vec3 PV[12]=${gl(V, 12)}; const vec3 PF[20]=${gl(F, 20)}; float a=-1., b=-1., id=0.; bool pent=false; for(int i=0;i<12;i++){ float d=dot(n,PV[i])+.0245; if(d>a){ b=a; a=d; id=float(i); pent=true; } else b=max(b,d); } for(int i=0;i<20;i++){ float d=dot(n,PF[i]); if(d>a){ b=a; a=d; id=float(i)+20.; pent=false; } else b=max(b,d); }
    float e=a-b, seam=1.-smoothstep(.006,.022,e), g=texture2D(tNoise, n.xy*1.7+n.z*1.3).b, w=texture2D(tNoise, n.yz*.5+n.x*.4).r; vec3 c=pent?vec3(.5,.1,.04):vec3(1.,.9,.68); c*=.84+.3*g; c*=.86+.26*fract(sin(id*12.7)*43.); c=mix(c, c*vec3(.72,.6,.48), smoothstep(.55,.9,w)*.3); c*=1.-.72*seam; float st=smoothstep(.024,.03,e)*(1.-smoothstep(.04,.046,e))*step(.42,fract(dot(n,vec3(31.,47.,37.)))); c=mix(c,vec3(.98,.93,.8),st*.75); diffuseColor.rgb=c; bR=.5+.2*g; bH=-seam*.0035;`;
export class BallMesh {
  constructor() {
    const mesh = this.mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 9), patch(new THREE.MeshStandardMaterial({ roughness: 0.6 }), { fragPars: 'uniform sampler2D tNoise; float bR, bH;', color: `{ vec3 n=normalize(vOP); ${LEATHER} }`, rough: 'roughnessFactor=bR;', bump: '{ vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(bH)*r1+dFdy(bH)*r2); normal=normalize(abs(det)*normal-g); }' }, 'ball'));
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.scale.setScalar(BALL.r);
  }
}
