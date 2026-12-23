// Old Dhaka built in 3D for the Real look: a lane between old-town houses, drawn in code like field.mjs.
// Units are those of the original small pitch and are scaled by K; people, stalls and vehicles keep their size.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {goal} from './goals.mjs'
import {weather,pools} from './ground.mjs'
import {PI,group,shape,box,tube,oval,line,canvas,batch,bake,batchMat,random,pick} from './art.mjs'
import {K,clamp} from './physics.mjs'
import {groundLight,poolMap,lamps,night,clock} from './sky.mjs'
import {people,hang,MOOD} from './life.mjs'
import {noise,letters,age,football,flower,cup,goods,Paper,Leaves,limb} from './field.mjs'
import {person,rickshaw,stall,bicycle,bench,crates,drums,bunting,lighting,traffic,wheel,bamboo} from './scenery.mjs'
const X=13,Z=6.7,TAU=PI*2,FRONT=-9.35
// ---- The wind. One gust runs along the lane, the same that carries a high ball in physics.mjs and bends the
// grass of the field: "gale" is the time of the match. Everything that hangs, grows or lies loose asks gustAt.
const gale={value:0}
const gusty=(mat,name,body,more,pars='')=>{
  const own=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
    own?.call(mat,s);Object.assign(s.uniforms,{gale,clock})
    s.vertexShader=s.vertexShader.replace(/uniform float clock(,cheer)?;/,(m,c)=>c?'uniform float cheer;':'').replace('#include <common>','#include <common>\nuniform float gale,clock;float gustAt(vec2 q){return .5+.5*sin(3.15*gale-1.46*q.x+.84*q.y);}\n'+pars)
    s.vertexShader=body(s.vertexShader);more?.(s)
  }
  mat.customProgramCacheKey=()=>'lane-'+name;return mat
}
// Bunting, washing, goods on strings and the edges of awnings, each swinging from its own upper edge.
function cloths(root){
  const geo=bake(root,true,(geom,m)=>{
    const p=geom.attributes.position,a=new Float32Array(p.count);let top=-1e9
    for(let i=0;i<p.count;i++)top=Math.max(top,p.getY(i));for(let i=0;i<p.count;i++)a[i]=m.userData.hang.k*(top-p.getY(i))
    geom.setAttribute('sway',new T.BufferAttribute(a,1))
  },m=>m.userData.hang)
  const mat=gusty(batchMat.clone(),'cloth',v=>v.replace('#include <begin_vertex>',`#include <begin_vertex>
    float g=gustAt(position.xz/${K.toFixed(4)}),r=clock*5.2+position.x*2.3+position.z;
    transformed.x+=sway*(.15+1.5*g+(.12+.3*g)*sin(r));transformed.z+=sway*(.2+1.1*g+(.2+.6*g)*sin(r*.83+position.y*3.));transformed.y+=sway*g*.45;`),null,'attribute float sway;')
  const m=shape(root,geo,mat,0,0,0);m.castShadow=false;m.frustumCulled=false;return m
}
// Leaves, scraps of paper and a little dust carried down the lane. They hop when the gust reaches them.
function blown(scene){
  const o=new T.Object3D(),col=new T.Color(),n=44,mat=gusty(new T.MeshLambertMaterial({side:T.DoubleSide}),'blown',v=>v.replace('#include <project_vertex>',`
    vec3 at=instanceMatrix[3].xyz;float seed=fract(at.y*91.7),speed=.55+seed*.7;
    at.x=mod(at.x+16.5+clock*speed,33.)-16.5;float g=gustAt(at.xz),e=clock*(2.2+seed*2.)+seed*40.;
    at.x+=.45*g;at.z+=.22*sin(e*.37);at.y=.022+(.03+.42*g*g*seed)*abs(sin(e));
    float s=length(instanceMatrix[0].xyz)*smoothstep(16.4,15.2,abs(at.x)),b=e*.9+seed*9.,c=(.25+1.1*g)*sin(e*1.3);
    vec3 p=vec3(position.x,0.,position.z*.72);p.xz=vec2(p.x*cos(b)-p.z*sin(b),p.x*sin(b)+p.z*cos(b));p.yz=vec2(p.z*sin(c),p.z*cos(c));
    vec4 mvPosition=modelViewMatrix*vec4(at+p*s,1.);gl_Position=projectionMatrix*mvPosition;`))
  const m=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),mat,n)
  for(let i=0;i<n;i++){
    // Most keep to the edges of the pitch, where they cannot be taken for anything in play.
    o.position.set(between(-16.5,16.5),random()*.01,i%6===0?between(-5.5,5.5):i%6<4?-between(6.3,8.6):between(6.4,8.2));const paper=i%6&&i%5===0;o.scale.setScalar(paper?.15:.075+random()*.05);o.updateMatrix()
    m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.set(paper?0xeee6d2:pick([0xb07a30,0x94602a,0xc79b3c,0x7d8038])))
  }
  m.frustumCulled=false;scene.add(m);return m
}
const between=(a,b)=>a+random()*(b-a)

