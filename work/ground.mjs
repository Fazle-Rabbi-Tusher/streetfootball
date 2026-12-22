import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {patches,wet,clamp} from './physics.mjs'
import {look} from './look.mjs'
const pi=Math.PI
// A seeded height field breaks up the margins of each patch into smaller pools.
function noiseMap(){
  let seed=716
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const m=Float32Array.from({length:65536},()=>rand()-.5)
  return (x,y)=>{
    const u=Math.floor(x),v=Math.floor(y)
    let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b)
    const k=(v*256+u)&65535
    return (m[k]*(1-a)+m[(k+1)&65535]*a)*(1-b)+(m[(k+256)&65535]*(1-a)+m[(k+257)&65535]*a)*b
  }
}
export function weather(map,rural){
  const tile=map.image,c=tile.getContext('2d'),w=tile.width,h=tile.height,scale=w/32
  const mask=document.createElement('canvas');mask.width=w;mask.height=h
  const ctx=mask.getContext('2d'),ripples=ctx.createImageData(w,h)
  const water=ripples.data,n=noiseMap()
  let seed=7764
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.resetTransform();c.save();c.translate(w/2,h/2);c.scale(scale,scale)
  for(let r=0;r<6;r++){
    const y=(r-2.49)*2.121+(.5-rnd()),a=rnd()*pi*2
    for(const s of [-1,1])for(let j=0;j<360;j++){
      const x=j*.09-16,z=y+.92*Math.sin(a+x*.24)+s*.43
      if(n(x*.53,y*21)>.19||rnd()<.21)continue
      c.fillStyle=rural?'#562f221d':'#28202618'
      c.fillRect(x,z,.064,.087);c.fillRect(x,z+.13,.056,.025)
    }
  }
  for(let i=0;i<850;i++){
    const x=rnd()*30-15,y=rnd()*14-7
    c.save();c.translate(x,y);c.rotate(rnd()*pi*2)
    c.fillStyle=rnd()>.5?'#fff1c329':'#501f0e1e'
    c.fillRect(0,0,rnd()**3*.32+.032,rnd()*.047+.006)
    c.restore()
  }
  c.restore()
  const image=c.getImageData(0,0,w,h),p=image.data
  // Multi-scale soil grain, worn paint, chips and tiny ruts.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=(x+y*w)*4
    const v=n(x*.026,y*.032)*31+n(x*.163,y*.20)*27+n(x*.46,y*.35)*26
    const extra=(rnd()-.5)*29+(rnd()<.019?rnd()*-83:0)
    const wear=p[k]>205&&rnd()<.18?-.44:0
    const shade=1+wear*.76-.18*Math.max(0,Math.abs(y-h/2)/scale-5.72)*.52
    for(let i=0;i<3;i++)p[k+i]=p[k+i]*shade+v*(rural?.68:.26)+extra*.48
  }
  for(const [cx,cz,rx,rz] of patches(rural)){
    const x0=cx*scale+w/2,y0=cz*scale+h/2
    for(let y=Math.max(0,Math.floor(y0-rz*scale*1.85));y<Math.min(h,y0+rz*scale*1.85);y++)
    for(let x=Math.max(0,Math.floor(x0-rx*scale*1.85));x<Math.min(w,x0+rx*scale*1.85);x++){
      const k=(x+y*w)*4,dx=(x-x0)/rx/scale,dy=(y-y0)/rz/scale
      const gn=n(x*.036,y*.044),grain=(rnd()-.5)
      const d=Math.sqrt(dx*dx+dy*dy)+.52*n(x*.016,y*.02)+gn*.41+.21*n(x*.126,y*.149)+grain*.086
      if(d>1.54)continue
      const wetness=clamp((1.32-d)*1.46+grain*.17,0,1)
      const paint=clamp((p[k]-177)/60,0,1)
      const q=wetness*(1-paint*.43)*(rural?.81:.54)
      const tone=(gn*22+grain*30+11*n(x*.133,y*.176))+(d<.57?15:0)+(d>.55&&d<.59?25:0)
      p[k]=p[k]*(1-q)+(89+tone)*q;p[k+1]=p[k+1]*(1-q)+(59+tone)*q;p[k+2]=p[k+2]*(1-q)+(39+tone*.87)*q
      if(d<.52){
        water[k]=255*clamp((.52-d)*19,0,1);water[k+1]=128+92*n(x*.042,y*.382)+grain*82
        water[k+2]=128+106*n(x*.027,y*.25);water[k+3]=255
      }
    }
  }
  c.putImageData(image,0,0);ctx.putImageData(ripples,0,0)
  for(const [cx,cz,rx,rz] of patches(rural)){
    for(let i=0;i<175;i++){
      const a=rnd()*2*pi,r=.58+rnd()**1.6*1.31,x=(cx+rx*r*Math.cos(a))*scale+w/2,y=(cz+rz*r*Math.sin(a))*scale+h/2
      const size=.49+rnd()**4*3.78
      c.fillStyle=rnd()<.82?'#371c0d6b':'#ffdb9a70'
      c.beginPath();c.ellipse(x,y,size,size*(.37+rnd()*.4),rnd()*2*pi,0,pi*2);c.fill()
    }
  }
  for(let j=0;j<34;j++){
    const sx=rnd()*32,sy=rnd()*15.6
    c.fillStyle='#1d100c40'
    for(let i=0;i<710;i++){
      const x=sx+(rnd()-.5)+rnd()*.53,y=sy+(rnd()-.5)*.43
      c.fillRect(x*scale,y*scale,rnd()*3,rnd()*3)
    }
  }
  map.needsUpdate=true
  const tex=new T.CanvasTexture(mask);tex.anisotropy=4
  return tex
}
export function pools(scene,mask){
  const shader={
    name:'ShallowWater',
    uniforms:{...Reflector.ReflectorShader.uniforms,wetMap:{value:null},clock:{value:0},night:{value:0}},
    vertexShader:`uniform mat4 textureMatrix;
    varying vec4 proj;
    varying vec2 coord;
    void main(){
      proj=textureMatrix*vec4(position,1.);
      coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform sampler2D wetMap,tDiffuse;
    uniform float clock,night;
    varying vec4 proj;
    varying vec2 coord;
    void main(){
      vec3 m=texture2D(wetMap,coord).rgb;
      if(m.r<.05)discard;
      vec2 q=proj.xy/proj.w+(m.bg-.5)*vec2(.019,.029);
      q.y+=.001*sin(coord.y*861.+clock*2.1);
      vec3 refl=texture2D(tDiffuse,q).rgb;
      float shine=.2*smoothstep(.57,.77,m.g)*(1.-.8*night);
      gl_FragColor=vec4(refl*(.62+.12*night)+vec3(.095,.063,.045)*(1.-.8*night)+shine,m.r*(.54+.22*night));
      #include <colorspace_fragment>
    }`
  }
  const mirror=new Reflector(new T.PlaneGeometry(32,1664/96),{textureWidth:640,textureHeight:360,multisample:0,clipBias:.002,shader})
  mirror.rotation.x=-pi/2;mirror.position.y=.007
  mirror.material.uniforms.wetMap.value=mask
  mirror.material.transparent=true;mirror.material.depthWrite=false
  mirror.renderOrder=-1
  scene.add(mirror);return mirror
}
// Painted dust: a round puff with a dark edge, light above and shade below, that shrinks away. Grass is a bold
// blade with an outline, mud and grit are flat drops.
const painted=`
          vec3 ink=vec3(.024,.006,.014),k;
          if(code>3.5){
            float t=part.w*37.;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*uv;float w=.2*(1.-4.*q.y*q.y)-abs(q.x);
            if(w<0.)discard;k=w<.055?vec3(.02,.09,.03):part.w<.5?vec3(.15,.48,.06):vec3(.46,.78,.1);
          }else if(code<.5){
            float left=sqrt(part.y/.58),r=.36+.6*left,a=atan(uv.y,uv.x);r*=.86+.13*abs(sin(a*2.5+part.w*9.));
            if(d>r)discard;
            float inner=length(uv*2.+vec2(.13,.16)*r);
            k=d>r-.1?vec3(.3,.13,.09):inner<r*.6?vec3(1.,.87,.62):vec3(.82,.55,.32);
          }else k=d>.7?ink:code>2.5?vec3(1.,.72,.2):code>1.5?vec3(.2,.07,.035):vec3(.62,.3,.1);
          gl_FragColor=vec4(k*glow,1.);
          #include <colorspace_fragment>
          return;`
