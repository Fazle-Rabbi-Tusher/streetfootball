// Everything that grows: trees, bushes, climbers, long grass, flowers and fallen leaves, painted from many small dabs.
//
//   const green=new Garden(root)                       root: a group in metres (not one that is scaled by K)
//   green.tree({x,z,height,spread,kind,seed})          kind: banyan, krishnachura, neem, mango, raintree, coconut, banana, shrub
//                                                      also y (ground), lean:[dx,dz] (the crown stands beside the foot),
//                                                      face:[x,z] (where it is looked at from), tones:['#..'], dense (1),
//                                                      ghost:true (it stands out of sight: only its shade)
//   green.bush({x,z,r,h,bloom:'#..',seed})             h: height, bloom: colour of its flowers or nothing
//   green.climber({x,y,z,w,h,turn,bloom,seed})         hangs over a wall: y is its top edge, turn as rotation.y of the wall
//   green.tuft({x,z,h,w,dry,seed})                     one bunch of long grass; dry 0 to 1
//   green.herbs({x,z,h,bloom,seed})                    one bunch of wild flowers
//   green.fallen({x,z,r,n,color,seed})                 leaves or petals lying on the ground, r around x,z
//   green.bough({x,y,z,w,seed})                        a branch hanging into the picture; it draws itself in where it would hide the play
//   const {leaves,wood,shades}=yield* green.done()     two draw calls for all of it; shades is for canopyMap() in sky.mjs
//
//   tree(root,{...})                                   one tree by itself
//
// One card carries about forty leaves; a big tree has a thousand cards. Every card is lit by the form of the crown it belongs
// to, not by its own direction, so a crown falls into a few large masses of light and shade. The wind is clock and gale of sky.mjs.
import * as T from 'three'
import {canvas,canvasBit} from './art.mjs'
import {atOnce} from './pieces.mjs'
import {repaint,dice} from './paint.mjs'
import {clock,gale} from './sky.mjs'
const TAU=Math.PI*2,{sin,cos,sqrt,max,min,abs,hypot,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t,lim=(v,a=0,b=1)=>max(a,min(b,v))

// ---- The picture of the leaves. Red: is there a leaf. Green: how light it is. Blue: is it a flower.
const S=1024,CELL={broad:[0,0,256,256],broad2:[256,0,256,256],fine:[512,0,256,256],long:[768,0,256,256],bloom:[0,256,256,256],garland:[256,256,256,256],ivy:[512,256,256,256],grass:[768,256,256,256],
  herbs:[0,512,256,256],litter:[256,512,256,256],reed:[0,768,256,256],small:[256,768,256,256],frond:[512,512,160,512],blade:[672,512,160,512]}
let picture
function* atlas(){
  if(picture)return picture
  const rnd=dice(4127)
  picture=yield* canvasBit(S,S,function*(g){
    g.fillStyle='#007800';g.fillRect(0,0,S,S)
    const tone=(v,b=0)=>'rgb(255,'+Math.round(lim(v)*255)+','+Math.round(b*255)+')'
    const leaf=(x,y,l,w,a,v,b=0)=>{
      g.save();g.translate(x,y);g.rotate(a);g.fillStyle=tone(v,b);g.beginPath();g.moveTo(-l/2,0);g.quadraticCurveTo(-l*.1,-w,l/2,0);g.quadraticCurveTo(-l*.1,w,-l/2,0);g.fill();g.restore()
    }
    const within=(name,draw)=>{const [x,y,w,h]=CELL[name];g.save();g.beginPath();g.rect(x+2,y+2,w-4,h-4);g.clip();g.translate(x,y);draw(w,h);g.restore()}
    // Leaves hang outward and down from the middle of the card. The later ones lie on top and catch more light.
    const spray=(name,n,l,w,{reach=108,down=.9,bloom=0,lo=.12,hi=.95}={})=>within(name,()=>{
      for(let i=0;i<n;i++){
        const t=i/n,a=rnd()*TAU,r=sqrt(rnd())*reach*(1-.16*rnd()),x=128+cos(a)*r,y=128+sin(a)*r*.94
        leaf(x,y,l*(.7+rnd()*.6),w*(.7+rnd()*.6),Math.atan2(sin(a)+down,cos(a)*1.1)+(rnd()-.5)*1.1,mix(lo,hi,t*.62+.2*(1-y/256)+(rnd()-.4)*.34),t>1-bloom&&rnd()<.8?1:0)
      }
    })
    spray('broad',150,38,13);spray('broad2',175,31,11,{reach:112,down:.5});spray('long',150,50,8,{down:1.7});spray('small',230,21,8,{reach:112,down:.3});yield
    within('fine',()=>{
      // Feathery leaves: many small ones along a stalk.
      for(let i=0;i<34;i++){
        const a=rnd()*TAU,r=sqrt(rnd())*70,x=128+cos(a)*r,y=128+sin(a)*r,d=Math.atan2(sin(a)+.5,cos(a))+(rnd()-.5)*.7,len=34+rnd()*24,v=.15+.7*i/34
        for(let k=0;k<9;k++)for(const s of [-1,1]){const t=k/9;leaf(x+cos(d)*len*t+cos(d+s*1.1)*8,y+sin(d)*len*t+sin(d+s*1.1)*8,19*(1-.4*t),5.5,d+s*1.1,v+(rnd()-.5)*.2)}
      }
    })
    within('bloom',()=>{
      // Flame heads: heaps of ragged petals over a few leaves.
      for(let i=0;i<40;i++){const a=rnd()*TAU,r=sqrt(rnd())*104;leaf(128+cos(a)*r,128+sin(a)*r,26,8,rnd()*TAU,.2+rnd()*.4)}
      for(let i=0;i<46;i++){const a=rnd()*TAU,r=sqrt(rnd())*92,x=128+cos(a)*r,y=128+sin(a)*r*.9,v=.2+.6*i/46;for(let k=0;k<8;k++)leaf(x+(rnd()-.5)*24,y+(rnd()-.5)*20,17,8,rnd()*TAU,v+(rnd()-.5)*.35,1)}
    })
    yield;spray('garland',190,24,10,{bloom:.52,down:.8});spray('ivy',120,30,17,{down:1.6});yield
    const stalks=(name,n,hue,extra)=>within(name,()=>{
      for(let i=0;i<n;i++){
        const x=128+(rnd()-.5)*150,top=22+rnd()*110,lean=(x-128)*.7+(rnd()-.5)*66,w=3.4+rnd()*4.2,v=.3+.65*rnd()
        const q=g.createLinearGradient(0,254,0,top);q.addColorStop(0,tone(v*.28));q.addColorStop(.6,tone(v*.8));q.addColorStop(1,tone(v+.12));g.fillStyle=q
        g.beginPath();g.moveTo(x-w,254);g.quadraticCurveTo(x-w*.6+lean*.12,mix(254,top,.6),x+lean,top);g.quadraticCurveTo(x+w+lean*.2,mix(254,top,.55),x+w,254);g.fill();extra?.(x+lean,top,i)
      }
    })
    stalks('grass',30);stalks('reed',15,0,(x,y,i)=>{if(i%2)for(let k=0;k<16;k++)leaf(lim(x+(rnd()-.5)*13,8,248),y+k*3.4,15,4,-1.4+(rnd()-.5)*.9,.55+rnd()*.4,1)})
    stalks('herbs',17,0,(x,y,i)=>{if(i%5<3){x=lim(x,16,240);for(let k=0;k<6;k++)leaf(x+cos(k*TAU/6)*7,y+8+sin(k*TAU/6)*6,13,6,k*TAU/6,.75+rnd()*.25,1);leaf(x-1,y+8,8,5,0,.25,1)}})
    within('litter',()=>{for(let i=0;i<30;i++){const a=rnd()*TAU,r=sqrt(rnd())*108;leaf(128+cos(a)*r,128+sin(a)*r,17+rnd()*14,6,rnd()*TAU,.3+rnd()*.7,1)}})
    // Half a palm frond and half a banana leaf, from the stalk (left) to the edge, foot at the bottom.
    within('frond',(w,h)=>{
      for(let i=0;i<74;i++){const t=i/73,y=h-8-t*(h-30),l=(w-14)*(.36+.64*sin(PI*min(1,t*.9+.14)))*(.86+rnd()*.14),a=-mix(.35,1.05,t);leaf(6+cos(a)*l/2,y+sin(a)*l/2+l*.13,l,5.6,a+.12,.25+rnd()*.7)}
      g.fillStyle=tone(.8);g.fillRect(0,6,6,h-8)
    })
    within('blade',(w,h)=>{
      const out=t=>(w-16)*sin(PI*lim(t*.93+.05))**.55
      for(let i=0;i<46;i++){const t=i/46,y=h-6-t*(h-14),a=out(t),b=out(t+1/46),v=.42+rnd()*.42;g.fillStyle=tone(v);g.beginPath();g.moveTo(0,y);g.lineTo(a*(rnd()<.17?.62:1),y-14);g.lineTo(b,y-23-rnd()*2);g.lineTo(0,y-13);g.fill()}
      g.fillStyle=tone(1);g.fillRect(0,4,7,h-6)
    })
  })
  picture.colorSpace=T.NoColorSpace;picture.anisotropy=2;return picture
}
let bark
const barkMap=()=>{
  if(bark)return bark
  const rnd=dice(88);bark=canvas(256,256,g=>{
    g.fillStyle='#c9c4be';g.fillRect(0,0,256,256);g.lineCap='round'
    for(let i=0;i<430;i++){
      const x=rnd()*256,y=rnd()*256,l=16+rnd()*60,k=(rnd()-.5)*12,v=Math.round(i<240?90+rnd()*90:190+rnd()*65);g.strokeStyle='rgba('+v+','+(v-4)+','+(v-10)+',.55)';g.lineWidth=1.5+rnd()*4.5
      for(const u of [-256,0,256])for(const w of [-256,0,256]){g.beginPath();g.moveTo(x+u,y+w);g.quadraticCurveTo(x+u+k,y+w+l/2,x+u,y+w+l);g.stroke()}
    }
  });bark.wrapS=bark.wrapT=T.RepeatWrapping;return bark
}

// flat: height of the crown against its width; fork: where the trunk divides; card: size of a card; bloom: share of flower cards.
const KINDS={
  banyan:{cells:['broad','broad2'],tones:['#5a8248','#6b8f4a','#87a04e','#4c7650'],flat:.50,fork:.36,puffs:30,card:1.12,girth:.105,limbs:6,roots:9,hang:22,wood:'#7a634c'},
  raintree:{cells:['small','fine'],tones:['#577f4a','#688f4c','#829a50','#497450'],flat:.40,fork:.42,puffs:26,card:1,girth:.075,limbs:6,roots:6,wood:'#6b5747'},
  krishnachura:{cells:['fine','small'],tones:['#658c4a','#7a9a50'],flat:.42,fork:.45,puffs:22,card:.92,girth:.055,limbs:5,roots:5,wood:'#8d7a66',bloom:.74,flame:['#e8391d','#f2551f','#d92a1c','#ff7a2a']},
  neem:{cells:['fine','small'],tones:['#6b9450','#80a552','#588456','#94ad58'],flat:.72,fork:.40,puffs:20,card:.86,girth:.06,limbs:5,roots:4,wood:'#7c6a58'},
  mango:{cells:['long','broad'],tones:['#48704a','#577f4a','#70904e','#3d664c'],flat:.80,fork:.33,puffs:22,card:.98,girth:.075,limbs:5,roots:5,wood:'#66554a'},
  shrub:{cells:['small','broad2'],tones:['#668c4a','#7d9b4e','#527c50'],flat:.9,fork:.3,puffs:9,card:.6,girth:.05,limbs:4,roots:0,wood:'#6b5747'}
}

const V=()=>new T.Vector3(),M=new T.Matrix4(),X=V(),Y=V(),Z=V(),Q=V(),C=new T.Color(),C2=new T.Color(),E=new T.Euler()
export class Garden{
  constructor(root){this.root=root;this.cards=[];this.shades=[];this.p=[];this.n=[];this.uv=[];this.c=[];this.i=[]}
  // One card: where (Y runs from its foot to its top), its piece of the picture, light and colour.
  put(at,ax,ay,cell,{n,ao=1,color,bloom=color,sway=.05,root=0,low=0,seed=0,slice=null,frame=0}){
    const [u,v,w,h]=CELL[cell],[a,b]=slice||[0,1]
    Z.crossVectors(ax,ay).normalize();M.makeBasis(ax,ay,Z).setPosition(at.x,at.y,at.z)
    this.cards.push({m:M.toArray(),n:[n.x,n.y,n.z,ao],c:C.set(color).toArray(),b:C2.set(bloom).toArray(),s:[sway,root+2*frame,seed,low],u:[u/S,1-(v+h*(1-a))/S,w/S,h*(b-a)/S],far:hypot(at.x*.35,at.z-9,at.y*.5)})
  }
  // A card that stands about upright and looks toward "face", give or take.
  dab(x,y,z,size,face,rnd,cell,how){
    const turn=Math.atan2(face[0]-x,face[1]-z)+(rnd()-.5)*1.5
    M.makeRotationFromEuler(E.set((rnd()-.5)*.9,turn,(rnd()-.5)*1.3,'YXZ'));M.extractBasis(X,Y,Z);X.multiplyScalar(size);Y.multiplyScalar(size)
    this.put(Q.set(x,y,z),X,Y,cell,{...how,seed:rnd()})
  }
  // A round branch through the points, r0 thick at its foot and r1 at its end. flare widens the foot into roots.
  branch(points,r0,r1,tone,{sides=8,steps=7,flare=0,rnd=Math.random}={}){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),base=this.p.length/3,len=curve.getLength(),up=new T.Vector3(0,1,0),side=V(),out=V(),t0=V(),phase=rnd()*9
    C.set(tone)
    for(let j=0;j<=steps;j++){
      const t=j/steps,p=curve.getPoint(t);curve.getTangent(t,t0);side.crossVectors(t0,abs(t0.y)>.9?out.set(0,0,1):up).normalize();out.crossVectors(side,t0).normalize()
      const r=mix(r0,r1,t**.8)*(1+flare*Math.exp(-t*7))
      for(let i=0;i<=sides;i++){
        const a=i/sides*TAU,k=r*(1+(flare?.32*Math.exp(-t*4)+.05:.05)*sin(a*5+phase)),x=cos(a),y=sin(a),nx=side.x*x+out.x*y,ny=side.y*x+out.y*y,nz=side.z*x+out.z*y
        this.p.push(p.x+nx*k,p.y+ny*k,p.z+nz*k);this.n.push(nx,ny,nz);this.uv.push(i/sides*max(1,Math.round(r0*7)),t*len*.55)
        const s=lim(.62+.38*t*(flare?2.2:1.2),0,1)*(.94+.12*sin(a*5+phase));this.c.push(C.r*s,C.g*s,C.b*s)
        if(j&&i){const q=base+j*(sides+1)+i,w=sides+1;this.i.push(q-w-1,q-w,q-1,q-w,q,q-1)}
      }
    }
  }
  tree({x,y=0,z,height=7,spread=4,kind='mango',seed=1,lean=[0,0],face=[0,0],tones,dense=1,ghost}){
    if(kind==='coconut'||kind==='banana')return this.palm({x,y,z,height,spread,kind,seed,lean})
    const k=KINDS[kind],rnd=dice(seed*7919+13),ry=spread*k.flat,cx=x+lean[0],cz=z+lean[1],cy=y+height-ry*.62,puffs=[],pal=tones||k.tones
    // The crown: heaps of leaves over an umbrella, with a few gaps for the sky.
    const count=Math.round(k.puffs*min(1.25,.55+spread*.09))
    for(let i=0;i<count;i++){
      const h=1-1.42*(i+.5)/count,q=sqrt(max(0,1-h*h)),a=i*2.39996+rnd()*.7,far=.72+rnd()*.2
      if(h<.55&&rnd()<.1)continue
      puffs.push({x:cx+cos(a)*q*spread*far,y:cy+h*ry*far*(h<0?.55:1),z:cz+sin(a)*q*spread*far*.9,r:spread*(.27+.13*rnd())*(h<0?.86:1),tone:pal[Math.floor(rnd()*pal.length)],bloom:k.bloom&&rnd()<k.bloom+h*.3})
    }
    puffs.push({x:cx,y:cy+ry*.25,z:cz,r:spread*.5,tone:pal[0],bloom:!!k.bloom,inner:true})
    const size=k.card*(.66+.04*spread),v=V(),n=V(),m=V()
    for(const p of puffs){
      const cards=ghost?0:Math.round((p.inner?16:24)*dense*(p.r/size/1.15)**1.7+8)
      for(let i=0;i<cards;i++){
        const h=1-2*(i+.5)/cards,q=sqrt(1-h*h),a=i*2.39996+p.x,r=p.r*(.74+.36*rnd());v.set(cos(a)*q,h,sin(a)*q)
        const px=p.x+v.x*r,py=p.y+v.y*r*.78,pz=p.z+v.z*r
        // Nobody sees the far side of a crown, nor what lies inside its neighbours.
        const toward=(v.x*(face[0]-cx)+v.z*(face[1]-cz))/max(1,hypot(face[0]-cx,face[1]-cz));if(toward<-.45&&h<.5&&rnd()<.75)continue
        if(puffs.some(o=>o!==p&&!o.inner&&hypot(px-o.x,(py-o.y)/.78,pz-o.z)<o.r*.6))continue
        m.set((px-cx)/spread,(py-cy)/ry,(pz-cz)/spread);n.copy(v).multiplyScalar(.85).addScaledVector(m,.55);n.x+=(rnd()-.5)*.3;n.y+=.1+(rnd()-.5)*.3;n.z+=(rnd()-.5)*.3;n.normalize()
        const ao=lim(.5+.36*v.y+.24*m.y+(rnd()-.5)*.14,.05,1),flower=p.bloom&&v.y>-.55&&rnd()<.86
        this.dab(px,py,pz,size*(.72+rnd()*.55),face,rnd,flower?'bloom':k.cells[rnd()<.6?0:1],{n,ao,color:C.set(p.tone).offsetHSL((rnd()-.5)*.035,(rnd()-.5)*.1,(rnd()-.5)*.05),bloom:flower?k.flame[Math.floor(rnd()*4)]:p.tone,sway:.05+.05*rnd()})
      }
      if(!p.inner)this.shades.push({x:p.x,y:p.y,z:p.z,r:p.r*1.08,fine:k.card<.95})
    }
    if(ghost)return this
    // The trunk, its limbs and a branch to every heap.
    const g=k.girth*(height*.45+spread*.55),fork=[x+lean[0]*.25+(rnd()-.5)*g,y+height*k.fork,z+lean[1]*.25],opt={rnd}
    this.branch([[x,y-.15,z],[x+(rnd()-.5)*g*.8,y+height*k.fork*.5,z],fork],g,g*.72,k.wood,{sides:kind==='shrub'?5:12,steps:9,flare:k.roots?.75:0,rnd})
    for(let i=0;i<k.roots;i++){const a=i/k.roots*TAU+rnd()*.4,l=g*(1.7+rnd());this.branch([[x+cos(a)*g*.55,y+g*(1.3+rnd()),z+sin(a)*g*.55],[x+cos(a)*l*.6,y+g*.4,z+sin(a)*l*.6],[x+cos(a)*l*1.15,y-.06,z+sin(a)*l*1.15]],g*.3,g*.1,k.wood,{sides:6,steps:4,rnd})}
    const limbs=Array.from({length:k.limbs},(_,i)=>{const a=(i+rnd()*.5)/k.limbs*TAU;return [cx+cos(a)*spread*.42,cy-ry*(.28-.3*rnd()),cz+sin(a)*spread*.36]})
    for(const l of limbs)this.branch([fork,[mix(fork[0],l[0],.45),mix(fork[1],l[1],.62),mix(fork[2],l[2],.45)],l],g*.46,g*.2,k.wood,{sides:7,steps:6,rnd})
    for(const p of puffs)if(!p.inner){
      let best=limbs[0];for(const l of limbs)if(hypot(l[0]-p.x,l[1]-p.y,l[2]-p.z)<hypot(best[0]-p.x,best[1]-p.y,best[2]-p.z))best=l
      this.branch([best,[mix(best[0],p.x,.5),mix(best[1],p.y,.35),mix(best[2],p.z,.5)],[p.x,p.y-p.r*.1,p.z]],g*.17,g*.05,k.wood,{sides:5,steps:4,rnd})
    }
    // Hanging roots of the banyan.
    for(let i=0;i<(k.hang||0);i++){const l=limbs[i%limbs.length],t=.35+rnd()*.7,px=mix(fork[0],l[0],t)+(rnd()-.5),pz=mix(fork[2],l[2],t)+rnd()*.8,top=mix(fork[1],l[1],t);this.branch([[px,top,pz],[px+(rnd()-.5)*.2,top-.8,pz],[px+(rnd()-.5)*.3,top-(1.1+rnd()*height*.2),pz]],.022,.008,'#8b755c',{sides:3,steps:3,rnd})}
    return this
  }
  // Coconut palm and banana plant: long leaves folded along the middle, arching out from the top.
  palm({x,y,z,height,spread,kind,seed,lean}){
    const nut=kind==='coconut',rnd=dice(seed*6007+5),top=[x+lean[0],y+height*(nut?.86:.5),z+lean[1]],leaves=nut?17:9
    this.branch([[x,y-.1,z],[x+lean[0]*.25,y+height*.32,z+lean[1]*.25],[x+lean[0]*.7,y+height*.66*(nut?1:.6),z+lean[1]*.7],top],nut?.19:.13,nut?.1:.08,nut?'#93806a':'#8fa04e',{sides:9,steps:14,flare:nut?.7:.2,rnd})
    const n=V(),a0=rnd()*TAU,d=V(),w=V(),p=V(),q=V()
    for(let i=0;i<leaves;i++){
      const a=a0+i*2.39996,rise=nut?mix(1.15,-.35,i/leaves):mix(1.35,.35,i/leaves),len=spread*(.85+rnd()*.3),parts=nut?8:6,drop=(nut?1.25:1.05)*(.8+.4*rnd()),tone=(nut?['#6f9a35','#5b8b33','#86a83c','#4a7a36']:['#7fae3c','#699f38','#94ba44','#558c39'])[Math.floor(rnd()*4)]
      p.set(...top);let pitch=rise
      for(let j=0;j<parts;j++){
        const t=j/parts,step=len/parts;d.set(cos(a)*cos(pitch),sin(pitch),sin(a)*cos(pitch));q.copy(p).addScaledVector(d,step)
        const wide=nut?len*.24:len*.2,fold=nut?mix(.35,1.15,t):.3
        for(const s of [-1,1]){
          w.set(-sin(a)*s,0,cos(a)*s).multiplyScalar(cos(fold));w.y-=sin(fold);w.normalize()
          n.crossVectors(d,w).multiplyScalar(-s);if(n.y<0)n.negate();n.addScaledVector(w,.35).normalize()
          X.copy(w).multiplyScalar(wide);Y.copy(d).multiplyScalar(step*1.03)
          this.put(Q.copy(p).addScaledVector(d,step/2).addScaledVector(w,wide/2),X,Y,nut?'frond':'blade',{n:n.clone(),ao:lim(.45+.5*(rise+.3)+.2*t,.2,1),color:C.set(tone).offsetHSL((rnd()-.5)*.02,0,(rnd()-.5)*.03),sway:.02+.1*t*t,seed:a%1,slice:[t,(j+1)/parts]})
        }
        p.copy(q);pitch-=drop/parts*(1+t*1.2)
      }
      this.shades.push({x:top[0]+cos(a)*len*.5,y:top[1],z:top[2]+sin(a)*len*.5,frond:[top[0],top[2],top[0]+cos(a)*len*.92,top[2]+sin(a)*len*.92],r:len*(nut?.2:.17)})
    }
    if(nut)for(let i=0;i<7;i++){const a=i*2.4;this.branch([[top[0]+cos(a)*.1,top[1]-.02,top[2]+sin(a)*.1],[top[0]+cos(a)*.24,top[1]-.2-rnd()*.1,top[2]+sin(a)*.24],[top[0]+cos(a)*.22,top[1]-.36-rnd()*.1,top[2]+sin(a)*.22]],.05,.11,i%2?'#7f9a3c':'#a5852f',{sides:6,steps:3,rnd})}
    return this
  }
  bush({x,y=0,z,r=.8,h=r*1.3,bloom,seed=1,face=[0,0],tones=['#4f7f33','#689438','#3f6e38'],cell}){
    const rnd=dice(seed*3571+7),n=V(),tone=tones[Math.floor(rnd()*tones.length)],count=Math.round(26+r*r*26),size=.42+r*.2
    for(let i=0;i<count;i++){
      const a=i*2.39996,t=(i+.5)/count,q=sqrt(1-t*t)*(.75+.3*rnd()),lump=1+.22*sin(a*3+seed);n.set(cos(a)*q,t,sin(a)*q)
      this.dab(x+n.x*r*lump,y+size*.25+n.y*(h-size*.5),z+n.z*r*.8*lump,size*(.75+.5*rnd()),face,rnd,cell||(bloom?'garland':rnd()<.5?'small':'broad2'),{n:n.clone().addScalar((rnd()-.5)*.3).normalize(),ao:lim(.18+.9*t+(rnd()-.5)*.2),color:C.set(tone).offsetHSL((rnd()-.5)*.04,0,(rnd()-.5)*.05),bloom:bloom||tone,sway:.03,low:1})
    }
    return this
  }
  climber({x,y,z,w=2,h=1,turn=0,bloom,seed=1,tones=['#4f8136','#6a963a','#3e7040']}){
    const rnd=dice(seed*911+3),c=cos(turn),s=sin(turn),n=V(),count=Math.round(w*h*26+w*12)
    for(let i=0;i<count;i++){
      const u=(rnd()-.5)*w,edge=1-(abs(u)/w*2)**2,v=rnd()**1.4*(.35+.65*edge)*(.6+.4*sin(u*5+seed)**2),out=.1+.26*(1-v)*rnd(),tone=tones[Math.floor(rnd()*3)]
      n.set(s+(rnd()-.5)*.7,.55-v*.6,c+(rnd()-.5)*.7).normalize();const px=x+u*c+out*s,pz=z-u*s+out*c
      this.dab(px,y+.16-v*h,pz,.4+.24*rnd(),[px+s*9,pz+c*9],rnd,bloom&&rnd()<.75?'garland':'ivy',{n:n.clone(),ao:lim(1-.62*v+(rnd()-.5)*.25),color:tone,bloom:bloom||tone,sway:.035,low:1})
    }
    return this
  }
  stand(x,y,z,w,h,cell,rnd,how){const t=(rnd()-.5)*1.6;this.put(Q.set(x,y+h/2-.02,z),X.set(cos(t)*w*(rnd()<.5?1:-1),0,-sin(t)*w),Y.set((rnd()-.5)*.2*h,h,.12*h),cell,{n:V().set(-.1,.95,.3),ao:.9,root:1,low:1,seed:rnd(),...how});return this}
  tuft({x,y=0,z,h=.5,w=h*1.5,dry=0,seed=1,reed}){const rnd=dice(seed*131+17);return this.stand(x,y,z,w,h,reed?'reed':'grass',rnd,{color:C.set('#668f36').lerp(C2.set('#c0a24e'),lim(dry+(rnd()-.5)*.3)),bloom:'#e6d6ae',sway:.12*h})}
  herbs({x,y=0,z,h=.4,bloom='#ffffff',seed=1}){return this.stand(x,y,z,h*1.15,h,'herbs',dice(seed*137+5),{color:'#5f8c38',bloom,sway:.09*h})}
  fallen({x,y=0,z,r=2,n=12,color='#a8782f',seed=1}){
    const rnd=dice(seed*271+9);for(let i=0;i<n;i++){const a=rnd()*TAU,d=sqrt(rnd())*r,s=.55+rnd()*.6,t=rnd()*TAU;this.put(Q.set(x+cos(a)*d,y+.02+rnd()*.012,z+sin(a)*d),X.set(cos(t)*s,0,sin(t)*s),Y.set(sin(t)*s,0,-cos(t)*s),'litter',{n:V().set(0,1,0),ao:1,color,bloom:C2.set(color).offsetHSL((rnd()-.5)*.04,0,(rnd()-.5)*.12),sway:0,low:1})}
    return this
  }
  bough({x,y,z,w=2.4,seed=1,tones=['#4f7a42','#668c48','#3f6a44']}){
    const rnd=dice(seed*577+29),n=V(),dir=rnd()<.5?-1:1
    for(let i=0;i<46*w/2.4;i++){
      const t=rnd(),u=(t-.5)*w,hang=(.25+.75*sin(t*PI))*.62,v=rnd();n.set(-.4+(rnd()-.5)*.9,.75-v,.3).normalize()
      this.dab(x+u,y+.42+dir*u*.12-v*hang,z+(rnd()-.5)*.7,.34+.22*rnd(),[x,z+20],rnd,rnd()<.5?'broad':'long',{n:n.clone(),ao:lim(.95-.8*v+(rnd()-.5)*.3),color:C.set(tones[Math.floor(rnd()*3)]),sway:.045,frame:1})
    }
    return this
  }
  *done(){
    const {cards,root}=this,out={shades:this.shades};cards.sort((a,b)=>a.far-b.far);yield
    if(cards.length){
      const map=yield* atlas();yield
      const geo=new T.PlaneGeometry(1,1),mesh=new T.InstancedMesh(geo,leafMat(map),cards.length),fill=(k,size,name)=>{const a=new Float32Array(cards.length*size);cards.forEach((c,i)=>a.set(c[k],i*size));return name?geo.setAttribute(name,new T.InstancedBufferAttribute(a,size)):new T.InstancedBufferAttribute(a,size)}
      mesh.instanceMatrix=fill('m',16);yield;mesh.instanceColor=fill('c',3);fill('n',4,'lit');yield;fill('s',4,'wave');fill('u',4,'part');yield;fill('b',3,'hue');yield
      mesh.frustumCulled=false;mesh.receiveShadow=false;root.add(mesh);out.leaves=mesh
    }
    if(this.i.length){
      const g=new T.BufferGeometry();for(const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(this.i)
      const m=out.wood=new T.Mesh(g,repaint(new T.MeshLambertMaterial({map:barkMap(),vertexColors:true})));m.castShadow=m.receiveShadow=true;root.add(m)
    }
    this.cards=null;return out
  }
}
export function tree(root,how){const g=new Garden(root);g.tree(how);return atOnce(()=>g.done())}

function leafMat(map){
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.34});m.alphaToCoverage=true
  return repaint(m,{key:'leaf',bare:true,cards:true,uniforms:{gale,wind:clock},
    vertPars:`attribute vec4 lit,wave,part;attribute vec3 hue;uniform float gale;varying vec4 vHue;varying vec2 vLit;`,
    vert:`vec3 cardN=normalize(mat3(modelMatrix)*lit.xyz);
      vMapUv=part.xy+uv*part.zw;vHue=vec4(hue,wave.w);
      {
        // A slow swell through the whole tree, a gust that runs along the pitch, and a flutter of every card.
        vec3 o=(modelMatrix*instanceMatrix[3]).xyz;vLit=vec2(lit.w,wave.w>0.?mix(1.,canopy(o),wave.w):1.);float size=length(instanceMatrix[0].xyz),gust=.5+.5*sin(3.15*gale-1.04*o.x+.6*o.z),foot=mod(wave.y,2.);
        float ride=uClock*1.25+o.x*.33+o.z*.21,up=mix(1.,(position.y+.5)*(position.y+.5),foot);
        vec2 move=vec2(sin(ride)+.45*sin(ride*2.3+o.y)+1.5*gust,.5*sin(ride*1.7+1.+o.y*.8));
        float turn=(1.-foot)*wave.x*(.9*sin(uClock*(2.6+wave.z)+wave.z*40.)+.8*gust);
        transformed.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*transformed.xy;transformed.xy+=wave.x*up*move*vec2(1.,1.-foot*.8)/max(size,.2);
        // What stands behind the usual camera is there only for a camera that looks back at it.
        if(o.z>17.&&cameraPosition.z>o.z-2.)transformed*=0.;
        if(wave.y>1.5){
          // Leaves close to the camera stay in the upper edge of the picture.
          vec4 at=projectionMatrix*viewMatrix*vec4(o,1.);vec2 q=at.xy/max(at.w,.01);
          transformed*=smoothstep(.58,.72,q.y)*step(.9,at.w);
        }
      }`,
    fragPars:'varying vec4 vHue;varying vec2 vLit;',
    albedo:`vec4 leaf=texture2D(map,vMapUv);diffuseColor=vec4(mix(vColor*(.45+.95*leaf.g),vHue.rgb*(.62+.62*leaf.g),leaf.b)*mix(.72,1.,vLit.x),leaf.r);`,
    lit:'card(diffuseColor.rgb,smoothstep(.16,.52,vLit.x+brushAt(vPW)*.35)*vLit.y)'})
}