// ---- The ground. One tile of worn tarmac, 8 by 8 units, that repeats without a seam.
function tarmac(){
  const S=768,c=document.createElement('canvas');c.width=c.height=S
  const g=c.getContext('2d');g.fillStyle='#a09a94';g.fillRect(0,0,S,S)
  const again=(x,y,r,fn)=>{for(const i of [-S,0,S])for(const j of [-S,0,S])if(x+i>-r&&x+i<S+r&&y+j>-r&&y+j<S+r)fn(x+i,y+j)}
  for(let i=0;i<130;i++){
    const x=random()*S,y=random()*S,r=22+random()*70,col=pick(['#7c787a26','#c2b6a224','#87808024','#b8a88e22'])
    again(x,y,r,(u,v)=>{const q=g.createRadialGradient(u,v,0,u,v,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=q;g.fillRect(u-r,v-r,2*r,2*r)})
  }
  // Stones of the tarmac: each a light top on a dark foot.
  const tones=['#b5ada3','#8b8685','#c5baa9','#99928d','#7b7779','#d0c4ae','#a79d93']
  for(let i=0;i<15000;i++){
    const x=random()*S,y=random()*S,r=.8+random()**3*2.6,t=pick(tones),a=random()*PI
    again(x,y,5,(u,v)=>{g.fillStyle='#4a444640';g.beginPath();g.ellipse(u+.7,v+.8,r*1.1,r*.8,a,0,TAU);g.fill();g.fillStyle=t+'a8';g.beginPath();g.ellipse(u,v,r,r*.72,a,0,TAU);g.fill()})
  }
  return c
}
// The lines are where the other pitches have them, in white road paint a little worn by feet.
function paintwork(g,s){
  const dab=(n,at,wide=.082)=>{
    for(let i=0;i<n;i++){
      const [x,z]=at(i/n),q=noise(x*1.9+2,z*2.1),w=wide*(.86+q*.25+random()*.2)
      g.fillStyle='rgba(250,246,233,'+clamp(.5+q*.45,.24,.82)+')';g.fillRect((x-w/2)*s,(z-w/2)*s,w*s,w*s)
    }
  }
  const straight=(a,b,c,d)=>dab(Math.round(Math.hypot(c-a,d-b)*30),t=>[a+(c-a)*t,b+(d-b)*t])
  const curve=(a,b,c,d,e,f)=>dab(130,t=>[(1-t)**2*a+2*t*(1-t)*c+t*t*e,(1-t)**2*b+2*t*(1-t)*d+t*t*f])
  straight(-X,-Z,X,-Z);straight(-X,Z,X,Z);straight(0,-Z,0,Z)
  dab(450,t=>[2.36*Math.cos(t*TAU),2.36*Math.sin(t*TAU)])
  for(const q of [-1,1]){
    straight(q*X,-Z,q*X,Z);straight(q*X,-3.5,q*(X-3.6),-3.5);straight(q*(X-3.6),-3.5,q*(X-3.6),3.5);straight(q*(X-3.6),3.5,q*X,3.5)
    curve(q*(X-3.6),-1.53,q*(X-5.13),0,q*(X-3.6),1.53)
    for(const n of [-1,1])curve(q*(X-.59),n*Z,q*(X-.57),n*(Z-.57),q*X,n*(Z-.59))
  }
  g.fillStyle='#faf6e8d8';for(const p of [0,X-3,3-X]){g.beginPath();g.arc(p*s,0,.115*s,0,TAU);g.fill()}
}
const covers=[[-2.6,-5.1,.36],[8.6,-2.2,.36],[-7.4,1.3,.36]]
function surface(tile){
  const s=96
  return canvas(3072,1664,(g,w,h)=>{
    g.translate(w/2,h/2);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(-w/2,-h/2,w,h)
    const blob=(x,z,rx,rz,col,rough=.14)=>{g.fillStyle=col;g.beginPath();const n=26,o=random()*9;for(let i=0;i<n;i++){const a=i/n*TAU,sq=1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))**.72,r=sq*(1+rough*noise(Math.cos(a)*2+o,Math.sin(a)*2)*2);g.lineTo((x+Math.cos(a)*rx*r)*s,(z+Math.sin(a)*rz*r)*s)}g.closePath();g.fill()}
    // Broad drifts of pale dust and of darker, oily ground.
    const small=document.createElement('canvas');small.width=384;small.height=208
    const q=small.getContext('2d'),d=q.createImageData(384,208)
    for(let j=0;j<208;j++)for(let i=0;i<384;i++){
      const x=(i-192)/12,z=(j-104)/12,v=noise(x*.42,z*.55)+noise(x*1.3+7,z*1.6)*.55
      const edge=clamp((16-Math.abs(x))/1.5,0,1)*clamp((8.66-Math.abs(z))/.8,0,1),dust=clamp(Math.abs(z)-5.6,0,1.2)*46*edge
      d.data.set(v>-.05?[206,180,142,Math.min(96,Math.max(0,v)*170*edge+dust)]:[62,56,64,Math.min(90,-v*170)*edge],(i+j*384)*4)
    }
    q.putImageData(d,0,0);g.imageSmoothingEnabled=true;g.drawImage(small,-w/2,-h/2,w,h)
    // Repairs: a cut edge, a darker or a paler filling with its own grain.
    for(const [x,z,rx,rz,c] of [[-6.6,-1.6,1.5,.55,0],[2.1,-3.9,.8,1,0],[6.4,2.1,.62,.8,1],[-11.4,4.6,1.2,.7,1],[10.9,-4.6,1.3,.6,0],[-1.7,5.1,1.7,.42,0],[-13.9,-4.9,1.1,.9,1],[14.4,2.2,.9,1.7,0],[4.6,5.6,.9,.6,1]]){
      blob(x,z,rx+.05,rz+.05,'#463f4230',.1);blob(x,z,rx,rz,c?'#b7aa9680':'#5d565a8c',.1)
      for(let i=0;i<rx*rz*420;i++){g.fillStyle=pick(['#00000022','#ffffff1c','#c9b79a30']);g.fillRect((x+(random()*2-1)*rx)*s,(z+(random()*2-1)*rz)*s,1+random()*3,1+random()*2)}
    }
    // Where feet and wheels have polished the lane.
    g.lineCap='round'
    for(let i=0;i<46;i++){const x=between(-15,14),z=between(-6.4,6.4);g.strokeStyle=pick(['#d8c9ae12','#3d373c10','#d8c9ae16']);g.lineWidth=8+random()*40;g.beginPath();g.moveTo(x*s,z*s);g.quadraticCurveTo((x+2)*s,(z+between(-.5,.5))*s,(x+between(2,5))*s,(z+between(-.7,.7))*s);g.stroke()}
    // Cracks that wander and branch, dark with a lit lip.
    const crack=(x,z,a,n,wide)=>{
      const pts=[[x,z]];for(let i=0;i<n;i++){a+=between(-.55,.55);x+=Math.cos(a)*.14;z+=Math.sin(a)*.14;pts.push([x,z]);if(wide>1.4&&random()<.12)crack(x,z,a+pick([-1,1])*between(.6,1.2),n*.35|0,wide*.55)}
      for(const [o,c,k] of [[1.6,'#d9cbb255',1],[0,'#2c262cc0',1]]){g.strokeStyle=c;g.lineWidth=wide*k;g.beginPath();for(const [u,v] of pts)g.lineTo(u*s+o,v*s+o);g.stroke()}
    }
    for(const [x,z,a,n] of [[-14,-3.2,.2,30],[-8.6,3,-.5,24],[-3.4,-2.5,1.1,26],[1.5,3.4,.1,36],[5.2,-1.4,-.7,26],[9.4,4.4,.3,30],[12.2,-3,1.3,26],[-10.6,-6,.1,34],[3,-6,.1,30],[-5.5,6.3,0,40],[8,6.6,-.1,34]])crack(x,z,a,n,1.6+random()*1.2)
    // Manhole covers let into the tarmac.
    for(const [x,z,r] of covers){
      g.save();g.translate(x*s,z*s);g.fillStyle='#b5a996';g.beginPath();g.arc(0,0,r*1.28*s,0,TAU);g.fill();g.fillStyle='#37333a';g.beginPath();g.arc(1,2,r*1.04*s,0,TAU);g.fill();g.fillStyle='#6b6563';g.beginPath();g.arc(0,0,r*s,0,TAU);g.fill();g.clip()
      for(let i=-5;i<6;i++)for(let j=-5;j<6;j++){const u=(i+(j&1)/2)*.075*s,v=j*.075*s;g.fillStyle='#474247';g.fillRect(u,v+1.5,4.6,4);g.fillStyle='#8f8781';g.fillRect(u,v,4.4,2.6)}
      g.restore();g.strokeStyle='#8f8781';g.lineWidth=2;g.beginPath();g.arc(x*s,z*s,r*.9*s,0,TAU);g.stroke()
    }
    // Brick laid flat along both sides, half lost under dust.
    for(const n of [-1,1])for(let r=0;r<11;r++)for(let i=0;i<132;i++){
      const x=-16+(i+(r&1)/2)*.243,z=n*(7.02+r*.118);if(noise(x*.8,z*1.3)+noise(x*3,z*4)*.4<-.2+(r<2?.22-r*.1:0))continue
      g.fillStyle=pick(['#8d5c48','#96664f','#7d5144','#a07258','#86604f'])+'d0';g.fillRect(x*s,z*s,.225*s,.1*s);g.fillStyle='#ffe2b81e';g.fillRect(x*s,z*s,.225*s,2)
    }
    paintwork(g,s)
    // A child's hopscotch in chalk, off the pitch, and betel stains.
    g.strokeStyle='#f3ecdca0';g.lineWidth=3;for(let i=0;i<6;i++){const x=(6+i*.42)*s,t=i%3===1;for(const j of t?[-.21,.21]:[0])g.strokeRect(x,(7.5+j-.2)*s,.4*s,.4*s)}
    for(let i=0;i<60;i++){g.fillStyle='#7a2c2030';const x=between(-15.5,15.5),z=pick([-1,1])*between(6.9,8.4);for(let k=0;k<5;k++)g.fillRect(x*s+random()*12,z*s+random()*9,2+random()*4,2+random()*3)}
    // Dirt gathered in the shelter of walls and drains.
    for(const n of [-1,1]){const q=g.createLinearGradient(0,n*6.9*s,0,n*8.2*s);q.addColorStop(0,'#2c242600');q.addColorStop(1,'#2c242690');g.fillStyle=q;g.fillRect(-w/2,n>0?6.9*s:-h/2,w,1.8*s)}
  })
}
const flat=(scene,w,h,mat,x,y,z)=>{const m=shape(scene,new T.PlaneGeometry(w,h),mat,x,y,z);m.rotation.x=-PI/2;m.castShadow=false;return m}
// The shade of the leaves on the ground leans with the gust.
function drift(mat){
  const own=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
    own.call(mat,s);s.uniforms.gale=gale
    s.fragmentShader=s.fragmentShader.replace('uniform float night,clock;','uniform float night,clock,gale;').replace('float leaf=min(','wind.x-=2.1*(.5+.5*sin(3.15*gale-1.46*(vMapUv.x-.5)*32.-.84*(vMapUv.y-.5)*17.333));float leaf=min(')
  }
  mat.customProgramCacheKey=()=>'lane-ground';return mat
}
function ground(scene){
  const tile=tarmac(),map=surface(tile),mirror=pools(scene,weather(map,false))
  const main=flat(scene,32,1664/96,drift(groundLight(new T.MeshLambertMaterial({map}),0)),0,0,0)
  // The lane beyond the pitch and the yards behind the houses.
  const W=128,H=96,far=new T.CanvasTexture(tile);far.colorSpace=T.SRGBColorSpace;far.anisotropy=4;far.wrapS=far.wrapT=T.RepeatWrapping;far.repeat.set(W/8,H/8)
  const pool=poolMap(0,512,384,W),outer=flat(scene,W,H,new T.MeshLambertMaterial({map:far,lightMap:pool,lightMapIntensity:0}),0,-.014,0)
  outer.material.addEventListener('dispose',()=>pool.dispose())
  return {mirror,main,outer,lightLand(k){main.material.lightMapIntensity=k*8.4;outer.material.lightMapIntensity=k*8.4;outer.material.color.setScalar(1-.42*k)}}
}

