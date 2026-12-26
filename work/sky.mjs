// Day and night: the sky, the lamps, everything that glows, flying things, the shade of the trees on the ground and
// the confetti of a goal. One number, night (0 is day, 1 is night), drives it all, so the change is a fade.
// Almost everything moves in shaders: a frame only sets a few numbers and allocates nothing.
import * as T from 'three'
import {K,clamp} from './physics.mjs'
import {canvas,canvasBit} from './art.mjs'
import {DAY,NIGHT,dice} from './paint.mjs'
import {dusk} from './engine/core/math.mjs'
// gale is the time of the match, for the gust that runs along the pitch: the same as in physics.mjs. Each pitch sets it in animate().
export const night={value:0},clock={value:0},cheer={value:0},ballAt={value:new T.Vector3()},gale={value:0}
const PI=Math.PI
let seed=5021
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const mix=(a,b,t)=>a+(b-a)*t
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
// A colour written into shader text, converted to the linear values shaders work in.
const c=hex=>{const q=new T.Color(hex);return 'vec3('+[q.r,q.g,q.b].map(v=>v.toFixed(4)).join()+')'}

// ---- Where the lights are, in the units of the 3 v 3 pitch. scenery.mjs builds the lamps, this file lights them.
//   street: old lamp post   tube: tube light on a bamboo pole   bulb: bare bulb   lantern: hurricane lamp
//   flood: two shaded bulbs on a tall bamboo pole   hang: bulb on a wire   road: lamp post beyond the wall
// The pitch is 0 Old Dhaka, 1 riverbank or 2 the neighbourhood field.
export const TEA={x:-2.7,z:-8.75}
export function lamps(venue){
  const list=[]
  if(venue===2){
    for(const x of [-6.9,1.5,11.6])list.push({type:'flood',x,y:3.62,z:-8.3,pool:4.6})
    for(const s of [-1,1])for(const z of [-5,4.6])list.push({type:'flood',x:s*15.1,y:3.5,z,pool:3.6,post:true})
    list.push({type:'hang',x:TEA.x+.1,y:1.86,z:TEA.z+.25,pool:2.6},{type:'tube',x:-11.2,y:2.5,z:-10.1,pool:3.6,bare:true})
    for(const x of [-15.5,-1.2,9.3,20])list.push({type:'road',x,y:4.05,z:-12.1,pool:4.4})
    return list
  }
  if(venue===1){
    // Poles along the bank, lanterns at the stall, the jetty, the boats and the huts.
    for(const x of [-12.6,-1.5,6.6])list.push({type:'flood',x,y:3.5,z:-7.75,pool:4.6})
    for(const s of [-1,1])for(const z of [-5,4.6])list.push({type:'flood',x:s*15.2,y:3.4,z,pool:3.6,post:true})
    list.push({type:'hang',x:-6.42,y:1.52,z:-8.5,pool:2.6},{type:'lantern',x:9.15,y:.94,z:-8.52,pool:2.2},{type:'lantern',x:13.35,y:.9,z:-9.55,pool:2})
    for(const [x,z] of [[1.02,-10.7],[2.78,-13.2],[.7,-15.6]])list.push({type:'lantern',x,y:1.12,z,pool:1.7,post:true})
    return list
  }
  for(const x of [-11.05,7.05,13])list.push({type:'street',x,y:4.43,z:-6.6,pool:4.2})
  list.push({type:'tube',x:-8.85,y:2.95,z:-8.95,pool:4.2,bare:true},{type:'tube',x:9.2,y:2.95,z:-8.95,pool:4.2,bare:true,flicker:1},{type:'hang',x:-5.1,y:3.4,z:-9.8,pool:3.2},{type:'lantern',x:-.5,y:2.3,z:-9.1,pool:2.6})
  for(const s of [-1,1])for(const z of [-4.6,4.1])list.push({type:'bulb',x:s*14.62,y:3.1,z,pool:3.4,post:true})
  return list
}
// The wire of bare bulbs along the far side and down both ends of the lane: posts, sag and spacing.
export function wires(venue){
  if(venue===1)return []
  if(venue===2){
    // From the club roof to the trees, the gate and the far corner.
    const list=[],at=[[-7.5,3.95],[-3.7,4.25],[1.5,4.05],[4.7,4.2],[7.9,3.9],[11.6,4.1],[15.6,3.9]]
    for(let i=0;i<6;i++)list.push({a:[...at[i],-8.75],b:[...at[i+1],-8.75],sag:.34})
    return list
  }
  const y=4.62,list=[],top=[-12.6,-6.7,.4,7.05,14.6]
  for(let i=0;i<4;i++)list.push({a:[top[i],y,-7],b:[top[i+1],y,-7],sag:.42})
  for(const s of [-1,1])for(const [p,q] of [[-7,-4.6],[-4.6,4.1]])list.push({a:[s*14.72,p===-7?y:3.5,p],b:[s*14.72,3.5,q],sag:.5})
  return list
}
export const along=({a,b,sag},t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-4*t*(1-t)*sag,mix(a[2],b[2],t)]

