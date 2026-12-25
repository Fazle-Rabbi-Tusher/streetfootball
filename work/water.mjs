// The river of the bank: where it lies, how it looks, and the sky it mirrors.
// The real sky (whatever sky.mjs paints) and the far bank are drawn now and then into a small picture. The river and the
// puddles look into that picture, so every cloud stands in the water too, for the price of one small drawing.
import * as T from 'three'
import {K,clamp} from './physics.mjs'
import {night,clock,gale,riverAir} from './sky.mjs'
import {PAINT,airUniforms} from './paint.mjs'

// Water level, in the units of the small pitch (times K they are metres).
export const LEVEL=-.42
export const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}
const mix=(a,b,t)=>a+(b-a)*t
// The way inland from the waterline, negative in the river. It runs along the far side with a small bay in the middle and
// bends round behind the left goal. The shader has the same sums, so its edge fits the sand.
export function inland(x,z){
  const a=z+10.9+2.3*smooth(5.5,9.5,x)-.55*Math.exp(-((x+1.5)**2)/16)-.3*Math.sin(x*.9)-.22*Math.sin(x*2.1+1),b=x+21.3+.5*Math.sin(z*.5)
  const h=clamp(.5+.5*(b-a)/5,0,1);return mix(b,a,h)-5*h*(1-h)
}
const inlandGL=`float inland(vec2 u){
  float a=u.y+10.9+2.3*smoothstep(5.5,9.5,u.x)-.55*exp(-(u.x+1.5)*(u.x+1.5)/16.)-.3*sin(u.x*.9)-.22*sin(u.x*2.1+1.),b=u.x+21.3+.5*sin(u.y*.5);
  float h=clamp(.5+.5*(b-a)/5.,0.,1.);return mix(b,a,h)-5.*h*(1.-h);}`
// One gust crosses the bank, the same that carries a high ball in physics.mjs.
export const GUST='uniform float gale;float gustAt(vec2 q){return .5+.5*sin(3.15*gale-1.46*q.x+.84*q.y);}\n'

// ---- The picture of the sky. It is taken from one place over the river; a ray from anywhere else is followed to the far
// bank first, so the trees over there stand on their own feet in the water.
export const FAR=-43.5
const W=768,H=384,EYE=[0,LEVEL,4],SIDE=1.75,LOW=-.03,TOP=1.32
export const mirrorGL=`uniform sampler2D tSky;
vec3 mirrored(vec3 at,vec3 r){
  r.z=-max(abs(r.z),.10);float t=(${(FAR*K).toFixed(2)}-at.z)/r.z;vec3 h=at+r*t-vec3(${EYE.map(v=>(v*K).toFixed(3))});
  vec2 q=vec2(h.x,h.y)/-h.z;return texture2D(tSky,clamp((q-vec2(${-SIDE},${LOW}))/vec2(${2*SIDE},${(TOP-LOW).toFixed(2)}),vec2(.004),vec2(.996))).rgb;}`
const tSky={value:null}
export const mirror=()=>({tSky})
/** `on` is the mesh that asks for the picture, `more` the meshes that stand before the sky in it. */
function reflect(on,more){
  const rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,depthBuffer:true}),cam=new T.PerspectiveCamera(),sc=new T.Scene();let n=0,was=-1,ready=false
  tSky.value=rt.texture;cam.projectionMatrix.makePerspective(-SIDE*.5,SIDE*.5,TOP*.5,LOW*.5,.5,400);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.position.set(...EYE.map(v=>v*K));cam.updateMatrixWorld()
  const fill=scene=>{
    if(!ready){
      let sky;scene.traverse(m=>{if(m.userData.dome||!sky&&m.isMesh&&m.material.side===T.BackSide&&m.geometry.type==='SphereGeometry')sky=m});if(!sky)return
      ready=true;for(const m of [sky,...more]){const c=new T.Mesh(m.geometry,m.material);c.matrixAutoUpdate=false;c.matrixWorldAutoUpdate=false;m.updateWorldMatrix(true,false);c.matrixWorld.copy(m.matrixWorld);c.frustumCulled=false;c.renderOrder=m.renderOrder;sc.add(c)}
    }
  }
  // No light shines in that small scene, so its shaders are others. They are asked for before the first picture (warm.mjs).
  on.userData.inner=scene=>{fill(scene);return [sc,cam]}
  on.onBeforeRender=(r,scene)=>{
    fill(scene);if(!ready||n++%6&&was===night.value)return
    was=night.value
    const to=r.getRenderTarget(),auto=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setRenderTarget(rt);r.render(sc,cam);r.setRenderTarget(to);r.shadowMap.autoUpdate=auto
  }
  on.material.addEventListener('dispose',()=>{rt.dispose();n=0;was=-1})
}

