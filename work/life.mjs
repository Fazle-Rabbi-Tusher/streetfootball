// Things that move in the wind and people who watch. Each kind is merged into one mesh and moved by
// its vertex shader, so a whole crowd costs one draw call and no work per frame.
import * as T from 'three'
import {bakeBit,batchMat,shape,group} from './art.mjs'
import {folkPaint} from './folk.mjs'
import {clock,cheer,ballAt} from './sky.mjs'

// The same change is made to the material that is seen and to the one that draws the shadow.
function moving(name,pars,body,of=batchMat){
  const patch=s=>{
    Object.assign(s.uniforms,{clock,cheer,ballAt})
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float clock,cheer;uniform vec3 ballAt;\n'+pars)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+body)
  }
  const seen=of.clone(),dark=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  delete seen.userData.painted
  for(const m of [seen,dark]){m.onBeforeCompile=patch;m.customProgramCacheKey=()=>name}
  return [seen,dark]
}
let windy,watching
function put(g,geo,[seen,dark]){
  const m=shape(g,geo,seen,0,0,0);m.customDepthMaterial=dark;m.frustumCulled=false;return m
}
// Cloth, flags and leaves. A mesh marked with hang({top,k}) swings below that height, one marked with
// hang({from,k}) swings more the further it is from that point.
export const hang=(m,how)=>{m.userData.hang=how;return m}
export function* cloth(g){
  const geo=yield* bakeBit(g,true,(geom,m)=>{
    const p=geom.attributes.position,a=new Float32Array(p.count),{top,from,k}=m.userData.hang
    for(let i=0;i<p.count;i++)a[i]=k*(from?Math.hypot(p.getX(i)-from[0],p.getY(i)-from[1],p.getZ(i)-from[2]):Math.max(0,top-p.getY(i)))
    geom.setAttribute('sway',new T.BufferAttribute(a,1))
  },m=>m.userData.hang)
  if(!geo)return
  windy||=moving('windy','attribute float sway;',blow)
  return put(g,geo,windy)
}
const blow=`
    float gust=.55+.45*sin(clock*.47+position.x*.23+position.z*.3),ride=clock*2.1+position.x*1.3+position.z*.8;
    transformed.z+=sway*gust*(sin(ride)+.42*sin(ride*2.3+position.y*3.)+.5);
    transformed.x+=sway*gust*.5*sin(ride*.8+1.3);
    transformed.y+=sway*sway*gust*.6;`
