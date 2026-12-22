// Things that move in the wind and people who watch. Each kind is merged into one mesh and moved by
// its vertex shader, so a whole crowd costs one draw call and no work per frame.
import * as T from 'three'
import {bake,batchMat,shape,group,brush} from './art.mjs'
import {look,toon,outlined,areas} from './look.mjs'
import {clock,cheer,ballAt} from './sky.mjs'

// The same change is made to the material that is seen and to the one that draws the shadow.
function moving(name,pars,body,normal='',of=batchMat,more){
  const patch=s=>{
    Object.assign(s.uniforms,{clock,cheer,ballAt})
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float clock,cheer;uniform vec3 ballAt;\n'+pars)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+normal)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+body)
  }
  const seen=of.clone(),dark=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  for(const m of [seen,dark]){m.onBeforeCompile=patch;m.customProgramCacheKey=()=>name}
  if(more){seen.onBeforeCompile=s=>{patch(s);more(s)};seen.customProgramCacheKey=()=>name+' painted'}
  return [seen,dark]
}
let windy,watching,windyArt,watchingArt
const plain=()=>toon({vertexColors:true,map:brush()})
function put(g,geo,[seen,dark]){
  const m=shape(g,geo,seen,0,0,0);m.customDepthMaterial=dark;m.frustumCulled=false;return m
}
// Cloth, flags and leaves. A mesh marked with hang({top,k}) swings below that height, one marked with
// hang({from,k}) swings more the further it is from that point.
export const hang=(m,how)=>{m.userData.hang=how;return m}
export function cloth(g){
  const geo=bake(g,true,(geom,m)=>{
    const p=geom.attributes.position,a=new Float32Array(p.count),{top,from,k}=m.userData.hang
    for(let i=0;i<p.count;i++)a[i]=k*(from?Math.hypot(p.getX(i)-from[0],p.getY(i)-from[1],p.getZ(i)-from[2]):Math.max(0,top-p.getY(i)))
    geom.setAttribute('sway',new T.BufferAttribute(a,1))
  },m=>m.userData.hang)
  if(!geo)return
  if(look.painted)return put(g,geo,windyArt||=moving('windy','attribute float sway;',blow,'',plain(),s=>outlined(s)))
  windy||=moving('windy','attribute float sway;',blow)
  return put(g,geo,windy)
}
const blow=`
    float gust=.55+.45*sin(clock*.47+position.x*.23+position.z*.3),ride=clock*2.1+position.x*1.3+position.z*.8;
    transformed.z+=sway*gust*(sin(ride)+.42*sin(ride*2.3+position.y*3.)+.5);
    transformed.x+=sway*gust*.5*sin(ride*.8+1.3);
    transformed.y+=sway*sway*gust*.6;`