// ---- The ground: the shade of leaves, which moves in the wind.
// The shade of trees on the ground, painted leaf by leaf from what stands there: "shades" is what a Garden (nature.mjs) returns.
// Hang the result on any material of the pitch as mat.canopy; worlds.mjs finds it there. It covers w by h metres around x,z.
//   dir    towards the sun   extra(g)  paints more in metres on the ground: '#00f' is steady shade, as of a roof
export function* canopyMap(shades,{w=64,h=40,x=0,z=0,dir=DAY.dir,seed=31,px=1536,extra}={}){
  const rnd=dice(seed),s=px/w,sx=-dir[0]/dir[1],sz=-dir[2]/dir[1]
  const map=yield* canvasBit(px,Math.round(h*s),function*(g,W,H){
    g.fillStyle='#000';g.fillRect(0,0,W,H);g.translate(W/2,H/2);g.scale(s,s);g.translate(-x,-z);g.globalCompositeOperation='lighter'
    const dab=(u,v,l,b,a,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(u,v,l,b,a,0,2*PI);g.fill()}
    for(const t of shades){
      yield;const u=t.x+sx*t.y,v=t.z+sz*t.y
      if(t.frond){
        // One leaf of a palm: a spine with leaflets on both sides.
        const [x0,z0,x1,z1]=t.frond,ax=x0+sx*t.y,az=z0+sz*t.y,dx=x1-x0,dz=z1-z0,n=Math.hypot(dx,dz)||1
        for(const col of ['rgba(255,0,0,.8)','rgba(0,255,0,.8)'])for(let i=1;i<26;i++){const f=i/26,b=t.r*1.5*Math.sin(PI*Math.min(1,f*.86+.13));for(const q of [-1,1])dab(ax+dx*f+q*-dz/n*b/2+dx/n*b*.3,az+dz*f+q*dx/n*b/2+dz/n*b*.3,b*.62,.055,Math.atan2(dz,dx)+q*1.05,col)}
        continue
      }
      // The heart of a heap of leaves is nearly closed; the rim breaks up into single leaves and spots of sun.
      for(const col of ['255,0,0','0,255,0']){
        for(let i=0;i<5;i++){const a=rnd()*2*PI,r=t.r*.34*rnd();dab(u+Math.cos(a)*r,v+Math.sin(a)*r,t.r*(.34+.2*rnd()),t.r*(.24+.14*rnd()),rnd()*PI,'rgba('+col+',.34)')}
        const n=Math.round(t.r*t.r*20)+12;for(let i=0;i<n;i++){const a=rnd()*2*PI,r=t.r*Math.sqrt(rnd())*1.04,k=t.fine?.75:1;dab(u+Math.cos(a)*r,v+Math.sin(a)*r*.92,(.12+rnd()*.2)*k,(.06+rnd()*.09)*k,rnd()*PI,'rgba('+col+',.86)')}
      }
    }
    if(extra)extra(g,(px,py,pz)=>[px+sx*py,pz+sz*py])
  })
  map.colorSpace=T.NoColorSpace;map.userData={w,h,x,z};return map
}