export class Dirt{
  // bare(x,z) says how far the grass of the field is worn down to the earth; the other pitches have none.
  constructor(scene,venue,bare){
    this.rural=venue;this.bare=bare;this.index=0;this.stamp=0;this.counter=0
    this.entries=Array.from({length:490},()=>({life:0}))
    const geo=new T.BufferGeometry()
    this.pos=new T.BufferAttribute(new Float32Array(this.entries.length*3),3)
    this.info=new T.BufferAttribute(new Float32Array(this.entries.length*4),4)
    geo.setAttribute('position',this.pos);geo.setAttribute('detail',this.info)
    const art=this.art=look.painted
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{screen:{value:800},glow:{value:new T.Color(1,1,1)}},
      vertexShader:`attribute vec4 detail;varying vec4 part;uniform float screen;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp((detail.x*screen*projectionMatrix[1][1]*.5)/max(1.,-v.z),1.,192.);
          part=detail;
        }`,
      fragmentShader:`varying vec4 part;uniform vec3 glow;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float noise(vec2 p){
          vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        void main(){
          vec2 uv=gl_PointCoord-.5;
          float d=length(uv)*2.;
          if(part.y<.005||d>=1.)discard;
          float code=part.z;
          PAINTED
          float a=part.y;
          vec3 c;
          if(code>3.5){
            // A blade of grass, turned at random.
            float t=part.w*37.;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*uv;
            if(abs(q.x)>.13*(1.-2.*abs(q.y)))discard;
            c=mix(vec3(.13,.2,.035),vec3(.5,.47,.16),fract(part.w*7.3));a=.95;
          }else if(code<.5){
            vec2 p=gl_PointCoord*5.+part.w*13.;
            float g=noise(p)*.61+noise(p*2.7)*.28+noise(p*6.5)*.11;
            a*=smoothstep(.0,.63,1.-d)*(.24+g);
            c=mix(vec3(.325,.229,.154),vec3(.85,.717,.544),g+.22);
          }else{
            a*=1.-smoothstep(.66,1.,d);
            c=code>2.5?vec3(1.,.81,.51):code>1.5?vec3(.129,.047,.014):vec3(.44,.22,.082);
            c*=.58+part.w*.64+max(0.,.26-uv.y);
          }
          gl_FragColor=vec4(c*glow,a);
          #include <colorspace_fragment>
        }`.replace('PAINTED',art?painted:'')
    })
    this.clouds=new T.Points(geo,mat);this.clouds.frustumCulled=false;this.clouds.renderOrder=3;scene.add(this.clouds)
    const surf=document.createElement('canvas');surf.width=64;surf.height=96
    const c=surf.getContext('2d')
    for(let i=0;i<240;i++){
      const a=Math.random()*pi*2,r=Math.random()
      c.fillStyle='rgba(55,26,10,'+(Math.random()*.55+.14)+')'
      c.fillRect(31+Math.cos(a)*r*24,44+Math.sin(a)*r*43,3+Math.random()*6,4+Math.random()*9)
    }
    const map=new T.CanvasTexture(surf);map.colorSpace=T.SRGBColorSpace
    const mat2=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.42})
    this.scuffs=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),mat2,145)
    this.obj=new T.Object3D();this.scuffs.frustumCulled=false
    this.scuffs.count=0;scene.add(this.scuffs)
    this.reset()
  }
  // Dust is only as bright as the light that falls on it.
  night(k){this.clouds.material.uniforms.glow.value.setRGB(1-.62*k,1-.68*k,1-.68*k)}
  reset(){this.steps=[];for(const m of this.entries)m.life=0;this.scuffs.count=0;this.stamp=0;this.traces=[]}
  mark(x,z,angle,size){
    const m=this.obj
    m.position.set(x,.013,z);m.rotation.y=angle;m.scale.set(.16*size,1,.303*size);m.updateMatrix()
    this.scuffs.setMatrixAt(this.stamp++%145,m.matrix)
    this.scuffs.count=Math.min(this.stamp,145);this.scuffs.instanceMatrix.needsUpdate=true
  }
  emit(x,z,vx,vz,strength,step=false){
    const wetness=wet(x,z,this.rural),mud=wetness>.26,random=Math.random
    const grass=!!this.bare&&this.bare(x,z)<.5
    // A slide or a lunge tears a strip out of the grass.
    if(grass&&step===true&&strength>1.05)this.mark(x,z,Math.atan2(vx,vz),.8)
    const n=Math.ceil((mud?12:6)*strength)
    for(let i=0;i<n;i++){
      const m=this.entries[this.index++%this.entries.length]
      const cloud=!grass&&i<(mud?0:Math.ceil(strength*1.56)),a=random()*pi*2,r=random()*strength
      m.type=cloud?0:grass?4:mud?(random()<.15?3:2):1
      m.x=x+(random()-.5)*.28;m.z=z+(random()-.5)*.26;m.y=.048+random()*.083
      const scale=step?-.24:.115
      m.vx=(Math.cos(a)*r+vx*scale)*(cloud?.51:1)
      m.vz=(Math.sin(a)*r+vz*scale)*(cloud?.51:1)
      m.vy=cloud?.41+random()*.68:.54+random()*Math.min(4.15,1.35*strength)
      m.span=m.life=cloud?.54+random()*.38:.6+random()*.43
      m.size=cloud?.73+random()*.67+.22*strength:.017+random()*(mud?.057:.041)+(grass?.05:0)
      if(this.art)m.size*=cloud?.5:1.6
      m.id=random()
    }
  }
  update(dt,game,height){
    this.clouds.material.uniforms.screen.value=height
    for(const p of game.players){
      const count=Math.floor((p.phase-.264)/pi)
      if(game.phase==='play'&&this.steps[p.i]!==count&&Math.hypot(p.vx,p.vz)>1.45){
        const s=count%2?-1:1,x=p.x+.14*s*p.fz+.16*p.fx,z=p.z-.14*s*p.fx+.16*p.fz
        const mud=wet(x,z,this.rural)
        if(mud>.24)this.traces[p.i]=5
        if(this.traces[p.i]>0){this.mark(x,z,p.angle,1.15);this.traces[p.i]--}
        const speed=Math.hypot(p.vx,p.vz)
        if(speed>3.15||mud>.18)this.emit(x,z,p.vx,p.vz,clamp((speed-2)*.29,.46,1.45),'foot')
      }
      this.steps[p.i]=count
    }
    const b=game.b
    this.counter+=dt
    if(b.y<.24&&this.counter>.051&&Math.hypot(b.vx,b.vz)>3.88&&wet(b.x,b.z,this.rural)>.35){
      this.emit(b.x,b.z,-b.vx,-b.vz,.85);this.counter=0
    }
    let i=0
    for(const m of this.entries){
      if(m.life<=0)continue
      m.life-=dt
      m.x+=m.vx*dt;m.z+=m.vz*dt;m.y+=m.vy*dt
      if(!m.type){m.vy-=dt*.52;m.vx+=dt*.68}
      else if(m.type===4){m.vy-=dt*6;m.vy*=1-dt*2.2;m.vx*=1-dt*1.5;m.vz*=1-dt*1.5}
      else m.vy-=dt*9.81
      if(m.y<0){
        if(m.type===2&&m.id>.8)this.mark(m.x,m.z,m.id*pi,.39)
        m.life=0;continue
      }
      const f=Math.max(0,m.life/m.span)
      this.pos.setXYZ(i,m.x,m.y,m.z)
      this.info.setXYZW(i++,m.size*(m.type?1:1.32-f),m.type?.94:.58*f*f,m.type,m.id)
    }
    this.clouds.geometry.setDrawRange(0,i)
    this.pos.needsUpdate=this.info.needsUpdate=true
  }
}
