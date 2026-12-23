// The people of the Painted look: the players, on the same skeleton as those of the Real look, and the crowd.
import * as T from 'three'
import {box,oval,line,shape,group,PI,random,pick} from './art.mjs'
import {INK,inkMat,thrifty} from './look.mjs'
import {night} from './sky.mjs'
import {shape as bodyOf,skeleton,lettering,dress,alive,vertexPars,vertexBody,fragmentPars} from './body.mjs'
const tau=PI*2,{cos,sin}=Math

// ---- Kits. Shobuj: green and red over cream shorts. Lal: red and yellow over navy shorts. The goalkeepers wear
// yellow and violet, so that nobody takes them for an outfield player.
const KIT=[
  {shirt:'#00ba91',dark:'#027c77',trim:'#fff6bf',ink:'#fffdfa',edge:INK,shorts:'#fff5da',stripe:'#079c87',sock:'#fff6dd',cloth:['#e8322b','#fff3cf','#9c1a22']},
  {shirt:'#ff4926',dark:'#c92226',trim:'#ffda61',ink:'#fff6d8',edge:INK,shorts:'#204176',stripe:'#ffb52e',sock:'#fff6dd',cloth:['#2f56c4','#ffd23e','#fff3cf']},
  {shirt:'#ffb81c',dark:'#ee8a12',trim:'#0b9a5b',ink:'#2b1320',edge:'#ffe9a8',shorts:'#1f2b45',stripe:'#ffb81c',sock:'#ffb81c',cloth:['#fff6dd','#0b9a5b','#e8322b'],glove:'#ff6a2b'},
  {shirt:'#7b3fc4',dark:'#4f2392',trim:'#ffd23e',ink:'#fff6d8',edge:INK,shorts:'#241c44',stripe:'#ffd23e',sock:'#7b3fc4',cloth:['#ffd23e','#e8322b','#fff3cf'],glove:'#fff0c8',cap:'#e8322b'}]
