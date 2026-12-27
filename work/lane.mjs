// Old Dhaka: a lane between old houses in the late afternoon. The houses are painted whole (lane-art.mjs) and laid over
// a relief that is built here, so that the light finds real sills, arches, balconies and awnings.
// Units are those of the original small pitch and are scaled by K; people, stalls and vehicles keep their size.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {goal} from './goals.mjs'
import {PI,group,shape,box,tube,oval,line,batchBit,bakeBit,batchMat,random,pick} from './art.mjs'
import {K,clamp} from './physics.mjs'
import {night,clock,gale} from './sky.mjs'
import {repaint,paint} from './paint.mjs'
import {people,hang,MOOD} from './life.mjs'
import {Garden} from './nature.mjs'
import {A,S,AIR,TAU,cells,prints,fronts,yardWall,plain,brickwork,road,grit,shade,noise} from './lane-art.mjs'
import {person,rickshaw,stall,bicycle,bench,crates,drums,bunting,lighting,traffic,wheel,bamboo} from './scenery.mjs'
const X=13,Z=6.7,FRONT=-9.35,between=(a,b)=>a+random()*(b-a)
// ---- The wind. One gust runs along the lane, the same that carries a high ball in physics.mjs. Everything that hangs asks gustAt.
const gusty=(mat,name,body,pars='')=>{
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{gale,clock})
    s.vertexShader=body(s.vertexShader.replace('#include <common>','#include <common>\nuniform float gale,clock;float gustAt(vec2 q){return .5+.5*sin(3.15*gale-1.46*q.x+.84*q.y);}\n'+pars))
  }
  mat.customProgramCacheKey=()=>'lane-'+name;return mat
}
// Bunting, washing, goods on strings and the edges of awnings, each swinging from its own upper edge.
function* cloths(root){
  const geo=yield* bakeBit(root,true,(geom,m)=>{
    const p=geom.attributes.position,a=new Float32Array(p.count);let top=-1e9
    for(let i=0;i<p.count;i++)top=Math.max(top,p.getY(i));for(let i=0;i<p.count;i++)a[i]=m.userData.hang.k*(top-p.getY(i))
    geom.setAttribute('sway',new T.BufferAttribute(a,1))
  },m=>m.userData.hang)
  const mat=gusty(batchMat.clone(),'cloth',v=>v.replace('#include <begin_vertex>',`#include <begin_vertex>
    float g=gustAt(position.xz/${K.toFixed(4)}),r=clock*5.2+position.x*2.3+position.z;
    transformed.x+=sway*(.15+1.5*g+(.12+.3*g)*sin(r));transformed.z+=sway*(.2+1.1*g+(.2+.6*g)*sin(r*.83+position.y*3.));transformed.y+=sway*g*.45;`),'attribute float sway;')
  const m=shape(root,geo,mat,0,0,0);m.castShadow=false;m.frustumCulled=false;return m
}
// Leaves and scraps of paper carried down the lane. They hop when the gust reaches them.
function blown(scene){
  const o=new T.Object3D(),col=new T.Color(),n=44,mat=gusty(new T.MeshLambertMaterial({side:T.DoubleSide}),'blown',v=>v.replace('#include <project_vertex>',`
    vec3 at=instanceMatrix[3].xyz;float seed=fract(at.y*91.7),speed=.55+seed*.7;
    at.x=mod(at.x+16.5+clock*speed,33.)-16.5;float g=gustAt(at.xz),e=clock*(2.2+seed*2.)+seed*40.;
    at.x+=.45*g;at.z+=.22*sin(e*.37);at.y=.022+(.03+.42*g*g*seed)*abs(sin(e));
    float s=length(instanceMatrix[0].xyz)*smoothstep(16.4,15.2,abs(at.x)),b=e*.9+seed*9.,c=(.25+1.1*g)*sin(e*1.3);
    vec3 p=vec3(position.x,0.,position.z*.72);p.xz=vec2(p.x*cos(b)-p.z*sin(b),p.x*sin(b)+p.z*cos(b));p.yz=vec2(p.z*sin(c),p.z*cos(c));
    vPW=(modelMatrix*vec4(at+p*s,1.)).xyz;vec4 mvPosition=viewMatrix*vec4(vPW,1.);gl_Position=projectionMatrix*mvPosition;`))
  const m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),repaint(mat,{key:'blown'}),n)
  for(let i=0;i<n;i++){
    // Most keep to the edges of the pitch, where they cannot be taken for anything in play.
    o.position.set(between(-16.5,16.5),random()*.01,i%6===0?between(-5.5,5.5):i%6<4?-between(6.3,8.6):between(6.4,8.2));const scrap=i%6&&i%5===0;o.scale.setScalar(scrap?.15:.075+random()*.05);o.updateMatrix()
    m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.set(scrap?0xeee6d2:pick([0xc8742a,0xa8522a,0xd99a3a,0x8a7a34])))
  }
  m.frustumCulled=false;scene.add(m);return m
}

