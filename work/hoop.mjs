// When to press Skill for a perfect tackle: an orange ring on the ground closes in on the ball of an opponent, with four arrows that point at it. When it has got there it
// is gold: now. The "!" over an opponent has the same two colours (live-hud.mjs). The rules of it are in cue.mjs; this only draws it.
import * as T from 'three'
const WIDE=4.8
export class Hoop{
  constructor(scene){
    this.mesh=new T.Mesh(new T.PlaneGeometry(WIDE,WIDE).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0},gold:{value:0},t:{value:0},a:{value:0}},
      vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // In metres round the ball. line(): how much of a ring of this radius and thickness is here, ink(): the same with a dark edge round it.
      fragmentShader:`varying vec2 v;uniform float k,gold,t,a;
      float line(float l,float r,float w){return smoothstep(w,w-.03,abs(l-r));}
      void main(){
        float l=length(v),r=mix(2.05,.66,k),beat=.5+.5*sin(t*30.),w=atan(v.y,v.x);vec4 c=vec4(0.);
        // Where it is going: a thin ring that stays.
        c=mix(c,vec4(.14,.07,.05,.75),line(l,.66,.085)*(1.-gold));c=mix(c,vec4(1.,.95,.82,.9),line(l,.66,.045)*(1.-gold));
        // The ring that closes, and its arrows.
        float q=fract(w/1.5708+.5)-.5,s=abs(q)*1.5708*l,h=l-r-.08,arrow=step(0.,h)*step(h,.54),in1=smoothstep(.03,0.,s-h*.62),in2=smoothstep(.03,0.,s-h*.62+.085)*step(.08,h)*step(h,.47);
        float dark=max(line(l,r,.155),arrow*in1),light=max(line(l,r,.10),in2);
        c=mix(c,vec4(.14,.07,.05,.85),dark*(1.-gold));c=mix(c,vec4(1.,mix(.40,.60,smoothstep(-.6,.6,v.x-v.y)),.10,1.),light*(1.-gold));
        // Gold: thick, with rays that run outward.
        float R1=.74+.05*beat,f=fract(w/6.28318*14.+t*.35),ray=smoothstep(.34,.26,abs(f-.5)+(l-1.)*.42)*step(1.02,l)*smoothstep(1.62,1.52,l+.2*sin(floor(w/6.28318*14.+t*.35)*2.4));
        float edge=smoothstep(.40,.34,abs(f-.5)+(l-1.)*.38)*step(.98,l)*smoothstep(1.70,1.62,l+.2*sin(floor(w/6.28318*14.+t*.35)*2.4));
        c=mix(c,vec4(1.,.72,.08,.34),gold*step(l,R1));c=mix(c,vec4(.14,.07,.05,.9),gold*max(edge,line(l,R1,.18)));c=mix(c,vec4(1.,.70,.05,1.),gold*max(ray,line(l,R1,.125)));
        if(c.a<.02)discard;gl_FragColor=vec4(c.rgb*c.rgb,c.a*a);
        #include <colorspace_fragment>
      }`}))
    this.mesh.frustumCulled=false;this.mesh.renderOrder=3;this.mesh.position.y=.036;this.mesh.visible=false;scene.add(this.mesh);this.x=this.z=0
  }
  clear(){this.mesh.visible=false;this.mesh.material.uniforms.a.value=0}
  /** ring: see ring in cue.mjs, or null. b: the ball. dt: real seconds. */
  update(dt,t,ring,b){
    const m=this.mesh,u=m.material.uniforms;u.a.value=Math.max(0,Math.min(1,u.a.value+(ring?dt*12:-dt*9)));m.visible=u.a.value>0;if(!m.visible)return
    if(ring){u.k.value=ring.k;u.gold.value=+ring.now;m.position.x=b.x;m.position.z=b.z}
    u.t.value=t%100
  }
}
