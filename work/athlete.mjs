import * as T from 'three'
import {photos} from './photos.mjs'
import {canvas} from './art.mjs'
import {clamp} from './physics.mjs'
import {look} from './look.mjs'
import {figure} from './figures.mjs'
export const upper=.43,lower=.423,pelvis=.925
const tau=Math.PI*2, cos=Math.cos,sin=Math.sin
const shirtColours=['#026045','#10614c','#22594a','#b53329','#ab332f','#9e3028','#d9a21b','#2c3140']
const tones=[0xa56140,0x995737,0x86492d,0xab6445,0x9f6144,0x8b5036,0x94583a,0xa26043]
function textile(p,seed){
  return canvas(1024,1024,(c,w,h)=>{
    const ix=[0,3,1,2,1,0,2,3][p.look]
    c.fillStyle='white';c.fillRect(0,0,w,h)
    c.drawImage(photos.face,(ix%2)*627,Math.floor(ix/2)*627,627,627,0,0,512,512)
    const col=shirtColours[p.look],ink=p.team?'#e6cbab':'#ede9d1'
    c.fillStyle=col;c.fillRect(0,512,w,512)
    c.fillStyle=p.team?'#eee4c7':'#921f25'
    c.fillRect(0,512,w,17)
    for(const side of [0,512,1024]){
      c.fillStyle=p.role===1?'#10162266':'#0d122c41'
      c.fillRect(side-28,560,56,456)
      c.fillStyle=p.team?'#f7cfaa73':'#c740306b'
      c.fillRect(side-8,550,16,418)
    }
    if(p.role===1){
      c.fillStyle='#eee9de39';c.fillRect(0,684,1024,14);c.fillRect(0,706,1024,5)
    }
    if(p.role===2){
      c.fillStyle='#e0dcc510'
      for(let x=0;x<1024;x+=45)c.fillRect(x,528,2,496)
    }
    c.textAlign='center';c.fillStyle=ink
    c.font='700 37px Condensed';c.fillText(p.name.toUpperCase(),768,643,193)
    c.font='171px Anton';c.fillText(String(p.num),768,829,204)
    c.font='74px Anton';c.fillText(String(p.num),256,772)
    c.fillStyle=ink;c.fillRect(314,623,50,32)
    c.fillStyle='#07533d';c.fillRect(316,625,46,28)
    c.fillStyle='#e52f34';c.beginPath();c.arc(337,639,10,0,tau);c.fill()
    c.fillStyle='#30291e58'
    for(let i=0;i<950;i++){
      const x=seed()*1024,y=1024-seed()**2*235,r=.4+seed()**3*3.3
      c.beginPath();c.ellipse(x,y,r,r*.79,.5,0,tau);c.fill()
    }
    // Uneven weave, seams and worn high points along the folds.
    const d=c.getImageData(0,0,w,h),a=d.data
    for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
      if(y<512&&x<512)continue
      const i=(x+y*1024)*4
      let v=1-(seed()*.049)
      if(y>=512){
        const f=y-512
        v+=.04*cos(x*.29+sin(f*.045)*2)+.026*sin(y*2.1+x*.57)
        v+=.098*sin(x*.073+f*.022+1.3*sin(f*.023+x*.04))+.047*cos(x*.127+f*.008)
        v-=.2*Math.exp(-((f-46)**2)/3400)
        v+=.09*Math.cos(f*.21+2*sin(x*.04))*clamp((f-270)/151,0,1)
      }
      a[i]*=v;a[i+1]*=v;a[i+2]*=v
    }
    c.putImageData(d,0,0)
  })
}
// Build anatomical sections in a common bind pose. Adjacent ring weights overlap
// across each articulation, so bends do not expose gaps at knees or elbows.
export function athlete(parent,p){
  if(look.painted)return figure(parent,p,{upper,lower,pelvis})
  let seed=8943+p.i*811
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const bones=[],indices=[],positions=[],colours=[],joints=[],weights=[],coords=[]
  function bone(parent,x,y,z=0){
    const b=new T.Bone();b.position.set(x,y,z)
    if(parent)parent.add(b);b.index=bones.length;bones.push(b);return b
  }
  const root=bone(null,0,pelvis),spine=bone(root,0,.08),head=bone(spine,0,.512,.019)
  const legs=[],arms=[]
  const skin=tones[p.look],kit=new T.Color(shirtColours[p.look]),pants=[0x21242a,0x263644,0x1b2024,0x21242b,0x24232a,0x293543,0x1c1d22,0x1c1d22][p.look]
  const trim=p.team?0xdfd5bb:0x9d332f
  function vertex(x,y,z,col,f,u,v,b,b2,blend){
    const c=new T.Color(col)
    positions.push(x,y,z);colours.push(c.r*f,c.g*f,c.b*f)
    coords.push(u,1-v);joints.push(b.index,(b2||b).index,0,0);weights.push(1-blend,blend,0,0)
  }
  // A ring defines height, width and depth radii, centre offsets and skin blend.
  function loft(rows,b,col,opts={}){
    const n=opts.n||18,N=n+1,base=positions.length/3
    for(let j=0;j<rows.length;j++){
      const [y,rx,rz,x0=0,z0=0,blend=0,f=1]=rows[j],v=j/(rows.length-1)
      for(let k=0;k<=n;k++){
        const u=k/n,a=(opts.arc||tau)*u+(opts.start??-Math.PI/2),sn=sin(a),cs=cos(a)
        let x=x0+rx*sn,z=z0+rz*cs
        const q={x,y,z,col,f,u:.575+u*.38,v:.09+v*.28}
        if(opts.paint)opts.paint(q,a,u,v,sn,cs)
        vertex(q.x,q.y,q.z,q.col,q.f,q.u,q.v,b,opts.to,blend)
        if(j&&k){
          const i=base+j*N+k
          indices.push(i-N-1,i-1,i,i-N-1,i,i-N)
        }
      }
    }
  }
  function oval(b,col,x,y,z,rx,ry,rz,n=9,count=6){
    const rows=[]
    for(let i=0;i<=count;i++){
      const a=i/count*Math.PI
      rows.push([y+cos(a)*ry,rx*sin(a),rz*sin(a),x,z])
    }
    loft(rows,b,col,{n})
  }
  // Pelvis, neck and a fitted cloth shell around the rib cage.
  oval(root,pants,0,.913,-.009,.172,.133,.115,22,10)
  loft([[1.594,.065,.066,0,.018,.89,.82],[1.528,.057,.066,0,.013,.41,.69],[1.471,.072,.076,0,.008,.07,.73],[1.408,.115,.085]],spine,skin,{to:head})
  const torso=[[1.491,.073,.073],[1.47,.115,.087],[1.45,.179,.091],[1.435,.207,.098],[1.40,.218,.111],[1.371,.209,.123],[1.332,.195,.127],[1.28,.178,.116],[1.23,.167,.108],[1.18,.156,.105],[1.13,.151,.102],[1.087,.155,.103],[1.052,.153,.108],[1.018,.158,.11],[.987,.166,.114],[.958,.172,.116],[.937,.174,.119],[.92,.176,.123],[.908,.176,.122],[.901,.169,.116]]
  loft(torso.map(([y,x,z])=>[y,x,z,0,y>1.28?-.004:-.007,clamp((1.16-y)/.212,0,1)]),spine,0xffffff,{n:42,to:root,paint(q,a,u,v,sn,cs){
    const f=clamp((1.41-q.y)*3,0,1)
    const ripple=.0042*sin(a*13+q.y*8)+.0029*sin(7*a+q.y*21)+.0041*sin(q.y*75+cs*1.5+a*3)*f
    q.x+=sn*ripple;q.z+=cs*ripple
    q.y+=.008*f*sin(a*7+q.y*13)-.028*Math.max(0,cs)**3*(1-v)**9
    q.u=u;q.v=.501+clamp((1.491-q.y)/.592,0,.995)*.5
    q.f=(.96+18*ripple)*(1-.29*Math.abs(sn)**5)
  }})
  // The front UVs project the original face onto a sculpted brow, cheek,
  // nose and chin. Side and back skin use the player's own complexion.
  const face=[
    [1.729,.022,.024,-.007],[1.71,.069,.082,-.005],[1.681,.082,.102,.005],[1.654,.084,.106,.009],[1.638,.083,.106,.012],
    [1.625,.082,.103,.012],[1.613,.082,.101,.013],[1.603,.081,.101,.015],[1.592,.078,.097,.016],
    [1.581,.076,.094,.017],[1.568,.072,.089,.019],[1.558,.069,.081,.028],[1.544,.063,.076,.031],
    [1.525,.055,.062,.041],[1.511,.039,.05,.053],[1.503,.024,.035,.06],[1.501,.001,.001,.062]]
  const skull=face.map(([y,w,d,z])=>[y,w,d,0,z])
  // Separate front and rear islands avoid interpolating across the texture atlas.
  loft(skull,head,skin,{n:22,start:Math.PI/2,arc:Math.PI})
  loft(skull,head,skin,{n:28,arc:Math.PI,paint(q,a,u,v,sn,cs){
    const center=clamp(cs*3,0,1),nose=Math.exp(-((q.x/.017)**2)-(((q.y-1.583)/.025)**2))
    q.z+=center*(.022*nose+.007*Math.exp(-(((q.y-1.55)/.014)**2)))
    {
      q.col=0xffffff;q.u=.25+q.x*1.84;q.v=.25-(q.y-1.616)*1.931
      q.f=.86*clamp(cs+.38,.54,1)
    }
  }})
  for(const s of [-1,1]){
    oval(head,skin,s*.082,1.595,-.012,.0165,.032,.013,12)
    oval(head,0x683621,s*.094,1.594,-.012,.005,.018,.008)
  }
  const hair=0x151516,volume=[.024,.008,.002,.041,.005,.018][p.i%6]
  // The hairline rises above the brow and falls below the ears at the nape.
  const cap=[
    [1.744+volume,.001,.001],[1.739+volume,.038,.049],[1.723+volume,.07,.084],
    [1.70+volume*.73,.087,.106],[1.684+volume*.34,.094,.115],[1.67,.095,.117],
    [1.663,.096,.117],[1.657,.096,.117],[1.65,.095,.115],[1.643,.094,.115],
    [1.638,.093,.115],[1.635,.092,.114],[1.633,.091,.114],[1.631,.088,.112]]
  loft(cap,head,hair,{n:48,paint(q,a,u,v,sn,cs){
    const t=clamp((v-.36)/.64,0,1)
    const nape=clamp(-cs*1.55,0,1),brow=clamp((cs-.15)*1.55,0,1)
    const trim=[.002,.016,.022,-.004,.01,.008][p.i%6]
    q.y+=t*(.039*brow-(.084-trim)*nape-.006+trim+.004*cos(9*a)+.004*sin(14*a))
    q.x*=1+(volume-.019)*1.65
    q.x+=(p.i===5?.018:p.i===1?-.012:.003)*(1-v)
    q.z+=(volume-.016)*.24*cs
    q.x*=1-t*t*nape*.174
    q.z+=.004+.003*cs+t*t*nape*.039
    q.x+=.0015*sin(a*14+v*5);q.f=.6+rnd()*.82
  }})
  for(let j=0;j<(p.role===0?75:40);j++){
    const a=rnd()*tau,d=Math.sqrt(rnd()),v=1-d*d
    const x=.076*d*sin(a),z=(.09+volume*.58)*d*cos(a)
    oval(head,0x171618,x,1.675+v*.056+volume*(.8+sin(a*2)*.19),z,.014+rnd()*.012,.009+volume*.72*rnd(),.021+rnd()*.012,7,4)
  }
  for(const s of [-1,1]){
    const x=.09*s,y=pelvis-upper,ankle=y-lower
    const hip=bone(root,x,0),knee=bone(hip,0,-upper),foot=bone(knee,0,-lower)
    // The shorts overlap the thigh with a stitched hem and uneven side folds.
    const edge=.631+(p.role===1?-.036:p.role===2?.03:0)
    const tail=[]
    for(let i=0;i<=12;i++){
      const f=i/12
      tail.push([.971-f*(.971-edge),.093+.011*sin(f*3),.117-.026*f,x*(.91+f*.14),-.012*(1-f),clamp((f-.09)*2.26,0,1)])
    }
    loft(tail,root,pants,{to:hip,n:24,paint(q,a,u,v,sn,cs){
      const r=(.0033*sin(9*a+v*3)+.0027*sin(7*a-v*4))*v
      q.x+=r*sn;q.z+=r*cs;q.y+=.006*sin(5*a)*v
      q.f=.83+22*r+.086*sin(v*36+a*4)*v+.042*cos(a*14+v*8);if(sn*s>.993&&v>.14)q.col=0x787d79
    }})
    loft([[.721,.082,.089,x],[.64,.074,.082,x],[.583,.064,.073,x,.003,0,.79],[.544,.055,.063,x,0,.1],[.509,.052,.058,x,.003,.32],[.489,.051,.057,x,.006,.57],[.47,.05,.053,x,0,.82],[.442,.052,.056,x,-.007,1],[.407,.055,.062,x,-.014,1],[.374,.055,.063,x,-.019,1],[.344,.05,.059,x,-.021,1],[.294,.044,.049,x,-.017,1],[.239,.036,.042,x,-.013,1],[.166,.029,.035,x,-.009,1],[.117,.028,.037,x,-.003,1],[.082,.034,.035,x,-.002,1],[.056,.03,.028,x,0,1]],hip,skin,{to:knee,paint(q,a,u,v){
      q.f*=.88+.105*sin(v*9)+rnd()*.102-.146*clamp(1-v*5,0,1)+.049*cos(5*a+v*4)
      if(v>.6&&rnd()<.084)q.f*=.47
    }})
    const barefoot=![2,4].includes(p.i),shoe=barefoot?skin:0x303335
    loft([[.111,.025,.041,x],[.09,.036,.058,x,.004],[.071,.039,.091,x,.029],[.055,.044,.117,x,.059],[.034,.051,.128,x,.064],[.016,.05,.128,x,.068],[.006,.048,.125,x,.069],[.004,.01,.01,x,.059]],foot,shoe,{paint(q,a,u,v,sn,cs){
      q.x+=s*sn*.003*cs
      q.f*=.93+.094*cos(a*5+v*2)-.41*v**3-rnd()*.06
      if(!barefoot&&v>.65)q.col=0xb0a899
    }})
    if(barefoot)for(let i=0;i<5;i++)oval(foot,skin,x+s*(i-2)*.018,.022,.19-i*.005,.012-i*.0008,.014,.024-i*.0017)
    else for(let k=0;k<3;k++)oval(foot,0xc8b8a0,x,.065-k*.005,.097+k*.014,.032,.004,.006)
    const ax=.191*s
    const shoulder=bone(spine,ax,.401),elbow=bone(shoulder,0,-.309),hand=bone(elbow,0,-.259)
    loft([[1.467,.014,.02,ax,0,.15],[1.458,.049,.063,ax,0,.56],[1.429,.066,.083,ax,0,.82],[1.394,.076,.089,ax,0,1],[1.344,.077,.08,ax,0,1],[1.29,.07,.073,ax,0,1],[1.248,.069,.071,ax,0,1],[1.239,.068,.07,ax,0,1],[1.231,.07,.071,ax,0,1]],spine,kit,{to:shoulder,paint(q,a,u,v){
      if(v>.86)q.col=trim
      q.f=.92+.086*sin(a*6+v*6)+.054*cos(a*11-v*5)
      q.x+=.003*sin(a*6+v*7)
    }})
    loft([[1.284,.058,.065,ax],[1.239,.052,.061,ax,0,0,.65],[1.182,.047,.055,ax],[1.127,.037,.042,ax,0,.14],[1.096,.036,.042,ax,-.003,.49],[1.072,.042,.044,ax,0,.81],[1.028,.041,.043,ax,0,1],[.977,.036,.037,ax,0,1],[.914,.027,.03,ax,0,1],[.858,.023,.028,ax,0,1],[.817,.025,.026,ax,0,1]],shoulder,skin,{to:elbow,n:16,paint(q,a,u,v){q.f*=.894+.056*cos(6*a+v)+.101*v-.16*Math.exp(-((v-.15)**2)/.021)}})
    oval(hand,skin,ax,.798,.003,.028,.059,.038)
    for(let i=0;i<4;i++)oval(hand,skin,ax-.009*s,.744+Math.abs(i-1.5)*.005,(i-1.5)*.016,.011,.043,.011)
    oval(hand,skin,ax-.014*s,.794,.037,.015,.039,.014)
    legs.push({hip,knee,foot,s});arms.push({shoulder,elbow,hand,s})
  }
  const geo=new T.BufferGeometry()
  for(const [name,data,count] of [['position',positions,3],['color',colours,3],['uv',coords,2],['skinWeight',weights,4]])geo.setAttribute(name,new T.Float32BufferAttribute(data,count))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geo.setIndex(indices);geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({map:textile(p,rnd),vertexColors:true,roughness:.79,side:T.DoubleSide})
  const mesh=new T.SkinnedMesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false;mesh.add(root);mesh.bind(new T.Skeleton(bones));parent.add(mesh)
  const height=[1.013,.983,1.046,1.009,.975,1.033][p.i%6]
  mesh.scale.set(height*[1.044,1.01,.986,1.089,1.07,.976][p.i%6],height,height*1.036)
  return {mesh,root,spine,head,legs,arms,height}
}
