// The mark of a perfect shot: a bright ribbon behind the ball and a flash of light where it was struck.
import * as T from 'three'
import {look} from './look.mjs'
const N=22,LIFE=.3
export class Trail{
  constructor(scene){
    // The ribbon is two rows of points along the last LIFE seconds of the ball's flight, turned to the camera.
    this.pos=new T.BufferAttribute(new Float32Array(N*6),3);this.info=new T.BufferAttribute(new Float32Array(N*4),2)
    const geo=new T.BufferGeometry(),index=[]
    for(let i=0;i<N-1;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
    geo.setAttribute('position',this.pos);geo.setAttribute('info',this.info);geo.setIndex(index)
    // The painted ones are flat: a dark edge, orange, yellow and white, and a burst with a jagged rim.
    const art=look.painted;this.wide=art?.2:.13
    this.ribbon=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:'attribute vec2 info;varying vec2 v;void main(){v=info;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // Pale in the middle, gold at the edges, fading out along its length.
      fragmentShader:art?`varying vec2 v;void main(){
        float d=abs(v.y)/max(.05,smoothstep(0.,.3,v.x)),t=v.x;if(d>1.)discard;
        vec3 c=d>.8?vec3(.024,.006,.014):d>.5?vec3(1.,.16,.02):d>.22*t+.05?vec3(1.,.57,.02):vec3(1.,.95,.72);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`:`varying vec2 v;void main(){
        float e=1.-v.y*v.y;
        gl_FragColor=vec4(mix(vec3(1.,.5,.04),vec3(1.,.93,.62),e*v.x),v.x*(.25+.75*e)*.92);
        #include <colorspace_fragment>
      }`}))
    this.star=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{age:{value:1}},
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // Eight rays that run outward and thin away.
      fragmentShader:art?`varying vec2 v;uniform float age;void main(){
        float a=atan(v.y,v.x)*11./6.28318,k=abs(fract(a+.13)-.5)*2.,d=length(v)/(.52+.4*k),hole=max(0.,age*2.-.45);
        if(d>1.||d<hole)discard;
        vec3 c=d>.87?vec3(.024,.006,.014):d>.6?vec3(1.,.16,.02):d>.34?vec3(1.,.57,.02):vec3(1.,.95,.72);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`:`varying vec2 v;uniform float age;void main(){
        float d=length(v),a=atan(v.y,v.x),ray=pow(abs(cos(a*4.)),9.);
        float glow=smoothstep(.5,0.,d)*(1.-age),spike=ray*smoothstep(1.,.35,d)*smoothstep(age*.9-.1,age*.9+.12,d);
        float m=clamp(glow+spike,0.,1.)*(1.-age*age);
        gl_FragColor=vec4(mix(vec3(1.,.62,.08),vec3(1.,.97,.8),glow),m);
        #include <colorspace_fragment>
      }`}))
    for(const m of [this.ribbon,this.star]){m.frustumCulled=false;m.renderOrder=4;m.visible=false;scene.add(m)}
    this.path=Array.from({length:N},()=>({x:0,y:0,z:0,t:9}))
    this.d=new T.Vector3();this.side=new T.Vector3();this.eye=new T.Vector3()
    this.clear()
  }
  clear(){for(const p of this.path)p.t=9;this.age=1;this.ribbon.visible=this.star.visible=false}
  // The trail starts at the foot, so the first pictures have no gap behind the ball.
  strike(b){this.clear();this.age=0;this.star.position.set(b.x,b.y+.05,b.z);Object.assign(this.path[0],{x:b.x,y:b.y,z:b.z,t:0})}
  update(dt,b,camera){
    const {path,pos,info,d,side,eye}=this
    this.age=Math.min(1,this.age+dt/.32)
    this.star.visible=this.age<1
    if(this.star.visible){this.star.material.uniforms.age.value=this.age;this.star.scale.setScalar(1.1+1.5*this.age);this.star.quaternion.copy(camera.quaternion)}
    for(const p of path)p.t+=dt
    if(dt&&b.shot&&b.perfect){
      // A shot that comes to this screen a little late starts its trail where it is first seen.
      const p=path.pop();p.x=b.x;p.y=b.y;p.z=b.z;p.t=0;path.unshift(p)
    }
    this.ribbon.visible=path[1].t<LIFE
    if(!this.ribbon.visible)return
    for(let i=0;i<N;i++){
      const last=path[i].t<LIFE?i:Math.max(0,path.findIndex(p=>p.t>=LIFE)-1),p=path[last],q=path[Math.max(0,last-1)],n=path[Math.min(N-1,last+1)]
      const o=n.t<LIFE?n:p
      d.set(q.x-o.x,q.y-o.y,q.z-o.z);eye.set(camera.position.x-p.x,camera.position.y-p.y,camera.position.z-p.z)
      side.crossVectors(d,eye).normalize()
      const fresh=Math.max(0,1-p.t/LIFE),w=this.wide*(.25+.75*fresh)
      pos.setXYZ(i*2,p.x+side.x*w,p.y+side.y*w,p.z+side.z*w);pos.setXYZ(i*2+1,p.x-side.x*w,p.y-side.y*w,p.z-side.z*w)
      info.setXY(i*2,fresh,1);info.setXY(i*2+1,fresh,-1)
    }
    pos.needsUpdate=info.needsUpdate=true
  }
}
