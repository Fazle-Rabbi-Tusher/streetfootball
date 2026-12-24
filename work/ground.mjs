// What feet and ball throw up: dust, blades of grass, mud, and the marks they leave on the ground.
import * as T from 'three'
import {wet,clamp} from './physics.mjs'
const pi=Math.PI
export class Dirt{
  // bare(x,z) says how far the grass of the field is worn down to the earth; the other pitches have none.
  constructor(scene,venue,bare){
    this.rural=venue;this.bare=bare;this.index=0;this.stamp=0;this.counter=0
    this.entries=Array.from({length:490},()=>({life:0}))
    const geo=new T.BufferGeometry()
    this.pos=new T.BufferAttribute(new Float32Array(this.entries.length*3),3)
    this.info=new T.BufferAttribute(new Float32Array(this.entries.length*4),4)
    geo.setAttribute('position',this.pos);geo.setAttribute('detail',this.info)
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{screen:{value:800},glow:{value:new T.Color(1,1,1)},
        // The dust has the colour of the ground it comes from: street, river clay, worn field.
        light:{value:new T.Vector3(...[[.84,.68,.47],[.95,.64,.34],[.80,.54,.30]][venue]||[.8,.6,.4])},dim:{value:new T.Vector3(...[[.46,.34,.26],[.50,.27,.15],[.38,.21,.12]][venue]||[.4,.3,.2])}},
      vertexShader:`attribute vec4 detail;varying vec4 part;uniform float screen;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*v;
          // A puff sits on the ground, a hand's width behind the place it comes from, so it hides feet but never the whole player.
          if(detail.z<.5){vec4 q=projectionMatrix*(v-vec4(0.,0.,.1,0.));gl_Position.z=q.z/q.w*gl_Position.w;}
          gl_PointSize=clamp((detail.x*screen*projectionMatrix[1][1]*.5)/max(1.,-v.z),1.,192.);
          part=detail;
        }`,
      fragmentShader:`varying vec4 part;uniform vec3 glow,light,dim;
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
          float a=part.y;
          vec3 c;
          if(code>3.5){
            // A blade of grass, turned at random.
            float t=part.w*37.;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*uv;
            if(abs(q.x)>.15*(1.-2.*abs(q.y)))discard;
            c=mix(vec3(.09,.24,.05),vec3(.62,.74,.16),step(.0,q.x)*.6+.4*fract(part.w*7.3));a=1.;
          }else if(code<.5){
            // Dry brush: a loose puff with a torn edge, a little darker below, that thins out to nothing.
            float left=sqrt(min(1.,part.y/.58)),n=.65*noise(uv*6.+part.w*40.)+.35*noise(uv*17.-part.w*23.),r=.98*sqrt(left);
            a=smoothstep(.04,.42,r-d*.92-.5*(n-.28))*.62*left;
            c=mix(mix(dim,light,.5),light*1.06,smoothstep(-.2,.16,.05-uv.y*.8-uv.x*.4+.35*(n-.5)));
          }else{
            // A drop of mud or a crumb of earth: a long, uneven fleck in two flat tones.
            float t=part.w*41.;vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*uv;q.y*=1.6+1.1*fract(part.w*13.);
            if(length(q)>.4+.08*sin(atan(q.y,q.x)*3.+t))discard;
            c=code>2.5?vec3(1.,.81,.51):code>1.5?vec3(.15,.07,.035):vec3(.46,.25,.11);
            c*=uv.y+uv.x*.5<-.1?1.45:.85;
          }
          gl_FragColor=vec4(c*glow,a);
          #include <colorspace_fragment>
        }`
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
      const cloud=!grass&&i<(mud?0:Math.ceil(strength*3)),a=random()*pi*2,r=random()*strength
      m.type=cloud?0:grass?4:mud?(random()<.15?3:2):1
      m.x=x+(random()-.5)*.28;m.z=z+(random()-.5)*.26;m.y=cloud?.07+random()*.1:.048+random()*.083
      const scale=step?-.24:.115
      m.vx=(Math.cos(a)*r+vx*scale)*(cloud?.51:1)
      m.vz=(Math.sin(a)*r+vz*scale)*(cloud?.51:1)
      m.vy=cloud?.3+random()*.5:.54+random()*Math.min(4.15,1.35*strength)
      m.span=m.life=cloud?.54+random()*.38:.6+random()*.43
      m.size=cloud?.13+random()**2*.26+.05*strength:.018+random()*(mud?.075:.03)+(grass?.08:0)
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