// ---- What is painted or printed: one picture for signs, shops, doors, windows and posters, one for what glows.
const A=2048,cells={}
function paint(){
  const glowing=document.createElement('canvas');glowing.width=glowing.height=A
  const e=glowing.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,A,A)
  const map=canvas(A,A,g=>{
    g.fillStyle='#8a8270';g.fillRect(0,0,A,A)
    const cell=(name,x,y,w,h,draw)=>{cells[name]=[x+1,y+1,w-2,h-2];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);draw(g,w,h);g.restore()}
    const glow=(x,y,w,h,col,k=1)=>{const q=e.createRadialGradient(x+w/2,y+h*.32,2,x+w/2,y+h/2,Math.max(w,h)*.85);q.addColorStop(0,col);q.addColorStop(1,'#1c0d03');e.globalAlpha=k;e.fillStyle=q;e.fillRect(x,y,w,h);e.globalAlpha=1}
    // The picture itself, lit in one tone.
    const shine=([x,y,w,h],k,tone)=>{e.globalAlpha=k;e.drawImage(g.canvas,x,y,w,h,x,y,w,h);e.globalAlpha=1;e.globalCompositeOperation='multiply';e.fillStyle=tone;e.fillRect(x,y,w,h);e.globalCompositeOperation='source-over'}
    // Adverts for the wall of the yard.
    const advert=(big,small,back,front,art)=>(c,w,h)=>{c.fillStyle=back;c.fillRect(0,0,w,h);c.strokeStyle=front+'90';c.lineWidth=5;c.strokeRect(9,9,w-18,h-18);art?.(c);const o=art?58:0;letters(c,big,w/2+o,h*.41,h*.42,front,w-(art?190:50));letters(c,small,w/2+o,h*.76,h*.19,front,w-(art?190:50));age(c,0,0,w,h,1.5)}
    cell('ad1',0,0,600,200,advert('বৈশাখী চানাচুর','ঝাল ঝাল, মচমচে','#e0b03a','#7c1f1a',c=>{c.fillStyle='#7c1f1a';c.beginPath();c.moveTo(48,52);c.lineTo(132,52);c.lineTo(112,152);c.lineTo(66,152);c.fill();for(let i=0;i<16;i++){c.fillStyle=pick(['#f3c94a','#c9762a','#fff0c0']);c.beginPath();c.arc(58+random()*64,46-random()*18,7,0,TAU);c.fill()}}))
    cell('ad2',600,0,600,200,(c,w,h)=>{c.fillStyle='#d9d0ba';c.fillRect(0,0,w,h);football(c,92,104,56);letters(c,'ফাইনাল খেলা',360,72,76,'#1f3f7a',390);letters(c,'শুক্রবার বিকাল ৪টা, এই গলিতে',360,142,40,'#8c2a22',400);age(c,0,0,w,h,1.6)})
    cell('ad3',1200,0,500,200,advert('ময়ূরী তাঁতঘর','শাড়ি • গামছা • লুঙ্গি','#5c3b78','#ffe6b0'))
    cell('ad4',1700,0,348,200,(c,w,h)=>{c.fillStyle='#cfc5ad';c.fillRect(0,0,w,h);letters(c,'পোস্টার',w/2,62,60,'#8c2a22',300);letters(c,'লাগাবেন না',w/2,128,54,'#8c2a22',300);age(c,0,0,w,h,2)})
    // Shop signs. The first two shops have been in the lane from the start.
    const names=[['tea','মামুন টি স্টল','চা • বিস্কুট • পান','#7d2320','#ffefc4'],['store','মিতালী স্টোর','চাল • ডাল • তেল • মসলা','#4c2a63','#ffe9a6'],['bread','শাহী বাকরখানি','গরম গরম, সকাল-বিকাল','#d9a02e','#5c1712'],['tailor','রঙধনু টেইলার্স','পাঞ্জাবি ও স্কুল ড্রেস','#20407c','#fff3d0'],['books','আদর্শ লাইব্রেরি','বই • খাতা • কলম','#e9e0c6','#1d3f7c'],['salon','সোনালী সেলুন','চুল • দাড়ি','#2a2a33','#f3cd55'],['pharmacy','নিরাময় ফার্মেসি','দিন-রাত খোলা','#f1eee2','#1a6a45'],['cycle','ভাই ভাই সাইকেল','মেরামত ও যন্ত্রাংশ','#c9702a','#fff3d6']]
    names.forEach(([name,text,more,back,front],i)=>{cell(name,(i%4)*512,208+(i>>2)*104,512,100,(c,w,h)=>{c.fillStyle=back;c.fillRect(0,0,w,h);c.strokeStyle=front;c.lineWidth=3;c.strokeRect(6,6,w-12,h-12);letters(c,text,w/2,h*.46,h*.46,front,w-40);letters(c,more,w/2,h*.83,h*.19,front,w-60);age(c,0,0,w,h,.5)});shine(cells[name],.8,'#ffe2b0')})
    // Rooms of shops: shelves full of goods under a bulb.
    ;[['roomTea',3,'#4a3324'],['roomStore',5,'#3a2a22'],['roomBread',3,'#5a3d28'],['roomTailor',2,'#3d3540'],['roomBooks',6,'#4a3626'],['roomPharmacy',1,'#54605a']].forEach(([name,kind,back],i)=>{
      cell(name,i*341,420,341,300,(c,w,h)=>{
        const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,back);q.addColorStop(1,'#1d1512');c.fillStyle=q;c.fillRect(0,0,w,h)
        for(let r=0;r<6;r++){c.fillStyle='#8a6440';c.fillRect(6,58+r*46,w-12,5);c.fillStyle='#0005';c.fillRect(6,63+r*46,w-12,7);goods(c,kind,8,58+r*46,w-14,r);if(r%2===0&&kind!==2)goods(c,pick([1,6,5]),w*.55,58+r*46,w*.42,r)}
        for(const x of [0,w*.5-3,w-6]){c.fillStyle='#6b4a30';c.fillRect(x,0,6,h)}
      });shine(cells[name],1.05,'#ffd9a4');e.globalCompositeOperation='lighter';glow(i*341,420,341,150,'#7a5426',.55);e.globalCompositeOperation='source-over'
    })
    // Roller shutters with old notices.
    ;[['shut1','#6e8088'],['shut2','#8b7a66']].forEach(([name,col],i)=>cell(name,i*340,728,340,262,(c,w,h)=>{
      c.fillStyle=col;c.fillRect(0,0,w,h);for(let y=0;y<h;y+=11){c.fillStyle='#ffffff2e';c.fillRect(0,y,w,3);c.fillStyle='#0000003a';c.fillRect(0,y+7,w,4)}
      letters(c,i?'ভাড়া হবে':'বন্ধ',w/2,h*.42,i?46:0,'#f0e6ccc0');for(let k=0;k<4;k++){c.fillStyle=pick(['#d9c9a8','#c4a24a','#b8bfc4']);c.fillRect(20+k*78+random()*14,150+random()*40,50,62);c.fillStyle='#5a3a3a90';for(let j=0;j<5;j++)c.fillRect(26+k*78,160+j*9+random()*30,34,3)}
      age(c,0,0,w,h,2.4)}))
    // Doors: carved old wood, planks, a flush door and a dark way in with a stair.
    const door=(c,w,h,col,line)=>{c.fillStyle='#2a1d17';c.fillRect(0,0,w,h);for(const x of [6,w/2+1]){const q=w/2-8;c.fillStyle=col;c.fillRect(x,6,q,h-8);for(const [y,k] of [[18,.2],[.27*h,.3],[.62*h,.32]]){c.fillStyle='#0005';c.fillRect(x+10,y,q-20,h*k);c.fillStyle=line;c.fillRect(x+13,y+4,q-24,h*k-6);c.fillStyle='#0003';c.fillRect(x+q/2-1,y+4,3,h*k-6)}}c.fillStyle='#d9b24a';c.beginPath();c.arc(w/2-9,h*.55,5,0,TAU);c.arc(w/2+11,h*.55,5,0,TAU);c.fill();age(c,0,0,w,h,1.3)}
    cell('door1',690,728,170,262,(c,w,h)=>door(c,w,h,'#6d432b','#85573a'));cell('door2',860,728,170,262,(c,w,h)=>door(c,w,h,'#4c6374','#5f7888'));cell('door3',1030,728,170,262,(c,w,h)=>door(c,w,h,'#8a7a5c','#a29070'))
    cell('stair',1200,728,170,262,(c,w,h)=>{c.fillStyle='#2b221f';c.fillRect(0,0,w,h);for(let i=0;i<9;i++){const v=70+i*6;c.fillStyle='rgb('+[v*1.1,v*.92,v*.78].map(Math.round)+')';c.fillRect(20+i*1.5,h-(i+1)*17,w-40-i*3,15);c.fillStyle='#0006';c.fillRect(20,h-i*17-3,w-40,3)}});glow(1200,728,170,262,'#c98a44',.65)
    // Windows. The first is shut; the others are lit at night in one tone or another.
    const window=(c,w,h,{inside,cloths,bars='#d8cfb8',shut})=>{
      c.fillStyle=inside;c.fillRect(0,0,w,h);const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'#0008');q.addColorStop(.5,'#0000');c.fillStyle=q;c.fillRect(0,0,w,h)
      if(cloths){for(const [x,k] of [[0,.4],[w*.62,.38]]){c.fillStyle=cloths;c.beginPath();c.moveTo(x,0);c.lineTo(x+w*k,0);c.quadraticCurveTo(x+w*(k+(x?-.1:-.13)),h*.6,x+w*(k-.05),h);c.lineTo(x,h);c.fill();c.fillStyle='#0002';for(let i=0;i<4;i++)c.fillRect(x+i*w*k/4,0,5,h)}}
      if(shut)for(const x of [4,w/2+2]){c.fillStyle=shut;c.fillRect(x,4,w/2-6,h-8);for(let y=14;y<h-14;y+=11){c.fillStyle='#0004';c.fillRect(x+8,y,w/2-22,4);c.fillStyle='#ffffff26';c.fillRect(x+8,y+4,w/2-22,3)}}
      else{c.fillStyle=bars;for(let i=1;i<8;i++)c.fillRect(i*w/8-1,0,3,h);for(const k of [.3,.68])c.fillRect(0,h*k,w,4)}
      c.strokeStyle='#e9dfc6';c.lineWidth=9;c.strokeRect(2,2,w-4,h-4)
    }
    ;[[{inside:'#33404a',shut:'#6f7f7c'}],[{inside:'#3a4a55',cloths:'#b98a5a'},'#ffca74'],[{inside:'#2f3b44',cloths:'#8a6f9a'},'#ffbe60'],[{inside:'#41525c'},'#d3e8ff'],[{inside:'#2c363d',cloths:'#c9b98a'},'#ffd894'],[{inside:'#33404a',shut:'#7d5a40'}],[{inside:'#394650',cloths:'#5f86a0'}]].forEach(([o,lit],i)=>{cell('win'+i,1376+(i%4)*168,728+(i>>2)*132,164,130,(c,w,h)=>window(c,w,h,o));if(lit){const [x,y,w,h]=cells['win'+i];shine(cells['win'+i],.7,lit);e.globalCompositeOperation='lighter';glow(x+5,y+5,w-10,h-10,lit,.62);e.globalCompositeOperation='source-over'}})
    // Posters: cinema, a circus, a teacher, elections without a name.
    for(let i=0;i<10;i++)cell('bill'+i,i*150,1000,150,200,(c,w,h)=>{
      const [a,b]=[['#b8452f','#ffe39a'],['#2f5a86','#fff2cf'],['#d9b040','#5a1d18'],['#e6dcc2','#22304f'],['#6a3f74','#ffd36a']][i%5];c.fillStyle=a;c.fillRect(0,0,w,h)
      if(i<5){c.fillStyle=b;c.globalAlpha=.35;c.beginPath();c.arc(w*.5,h*.44,56,0,TAU);c.fill();c.globalAlpha=1;for(const [x,y,r,t] of [[w*.36,88,24,'#8a5338'],[w*.64,96,20,'#a4684a']]){c.fillStyle='#1c1416';c.beginPath();c.arc(x,y-6,r+5,0,TAU);c.fill();c.fillStyle=t;c.beginPath();c.ellipse(x,y,r*.8,r,0,0,TAU);c.fill();c.fillStyle=pick(['#1f6f7a','#7a1f3a','#d98a2a']);c.fillRect(x-r*1.3,y+r,r*2.6,40)};letters(c,['রঙিন মন','নদীর গান','মায়ার বাঁধন','ঘুড়ির সুতা','শেষ বিকেল'][i],w/2,26,30,b,134);letters(c,'শুভমুক্তি',w/2,176,24,b,120)}
      else if(i%2)for(const [k,t] of ['পড়াতে চাই','অংক • ইংরেজি','যোগাযোগ করুন'].entries())letters(c,t,w/2,42+k*52,28,b,130)
      else{flower(c,w/2,76,40,b);letters(c,'নববর্ষ মেলা',w/2,150,30,b,130)}
      age(c,0,0,w,h,2.2);c.fillStyle='#cfc4aa';for(let k=0;k<3;k++){c.beginPath();const x=random()*w,y=pick([0,h]);c.moveTo(x-18,y);c.lineTo(x+random()*20,y+(y?-1:1)*random()*34);c.lineTo(x+22,y);c.fill()}
    })
    cell('cup',1504,1000,190,196,(c,w,h)=>{c.fillStyle='#7d2320';c.fillRect(0,0,w,h);cup(c,86,112,52)});cell('clock',1700,1000,196,196,(c,w)=>{c.fillStyle='#efe6cc';c.fillRect(0,0,w,w);c.strokeStyle='#3a3230';c.lineWidth=7;c.beginPath();c.arc(98,98,84,0,TAU);c.moveTo(98,98);c.lineTo(98,36);c.moveTo(98,98);c.lineTo(136,126);c.stroke();for(let i=0;i<12;i++){c.fillStyle='#3a3230';c.fillRect(94+Math.sin(i*PI/6)*70,94+Math.cos(i*PI/6)*70,8,8)}});shine(cells.clock,.8,'#fff0c8')
    // Fronts of houses further off, windows only, for the second row and the ends of the lane.
    ;[['#e0c088','#f6ead0'],['#a6bfcc','#f2ecdc'],['#d8ada0','#f8ecd8'],['#cfc3a6','#9a7658']].forEach(([wall,trim],i)=>cell('far'+i,i*512,1216,512,820,(c,w,h)=>{
      c.fillStyle=wall;c.fillRect(0,0,w,h)
      for(let f=0;f<5;f++){
        const y=f*164;c.fillStyle='#0002';c.fillRect(0,y+160,w,10);c.fillStyle=trim;c.fillRect(0,y+150,w,11)
        for(let k=0;k<3;k++){
          const x=26+k*164,open=(k+f+i)%3===0,lamp=random()<.5
          c.fillStyle='#0003';c.fillRect(x+4,y+36,124,open?112:92);c.fillStyle='#31363a';c.fillRect(x+8,y+30,112,open?118:86);c.fillStyle=pick(['#8b6a4a','#6d7f86','#a08a62','#7a5f7f']);c.fillRect(x+8,y+30,30,open?118:86);c.fillRect(x+92,y+30,28,open?118:86)
          c.fillStyle=trim;c.fillRect(x,y+20,128,11)
          if(open){c.fillStyle=trim;c.fillRect(x-8,y+142,144,9);for(let q=0;q<15;q++)c.fillRect(x-6+q*10,y+100,3,44);c.fillRect(x-8,y+98,144,5);for(let q=0;q<3;q++){c.fillStyle=pick(['#b8493a','#e6dcc4','#3f6b86','#d3a23c']);c.fillRect(x+q*40,y+104,26,30)}}
          else{c.fillStyle='#d8cfb8';for(let q=1;q<6;q++)c.fillRect(x+36+q*9,y+30,2,86)}
          if(lamp)glow(i*512+x+36,1216+y+32,58,open?66:82,pick(['#ffca74','#ffb95c','#cfe4ff']),.9)
        }
      }
      age(c,0,0,w,h,1.6)
    }))
  })
  const half=canvas(A/2,A/2,g=>{g.imageSmoothingQuality='high';g.drawImage(glowing,0,0,A/2,A/2)})
  const mat=new T.MeshLambertMaterial({map,emissiveMap:half,emissive:0xffffff,emissiveIntensity:0,side:T.DoubleSide})
  mat.addEventListener('dispose',()=>half.dispose());return mat
}