// ---- The ground: one big picture, small stones over it, and puddles that mirror the houses and the sky.
const flat=(scene,w,h,mat,x,y,z)=>{const m=shape(scene,new T.PlaneGeometry(w,h),mat,x,y,z);m.rotation.x=-PI/2;m.castShadow=false;return m}
// What stands along the far side is looked at once from low down in the middle of the pitch, when it is there and
// whenever the hour changes, and the puddles find it again in that picture. Players are not in it. A camera that looks along the
// lane sees its ends in the water, which are not in that picture: they come from a smaller one that looks all round, one side a frame.
const EYES=[0,.6,0],ENDS=[25,-36,30] // from where it looks round; and how far off the right end, the left end and what lies behind the viewer are taken to be
class Glass{
  constructor(){
    this.rt=new T.WebGLRenderTarget(1024,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.cam=new T.PerspectiveCamera(56,2,.5,120);this.cam.position.set(0,.6,Z*K);this.cam.lookAt(0,8.4,FRONT*K)
    this.all=new T.WebGLCubeRenderTarget(384,{type:T.HalfFloatType});const e=this.eyes=new T.CubeCamera(.5,120,this.all);e.position.set(...EYES);e.coordinateSystem=T.WebGLCoordinateSystem;e.updateCoordinateSystem();e.updateMatrixWorld(true)
    this.m=new T.Matrix4();this.uniforms={tGlass:{value:this.rt.texture},uGlass:{value:this.m},tRound:{value:this.all.texture}};this.age=this.left=this.turn=0;this.hour=-1;this.busy=false;this.hidden=[]
  }
  look(r,scene,ground){
    if(this.busy)return
    const fresh=++this.age===3||this.age===40||Math.abs(night.value-this.hour)>=.02;if(fresh){this.hour=night.value;this.left=5}else if(!this.left)return
    this.busy=true;const {cam}=this,was=r.getRenderTarget(),auto=r.shadowMap.autoUpdate,off=[ground,...this.hidden].filter(m=>m.visible)
    // The players, the ball and the marks are thrown in with whatever is not part of the place.
    for(const m of scene.children)if(m.visible&&!m.userData.place&&!m.isLight&&m.renderOrder!==9)off.push(m)
    cam.updateMatrixWorld();this.m.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    for(const m of off)m.visible=false
    const draw=(cam,to,side)=>{r.setRenderTarget(to,side);r.clear();r.render(scene,cam)};r.shadowMap.autoUpdate=false;if(fresh)draw(cam,this.rt)
    // Never the one that looks down.
    const side=[0,1,4,5,2][this.turn=(this.turn+1)%5];this.left--;draw(this.eyes.children[side],this.all,side);r.setRenderTarget(was);r.shadowMap.autoUpdate=auto
    for(const m of off)m.visible=true
    this.busy=false
  }
}
const WATER=`
  float deep=(1.-texture2D(map,vMapUv).a)*2.+brushAt(vPW*1.7)*.16+(texture2D(tGrit,vMapUv*vec2(32.,17.333)/3.).r-.5)*.3,pool=smoothstep(.5,.62,deep);
  if(pool>.001){
    vec3 r=reflect(-toEye,normalize(vec3(.0035*sin(vPW.x*7.+uClock*1.6)+.002*sin(vPW.z*17.-uClock*2.3),1.,.004*sin(vPW.z*9.+uClock*1.9))));
    float t=(${(FRONT*K).toFixed(3)}-vPW.z)/min(r.z,-.05);vec4 q=uGlass*vec4(vPW+r*t,1.);vec2 g=q.xy/q.w,rim=min(g,1.-g);
    vec3 way=vPW+r*min(((r.x>0.?${ENDS[0].toFixed(1)}:${ENDS[1].toFixed(1)})-vPW.x)/r.x,((r.z>0.?${ENDS[2].toFixed(1)}:${(FRONT*K).toFixed(3)})-vPW.z)/r.z)-vec3(${EYES.map(v=>v.toFixed(2))});
    vec3 mirror=mix(textureCube(tRound,way).rgb,texture2D(tGlass,clamp(g,.004,.996)).rgb,smoothstep(.0,.06,min(rim.x,rim.y))*smoothstep(.05,.12,-r.z));
    float f=.15+.8*pow(1.-max(toEye.y,0.),2.2);
    c=mix(c,c*.2+mirror*f+uSun*.05*smoothstep(.5,.56,deep)*(1.-smoothstep(.56,.66,deep)),pool*.94);
  }`
function* ground(scene){
  const map=yield* road(),stones=yield* grit(),glass=new Glass(),mat=new T.MeshLambertMaterial({map});map.anisotropy=8
  repaint(mat,{key:'lane road',uniforms:{tGrit:{value:stones},...glass.uniforms},fragPars:'uniform sampler2D tGrit,tGlass;uniform samplerCube tRound;uniform mat4 uGlass;',
    // The tar is darker and cooler than its dust; the chalk stays white.
    albedo:'diffuseColor.rgb*=.42+1.16*texture2D(tGrit,vMapUv*vec2(32.,17.333)/3.).r;diffuseColor.rgb*=mix(vec3(.70,.72,.80),vec3(1.),smoothstep(.42,.72,diffuseColor.g));',light:WATER})
  mat.addEventListener('dispose',()=>{stones.dispose();glass.rt.dispose();glass.all.dispose()})
  const main=flat(scene,32,1664/96,mat,0,0,0);main.onBeforeRender=(r,sc)=>glass.look(r,sc,main)
  // The lane beyond the pitch and the yards behind the houses.
  const W=128,H=96,outer=flat(scene,W,H,repaint(new T.MeshLambertMaterial({color:0x776e6b}),{key:'lane yards',uniforms:{tGrit:{value:stones}},fragPars:'uniform sampler2D tGrit;',albedo:'diffuseColor.rgb*=(.42+1.16*texture2D(tGrit,vPW.xz*.21).r)*(.8+.4*texture2D(tGrit,vPW.zx*.023).r);'}),0,-.014,0)
  return {main,outer,glass}
}

// Shafts of sun in the dust, through the gaps between the roofs: soft slanting sheets, one mesh, gone at night.
function shafts(parent){
  const [dx,dy,dz]=AIR.day.dir,pos=[],uv=[],seed=[]
  for(const [x,z,w,top,k] of [[-9.4,-8.6,1.5,6.4,.9],[-7.4,-9.6,1.1,6.9,.7],[-6.2,-11.5,1.6,7,.55],[1.9,-8.9,1.3,6.6,.8],[3.7,-9.4,.8,6.2,.7],[11.2,-8.4,1.7,6.8,.8]]){
    const l=top/dy,a=[[x,top,z],[x+w,top,z],[x+w-dx*l,0,z-dz*l*.12],[x-dx*l,0,z-dz*l*.12]]
    for(const i of [0,3,1,1,3,2]){pos.push(...a[i]);uv.push(i===1||i===2?1:0,i>1?1:0);seed.push(k)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('k',new T.Float32BufferAttribute(seed,1))
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{clock,night},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:'attribute float k;varying vec3 q;void main(){q=vec3(uv,k);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 q;uniform float clock,night;void main(){
      float e=smoothstep(0.,.3,q.x)*smoothstep(1.,.7,q.x),s=.72+.28*sin(q.x*17.+q.z*40.+clock*.23)*sin(q.x*7.-clock*.17);
      gl_FragColor=vec4(vec3(1.,.8,.5)*.17*q.z*e*s*smoothstep(0.,.12,q.y)*smoothstep(1.,.35,q.y)*(1.-night),1.);}`}))
  m.castShadow=false;m.renderOrder=6;parent.add(m);return m
}

// A branch in an upper corner of the picture, 3.2 m before whatever camera looks. It drifts a little as the camera
// moves along, and draws itself up out of sight when the camera goes down low, as it does for a duel.
const CORNER=new T.Matrix4()
function* corner(parent,side,w,seed){
  const own=new Garden(parent);own.bough({x:0,y:0,z:0,w,seed});const m=(yield* own.done()).leaves;m.matrixWorldAutoUpdate=false
  m.onBeforeRender=(r,s,cam)=>{
    const h=Math.tan(cam.fov*PI/360)*3.2,k=h/1.325,p=cam.position,up=1-T.MathUtils.smoothstep(p.y,2.3,3.2)
    m.matrixWorld.copy(cam.matrixWorld).multiply(CORNER.makeScale(k,k,1).setPosition(side*(h*cam.aspect-w*.36*k)+.16*Math.sin(p.x*.4+seed),h*.86+up*2,-3.2))
  }
  return m
}

// ---- Relief. Every corner finds its colour in the painted picture of its house by where it stands on the front.
class Masonry{
  constructor(){this.list=[];this.plans=[];this.x=[4,4]}
  // A place in the picture for a front of w by h units.
  room(p){
    const w=p.w*S+8;let row=this.x[0]+w<=A?0:1;if(p.row!==undefined)row=p.row
    if(p.at===undefined){p.at=[this.x[row]+2,row?A-4:A/2-4];this.x[row]+=w}
    this.plans.push(p);return p
  }
  // tint darkens or colours, sun: 1 stands free, 0 is shaded by what stands before it (or a function of the height).
  add(geo,p,place,{tint=0xffffff,sun=1,off=p.w/2,up=0}={}){
    if(geo.index)geo=geo.toNonIndexed()
    const q=geo.attributes.position,n=geo.attributes.normal,uv=new Float32Array(q.count*2),col=new Float32Array(q.count*3),open=new Float32Array(q.count),c=new T.Color(tint)
    for(let i=0;i<q.count;i++){
      const x=q.getX(i),y=q.getY(i),z=q.getZ(i),side=n.getX(i),lid=n.getY(i),deep=Math.abs(z)
      let u=x+off-(Math.abs(side)>.6?Math.sign(side)*deep*.7:0),v=y+up-(Math.abs(lid)>.6?Math.sign(lid)*deep*.4:0)
      if(p.wrap){u=((u%(p.w-.1))+p.w-.1)%(p.w-.1)+.05;v=((v%(p.h-.1))+p.h-.1)%(p.h-.1)+.05}
      uv[2*i]=(p.at[0]+clamp(u,.03,p.w-.03)*S)/A;uv[2*i+1]=1-(p.at[1]-clamp(v,.03,p.h-.03)*S)/A
      const s=(lid<-.6?.66:1)*(z<-.02&&z>-1.4&&Math.abs(lid)<.6&&Math.abs(side)>.6?.72:1);col.set([c.r*s,c.g*s,c.b*s],i*3);open[i]=typeof sun==='function'?sun(x,y,z):sun
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setAttribute('open',new T.BufferAttribute(open,1));if(place)geo.applyMatrix4(place);this.list.push(geo)
  }
  box(p,x,y,z,w,h,d,place,how){this.add(new T.BoxGeometry(w,h,d).translate(x,y,z),p,place,how)}
  *done(parent){
    const {map,sun}=yield* fronts(this.plans),mat=repaint(new T.MeshLambertMaterial({map,vertexColors:true}),{key:'lane fronts',uniforms:{tSun:{value:sun}},vertPars:'attribute float open;varying float vOpen;',vert:'vOpen=open;',fragPars:'varying float vOpen;uniform sampler2D tSun;',...sunlit('texture2D(tSun,vMapUv).r'),
      light:BOUNCE+'c+=diffuseColor.rgb*vec3(1.5,.86,.42)*texture2D(tSun,vMapUv).g*uNight;'})
    mat.addEventListener('dispose',()=>sun.dispose())
    const m=shape(parent,mergeGeometries(this.list),mat,0,0,0);m.castShadow=m.receiveShadow=false;for(const v of this.list)v.dispose();this.list=[];return m
  }
}
const sunlit=(own='1.')=>({lit:`paintedBy(diffuseColor.rgb,vPW,inverseTransformDirection(normal,viewMatrix),toEye,min(canopy(vPW),smoothstep(.36,.62,vOpen*${own}+brushAt(vPW*1.6)*.3)))`})
// The hot road throws warm light up under balconies and along the foot of the walls.
const BOUNCE='c+=diffuseColor.rgb*vec3(.42,.21,.075)*(1.-uNight)*exp(-max(vPW.y,0.)*.24)*(.6+.8*smoothstep(.1,-.7,inverseTransformDirection(normal,viewMatrix).y));'
// Flat pieces cut from the picture of doors, windows and signs.
class Paper{
  // Drawing the prints (art) is what gives the cells their places, so that comes first.
  constructor(art){this.list=[];this.art=art}
  add([x,y,w,h],at,wide,high,turn=0,{tilt=0,sun=1,place,cut}={}){
    const g=new T.PlaneGeometry(wide,high,1,typeof sun==='function'?8:1),uv=g.attributes.uv,open=new Float32Array(uv.count)
    if(cut)w=Math.min(w,w*cut)
    for(let i=0;i<uv.count;i++){open[i]=typeof sun==='function'?sun(0,at[1]+g.attributes.position.getY(i)):sun;uv.setXY(i,(x+w*uv.getX(i))/A,1-(y+h*(1-uv.getY(i)))/A)}
    if(tilt)g.rotateX(tilt)
    g.rotateY(turn);g.translate(...at);if(place)g.applyMatrix4(place);g.setAttribute('open',new T.BufferAttribute(open,1));this.list.push(g)
  }
  done(parent){
    const {map,glow}=this.art,mat=new T.MeshLambertMaterial({map,emissiveMap:glow,emissive:0xffffff,emissiveIntensity:0,side:T.DoubleSide,alphaTest:.45});mat.alphaToCoverage=true
    repaint(mat,{key:'lane prints',vertPars:'attribute float open;varying float vOpen;',vert:'vOpen=open;',fragPars:'varying float vOpen;',...sunlit(),light:BOUNCE});mat.addEventListener('dispose',()=>glow.dispose())
    const m=shape(parent,mergeGeometries(this.list),mat,0,0,0);m.castShadow=m.receiveShadow=false;for(const g of this.list)g.dispose();return m
  }
}
// One bay of a wall with an opening in it, .3 deep, its face at z=0. The opening may have a round head.
function bay(x0,x1,y0,y1,o){
  const s=new T.Shape([[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(v=>new T.Vector2(...v))),q=new T.Path(),r=o.w/2
  q.moveTo(o.x-r,o.y);q.lineTo(o.x+r,o.y);q.lineTo(o.x+r,o.y+o.h);if(o.arch)q.absarc(o.x,o.y+o.h,r,0,PI);else q.lineTo(o.x-r,o.y+o.h);q.closePath();s.holes.push(q)
  return new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false,curveSegments:7}).translate(0,0,-.3)
}
// The raised moulding round an arch.
function brow(x,y,r,wide,deep){
  const s=new T.Shape();s.moveTo(r+wide,0);s.absarc(0,0,r+wide,0,PI);s.lineTo(-r,0);s.absarc(0,0,r,PI,0,true);s.closePath()
  return new T.ExtrudeGeometry(s,{depth:deep,bevelEnabled:false,curveSegments:9}).translate(x,y,0)
}

// ---- Houses.
const G=2.72,F=2.3,iron=0x33343c,washing=[0xd2503a,0xf0e6cc,0x2f7f9a,0xe8b03a,0x8a4f8a,0x4f9a6a,0xe58a9a]
// A thin rod without ends: half the triangles of a line().
const rods={},UP=new T.Vector3(0,1,0)
function rod(g,c,a,b,r=.012,n=4){
  const from=new T.Vector3(...a),d=new T.Vector3(...b).sub(from),l=d.length(),m=shape(g,rods[n]||=new T.CylinderGeometry(1,1,1,n,1,true),c,a[0]+d.x/2,a[1]+d.y/2,a[2]+d.z/2)
  m.scale.set(r,l,r);m.quaternion.setFromUnitVectors(UP,d.divideScalar(l));return m
}
// What is in and on a front, in units from its lower left corner. The painter, the shade and the relief all read it.
function plan({w,floors,wall,trim,dado,bays,arch,shops,balconies=[],ac=[],brick=0,off=0,crown=.84,...more}){
  const H=G+floors*F,p={w,h:H+crown,H,wall,trim,dado,brick,floors,open:[],ledge:[],pier:[],balcony:[],awning:[],board:[],pipe:[.12,w-.12],ac:ac.map(([f,u])=>[w/2+u*w/2,G+f*F+.34]),lamp:[],...more}
  let u=0
  for(const shop of shops){
    const a=w*shop.share,x=u+a/2,[kind,sign,room]=shop.is,door=kind==='door',o={x,y:.02,w:door?1.05:a-.42,h:door?(arch?1.55:2):arch?1.5:1.86,arch,kind,sign,room,x0:u,x1:u+a,y0:0,y1:G,share:a};u+=a
    o.top=o.y+o.h+(arch?o.w/2:0);p.open.push(o)
    if(sign&&!door)p.board.push({x,y:2.33,w:a-.14,h:.58,lamps:[-.28,.28]})
    if(shop.awning){o.awning=shop.awning;p.awning.push({x0:x-a*.48,x1:x+a*.48,y:2.08,d:1.06,drop:.44})}
  }
  const bw=w/bays
  for(let f=0;f<floors;f++){
    const y=G+f*F;p.ledge.push({x0:0,x1:w,y0:y-.05,y1:y+.09,d:.13,teeth:arch&&f===0})
    for(let i=0;i<bays;i++){
      const x=(i+.5)*bw,out=balconies.find(b=>b[0]===f&&i>=b[1]&&i<=b[2]),tall=!!out,o={x,w:Math.min(bw-.36,tall?.92:.86),h:tall?(arch?1.3:1.78):arch?.84:1.2,y:y+(tall?.1:.6),arch,kind:'window',tall,x0:i*bw,x1:(i+1)*bw,y0:y,y1:y+F}
      o.top=o.y+o.h+(arch?o.w/2:0);o.pic=arch?'arch'+(i*3+f+off)%4:tall&&(i+f)%2?'door'+(1+(i+f+off)%3):'win'+(i*3+f*5+off)%6;o.leaf=(i*2+f+off)%4;p.open.push(o)
      if(!arch)p.ledge.push({x0:x-o.w/2-.15,x1:x+o.w/2+.15,y0:o.top+.08,y1:o.top+.16,d:.38})
      if(!tall)p.ledge.push({x0:x-o.w/2-.11,x1:x+o.w/2+.11,y0:o.y-.1,y1:o.y,d:.2})
    }
    for(const [,a,b,kind] of balconies.filter(q=>q[0]===f)){
      const x0=a*bw+.1,x1=(b+1)*bw-.1,wash=[];for(let k=0;k<(x1-x0)/.46-1;k++)if(random()<.5)wash.push([x0+.32+k*.46,between(.28,.4),between(.5,.74)])
      p.balcony.push({x0,x1,y:y+.11,d:.86,kind,wash,f,n:(b-a+1)*2})
    }
  }
  if(arch)for(let i=0;i<=bays;i++)p.pier.push({x0:clamp(i*bw-.11,0,w-.22),x1:clamp(i*bw+.11,.22,w),y0:.4,y1:H-.1,d:.07})
  p.ledge.push({x0:0,x1:w,y0:H-.03,y1:H+.13,d:.24,teeth:1},{x0:0,x1:w,y0:H+.67,y1:H+.76,d:.12})
  p.peel=[];for(let i=0;i<w*.85;i++)p.peel.push([between(.3,w-.3),pick([between(.2,1),between(1.6,H),between(G-.4,G+.6),H*random()]),between(.16,.52),between(.12,.36)])
  return p
}
function grille(q,paper,at,turn,b,lace){
  // A balcony rail: cast iron like lace between two bars, and the two short sides.
  const {x0,x1,y,d}=b,h=.82,n=Math.max(1,Math.round((x1-x0)/1.1));for(const v of [.02,h])rod(q,iron,[x0,y+v,d],[x1,y+v,d],v===h?.028:.016,5)
  for(let i=0;i<n;i++)paper.add(cells['lace'+lace],at(x0+(i+.5)*(x1-x0)/n,y+h/2,d-.004),(x1-x0)/n,h,turn)
  for(const x of [x0,x1]){rod(q,iron,[x,y+h,d],[x,y+h,0],.028);paper.add(cells['lace'+lace],at(x,y+h/2,d/2),d,h,turn+PI/2,{cut:.75});rod(q,iron,[x,y,d],[x,y+h+.04,d],.026)}
}
const pots=(q,green,at,x,y,z,n,seed)=>{for(let i=0;i<n;i++){const u=x+i*.32;tube(q,pick([0xb8603a,0xa04f34,0x2f7f8a,0xd8a03a]),u,y+.1,z,.12,.085,.2,8);const [a,b,c]=at(u,y+.2,z);green.bush({x:a*K,y:b*K,z:c*K,r:.2,h:.42+random()*.2,bloom:i%2?pick(['#e8467c','#ffffff','#f0a02c']):undefined,seed:seed+i,face:[0,9]})}}
function cooler(q,x,y){box(q,0xe0d8c6,x,y,.17,.62,.42,.32);tube(q,0x3f4448,x-.09,y,.335,.16,.16,.02,12).rotation.x=PI/2;tube(q,0x8a8a84,x-.09,y,.345,.05,.05,.02,8).rotation.x=PI/2;for(let i=0;i<4;i++)box(q,0xa8a294,x+.21,y-.12+i*.08,.335,.12,.03,.02);for(const s of [-1,1])rod(q,0x4f5254,[x+s*.24,y-.24,0],[x+s*.24,y-.24,.34],.018);rod(q,0x2b2b30,[x+.3,y,.1],[x+.44,y+.5,.02],.016)}
function tank(q,x,y,z){for(const s of [-1,1])box(q,0x9a8a74,x+s*.36,y+.12,z,.16,.24,.9);tube(q,0x23262e,x,y+.8,z,.5,.53,1.12,14);for(const v of [.5,.8,1.1])tube(q,0x343843,x,y+v,z,.545,.545,.04,14);tube(q,0x23262e,x,y+1.42,z,.18,.48,.14,14)}
function pigeon(q,x,y,z,c=0x8f959c){oval(q,c,x,y+.09,z,.13,.075,.07,1);oval(q,0x4f5f70,x+.11,y+.17,z,.05,.055,.045,1);line(q,0x4b5058,[x-.08,y+.08,z],[x-.23,y+.05,z],.045,.02,4)}
function cat(q,x,y,z,c=0xe09a4a){oval(q,c,x,y+.13,z,.09,.14,.11,1);oval(q,0xf3e6cc,x,y+.11,z+.05,.05,.1,.07,1);oval(q,c,x,y+.3,z+.03,.085,.075,.075,1);for(const s of [-1,1]){tube(q,c,x+s*.05,y+.38,z+.02,.003,.032,.07,4);oval(q,0x2a2220,x+s*.032,y+.31,z+.1,.012,.012,.008,0)}rod(q,c,[x-.05,y+.04,z-.08],[x-.22,y-.14,z-.02],.022,5)}
// Jars, packets, sacks and fruit on and before a counter.
function wares(q,c,hw,room){
  const cw=hw*.62,cx=c-hw*.14;box(q,0x8a5a34,cx,.55,-.32,cw,.62,.34);box(q,0xc08a54,cx,.88,-.3,cw+.06,.05,.44)
  for(let k=0;k<cw/.2;k++){const v=cx-cw/2+.12+k*.2;if(k%3<2){tube(q,pick([0xf0dca0,0xe6b84a,0xd8e4d8,0xd8904a]),v,1.0,-.28,.066,.066,.19,8);tube(q,pick([0xc8432f,0x2f6f9a,0xe8b03a]),v,1.11,-.28,.071,.071,.035,8)}else box(q,pick(washing),v,.97,-.3,.13,.13,.16)}
  for(let k=0;k<hw/.27-1;k++)for(let j=0;j<3;j++)hang(box(q,pick([0xe0452f,0xf0c23a,0x3f8f9a,0xf0e6cc,0xe87a2b,0xb8427a]),c-hw/2+.24+k*.27,1.78-j*.13-(k%2)*.05,-.1+between(-.03,.03),.12,.11,.02),{top:1.9,k:.08})
  tube(q,0x9b938a,c,2,-.12,.1,.1,hw,10).rotation.z=PI/2
  if(room==='roomStore')for(let i=0;i<4;i++){const x=c-hw*.36+i*.36;tube(q,pick([0xd8c49a,0xc8ae80]),x,.6,.24,.17,.19,.4,9);oval(q,[0xc8322a,0xe8b03a,0xf0e6d0,0x6f8a3a][i],x,.81,.24,.155,.07,.155,1)}
}
function* town(g,green){
  const wall=new Masonry(),paper=new Paper(yield* prints())
  const bare=wall.room({w:4.5,h:3,row:1,at:[1590,A-4],wrap:1,paint:plain}),clay=wall.room({w:4.5,h:3,row:1,at:[1590,A-4-3.1*S],wrap:1,paint:brickwork}),mural=wall.room({w:4.6,h:1.75,row:1,at:[1590,A-4-6.2*S],paint:yardWall})
  function house({x,z=FRONT,turn=0,deep=2.3,roof=1,lace=0,...spec}){
    const p=wall.room(plan(spec)),{w,H,trim,floors}=p,q=group(g,x,0,z);q.rotation.y=turn;const half=group(q,-w/2),m=new T.Matrix4().makeRotationY(turn).setPosition(x,0,z).multiply(new T.Matrix4().makeTranslation(-w/2,0,0)),co=Math.cos(turn),si=Math.sin(turn)
    const at=(u,y,v)=>[x+(u-w/2)*co+v*si,y,z-(u-w/2)*si+v*co],here={off:0},put=(...a)=>wall.box(p,...a,m,here),picture=(name,u,y,v,a,b,t=0,how)=>paper.add(cells[name],at(u,y,v),a,b,turn+t,how)
    put(w/2,G+(H-G)/2,-.3-deep/2,w,H-G,deep);put(w/2,G/2,-1.2-(deep-.9)/2,w,G,deep-.9)
    // A plinth to sit on, with a worn edge.
    wall.box(bare,w/2,.2,.17,w,.4,.36,m,{tint:0xb8a48c})
    for(const o of p.open){
      wall.add(bay(o.x0,o.x1,o.y0,o.y1,o),p,m,here);const {x:c,w:hw,h:hh,kind}=o
      if(o.arch)wall.add(brow(c,o.y+hh,hw/2,.13,.08),p,m,here)
      if(kind==='window'){
        picture(o.pic,c,(o.y+o.top)/2,-.21,hw+.08,o.top-o.y+.06)
        // Shutters stand open at any angle, one or both.
        if(!o.arch||o.tall||o.leaf%2)for(const s of [-1,1]){if(random()<.14)continue;const a=between(.3,1.25),l=hw*.48,h=hh*.98,X0=c+s*(hw/2+.02);picture('leaf'+(floors+o.leaf>>1)%4,X0+s*Math.cos(a)*l/2,o.y+hh/2,.04+Math.sin(a)*l/2,l,h,-s*a)}
        if(!o.tall&&(o.leaf===1||o.leaf===2))pots(half,green,at,c-.2,o.y,.1,2,Math.round(o.x*9+o.y*7+x*5));continue
      }
      if(kind==='door'){picture(o.sign||'door1',c,.02+(o.arch?1.05:1),-.24,1.1,o.arch?2.1:2);for(let k=0;k<2;k++)wall.box(bare,c,.05+.09*(2-k),.42+k*.2,1.2,.1+.18*(2-k)-.1,.22,m,{tint:0xc8b496});continue}
      if(kind==='shut'){picture(o.room||'shut1',c,1.02,-.15,hw,hh+(o.arch?hw/2:0)+.04);box(half,0x5b5f60,c,.1,-.11,hw,.06,.06);for(const s of [-.2,.2])box(half,0xd0a83e,c+s*hw,.16,-.08,.07,.1,.05)}
      else{
        // A real room: floor, sides, shelves at the back, a counter with jars, and packets on strings.
        picture(o.room,c,1.3,-1.16,hw+.3,2.3);const dim={tint:0xa88a6a,sun:0};for(const s of [-1,1])wall.box(bare,c+s*(hw/2+.08),1.2,-.74,.14,2.4,.88,m,dim)
        wall.box(bare,c,.12,-.7,hw,.26,1,m,dim);wall.box(bare,c,2.3,-.74,hw+.1,.06,.9,m,{tint:0x6a5040,sun:0});wares(half,c,hw,o.room)
        if(kind==='half')picture('shut1',c+hw*.24,1.45,-.13,hw*.5,.9)
      }
      const b=o.share;if(o.sign){box(half,0x4a3228,c,2.33,.09,b-.14,.58,.1);picture(o.sign,c,2.33,.146,b-.18,.54)
        // The lamps over the sign on their bent arms.
        for(const s of [-.28,.28]){line(half,0x3c3e40,[c+s*b,2.66,.05],[c+s*b,2.78,.42],.014,.014,4);tube(half,0x2f6f6a,c+s*b,2.74,.44,.03,.1,.09,8)}}
      if(o.awning){const [a1,b1]=o.awning,s=group(half,c,1.86,.6);s.rotation.x=.42;const n=Math.round(b/.3)|1;for(let k=0;k<n;k++){const cl=k%2?b1:a1,u=(k-(n-1)/2)*b/n*.96;box(s,cl,u,0,0,b/n*.96,.025,1.05);hang(box(s,cl,u,-.08,.52,b/n*.92,.17,.02),{k:.6})}for(const k of [-1,1])line(half,0x6d5a4a,[c+k*b*.44,1.0,.02],[c+k*b*.44,1.68,1.04],.018,.018,5)}
    }
    for(const l of p.ledge)put((l.x0+l.x1)/2,(l.y0+l.y1)/2,l.d/2,l.x1-l.x0,l.y1-l.y0,l.d)
    for(const l of p.pier){put((l.x0+l.x1)/2,(l.y0+l.y1)/2,l.d/2,l.x1-l.x0,l.y1-l.y0,l.d);for(const v of [.5,H-.32])put((l.x0+l.x1)/2,v,.07,.3,.16,.14)}
    for(const b of p.balcony){
      const mid=(b.x0+b.x1)/2,wide=b.x1-b.x0;wall.box(bare,mid,b.y-.05,b.d/2,wide+.1,.1,b.d+.06,m,{tint:trim})
      for(let k=0;k<=b.n;k++){const v=b.x0+.08+k*(wide-.16)/b.n;wall.box(bare,v,b.y-.2,.16,.09,.22,.32,m,{tint:trim});wall.box(bare,v,b.y-.13,.44,.07,.1,.3,m,{tint:trim})}
      grille(half,paper,at,turn,b,lace);for(const [v,a,h] of b.wash)hang(box(half,pick(washing),v,b.y+.8-h/2,b.d+.03,a,h,.015),{k:.17})
      pots(half,green,at,b.x1-.55,b.y,b.d-.2,2,Math.round(b.x1*13+x*3));if(b.f<floors-1||b.kind)for(const s of [b.x0,b.x1])rod(half,0x3f4a4a,[s,b.y+.8,b.d],[s,b.y+F-.1,b.d],.024,5)
    }
    for(const [u,y] of p.ac)cooler(half,u,y)
    // Rain pipes, a row of meters and the wires that feed them.
    for(const u of p.pipe){rod(half,0x7a6a58,[u,.2,.07],[u,H,.07],.045,6);for(let y=.7;y<H;y+=1.15)tube(half,0x4d4540,u,y,.07,.06,.06,.06,6)}
    for(let k=0;k<3;k++)box(half,0x4f5a5e,w-.42-k*.2,1.7,.03,.15,.22,.1)
    // The parapet with its posts, and what stands on a roof.
    const n=Math.round(w/.42);for(let k=0;k<=n;k++)put(clamp(k*w/n,.07,w-.07),H+.4,.02,k%4?.09:.2,.56,k%4?.09:.18)
    for(const s of [0,w])wall.box(bare,s,H+.35,-deep/2,.1,.6,deep,m,{tint:p.wall});if(p.crest)p.crest(put,m,p,wall,at)
    if(!roof)return at
    tank(half,w*.24,H,-1.5);wall.box(bare,w*.74,H+.95,-1.6,1.5,1.9,1.3,m,{tint:p.wall});wall.box(bare,w*.74,H+1.94,-1.6,1.7,.1,1.5,m,{tint:trim});picture('door2',w*.74,H+.85,-.94,.7,1.5)
    for(const s of [.14,.86])rod(half,0x6a5c4c,[s*w,H+.1,-.6],[s*w,H+1.6,-.6],.022);rod(half,0x2b2b2b,[.14*w,H+1.52,-.6],[.86*w,H+1.46,-.6],.008)
    for(let k=0;k<w/.6-1;k++)if(random()<.7)hang(box(half,pick(washing),w*.18+k*.52,H+1.12,-.6,.4,.7,.015),{top:H+1.45,k:.2})
    rod(half,0x8d9294,[w*.92,H,-1],[w*.92,H+2.4,-1],.02);for(let k=0;k<4;k++)rod(half,0x8d9294,[w*.92-.3+k*.05,H+2.3-k*.14,-1],[w*.92+.3-k*.05,H+2.3-k*.14,-1],.01)
    for(let k=0;k<3;k++)pigeon(half,between(.1,.9)*w,H+.77,.02,pick([0x8f959c,0xe6dcc8,0x6f7a8c]))
    return at
  }
  const own=(share,is,awning)=>({share,is,awning})
  house({x:-18.9,w:4.8,floors:1,wall:'#c9785f',trim:'#f3dfbe',dado:'#6a3440',bays:3,shops:[own(.4,['open','books','roomBooks'],[0x2f7f8a,0xf3e2c0]),own(.36,['shut','cycle','shut2']),own(.24,['door','door2'])],balconies:[[0,0,1]],off:5});yield
  house({x:-13.6,w:5,floors:2,wall:'#dda343',trim:'#fbeecb',dado:'#7a3a2c',bays:3,shops:[own(.36,['shut','salon']),own(.4,['open','tailor','roomTailor'],[0xc8402f,0xf6e6c4]),own(.24,['door','stairs'])],balconies:[[0,1,2,1],[1,0,1]],ac:[[1,.72]],off:0});yield
  const tea=house({x:-8.85,w:4.4,floors:1,wall:'#4f9f9c',trim:'#f4ecd2',dado:'#24555e',bays:3,lace:1,shops:[own(.76,['open','tea','roomTea']),own(.24,['door','door1'])],balconies:[[0,0,2]],off:2});yield
  // The old family house, rose and cream, with a crest over the middle of its roof.
  const crest=(put,m,p,w)=>{const c=p.w/2,H=p.H;w.box(p,c,H+.98,-.02,2.5,.5,.2,m,{off:0,up:-1.1});w.add(new T.CylinderGeometry(.85,.85,.2,22,1,false,-PI/2,PI).rotateX(-PI/2).translate(c,H+1.2,-.02),p,m,{off:0,up:-1.1});for(const s of [-1,1])w.box(p,c+s*1.42,H+.95,-.02,.34,.62,.3,m,{off:0,up:-1})}
  const old=house({x:-.5,w:6.2,floors:1,wall:'#d06a62',trim:'#f8ecd0',dado:'',bays:5,arch:true,shops:[own(.2,['shut','','shut2']),own(.2,['open','books','roomBooks']),own(.2,['door','door1']),own(.2,['door','door3']),own(.2,['shut','','shut1'])],balconies:[[0,1,3,1]],off:1,rose:[[.62,G+F-.42,.2],[5.58,G+F-.42,.2]],crest});yield
  const store=house({x:9.75,w:5,floors:2,wall:'#e8cf8f',trim:'#fdf3d6',dado:'#2f6a5a',bays:3,lace:1,shops:[own(.58,['open','store','roomStore'],[0xe8a02c,0xfaf0d8]),own(.42,['half','bread','roomBread'],[0xc8402f,0xfaf0d8])],balconies:[[0,0,1],[1,1,2,1]],ac:[[0,.72]],off:3});yield
  house({x:15.3,w:3.8,floors:3,wall:'#c9745a',brick:1,trim:'#ecd8b0',bays:2,shops:[own(.66,['open','pharmacy','roomPharmacy']),own(.34,['door','stairs'])],balconies:[[0,0,0],[1,1,1]],ac:[[1,-.5]],off:4});yield
  // Behind the right-hand goal the lane ends at a row of shops; to the left it runs on.
  house({x:18.3,z:.6,turn:-PI/2,w:7.4,floors:2,wall:'#6f9fc0',trim:'#f6ecd4',dado:'#2f4a7a',bays:5,shops:[own(.26,['half','cycle','roomBooks']),own(.18,['door','stairs']),own(.3,['shut','','shut2'],[0xe8a02c,0xf6e6c4]),own(.26,['open','bread','roomBread'])],balconies:[[0,1,2],[1,3,4,1]],ac:[[0,.55]],off:2});yield
  // Plainer houses with painted fronts: the second row and both ends.
  const fars=[0xdfae6a,0x7fa8b0,0xd08a78,0xc4b48a],mass=(x,z,turn,w,h,i,deep=5,sun=1)=>{
    const place=new T.Matrix4().makeRotationY(turn).setPosition(x,0,z),k=Math.min(1,h/11.5),[a,b,,d]=cells['far'+i],u=Math.min(1,w/7.4)
    wall.box(bare,0,h/2,-deep/2,w,h,deep,place,{tint:fars[i],sun});wall.box(bare,0,h+.2,-.1,w+.14,.5,.18,place,{tint:0xf0e2c4,sun})
    paper.add([a,b,510*u,d*k],[0,h/2,.02],w,h,0,{place,sun});for(const s of [-1,1])paper.add([a,b,340,d*k],[s*(w/2+.02),h/2,-deep/2],deep,h,s*PI/2,{place,sun})
    const q=group(g,x,0,z);q.rotation.y=turn;tank(q,w*.2,h,-1.6)
  }
  mass(-13,-15,0,6,8.4,2);yield;mass(1.8,-17.6,0,4.4,7.2,1);yield;mass(11.6,-16,0,5,8.8,0);yield;mass(17.2,-14.8,0,5.4,8.2,3);yield;mass(24,-9.35,0,6.6,8,1);yield;mass(31,-9.35,0,6.8,10,2);yield;mass(8.2,-22,0,4.4,5.4,2);yield
  mass(18.3,8.3,-PI/2,6.8,7.4,0);yield;mass(18.3,15.3,-PI/2,6.8,6.4,1);yield;mass(-25.4,-9.35,0,7,9.4,0);yield;mass(-33,-9.1,0,6.6,6.6,2);yield;mass(-38,-1.6,PI/2,8,6.8,3);yield;mass(-38.4,6.4,PI/2,8,9.6,1);yield;mass(-21.4,11,PI,6,6,1);yield;mass(-28.6,10.8,PI,7,8,3);yield
  // Roofs in the haze, so that something lies beyond every gap.
  for(let i=0;i<34;i++){const h=3+noise(i*.7,3)*2+random()*3;wall.box(bare,-56+i*3.5,h/2,-44-random()*6,3.7,h,4,undefined,{tint:pick([0xc8a884,0x9ab0b4,0xd8a890,0xb8a898])})}
  gali(g,wall,paper,bare,clay,fars);yield;yard(g,wall,paper,green,mural,clay,bare);yield
  return {wall,paper,tea,old,store}
}
// The side lane that runs away between the tea house and the old house: in shade, crossed by bars of sun, to the
// old gateway at its end, and behind that the dome of the mosque.
const LANE={x:-5.1,z:FRONT,turn:.2}
const inLane=(u,d)=>[LANE.x+u*Math.cos(LANE.turn)-d*Math.sin(LANE.turn),LANE.z-u*Math.sin(LANE.turn)-d*Math.cos(LANE.turn)]
function gali(g,wall,paper,bare,clay,fars){
  const place=new T.Matrix4().makeRotationY(LANE.turn).setPosition(LANE.x,0,LANE.z),q=group(g,LANE.x,0,LANE.z);q.rotation.y=LANE.turn
  const bars=d=>d>5.4&&d<6.7||d>10.2&&d<11||d>13.4
  for(let d=.2;d<21;d+=.4)wall.box(clay,0,.03,-d-.2,3.4,.05,.4,place,{tint:0xe0c0a0,sun:bars(d)?1:0,up:d})
  for(const [s,d0,d1,h,i,lit] of [[-1,2.3,6.4,6.2,2,9],[-1,6.4,11,7.6,1,9],[-1,11,16.4,5.6,0,9],[1,2.3,7,6.6,3,4.4],[1,7,11.6,5.2,2,2.9],[1,11.6,16.4,6.8,1,2.2]]){
    const l=d1-d0,mid=-(d0+d1)/2,sun=(x,y)=>y>lit?1:0,[a,b,,c]=cells['far'+i]
    wall.box(bare,s*1.9,h/2,mid,.76,h,l,place,{tint:fars[i],sun});paper.add([a,b,510*Math.min(1,l/7.4),c*h/11.5],[s*1.5,h/2,mid],l,h,-s*PI/2,{place,sun})
    wall.box(bare,s*1.44,h+.06,mid,.3,.14,l,place,{tint:0xf0e0c0,sun:s>0?1:.0})
    // Doors, an awning, a balcony and boards that hang out over the lane.
    paper.add(cells[['stairs','door1','door2','door3'][i]],[s*1.47,1,mid+l*.2],.9,2,-s*PI/2,{place,sun:0});paper.add(cells[['shut1','roomStore','shut2','roomTea'][i]],[s*1.47,1,mid-l*.18],1.5,1.7,-s*PI/2,{place,sun:0})
    const by=2.9+i*.2;wall.box(bare,s*1.16,by,mid,.68,.1,l*.5,place,{tint:0xe8d4b0,sun:0});paper.add(cells.lace0,[s*.83,by+.42,mid],l*.5,.75,PI/2,{place,sun:0});for(let k=0;k<4;k++)if(random()<.8)hang(box(q,pick(washing),s*.82,by+.42,mid-l*.18+k*l*.12,.015,.6,.34),{k:.17})
    paper.add(cells[['cycle','bread','salon','pharmacy'][i]],[s*.98,2.35,-d0-.5],.95,.42,0,{place,sun:0});box(q,0x3b2a26,s*.98,2.35,-d0-.52,1,.47,.02)
  }
  // Cables and washing from side to side, one behind the other.
  for(let i=0;i<7;i++){const d=2.6+i*1.9,y=4+random()*1.2;rod(q,0x23242c,[-1.5,y,-d],[1.5,y+between(-.5,.5),-d-.4],.012,3);if(i%2)for(let k=0;k<5;k++)hang(box(q,pick(washing),-1+k*.5,y-.34,-d-.2,.4,between(.5,.72),.015),{k:.2})}
  // The gateway: a pointed arch between two piers, a row of leaves for a crest, and two small pavilions.
  const D=17.6,face={tint:0xe0a87c},cream={tint:0xf6e2bc},s=new T.Shape([[-2.2,0],[2.2,0],[2.2,4.4],[-2.2,4.4]].map(v=>new T.Vector2(...v))),hole=new T.Path();hole.moveTo(-.85,0);hole.lineTo(.85,0);hole.lineTo(.85,1.9);hole.quadraticCurveTo(.8,2.7,0,3.15);hole.quadraticCurveTo(-.8,2.7,-.85,1.9);hole.closePath();s.holes.push(hole)
  wall.add(new T.ExtrudeGeometry(s,{depth:.9,bevelEnabled:false,curveSegments:6}).translate(0,0,-D),bare,place,face)
  for(const u of [-1.75,1.75]){wall.box(bare,u,2.5,-D+1,.7,5,.5,place,cream);const c=group(q,u,5,-D+.95);for(const a of [-1,1])for(const b of [-1,1])tube(c,0xf2dcb4,a*.24,.32,b*.2,.05,.06,.64,6);box(c,0xf2dcb4,0,.68,0,.78,.08,.66);oval(c,0x5f9a98,0,.74,0,.34,.36,.3,1);line(c,0xe8bc4a,[0,1.05,0],[0,1.4,0],.03,.008,5);for(const v of [1.2,2.5,3.7])wall.box(bare,u,v,-D+1.27,.42,.9,.04,place,{tint:0xc88a62})}
  wall.box(bare,0,4.5,-D+.95,4.7,.22,.5,place,cream);for(let i=0;i<9;i++){wall.box(bare,-1.24+i*.31,4.78,-D+.9,.22,.36,.16,place,cream);wall.box(bare,-1.24+i*.31,5,-D+.9,.11,.12,.14,place,cream)}
  // Beyond it a sunny court, and the mosque.
  wall.box(bare,0,1.6,-D-5,6,3.2,.3,place,{tint:0xf6d9a0});const w=0xf6ecd8,c=0x4f9aa0,m=group(g,...((a)=>[a[0],0,a[1]])(inLane(.35,25)));m.scale.setScalar(1.25)
  tube(m,w,0,4.2,0,1.9,2,1.5,24);tube(m,c,0,4.98,0,2.06,2.06,.12,24);oval(m,c,0,5.6,0,1.98,2.1,1.98,3);line(m,c,[0,7.3,0],[0,8.1,0],.42,.03,10);line(m,0xf0c24a,[0,7.9,0],[0,8.9,0],.05,.015,5);oval(m,0xf0c24a,0,8.3,0,.12,.12,.12,1)
  for(let i=0;i<10;i++){const a=i*TAU/10;box(m,0x2f5560,Math.sin(a)*1.93,4.2,Math.cos(a)*1.93,.4,.8,.12).rotation.y=a}
  for(const u of [-3.6,3.6]){tube(m,w,u,3.8,0,.42,.56,7.6,12);for(const y of [3.4,5.4,7.2]){tube(m,c,u,y,0,.66,.52,.18,12);tube(m,w,u,y+.18,0,.62,.62,.18,12)}tube(m,w,u,7.9,0,.32,.38,1,10);oval(m,c,u,8.6,0,.43,.56,.43,2);line(m,0xf0c24a,[u,9,0],[u,9.6,0],.03,.01,5)}
}
const WALL=1.75
function yard(g,wall,paper,green,mural,clay,bare){
  // A low wall with a painted tiger and a gate, trees leaning over it, and the sky.
  const x0=2.6,z=-9.3,at=new T.Matrix4().makeTranslation(x0,0,z);wall.box(mural,1.52,WALL/2,-.12,3.04,WALL,.24,at,{off:0});wall.box(mural,4.42,WALL/2,-.12,.36,WALL,.24,at,{off:0})
  wall.box(bare,1.52,WALL+.05,-.12,3.1,.12,.36,at,{tint:0xe6d4b0});wall.box(bare,1.52,.12,.12,3.04,.24,.3,at,{tint:0xb09c80})
  for(const x of [3.12,4.3]){wall.box(bare,x,1.05,-.1,.34,2.1,.38,at,{tint:0xf0dcb0});wall.box(bare,x,2.15,-.1,.46,.12,.5,at,{tint:0xfaecc8});oval(g,0xf4e2ba,x0+x,2.33,z-.1,.14,.17,.14,1)}
  for(let i=0;i<7;i++){const x=x0+3.36+i*.125;rod(g,0x2f6a72,[x,.1,z-.2],[x,1.72+.16*Math.sin(i/6*PI),z-.2],.018);line(g,0xe8bc4a,[x,1.72+.16*Math.sin(i/6*PI),z-.2],[x,1.84+.16*Math.sin(i/6*PI),z-.2],.03,.003,4)}for(const y of [.2,.95,1.62])rod(g,0x2f6a72,[x0+3.3,y,z-.2],[x0+4.14,y,z-.2],.022)
  // The krishnachura in flower, bananas and a wild creeper on the wall.
  green.tree({x:5.6*K,z:-11*K,height:8.6,spread:4.3,kind:'krishnachura',seed:3,lean:[-.8,.9],face:[0,10]})
  green.tree({x:3*K,z:-11.2*K,height:4.4,spread:2.1,kind:'banana',seed:5});green.tree({x:3.9*K,z:-12.6*K,height:3.8,spread:1.8,kind:'banana',seed:9})
  green.climber({x:5.1*K,y:2.2*K,z:-9.18*K,w:1.5,h:1.4,bloom:'#d84a8a',seed:4});green.climber({x:2.8*K,y:1.85*K,z:-9.16*K,w:.8,h:.4,seed:8})
  wall.box(clay,2.2,1.1,-3.4,4.6,2.2,.3,at,{tint:0xd8b090,sun:0})
}
function wires(g){
  // Concrete poles, boxes and the famous tangle.
  const xs=[-18.6,-11.05,-6.72,7.05,13,20.5],z=-8.25
  for(const x of xs){tube(g,0x9a8c7c,x,3.7,z,.085,.14,7.4,8);for(const y of [5.5,6.6]){box(g,0x5a4a42,x,y,z,1.3,.09,.1);for(const s of [-.5,0,.5])tube(g,0xf0e6d0,x+s,y+.12,z,.035,.045,.15,6)}
    box(g,0x3f5a5e,x,2.5,z+.16,.3,.42,.16);for(let i=0;i<6;i++)tube(g,0x2a2c34,x,3.6+i*.13,z,.15+random()*.05,.15+random()*.05,.04,8);for(let i=0;i<4;i++){const a=random()*TAU;const c=shape(g,new T.TorusGeometry(.16+random()*.12,.012,3,12),0x23242c,x+Math.cos(a)*.1,3.5+random()*.8,z+.16);c.rotation.set(random(),random(),0)}}
  tube(g,0x7a8a84,7.05,5,z+.32,.28,.28,.8,12);for(let i=0;i<8;i++)box(g,0x5f6f6a,7.05+Math.cos(i*.785)*.3,5,z+.32+Math.sin(i*.785)*.3,.05,.6,.05)
  const wire=(a,b,drop,r=.012,n=10)=>{let last=a;for(let i=1;i<=n;i++){const t=i/n,p=a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*t*(1-t)*drop:0));rod(g,0x20222a,last,p,r,3);last=p}}
  for(let i=0;i<5;i++){
    for(const s of [-.5,0,.5])wire([xs[i]+s,6.75,z],[xs[i+1]+s,6.75,z],.4+random()*.3,.014,16);for(let k=0;k<4;k++)wire([xs[i],3.72+k*.2,z+.1],[xs[i+1],3.7+k*.2+random()*.2,z+.1],.12+random()*.5,.008+random()*.01,16)
  }
  for(const [x,to] of [[-11.05,[[-13,4.6,FRONT],[-9,4.5,FRONT],[-12,2.9,FRONT],[-16,4.2,FRONT]]],[-6.72,[[-8,4.6,FRONT],[-3.3,4.8,FRONT],[-1,4.9,FRONT],[...inLane(1.4,7)].toSpliced(1,0,4.6)]],[7.05,[[8,4.6,FRONT],[10.6,4.4,FRONT],[2.4,4.8,FRONT],[4.6,3.8,-15]]],[13,[[14.6,4.6,FRONT],[11.4,4.9,FRONT],[17,4.9,FRONT]]]])for(const b of to)for(let k=0;k<2;k++)wire([x,4.1+random()*.5,z],[b[0]+k*.2,b[1]-k*.16,b[2]],.15+random()*.25,.009,8)
  for(const [x,y] of [[-3.4,6.27],[-3.1,6.26],[-2.5,6.24],[1.2,6.3],[1.55,6.31],[10.2,6.3]]){oval(g,0x23252e,x,y,z,.13,.07,.06,1);oval(g,0x4f5a68,x+.11,y+.08,z,.05,.05,.045,1);line(g,0x23252e,[x-.08,y,z],[x-.24,y-.05,z],.04,.015,4)}
}
// Kerbs, open drains with slabs over them, the footpath, grates and heaps in the corners.
function edges(g){
  const kerb=[0xb0664a,0x9c5842,0xc07a58,0x8f5040],slab=[0xc0ab8c,0xb39d82,0xcdb898,0xa8957e]
  for(const n of [-1,1]){
    for(let i=0;i<80;i++){const x=-16+i*.4;box(g,pick(kerb),x+.2,.045,n*7.86,.38,.1+random()*.025,.13)}
    box(g,0x1f252c,0,.012,n*8.02,32,.012,.2)
    for(let i=0;i<46;i++){const x=-15.65+i*.7;box(g,pick(slab),x,.06,n*8.21,.67,.13+random()*.03,.16);if(noise(x*1.7,n*3)>-.02){const s=box(g,pick(slab),x,.12,n*8.02,.62,.05,.34);s.rotation.set(0,(random()-.5)*.1,(random()-.5)*.03)}}
  }
  for(let i=0;i<44;i++)for(let j=0;j<2;j++)box(g,pick(slab),-15.7+i*.73,.075,-8.58-j*.53,.71,.14+random()*.018,.51)
  for(let i=0;i<6;i++){const x=-13.6+i*5.3;box(g,0x26262a,x,.013,-7.6,.84,.012,.3);for(let j=0;j<11;j++)box(g,0x5a5651,x-.36+j*.072,.022,-7.6,.03,.014,.3)}
  // The near side: a footpath with bricks and sand put down on it, all low, because the cameras look over it.
  for(let i=0;i<22;i++)for(let j=0;j<3;j++)if(noise(i*.9,j*2.1)>-.33)box(g,pick(slab),-15.4+i*1.46,.07,8.7+j*.84,1.43,.13+random()*.02,.82)
  for(const [x,z,n] of [[-12.4,9.6,26],[7.2,9.9,34]])for(let i=0;i<n;i++)box(g,pick(kerb),x+(i%7)*.25+random()*.03,.19+Math.floor(i/14)*.1,z+(Math.floor(i/7)%2)*.14,.23,.09,.12)
  for(const [i,c] of [0x2f5f9f,0xb8402c,0x3f8a5a].entries()){const s=box(g,c,-3.4+i*.36,.28,8.75+(i%2)*.14,.27,.3,.14);s.rotation.set(-.4,random()-.5,.1)}
  // The pitch ends at a strip of brick on edge, and the lane goes on behind it.
  for(const s of [-1,1])for(let i=0;i<46;i++)box(g,pick(kerb),s*16.02,.03,-8.6+i*.38,.2,.08,.36)
}
// What grows in cracks, on ledges and along the drains, and what the wind has left there.
function weeds(green){
  const k=K;let n=0
  for(let i=0;i<120;i++){const u=i%8,x=between(-16,16),z=u<3?-7.76:u<5?-9.02:u<7?7.72:8.45,h=.16+random()**2*.3;if(noise(x*.9,z)<-.1||u>2&&u<5&&(x>-10.8&&x<-7||x>7.4&&x<12))continue;green.tuft({x:x*k,z:z*k,y:u>2&&u<5?.2:0,h,w:h*1.6,dry:random()*.7,seed:n++})}
  for(let i=0;i<18;i++)green.herbs({x:between(-16,16)*k,z:pick([-7.76,7.74,-9.03])*k,h:.24+random()*.16,bloom:pick(['#ffffff','#ffd23a','#e8a0d0']),seed:i})
  for(let i=0;i<15;i++)green.fallen({x:between(-15,15)*k,z:pick([-7.2,-7.4,7.1,7.5])*k,r:1.3,n:5,color:pick(['#c8742a','#a8522a','#d9a23a']),seed:i})
  green.fallen({x:5*k,z:-8*k,r:2.6,n:22,color:'#e0402a',seed:77});green.fallen({x:4.4*k,z:-6.6*k,r:1.8,n:8,color:'#e0402a',seed:78})
  // Pipal seedlings that split the walls.
  for(const [x,y,s] of [[-11.1,4.9,1],[-6.75,5.1,2],[2.5,5,4],[12.2,5.1,6],[1.2,5.9,8]])green.bush({x:x*k,y:y*k,z:(FRONT+.12)*k,r:.24,h:.46,seed:s+40,face:[0,9]})
  green.climber({x:-3.2*k,y:5.7*k,z:(FRONT+.1)*k,w:1.5,h:2.1,seed:21});green.climber({x:-11.5*k,y:7.3*k,z:(FRONT+.1)*k,w:2,h:1.6,bloom:'#e85a9a',seed:22});green.climber({x:11.8*k,y:7.4*k,z:(FRONT+.1)*k,w:1.8,h:1.5,seed:23})
}
// The dog of the lane, asleep in the sun.
function dog(g,x,z,turn){
  const c=group(g,x,.1,z),t=0xc8935a;c.rotation.y=turn;oval(c,t,0,.13,0,.3,.13,.17,1);oval(c,t,.24,.14,.03,.15,.12,.13,1);oval(c,t,.42,.12,.12,.1,.085,.085,1);line(c,t,[.48,.1,.14],[.6,.07,.17],.05,.035,6);oval(c,0x2a2220,.61,.075,.175,.02,.02,.02)
  for(const s of [-1,1]){line(c,0x8f6a40,[.4,.18,.12+s*.06],[.37,.1,.12+s*.12],.035,.015,5);line(c,t,[.2,.06,.1+s*.05],[.46,.03,.24+s*.05],.035,.025,6);line(c,t,[-.16,.07,.08+s*.03],[.06,.03,.24+s*.05],.045,.025,6)}line(c,t,[-.28,.1,0],[-.36,.03,.24],.03,.02,5)
}
function cart(g,x,z,turn){
  // A thela: a flat hand cart with sacks and a basket of mangoes.
  const c=group(g,x,0,z);c.rotation.y=turn
  for(const s of [-1,1])wheel(c,0,.36,s*.5,.36);for(let i=0;i<6;i++)box(c,i%2?0xc08a4c:0xa06c3c,0,.72,-.4+i*.16,2,.05,.15);for(const s of [-1,1]){line(c,0x8a5a34,[-1,.68,s*.36],[1.75,.74,s*.3],.035,.03,6);box(c,0x8a5a34,-.85,.36,s*.36,.07,.7,.07)}line(c,0x8a5a34,[1.7,.74,-.34],[1.7,.74,.34],.028,.028,6)
  for(const [x,y,z,t] of [[-.55,.9,-.12,.1],[-.5,.92,.24,-.2],[-.52,1.16,.05,.4]]){const s=oval(c,pick([0xe0c890,0xd0b47c,0xe8d4a4]),x,y,z,.36,.17,.22,1);s.rotation.y=t}
  for(const u of [.1,.68]){tube(c,0xb8904c,u,.82,0,.32,.24,.18,12);for(let i=0;i<13;i++)oval(c,pick(u>.5?[0xf0a02a,0xf0b83a,0xd8c03a]:[0xd8402a,0xe05a2f,0xc8322a]),u+Math.cos(i*2.4)*.06*Math.sqrt(i),.94+(i<5?.06:0),Math.sin(i*2.4)*.06*Math.sqrt(i),.075,.065,.065,1)}
}
function paan(g,x,z,turn,paper){
  // The paan stall: a painted box on legs with a round mirror, jars and heaps of green leaves.
  const c=group(g,x,0,z);c.rotation.y=turn;box(c,0xc8322a,0,.72,0,1.1,.62,.6);box(c,0xf0b83a,0,1.05,0,1.2,.06,.7);for(const [s,t] of [[-1,-1],[-1,1],[1,-1],[1,1]])box(c,0x7a3a2a,s*.5,.2,t*.25,.06,.42,.06)
  for(let i=0;i<5;i++)box(c,i%2?0xf0b83a:0x17807c,-.44+i*.22,.72,.31,.16,.42,.02);for(const s of [-1,1])box(c,0x7a3a2a,s*.55,1.6,-.25,.05,1.1,.05);box(c,0x17807c,0,2.16,.02,1.34,.05,.8).rotation.x=.12;box(c,0xc8322a,0,1.95,-.26,1.1,.34,.03)
  for(let i=0;i<9;i++)oval(c,pick([0x4f9a3a,0x6fb84a,0x3f8a34]),-.32+(i%3)*.12,1.12+Math.floor(i/3)*.045,.1+(i%2)*.06,.1,.025,.08,0);for(let i=0;i<5;i++){tube(c,pick([0xf0dca0,0xd8904a,0xe8e6d8]),.06+i*.11,1.17,-.08,.045,.045,.16,7);tube(c,pick([0xc8322a,0xe8b03a]),.06+i*.11,1.26,-.08,.048,.048,.03,7)}
}
function barber(g,x,z){
  // The barber under his cloth: a mirror on the wall, a chair, a table with bottles.
  const c=group(g,x,0,z);box(c,0x8a5230,0,.45,0,.5,.06,.48);box(c,0x8a5230,0,.82,-.23,.5,.62,.05);for(const s of [-1,1]){for(const t of [-.2,.2])box(c,0x6a3f28,s*.22,.22,t,.05,.45,.05);box(c,0x6a3f28,s*.25,.66,0,.05,.05,.4)}
  box(c,0x2f7f8a,.75,.75,-.4,.6,.05,.34);for(const s of [-1,1])box(c,0x6a3f28,.75+s*.25,.37,-.4,.05,.74,.05);for(let i=0;i<4;i++)tube(c,[0xd8402a,0x3f9a6a,0xf0e6cc,0x2f6fae][i],.56+i*.12,.86,-.42,.03,.035,.17,6)
}

export function* lane(root){
  const scene=group(root);scene.scale.setScalar(K);scene.userData.place=true
  const {main,outer,glass}=yield* ground(scene),all=group(root),g=group(all),k=K,folk=[],growing=group(root);all.userData.place=growing.userData.place=true;g.scale.setScalar(K);yield
  const green=new Garden(growing),life=group(all),frames=group(all);yield
  const {wall,paper}=yield* town(g,green);yield
  const cables=group(g);wires(cables);cables.traverse(m=>m.userData.fine=true);edges(g);lighting(g,0);yield
  bunting(g,-10.9,-3.4,4.7,-8.1,true);bunting(g,7.1,12.9,4.7,-8.1,true);yield
  // Posters on doors, piers and poles.
  for(const [i,x,y,z] of [[0,-16.32,1.2,-9.33],[5,-11.16,1.25,-9.33],[3,-3.42,1.3,-9.26],[1,2.42,1.25,-9.26],[7,7.36,1.3,-9.33],[4,12.14,1.2,-9.33]])paper.add(cells['bill'+i],[x,y,z],.4,.54);yield
  weeds(green);yield;yield* wall.done(scene);const small=[blown(scene),shafts(scene)];yield
  // Leaves in the two upper corners of the picture.
  small.push(yield* corner(growing,-1,1.25,1),yield* corner(growing,1,1,4));yield

  // Things that keep their size. "far" is just outside the far touchline, "end" outside a goal line.
  const far=-Z*k-.62,front=FRONT*k,end=X*k+1.85,deep=-8.24*(k-1)
  stall(group(life,0,0,deep),-8.9*k);yield
  rickshaw(life,11.4*k,-8.3*k).rotation.y=.12;rickshaw(life,-17.6*k,-5.7*k).rotation.y=.5;rickshaw(life,17*k,6.4*k).rotation.y=2.2;yield
  cart(life,13.7*k,-8.4*k,.08);bicycle(life,-12.3*k,-8.5*k);bicycle(life,8.2*k,-8.72*k);paan(life,6.9*k,-8.6*k,-.1);barber(life,-15*k,-8.55*k);yield
  dog(life,-5.6*k,-8.45*k,.4);dog(life,4.4*k,8.75*k,2.8);crates(life,-7*k,-8.9*k);crates(life,9.9*k,-8.95*k);drums(life,-16*k,-8.8*k);drums(life,16.6*k,-7.5*k);yield
  bench(life,-12.9*k,-8.35*k,1.7);bench(life,1.05*k,-8.4*k,1.7);cat(life,4.9*k,(WALL+.11)*k,-9.4*k);cat(life,-2.2*k,.4*k,-9.1*k,0x4a4650);yield
  for(const s of [-1,1]){box(life,0xb8a284,s*(end+.3),.2,0,.32,.4,8.4*k);box(life,0xd6c09c,s*(end+.3),.42,0,.38,.05,8.5*k)};yield
  // The open end on the left: a stall, a cart and stacked goods before the houses there.
  stall(group(life,-23*k,0,-5.2),0);cart(life,-21*k,1.6*k,1.2);rickshaw(life,-24.6*k,4.4*k).rotation.y=-1.1;drums(life,-19.4*k,-6.6*k);crates(life,-20.6*k,5.4*k);bicycle(life,-27*k,-7.4*k);yield
  // A bamboo rail closes the open end of the lane.
  for(let i=0;i<7;i++)bamboo(life,[-16.5*k,0,(-7+i*2.4)*k],[-16.5*k,1.2,(-7+i*2.4)*k],.045);for(const y of [.6,1.12])bamboo(life,[-16.5*k,y,-7.1*k],[-16.5*k,y,7.5*k],.035);yield

  const add=(x,z,turn,mood,{y=0,...how}={})=>folk.push({g:person(null,0,0,0,{sit:mood===MOOD.sit&&!how.floor,...how}),x,y,z,turn,mood,seed:random()*9,keen:.5+random()*.5})
  const sit=(x,z,turn,y=0)=>add(x,z,turn,MOOD.sit,{y,scale:.97}),stood=[MOOD.stand,MOOD.wave,MOOD.stand,MOOD.clap,MOOD.stand,MOOD.point,MOOD.stand]
  const stand=(i,x,z,turn,scale=.94+random()*.12,y=0)=>{const m=scale<.8?i%2?MOOD.point:MOOD.wave:stood[i%7];add(x,z,turn,m,{scale,y,arms:m===MOOD.stand?i%3?.5:0:0})},turn=()=>(random()-.5)*.5
  let n=0
  // In groups along the far touchline, with gaps that leave the shops open to view.
  for(const [at,...who] of [[-14.6,0,.8],[-11.4,0,.85],[-6.4,0,.8],[-3.2,0,.75],[2.2,0,.85],[5.4,0,.8],[9.4,0],[12.6,0,.8]])for(const x of who)stand(n++,at*k+x,far-random()*.5,turn(),random()<.24?.66+random()*.12:undefined);yield
  for(const [at,...who] of [[-9.9,0],[-4.6,0,.8],[.6,0,.75],[7.9,0],[11,0,.8]])for(const x of who)add(at*k+x,far-.1-random()*.25,turn(),MOOD.sit,{floor:true,scale:random()<.4?.76:1});yield
  // On benches, on the plinths and steps, on the wall of the yard, and shopkeepers in their doors.
  for(const x of [-.5,.3])sit(-12.9*k+x,-8.3*k,turn());for(const x of [-.45,.4])sit(1.05*k+x,-8.35*k,turn());sit(-9.2*k,-7.12+deep,.2);sit(-8.5*k,-7.12+deep,-.15);sit(-15*k,-8.5*k,.1,.02);yield
  for(const x of [-2.9,-1.2,.3])sit(x*k,front+.4,turn(),.08);for(const x of [3.2,3.7])sit(x*k,front-.02,turn()*.6,(WALL+.11)*k-.42);yield
  for(const [x,z] of [[-9.1,-9.95],[-13.3,-9.95],[9.3,-9.95],[14.8,-9.95]])add(x*k,z*k,turn(),MOOD.stand,{y:.24*k,arms:.5});add(7*k,-9.05*k,.1,MOOD.stand,{arms:.5});add(-15.4*k,-8.85*k,.5,MOOD.stand,{arms:.5});for(const [u,d,m] of [[-.6,3.4,MOOD.stand],[.7,8,MOOD.stand]]){const [x,z]=inLane(u,d);add(x*k,z*k,0,m,{y:.06})};yield
  // Leaning over the rails of the balconies.
  const floor=(G+.11)*k,rail=front+.6*k
  for(const [x,f,m] of [[-13.2,0,MOOD.wave],[-12,0,MOOD.stand],[-9.7,0,MOOD.point],[-8,0,MOOD.stand],[-1.2,0,MOOD.wave],[.3,0,MOOD.stand],[8.4,0,MOOD.wave],[14.5,0,MOOD.stand],[10.4,1,MOOD.clap],[-15,1,MOOD.wave]])add(x*k,rail,turn(),m,{y:floor+f*F*k,arms:m===MOOD.stand?.5:0});yield
  for(const s of [-1,1]){for(const z of [-3.8,-2.7,.2,2.6,3.9])sit(s*(end+.25),z*k+turn(),-s*PI/2,.01);for(const z of [-6.4,-5.2,5.3,6.3])stand(n++,s*(end+.1),z*k,-s*PI/2+turn())};yield
  for(const [x,z,t] of [[-22.2,-7.4,.6],[-20,1,1.3],[-23.4,2.2,.9],[-19.6,-3.4,1.4]])stand(n++,x*k,z*k,t);;yield
  for(const z of [-3.2,3.6])stand(n++,17.5*k,z*k,-PI/2+turn());for(const z of [-2.4,4.6])stand(n++,-16.9*k,z*k,PI/2+turn());yield
  yield* people(all,folk);yield* cloths(all);yield
  const nets=[goal(root,frames,-1,false),goal(root,frames,1,false)];yield
  // Cables and fittings no longer than a forearm go into a mesh of their own, which casts no shadow.
  const box3=new T.Box3(),size=new T.Vector3();all.updateWorldMatrix(true,true)
  const fine=shape(all,yield* bakeBit(all,true,null,m=>{
    m.geometry.boundingBox||m.geometry.computeBoundingBox();box3.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).getSize(size)
    return m.userData.fine?size.y<3:size.length()<.62
  }),batchMat,0,0,0);fine.castShadow=false;yield* batchBit(all,true)
  const mat=paper.done(scene).material;yield;yield* green.done()
  main.material.canopy=yield* shade(roofs,eaves,FRONT);yield
  // A rickshaw passes behind the houses now and then: seen down the side lane, over the wall and at the corner.
  const ride=traffic(root,{z:-12.6*k,from:-10*k,to:22*k,secs:11,every:31})
  glass.hidden.push(outer,...small)
  return {fans:folk.map(({x,y,z})=>({x,y,z})),air:AIR,
    night(v){mat.emissiveIntensity=.12+v*1.1;for(const net of nets)net.night(v)},
    animate(game,t){gale.value=game.elapsed;for(const net of nets)net(game,t);ride(game,t)}}
}
// ---- Where it is dark by day. On the ground the shade of the houses behind the camera: bars of sun fall through the gaps between them.
function roofs(g,leaf){
  const gx=-AIR.day.dir[0]/AIR.day.dir[1],gz=AIR.day.dir[2]/AIR.day.dir[1]
  g.fillStyle='#00f'
  const at=(x,y)=>[x+gx*y,9-gz*y],poly=(...p)=>{g.beginPath();for(const [x,y] of p)g.lineTo(...at(x,y));g.fill()}
  const house=(a,b,h,posts=1)=>{poly([a,-1],[b,-1],[b,h],[a,h]);if(posts)for(let x=a+.1;x<b;x+=.42)poly([x,h],[x+.1,h],[x+.1,h+.4],[x,h+.4]);if(posts)poly([a,h+.36],[b,h+.36],[b,h+.46],[a,h+.46])}
  house(-22,-11.6,4.1);house(-11.6,-6,5.6);house(-10.6,-9.1,7,0);house(-2.4,3.4,4.7);house(1,2.2,5.9,0);house(5.2,11.2,5.7);house(6,7.2,7.2,0);house(11.2,22,4.4)
  // A water tank, an aerial, washing on a line and a cable or two.
  for(const [x,y] of [[-7.2,6.3],[-1.3,5.4],[9.8,6.4]]){poly([x-.5,y-.8],[x+.5,y-.8],[x+.5,y+.4],[x-.5,y+.4]);poly([x-.2,y+.3],[x+.2,y+.3],[x+.2,y+.55],[x-.2,y+.55])}
  for(let i=0;i<5;i++)poly([-.4+i*.5,5.2],[0+i*.5,5.2],[-.02+i*.5,5.9],[-.38+i*.5,5.9]);poly([-.8,5.88],[2.8,5.88],[2.8,5.93],[-.8,5.93])
  g.strokeStyle='#00f';g.lineWidth=.045;for(const [a,b,c,d] of [[-16,-3.8,2,-5.4],[-4,-3.4,15,-5],[-15,1.4,-2,-1.6],[4,-.4,16,1.8]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+c)/2,(b+d)/2+.7,c,d);g.stroke()}
  // The far side: under the eaves of the lower houses, open before the tea stall and the painted wall.
  for(const [a,b,z] of [[-22,-11,-6.7],[-6.2,1.4,-7.1],[6.6,12.6,-6.9],[13.6,22,-6.4]]){g.beginPath();g.moveTo(a,-9.4);for(let x=a;x<=b;x+=.5)g.lineTo(x,z+noise(x*.9,z)*.5);g.lineTo(b,-9.4);g.fill()}
  // Broad shade across the open end on the left.
  for(const [p,q,r] of [[-26,-23.4,-8],[-22,-17.6,-1.4]]){g.beginPath();g.moveTo(p,9);g.lineTo(p,r+1.6);g.lineTo(q,r);g.lineTo(q+1.6,9);g.fill()}
  // The end of the lane on the right, and trees that lean in at both ends and over the yard.
  for(const t of [[-14.6,.8,2.8,3.4,130],[-10.2,-5.6,3,1.3,80],[5.6,-6.9,2.7,1.2,110],[13.8,-1.6,2.6,3.2,140],[8.8,-4.7,2.6,1.1,60],[-3.6,-5.2,2.4,1,46],[-5.6,2.6,2.3,1,40],[4,3,2.2,1,34]])leaf(...t)
}
// On the fronts of the houses: the lower floors lie in the shade of what stands across the lane, the upper ones burn.
function eaves(g,leaf){
  g.fillStyle='#00f';const poly=(...p)=>{g.beginPath();for(const v of p)g.lineTo(...v);g.fill()}
  poly([-26,-.4],[-26,3.9],[-16.4,3.9],[-16.4,3.1],[-13.4,3.1],[-13.4,3.7],[-12.2,3.7],[-12.2,2.9],[-11.1,2.9],[-10.7,1.6],[-10.7,-.4])
  poly([-7.3,-.4],[-7.3,3.3],[-6.1,3.3],[-6.1,2.8],[-1.9,2.8],[-1.9,3.5],[-.8,3.5],[-.8,2.8],[.3,2.8],[.3,2],[1.1,2],[1.1,-.4])
  poly([7,-.4],[7,2.5],[9.2,2.5],[9.2,3.4],[10.3,3.4],[10.3,2.8],[12.4,2.8],[12.4,5.4],[17.4,5.4],[17.4,-.4])
  // Cables and flags.
  g.strokeStyle='#00f';g.lineWidth=.05;for(let i=0;i<6;i++){const y=3.4+i*.34;g.beginPath();g.moveTo(-18,y+.4);g.quadraticCurveTo(-9,y-.6,-1,y+.2);g.quadraticCurveTo(7,y-.7,17,y+.3);g.stroke()}
  for(let i=0;i<60;i++){const x=-11+i*.4;poly([x,3.75-.4*Math.sin(i*.42)**2],[x+.22,3.75-.4*Math.sin(i*.42)**2],[x+.2,3.45-.4*Math.sin(i*.42)**2],[x+.02,3.45-.4*Math.sin(i*.42)**2])}
  leaf(6.4,3.3,1.7,1.5,60,.8);leaf(3.4,1.4,1,.5,14,.6);leaf(-15,5.4,1.6,1,40,.8)
}
