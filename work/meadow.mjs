import * as T from 'three'
import {canvas,canvasBit} from './art.mjs'
import {night,clock,ballAt,gale} from './sky.mjs'
import {repaint,dice} from './paint.mjs'
import {K} from './physics.mjs'

// Single blades for sand and reeds; bank.mjs says what grows and where. A whole pitch of grass is turf(), further down.
//   seed, tries    the dice, and how many places are tried
//   sow(random)    gives [x,z,h,...foot] for one try, or nothing where nothing grows
//   flower         the chance test for a flower at a place that has a blade
//   blade          triangles of one root: across, up (0 to 1), along
//   bend           how the height leans: a vec2 in GLSL
//   low, high, gust, shade, dark   colours of the foot, the tip, a gust of wind, the shade of trees and the night
//   foot           true when each root also has its ground height and how dry it is (0 green, 1 straw), with dryLow and dryHigh
//   plume          the flower is the white head of kash grass, on a stalk of its own

// Close to a painted line, which no blade may cover. a and b are the distances from the two axes of the pitch.
export const marked=(a,b)=>Math.min(a,Math.abs(Math.hypot(a,b)-2.36),Math.abs(a-13),Math.abs(b-6.7),
  b<3.54?Math.abs(a-9.4):1,a>9.36?Math.abs(b-3.5):1)<.065