// A flower as rickshaw painters make them: round petals, dark outline, one light stroke each.
export function rose(g,x,y,r,a='#e8322b',b='#ff8a5c'){
  g.lineWidth=Math.max(1,r*.1);g.strokeStyle=INK
  for(let i=0;i<6;i++){const t=i*tau/6;g.fillStyle=a;g.beginPath();g.arc(x+cos(t)*r*.6,y+sin(t)*r*.6,r*.42,0,tau);g.fill();g.stroke();g.fillStyle=b;g.beginPath();g.arc(x+cos(t)*r*.66-r*.08,y+sin(t)*r*.66-r*.1,r*.17,0,tau);g.fill()}
  g.fillStyle='#ffc92e';g.beginPath();g.arc(x,y,r*.33,0,tau);g.fill();g.stroke()
}
// Builds a player: the shared body of body.mjs in flat tones and outlines.
export function figure(parent,p){
  const kit={...KIT[p.gk?2+p.team:p.team]},s=skeleton()
  if(p.look===4)kit.shorts='#2f56c4'
  if(p.look===1)kit.cloth=['#ffc22e','#d42a2a','#fff3cf']
  const own=dress(p,kit),mat=inkMat({map:lettering(p)},{shine:.3,width:.68}),draw=mat.onBeforeCompile
  mat.onBeforeCompile=o=>{
    draw(o);Object.assign(o.uniforms,own,{night})
    o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>'+vertexPars).replace('#include <begin_vertex>','#include <begin_vertex>'+vertexBody)
    // By night a little moonlight along the edges lifts the figures off the ground.
    o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nuniform float night;\n'+fragmentPars.replaceAll('LIDS','.0011').replaceAll('BROWS','.0012'))
      .replace('#include <map_fragment>','diffuseColor.rgb=paint(map)*mix(vec3(.66,.5,.56),vec3(1.),smoothstep(.62,.72,vKit.y));')
      .replace('#include <opaque_fragment>',`
      float rim=smoothstep(.38,.86,1.-dot(normal,normalize(vViewPosition)))*(1.-inkAt)*smoothstep(.3,.75,vKit.y)*smoothstep(-.38,.7,dot(normal,vec3(-.78,.61,-.1)));
      outgoingLight+=rim*mix(vec3(.33,.24,.12),vec3(.34,.2,.29),night);outgoingLight+=diffuseColor.rgb*.16*night*(1.-inkAt);
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'player'
  const mesh=new T.SkinnedMesh(bodyOf(p,true),mat);mesh.castShadow=mesh.receiveShadow=true
  thrifty(mesh);mesh.frustumCulled=false;mesh.add(s.root);mesh.bind(new T.Skeleton(s.bones));parent.add(mesh)
  const height=[1.013,.983,1.046,1.009,.975,1.033][p.i%6]
  mesh.scale.set(height*[1.044,1.01,.986,1.089,1.07,.976][p.i%6],height,height*1.036)
  return {mesh,...s,height,express:alive(own)}
}

// ---- The crowd: rounder and simpler, one colour to each piece, merged and moved by life.mjs.
const shirts=[0xe5342b,0x1f86c9,0xffbf1f,0x18a05e,0xfff0cf,0x8d46c9,0xff7d2a,0x2b4aa8,0x24b3ad,0xe8467c],wraps=[[0x2f55a8,0xffd23e],[0xb8322f,0xfff0cf],[0x1d7f63,0xffd23e],[0x7a3fa0,0xf6b3c9],[0xe08a24,0x7a1f2a],[0x2a3a55,0x7fd1d8]]
const skins=[0xc67f4c,0xa5623a,0x8d4f2f,0xb8733f,0xcf8d58],darkHair=0x231a2c
const cache=new Map(),keep=(k,fn)=>{if(!cache.has(k))cache.set(k,fn());return cache.get(k)}
// A turned form: pairs of radius and height, a little flatter from front to back.
function turned(g,name,rows,c,x,y,z,k=1,deep=.72,n=8){
  const m=shape(g,keep(name+n,()=>new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(Math.max(r,.0005),h)),n)),c,x,y,z);m.scale.set(k,k,k*deep);return m
}
const round=(g,c,x,y,z,w,h,d,n=8,m=5)=>{const s=shape(g,keep('ball'+n+m,()=>new T.SphereGeometry(1,n,m)),c,x,y,z);s.scale.set(w,h,d);return s}
// Eyes and mouth are flat discs that lie on the face.
const disc=(g,c,x,y,z,w,h,turn=0,n=8)=>{const s=shape(g,keep('disc'+n,()=>new T.CircleGeometry(1,n)),c,x,y,z);s.scale.set(w,h,1);s.rotation.y=turn;return plain(s)}
const plain=m=>{m.userData.ink=0;return m}
const SHIRT=[[.001,-.03],[.168,-.02],[.176,.1],[.168,.26],[.19,.42],[.172,.51],[.1,.565],[.055,.6]],LUNGI=[[.001,.01],[.2,0],[.212,.04],[.196,.3],[.172,.62],[.16,.72]],SARI=[[.001,.01],[.232,0],[.24,.04],[.205,.32],[.178,.62],[.158,.74]],LONG=[[.001,-.34],[.2,-.335],[.196,-.2],[.176,.05],[.17,.26],[.19,.42],[.17,.51],[.1,.565],[.055,.6]]
const UPPER=[[.001,.36],[.166,.62],[.001,1]]
export function spectator(parent,x,z,turn,{scale=1,sit=false,floor=false,run=false,arms=0}={}){
  const g=parent?group(parent,x,0,z):new T.Group();g.rotation.y=turn;g.scale.setScalar(scale)
  const child=scale<.8,who=run?'boy':child?pick(['boy','boy','girl']):pick(['lungi','lungi','man','man','man','elder','sari','sari','girl'])
  const woman=who==='sari'||who==='girl',c=pick(shirts),[w1,w2]=pick(wraps),skin=pick(skins),hip=floor?.15:sit?.47:.84
  // Below the waist.
  if(floor)for(const s of [-1,1]){const m=round(g,w1,s*.15,.12,.14,.1,.095,.24);m.rotation.y=s*.75;round(g,skin,-s*.07,.06,.31,.055,.045,.08,7,5)}
  else if(run)for(const s of [-1,1]){
    const part=[s<0?4:5,s*.09,hip]
    line(g,w1,[s*.09,hip+.02,0],[s*.09,.42,0],.075,.062,6).userData.part=part;line(g,skin,[s*.09,.44,0],[s*.09,.07,0],.048,.036,7).userData.part=part;round(g,skin,s*.09,.045,.04,.05,.045,.095,7,5).userData.part=part
  }else if(sit){
    if(who==='man'||who==='boy')for(const s of [-1,1]){line(g,w1,[s*.1,hip,.0],[s*.105,hip,.4],.088,.074,8);line(g,w1,[s*.105,hip+.02,.4],[s*.105,.1,.4],.075,.055,8)}
    else{round(g,w1,0,hip,.17,.2,.105,.29);const m=turned(g,'lap',[[.001,0],[.17,.01],[.165,.3],[.15,.44],[.001,.5]],w1,0,.02,.36,1,.62);plain(turned(g,'hem',[[.178,0],[.178,.05]],w2,0,.06,.36,1,.64))}
    for(const s of [-1,1])round(g,woman?0xb8322f:0x3a2430,s*.1,.045,.45,.055,.045,.1,6,4)
  }else{
    if(who==='lungi'||who==='elder'){
      turned(g,'lungi',LUNGI,w1,0,.12,0);for(const h of [.05,.2,.35])plain(turned(g,'check'+h,[[.214-h*.09,h],[.213-h*.1,h+.035]],w2,0,.12,0,1.012))
    }else if(who==='sari'){turned(g,'sari',SARI,c,0,.08,0);plain(turned(g,'border',[[.243,.012],[.247,.085]],w2,0,.08,0,1.012))}
    else if(who==='girl')for(const s of [-1,1])line(g,w1,[s*.085,hip-.1,0],[s*.09,.1,0],.09,.062,6)
    else for(const s of [-1,1])line(g,w1,[s*.085,hip+.02,0],[s*.095,.07,0],.088,.068,6)
    for(const s of [-1,1])round(g,who==='lungi'||child?skin:0x3a2430,s*.09,.045,.06,.056,.045,.1,6,4)
  }
  // Above it: a shirt, the long panjabi of an old man, a kameez or the blouse of a sari.
  const top=who==='sari'?w1:who==='elder'?0xfff6e0:c
  if((who==='elder'||who==='girl')&&!sit&&!floor)turned(g,'long',LONG,top,0,hip+.0,0,.98);else turned(g,'shirt',SHIRT,top,0,hip,0,.98)
  if(who==='man'||who==='boy')if(random()<.5)plain(turned(g,'chest',[[.186,.24],[.19,.33]],w2,0,hip,0,1.0))
  if(woman){
    // The end of the sari, or the orna, over one shoulder and across the chest.
    const cloth=who==='sari'?c:w2,m=shape(g,keep('fold',()=>new T.TorusGeometry(.205,.052,4,11)),cloth,-.01,hip+.3,0);m.rotation.set(PI/2,.72,0);m.scale.set(1,.78,1.3)
  }
  if(who==='lungi'&&random()<.5)for(const s of [-1,1]){const m=plain(round(g,pick([0xe5342b,0x18a05e]),s*.105,hip+.38,.09,.032,.17,.05,7,5));m.rotation.z=-s*.12}
  // The head, one and a third times life size, with a painted face.
  const H=[],on=m=>{H.push(m);return m},hy=hip+.755
  on(round(g,skin,0,hy,.01,.142,.158,.142,10,7))
  for(const s of [-1,1]){
    on(disc(g,0xfffaf0,s*.056,hy+.015,.149,.036,.042,s*.36,8));on(disc(g,0x2b1320,s*.052,hy+.012,.156,.02,.027,s*.36,6))
    const b=on(plain(box(g,who==='elder'?0xe8e2da:darkHair,s*.054,hy+.074,.135,.062,.014,.014)));b.rotation.z=-s*.16
    on(plain(round(g,skin,s*.144,hy-.01,0,.02,.036,.022,4,3)))
  }
  on(plain(round(g,skin,0,hy-.024,.152,.018,.02,.02,5,3)))
  const smile=random()<.5;{const m=on(disc(g,0x7a1420,0,hy-.078,.142,smile?.044:.032,smile?.026:.011,0,7));m.rotation.x=.3}
  if(who==='elder'){on(round(g,0xf3eee6,0,hy-.115,.075,.092,.085,.07,8,5));on(turned(g,'tupi',[[.144,0],[.142,.06],[.09,.1],[.001,.108]],0xfffdf5,0,hy+.07,-.004,1,1))}
  else if(!woman&&!child&&random()<.45)on(plain(round(g,darkHair,0,hy-.048,.137,.05,.015,.018,8,4)))
  if(who==='sari'){const v=on(round(g,c,0,hy+.024,-.03,.168,.176,.16,10,7));v.rotation.x=-.3;on(plain(round(g,0xe5342b,0,hy+.07,.148,.012,.012,.008,5,4)))}
  else if(who==='girl'){on(round(g,darkHair,0,hy+.038,-.024,.158,.158,.15,9,6)).rotation.x=-.24;for(const s of child?[-1,1]:[0])on(round(g,darkHair,s*.15,hy-(s?.03:.17),s?-.03:-.13,.042,s?.075:.2,.045,7,6))}
  else if(who!=='elder'){
    on(round(g,darkHair,0,hy+.044,-.022,.153,.145,.147,9,6)).rotation.x=-.22
    const cut=random();if(cut<.3)for(let i=0;i<5;i++)on(plain(round(g,darkHair,(i-2)*.052,hy+.155-Math.abs(i-2)*.02,.05,.046,.042,.052,5,3)));else if(cut<.55){const m=on(round(g,darkHair,.03,hy+.15,.072,.1,.045,.075,8,5));m.rotation.z=-.25}
    else if(cut<.75){on(turned(g,'hat',[[.156,0],[.15,.07],[.09,.125],[.001,.135]],c,0,hy+.052,-.012,1,1));on(round(g,w2,0,hy+.06,.145,.1,.014,.085,9,4))}
  }
  for(const m of H)m.userData.part=[1,0,0]
  for(const s of [-1,1]){
    // arms: 0 hangs, .5 is folded forward
    const part=arms?undefined:[s<0?2:3,s*.19,hip+.5],a=arms===.5?[s*.07,hip+.3,.2]:[s*.265,hip+.05,.03],e=[(s*.19+a[0])/2+s*.045,(hip+.5+a[1])/2,a[2]*.45]
    for(const m of [plain(round(g,top,s*.185,hip+.485,0,.07,.07,.068,6,4)),line(g,top,[s*.19,hip+.5,0],e,.064,.06,6),line(g,who==='elder'?top:skin,e,a,.05,.041,6),plain(round(g,skin,a[0],a[1]-.02,a[2],.047,.055,.047,6,4))])m.userData.part=part
  }
  g.traverse(m=>{m.userData.raw=true})
  return g
}