const quad=()=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g
}
// Every glow, insect, bird, kite and puff of steam is one small square that faces the camera, all in one draw call.
const GLOW=0,FIREFLY=1,MOTH=2,STEAM=3,BIRD=4,KITE=5,DRIFT=6
function flyers(venue){
  const at=[],size=[],hue=[],move=[]
  const add=(kind,x,y,z,w,h,color,m=[0,0,0,0])=>{at.push(x,y,z);size.push(w,h,kind,rnd());hue.push(...new T.Color(color).toArray());move.push(...m)}
  const S=Math.sqrt(K)
  for(const l of lamps(venue)){
    const x=l.x*K,y=l.y*K,z=l.z*K+.06
    if(l.type==='flood'){
      for(const s of [-1,1])add(GLOW,x+s*.48*K,y,z,1.05*S,1.05*S,0xffd9a0,[0,0,0,1])
      for(let i=0;i<4;i++)add(MOTH,x,y-.05,z+.1,.04,.04,0xffe6b8,[.62,.32,.25,2+rnd()*2.5])
    }else if(l.type==='tube'){
      add(GLOW,x,y,z,1.75*S,.95*S,0xd6e8ff,[.33,l.flicker||0,0,1])
      for(let i=0;i<5;i++)add(MOTH,x,y,z+.12,.045,.045,0xfff2d8,[.62,.3,.25,2+rnd()*2.5])
    }else{
      const small=l.type==='lantern'
      add(GLOW,x,y,z,(small?.62:1.15)*S,(small?.62:1.15)*S,small?0xff9a3c:0xffb865,[0,small?.3:0,0,small?.8:1])
      if(!small)for(let i=0;i<3;i++)add(MOTH,x,y,z+.1,.04,.04,0xffe6b8,[.35,.3,.25,2+rnd()*2.5])
    }
  }
  for(const w of wires(venue)){
    const n=Math.round(Math.hypot(...w.a.map((v,i)=>v-w.b[i]))/.95)
    for(let i=1;i<n;i++){const p=along(w,i/n);add(GLOW,p[0]*K,(p[1]-.1)*K,p[2]*K+.05,.3*S,.3*S,0xffb45c,[0,0,0,.85])}
  }
  const back=-8.24*(K-1)
  if(venue===2){
    // Jonaki among the trees behind the wall and at both ends, never over the pitch.
    for(let i=0;i<30;i++){
      const end=i%5<2,x=rnd()*28-14,s=i%2?1:-1
      add(FIREFLY,(end?s*(16.2+rnd()*1.6):x)*K,(.9+rnd()*2.2)*K,(end?rnd()*13-7:-9.7-rnd()*1.2)*K,.13,.13,0xb9f24a,[end?.5:1.1+rnd(),.35,.4,.25+rnd()*.3])
    }
    for(let i=0;i<7;i++)add(STEAM,TEA.x*K-.5,1.24,TEA.z*K,.11,.11,0xe8e4de,[i/7,1.05,.42,.5])
    // Petals of the krishnachura and dry leaves on the wind.
    for(let i=0;i<70;i++){const leaf=i%4===0;add(DRIFT,rnd()*60-30,1.6+rnd()*5,-15+rnd()*20,.045+rnd()*.02,.03,leaf?0xb7a23c:[0xf2451f,0xff6a2a,0xd8321f][i%3],[.7+rnd()*.7,0,.5,.05+rnd()*.05])}
    // Crows, and kites over the road and in the gaps between the houses.
    for(let i=0;i<9;i++)add(BIRD,0,(i<5?4.5:5.6)*K+rnd()*.7,-14.5*K,.24,.17,i%4?0x23242a:0x4a4e58,[80*K,i<5?i*.012:.45+i*.013,.16,2.4])
    for(const [x,y,z,h,s] of [[6.3,5,-19,0xe0342b,0],[8.6,6.3,-22,0xf0c02e,1],[-4.8,5.5,-20,0x2f7dc0,2],[-17,9,-20,0xe0342b,3],[17.6,7.5,-20,0xf0c02e,4]])add(KITE,x*K,y*K,z*K,.42*K,.6*K,h,[1.1,.5,0,.36+s*.05])
  }else if(venue===1){
    // Jonaki in the reeds along the water and at both ends, never over the pitch.
    for(let i=0;i<34;i++){
      const end=i%3===0,s=i%2?1:-1,x=rnd()*30-15
      add(FIREFLY,(end?s*(16.4+rnd()*2):x)*K,(.5+rnd()*1.9)*K,(end?rnd()*13-7:-9.2-rnd()*2.6)*K,.13,.13,0xb9f24a,[end?.6:1.3+rnd(),.35,.5,.25+rnd()*.3])
    }
    for(let i=0;i<7;i++)add(STEAM,-6.5*K-.5,1.24,-8.95*K,.11,.11,0xe8e4de,[i/7,1.05,.42,.5])
    // Smoke of a cooking fire behind the huts and of the brick kiln across the river.
    for(let i=0;i<6;i++)add(STEAM,12.2*K,2.1*K,-11.6*K,.3,.3,0xc9beb4,[i/6,2.8,.14,.34])
    for(let i=0;i<9;i++)add(STEAM,-22*K,8.6*K,-43.8*K,1.5,1.5,0x8f7f80,[i/9,7,.9,.42])
    for(const [x,y,z,h,s] of [[-1.6,6.9,-17,0xe0342b,1],[3.4,6.3,-20,0xf0c02e,2],[11.5,6.7,-19,0x2f7d5a,3],[-16.5,7,-17,0xf0c02e,4]])add(KITE,x*K,y*K,z*K,.42*K,.6*K,h,[1.1,.5,0,.36+s*.05])
    // Egrets low over the water, and crows higher up.
    for(let i=0;i<10;i++)add(BIRD,0,(i<6?2.5+i%3*.16:5.6)*K+rnd()*.4,(i<6?-22:-17)*K,.3,.19,i<6?0xf4efe4:0x2a2630,[84*K,i<6?i*.011:.5+i*.013,.16,2.1])
    // Lamps of the village across the water.
    for(const [x,z] of [[-31,-36],[-14.5,-42],[-9,-43],[5.5,-44],[8.8,-43.6],[13,-43],[24,-38.5],[33,-33]])add(GLOW,x*K,.95*K,z*K,1.5,1.5,0xffb055,[0,.12,0,.8])
  }else{
    for(let i=0;i<7;i++)add(STEAM,-8.6*K-.22,1.24,-7.7+back,.11,.11,0xe8e4de,[i/7,1.05,.42,.5])
    for(let i=0;i<8;i++)add(BIRD,0,(i<5?4.75:6.4)*K+rnd()*.6,-7.35*K,.17,.12,i%3?0x4a4e58:0xb8b6b2,[70*K,i<5?i*.011:.45+i*.012,.16,3.1])
    for(const [x,y,h] of [[-6,12.4,0xe0342b],[4.4,13.4,0xf0c02e]])add(KITE,x*K,y*K,-14*K,.5,.7,h,[1.2,.6,0,.4])
  }
  const g=quad()
  for(const [n,a,k] of [['at',at,3],['size',size,4],['hue',hue,3],['move',move,4]])g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(a),k))
  const mat=new T.ShaderMaterial({uniforms:{night,clock,gale},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec3 at,hue;attribute vec4 size,move;uniform float night,clock,gale;
    varying vec2 m;varying vec4 tone;varying vec3 form;
    void main(){
      float kind=size.z,s=size.w*6.283,t=clock;vec3 p=at;vec2 q=size.xy;float a=night,solid=0.;form=vec3(kind,0.,0.);
      if(kind<.5){ // a lamp: steady, a flame that breathes, or a tube that fails now and then
        float f=move.y>.9?1.-.75*step(.52,fract(sin(floor(t*13.))*91.7))*step(.72,fract(t*.11)):1.-move.y*.4*(.5+.5*sin(t*7.+s)*sin(t*3.1+s));
        a*=move.w*f;
      }else if(kind<1.5){
        p+=move.xyz*vec3(sin(t*move.w+s),sin(t*move.w*1.7+s*2.),cos(t*move.w*.8+s*3.));
        a*=pow(max(0.,sin(t*(.9+size.w)+s*4.)),2.)*1.15;
      }else if(kind<2.5){
        float r=.55+.45*sin(t*1.7+s);p+=move.xyz*r*vec3(sin(t*move.w+s),sin(t*move.w*1.9+s*2.),cos(t*move.w*1.3+s));a*=.8;
      }else if(kind<3.5){
        float u=fract(t*.24+move.x);p.y+=u*move.y;p.x+=sin(u*5.+move.x*9.+t*.4)*.07*move.y+u*move.z;q*=.6+u*3.;
        a=sin(u*3.1416)*(1.-u)*move.w*mix(1.,.6,night);solid=1.;
      }else if(kind<4.5){
        float u=fract(t*.026+move.y);p.x+=(u-.5)*move.x;p.y+=sin(u*40.+s)*move.z*2.;form.z=sin(t*move.w*6.+s);a=1.;solid=1.;
      }else if(kind<5.5){
        p+=vec3(sin(t*move.w+s),cos(t*move.w*1.6+s),0.)*move.xyz;form.z=sin(t*3.+s);a=1.-night;solid=1.;${venue===1?`
        // Lifted and carried by the gust.
        float g=.5+.5*sin(3.15*gale-1.46*at.x/${K.toFixed(4)}+.84*at.z/${K.toFixed(4)});p+=vec3(.55*g,.30*g,0.);form.z+=1.1*g;`:''}
      }else{
        // Petals and leaves on the wind: they sink, turn over and start again where the wind comes from.
        float fall=t*move.w+size.w*17.,u=fract(fall),gust=.5+.5*sin(3.15*gale-1.04*p.x);
        p.x=mod(p.x+t*move.x+gust*.35+30.,60.)-30.;p.y=mix(p.y,.03,u)+.16*sin(t*1.9+s);p.z+=move.z*sin(t*.7+s)+.2*sin(t*2.3+s);
        q*=vec2(1.,.25+.75*abs(sin(t*(1.7+size.w)+s)));a=smoothstep(0.,.06,u)*smoothstep(1.,.95,u);solid=1.;
        // Right before the lens one of them would be a blot over the whole picture.
        a*=smoothstep(1.6,3.,distance(p,cameraPosition));
      }
      vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*q;
      if(kind<2.5)v.z+=.12;
      m=position.xy*(kind<.5?q/q.y:vec2(1.));if(kind<.5)form.y=q.x/q.y-1.;
      tone=vec4(hue*(kind>2.5?mix(1.,kind<3.5?.55:.34,night):1.),a);form.x=kind+solid*10.;
      gl_Position=projectionMatrix*v;
      if(a<.004)gl_Position=vec4(2.,2.,2.,1.);
    }`,
    fragmentShader:`varying vec2 m;varying vec4 tone;varying vec3 form;uniform float night;
    void main(){
      float a=0.,solid=step(9.,form.x),kind=form.x-solid*10.;vec3 k=tone.rgb;
      if(kind<2.5){
        // A bright core along the tube or bulb, and a halo that dies away.
        float d=length(vec2(max(abs(m.x)-form.y,0.),m.y)),core=smoothstep(kind<.5?(form.y>0.?.1:.17):.42,.03,d);
        float halo=pow(max(0.,1.-d),2.6);a=halo*(kind>1.5?.3:.42)+core;k=mix(k,vec3(1.,.97,.9),core*.75);
      }else if(kind<3.5)a=pow(max(0.,1.-length(m)),1.4);
      else if(kind<4.5){
        // Two wings that beat, and a body.
        float x=abs(m.x),y=m.y+.15-form.z*(x*1.1-.22);
        a=smoothstep(.24*(1.-x)+.02,.12*(1.-x),abs(y+x*x*.35))*step(x,.97)+smoothstep(.2,.12,length(m*vec2(1.,1.4)));
      }else if(kind<5.5){
        // Ghuri: a diamond in two colours with a tail.
        vec2 q=vec2(m.x+.1*form.z*(m.y-.3),m.y-.28);float d=abs(q.x)*1.02+abs(q.y)*1.42;
        a=smoothstep(1.,.95,d);if(q.x*q.y>0.)k=mix(k,vec3(.95,.92,.82),.8);
        float t=m.x+.12*sin(m.y*9.+form.z*2.)*(.4-m.y);a=max(a,step(m.y,-.4)*smoothstep(.075,.03,abs(t)));
      }else{
        float d=length(m*vec2(.72+.3*m.y,1.));a=smoothstep(1.,.8,d);k*=.8+.35*m.y;
      }
      a=clamp(a,0.,1.)*tone.a;if(a<.004)discard;
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*a,a*solid);
    }`})
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=4;return mesh
}

// ---- Paper and marigold petals thrown by the crowd when a goal goes in. t is the time since the goal.
function petals(){
  const N=300,a=new Float32Array(N*4),b=new Float32Array(N*4),h=new Float32Array(N*3),g=quad(),col=new T.Color()
  for(let i=0;i<N;i++){
    a.set([rnd(),rnd(),rnd(),rnd()],i*4);b.set([rnd(),rnd(),rnd(),i%5<2?1:0],i*4)
    col.set(i%5<2?[0xff9a14,0xffb81f,0xf27a0a][i%3]:[0xe0322c,0x0f8a5f,0xf6f0de,0xf04f8f,0xf7cf3a][i%5===2?(i>>2)%5:i%4]).toArray(h,i*3)
  }
  for(const [n,v,k] of [['a',a,4],['b',b,4],['hue',h,3]])g.setAttribute(n,new T.InstancedBufferAttribute(v,k))
  const mesh=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{night,t:{value:0},from:{value:new T.Vector3()},big:{value:1}},
    vertexShader:`attribute vec4 a,b;attribute vec3 hue;uniform float t,big,night;uniform vec3 from;varying vec2 m;varying vec4 tone;
    void main(){
      float late=a.w*.7,u=max(0.,t-late),w=(1.-exp(-1.7*u))/1.7,side=step(.45,b.x);
      // Most come from behind the goal, the rest from the far touchline beside it.
      vec3 p=mix(vec3(from.x,1.5+a.y*.7,(a.x-.5)*9.*big),vec3(from.x*(.35+.6*a.x),1.6+a.y*.5,-7.*big),side);
      vec3 v=mix(vec3(-sign(from.x)*(2.+a.z*10.),4.+b.y*4.2,(b.z-.5)*4.),vec3((b.z-.5)*4.,4.4+b.y*4.4,1.5+a.z*6.),side);
      p+=v*w;p.y-=1.35*(u-w)*(.8+.5*b.z);
      float down=step(p.y,.03);p.y=max(p.y,.03);
      p.xz+=vec2(sin(u*2.3+a.x*40.),cos(u*1.9+a.y*40.))*.16*min(1.,u);
      float s=(.068+.045*b.y)*step(late,t)*smoothstep(6.,5.2,t);
      float x=(1.-down)*(u*(4.+a.z*5.)+a.x*6.),y=u*(1.-down)*(2.+b.y*3.)+a.y*6.;
      vec3 q=vec3(position.x,position.y*(b.w>.5?.8:.55),0.)*s;
      q=vec3(q.x,q.y*sin(x),q.y*cos(x));q=vec3(q.x*cos(y)+q.z*sin(y),q.y,-q.x*sin(y)+q.z*cos(y));
      m=position.xy;tone=vec4(hue*mix(.72+.28*abs(sin(x)),.55+.3*abs(sin(x)),night),b.w);
      gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);
    }`,
    fragmentShader:`varying vec2 m;varying vec4 tone;void main(){if(tone.w>.5&&dot(m,m)>1.)discard;gl_FragColor=vec4(tone.rgb,1.);
      #include <colorspace_fragment>
    }`}))
  mesh.frustumCulled=false;mesh.visible=false;return mesh
}

// ---- The sky itself. Heaps of cumulus are painted once into a picture with three channels, which the shader then colours for the
// pitch and the hour. Red: how much sun a dab of cloud has. Green: is there cloud. Blue: thin torn strips high up.
let heaps
function cumulus(){
  if(heaps)return heaps
  const rnd=dice(6113),W=2048,H=640
  heaps=canvas(W,H,g=>{
    g.fillStyle='#800000';g.fillRect(0,0,W,H)
    // The strips first; the heaps stand before them.
    g.globalCompositeOperation='lighter'
    for(let i=0;i<13;i++){
      const x=rnd()*W,y=30+rnd()*330,l=170+rnd()*330,n=26
      for(let k=0;k<n;k++){const t=k/n-.5,u=x+t*l+(rnd()-.5)*40,v=y-t*34+(rnd()-.5)*16*(1-2*Math.abs(t));for(const d of [-W,0,W]){g.fillStyle='rgba(0,0,255,'+(.10+.16*rnd())+')';g.beginPath();g.ellipse(u+d,v,(26+rnd()*60)*(1.1-1.5*Math.abs(t)),2+rnd()*5,-.16+(rnd()-.5)*.2,0,2*PI);g.fill()}}
    }
    g.globalCompositeOperation='source-over'
    const ball=(x,y,r,v,soft)=>{for(const d of [-W,0,W]){
      if(x+d<-r||x+d>W+r)continue
      const q=g.createRadialGradient(x+d-r*.38,y-r*.46,r*.08,x+d,y,r),c=(k,a)=>'rgba('+Math.round(255*clamp(k,0,1))+',255,0,'+a+')'
      q.addColorStop(0,c(v+.15,1));q.addColorStop(.5,c(v+.04,1));q.addColorStop(.84,c(v-.07,soft?.85:1));q.addColorStop(1,c(v-.12,soft?0:1));g.fillStyle=q;g.beginPath();g.arc(x+d,y,r,0,2*PI);g.fill()
    }}
    // w is half the width. Balls from the top down, each lit from the upper left, so every heap stands before the one above it.
    const heap=(cx,foot,w,h)=>{
      const tower=[0,1,2,3].map(i=>[(rnd()*1.5-.75),.45+.55*rnd(),.2+.24*rnd()]);tower[0]=[-.12+rnd()*.3,1,.34]
      const top=u=>h*Math.max(.24*Math.sqrt(Math.max(0,1-u*u)),...tower.map(([m,k,b])=>k*Math.sqrt(Math.max(0,1-((u-m)/b/1.35)**2)))),list=[]
      for(let i=0;i<150;i++){const u=rnd()*1.9-.95,e=top(u),y=e*Math.sqrt(rnd());list.push([cx+u*w,y,w*(.06+.11*rnd())*(1-.35*y/h)+3,u,y/Math.max(1,e)])}
      list.sort((a,b)=>b[1]-a[1])
      for(const [x,y,r,u,k] of list){
        const v=.22+.42*(y/h)+.26*k-.17*u+(rnd()-.5)*.12
        // Only the balls at the rim have an edge; inside, one melts into the next.
        ball(x,foot-y,r,v,k<.8)
        // Small knobs on its sunny side, crisp against the sky.
        for(let j=0;j<(k>.7?5:2);j++){const a=-2.35+(rnd()-.5)*2.3,q=r*(.18+.24*rnd());ball(x+Math.cos(a)*r*.9,foot-y+Math.sin(a)*r*.9,q,v+.08+.12*rnd(),k<.7)}
      }
      // The flat foot, in shade, frays out to both sides.
      for(let i=0;i<46;i++){const u=rnd()*2.1-1.05,x=cx+u*w;for(const d of [-W,0,W]){g.fillStyle='rgba('+Math.round(36+50*rnd())+',255,0,'+(.3+.4*rnd())+')';g.beginPath();g.ellipse(x+d,foot+(rnd()-.35)*h*.09,w*(.08+.14*rnd()),h*(.018+.03*rnd()),0,0,2*PI);g.fill()}}
    }
    for(const [x,y,w,h] of [[1890,560,120,70],[980,566,150,80],[560,560,130,64],[1300,520,210,190],[60,530,170,150],[330,520,280,380],[800,540,200,230],[1640,528,310,330]])heap(x,y,w,h)
  })
  heaps.colorSpace=T.NoColorSpace;heaps.wrapS=T.RepeatWrapping;return heaps
}
// low, mid, high: the open sky from the horizon up. foot, body, lit: a cloud from its shaded belly to its sunny head.
// sun and moon: where they stand, as angles round the pitch and up from the horizon (0 is straight ahead). spread: how high the clouds reach.
const SKIES=[
  {day:{low:'#ffe3b4',mid:'#74b9dd',high:'#2272bd',foot:'#8f9cc6',body:'#eadfe0',lit:'#fff3d6',glow:'#ffd58c',sun:[-1.9,.5]},night:{low:'#5a3f7d',mid:'#2b2a6e',high:'#0d1240',foot:'#1a1a4c',body:'#3b3678',lit:'#8076b4',glow:'#b9b4ee',moon:[.16,.17]}},
  {day:{low:'#ffcf9a',mid:'#7fc4c6',high:'#1b6d9c',foot:'#7d84b4',body:'#f0b9a4',lit:'#ffe9c2',glow:'#ffb45c',sun:[-.17,.12]},night:{low:'#4a3f86',mid:'#272a72',high:'#0b1040',foot:'#181a4c',body:'#353c80',lit:'#8f9ed6',glow:'#b8c4ff',moon:[.30,.158]}},
  {day:{low:'#cfeaf2',mid:'#4fa9e6',high:'#1263c2',foot:'#8797d2',body:'#dcdcf2',lit:'#fff6df',glow:'#fff0c8',sun:[-1.9,.5]},night:{low:'#64488c',mid:'#2f2f80',high:'#0c1148',foot:'#1d1e58',body:'#403c86',lit:'#8c84c4',glow:'#c0bcf4',moon:[.405,.125]}}]
const glsl=hex=>{const q=new T.Color(hex);return 'vec3('+[q.r,q.g,q.b].map(v=>v.toFixed(4)).join()+')'},spot=a=>'vec2('+a.map(v=>v.toFixed(4)).join()+')'
// The open sky without clouds, in GLSL: vec3 air(vec2 a,float night), a.x round the pitch from straight ahead, a.y up.
const open=({day:d,night:n})=>`
  const vec2 SUN=${spot(d.sun)},MOON=${spot(n.moon)};
  vec3 air(vec2 a,float night){
    float h=max(a.y,0.);
    vec3 day=mix(mix(${glsl(d.low)},${glsl(d.mid)},smoothstep(0.,.13,h)),${glsl(d.high)},smoothstep(.08,.46,h));
    vec3 dark=mix(mix(${glsl(n.low)},${glsl(n.mid)},smoothstep(0.,.14,h)),${glsl(n.high)},smoothstep(.08,.42,h));
    day+=${glsl(d.glow)}*.55*exp(-length((a-SUN)*vec2(.8,1.))*6.);dark+=${glsl(n.glow)}*.22*exp(-length(a-MOON)*7.);
    return mix(day,dark,night);
  }`
export const riverAir=open(SKIES[1])
function dome(venue){
  const {day:d,night:n}=SKIES[venue],two=k=>'mix('+glsl(d[k])+','+glsl(n[k])+',night)'
  const mesh=new T.Mesh(new T.SphereGeometry(1,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{night,clock,heaps:{value:cumulus()}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d;uniform float night,clock;uniform sampler2D heaps;${open(SKIES[venue])}
    float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    // The picture goes round the horizon a whole number of times, so it closes behind the camera without a seam.
    vec3 bank(vec2 a,float times,float high,float speed,float lift){vec2 u=vec2(a.x/6.2832*times+clock*speed,(a.y-lift)/high);vec3 q=textureGrad(heaps,u,vec2(times*.0002,0.),vec2(0.,.0009/high)).rgb;return vec3(q.r,q.g*step(0.,u.y)*step(u.y,1.),q.b*step(0.,u.y)*step(u.y,.98));}
    vec3 dye(float v,float edge,vec3 k){
      vec3 c=mix(mix(${two('foot')},${two('body')},smoothstep(.1,.5,v)),${two('lit')},smoothstep(.46,.82,v));
      return c*(1.+.42*smoothstep(.72,1.,v))+edge*k;
    }
    void main(){
      vec3 ray=normalize(d);vec2 a=vec2(atan(ray.x,-ray.z),max(ray.y,0.));vec3 k=air(a,night);
      vec2 tile=a*145.;float s=h1(floor(tile));
      k+=night*vec3(.9,.95,1.1)*step(.982,s)*smoothstep(.06,.2,a.y)*(1.-smoothstep(.02,.2,length(fract(tile)-.5)))*(.6+.4*sin(clock*2.+s*900.));
      float sun=length(a-SUN),lunar=length(a-MOON);
      vec3 warm=mix(${glsl(d.glow)}*1.1*exp(-sun*3.2),${glsl(n.glow)}*.8*exp(-lunar*5.),night);
      k=mix(k,vec3(1.35,1.2,.86),(1.-night)*(1.-smoothstep(.030,.033,sun)));
      float moon=night*(1.-smoothstep(.0315,.0335,lunar)),sea=.80+.2*smoothstep(-.2,.35,sin(a.x*190.+1.)*sin(a.y*170.+a.x*60.)+.3*sin(a.x*420.));
      k=mix(k,vec3(1.1,1.05,.86)*sea,moon);
      // A far bank low over the roofs, then the great heaps, each drifting at its own pace.
      vec3 far=bank(a+vec2(.7,0.),6.,.17,.00035,-.012),near=bank(a,3.,.36,.0006,-.018);
      k=mix(k,mix(${two('lit')},k,.35),max(near.b,far.b*.4)*.8);
      k=mix(k,mix(dye(far.r,0.,warm),k,.42),smoothstep(.35,.65,far.g));
      k=mix(k,dye(near.r,smoothstep(.95,.5,near.g),warm)+warm*near.r*.5,smoothstep(.35,.65,near.g)*mix(1.,.985,moon));
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }`}))
  // Drawn after everything solid, so it costs only the part of the screen where the sky can be seen. bank.mjs looks for "dome" to mirror it.
  mesh.frustumCulled=false;mesh.renderOrder=9;mesh.userData.dome=true;return mesh
}