// Strokes of the brush lying on the water. Far away they are longer, so that a stroke is about as big in the picture everywhere.
const strokes=`
float dab(vec2 p,float lod){float a=floor(lod),f=lod-a,s=exp2(-a);
  return mix(texture2D(tBrush,p*s*vec2(1.,1.)).r,texture2D(tBrush,p*s*.5+.31).r,f)-.5;}`
export function river(scene,{far,lamps}){
  const mat=new T.ShaderMaterial({uniforms:{...airUniforms(),...mirror(),night,clock,gale,lamps:{value:lamps.map(([x,y,z])=>new T.Vector3(x*K,y*K,z*K))}},
    vertexShader:'varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`${GUST}${PAINT}${mirrorGL}${riverAir}${inlandGL}${strokes}
    uniform float night,clock;uniform vec3 lamps[${lamps.length}];varying vec3 at;
    void main(){
      vec2 p=at.xz,u=p/${K.toFixed(4)};float s=inland(u);if(s>.9)discard;
      vec3 v=at-cameraPosition;float d=length(v);v/=d;
      float lod=log2(max(d,7.)/7.);vec2 g=vec2(p.x*.034+p.y*.012,p.y*.115);
      float a=dab(g+clock*vec2(.0062,.0034),lod),b=dab(g*2.3+vec2(.37,.11)-clock*vec2(.011,-.007),lod),c=dab(g*vec2(4.6,5.4)+clock*vec2(.017,.026),lod);
      float puff=gustAt(u+a*6.)*smoothstep(.02,.2,a+.4*b)*smoothstep(75.,20.,d),calm=smoothstep(.4,-2.,s);
      float w=(a+b*.75+c*.4)*(.8+.7*puff);
      // Every stroke tilts the mirror a little, so the sky and the far bank fall apart into dabs of colour.
      vec3 r=normalize(vec3(v.x+b*.05+a*.03,max(.004,-v.y+w*(.05+.16*-v.y)*mix(.4,1.,calm)),v.z));
      vec3 sky=mirrored(at,r);
      float f=.22+.78*pow(1.-clamp(-v.y,0.,1.),3.4);
      vec3 body=mix(mix(vec3(.018,.115,.125),vec3(.035,.21,.20),smoothstep(-.18,.22,w)),mix(vec3(.004,.012,.045),vec3(.010,.030,.085),smoothstep(-.18,.22,w)),night);
      vec3 k=mix(body,sky*mix(vec3(.86,.93,1.),vec3(1.),night),f)*(1.-.24*puff);
      // Darker troughs and lighter crests, each a clean stroke.
      k*=1.-.26*smoothstep(-.10,-.20,w)*calm;k+=sky*.20*smoothstep(.16,.25,w);
      // The path of the sun, and of the moon: dabs that thin out to the sides, with sparks in them.
      vec2 low=mix(SUN,MOON,step(.5,night));float side=(atan(v.x,-v.z)-low.x)+b*.12,wide=.085+1.1/d;
      float path=exp(-side*side/wide/wide)*(night<.5?1.-smoothstep(.3,.5,night):smoothstep(.5,.7,night)),near=smoothstep(.30,.60,path*.62+c*1.1+b*.8);
      k+=path*near*mix(vec3(1.9,1.12,.46),vec3(.62,.70,.95),step(.5,night));
      vec2 q=vec2(p.x*1.6,p.y*.62)*exp2(-floor(lod*.8)),i=floor(q);vec2 e=fract(q)-.5;float h=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),tw=pow(max(0.,sin(clock*(1.3+h*2.)+h*50.)),12.);
      e.x+=(h-.5)*.5;e*=vec2(1.,1.9);float star=smoothstep(.05,.0,abs(e.x)*abs(e.y)*9.+dot(e,e)*.9);
      k+=star*tw*step(.52,h)*(path*.9+.10)*mix(vec3(7.,5.2,3.),vec3(2.2,2.5,3.2),night)*calm;
      if(night>.01)for(int i=0;i<${lamps.length};i++){
        vec3 l=lamps[i]-at;float n=length(l);l/=n;vec2 o=normalize(l.xz),z=normalize(v.xz);float x=(o.x*z.y-o.y*z.x)+b*.05;
        k+=night*vec3(1.5,.66,.16)*exp(-x*x*1500.)*exp(-pow((l.y-r.y)*2.6,2.))*smoothstep(-.12,.10,c+b*.7)*min(1.2,9./n+.3);
      }
      // Shallow water shows the silt, and thin waves run up and leave lace on it.
      float shoal=smoothstep(-1.3,.25,s+a*.5);k=mix(k,mix(vec3(.36,.29,.20),vec3(.035,.045,.085),night)*(.75+.5*c)+sky*.22,shoal*.62);
      float run=.06+.11*sin(clock*.7+u.x*.9+u.y*.6)+.06*sin(u.x*3.1-clock*.45),lace=.13*(b+c);
      float foam=smoothstep(.055,.02,abs(s-run+lace))+.7*smoothstep(.045,.01,abs(s-run+.48+lace*1.7))*smoothstep(-.05,.1,a)+.4*smoothstep(.04,.0,abs(s-run+1.05-lace*2.))*smoothstep(.0,.12,b);
      k=mix(k,mix(vec3(1.25,1.08,.88),vec3(.24,.30,.52),night),clamp(foam,0.,1.)*.85);
      gl_FragColor=vec4(haze(k,at),1.);
      #include <colorspace_fragment>
    }`})
  const m=new T.Mesh(new T.PlaneGeometry(170,115).rotateX(-Math.PI/2),mat);m.position.set(0,LEVEL,-34);m.frustumCulled=false
  // Drawn after the land, so the hidden part costs nothing.
  m.renderOrder=1;scene.add(m);reflect(m,[far]);return m
}

// ---- Boats rock in the shader: each corner knows the middle of its boat and the beat it keeps.
export const ROCK=`attribute vec4 rock;
vec3 rocked(vec3 p){
  float push=gustAt(rock.xy);vec2 off=p.xz-rock.xy;float roll=rock.w*(.028*sin(clock*1.05+rock.z)+.024*push),nod=rock.w*(.014*sin(clock*.73+rock.z*2.)+.014*push),up=p.y+.4;
  return p+vec3(-up*nod,off.x*nod+off.y*roll+rock.w*.03*sin(clock*.9+rock.z*1.3),-up*roll);}`
/** The same boats on their heads: every corner is thrown onto the water where the eye sees its mirror image. */
export function headlong(mesh,rocks=true){
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...airUniforms(),clock,gale,night},
    vertexShader:`${GUST}uniform float clock;${rocks?ROCK:''}attribute vec3 color;varying vec3 tone,at;varying float up;
    void main(){
      vec3 q=${rocks?'rocked(position)':'position'};vec4 p=modelMatrix*vec4(q,1.);float level=${(LEVEL*K).toFixed(4)};up=max(0.,p.y-level);p.y=level-up;
      p.x+=sin(p.z*2.+clock*1.3+up*5.)*.06*min(up,1.);
      vec3 m=p.xyz-cameraPosition;vec3 o=cameraPosition+m*(cameraPosition.y-level)/max(.01,cameraPosition.y-p.y);at=o;tone=color;
      gl_Position=projectionMatrix*viewMatrix*vec4(o,1.);gl_Position.z-=gl_Position.w*(3e-4-1.2e-6*min(length(m),200.));
    }`,
    fragmentShader:`${PAINT}${strokes}uniform float night,clock;varying vec3 tone,at;varying float up;
    void main(){
      float d=length(at-cameraPosition),lod=log2(max(d,7.)/7.);vec2 g=vec2(at.x*.034+at.z*.012,at.z*.115);
      float w=dab(g*2.3+vec2(.37,.11)-clock*vec2(.011,-.007),lod)+.6*dab(g*vec2(4.6,5.4)+clock*vec2(.017,.026),lod);
      if(w<-.30+.13*up)discard;
      vec3 k=mix(tone*(uSkyAmb*1.2+uSun*.16),mix(vec3(.05,.20,.22),vec3(.006,.016,.05),night),.38);gl_FragColor=vec4(haze(k,at),1.);
      #include <colorspace_fragment>
    }`})
  const m=new T.Mesh(mesh.geometry,mat);m.renderOrder=2;m.frustumCulled=false;mesh.parent.add(m);return m
}