// Three neighbouring blades per root. The height attribute also controls how
// much the tip bends, leaving the root anchored in the turf.
export function* meadow(parent,leaves,wear,noise,kind){
  const runners=Array.from({length:8},()=>new T.Vector2(50,50)),gustTime={value:0}
  const random=dice(kind.seed),attributes=[],flowers=[],feet=[],{foot,plume}=kind
  for(let i=0;i<kind.tries;i++){
    if(i%2500===2499)yield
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

// ---- The grass of a whole pitch: painted ground, and long tufts that take their colour from the place they grow on.
//   const grass=yield* turf(root,{land,tall,canopy})      root in metres
//     land(x,z)   gives [earth,dry,lush]: 1 is bare earth, 1 is straw, and how thick it grows (0 to 1)
//     tall(x,z)   how high the grass stands there in metres; 0 is none
//     flowers(x,z) how likely a tuft has flowers
//   grass.update(game)   every frame: feet and the ball press the grass down
// The lines are drawn in the shader, on the ground and through the grass alike, so no blade ever hides them.
const AREA=[64,40]
const LAND=`
uniform sampler2D tLand,tTile;uniform float uK;
vec4 landAt(vec2 q){return texture2D(tLand,q/vec2(${AREA.map(v=>v.toFixed(1))})+.5);}
`,LINES=`
// How far a place is from the middle of the nearest white line, in metres.
float marks(vec2 q){
  vec2 p=q/uK,a=abs(p);
  float d=min(max(abs(a.y-6.7),a.x-13.),max(min(abs(a.x-13.),a.x),a.y-6.7));
  d=min(d,abs(length(p)-2.36));d=min(d,max(abs(a.x-9.4),a.y-3.5));d=min(d,max(abs(a.y-3.5),max(9.4-a.x,a.x-13.)));
  d=min(d,max(abs(length(vec2(a.x-10.5475,a.y))-1.9125),a.x-9.4));d=min(d,max(abs(length(a-vec2(13.,6.7))-.59),max(a.x-13.,a.y-6.7)));
  return min(d,min(length(p),length(vec2(a.x-10.,a.y)))-.05)*uK;
}
float chalk(vec2 q){
  float n=texture2D(tTile,q*.093).r-.5,m=texture2D(tTile,q*.41+.3).r,d=marks(q+vec2(n,-n)*.07),w=.036+.03*n,e=max(fwidth(d)*.8,.012);
  return (1.-smoothstep(w-e*.5,w+e,d))*smoothstep(.12,.55,m+.2)*min(1.,.075/max(e,.04)+.25);
}
`,TURF=`
vec3 turfColor(vec4 l,float t){
  float dry=l.g+(t-.5)*.3;
  vec3 c=mix(GRASS0,GRASS1,smoothstep(.12,.5,dry));c=mix(c,GRASS2,smoothstep(.5,.95,dry));return c*(.80+.4*t);
}
vec3 earthColor(float t,float u){return mix(EARTH0,EARTH1,smoothstep(.2,.8,t*.6+u*.4));}
`
const rgb=hex=>{const c=new T.Color(hex);return 'vec3('+[c.r,c.g,c.b].map(v=>v.toFixed(4)).join()+')'}
const TONES={GRASS0:'#56854c',GRASS1:'#879c57',GRASS2:'#b3a86c',EARTH0:'#a67c52',EARTH1:'#d0a878'}
// Strokes of the brush for the ground, light and dark, and four kinds of tufts: red is there, green light, blue blossom.
function* tile(rnd){
  const c=yield* canvasBit(512,512,function*(g){
    g.fillStyle='#808080';g.fillRect(0,0,512,512);g.lineCap='round'
    for(let i=0;i<5200;i++){
      if(i%700===699)yield
      const x=rnd()*512,y=rnd()*512,l=6+rnd()*17,a=-1.57+(rnd()-.5)*1.5,v=Math.round(34+rnd()*200);g.strokeStyle='rgba('+v+','+v+','+v+','+(i<900?.3:.55)+')';g.lineWidth=i<900?7+rnd()*12:1.4+rnd()*3
      for(const u of [-512,0,512])for(const w of [-512,0,512])if(x+u>-40&&x+u<552&&y+w>-40&&y+w<552){g.beginPath();g.moveTo(x+u,y+w);g.quadraticCurveTo(x+u+Math.cos(a)*l*.3,y+w+Math.sin(a)*l*.6,x+u+Math.cos(a)*l,y+w+Math.sin(a)*l);g.stroke()}
    }
  });c.colorSpace=T.NoColorSpace;c.wrapS=c.wrapT=T.RepeatWrapping;c.anisotropy=8;return c
}
function bunches(rnd){
  const c=canvas(512,512,g=>{
    g.fillStyle='#008000';g.fillRect(0,0,512,512)
    for(let k=0;k<4;k++){
      g.save();g.beginPath();g.rect(0,k*128+1,512,126);g.clip()
      const foot=k*128+130
      for(let i=0;i<13;i++){ // broad strokes: from the camera a finer blade would be less than a pixel
        const t=i/13,x=40+rnd()*432,mid=1-Math.abs(x-256)/300,h=(40+rnd()*84)*(.45+.55*mid),lean=(x-256)*.16+(rnd()-.5)*130,w=11+rnd()*13,v=70+Math.round(rnd()*130+t*55)
        const q=g.createLinearGradient(0,foot,0,foot-h);q.addColorStop(0,'rgb(255,'+Math.round(v*.45)+',0)');q.addColorStop(1,'rgb(255,'+Math.min(255,v+20)+',0)');g.fillStyle=q
        g.beginPath();g.moveTo(x-w,foot);g.quadraticCurveTo(x-w*.4+lean*.1,foot-h*.6,x+lean,foot-h);g.quadraticCurveTo(x+w+lean*.2,foot-h*.5,x+w,foot);g.fill()
      }
      if(k===3)for(let i=0;i<2;i++){const x=150+i*190+rnd()*40,y=k*128+24+i*34+rnd()*12;for(let j=0;j<6;j++){g.fillStyle='rgb(255,'+Math.round(190+rnd()*65)+',255)';g.beginPath();g.ellipse(x+Math.cos(j*1.047)*12,y+Math.sin(j*1.047)*9,11,7,j*1.047,0,7);g.fill()}g.fillStyle='rgb(255,60,255)';g.beginPath();g.arc(x,y,6,0,7);g.fill()}
      g.restore()
    }
  });c.colorSpace=T.NoColorSpace;return c
}
export function* turf(root,{land,tall,flowers=()=>0,canopy,seed=611,step=[.31,.24],wide=[25,-13.2,11.6]}){
  const rnd=dice(seed),N=[512,320],data=new Uint8Array(N[0]*N[1]*4)
  for(let j=0;j<N[1];j++)for(let i=0;i<N[0];i++){const v=land(((i+.5)/N[0]-.5)*AREA[0],((j+.5)/N[1]-.5)*AREA[1]);for(let k=0;k<3;k++)data[(i+j*N[0])*4+k]=255*Math.max(0,Math.min(1,v[k]));if(!i&&j%16===0)yield}
  const map=new T.DataTexture(data,...N);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
  const defs='\n'+Object.entries(TONES).map(([k,v])=>'#define '+k+' '+rgb(v)).join('\n')+'\n',strokes=yield* tile(rnd),runners=Array.from({length:8},()=>new T.Vector2(99,99))
  const uniforms={tLand:{value:map},tTile:{value:strokes},uK:{value:K},runners:{value:runners},ballAt,gale}
  const floor=new T.MeshLambertMaterial();floor.canopy=canopy
  repaint(floor,{key:'turf',uniforms,fragPars:defs+LAND+LINES+TURF,albedo:`{
      vec2 q=vPW.xz;vec4 l=landAt(q);float t=texture2D(tTile,q*.19).r,u=texture2D(tTile,q.yx*.047+.4).r;t=mix(t,u,.35);
      float bare=smoothstep(.36,.60,l.r+(t-.5)*.7);
      vec3 c=mix(turfColor(l,t)*mix(.72,1.,smoothstep(6.,30.,distance(cameraPosition,vPW))),earthColor(t,u),bare);
      diffuseColor.rgb=mix(c,vec3(.93,.92,.84)*(.82+.3*t),chalk(q)*.94);
    }`})
  const ground=new T.Mesh(new T.PlaneGeometry(150,110),floor);ground.rotation.x=-Math.PI/2;ground.position.set(0,0,-18);ground.receiveShadow=true;ground.renderOrder=6;root.add(ground)
  // The tufts, sown in rows with a shaking hand, the near ones first so that they cover what lies behind.
  const at=[],col=new T.Color(),blooms=['#fffdf2','#fffdf2','#ffd83d','#f3b6e0','#ffffff']
  for(let z=wide[2];z>wide[1];z-=step[1])for(let x=-wide[0];x<wide[0];x+=step[0]){
    if(x===-wide[0])yield
    const u=x+(rnd()-.5)*step[0]*1.5,v=z+(rnd()-.5)*step[1]*1.5,h=tall(u,v),l=land(u,v),thick=l[2]
    if(!h||l[0]>.3+rnd()*.28||rnd()>.45+thick*.8)continue
    const bloom=rnd()<flowers(u,v),w=(.46+.26*rnd()+h*.35)*(.8+.4*thick);at.push([u,v,h*(.7+.6*rnd())*(.75+.5*thick),w,rnd(),bloom?3:Math.floor(rnd()*3),(rnd()-.5)*1.5,...(bloom?col.set(blooms[Math.floor(rnd()*5)]).toArray():[0,0,0])])
  }
  yield;const card=new T.PlaneGeometry(1,1,1,2);card.translate(0,.5,0)
  const geo=new T.InstancedBufferGeometry();geo.index=card.index;for(const k of ['position','normal','uv'])geo.setAttribute(k,card.attributes[k]);geo.instanceCount=at.length
  for(const [n,from,size] of [['spot',0,4],['kind',4,3],['petal',7,3]]){const a=new Float32Array(at.length*size);at.forEach((v,i)=>{for(let k=0;k<size;k++)a[i*size+k]=v[from+k]});geo.setAttribute(n,new T.InstancedBufferAttribute(a,size))}
  const mat=new T.MeshLambertMaterial({map:bunches(rnd),alphaTest:.36,side:T.DoubleSide});mat.alphaToCoverage=true
  repaint(mat,{key:'tufts',bare:true,cards:true,uniforms,
    vertPars:`attribute vec4 spot;attribute vec3 kind,petal;uniform vec2 runners[8];uniform vec3 ballAt;uniform float gale;varying vec3 vBase,vPetal;varying vec3 vTuft;`+defs+LAND+TURF,
    vert:`vec3 cardN=vec3(0.,.995,.0995);{
      vec2 q=spot.xy;float h=spot.z,seed=kind.x,up=uv.y,t=uClock;
      float wave=.5+.5*sin(3.15*gale-1.04*q.x+.6*q.y+.8*sin(q.y*.7+t*.4)),gust=.25+.55*wave+.2*sin(t*4.6+q.x*2.+seed*6.);
      // Feet and the ball lay it flat and part it.
      vec2 away=vec2(0.);float press=0.;
      for(int i=0;i<8;i++){vec2 g=q-runners[i];float k=1.-smoothstep(.10,.46,length(g));press=max(press,k);away+=normalize(g+.001)*k;}
      vec2 g=q-ballAt.xz;float k=(1.-smoothstep(.13,.42,length(g)))*(1.-smoothstep(.17,.4,ballAt.y));press=max(press,k);away+=normalize(g+.001)*k;
      h*=1.-.78*press;
      // Seen from afar the rows cover each other many times over. There most tufts sink into the ground, which has their colour, and the rest grow wider.
      float away2=smoothstep(7.,19.,distance(cameraPosition,vec3(q.x,0.,q.y))),left=smoothstep(0.,.14,1.-.62*away2-fract(seed*13.7));h*=left;
      float c=cos(kind.z),s=sin(kind.z),x=position.x*spot.w*(1.+.35*away2)*step(.001,left);
      vec2 lean=vec2(gust*.55+.12,.16*sin(t*1.3+q.x))*h*up*up+away*up*.10+vec2(seed-.5,fract(seed*7.)-.3)*.4*h*up;
      transformed=vec3(q.x+x*c+lean.x,h*up-.004,q.y+x*s+lean.y);
      vec4 l=landAt(q);
      vBase=turfColor(l,.3+.6*fract(seed*5.3))*(.90+.2*wave)*(.80+.42*fract(seed*9.7));vPetal=petal;
      vTuft=vec3(up,canopy(vec3(q.x,.05,q.y)),press);
      vMapUv=vec2(uv.x,1.-(kind.y+1.-uv.y)/4.);
    }`,
    normal:'objectNormal=normalize(vec3((kind.x-.5)*.5,1.,.12));',
    fragPars:'varying vec3 vBase,vPetal,vTuft;'+defs+LAND+LINES,
    albedo:`{
      vec4 b=texture2D(map,vMapUv);vec3 c=vBase*(.34+1.12*b.g)*mix(.62,1.16,vTuft.x)*(1.-.3*vTuft.z);c+=vec3(.12,.10,.015)*b.g*b.g*vTuft.x*vTuft.x;
      c=mix(c,vPetal*(.5+.55*b.g),b.b);vec3 r=vPW-cameraPosition;vec2 hit=vPW.xz-r.xz*(vPW.y/min(r.y,-.05));
      diffuseColor=vec4(mix(c,vec3(.93,.92,.84)*(.62+.5*b.g),chalk(hit)*.9),b.r);
    }`,
    lit:'card(diffuseColor.rgb,min(sunShade,vTuft.y))'})
  const grass=new T.Mesh(geo,mat);grass.frustumCulled=false;grass.receiveShadow=true;root.add(grass)
  mat.addEventListener('dispose',()=>{map.dispose();strokes.dispose()})
  return {ground,grass,update(game){for(let i=0;i<8;i++){const p=game.players[i];p?runners[i].set(p.x,p.z):runners[i].set(99,99)}}}
}