// The same wind for another material: the leaves of trees, which are pictures on small cards.
export function breezy(material,more){
  const [seen]=moving('breezy','attribute float sway;',blow,'',material),patch=seen.onBeforeCompile
  seen.onBeforeCompile=s=>{patch(s);more(s)}
  return seen
}
// People: what one does with himself. Heads always follow the ball.
export const MOOD={stand:0,wave:1,clap:2,point:3,sit:4,run:5}
const live=`
attribute vec4 root,act;attribute vec2 mood;
vec2 turn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c+v.y*s,v.y*c-v.x*s);}
void live(inout vec3 p,inout vec3 n){
  float part=act.x,seed=act.w,keen=mood.y,runs=step(4.5,mood.x),sits=step(3.5,mood.x)-runs;
  vec2 d=ballAt.xz-root.xz;float look=atan(d.x,d.y)-root.w;look=atan(sin(look),cos(look))*(1.-runs);
  look=clamp(look,-1.25,1.25)+.12*sin(clock*.6+seed*3.);
  if(part>.5&&part<1.5){p.xz=turn(p.xz,look*.75);n.xz=turn(n.xz,look*.75);p.y+=.012*sin(clock*1.7+seed);}
  if(part>3.5){
    // The legs of a runner swing from the hip.
    float a=.85*sin(clock*11.+seed+(part<4.5?0.:3.1416));vec2 q=vec2(p.y-act.z,p.z);
    p.y=act.z+q.x*cos(a)+q.y*sin(a);p.z=q.y*cos(a)-q.x*sin(a);n.yz=vec2(n.y*cos(a)+n.z*sin(a),n.z*cos(a)-n.y*sin(a));
  }else if(part>1.5){
    float s=part<2.5?-1.:1.,a=.1+.07*sin(clock*.9+seed+s),close=0.;
    if(mood.x>.5&&mood.x<1.5)a=2.7+.32*sin(clock*(1.7+keen)+seed+s*.8);
    else if(mood.x>1.5&&mood.x<2.5){a=1.35;close=.3+.2*sin(clock*6.4+seed);}
    else if(mood.x>2.5&&mood.x<3.5&&s>0.)a=1.5+.12*sin(clock*2.6+seed);
    if(runs>.5)a=.2+.9*sin(clock*11.+seed+(s<0.?3.1416:0.));
    a=mix(a,2.75+.3*sin(clock*9.+seed+s),cheer*step(.55,keen));close*=1.-cheer;
    vec3 j=vec3(act.yz,0.),q=p-j;float reach=length(q);
    q.yz=vec2(q.y*cos(a)+q.z*sin(a),q.z*cos(a)-q.y*sin(a));n.yz=vec2(n.y*cos(a)+n.z*sin(a),n.z*cos(a)-n.y*sin(a));
    q.x-=s*close*reach;p=q+j;
  }
  // Weight from one foot to the other, a slow lean, and the turn of the shoulders toward the play.
  float up=max(0.,p.y-.5)*(1.-sits*.5),slow=clock*(.55+keen*.5)+seed;
  p.xz+=up*vec2(.05*sin(slow)+.02*sin(slow*2.7),.035*sin(slow*.83+1.)+.05*cheer);
  float twist=look*.32*smoothstep(.5,1.,p.y);p.xz=turn(p.xz,twist);n.xz=turn(n.xz,twist);
  p.y+=runs*.07*abs(sin(clock*11.+seed));
  p.y+=cheer*(1.-runs)*abs(sin(clock*(5.2+keen*2.)+seed))*.32*keen*(1.-sits*.75);
  p.xz=turn(p.xz,root.w);n.xz=turn(n.xz,root.w);p+=root.xyz;
}`
const stir=['vec3 still=vec3(0.,1.,0.);live(transformed,still);','vec3 where=position;live(where,objectNormal);']
export function people(scene,list){
  const g=group(scene),holder=group(g)
  for(const who of list){holder.add(who.g);who.g.traverse(m=>{m.userData.who=who})}
  const geo=bake(g,true,(geom,m)=>{
    const {x,y=0,z,turn,seed,keen,mood=0,g}=m.userData.who,n=geom.attributes.position.count,s=g.scale.x
    const root=new Float32Array(n*4),act=new Float32Array(n*4),feel=new Float32Array(n*2),[part=0,jx=0,jy=0]=m.userData.part||[]
    for(let i=0;i<n;i++){root.set([x,y,z,turn],i*4);act.set([part,jx*s,jy*s,seed],i*4);feel[i*2]=mood;feel[i*2+1]=keen}
    if(look.painted&&m.userData.ink===0)geom.attributes.hull.array.fill(-1)
    geom.setAttribute('root',new T.BufferAttribute(root,4));geom.setAttribute('act',new T.BufferAttribute(act,4));geom.setAttribute('mood',new T.BufferAttribute(feel,2))
  })
  g.remove(holder)
  if(look.painted)return areas(put(g,geo,watchingArt||=moving('watching',live,...stir,plain(),s=>{
    // The way a corner moves is worked out once, with its normal, and used again for its place.
    s.vertexShader=s.vertexShader.replace(stir[0],'transformed=where;');outlined(s,{shine:.35})
  })),geo.attributes.root,1.9)
  watching||=moving('watching',live,...stir)
  return put(g,geo,watching)
}
