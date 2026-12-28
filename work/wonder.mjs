// What is drawn into the air when a person has hit the right moment. A street move or a tackle: stars go round the head of whoever has been beaten. A bicycle kick: the way of
// his boot stays in the air, as wide and as striped as the stroke of a tiger's paw; the better the kick, the larger. Nothing is painted on the ground.
// For the eye only: the match knows nothing of it. The slow motion is in slowmo.mjs, its cameras in cuts.mjs, the trail behind the ball in trail.mjs, the rings in the air in burst.mjs.
import * as T from 'three'
import {P} from './engine/doll/skeleton.mjs'
const {sin,cos,min,max,hypot,PI,random}=Math,TAU=PI*2
const NOISE=`
float dice(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dice(i),dice(i+vec2(1,0)),f.x),mix(dice(i+vec2(0,1)),dice(i+vec2(1,1)),f.x),f.y);}`
const STARS=6
export class Wonder{
  constructor(scene){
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
    for(const m of [this.stars,this.stroke]){m.frustumCulled=false;m.visible=false;scene.add(m)}
    this.stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.m=new T.Matrix4();this.v=new T.Vector3();this.s=new T.Vector3();this.q=new T.Quaternion();this.clear()
  }
  clear(){this.kick=0;this.on=null;this.poor=-1;this.left=0;this.stars.visible=this.stroke.visible=false}
  /** Stars go round the head of player i for so many seconds, from wait seconds on. */
  daze(i,seconds,wait=0){this.poor=i;this.left=seconds;this.wait=wait}
  /** Somebody has just struck a bicycle kick. rig: how he is drawn at this moment, (nx,nz): the way to the goal, power: 1 good, 2 and more perfect. */
  bicycle(rig,nx,nz,power){
    // The boot that is up is the one he strikes with.
    const p=rig.p,h=[p[0],p[1],p[2]],f=(p[P.ftL*3+1]>p[P.ftR*3+1]?P.ftL:P.ftR)*3,ahead=(p[f]-h[0])*nx+(p[f+2]-h[2])*nz,up=p[f+1]-h[1],best=power>1,a=Math.atan2(max(.2,up),ahead),u=this.stroke.material.uniforms
    // In the plane of the kick: x is the way to the goal, y is up.
    this.stroke.position.set(h[0],h[1],h[2]);this.stroke.quaternion.setFromRotationMatrix(this.m.makeBasis(this.v.set(nx,0,nz),this.s.set(0,1,0),new T.Vector3(-nz,0,nx)))
    u.r.value=max(.75,hypot(ahead,up))+.12;u.wide.value=best?.92:.5;u.best.value=+best;u.seed.value=random()*20;u.from.value=a+(best?2.5:1.7);u.to.value=a;this.on={a,best};this.kick=0;this.stroke.visible=true
  }
  /** dt: seconds as they pass in the match. rig(i): how player i is drawn. */
  update(dt,rig,camera){
    const {m,v,s,q}=this
    if(this.stroke.visible){
      this.kick+=dt;const u=this.stroke.material.uniforms,T1=this.on.best?.62:.4,k=min(1,this.kick/.13);u.to.value=this.on.a-1.15*(1-(1-k)**2);u.age.value=this.kick/T1;this.stroke.scale.setScalar(1+.12*min(1,this.kick/T1));if(this.kick>T1)this.stroke.visible=false
    }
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
