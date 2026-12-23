import * as T from 'three'
import {dice} from './look.mjs'
import {night,clock,ballAt} from './sky.mjs'
import {K} from './physics.mjs'

// What grows, and where. PARA is the short turf of the neighbourhood field; bank.mjs has its own kinds for sand and reeds.
//   seed, tries    the dice, and how many places are tried
//   sow(random)    gives [x,z,h,...foot] for one try, or nothing where nothing grows
//   flower         the chance test for a flower at a place that has a blade
//   blade          triangles of one root: across, up (0 to 1), along
//   bend           how the height leans: a vec2 in GLSL
//   low, high, gust, shade, dark   colours of the foot, the tip, a gust of wind, the shade of trees and the night
//   foot           true when each root also has its ground height and how dry it is (0 green, 1 straw), with dryLow and dryHigh
//   plume          the flower is the white head of kash grass, on a stalk of its own
const PARA={seed:7147,tries:37500,
  sow(random,wear,noise){
    const x=random()*30-15,z=random()*16.8-8.4,a=Math.abs(x),b=Math.abs(z)
    const verge=Math.min(1,Math.max(0,(b-6.62)*1.6,(a-13.2)*1.4))
    if(wear(x,z)>.41+random()*.38)return
    if(marked(a,b)&&!verge)return
    return [x,z,(.035+.062*random()+verge*.16)*(.95+noise(x*2,z*2)*.48),verge]
  },
  flower:(random,verge)=>verge>.25&&random()<.062,
  blade:[-.046,0,0,-.015,0,0,-.073,.75,.02, -.014,0,-.01,.017,0,-.01,.005,1.,-.02, .011,0,.018,.044,0,.018,.063,.67,.04],
  low:'.135,.325,.037',high:'.64,.96,.127',gust:'.17,.075,.025',shade:'.115,.33,.56',dark:'.26,.30,.58'}
// Close to a painted line, which no blade may cover. a and b are the distances from the two axes of the pitch.
export const marked=(a,b)=>Math.min(a,Math.abs(Math.hypot(a,b)-2.36),Math.abs(a-13),Math.abs(b-6.7),
  b<3.54?Math.abs(a-9.4):1,a>9.36?Math.abs(b-3.5):1)<.065