// ---- Walls: shapes with the picture of old plaster or of brick laid on by their own measure.
const plaster=()=>canvas(1024,1024,(g,w,h)=>{
  g.fillStyle='#f3efe6';g.fillRect(0,0,w,h)
  for(let i=0;i<260;i++){const x=random()*w,y=random()*h,r=20+random()*110,c=pick(['120,96,70','255,250,235','90,86,84','150,120,84']);for(const u of [-w,0,w])for(const v of [-h,0,h]){if(x+u<-r||x+u>w+r||y+v<-r||y+v>h+r)continue;const q=g.createRadialGradient(x+u,y+v,0,x+u,y+v,r);q.addColorStop(0,'rgba('+c+','+(.04+(i%7)*.017)+')');q.addColorStop(1,'rgba('+c+',0)');g.fillStyle=q;g.fillRect(x+u-r,y+v-r,2*r,2*r)}}
  // Plaster that has come away from the brick.
  for(let i=0;i<4;i++){
    const x=90+random()*(w-180),y=(i+.5)*h/4+random()*60-30,R=22+i*13;g.save();g.beginPath();for(let k=0;k<30;k++){const a=k/30*TAU,r=R*(.95+noise(Math.cos(a)*1.6+i*7,Math.sin(a)*1.6)*1.1+random()*.12);g.lineTo(x+Math.cos(a)*r*1.4,y+Math.sin(a)*r)}g.closePath();g.fillStyle='#b98a70';g.fill();g.lineWidth=5;g.strokeStyle='#fffaf0';g.stroke();g.clip()
    for(let r=-7;r<8;r++)for(let k=-5;k<6;k++){g.fillStyle=pick(['#b0694f','#a25c46','#bd7a5c','#96543f']);g.fillRect(x+k*30+(r&1)*15,y+r*12,27,10)}g.restore()
  }
  // Rain has run down from sills and pipes; hair cracks.
  for(let i=0;i<190;i++){const x=random()*w,y=random()*h,l=60+random()*330,q=g.createLinearGradient(0,y,0,y+l),a=.05+random()*.15;q.addColorStop(0,'rgba(66,54,44,'+a+')');q.addColorStop(1,'rgba(66,54,44,0)');g.fillStyle=q;g.fillRect(x,y,2+random()*9,l)}
  g.strokeStyle='#5a4a3c66';for(let i=0;i<16;i++){let x=random()*w,y=random()*h;g.lineWidth=.8+random();g.beginPath();g.moveTo(x,y);for(let k=0;k<14;k++)g.lineTo(x+=random()*22-11,y+=random()*18-3);g.stroke()}
})
const bricks=()=>canvas(512,512,(g,w,h)=>{g.fillStyle='#b7a48c';g.fillRect(0,0,w,h);for(let r=0;r<32;r++)for(let k=-1;k<11;k++){g.fillStyle=pick(['#a5634c','#96563f','#b3745a','#8a4e3c','#a96c50','#9f6a55']);const x=k*51.2+(r&1)*25.6;g.fillRect(x+2,r*16+2,47,12);g.fillStyle='#ffffff18';g.fillRect(x+2,r*16+2,47,3)};age(g,0,0,w,h,1.5)})
class Masonry{
  constructor(){this.list=[]}
  add(geo,color,place,brick=0){
    if(geo.index)geo=geo.toNonIndexed()
    const p=geo.attributes.position,n=geo.attributes.normal,uv=new Float32Array(p.count*2),col=new Float32Array(p.count*3),kind=new Float32Array(p.count).fill(brick),tile=brick?2.5:6,c=new T.Color(color),o=place?(place.elements[12]*.37+place.elements[14]*.61):0
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.abs(n.getX(i))>.6,lid=Math.abs(n.getY(i))>.6
      uv[2*i]=((side?z:x)+o)/tile;uv[2*i+1]=(lid?z:y)/tile
      // Darker at the foot of a wall, on the underside of things and inside openings.
      const s=(y<1?.7+.3*Math.max(0,y):1)*(n.getY(i)<-.6?.62:1)*(z<-.12&&z>-1.4&&!lid?.8:1);col.set([c.r*s,c.g*s,c.b*s],i*3)
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setAttribute('brick',new T.BufferAttribute(kind,1));if(place)geo.applyMatrix4(place);this.list.push(geo)
  }
  box(color,x,y,z,w,h,d,place,brick){this.add(new T.BoxGeometry(w,h,d).translate(x,y,z),color,place,brick)}
  done(parent,map,second){
    for(const m of [map,second])m.wrapS=m.wrapT=T.RepeatWrapping
    const mat=new T.MeshLambertMaterial({map,vertexColors:true}),at=lamps(0).map(l=>new T.Vector3(l.x*K,l.y*K-.5,l.z*K+.6))
    // The light of the lamps on the walls by night.
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{night,lampAt:{value:at},second:{value:second}})
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float brick;varying float laid;varying vec3 spot;').replace('#include <project_vertex>','#include <project_vertex>\nlaid=brick;spot=(modelMatrix*vec4(transformed,1.)).xyz;')
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 spot;varying float laid;uniform sampler2D second;uniform float night;uniform vec3 lampAt['+at.length+'];')
        .replace('#include <map_fragment>','diffuseColor*=mix(texture2D(map,vMapUv),texture2D(second,vMapUv),step(.5,laid));')
        .replace('#include <opaque_fragment>',`if(night>0.){float l=0.;for(int i=0;i<${at.length};i++){vec3 q=spot-lampAt[i];l+=1./(1.+dot(q,q)*.34);}outgoingLight+=diffuseColor.rgb*vec3(1.,.6,.27)*min(1.1,l)*night*.8;}
        #include <opaque_fragment>`)
    }
    mat.addEventListener('dispose',()=>second.dispose())
    const m=shape(parent,mergeGeometries(this.list),mat,0,0,0);for(const v of this.list)v.dispose();this.list=[];return m
  }
}
// One bay of a wall with an opening in it, .3 deep, its face at z=0. The opening may have a round head.
function bay(w,h,hw,y,hh,arch){
  const s=new T.Shape([[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]].map(v=>new T.Vector2(...v))),q=new T.Path()
  q.moveTo(-hw/2,y);q.lineTo(hw/2,y);q.lineTo(hw/2,y+hh);if(arch)q.absarc(0,y+hh,hw/2,0,PI);else q.lineTo(-hw/2,y+hh);q.closePath();s.holes.push(q)
  return new T.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false,curveSegments:7}).translate(0,0,-.3)
}

// The raised moulding round an arch.
function brow(r,wide,deep){
  const s=new T.Shape();s.moveTo(r+wide,0);s.absarc(0,0,r+wide,0,PI);s.lineTo(-r,0);s.absarc(0,0,r,PI,0,true);s.closePath()
  return new T.ExtrudeGeometry(s,{depth:deep,bevelEnabled:false,curveSegments:9})
}