// People: what one does with himself. Heads always follow the ball, and everybody throws up his arms at a goal or a save.
export const MOOD={stand:0,wave:1,clap:2,point:3,sit:4,run:5,fold:6,hips:7,tea:8}
const LIVE=`
attribute vec4 root,mood;attribute vec4 part;uniform float clock,cheer;uniform vec3 ballAt;
vec2 turn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c+v.y*s,v.y*c-v.x*s);}
vec3 fore(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,v.y*c+v.z*s,v.z*c-v.y*s);}
vec3 wide(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c-v.y*s,v.y*c+v.x*s,v.z);}
vec3 roll(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x*c-v.z*s,v.y,v.z*c+v.x*s);}
bool is(float m){return abs(mood.x-m)<.5;}
// root: where he stands and how he is turned. mood: what he does, his own beat, how keen he is, his size (as his arms have it).
void live(inout vec3 p,inout vec3 n){
  float bone=part.x,seed=mood.y,keen=mood.z,size=mood.w,s=bone<2.5?-1.:1.;bool runs=is(5.),sits=is(4.);
  float joy=runs?0.:clamp(cheer*1.5-.35*fract(seed*1.7),0.,1.)*step(.52,keen+.25*fract(seed*3.1));
  vec2 d=ballAt.xz-root.xz;float look=atan(d.x,d.y)-root.w;look=runs?0.:clamp(atan(sin(look),cos(look)),-1.25,1.25)+.1*sin(clock*.6+seed*3.);
  if(bone>.5&&bone<1.5){vec3 q=p-vec3(0.,part.z-.16*size,0.);q=fore(q,.05*sin(clock*.8+seed)-joy*.22);p=q+vec3(0.,part.z-.16*size+.008*sin(clock*1.7+seed),0.);p.xz=turn(p.xz,look*.75);n.xz=turn(n.xz,look*.75);}
  else if(bone>3.5){
    // The legs of a runner swing from the hip, the knee folds on the way forward.
    float f=clock*11.+seed+(bone<4.5?0.:3.1416);vec3 j=vec3(part.y,part.z,0.),k=vec3(0.,-part.z*.5,0.),q=p-j-k;float b=-(.55-.55*sin(f+1.2))*part.w*1.6;
    q=fore(q,b)+k;n=fore(n,b);float a=.8*sin(f)+.12;p=fore(q,a)+j;n=fore(n,a);
  }else if(bone>1.5){
    // An arm: forward, out to the side, turned inwards, bent at the elbow.
    // The numbers put the hands where they belong for an elbow .30 below the shoulder: on the knees, on the hips, before the breast.
    float w=sin(clock*(3.4+2.*keen)+seed),slow=sin(clock*.9+seed+s);vec4 o=vec4(.05+.04*slow,.11,.2,.24);
    if(is(1.))o=s>0.==(fract(seed*2.3)>.5)?vec4(2.63,1.14+.12*w,1.23,1.33+.42*w):o;
    else if(is(2.))o=mix(vec4(.21,.41,.50,1.80),vec4(.40,.29,.83,1.71),.5+.5*sin(clock*12.+seed));
    else if(is(3.))o=s>0.?vec4(1.45+.06*slow,.10,.0,.12):vec4(-.36,.75,1.,1.58);
    else if(sits)o=vec4(.21+.02*slow,.20,.62,1.02);
    else if(runs)o=vec4(.15-.85*sin(clock*11.+seed+(s<0.?0.:3.1416)),.12,.25,1.55);
    else if(is(6.))o=vec4(.42+.015*slow,.155,s>0.?1.35:1.47,s>0.?1.72:1.59);
    else if(is(7.))o=vec4(-.36,.75,1.,1.58);
    else if(is(8.)&&s>0.)o=mix(vec4(.12,.29,.57,1.77),vec4(.50,.29,.68,2.23),smoothstep(.55,.9,slow));
    o=mix(o,vec4(-.19+.12*sin(clock*8.+seed+s),2.65,-1.51,.45+.25*sin(clock*9.+seed)),joy);
    vec3 j=vec3(part.yz,0.),k=vec3(0.,-.30*size,0.),q=fore(p-j-k,o.w*part.w)+k;n=fore(n,o.w*part.w);
    q=wide(roll(q,s*o.z),s*o.y);n=wide(roll(n,s*o.z),s*o.y);p=fore(q,o.x)+j;n=fore(n,o.x);
  }
  // Weight from one foot to the other, a slow lean, and the turn of the shoulders toward the play.
  float up=max(0.,p.y-.5)*(sits?.5:1.),t=clock*(.55+keen*.5)+seed;
  p.xz+=up*vec2(.05*sin(t)+.02*sin(t*2.7),.035*sin(t*.83+1.)+.04*joy+(is(2.)?.03:0.));
  float twist=look*.32*smoothstep(.5,1.,p.y);p.xz=turn(p.xz,twist);n.xz=turn(n.xz,twist);
  p.y+=runs?.07*abs(sin(clock*11.+seed)):joy*abs(sin(clock*(5.+keen*1.8)+seed))*.3*keen*(sits?.12:1.);
  p.xz=turn(p.xz,root.w);n.xz=turn(n.xz,root.w);p+=root.xyz;
}`
/**
 * Merges everybody in the list into one mesh in `scene`: {g: person(null,...), x,y,z, turn, mood, seed: his own beat, keen: 0 to 1}.
 */
export function* people(scene,list){
  const own={clock,cheer,ballAt},all={},idx=[],hold=group(scene);let from=0
  for(const who of list){who.g.traverse(m=>{
    if(!m.isMesh)return
    const {x,y=0,z,turn,seed,keen,mood=0,g}=who,s=g.scale.x,a=m.geometry.attributes,n=a.position.count,add=(k,f)=>{const to=all[k]||=[];for(let i=0;i<n;i++)f(to,i)}
    const does=mood===MOOD.stand&&g.userData.arms?[6,6,7,8][Math.floor(seed*7)%4]:mood,p=a.part.array
    for(const k of ['position','normal','color','spot','stuff']){const q=a[k].array,f=k==='position'?s:1,to=all[k]||=[];for(const v of q)to.push(v*f)}
    add('part',(to,i)=>to.push(p[i*4],p[i*4+1]*s,p[i*4+2]*s,p[i*4+3]));add('root',to=>to.push(x,y,z,turn));add('mood',to=>to.push(does,seed,keen,s*m.geometry.userData.elbow/.30))
    for(const i of m.geometry.index.array)idx.push(i+from);from+=n;m.geometry.dispose()
  });yield}
  const geo=new T.BufferGeometry();for(const k in all){geo.setAttribute(k,new T.BufferAttribute(new Float32Array(all[k]),all[k].length/from));yield}geo.setIndex(idx);yield
  // The same movement for the picture and for the shadow.
  const dark=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dark.customProgramCacheKey=()=>'folk shade'
  dark.onBeforeCompile=s=>{Object.assign(s.uniforms,own);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+LIVE).replace('#include <begin_vertex>','vec3 transformed=position,flat3=vec3(0.,1.,0.);live(transformed,flat3);')}
  // Some cameras of a goal stand among those who sit behind it. Whoever would fill such a picture is not drawn in it.
  watching||=folkPaint({uniforms:own,pars:LIVE,move:'live(where,objectNormal);if(distance(cameraPosition.xz,root.xz)<1.35)where=root.xyz;',key:'crowd'})
  return put(hold,geo,[watching,dark])
}