// Light for the few things that do not take the painted light (paint.mjs): the ball, the wooden dolls. "shade" is how dark real shadows are.
const LIGHT={day:{sky:'#d6e9ff',earth:'#b7ac83',amb:1.5,sun:'#ffeabc',power:3,shade:.92},night:{sky:'#8499fe',earth:'#554762',amb:1.15,sun:'#ffbf88',power:2.4,shade:.6}}
// How far the change has come. It is kept when another pitch is loaded.
let level=0
export class Sky{
  constructor(scene,venue,{hemi,sun,land,dirt}){
    Object.assign(this,{hemi,sun,land,dirt})
    scene.background=null;scene.fog=null
    this.tint=[LIGHT.day,LIGHT.night].map(l=>[l.sky,l.earth,l.sun].map(v=>new T.Color(v)))
    this.fits=[this.fit(land.air?.day?.dir||DAY.dir),this.fit(land.air?.night?.dir||NIGHT.dir)]
    this.used=null
    this.things=flyers(venue);this.petals=petals()
    scene.add(dome(venue),this.things,this.petals)
    this.goal=0;this.joy=0
    cheer.value=0
    this.apply()
  }
  // The shadow picture is stretched over exactly the ground that can be seen, for this direction of light.
  fit(dir){
    const cam=new T.Object3D(),p=new T.Vector3()
    cam.position.set(...dir).normalize().multiplyScalar(34*K);cam.lookAt(0,0,0)
    // Object3D.lookAt points +z at the target; a camera looks along -z.
    cam.rotateY(PI);cam.updateMatrixWorld();const inv=cam.matrixWorld.clone().invert()
    const box={left:1e9,right:-1e9,bottom:1e9,top:-1e9,near:1e9,far:-1e9}
    for(const x of [-15.7,15.7])for(const z of [-8.3,8.7])for(const y of [0,2.3,7.4]){
      p.set(x*K,y*K,z*K).applyMatrix4(inv)
      if(y<3){box.left=Math.min(box.left,p.x);box.right=Math.max(box.right,p.x);box.bottom=Math.min(box.bottom,p.y);box.top=Math.max(box.top,p.y)}
      box.near=Math.min(box.near,-p.z-.5);box.far=Math.max(box.far,-p.z+.5)
    }
    return {box,at:cam.position.clone()}
  }
  // Moves toward day (0) or night (1), or is there at once when no time passes.
  fade(to,dt){
    if(level===to&&this.shown===level)return
    level=dt?dusk(level,to,dt):to
    this.shown=level;night.value=ease(level);this.apply()
  }
  apply(){
    const k=night.value,{day:a,night:b}=LIGHT,[p,q]=this.tint
    const {hemi,sun}=this
    hemi.color.lerpColors(p[0],q[0],k);hemi.groundColor.lerpColors(p[1],q[1],k);hemi.intensity=mix(a.amb,b.amb,k)
    sun.color.lerpColors(p[2],q[2],k);sun.intensity=mix(a.power,b.power,k)
    // The light moves from the sun to the lamps while its shadows are faded out.
    const turn=ease((k-.35)/.3);sun.position.lerpVectors(this.fits[0].at,this.fits[1].at,turn)
    sun.shadow.intensity=k<.5?a.shade*(1-ease(k/.35)):b.shade*ease((k-.65)/.35)
    const fit=this.fits[k<.5?0:1]
    if(fit!==this.used){this.used=fit;Object.assign(sun.shadow.camera,fit.box);sun.shadow.camera.updateProjectionMatrix()}
    this.land.night(k)
    this.dirt.night(k)
  }
  update(dt,t,game){
    clock.value=t;ballAt.value.set(game.b.x,game.b.y,game.b.z)
    const goal=game.phase==='goal',u=game.duel
    // The people jump for a goal, and for a skill move too: the better the timing of the one who did it, the more of them.
    const thrill=goal?1:u?.done>=0&&u.kind!=='shot'?u.human[u.win]&&{perfect:.85,good:.6}[u.grade[u.win]]||.35:0
    this.joy=this.joy<thrill?Math.min(thrill,this.joy+dt*4):Math.max(thrill,this.joy-dt*1.6);cheer.value=this.joy
    const p=this.petals
    if(goal&&!this.was){p.material.uniforms.from.value.set(Math.sign(game.b.x)*14.6*K,0,0);p.material.uniforms.big.value=K;this.goal=0;p.visible=true}
    this.was=goal
    if(p.visible){this.goal+=dt;p.material.uniforms.t.value=this.goal;if(this.goal>6)p.visible=false}
  }
}
