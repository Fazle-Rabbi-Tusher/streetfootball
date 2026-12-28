// What everybody gets to see when a person has hit the right moment. A street move or a tackle: an alpana opens on the ground, petals fly up, and stars go round the head of
// whoever has been beaten. A bicycle kick: the way of his boot stays in the air, as wide and as striped as the stroke of a tiger's paw; the better the kick, the larger.
// For the eye only: the match knows nothing of it. The trail behind the ball is in trail.mjs, the rings in the air are in burst.mjs.
import * as T from 'three'
import {P} from './engine/doll/skeleton.mjs'
import {board,dice} from './ink.mjs'
const {sin,cos,min,max,hypot,PI,random}=Math,TAU=PI*2,clamp=(v,a,b)=>max(a,min(b,v))
const NOISE=`
float dice(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dice(i),dice(i+vec2(1,0)),f.x),mix(dice(i+vec2(0,1)),dice(i+vec2(1,1)),f.x),f.y);}`
// ---- The alpana: what is painted with rice paste on the ground before a house when there is something to celebrate.
const CREAM='#fff0cf',RED='#d9281f',SUN='#ffc022',INK='#24130f'
function alpana(n=768){
  const el=board(n,n),c=el.getContext('2d'),u=n/2.06,r=dice(21);c.translate(n/2,n/2);c.scale(u,u);c.lineCap=c.lineJoin='round'
  // Everything has a line of ink round it, so that it can be read on grass, on earth and on bricks.
  const round=(count,f,turn=0)=>{for(let i=0;i<count;i++){c.save();c.rotate(turn+i/count*TAU);f(i);c.restore()}},both=(count,path,fill,line=.022,turn=0)=>{for(const ink of [1,0])round(count,()=>{c.beginPath();path();c.lineWidth=line;c.strokeStyle=c.fillStyle=ink?INK:fill;if(ink)c.stroke();c.fill()},turn)}
  const petal=(a,b,w)=>()=>{c.moveTo(a,0);c.quadraticCurveTo(a+(b-a)*.42,w,b,0);c.quadraticCurveTo(a+(b-a)*.42,-w,a,0)},dot=(at,q)=>()=>c.arc(at,0,q,0,TAU)
  const hoop=(q,w,color)=>{for(const [k,tint] of [[w+.024,INK],[w,color]]){c.lineWidth=k;c.strokeStyle=tint;c.beginPath();c.arc(0,0,q,0,TAU);c.stroke()}}
  // Outside: curls and leaves, then scallops with a dot in each of them.
  both(16,petal(.8,.985,.07),RED);both(16,()=>{c.moveTo(.79,.05);c.bezierCurveTo(.9,.11,.965,.09,.945,.155);c.bezierCurveTo(.9,.2,.86,.15,.89,.135);c.bezierCurveTo(.87,.13,.83,.13,.77,.105)},CREAM,.02,PI/16)
  for(const [w,tint] of [[.062,INK],[.036,CREAM]])round(24,()=>{c.lineWidth=w;c.strokeStyle=tint;c.beginPath();c.arc(.735,0,.092,-1.75,1.75);c.stroke()});both(24,dot(.765,.022),SUN,.016)
  hoop(.72,.028,CREAM);hoop(.655,.016,RED)
  // The lotus: twelve broad petals, a red one in each, and leaves between them.
  both(12,petal(.4,.625,.062),'#1f8f5f',.02,PI/12);both(12,petal(.3,.635,.135),CREAM,.024);both(12,petal(.36,.575,.07),RED,.012);both(12,dot(.475,.017),SUN,.006)
  hoop(.3,.026,CREAM);both(20,dot(.252,.015),CREAM,.014);both(8,petal(.05,.225,.085),SUN,.022);both(8,petal(.09,.19,.034),RED,.008);both(1,dot(0,.062),CREAM);both(1,dot(0,.03),RED,.004)
  // Paste is never quite even.
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-out';for(let i=0;i<n*2.4;i++){c.fillStyle='rgba(0,0,0,'+r()*.4+')';c.fillRect(r()*n,r()*n,1+r()*2.4,1+r()*2)}
  const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
let painted=null
const PETALS=84,STARS=6,TINTS=['#ff8a12','#ffb01c','#ff5a1f','#e0302a','#ffd34a','#f2f0c8','#2f9a57']
export class Wonder{
  constructor(scene){
    this.ground=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:painted||=alpana()},open:{value:0},gone:{value:0},dim:{value:1}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // It is painted from the middle outwards, with a line of gold where it has got to, and wears off the same way.
      fragmentShader:NOISE+`varying vec2 v;uniform sampler2D map;uniform float open,gone,dim;void main(){
        vec2 q=v*2.-1.;float l=length(q),w=atan(q.y,q.x),rag=.07*soft(vec2(w*3.,l*6.)),front=open*1.12-l-rag;if(front<0.||l>1.)discard;
        vec4 c=texture2D(map,v);float hot=smoothstep(.16,0.,front)*step(open,.985);c.rgb=mix(c.rgb*dim,vec3(1.1,.62,.08),hot);c.a=max(c.a,hot*.85)*smoothstep(0.,.18,l+.12-gone*1.3+rag);
        if(c.a<.02)discard;gl_FragColor=c;
        #include <colorspace_fragment>
      }`}))
    this.ground.renderOrder=2;this.ground.position.y=.013
    // ---- Petals of marigold and krishnachura, each painted flat with a line round it.
    const leaf=new T.PlaneGeometry(1,1,1,4),at=leaf.attributes.position;for(let i=0;i<at.count;i++)at.setZ(i,.9*at.getY(i)**2)
    this.petals=new T.InstancedMesh(leaf,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{dim:{value:1}},
      vertexShader:'varying vec2 v;varying vec3 tint;void main(){v=uv*2.-1.;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;varying vec3 tint;uniform float dim;void main(){float w=.92*sqrt(max(0.,1.-v.y*v.y))*(.72+.28*v.y),e=w-abs(v.x);if(e<0.)discard;
        vec3 c=mix(tint*.62,tint,smoothstep(-.5,.35,v.x+v.y*.6));c=mix(vec3(.035,.012,.01),c,smoothstep(.10,.17,e)*step(.06,abs(v.x)+smoothstep(.1,.6,v.y)));gl_FragColor=vec4(c*(gl_FrontFacing?1.:.72)*dim,1.);
        #include <colorspace_fragment>
      }`}),PETALS)
    this.bits=Array.from({length:PETALS},()=>({l:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,q:new T.Quaternion(),w:new T.Vector3(),s:1}));this.next=0;this.c=new T.Color();for(let i=0;i<PETALS;i++)this.petals.setColorAt(i,this.c.set(TINTS[0]))
    // ---- Stars round the head of whoever has been beaten.
    this.stars=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;void main(){float w=atan(v.x,v.y),s=abs(mod(w+.62832,1.25664)-.62832),l=length(v),d=l*cos(s)+l*sin(s)*1.38-.62;if(d>.2)discard;
        vec3 c=mix(vec3(1.,.52,.03),vec3(1.,.82,.18),smoothstep(-.5,.6,v.y-v.x*.4));gl_FragColor=vec4(mix(c,vec3(.02,.008,.006),smoothstep(-.02,.03,d)),smoothstep(.2,.16,d));
        #include <colorspace_fragment>
      }`}),STARS)
    // ---- The stroke of a bicycle kick: a crescent round his hips, along the way of the boot. s: how far along it, w: from the inner edge (-1) to the outer one (1).
    const N=56,geo=new T.BufferGeometry(),way=new Float32Array((N+1)*4),index=[];for(let i=0;i<=N;i++)way.set([i/N,-1,i/N,1],i*4);for(let i=0;i<N;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
    geo.setAttribute('way',new T.BufferAttribute(way,2));geo.setAttribute('position',new T.BufferAttribute(new Float32Array((N+1)*6),3));geo.setIndex(index)
    this.stroke=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{from:{value:0},to:{value:1},r:{value:1.2},wide:{value:.7},age:{value:1},seed:{value:0},best:{value:1}},
      vertexShader:`attribute vec2 way;uniform float from,to,r,wide;varying vec2 v;varying float m;void main(){v=way;float a=mix(from,to,way.x),fat=pow(sin(3.14159*pow(clamp(way.x,.0001,1.),1.75)),.8),q=r+wide*(.24-.76*(.5-.5*way.y))*max(fat,.02);
        m=fat;gl_Position=projectionMatrix*modelViewMatrix*vec4(cos(a)*q,sin(a)*q,0.,1.);}`,
      // Flat paint with ink round it, torn into three claws at the tail. It goes the way it came: from the tail on.
      fragmentShader:NOISE+`varying vec2 v;varying float m;uniform float age,seed,best;void main(){
        float s=v.x,y=v.y*.5+.5,e=min(y,1.-y)*m,back=smoothstep(.22,1.,age),claw=smoothstep(.62,.18,s)*smoothstep(.30,.16,abs(fract(y*3.)-.5)*-1.+.5)*1.2,rag=.5*soft(vec2(y*7.+seed,s*9.))+.5*soft(vec2(y*21.+seed,s*17.));
        float body=e*2.2-claw*.42-(1.-s)*rag*.34-back*(1.5*(1.-s)+.9*rag)*1.1;if(body<.0||age<.0)discard;
        vec3 hot=mix(vec3(.70,.05,.02),vec3(1.,.30,.02),smoothstep(.05,.34,y+rag*.2));hot=mix(hot,vec3(1.,.58,.04),smoothstep(.36,.60,y+rag*.16));hot=mix(hot,vec3(1.,.84,.24),smoothstep(.66,.84,y+rag*.1));
        vec3 pale=mix(vec3(.86,.55,.22),vec3(1.,.86,.55),smoothstep(.2,.8,y));vec3 c=mix(pale,hot,best);
        // Stripes of a tiger, from the inner edge outwards.
        float k=floor(s*15.+seed),f=abs(fract(s*15.+seed+y*.55)-.5)*2.,far=.24+.42*dice(vec2(k,seed));c=mix(c,vec3(.03,.012,.01),best*smoothstep(.10,-.05,f-(1.-y/far)*.62)*step(y,far)*smoothstep(.06,.2,s));
        c=mix(vec3(.03,.012,.01),c,smoothstep(.05,.10,body));gl_FragColor=vec4(c,1.-smoothstep(.72,1.,age));
        #include <colorspace_fragment>
      }`}))
    this.stroke.renderOrder=4
    for(const m of [this.ground,this.petals,this.stars,this.stroke]){m.frustumCulled=false;m.visible=false;scene.add(m)}
    for(const m of [this.petals,this.stars])m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.m=new T.Matrix4();this.v=new T.Vector3();this.s=new T.Vector3();this.q=new T.Quaternion();this.clear()
  }
  clear(){this.age=this.life=this.kick=0;this.on=null;this.poor=-1;this.left=0;for(const b of this.bits)b.l=0;for(const m of [this.ground,this.petals,this.stars,this.stroke])m.visible=false}
  /** An alpana opens at (x,z), size metres wide from the middle, and stays for so many seconds. */
  open(x,z,size,life){Object.assign(this,{age:0,life,size});this.ground.position.x=x;this.ground.position.z=z;this.ground.rotation.y=random()*TAU;this.ground.visible=true}
  /** So many petals fly up from (x,y,z), and a little along (dx,dz). */
  throw(x,y,z,n,force=1,dx=0,dz=0){
    for(let i=0;i<n;i++){
      const k=this.next=(this.next+1)%PETALS,b=this.bits[k],a=random()*TAU,v=(.7+1.9*random())*force
      Object.assign(b,{x:x+cos(a)*.15,y,z:z+sin(a)*.15,vx:cos(a)*v+dx*(.4+random()),vz:sin(a)*v+dz*(.4+random()),vy:(2+3.4*random())*force**.5,l:1+.8*random(),s:.085+.075*random()})
      b.w.set(random()-.5,random()-.5,random()-.5).multiplyScalar(22);b.q.set(random()-.5,random()-.5,random()-.5,random()-.5).normalize();this.petals.setColorAt(k,this.c.set(TINTS[random()*TINTS.length|0]))
    }
    this.petals.instanceColor.needsUpdate=true
  }
  /** Stars go round the head of player i for so many seconds, from wait seconds on. */
  daze(i,seconds,wait=0){this.poor=i;this.left=seconds;this.wait=wait}
  /** Somebody has just struck a bicycle kick. rig: how he is drawn at this moment, (nx,nz): the way to the goal, power: 1 good, 2 and more perfect. */
  bicycle(rig,nx,nz,power){
    // The boot that is up is the one he strikes with.
    const p=rig.p,h=[p[0],p[1],p[2]],f=(p[P.ftL*3+1]>p[P.ftR*3+1]?P.ftL:P.ftR)*3,ahead=(p[f]-h[0])*nx+(p[f+2]-h[2])*nz,up=p[f+1]-h[1],best=power>1,a=Math.atan2(max(.2,up),ahead),u=this.stroke.material.uniforms
    // In the plane of the kick: x is the way to the goal, y is up.
    this.stroke.position.set(h[0],h[1],h[2]);this.stroke.quaternion.setFromRotationMatrix(this.m.makeBasis(this.v.set(nx,0,nz),this.s.set(0,1,0),new T.Vector3(-nz,0,nx)))
    u.r.value=max(.75,hypot(ahead,up))+.12;u.wide.value=best?.92:.5;u.best.value=+best;u.seed.value=random()*20;u.from.value=a+(best?2.5:1.7);u.to.value=a;this.on={a,best};this.kick=0;this.stroke.visible=true
    if(best){this.open(h[0],h[2],2.5,1.5);this.throw(h[0],h[1]-.2,h[2],44,1.25,nx,nz)}else this.throw(h[0],h[1]-.2,h[2],10,.8,nx,nz)
  }
  /** dt: seconds as they pass in the match. rig(i): how player i is drawn. dim: how much light there is, 1 by day. */
  update(dt,rig,camera,dim=1){
    const {m,v,s,q}=this
    if(this.ground.visible){
      const u=this.ground.material.uniforms;this.age+=dt;const k=min(1,this.age/.42);u.open.value=1-(1-k)**3;u.gone.value=clamp((this.age-this.life)/.55,0,1);u.dim.value=dim
      this.ground.scale.setScalar(this.size*(1+.05*sin(PI*min(1,this.age/.5))));this.ground.rotation.y+=dt*.35;if(this.age>this.life+.55)this.ground.visible=false
    }
    if(this.stroke.visible){
      this.kick+=dt;const u=this.stroke.material.uniforms,T1=this.on.best?.62:.4,k=min(1,this.kick/.13);u.to.value=this.on.a-1.15*(1-(1-k)**2);u.age.value=this.kick/T1;this.stroke.scale.setScalar(1+.12*min(1,this.kick/T1));if(this.kick>T1)this.stroke.visible=false
    }
    let n=0;for(const [i,b] of this.bits.entries()){
      if(b.l<=0){this.petals.setMatrixAt(i,m.makeScale(0,0,0));continue}
      n++;b.l-=dt;const drag=Math.exp(-dt*1.9);b.vx*=drag;b.vz*=drag;b.vy=b.vy*Math.exp(-dt*1.3)-4.6*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt
      if(b.y<.03){b.y=.03;b.vx=b.vz=b.vy=0;b.w.multiplyScalar(.2)}
      const w=b.w.length();if(w>.01&&dt)b.q.premultiply(q.setFromAxisAngle(v.copy(b.w).divideScalar(w),w*dt))
      this.petals.setMatrixAt(i,m.compose(v.set(b.x,b.y,b.z),b.q,s.setScalar(b.s*min(1,b.l*4)*1.5)))
    }
    this.petals.visible=n>0;if(n){this.petals.instanceMatrix.needsUpdate=true;this.petals.material.uniforms.dim.value=dim}
    if(this.poor>=0){
      if(this.wait>0)this.wait-=dt;else this.left-=dt
      const r=rig(this.poor),on=this.wait<=0&&this.left>0&&!!r;this.stars.visible=on;if(this.left<=0||!r)this.poor=-1
      if(on){
        this.spin=(this.spin||0)+dt*5.2;const h=P.head*3,pop=min(1,this.left*5);q.copy(camera.quaternion)
        for(let i=0;i<STARS;i++){const a=this.spin+i/STARS*TAU;this.stars.setMatrixAt(i,m.compose(v.set(r.p[h]+cos(a)*.42,r.p[h+1]+.44+.05*sin(a*2),r.p[h+2]+sin(a)*.42),q,s.setScalar(pop*(.23+.045*sin(a)))))}
        this.stars.instanceMatrix.needsUpdate=true
      }
    }
  }
}
