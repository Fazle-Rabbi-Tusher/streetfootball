import * as T from 'three'
import {weather,pools} from './ground.mjs'
import {goal} from './goals.mjs'
import {scenery} from './scenery.mjs'
import {field} from './field.mjs'
import {lane} from './lane.mjs'
import {bank} from './bank.mjs'
import {hang} from './life.mjs'
import {PI,group,shape,box,tube,oval,line,canvas,batch,random,pick,pitch} from './art.mjs'
import {K} from './physics.mjs'
import {photograph,groundLight,night} from './sky.mjs'
import {look,toon} from './look.mjs'
import {mural,groundArt,soil,barkArt} from './murals.mjs'

// Only the Painted look is built here: the Real one is in lane.mjs and bank.mjs.
// Map the painted elevations to a stepped facade with recessed entrances,
// projecting balconies, parapets and iron grilles. The ground and goals are separate.
function surface(scene,photo,exposure=1){
  const map=mural(photo)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.needsUpdate=true
  const color=new T.Color().setScalar(exposure)
  const mat=new T.MeshBasicMaterial({map,color,side:T.DoubleSide})
  // The painted riverbank has no sky of its own: the dome shows above the trees.
  if(look.painted){color.setScalar(1);if(photo==='bank')mat.alphaTest=.5}
  photograph(mat,photo)
  function rect(parent,x,y,z,w,h,u=0,v=0,r=1,t=1){
    const geo=new T.PlaneGeometry(w,h)
    const uv=geo.attributes.uv
    for(let i=0;i<4;i++)uv.setXY(i,u+(r-u)*uv.getX(i),v+(t-v)*uv.getY(i))
    const m=shape(parent,geo,mat,x,y,z)
    m.castShadow=false;m.receiveShadow=false
    return m
  }
  return rect
}
function cable(g,a,b,drop,r=.012){
  let last=a
  for(let j=1;j<=35;j++){
    const f=j/35,pt=a.map((v,i)=>v+(b[i]-v)*f-(i===1?4*f*(1-f)*drop:0))
    line(g,0x262626,last,pt,r,r,5)
    last=pt
  }
}
function town(scene,g){
  const facade=surface(scene,'street',.98),wall=surface(scene,'gate',.97)
  const z=-8.24,half=11.26,h=7.21
  // Ground level uses slight differences in setback, with returns at party walls.
  const columns=[0,.232,.463,.73,1]
  for(let j=0;j<4;j++){
    const lo=columns[j],hi=columns[j+1],x=half*(lo+hi-1),w=half*2*(hi-lo)
    const inset=[.03,0,-.142,.059][j]
    const y=h*.504
    facade(scene,x,.065+y/2,z+inset,w+.008,y,lo,0,hi,.504)
    facade(scene,x,.065+y+(h-y)/2,z+.34+inset,w+.008,h-y,lo,.504,hi,1)
    // Two of the houses have one floor more, so the roofs step up and down against the sky.
    if(j%2===0)facade(scene,x,.065+h+1.69,z+.34+inset,w+.01,3.39,lo,.505,hi,1)
    else{
      box(g,0x7d786c,x,h+.24,z+.3,w,.4,.16)
      tube(g,0x1b1d1e,x+w*.22,h+1.1,z-.5,.5,.52,1.15,16);tube(g,0x1b1d1e,x+w*.22,h+1.75,z-.5,.2,.48,.18,16);box(g,0x6d685d,x+w*.22,h+.45,z-.5,1.2,.18,1.2)
      for(const v of [-1,1])line(g,0x5b5c58,[x+v*w*.36,h+.3,z+.3],[x+v*w*.36,h+1.5,z+.3],.02,.02,5)
      cable(g,[x-w*.36,h+1.45,z+.3],[x+w*.36,h+1.45,z+.3],.12,.008)
      for(let i=0;i<4;i++)hang(box(g,pick([0xc8412f,0xe9e2cf,0x2f6f8f,0xe0b23a]),x-w*.24+i*.52,h+.98,z+.3,.42,.7,.015),{top:h+1.33,k:.2})
    }
    box(g,0x777368,x,y+.055,z-.04,w,.052,1.026)
    if(j){
      const px=x-w/2
      box(g,0x766f60,px,3.73,z-.018,.124,7.5,.88)
      line(g,0x565951,[px,.16,z+.32],[px,7.64,z+.46],.039)
      for(let q=0;q<7;q++)tube(g,0x393b37,px,.35+q*.68,z+.34+q*.015,.046,.046,.049)
    }
  }
  for(const s of [-1,1]){
    const side=group(scene,s*15.58,0,0)
    side.rotation.y=-s*PI/2
    wall(side,0,3.275,0,17.6,6.55)
    wall(side,0,8.94,-.015,17.6,4.8,0,.529,1,1)
    const endX=s*(half+15.58)*.5
    if(s>0)corner(scene,g,wall,half,z)
    else{
    wall(scene,endX,3.55,z-.11,15.58-half+.12,7.1,...(s>0?[.481,0,.701,1]:[.099,0,.321,1]))
    wall(scene,endX,8.69,z-.112,15.58-half+.12,3.21,.323,.55,.535,1)
    }
    const parts=group(g,s*15.58,0,0)
    parts.rotation.y=-s*PI/2
    // The coping would throw the shadow of a floating beam, because the wall under it is only a picture.
    box(side,0x837966,0,3.19,.051,17.63,.069,.118).castShadow=false
    for(const t of [-7.85,-5.74,6.45]){
      box(parts,0x736f65,t,1.604,.044,.078,3.21,.1)
    }
    for(const v of [-1,1])line(parts,0x56534b,[v*7.36,.012,.109],[v*7.36,3.58,.109],.036)
    cable(parts,[-8.4,5.63,.26],[7.2,4.48,.34],.83,.016)
    for(let j=0;j<3;j++)cable(parts,[-8.2,5.1+j*.215,.27],[8.55,4.4+j*.136,.57],1.21-j*.12)
  }
  for(const x of [-11.36,-6.03,5.19,11.04]){
    tube(g,0x56554d,x,3.78,-7.66,.064,.089,7.55,10)
    for(let i=0;i<4;i++)tube(g,0x383839,x,3.12+i*.129,-7.66,.091,.091,.022)
    box(g,0x3d4342,x,2.69,-7.533,.17,.233,.092)
  }
  for(let i=0;i<3;i++){
    const xs=[-11.36,-6.03,5.19,11.04]
    for(let j=0;j<4;j++){
      const y=3.83+random()*.77
      cable(g,[xs[i],y,-7.67],[xs[i+1],y+.21-random()*.3,-7.66],.29+random()*.39,.009)
    }
  }
  // Drain grilles and an uneven rather than uniformly painted kerb.
  for(let i=0;i<46;i++){
    const x=-15.39+i*.683
    box(g,pick([0x79766c,0x716e69,0x696964,0x878376]),x,.048,-7.76,.68,.094+random()*.04,1.08)
    box(g,pick([0x524f48,0x605f56,0x62615a]),x,.061,-7.208,.679,.131+random()*.018,.135)
  }
  for(let i=0;i<7;i++){
    const x=-14.3+i*4.79
    box(g,0x212121,x,.012,-7.013,.763,.009,.211)
    for(let j=0;j<14;j++)box(g,0x46443f,x-.34+j*.051,.022,-7.013,.021,.01,.216)
  }
}
// The mouth of a side street in the far right corner: two short walls, a crossing and the houses beyond it.
function corner(scene,g,wall,x,z){
  for(const s of [-1,1]){
    const a=group(scene,s<0?x+.02:15.6,0,z-1.35);a.rotation.y=-s*PI/2
    wall(a,0,3.5,0,2.7,7,s<0?.02:.3,0,s<0?.14:.4,1)
  }
  wall(scene,17.4,1.95,z-8.7,31,3.9,0,.49,1,.93)
  box(g,0x77736a,17.4,.05,z-8.2,31,.1,.9)
  box(g,0x7d786c,17.4,3.96,z-8.66,31,.16,.24)
}
function river(scene,g){
  const horizon=surface(scene,'bank',1.018)
  horizon(scene,0,2.71,-8.33,30.6,7.85,0,.048,1,1)
  // Rough bark, leaf scars and grass at each edge of the river path.
  const art=look.painted,bark=art?barkArt():canvas(384,1024,(c,w,h)=>{
    c.fillStyle='#766653';c.fillRect(0,0,w,h)
    for(let j=0;j<5200;j++){
      c.fillStyle=pick(['#2b1c1382','#ddc28642','#2a1a1152','#ebd9b348','#2a281d30'])
      c.fillRect(random()*w,random()*h,1+random()*6,2+random()*87)
    }
    for(let y=0;y<h;y+=16+random()*18){
      for(let x=0;x<w;x++){
        const py=y+4*Math.sin(x*.024+y)+1.7*Math.cos(x*.091)
        c.fillStyle='#160e0e63';c.fillRect(x,py,1,1.5+random()*4)
        c.fillStyle='#d9b58454';c.fillRect(x,py+6,1,1.5)
      }
    }
  })
  const trunk=art?toon({map:bark}):new T.MeshStandardMaterial({map:bark,bumpMap:bark,bumpScale:.054,roughness:1})
  for(const s of [-1,1]){
    const a=group(scene,s*15.238,0,.98)
    a.rotation.y=-s*PI/2
    horizon(a,0,2.71,0,19.6,7.85,...(s>0?[.14,.048,.79,1]:[.208,.048,.85,1]))
    shape(scene,new T.CylinderGeometry(.205,.364,7.22,20),trunk,s*15.16,3.54,-8.247)
    for(let j=0;j<400;j++){
      const t=j/400,cx=(15.15-random()*.4)*s,cz=t*16-8.04
      const h=(.09+random()**2*.39)*(1+1.4*Math.exp(-t*9))
      line(g,pick([0x45632c,0x817940,0xa29f53,0x6a692b]),[cx,.014,cz],[cx-.17*random()*s,h,cz+.23*random()],.02,.001,4)
    }
    for(let j=0;j<8;j++){
      const x=14.88*s,z=-7.47+2.12*j,height=.67+random()*.26
      line(g,0x8c6a44,[x,0,z],[x+.068,height,z+.029],.052,.039,9)
      if(j<7)for(const y of [.28,.632])line(g,0x9b815e,[x,y,z-.22],[x,y-.052,z+2.18],.03,.04,8)
      for(let k=0;k<3;k++)tube(g,0x3d3a2e,x+.042,.57+.026*k,z+.026,.055,.051,.021,9)
    }
    for(let j=0;j<240;j++){
      const x=random()*31-15.5,z=random()*.53-8.13
      const d=.094+random()*.33
      line(g,pick([0x647246,0x545e32,0x8a7837,0x9c914d]),[x,.01,z],[x+random()*.21,d,z+.036],.018,.0008,4)
    }
  }
}
function soften(scene,rural){
  // Ambient occlusion along the gutters and shade cast by trees beyond the lane.
  const map=canvas(1536,832,(c,w,h)=>{
    const radial=(x,y,r,alpha)=>{
      const grad=c.createRadialGradient(x,y,0,x,y,r)
      grad.addColorStop(0,'rgba(16,17,23,'+alpha+')');grad.addColorStop(1,'rgba(16,17,23,0)')
      c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
    }
    for(const s of [-1,1]){
      for(let j=0;j<46;j++){
        const x=s===1?w-16:9,y=j*20
        radial(x,y,55,.22)
      }
    }
    const shade=c.createLinearGradient(0,24,0,148)
    shade.addColorStop(0,'rgba(14,19,29,.68)');shade.addColorStop(.19,'rgba(25,31,43,.32)');shade.addColorStop(1,'rgba(18,25,37,0)')
    c.fillStyle=shade;c.fillRect(0,0,w,151)
    for(let i=0;i<18;i++){
      const x=random()*w,y=random()*170
      radial(x,y,98,.08)
      for(let j=0;j<120;j++){
        const a=random()*2*PI,r=126*Math.sqrt(random())
        radial(x+r*Math.cos(a),y+r*.76*Math.sin(a),6+random()*18,.058+random()*.105)
      }
    }
    for(let i=0;i<430;i++)radial(random()*w,random()*28+37,2+random()*22,.139)
  })
  const shade=shape(scene,new T.PlaneGeometry(32,1664/96),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:rural?.52:.85}),0,.008,0)
  shade.castShadow=shade.receiveShadow=false;shade.rotation.x=-PI/2
}
// venue: 0 Old Dhaka, 1 riverbank, 2 the neighbourhood field, which is built in field.mjs.
export function world(root,venue){
  if(venue===2)return field(root)
  // The Real look of the other two pitches is modelled too, once lane.mjs and bank.mjs hold a scene.
  if(!look.painted&&venue===0&&lane)return lane(root)
  if(!look.painted&&venue===1&&bank)return bank(root)
  const rural=venue===1
  // The ground, buildings and their fittings grow with the pitch. Goals, people and vehicles keep their size.
  const scene=group(root);scene.scale.setScalar(K)
  // Painted ground has painted puddles, so nothing has to be mirrored.
  const art=look.painted,tile=art&&soil(venue)
  const diffuse=art?groundArt(venue,tile):pitch(rural),mirror=art?null:pools(scene,weather(diffuse,rural))
  const road=shape(scene,new T.PlaneGeometry(32,1664/96),// Dry ground has no shine worth drawing, and the ground fills most of the screen, so it gets the cheaper material.
  groundLight(new T.MeshLambertMaterial({
    map:diffuse,...(art?{}:{bumpMap:diffuse,bumpScale:.033})}),rural),0,0,0)
  road.rotation.x=-PI/2;road.castShadow=false
  const outer=art?new T.CanvasTexture(tile):diffuse.clone()
  outer.wrapS=outer.wrapT=art?T.RepeatWrapping:T.MirroredRepeatWrapping
  if(art){outer.colorSpace=T.SRGBColorSpace;outer.repeat.set(12,6.5);outer.offset.y=-.25}else outer.repeat.set(3,3)
  outer.needsUpdate=true
  const base=shape(scene,new T.PlaneGeometry(96,52),new T.MeshLambertMaterial({map:outer}),0,-.015,0)
  base.rotation.x=-PI/2;base.castShadow=false
  const g=group(scene)
  if(rural)river(scene,g);else town(scene,g)
  const life=group(root),frames=group(root)
  const crowd=scenery(root,g,life,rural,K)
  const nets=[goal(root,frames,-1,rural),goal(root,frames,1,rural)]
  batch(life,true);batch(frames,true)
  for(const s of [-1,1]){
    for(const v of [-1,1])for(let k=0;k<3;k++){
      box(g,pick([0x8b5841,0x674432,0x985639]),s*(12.87+k*.076),.051,v*(6.99+k*.117),.231,.101,.116).rotation.y=random()*.79
    }
    for(let i=0;i<540;i++){
      const x=random()*30-15,z=s*(6.3+random()*1.7)
      const r=.009+random()**3*.057
      oval(g,pick([0x866f5c,0x928776,0x49463b,0xb0957b]),x,.009,z,r,r*.39,r*.81)
    }
    for(let i=0;i<53;i++){
      const x=random()*30-15,z=s*(5.5+random()*2.72)
      oval(g,pick([0x74743e,0x8b6c3d,0x767038,0x956f2f]),x,.009,z,.061,.006,.021).rotation.y=random()*PI
    }
  }
  batch(g,true)
  if(!art)soften(scene,rural)
  if(mirror)mirror.material.uniforms.night=night
  return {mirror,night(k){if(art)base.material.color.setRGB(1-.48*k,1-.44*k,1-.16*k);road.material.lightMapIntensity=k*(rural?7:9);for(const update of nets)update.night(k)},
    animate(game,t){if(mirror)mirror.material.uniforms.clock.value=t;for(const update of nets)update(game,t);crowd(game,t)}}
}