// Three neighbouring blades per root. The height attribute also controls how
// much the tip bends, leaving the root anchored in the turf.
export function meadow(parent,leaves,wear,noise,kind=PARA){
  const runners=Array.from({length:8},()=>new T.Vector2(50,50)),gustTime={value:0}
  const random=dice(kind.seed),attributes=[],flowers=[],feet=[],{foot,plume}=kind
  for(let i=0;i<kind.tries;i++){
    const root=kind.sow(random,wear,noise);if(!root)continue
    const [x,z,h,more,dry]=root
    attributes.push(x,z,h,random())
    if(foot)feet.push(more,dry)
    if(kind.flower?.(random,more))flowers.push(x,z,h+.038,random())
  }
  function plot(data,points,flower){
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(data),4))
    if(foot)geo.setAttribute('foot',new T.InstancedBufferAttribute(new Float32Array(feet),2))
    geo.instanceCount=data.length/4
    const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock,night,ballAt,runners:{value:runners},gustTime,leaves:{value:leaves},scaleK:{value:K}},
      defines:{...(flower?{DAISY:1}:{}),...(foot?{FOOT:1}:{}),...(plume?{PLUME:1}:{})},vertexShader:`
        uniform float clock,night,scaleK,gustTime;
        uniform vec2 runners[8];
        uniform sampler2D leaves;
        uniform vec3 ballAt;
        attribute vec4 root;
        #ifdef FOOT
        attribute vec2 foot;
        #endif
        varying vec3 tint;
        varying vec2 petal;
        void main(){
          vec2 q=root.xy,uv=.5+q/vec2(32.,-17.333);
          float t=clock,h=root.z,seed=root.w;
          vec2 wind=vec2(sin(t*.9+uv.y*9.)+.5*sin(t*2.1+uv.x*24.),sin(t*.7+uv.x*11.)*.8);
          #ifdef FOOT
          // The shade leans with the gust, as it does on the ground in bank.mjs.
          wind.x-=2.6*(.5+.5*sin(3.15*gustTime-1.46*q.x+.84*q.y));
          #endif
          float shadow=min(1.,texture2D(leaves,uv+wind*.006).r+texture2D(leaves,uv+.003-wind.yx*.005).g);
          #ifdef FOOT
          // The shade is painted for the ground near the pitch only.
          vec2 over=abs(uv-.5);shadow*=1.-smoothstep(.46,.5,max(over.x,over.y));
          #endif
          float phase=dot(q,vec2(-1.46,.84))+gustTime*3.15;
          float gust=.38+.32*sin(phase+.85*sin(q.y+t))+.16*sin(phase*2.1+seed*2.)+.12*sin(t*5.+q.y*3.);
          vec2 bend=vec2(gust,.23*wind.y)*h;
          #ifdef FOOT
          // Tall stems give less than turf does, and curve instead of tilting.
          bend*=mix(1.,.42,smoothstep(.15,.7,h));
          #endif
          float press=(1.-smoothstep(.11,.34,length(q*scaleK-ballAt.xz)))*(1.-smoothstep(.17,.38,ballAt.y));
          // Compress the turf around the boots, exposing the actual contact shadows.
          float d2=1.;
          for(int i=0;i<8;i++){
            vec2 gap=q*scaleK-runners[i];
            d2=min(d2,dot(gap,gap));
          }
          press=max(press,1.-smoothstep(.048,.32,d2));
          vec3 p;
          #ifdef DAISY
            petal=position.xy;
            p=vec3(q.x+bend.x,h,q.y+bend.y)+vec3(position.xy*(.026+.018*seed),0.);
            tint=seed>.38?vec3(1.45,1.44,1.36):vec3(1.5,.74,.045);
          #else
            petal=vec2(0.);
            float top=position.y;
            #ifdef FOOT
              float spin=seed*6.283,w=mix(1.,3.4,smoothstep(.15,.9,h));
              vec2 blade=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xz*vec2(w,w)*min(1.,h*15.);
              vec2 base=q+blade+top*top*bend;
              #ifdef PLUME
                // The heavy head nods over.
                float nod=top*top*top*h*(.10+.22*fract(seed*13.));base+=vec2(cos(spin*3.),sin(spin*3.))*nod+vec2(nod*.6,0.);
              #endif
              p=vec3(base.x,foot.x+.001+h*top*(1.-press*.85)*(.8+.4*fract(seed*7.)),base.y);
            #else
            vec2 base=q+position.xz*min(1.,h*15.)+top*(bend+vec2(seed-.5,0.)*.04);
            p=vec3(base.x,.001+h*top*(1.-press*.85),base.y);
            #endif
            float light=.7+.36*seed+.33*gust;
            tint=mix(vec3(${kind.low}),vec3(${kind.high}),top)*light;
            #ifdef FOOT
            tint=mix(tint,mix(vec3(${kind.dryLow}),vec3(${kind.dryHigh}),top)*light,foot.y);
            #endif
            tint+=vec3(${kind.gust})*smoothstep(.68,.94,gust)*top;
          #endif
          #ifdef PLUME
            petal=vec2((position.x+position.z)*62.,top);
            if(top>.62)tint=mix(vec3(.80,.66,.48),vec3(1.22,1.06,.84),(top-.62)*2.6)*(.82+.3*seed);
          #endif
          tint*=mix(vec3(1.),vec3(${kind.shade}),shadow*(1.-night));
          tint*=mix(vec3(1.),vec3(${kind.dark}),night);
          tint*=1.-press*.48;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 tint;
        varying vec2 petal;
        void main(){
          vec3 c=tint;
          #ifdef PLUME
            // A feather: wide in the middle, ragged at the rim.
            if(petal.y>.62){float u=(petal.y-.62)/.38,side=abs(petal.x),rag=fract(sin(floor(u*34.-side*7.)*12.9+step(0.,petal.x)*5.)*437.5);if(side>(.12+.88*sin(3.1416*pow(u,.55)))*(.45+.55*rag))discard;c*=.78+.34*rag;}
          #endif
          #ifdef DAISY
            float radius=length(petal);
            if(radius>.81+.18*cos(atan(petal.y,petal.x)*6.))discard;
            if(radius<.36)c*=vec3(1.,.53,.04);
          #endif
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`})
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;parent.add(mesh)
  }
  plot(attributes,kind.blade,false)
  if(flowers.length)plot(flowers,[-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],true)
  return game=>{
    gustTime.value=game.elapsed
    for(let i=0;i<runners.length;i++){
      const p=game.players[i]
      if(p)runners[i].set(p.x,p.z)
      else runners[i].set(50,50)
    }
  }
}
