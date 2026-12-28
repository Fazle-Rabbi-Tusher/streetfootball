// The mark of a perfect shot, and of a perfect skill move: strands of light drawn out behind the ball, and a flash where it was struck. A perfect
// volley, header or bicycle kick draws a flame instead, striped like a Bengal tiger.
import * as T from 'three'
const N=26
const NOISE=`
float dice(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dice(i),dice(i+vec2(1,0)),f.x),mix(dice(i+vec2(0,1)),dice(i+vec2(1,1)),f.x),f.y);}`
export class Trail{
  constructor(scene){
    // The ribbon is two rows of points along the last `life` seconds of the ball's flight, turned to the camera.
    this.life=.34
    this.pos=new T.BufferAttribute(new Float32Array(N*6),3);this.info=new T.BufferAttribute(new Float32Array(N*4),2)
    const geo=new T.BufferGeometry(),index=[]
    for(let i=0;i<N-1;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2)}
    geo.setAttribute('position',this.pos);geo.setAttribute('info',this.info);geo.setIndex(index)
    // Dry brush: loose strands that run along the path, white at the ball, then gold, then orange, and torn at the end.
    this.wide=.125
    this.ribbon=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{turn:{value:0},hot:{value:0},clock:{value:0}},
      vertexShader:'attribute vec2 info;varying vec2 v;varying float far;void main(){v=info;vec4 p=modelViewMatrix*vec4(position,1.);far=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader:NOISE+`varying vec2 v;varying float far;uniform float turn,hot,clock;
      // Flat paint with an ink line round it: tongues of fire that run back from the ball, and black stripes that taper off towards the middle. Next to the lens
      // it fades, so that it hides nobody.
      vec4 tiger(){
        float s=1.-v.x,m=s*12.,d=abs(v.y),up=step(0.,v.y),lick=.6*soft(vec2(v.y*1.7+turn,m*.9-clock*9.))+.4*soft(vec2(v.y*5.+turn,m*2.6-clock*16.));
        float body=1.-d-(.10+1.05*s)*lick-smoothstep(.4,1.,s)*.3;if(body<.01)discard;
        vec3 c=mix(vec3(.74,.06,.02),vec3(1.,.33,.02),smoothstep(.12,.17,body));c=mix(c,vec3(1.,.60,.04),smoothstep(.36,.42,body));c=mix(c,vec3(1.,.86,.26),smoothstep(.62,.68,body-.2*s));c=mix(c,vec3(1.25,1.15,.85),smoothstep(.70,.80,body+.25-5.*s));
        // m: metres behind the ball. Every stripe has a length of its own, and the two sides take turns.
        float q=m*1.5+(1.-d)*.7+up*.5+.3*soft(vec2(m*2.,v.y*3.+turn)),k=floor(q),f=abs(fract(q)-.5)*2.,from=.12+.32*dice(vec2(k,up+floor(turn)));
        float ink=step(from,d)*smoothstep(.08,-.04,f-(d-from)/(1.-from)*.72)*smoothstep(.01,.05,s);
        c=mix(c,vec3(.055,.025,.02),max(ink,smoothstep(.075,.05,body)));return vec4(c,smoothstep(1.,.93,s)*smoothstep(1.5,2.9,far));
      }
      void main(){
        if(hot>.5){gl_FragColor=tiger();
          #include <colorspace_fragment>
          return;}
        float t=v.x,d=abs(v.y),strand=smoothstep(.12,.88,.58*soft(vec2(v.y*3.6+turn*7.,t*1.3-turn))+.42*soft(vec2(v.y*10.+turn*3.,t*2.4-turn*2.)));
        float a=smoothstep(.0,.07,1.-d*(1.15-.25*t)-strand*(1.1-.55*t))*smoothstep(0.,.10,t*1.45-strand*(1.2-t));
        if(a<.01)discard;
        float heat=clamp(t*1.05-d*.85-strand*.35+.18,0.,1.);
        vec3 c=mix(vec3(1.,.20,.03),vec3(1.,.55,.05),smoothstep(.15,.5,heat));c=mix(c,vec3(1.25,1.12,.80),smoothstep(.55,.9,heat));
        gl_FragColor=vec4(c,a*(.25+.70*t)*smoothstep(.35,1.5,far));
        #include <colorspace_fragment>
      }`}))
    // The flash: strokes of different length around a white heart, open in the middle as it grows.
    this.star=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{age:{value:1},turn:{value:0}},
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:NOISE+`varying vec2 v;uniform float age,turn;void main(){
        float w=atan(v.y,v.x)/6.28318+.5,k=floor(w*17.),f=abs(fract(w*17.)-.5)*2.,l=length(v),far=.45+.55*dice(vec2(k,turn)),thin=.62-.42*l/far;
        float from=age*age*far*.95,ray=smoothstep(.10,-.04,f-thin)*smoothstep(0.,.05,far-l)*smoothstep(-.03,.03,l-from);
        float heart=smoothstep(.30,.24,l+.05*soft(v*9.+turn))*(1.-smoothstep(.15,.5,age)),a=max(ray,heart);if(a<.01)discard;
        vec3 c=mix(vec3(1.25,1.12,.80),mix(vec3(1.,.62,.08),vec3(1.,.24,.04),smoothstep(.4,.9,l)),smoothstep(.16,.42,l+age*.3));
        gl_FragColor=vec4(c,a*(1.-smoothstep(.55,1.,age)));
        #include <colorspace_fragment>
      }`}))
    for(const m of [this.ribbon,this.star]){m.frustumCulled=false;m.renderOrder=4;m.visible=false;scene.add(m)}
    this.path=Array.from({length:N},()=>({x:0,y:0,z:0,t:9}))
    this.d=new T.Vector3();this.side=new T.Vector3();this.eye=new T.Vector3()
    this.clear()
  }
  clear(){for(const p of this.path)p.t=9;this.age=1;this.ribbon.visible=this.star.visible=false}
  // The trail starts at the foot, so the first pictures have no gap behind the ball.
  strike(b){this.clear();this.age=0;this.hot=!!b.hot;this.ribbon.material.uniforms.hot.value=+this.hot;this.life=this.hot?.5:.34;this.wide=this.hot?.34:.125;const t=this.star.material.uniforms.turn.value=Math.random()*9;this.ribbon.material.uniforms.turn.value=t;this.star.position.set(b.x,b.y+.05,b.z);Object.assign(this.path[0],{x:b.x,y:b.y,z:b.z,t:0})}
  /** near: the camera is close to it, so many seconds of the screen pass: then its star is a small one, and does not stand still in slow motion. */
  update(dt,b,camera,near=0){
    const lit=!!(b.shot&&(b.perfect||b.hot));if(lit&&!this.lit&&b.vx!==undefined)this.strike(b);this.lit=lit;this.ribbon.material.uniforms.clock.value+=dt
    const {path,pos,info,d,side,eye,life:LIFE}=this
    this.age=Math.min(1,this.age+(near||dt)/.32)
    this.star.visible=this.age<1
    if(this.star.visible){this.star.material.uniforms.age.value=this.age;this.star.scale.setScalar((this.hot?1.8:near?.5:1)*(.9+1.3*this.age));this.star.quaternion.copy(camera.quaternion)}
    for(const p of path)p.t+=dt
    if(dt&&lit){
      // A shot that comes to this screen a little late starts its trail where it is first seen. There are no more points than it has room for: until the
      // next one is due the first one goes along with the ball.
      const p=path[1].t>LIFE/(N-4)||path[0].t>LIFE?path.pop():path.shift();p.x=b.x;p.y=b.y;p.z=b.z;p.t=0;path.unshift(p)
    }
    this.ribbon.visible=path[1].t<LIFE
    if(!this.ribbon.visible)return
    for(let i=0;i<N;i++){
      const last=path[i].t<LIFE?i:Math.max(0,path.findIndex(p=>p.t>=LIFE)-1),p=path[last],q=path[Math.max(0,last-1)],n=path[Math.min(N-1,last+1)]
      const o=n.t<LIFE?n:p
      d.set(q.x-o.x,q.y-o.y,q.z-o.z);eye.set(camera.position.x-p.x,camera.position.y-p.y,camera.position.z-p.z)
      side.crossVectors(d,eye).normalize()
      const fresh=Math.max(0,1-p.t/LIFE),w=this.wide*(this.hot?.45+.55*Math.min(1,(1-fresh)*3.4):.55+.45*fresh)
      pos.setXYZ(i*2,p.x+side.x*w,p.y+side.y*w,p.z+side.z*w);pos.setXYZ(i*2+1,p.x-side.x*w,p.y-side.y*w,p.z-side.z*w)
      info.setXY(i*2,fresh,1);info.setXY(i*2+1,fresh,-1)
    }
    pos.needsUpdate=info.needsUpdate=true
  }
}
