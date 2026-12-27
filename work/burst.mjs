// What a strike does to the ball and to the air: the ball gives way under the boot, springs back and is drawn out as it flies, and behind a really good one rings
// spread in the air. For the eye only: the match knows nothing of it. The trail behind the ball is in trail.mjs, the words are in live-hud.mjs.
import * as T from 'three'
const {min,exp,hypot,sin}=Math
// Seconds after the strike at which the ball leaves a ring behind, for each power (see strike).
const RINGS=[[],[],[.16,.52],[.1,.32,.58,.9]],LIFE=.55
export class Burst{
  constructor(scene){
    // A ring as a brush would do it: white inside, warm outside, thinner and thinner as it grows.
    const geo=new T.PlaneGeometry(1,1),mat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{age:{value:0},seed:{value:0},hot:{value:0}},
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform float age,seed,hot;float dice(float p){return fract(sin(p*127.1+seed)*43758.5453);}
      void main(){float l=length(v),w=(atan(v.y,v.x)/6.28318+.5)*22.,i=floor(w),f=fract(w);f=f*f*(3.-2.*f);float n=mix(dice(i),dice(mod(i+1.,22.)),f);
        float thick=mix(.26,.035,age)*(.45+.9*n),d=abs(l-.82-.05*(n-.5)),a=smoothstep(thick,thick*.55,d)*(1.-smoothstep(.55,1.,age));if(a<.01)discard;
        gl_FragColor=vec4(mix(mix(vec3(1.2,1.1,.85),vec3(1.2,.72,.2),hot),vec3(1.,.42,.06),smoothstep(-.01,.06,l-.82)),a*.9);
        #include <colorspace_fragment>
      }`})
    this.rings=RINGS[3].map(()=>{const m=new T.Mesh(geo,mat());m.frustumCulled=false;m.renderOrder=4;m.visible=false;scene.add(m);return m})
    this.d=new T.Vector3();this.k=new T.Matrix4();this.clear()
  }
  clear(){this.on=false;this.t=9;for(const m of this.rings||[])m.visible=false}
  /** A shot has just been struck. power: 0 a poor one, 1 good, 2 perfect, 3 perfect and out of the air. */
  strike(power){this.clear();this.on=true;this.t=0;this.power=power;this.next=0}
  /** dt: real seconds. still: whether everything stands still at the strike. ball: what is drawn. b: its place and its way in the match. */
  update(dt,b,ball,still=false){
    for(const m of this.rings)if(m.visible){const u=m.material.uniforms;u.age.value+=dt/LIFE;if(u.age.value>=1)m.visible=false;else m.scale.setScalar((.35+1.75*(1-(1-u.age.value)**2.4))*m.size)}
    if(!this.on){ball.matrixAutoUpdate=true;return}
    if(!still)this.t+=dt
    const {t,power,d}=this,v=hypot(b.vx,b.vy,b.vz);if(v<2||t>2.6||!b.shot){this.on=false;ball.matrixAutoUpdate=true;return}
    d.set(b.vx/v,b.vy/v,b.vz/v)
    // Flat at first, then it swings about being a little longer than it is wide.
    const flat=.12+.09*power,long=1+(.05+.035*power)*min(1,t*9)*(1+1.3*exp(-t*7)*sin(t*38+.6))-flat*exp(-t*34),wide=1/Math.sqrt(long),e=this.k.elements
    ball.updateMatrix();ball.matrixAutoUpdate=false;const x=d.x,y=d.y,z=d.z,q=long-wide
    e[0]=wide+q*x*x;e[1]=e[4]=q*x*y;e[2]=e[8]=q*x*z;e[5]=wide+q*y*y;e[6]=e[9]=q*y*z;e[10]=wide+q*z*z;e[12]=e[13]=e[14]=0
    const p=ball.matrix.elements,px=p[12],py=p[13],pz=p[14];p[12]=p[13]=p[14]=0;ball.matrix.premultiply(this.k);p[12]=px;p[13]=py;p[14]=pz;ball.matrixWorldNeedsUpdate=true
    const at=RINGS[power]||[];if(this.next<at.length&&t>=at[this.next]){
      const m=this.rings[this.next++],u=m.material.uniforms;m.position.copy(ball.position);m.quaternion.setFromUnitVectors(Z1,d);m.size=.8+.14*power;m.scale.setScalar(.35*m.size);u.age.value=0;u.seed.value=Math.random()*40;u.hot.value=+!!b.hot;m.visible=true
    }
  }
}
const Z1=new T.Vector3(0,0,1)
