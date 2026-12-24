// A goal net drawn as string, straight from the node positions of the cloth (engine/physics/net.mjs).
import * as THREE from 'three';
import { GOAL } from '../config.mjs';
import { patch, patchDepth } from './materials.mjs';
import { repaint } from '../../paint.mjs';

const W = 64, R = 0.0125;
export class Cords {
  /** painted: in the light of the painted pitches. There the cords never get thinner than a pixel or so, or the net would flicker far away. */
  constructor(net, painted = false) {
    this.net = net; const H = Math.ceil(net.n / W); this.data = new Float32Array(W * H * 4); this.tex = new THREE.DataTexture(this.data, W, H, THREE.RGBAFormat, THREE.FloatType); this.sync(true);
    const base = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]); g.setAttribute('aE', new THREE.InstancedBufferAttribute(Float32Array.from(net.e), 2)); g.instanceCount = net.ne;
    const pars = `attribute vec2 aE; uniform sampler2D uPos; vec3 nodeP(float i){ int k=int(i+.5); vec4 q=texelFetch(uPos, ivec2(k%${W},k/${W}),0); return q.xyz${painted ? '+q.w*vec3(.022,0.,.01)*sin(uClock*2.1+q.y*3.+q.z*2.)' : ''}; }`, uniforms = { uPos: { value: this.tex } };
    const frame = 'vec3 pA=nodeP(aE.x), pB=nodeP(aE.y), ax=normalize(pB-pA+1e-5), sd=normalize(cross(ax,abs(ax.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))), up=cross(sd,ax);', place = (r) => `transformed=mix(pA,pB,position.y+.5)+(sd*position.x+up*position.z)*${r};`, normal = `${frame} objectNormal=normalize(sd*normal.x+up*normal.z);`;
    const m = painted ? repaint(new THREE.MeshLambertMaterial({ color: '#fffaf0' }), { key: 'cords', uniforms, vertPars: pars, normal, vert: `{ vec3 mid=(pA+pB)*.5; float thin=max(${R},distance(cameraPosition,mid)*.00075); ${place('thin')} }` })
      : patch(new THREE.MeshStandardMaterial({ color: '#f7efdc', roughness: 0.9 }), { uniforms, vertPars: pars, normal, position: place(R) }, 'net');
    const q = this.mesh = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.customDepthMaterial = patchDepth({ uniforms, vertPars: pars.replace('uClock', 'uTime'), position: frame + place(R) }, 'net-depth' + painted); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(net.gx + net.side * GOAL.depth / 2, GOAL.h / 2, 0), 3.1); g.addEventListener('dispose', () => { this.tex.dispose(); q.customDepthMaterial.dispose(); });
  }
  sync(force) { const { p, n, awake, pin } = this.net, d = this.data; if (!force && awake <= 0 && !this.was) return; this.was = awake > 0; for (let i = 0; i < n; i++) { d[i * 4] = p[i * 3]; d[i * 4 + 1] = p[i * 3 + 1]; d[i * 4 + 2] = p[i * 3 + 2]; d[i * 4 + 3] = 1 - pin[i]; } this.tex.needsUpdate = true; }
}
