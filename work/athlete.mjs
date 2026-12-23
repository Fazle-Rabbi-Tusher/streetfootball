// The players of the Real look: the shared bodies of body.mjs in cloth, skin and hair that take the light softly.
import * as T from 'three'
import {night} from './sky.mjs'
import {look} from './look.mjs'
import {figure} from './figures.mjs'
import {shape,skeleton,lettering,dress,alive,vertexPars,vertexBody,fragmentPars,SKIN,SHIRT,SHORTS,SHOE,HAIR,FACE,GAMCHA} from './body.mjs'
export {upper,lower,pelvis} from './body.mjs'
const RED=['#d02a26','#fff2d2','#7e1518'],GOLD=['#f2b32c','#c5302a','#fff3cf'],BLUE=['#2c4f9e','#f3c43c','#f6ecd2']
// Shobuj, Lal, and their goalkeepers in yellow and violet.
const KITS=[
  {shirt:'#009b74',dark:'#01694f',trim:'#fff0c4',ink:'#fffaf0',edge:'#04503d',shorts:'#f3ecd9',stripe:'#00805f',sock:'#f6f0df',cloth:RED},
  {shirt:'#ee3d1d',dark:'#a91f1c',trim:'#ffc845',ink:'#fff5d8',edge:'#7e1512',shorts:'#1b3157',stripe:'#ffb52e',sock:'#f8efd9',cloth:BLUE},
  {shirt:'#f4b21d',dark:'#cd7a10',trim:'#0a6b4b',ink:'#1b2a2a',edge:'#ffe08a',shorts:'#20303f',stripe:'#f4b21d',sock:'#f4b21d',cloth:['#f3efe2','#0a7a55','#d8342a'],glove:'#f26a26'},
  {shirt:'#6a42b4',dark:'#44267f',trim:'#ffd04a',ink:'#fff6dc',edge:'#341a68',shorts:'#241d3c',stripe:'#ffd04a',sock:'#6a42b4',cloth:GOLD,glove:'#f2ead2',cap:'#d8342a'}]
export function athlete(parent,p){
  if(look.painted)return figure(parent,p)
  const s=skeleton(),kit={...KITS[p.gk?2+p.team:p.team]}
  if(p.look===4)kit.shorts=BLUE[0]
  if(p.look===1)kit.cloth=GOLD
  const own=dress(p,kit),mat=new T.MeshStandardMaterial({map:lettering(p),roughness:.8})
  mat.onBeforeCompile=o=>{
    Object.assign(o.uniforms,own,{night})
    o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>'+vertexPars).replace('#include <begin_vertex>','#include <begin_vertex>'+vertexBody)
    o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nuniform float night;\n'+fragmentPars.replaceAll('LIDS','0.').replaceAll('BROWS','0.'))
      .replace('#include <map_fragment>',`
        int part=int(mod(vKit.x+.5,16.));bool cloth=part==${SHIRT}||part==${SHORTS}||part==${GAMCHA},skin=part==${SKIN}||part==${FACE};
        diffuseColor.rgb=paint(map)*mix(vec3(.36,.27,.27),vec3(1.),vKit.y);
        if(part==${HAIR})diffuseColor.rgb*=.72+.75*grain(vec2(atan(vB.x,vB.z)*24.,vB.y*34.));`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=skin?.6:part==${HAIR}?.64:part==${SHOE}?.42:cloth?.9:.75;`)
      .replace('#include <normal_fragment_maps>',`
        if(cloth){
          // Small folds, too fine for the shape itself.
          vec3 q=vB*vec3(1.,1.,1.4);float h=.0011*sin(q.y*58.+9.*sin(q.x*11.+q.z*9.)+q.x*24.)+.0008*sin(q.x*83.+7.*sin(q.y*17.)-q.y*31.);
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),a=cross(dy,normal),b=cross(normal,dx);float det=dot(dx,a);
          normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*a+dFdy(h)*b));
        }`)
      .replace('#include <opaque_fragment>',`
        vec3 toEye=normalize(vViewPosition);float facing=clamp(dot(normal,toEye),0.,1.);
        #if NUM_DIR_LIGHTS>0
        if(skin){
          // Light that has gone under the skin comes out red where the shadow begins.
          float sun=dot(normal,directionalLights[0].direction);outgoingLight+=diffuseColor.rgb*vec3(.42,.12,.06)*smoothstep(-.55,.05,sun)*smoothstep(.75,.05,sun);
        }
        #endif
        outgoingLight+=diffuseColor.rgb*mix(vec3(.12,.125,.135),vec3(.2,.2,.29),night);
        float rim=vKit.y*pow(1.-facing,3.)*smoothstep(-.25,.8,dot(normal,vec3(-.5,.8,-.2)));
        outgoingLight+=rim*(skin?1.:cloth?.7:part==${HAIR}?.16:.5)*mix(vec3(.3,.25,.17),vec3(.34,.34,.55),night)*(.35+diffuseColor.rgb);
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'athlete'
  const mesh=new T.SkinnedMesh(shape(p),mat);mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false;mesh.add(s.root);mesh.bind(new T.Skeleton(s.bones));parent.add(mesh)
  const height=[1.013,.983,1.046,1.009,.975,1.033][p.i%6]
  mesh.scale.set(height*[1.02,.973,1.044,.985,1.06,.96,1.105,1.081][p.look],height,height*1.045)
  return {mesh,...s,height,express:alive(own)}
}