// ---- Houses.
const G=2.72,F=2.3,iron=0x35383a,washing=[0xc05a48,0xe9e2cf,0x3f6f8f,0xdcae45,0x7a5a8a,0x5f8a6a,0xd8c4b0]
// A thin rod without ends: half the triangles of a line().
const rods={},UP=new T.Vector3(0,1,0)
function lineOf(g,c,a,b,r=.012,n=4){
  const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length(),m=shape(g,rods[n]||=new T.CylinderGeometry(1,1,1,n,1,true),c,a[0]+d.x/2,a[1]+d.y/2,a[2]+d.z/2)
  m.scale.set(r,l,r);m.quaternion.setFromUnitVectors(UP,d.divideScalar(l));return m
}
function grille(q,x0,x1,y,z,deep,kind){
  // A balcony rail: bars with a row of rings or crosses, and the two short sides.
  const h=.82;for(const v of [0,.24,h])lineOf(q,iron,[x0,y+v,z],[x1,y+v,z],v===h?.024:.013)
  const n=Math.max(3,Math.round((x1-x0)/.19));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;lineOf(q,iron,[x,y,z],[x,y+h,z],i%4?.009:.016);if(i<n){const u=(x1-x0)/n;lineOf(q,iron,[x+(i%2)*u,y+.24,z],[x+(1-i%2)*u,y+h,z],.008)}}
  for(const x of [x0,x1]){for(const v of [.24,h])lineOf(q,iron,[x,y+v,z],[x,y+v,z-deep],v===h?.024:.012);for(let i=1;i<4;i++)lineOf(q,iron,[x,y,z-deep*i/4],[x,y+h,z-deep*i/4],.009)}
}
function plants(q,x,y,z,n=2){for(let i=0;i<n;i++){const u=x+i*.3;tube(q,pick([0x9a5a3a,0x8a6a4a,0x6f7f8a]),u,y+.1,z,.11,.08,.2,8);for(let k=0;k<3;k++)oval(q,pick([0x4f7a38,0x3f6b35,0x648f42]),u+between(-.08,.08),y+.3+k*.07,z+between(-.06,.06),.11+random()*.05,.12,.1,0)}}
function cooler(q,x,y,z){box(q,0xd8d4c8,x,y,z+.17,.62,.42,.32);tube(q,0x4b4f50,x-.09,y,z+.335,.16,.16,.02,12).rotation.x=PI/2;for(let i=0;i<4;i++)box(q,0xb4b0a4,x+.21,y-.12+i*.08,z+.335,.12,.03,.02);for(const s of [-1,1])lineOf(q,0x55585a,[x+s*.24,y-.24,z],[x+s*.24,y-.24,z+.34],.018);lineOf(q,0x2b2b2b,[x+.3,y,z+.1],[x+.44,y+.5,z+.02],.016)}
function tank(q,x,y,z){for(const s of [-1,1])box(q,0x8d8272,x+s*.36,y+.12,z,.16,.24,.9);tube(q,0x1d1f21,x,y+.8,z,.5,.53,1.12,14);for(const v of [.5,.8,1.1])tube(q,0x2a2d30,x,y+v,z,.545,.545,.04,14);tube(q,0x1d1f21,x,y+1.42,z,.18,.48,.14,14)}
function pigeon(q,x,y,z,c=0x8f959c){oval(q,c,x,y+.09,z,.13,.075,.07,1);oval(q,0x5a6470,x+.11,y+.17,z,.05,.055,.045,1);line(q,0x4b5058,[x-.08,y+.08,z],[x-.23,y+.05,z],.045,.02,4)}
function town(g,wall,paper){
  const M=new T.Matrix4()
  function house({x,z=FRONT,turn=0,w,floors,color,trim,shutter=0x6f8088,bays,arch,shops,balconies=[],deep=2.3,brick=0,ac=[],roof=1,off=0}){
    const q=group(g,x,0,z);q.rotation.y=turn;q.updateMatrix();const m=q.matrix.clone(),co=Math.cos(turn),si=Math.sin(turn),at=(u,y,v)=>[x+u*co+v*si,y,z-u*si+v*co]
    const picture=(name,u,y,v,a,b,t=0)=>paper.add(cells[name],at(u,y,v),a,b,turn+t),H=G+floors*F,dark=new T.Color(color).multiplyScalar(.62).getHex()
    wall.box(color,0,G+(H-G)/2,-.3-deep/2,w,H-G,deep,m,brick);wall.box(color,0,G/2,-1.2-(deep-.9)/2,w,G,deep-.9,m,brick)
    // A plinth to sit on, with a worn edge.
    wall.box(0xb8ab95,0,.2,.17,w,.4,.36,m);box(q,0x988c7a,0,.4,.19,w+.02,.04,.4)
    let u=-w/2
    for(const [i,shop] of shops.entries()){
      const a=w*shop.share,c=u+a/2,[kind,sign,room]=shop.is,open=kind==='open'||kind==='half';u+=a
      const hw=kind==='door'?1.05:a-.42,hh=kind==='door'?(arch?1.55:2):arch?1.5:1.86
      wall.add(bay(a,G,hw,.02,hh,arch).translate(c,0,0),color,m,brick)
      if(arch){wall.add(brow(hw/2,.13,.08).translate(c,.02+hh,0),trim,m);wall.box(trim,c,.02+hh+hw/2+.07,.06,.16,.24,.14,m);for(const s of [-1,1])wall.box(trim,c+s*(hw/2+.075),.02+hh-.04,.05,.2,.1,.12,m)}
      if(kind==='door'){picture(sign||'door1',c,.02+(arch?1.05:1),-.24,1.1,arch?2.1:2);for(let k=0;k<2;k++)wall.box(0xb3a68f,c,.05+.09*(2-k),.42+k*.2,1.2,.1+.18*(2-k)-.1,.22,m)}
      else if(open){
        // A real room: floor, sides, shelves at the back, a counter with jars, and packets on strings.
        picture(room,c,1.3,-1.16,hw+.3,2.3);for(const s of [-1,1])wall.box(0x7a6048,c+s*(hw/2+.08),1.2,-.74,.14,2.4,.88,m)
        wall.box(0x8f7d66,c,.12,-.7,hw,.26,1,m);wall.box(0x4c3d33,c,2.3,-.74,hw+.1,.06,.9,m)
        const cw=hw*.62,cx=c-hw*.14;box(q,0x7a5334,cx,.55,-.32,cw,.62,.34);box(q,0xa67c50,cx,.88,-.3,cw+.06,.05,.44)
        for(let k=0;k<cw/.2;k++){const v=cx-cw/2+.12+k*.2;if(k%3<2){tube(q,pick([0xe3d3a4,0xd9b45a,0xcfd8d2,0xc98a4a]),v,1.0,-.28,.066,.066,.19,8);tube(q,pick([0xb8432f,0x2f5f86,0xe0b23a]),v,1.11,-.28,.071,.071,.035,8)}else box(q,pick(washing),v,.97,-.3,.13,.13,.16)}
        for(let k=0;k<hw/.27-1;k++)for(let j=0;j<3;j++)hang(box(q,pick([0xd8452f,0xe9c23a,0x3f7f9a,0xe8e2cc,0xd97a2b,0xa8427a]),c-hw/2+.24+k*.27,1.78-j*.13-(k%2)*.05,-.1+between(-.03,.03),.12,.11,.02),{top:1.9,k:.08})
        tube(q,0x9b938a,c,2,-.12,.1,.1,hw,10).rotation.z=PI/2
        if(kind==='half')picture('shut1',c+hw*.24,1.45,-.13,hw*.5,.9)
      }else{picture(room||'shut1',c,1.02,-.15,hw,hh+.04);box(q,0x5b5f60,c,.1,-.11,hw,.06,.06);for(const s of [-.2,.2])box(q,0xb99a3e,c+s*hw,.16,-.08,.07,.1,.05)}
      if(sign&&kind!=='door'){box(q,0x4a3a2e,c,2.33,.09,a-.14,.58,.1);picture(sign,c,2.33,.146,a-.18,.54)
        // The lamp over the sign on its bent arm.
        for(const s of [-.28,.28]){line(q,0x3c3e40,[c+s*a,2.66,.05],[c+s*a,2.78,.42],.014,.014,4);tube(q,0x3c3e40,c+s*a,2.74,.44,.03,.1,.09,8)}}
      if(shop.awning){const [a1,b1]=shop.awning,s=group(q,c,1.86,.6);s.rotation.x=.42;const n=Math.round(a/.36);for(let k=0;k<n;k++){box(s,k%2?b1:a1,(k-(n-1)/2)*a/n*.96,0,0,a/n*.96,.025,1.05);hang(box(s,k%2?b1:a1,(k-(n-1)/2)*a/n*.96,-.08,.52,a/n*.92,.16,.02),{k:.6})}for(const k of [-1,1])line(q,0x6d665a,[c+k*a*.44,1.0,.02],[c+k*a*.44,1.68,1.04],.018,.018,5)}
    }
    // Upper floors: windows let into the wall with sills, hoods and open shutters; balconies in front of doors.
    const n=bays,bw=w/n
    for(let f=0;f<floors;f++){
      const y=G+f*F
      wall.box(trim,0,y+.02,.05,w+.1,.13,.16,m);wall.box(dark,0,y-.08,.02,w+.04,.07,.08,m)
      const balcony=balconies.filter(b=>b[0]===f)
      for(let i=0;i<n;i++){
        const c=-w/2+(i+.5)*bw,out=balcony.find(b=>i>=b[1]&&i<=b[2]),tall=!!out,hw=Math.min(bw-.36,tall?.92:.86),hh=tall?(arch?1.42:1.78):arch?.92:1.2,y0=tall?.08:.6,pic='win'+((i*3+f*5+Math.abs(Math.round(x))+off)%7)
        wall.add(bay(bw,F,hw,y0,hh,arch).translate(c,y,0),color,m,brick)
        const top=y+y0+hh+(arch?hw/2:0)
        picture(tall&&(i+f)%2?'door'+(1+(i+f)%3):pic,c,y+y0+(top-y-y0)/2,-.21,hw+.1,top-y-y0+.08)
        if(arch)wall.add(brow(hw/2,.1,.07).translate(c,y+y0+hh,0),trim,m)
        else{wall.box(trim,c,top+.1,.16,hw+.3,.07,.42,m);for(const s of [-1,1])wall.box(trim,c+s*(hw/2+.045),y+y0+hh/2,.02,.08,hh,.07,m)}
        if(!tall){wall.box(trim,c,y+y0-.05,.08,hw+.22,.08,.24,m);if((i+f+off)%4===1)plants(q,c-.2,y+y0,.1,2)}
        if((i*2+f+off)%3)for(const s of [-1,1]){const l=group(q,c+s*(hw/2+.02),y+y0+hh/2,.05);l.rotation.y=s*between(-1.25,-.35)+(s>0?0:0);box(l,shutter,s*hw*.23,0,0,hw*.46,hh*.96,.035);for(let k=0;k<3;k++)box(l,new T.Color(shutter).multiplyScalar(.72).getHex(),s*hw*.23,-hh*.32+k*hh*.32,.02,hw*.34,hh*.13,.012)}
      }
      for(const [,a,b,kind] of balcony){
        const x0=-w/2+a*bw+.1,x1=-w/2+(b+1)*bw-.1,mid=(x0+x1)/2,out=.86
        wall.box(trim,mid,y+.06,out/2,x1-x0+.1,.1,out+.06,m);for(let k=0;k<=(b-a+1)*2;k++)wall.box(trim,x0+.08+k*(x1-x0-.16)/((b-a+1)*2),y-.1,.2,.1,.24,.4,m)
        grille(q,x0,x1,y+.12,out,out,kind)
        for(let k=0;k<(x1-x0)/.46;k++)if(random()<.62)hang(box(q,pick(washing),x0+.3+k*.46,y+.66,out+.03,between(.28,.4),between(.5,.72),.015),{k:.17})
        plants(q,x1-.45,y+.12,out-.2,2);if(f<floors-1||kind)for(const s of [x0,x1])lineOf(q,0x5a5c58,[s,y+.9,out],[s,y+F,out],.02)
      }
    }
    for(const [f,u] of ac)cooler(q,u*w/2,G+f*F+.34,0)
    // Rain pipes, a row of meters and the wires that feed them.
    for(const s of [-1,1]){lineOf(q,0x6f6a60,[s*(w/2-.1),.2,.06],[s*(w/2-.1),H,.06],.045);for(let y=.7;y<H;y+=1.15)tube(q,0x4d4a45,s*(w/2-.1),y,.06,.06,.06,.06,6)}
    for(let k=0;k<3;k++)box(q,0x5d6163,w/2-.42-k*.2,1.7,.03,.15,.22,.1)
    // Cornice, parapet with posts, and what stands on a roof.
    wall.box(trim,0,H+.05,.06,w+.2,.16,.34,m);wall.box(dark,0,H-.07,.03,w+.06,.1,.16,m)
    for(let k=0;k<=n*2;k++)wall.box(trim,-w/2+.1+k*(w-.2)/(n*2),H+.42,.02,.14,.6,.14,m)
    wall.box(trim,0,H+.72,.02,w+.06,.09,.2,m);for(const s of [-1,1])wall.box(color,s*(w/2-.05),H+.35,-deep/2,.1,.6,deep,m)
    if(!roof)return at
    tank(q,-w*.26,H,-1.5);wall.box(color,w*.24,H+.95,-1.6,1.5,1.9,1.3,m,brick);wall.box(trim,w*.24,H+1.94,-1.6,1.7,.1,1.5,m);picture('door2',w*.24,H+.85,-.94,.7,1.5)
    for(const s of [-1,1])lineOf(q,0x6a6c68,[s*w*.36,H+.1,-.6],[s*w*.36,H+1.6,-.6],.022);lineOf(q,0x2b2b2b,[-w*.36,H+1.52,-.6],[w*.36,H+1.46,-.6],.008)
    for(let k=0;k<w/.6-1;k++)if(random()<.7)hang(box(q,pick(washing),-w*.32+k*.52,H+1.12,-.6,.4,.7,.015),{top:H+1.45,k:.2})
    lineOf(q,0x8d9294,[w*.42,H,-1],[w*.42,H+2.6,-1],.02);for(let k=0;k<4;k++)lineOf(q,0x8d9294,[w*.42-.3+k*.05,H+2.5-k*.14,-1],[w*.42+.3-k*.05,H+2.5-k*.14,-1],.01)
    for(let k=0;k<3;k++)pigeon(q,between(-w*.4,w*.4),H+.77,.02,pick([0x8f959c,0xd9d6cc,0x757d88]))
    return at
  }
  const own=(share,is,awning)=>({share,is,awning})
  // The far side, from the left: a shop-house, the tea house, a way through, an old family house, a yard, a store and the corner.
  house({x:-13.6,w:5.4,floors:3,color:0xecc678,trim:0xfaf0d6,shutter:0x7a5a42,bays:3,shops:[own(.36,['shut','salon']),own(.4,['open','tailor','roomTailor'],[0x4a5f86,0xe9dfc6]),own(.24,['door','stair'])],balconies:[[0,1,2,1],[2,0,1]],ac:[[1,-.72]]})
  const tea=house({x:-8.5,w:4.6,floors:2,color:0x9fc0cf,trim:0xf8f2e2,shutter:0x8a6a4c,bays:3,shops:[own(.76,['open','tea','roomTea']),own(.24,['door','door1'])],balconies:[[0,0,2]],ac:[[1,.3]],off:2})
  const old=house({x:-1,w:5.9,floors:2,color:0xf0dfc0,trim:0xfffaea,shutter:0x5f7480,bays:5,arch:true,shops:[own(.2,['shut','','shut2']),own(.2,['open','books','roomBooks']),own(.2,['door','door1']),own(.2,['door','door3']),own(.2,['shut','','shut1'])],balconies:[[0,1,3,1]],off:1})
  const store=house({x:9.15,w:4.8,floors:3,color:0xe3b9a4,trim:0xfbf1dc,shutter:0x6c7f8c,bays:3,shops:[own(.58,['open','store','roomStore'],[0xb98a3a,0xf0e6cc]),own(.42,['half','bread','roomBread'])],balconies:[[0,0,1],[1,1,2,1],[2,0,0]],ac:[[0,.72]],off:3})
  house({x:15.75,w:3.9,floors:3,color:0xffffff,brick:1,trim:0xe2d3b4,shutter:0x55706f,bays:2,shops:[own(.66,['open','pharmacy','roomPharmacy']),own(.34,['door','stair'])],balconies:[[0,0,0],[1,1,1]],ac:[[1,-.5]],off:4})
  // Behind the right-hand goal the lane ends at a row of shops; to the left it runs on.
  house({x:18.3,z:.6,turn:-PI/2,w:8.6,floors:3,color:0xc9b6d2,trim:0xf9f0e0,shutter:0x7a5f48,bays:5,shops:[own(.26,['half','cycle','roomBooks']),own(.18,['door','stair']),own(.3,['shut','','shut2'],[0x86614a,0xe9dcc0]),own(.26,['open','bread','roomBread'])],balconies:[[0,1,2],[1,3,4,1]],ac:[[0,.55],[2,-.4]],off:2})
  house({x:-19.4,w:5.6,floors:2,color:0xd2d3b2,trim:0xf8f0dc,shutter:0x86604a,bays:3,shops:[own(.4,['open','books','roomBooks'],[0x9a5a40,0xe9dfc6]),own(.36,['shut','cycle','shut2']),own(.24,['door','door2'])],balconies:[[0,0,1]],off:5})
  // Plainer houses with painted fronts: the second row, the far lane and both ends.
  const mass=(x,z,turn,w,h,i,deep=5)=>{
    const place=M.makeRotationY(turn).setPosition(x,0,z).clone(),c=[0xe0c088,0xa6bfcc,0xd8ada0,0xcfc3a6][i],co=Math.cos(turn),si=Math.sin(turn),[a,b,,d]=cells['far'+i],k=Math.min(1,h/11.5),u=Math.min(1,w/7.4)
    wall.box(c,0,h/2,-deep/2,w,h,deep,place);wall.box(0xe6dcc6,0,h+.2,-.1,w+.14,.5,.18,place)
    paper.add([a,b,510*u,d*k],[x+.02*si,h/2,z+.02*co],w,h,turn);for(const s of [-1,1])paper.add([a,b,340,d*k],[x+s*(w/2+.02)*co-deep/2*si,h/2,z-s*(w/2+.02)*si-deep/2*co],deep,h,turn+s*PI/2)
    const q=group(g,x,0,z);q.rotation.y=turn;tank(q,w*.2,h,-2)
  }
  mass(-13,-14.6,0,6.4,9.2,2);mass(-7.9,-14.8,0,3.6,7,3);mass(-1.9,-15,0,4.6,8.4,1);mass(-5.6,-27,0,5,3.4,0);mass(10.2,-14.8,0,4.6,9.6,0);mass(16.8,-14.4,0,5.4,8.6,3);mass(23.4,-9.35,0,6.6,8,1);mass(30.6,-9.35,0,6.8,10,2)
  mass(18.3,8.6,-PI/2,6.8,8.4,0);mass(18.3,15.6,-PI/2,6.8,6.4,1)
  mass(-25.6,-9.35,0,6.4,9.4,0);mass(-32.4,-9.1,0,6.6,6.6,2);mass(-37,-1.6,PI/2,8,6.8,3);mass(-37.4,6.4,PI/2,8,9.6,1)
  mass(-21.4,10.4,PI,6,7,1);mass(-28.6,10.2,PI,7,9,3);mass(-36,10.4,PI,7,6.6,0)
  // Roofs in the haze, so that something lies beyond every gap.
  for(let i=0;i<32;i++)wall.box(pick([0xb9a48a,0xa7aaa0,0xc2ad97,0xa69a94]),-54+i*3.5,2+random()*2.4,-36-random()*4,3.7,4+random()*4.8,4)
  return {tea,old,store}
}
const WALL=1.62
function yard(g,wall,paper,leaves){
  // A low wall with painted adverts and a gate, a mango tree leaning over it, and the mosque beyond.
  const x0=2.05,x1=6.7,z=-9.3,run=(a,b)=>{wall.box(0xffffff,(a+b)/2,WALL/2,z-.12,b-a,WALL,.24,undefined,1);wall.box(0xd8ccb2,(a+b)/2,WALL+.05,z-.12,b-a+.04,.12,.36);wall.box(0x9d917e,(a+b)/2,.12,z+.12,b-a,.24,.3)}
  run(x0,5.15);run(6.32,x1);paper.add(cells.ad2,[3.6,.94,z+.012],2.9,1.02);paper.add(cells.ad4,[6.51,1.0,z+.012],.34,.3)
  for(const x of [2.12,5.05,6.42]){wall.box(0xe0d5bc,x,1,z-.1,.3,2,.36);wall.box(0xf0e6cf,x,2.04,z-.1,.4,.12,.46);oval(g,0xe6dcc4,x,2.2,z-.1,.13,.15,.13,1)}
  for(let i=0;i<8;i++)lineOf(g,0x4d5f66,[5.24+i*.15,.1,z-.2],[5.24+i*.15,1.72+.12*Math.sin(i/7*PI),z-.2],.016);for(const y of [.2,.95,1.62])lineOf(g,0x4d5f66,[5.2,y,z-.2],[6.3,y,z-.2],.02)
  const mx=5.5,mz=-10.7
  limb(g,[mx,0,mz],[mx-.35,2.5,mz+.2],.3,.22,[0x5f4c3c,0x6e5946],.08)
  for(const [x,y,v] of [[-1.7,3.8,1.2],[1.4,4,.9],[-.6,4.7,-.5],[.7,4.8,-.2],[-.3,4,1.7]])limb(g,[mx-.3,2.35,mz+.15],[mx+x,y,mz+v],.14,.05,[0x5f4c3c,0x6e5946],.18)
  leaves.crown(mx-1.05,3.85,mz+1,1.45,.7,1.2,60,1);leaves.crown(mx+.95,4.05,mz+.8,1.35,.75,1.15,54,1,0,.96);leaves.crown(mx,4.6,mz+.3,1.75,.85,1.4,74,1.1,0,1.04)
  // The mosque, white, behind the second lane.
  const m=group(g,2.7,0,-20);m.scale.set(.86,.68,.86);m.updateMatrix();const P=m.matrix.clone(),w=0xf4efe2,c=0x7fa0a8
  wall.box(w,0,1.9,-1.8,7,3.8,3.6,P);wall.box(c,0,3.86,-1.8,7.2,.16,3.8,P)
  for(let i=0;i<5;i++){const x=(i-2)*1.32;wall.add(bay(1.32,3.6,.8,.1,1.9,true).translate(x,0,.32),w,P);box(m,0x3d5058,x,1.4,.04,.9,2.6,.05);wall.box(w,x-.66,4.15,-.1,.12,.5,.12,P)}
  for(const [x,r,y] of [[0,1.35,4.5],[-2.3,.8,4.1],[2.3,.8,4.1]]){tube(m,w,x,y-.3,-1.6,r*.96,r,.7,20);oval(m,c,x,y+.1,-1.6,r,r*1.02,r,2);line(m,c,[x,y+r*.8,-1.6],[x,y+r*1.42,-1.6],r*.22,.02,8);line(m,0xe7c65a,[x,y+r*1.3,-1.6],[x,y+r*1.85,-1.6],.035,.012,5);oval(m,0xe7c65a,x,y+r*1.55,-1.6,.08,.08,.08,1)}
  for(const x of [-3.9,3.9]){tube(m,w,x,3.6,.1,.4,.52,7.2,12);for(const y of [2.2,4.6,6.9]){tube(m,c,x,y,.1,.62,.5,.2,12);tube(m,w,x,y+.2,.1,.6,.6,.2,12)}tube(m,w,x,7.6,.1,.3,.36,1.1,10);oval(m,c,x,8.3,.1,.4,.52,.4,2);line(m,0xe7c65a,[x,8.7,.1],[x,9.3,.1],.03,.01,5)}
  // Washing and wires across the way through, and green things in the yard next to it.
  for(const [y,z] of [[3.1,-9.9],[4.4,-10.8]]){lineOf(g,0x2b2b2b,[-6.2,y,z],[-3.95,y-.05,z],.008);for(let i=0;i<4;i++)hang(box(g,pick(washing),-5.85+i*.5,y-.36,z,.38,between(.5,.72),.015),{top:y,k:.2})}
}
function wires(g){
  // Concrete poles, boxes and the famous tangle.
  const xs=[-18.6,-10.95,-3.55,6.95,13.75,20.5],z=-8.15
  for(const x of xs){tube(g,0x918a7e,x,3.7,z,.09,.15,7.4,8);for(const y of [5.5,6.6]){box(g,0x5a5148,x,y,z,1.3,.09,.1);for(const s of [-.5,0,.5])tube(g,0xe4e0d2,x+s,y+.12,z,.035,.045,.15,6)}
    box(g,0x4a5052,x,2.5,z+.16,.3,.42,.16);for(let i=0;i<6;i++)tube(g,0x33363a,x,3.6+i*.13,z,.15+random()*.05,.15+random()*.05,.04,8)}
  tube(g,0x7a8078,-3.55,5,z+.32,.28,.28,.8,12);for(let i=0;i<8;i++)box(g,0x636962,-3.55+Math.cos(i*.785)*.3,5,z+.32+Math.sin(i*.785)*.3,.05,.6,.05)
  const wire=(a,b,drop,r=.011,n=11)=>{let last=a;for(let i=1;i<=n;i++){const t=i/n,p=a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*t*(1-t)*drop:0));lineOf(g,0x202226,last,p,r,3);last=p}}
  for(let i=0;i<5;i++){
    for(const s of [-.5,0,.5])wire([xs[i]+s,6.75,z],[xs[i+1]+s,6.75,z],.4+random()*.3);for(let k=0;k<4;k++)wire([xs[i],3.72+k*.2,z+.1],[xs[i+1],3.7+k*.2+random()*.2,z+.1],.12+random()*.34,.006+random()*.007)
  }
  for(const [x,to] of [[-10.95,[[-13,4.9,-9.3],[-8.6,4.7,-9.3],[-12,2.9,-9.3],[-16,5.2,-9.3]]],[-3.55,[[-6.4,4.8,-9.35],[-2.4,4.95,-9.3],[1,5,-9.3],[-4.9,5.6,-14.6]]],[6.95,[[8,4.9,-9.3],[10.6,5.1,-9.3],[1.9,5,-9.3],[4.6,3.8,-14.6]]],[13.75,[[14.6,5,-9.3],[11.4,4.9,-9.3],[17,4.9,-9.3]]]])for(const b of to)for(let k=0;k<2;k++)wire([x,4.1+random()*.5,z],[b[0]+k*.2,b[1]-k*.16,b[2]],.15+random()*.25,.007,8)
  for(const [x,y] of [[-8,4.13],[-7.7,4.1],[-7.1,4.07],[1.2,4.02],[1.55,4.02],[10.2,4.12]]){oval(g,0x25262b,x,y,z+.1,.13,.07,.06,1);oval(g,0x565a62,x+.11,y+.08,z+.1,.05,.05,.045,1);line(g,0x25262b,[x-.08,y,z+.1],[x-.24,y-.05,z+.1],.04,.015,4)}
}
// Kerbs, open drains with slabs over them, the footpath, grates and heaps in the corners.
function edges(g){
  for(const n of [-1,1]){
    for(let i=0;i<80;i++){const x=-16+i*.4;box(g,pick([0x9a6a54,0x8a5a48,0xa5765d,0x7f5546]),x+.2,.045,n*7.86,.38,.1+random()*.025,.13)}
    box(g,0x24282a,0,.012,n*8.02,32,.012,.2)
    for(let i=0;i<46;i++){const x=-15.65+i*.7;box(g,pick([0xb0a592,0xa39885,0xbcb09a,0x98907f]),x,.06,n*8.21,.67,.13+random()*.03,.16);if(noise(x*1.7,n*3)>-.02){const s=box(g,pick([0xb0a592,0x9d9382,0xbcb09a]),x,.12,n*8.02,.62,.05,.34);s.rotation.set(0,(random()-.5)*.1,(random()-.5)*.03)}}
  }
  for(let i=0;i<44;i++)for(let j=0;j<2;j++)box(g,pick([0xaea18d,0xa69a87,0xb7ab96,0x9d9280]),-15.7+i*.73,.075,-8.58-j*.53,.71,.14+random()*.018,.51)
  for(let i=0;i<6;i++){const x=-13.6+i*5.3;box(g,0x26262a,x,.013,-7.6,.84,.012,.3);for(let j=0;j<11;j++)box(g,0x5a5651,x-.36+j*.072,.022,-7.6,.03,.014,.3)}
  // The near side: a wider footpath with things put down on it, all low, because the cameras look over it.
  for(let i=0;i<44;i++)for(let j=0;j<4;j++)if(noise(i*.9,j*2.1)>-.33)box(g,pick([0xaea18d,0xa69a87,0xb7ab96,0x9d9280]),-15.7+i*.73,.07,8.6+j*.62,.71,.13+random()*.02,.6)
  for(const [x,z,n] of [[-12.4,9.6,26],[7.2,9.9,34]])for(let i=0;i<n;i++)box(g,pick([0x9a5a45,0xa9674f,0x8a4f3e]),x+(i%7)*.25+random()*.03,.19+Math.floor(i/14)*.1,z+(Math.floor(i/7)%2)*.14,.23,.09,.12)
  for(const [x,z,r] of [[1.6,10.1,.8],[-6.2,10,.6]]){const s=oval(g,0xcdb68c,x,.1,z,r,.3,r*.75,2);s.castShadow=false}
  for(let i=0;i<10;i++){const s=box(g,pick([0x3a2a20,0x2f6fae,0xb8452f,0x6b4a2f]),-2.6+random()*1.4,.16,8.7+random()*.5,.09,.035,.21);s.rotation.y=random()*TAU}
  for(const [i,c] of [0x2f4f8f,0x8a3a2c,0x5a7d5a].entries()){const s=box(g,c,-3.4+i*.36,.28,8.75+(i%2)*.14,.27,.3,.14);s.rotation.set(-.4,random()-.5,.1)}
  // The pitch ends at a strip of brick on edge, and the lane goes on behind it.
  for(const s of [-1,1])for(let i=0;i<46;i++)box(g,pick([0x9a6a54,0x8a5a48,0xa5765d,0x7f5546]),s*16.02,.03,-8.6+i*.38,.2,.08,.36)
}
// Small things lying about, and what grows at the foot of the walls.
function litter(scene){
  const o=new T.Object3D(),col=new T.Color(),spot=()=>{const u=random();return u<.5?[between(-16,16),-between(6.95,8.1)]:u<.74?[between(-16,16),between(7,8.8)]:[pick([-1,1])*between(13.4,16.4),between(-7.6,8)]}
  const many=(geo,mat,n,place,tones)=>{const m=new T.InstancedMesh(geo,mat,n);for(let i=0;i<n;i++){place(i);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.set(tones(i)))}m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m}
  // Stones, fallen leaves and scraps of paper are one eight-sided shape, round or pressed flat.
  const flatTones=[0xa8782f,0x8a5a25,0xc39a3d,0x75682c,0x6f7a35,0x9a6a30,0xe6dfcc],stoneTones=[0x8d8174,0xa89a86,0x6f6660,0x9a6a54,0xb9aa90]
  const bits=many(new T.OctahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),1700,i=>{
    const [x,z]=spot(),leaf=i%5<2,r=leaf?.03+random()*.035:.01+random()**4*.045;o.position.set(x,leaf?.016:r*.4,z);o.rotation.set(leaf?(random()-.5)*.6:0,random()*TAU,leaf?(random()-.5)*.6:0);o.scale.set(r*1.4,leaf?.004:r*.8,leaf?r*.7:r)
  },i=>pick(i%5<2?flatTones:stoneTones))
  // Weeds in tufts, rooted in the cracks, swaying.
  const q=[],n=[],c=[];for(let i=0;i<7;i++){const a=i*.9,h=.6+(i*37%10)/18,x=Math.cos(a)*.12,z=Math.sin(a)*.12;q.push(x-.05,0,z,x+.05,0,z,x*3.4,h,z*3.4);n.push(0,1,0,0,1,0,0,1,.2);c.push(.42,.5,.36,.42,.5,.36,1.15,1.1,.85)}
  const blade=new T.BufferGeometry();for(const [k,a] of [['position',q],['normal',n],['color',c]])blade.setAttribute(k,new T.Float32BufferAttribute(a,3))
  const green=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  gusty(green,'weeds',v=>v.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 root=instanceMatrix[3].xyz;float g=gustAt(root.xz),ride=clock*4.+root.x*1.7+root.z;vec2 lean=position.y*vec2(.06+.62*g+.07*sin(ride),.16*g+.06*sin(ride*1.7));
    transformed.x+=dot(normalize(instanceMatrix[0].xz),lean);transformed.z+=dot(normalize(instanceMatrix[2].xz),lean);transformed.y-=position.y*.14*g;`),s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')})
  const weeds=many(blade,green,1300,i=>{
    const u=i%10;let x=between(-16,16),z=u<3?-7.76+between(-.05,.05):u<5?-9.05-random()*.12:u<8?7.74+between(-.08,.08):8.4+random()*1.6,h=.1+random()**2*.24
    if(u===9){x=pick([-1,1])*(16.16+random()*.12);z=between(-7.5,8.5)}
    if(noise(x*.9,z*2+u)<-.03&&u<8)h*=.45;if(u<5&&x>-10&&x<-7.2)h*=.3
    o.position.set(x,0,z);o.rotation.set(0,random()*TAU,0);o.scale.set(h*1.3,h,h*1.3)
  },()=>pick([0x7c9a3f,0x5f8636,0x9aab4e,0x4f7030,0xb0b05a]))
  return [bits,weeds]
}
// The dog of the lane, asleep in the sun.
function dog(g,x,z,turn){
  const c=group(g,x,.1,z),t=0xb98a55;c.rotation.y=turn;oval(c,t,0,.13,0,.3,.13,.17,1);oval(c,t,.24,.14,.03,.15,.12,.13,1);oval(c,t,.42,.12,.12,.1,.085,.085,1);line(c,t,[.48,.1,.14],[.6,.07,.17],.05,.035,6);oval(c,0x2a2220,.61,.075,.175,.02,.02,.02)
  for(const s of [-1,1]){line(c,0x8f6a40,[.4,.18,.12+s*.06],[.37,.1,.12+s*.12],.035,.015,5);line(c,t,[.2,.06,.1+s*.05],[.46,.03,.24+s*.05],.035,.025,6);line(c,t,[-.16,.07,.08+s*.03],[.06,.03,.24+s*.05],.045,.025,6)}line(c,t,[-.28,.1,0],[-.36,.03,.24],.03,.02,5)
}
function cart(g,x,z,turn){
  // A thela: a flat hand cart with sacks and a basket of oranges.
  const c=group(g,x,0,z);c.rotation.y=turn
  for(const s of [-1,1])wheel(c,0,.36,s*.5,.36);for(let i=0;i<6;i++)box(c,i%2?0xa57a45:0x8d6238,0,.72,-.4+i*.16,2,.05,.15);for(const s of [-1,1]){line(c,0x7a5434,[-1,.68,s*.36],[1.75,.74,s*.3],.035,.03,6);box(c,0x7a5434,-.85,.36,s*.36,.07,.7,.07)}line(c,0x7a5434,[1.7,.74,-.34],[1.7,.74,.34],.028,.028,6)
  for(const [x,y,z,t] of [[-.55,.9,-.12,.1],[-.5,.92,.24,-.2],[-.52,1.16,.05,.4],[.02,.9,.14,-.1]]){const s=oval(c,pick([0xcdb98a,0xbfa878,0xd8c79c]),x,y,z,.36,.17,.22,1);s.rotation.y=t}
  tube(c,0xa8854a,.62,.82,0,.32,.24,.18,12);for(let i=0;i<13;i++)oval(c,pick([0xe08a2a,0xd97a1f,0xe9a03a]),.62+Math.cos(i*2.4)*.055*Math.sqrt(i)*1.1,.94+(i<5?.06:0),Math.sin(i*2.4)*.055*Math.sqrt(i)*1.1,.07,.07,.07,1)
}

export function lane(root){
  const scene=group(root);scene.scale.setScalar(K);root.fog.density=.0105
  const {mirror,main,outer,lightLand}=ground(scene),mat=paint(),paper=new Paper(),wall=new Masonry(),leaves=new Leaves()
  // Everything solid ends up in one mesh, whether it grows with the pitch ("g") or keeps its size ("life").
  const all=group(root),g=group(all);g.scale.setScalar(K)
  const life=group(all),frames=group(all),k=K,folk=[]
  town(g,wall,paper);yard(g,wall,paper,leaves);const cables=group(g);wires(cables);cables.traverse(m=>m.userData.fine=true);edges(g);lighting(g,0)
  bunting(g,-10.9,-3.6,4.5,-8,true);bunting(g,-3.6,6.7,4.4,-7.9,true);bunting(g,6.7,13.7,4.5,-8,true)
  // Posters on doors, piers and poles.
  for(const [i,x,y,z,t] of [[0,-15.95,1.2,-9.33,0],[5,-11.02,1.15,-9.33,0],[3,-3.72,1.25,-9.03,0],[1,1.72,1.2,-9.33,0],[7,6.92,1.3,-9.33,0],[2,2.28,1.35,-9.27,0],[8,4.9,.9,-9.27,0]])paper.add(cells['bill'+i],[x,y,z],.36,.5,t)
  const foliage=leaves.done(scene),small=[...litter(scene),blown(scene)];gusty(foliage.material,'leaves',v=>v.replace('float gust=.55+.45*sin(clock*.47+position.x*.23+position.z*.3),','float gust=.25+1.1*gustAt(position.xz),').replace('transformed.x+=sway','transformed.x+=sway*1.7*gust;transformed.x+=sway'));wall.done(scene,plaster(),bricks())

  // Things that keep their size. "far" is just outside the far touchline, "end" outside a goal line.
  const far=-Z*k-.62,front=FRONT*k,end=X*k+1.85,deep=-8.24*(k-1)
  stall(group(life,0,0,deep),-8.6*k)
  rickshaw(life,11.1*k,-8.35*k).rotation.y=.12;rickshaw(life,-17.6*k,-5.7*k).rotation.y=.5;rickshaw(life,17*k,6.4*k).rotation.y=2.2
  cart(life,4.5*k,-8.45*k,.08);cart(life,-20.5*k,2.4*k,1.2);bicycle(life,-12.3*k,-8.5*k);bicycle(life,7.6*k,-8.72*k);bicycle(group(life,0,0,0),14.4*k,-8.6*k)
  dog(life,-6.6*k,-8.45*k,.4);dog(life,4.4*k,8.75*k,2.8)
  crates(life,-6.75*k,-8.9*k);crates(life,9.9*k,-8.95*k);drums(life,-15.7*k,-8.8*k);drums(life,16.6*k,-7.5*k)
  bench(life,-12.9*k,-8.35*k,1.7);bench(life,1.05*k,-8.4*k,1.7)
  for(const s of [-1,1]){box(life,0xa39885,s*(end+.3),.2,0,.32,.4,8.4*k);box(life,0xbcb09a,s*(end+.3),.42,0,.38,.05,8.5*k)}
  // A bamboo rail closes the open end of the lane.
  for(let i=0;i<7;i++)bamboo(life,[-16.5*k,0,(-7+i*2.4)*k],[-16.5*k,1.2,(-7+i*2.4)*k],.045);for(const y of [.6,1.12])bamboo(life,[-16.5*k,y,-7.1*k],[-16.5*k,y,7.5*k],.035)

  const add=(x,z,turn,mood,{y=0,...how}={})=>folk.push({g:person(null,0,0,0,{sit:mood===MOOD.sit&&!how.floor,...how}),x,y,z,turn,mood,seed:random()*9,keen:.5+random()*.5})
  const sit=(x,z,turn,y=0)=>add(x,z,turn,MOOD.sit,{y,scale:.97}),stood=[MOOD.stand,MOOD.wave,MOOD.stand,MOOD.clap,MOOD.stand,MOOD.point,MOOD.stand]
  const stand=(i,x,z,turn,scale=.94+random()*.12,y=0)=>{const m=scale<.8?i%2?MOOD.point:MOOD.wave:stood[i%7];add(x,z,turn,m,{scale,y,arms:m===MOOD.stand?i%3?.5:0:0})},turn=()=>(random()-.5)*.5
  let n=0
  // In groups along the far touchline, with gaps that leave the shops open to view.
  for(const [at,...who] of [[-14.6,0,.8],[-11.4,0,.85],[-6.6,0,.8],[-3.6,0,.75],[2.2,0,.85],[6.6,0,.8,1.55],[9.4,0],[12.3,0,.8]])for(const x of who)stand(n++,at*k+x,far-random()*.5,turn(),random()<.24?.66+random()*.12:undefined)
  for(const [at,...who] of [[-9.9,0],[-5,0,.8],[.6,0,.75],[7.9,0],[11,0,.8]])for(const x of who)add(at*k+x,far-.1-random()*.25,turn(),MOOD.sit,{floor:true,scale:random()<.4?.76:1})
  // On benches, on the plinths and steps, on the wall of the yard, and shopkeepers in their doors.
  for(const x of [-.5,.3])sit(-12.9*k+x,-8.3*k,turn());for(const x of [-.45,.4])sit(1.05*k+x,-8.35*k,turn());sit(-8.9*k,-7.12+deep,.2);sit(-8.2*k,-7.12+deep,-.15)
  for(const x of [-3.35,-1.75,-.15])sit(x*k,front+.4,turn(),.08);for(const x of [2.9,4.1])sit(x*k,front-.02,turn()*.6,(WALL+.11)*k-.42)
  for(const [x,z] of [[-8.7,-9.95],[-13.3,-9.95],[8.7,-9.95],[15.2,-9.95]])add(x*k,z*k,turn(),MOOD.stand,{y:.24*k,arms:.5});add(-5.1*k,-10.4*k,0,MOOD.stand);add(12.6*k,-9.6*k,.2,MOOD.stand,{arms:.5});add(5.6*k,-8.75*k,.1,MOOD.stand)
  // Leaning over the rails of the balconies.
  const floor=(G+.11)*k,rail=front+.6*k
  for(const [x,f,m] of [[-13.4,0,MOOD.wave],[-12,0,MOOD.stand],[-9.7,0,MOOD.point],[-1.6,0,MOOD.wave],[-.2,0,MOOD.stand],[8.9,0,MOOD.wave],[14.8,0,MOOD.stand],[9.9,1,MOOD.clap],[-14.6,2,MOOD.wave]])add(x*k,rail,turn(),m,{y:floor+f*F*k,arms:m===MOOD.stand?.5:0})
  for(const s of [-1,1]){for(const z of [-3.8,-2.7,.2,2.6,3.9])sit(s*(end+.25),z*k+turn(),-s*PI/2,.01);for(const z of [-6.4,-5.2,5.3,6.3])stand(n++,s*(end+.1),z*k,-s*PI/2+turn())}
  for(const z of [-3.2,3.6])stand(n++,17.5*k,z*k,-PI/2+turn());for(const z of [-2.4,4.6])stand(n++,-16.9*k,z*k,PI/2+turn())
  people(root,folk);cloths(all)
  const nets=[goal(root,frames,-1,false),goal(root,frames,1,false)]
  // Cables and fittings no longer than a forearm go into a mesh of their own, which casts no shadow and is not mirrored.
  const box3=new T.Box3(),size=new T.Vector3();all.updateWorldMatrix(true,true)
  const fine=shape(all,bake(all,true,null,m=>{
    m.geometry.boundingBox||m.geometry.computeBoundingBox();box3.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).getSize(size)
    return m.userData.fine?size.y<3:size.length()<.62
  }),batchMat,0,0,0);fine.castShadow=false;batch(all,true)
  paper.done(scene,mat)
  // A rickshaw passes behind the houses now and then: seen through the lane, over the wall and at the corner.
  const ride=traffic(root,{z:-12.6*k,from:-10*k,to:22*k,secs:11,every:31})
  // The puddles show the walls, the people and the sky, and leave out what is too small or too flat to be seen in them.
  mirror.material.uniforms.night=night
  // They are drawn again every third frame, or at once when the camera jumps.
  const shown=mirror.onBeforeRender,last=new T.Vector3(1e9,0,0),hidden=[outer,main,foliage,fine,...small],was=[];let turnOf=0,found=false
  mirror.onBeforeRender=function(r,sc,camera){
    if(turnOf++%3&&last.distanceToSquared(camera.position)<.25)return
    last.copy(camera.position)
    // Lines, points and flat marks on the ground are found once the players and the ball are there.
    if(!found){found=true;sc.traverse(m=>{if(m.isLine||m.isPoints||m.isMesh&&!m.castShadow&&m.material.depthWrite===false&&m.renderOrder!==9&&m.renderOrder!==4)hidden.push(m)})}
    for(let i=0;i<hidden.length;i++){was[i]=hidden[i].visible;hidden[i].visible=false}
    shown.call(this,r,sc,camera);for(let i=0;i<hidden.length;i++)hidden[i].visible=was[i]
  }
  return {mirror,
    night(v){lightLand(v);mat.emissiveIntensity=v*1.15;foliage.material.color.setScalar(1-.3*v);for(const net of nets)net.night(v)},
    animate(game,t){gale.value=game.elapsed;mirror.material.uniforms.clock.value=t;for(const net of nets)net(game,t);ride(game,t)}}
}
