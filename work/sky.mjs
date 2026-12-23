// Day and night: the sky, the lights, everything that glows, soft contact shadows, flying things and
// the confetti of a goal. One number, night (0 is day, 1 is night), drives it all, so the change is a fade.
// Almost everything moves in shaders: a frame only sets a few numbers and allocates nothing.
import * as T from 'three'
import {K,Z,clamp} from './physics.mjs'
import {canvas} from './art.mjs'
import {look as style} from './look.mjs'
export const night={value:0},clock={value:0},cheer={value:0},ballAt={value:new T.Vector3()}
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
  if(venue===1&&!style.painted){
    // The modelled riverbank (bank.mjs): poles along the bank, lanterns at the stall, the jetty, the boats and the huts.
    for(const x of [-12.6,-1.5,6.6])list.push({type:'flood',x,y:3.5,z:-7.75,pool:4.6})
    for(const s of [-1,1])for(const z of [-5,4.6])list.push({type:'flood',x:s*15.2,y:3.4,z,pool:3.6,post:true})
    list.push({type:'hang',x:-6.42,y:1.52,z:-8.5,pool:2.6},{type:'lantern',x:9.15,y:.94,z:-8.52,pool:2.2},{type:'lantern',x:13.35,y:.9,z:-9.55,pool:2})
    for(const [x,z] of [[1.02,-10.7],[2.78,-13.2],[.7,-15.6]])list.push({type:'lantern',x,y:1.12,z,pool:1.7,post:true})
    return list
  }
  if(venue===1){
    for(const x of [-9.9,4.75])list.push({type:'pole',x,y:4.05,z:-7.05,pool:4.6})
    list.push({type:'lantern',x:-1.75,y:1.62,z:-7.02,pool:2.2},{type:'lantern',x:-9.05,y:.98,z:-7.35,pool:2},{type:'lantern',x:9.4,y:1,z:-7.3,pool:2.1},{type:'lantern',x:4.02,y:1.5,z:-7.5,pool:1.8})
    for(const s of [-1,1])for(const z of [-4.9,4.6])list.push({type:'lantern',x:s*14.5,y:1.22,z,pool:2.6,post:true})
    return list
  }
  for(const x of [-12.6,-.4,14.95])list.push({type:'street',x,y:4.43,z:-6.6,pool:4.2})
  for(const [i,x] of [-6.7,2.9,9.2].entries())list.push({type:'tube',x,y:3.55,z:-6.98,pool:4.4,flicker:i===1?1:0})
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
  const y=4.62,list=[],top=[-12.6,-6.7,-.4,2.9,9.2,14.6]
  for(let i=0;i<5;i++)list.push({a:[top[i],y,-7],b:[top[i+1],y,-7],sag:.42})
  for(const s of [-1,1])for(const [p,q] of [[-7,-4.6],[-4.6,4.1]])list.push({a:[s*14.72,p===-7?y:3.5,p],b:[s*14.72,3.5,q],sag:.5})
  return list
}
export const along=({a,b,sag},t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-4*t*(1-t)*sag,mix(a[2],b[2],t)]

// ---- The dusk sky, used by the dome and by the sky in the riverbank photograph.
const noise=`
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float cloud(vec2 p){return n2(p)*.5+n2(p*2.1+7.)*.3+n2(p*4.3+3.)*.2;}
// h: 0 at the horizon, 1 overhead. p: a flat position for clouds and stars.
vec3 dusk(float h,vec2 p,float t){
  vec3 k=mix(${c(0xf09a68)},${c(0xb45c7c)},smoothstep(0.,.2,h));
  k=mix(k,${c(0x5b4386)},smoothstep(.13,.42,h));k=mix(k,${c(0x1d2558)},smoothstep(.34,.85,h));
  vec2 g=floor(p*60.);float s=h1(g);
  k+=vec3(.75,.8,1.)*step(.972,s)*smoothstep(.3,.02,length(fract(p*60.)-.5))*smoothstep(.25,.6,h)*(.55+.45*sin(t*2.+s*900.));
  float w=smoothstep(.5,.74,cloud(p*vec2(1.7,5.)+vec2(t*.012,0.)));
  return mix(k,mix(${c(0xf5a08a)},${c(0x7b4f97)},smoothstep(.05,.5,h)),w*.62);
}
// A disc with soft seas on it, and the light around it. d: distance from the middle in moon radii.
vec4 moon(vec2 q){float d=length(q);
  float sea=.86+.14*smoothstep(.35,.65,n2(q*2.6+4.));
  float a=smoothstep(1.,.93,d);return vec4(mix(vec3(.5,.42,.5)*exp(-d*.62),vec3(1.,.95,.8)*sea,a),a);}
`

// ---- The sky of the Painted look: flat bands of colour, a sun or a moon with rays, clouds cut out like
// paper with a dark rim, and stars drawn as small four-pointed sparkles.
const flatSky=`
float puffs(vec2 p){
  // Heaps of round forms on a flat foot, a few to a cell.
  float best=-1.;
  for(int i=0;i<2;i++){
    vec2 g=vec2(p.x+float(i)*.5,p.y+float(i)*.37),c=floor(g),f=g-c;float s=h1(c+float(i)*17.);
    if(s<.34)continue;
    vec2 q=f-vec2(.5,.34);q.x/=.62+s*.4;float d=-1.;
    d=max(d,.15-length(q-vec2(-.17,.0)));d=max(d,.2-length(q-vec2(.02,.06)));d=max(d,.14-length(q-vec2(.2,.0)));d=max(d,.1-length(q-vec2(.33,-.03)));
    best=max(best,min(d,q.y+.07));
  }
  return best;
}
vec3 flatDay(float h,vec2 a,vec2 s,vec3 low,vec3 high){
  float r=length(s),t=atan(s.y,s.x);
  float band=floor((h*3.2+.06*sin(a.x*7.)+.03*sin(a.x*17.))*4.)/4.;
  vec3 k=mix(low,high,clamp(band,0.,1.));
  k=mix(k,k*vec3(1.05,1.03,.9)+.07,step(0.,sin(t*15.+.4))*(1.-smoothstep(6.,17.,r)));
  k=r<1.?vec3(1.,.27,.05):r<1.12?vec3(.09,.016,.03):r<1.5?vec3(1.,.72,.12):r<1.6?vec3(.09,.016,.03):k;
  return k;
}
vec3 flatNight(float h,vec2 a,vec2 s,float t){
  float band=floor((h*3.4+.07*sin(a.x*6.)+.03*sin(a.x*15.))*4.)/4.;
  vec3 k=mix(${c(0xff9a4a)},${c(0xc2427a)},smoothstep(0.,.3,band));k=mix(k,${c(0x6b2f9a)},smoothstep(.2,.6,band));k=mix(k,${c(0x2c1f6e)},smoothstep(.5,1.1,band));
  vec2 g=a*vec2(9.,11.),i=floor(g),f=fract(g)-.5;float n=h1(i);f-=(vec2(h1(i+3.),h1(i+7.))-.5)*.6;f=abs(f);
  float size=(.1+.16*h1(i+11.))*(.75+.25*sin(t*2.+n*40.));
  k=mix(k,vec3(1.,.9,.55),step(.5,n)*step(sqrt(f.x)+sqrt(f.y),sqrt(size)*1.05)*step(.24,h));
  float r=length(s),w=atan(s.y,s.x);
  k+=step(r,3.1+.25*step(0.,sin(w*12.)))*vec3(.12,.05,.1);
  float sea=step(length(s-vec2(-.3,.25)),.24)+step(length(s-vec2(.32,-.2)),.17)+step(length(s-vec2(.05,.5)),.11);
  return r<1.?mix(vec3(1.,.86,.5),vec3(.95,.62,.26),min(1.,sea)+step(.93,length(s-vec2(-.17,.17)))):r<1.13?vec3(.05,.012,.07):k;
}
vec3 clouds(vec3 k,vec2 a,float t,vec3 lit,vec3 shade){
  vec2 p=a*vec2(1.9,3.3)+vec2(t*.006,.1);float d=puffs(p);
  if(d>0.)k=d<.022?mix(vec3(.12,.03,.09),shade,.25):puffs(p+vec2(.05,-.075))>.012?lit:shade;
  return k;
}
`
// ---- Windows, shops and lamplight on the photographs. Red lights the picture itself, green fills
// dark rooms with light, blue turns that light from a warm bulb to a white tube.
const painted={}
function glowMap(kind){
  if(painted[kind])return painted[kind]
  const map=canvas(1086,362,(g,w,h)=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h);g.scale(.5,.5);g.globalCompositeOperation='lighter'
    const spot=(x,y,r,a,sy=1)=>{
      g.save();g.translate(x,y);g.scale(1,sy)
      const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,'rgba(255,0,0,'+a+')');q.addColorStop(.35,'rgba(255,0,0,'+a*.52+')');q.addColorStop(1,'rgba(255,0,0,0)')
      g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);g.restore()
    }
    const room=(x0,y0,x1,y1,a,white=0,lit=.45)=>{
      const q=g.createRadialGradient((x0+x1)/2,y0*.7+y1*.3,0,(x0+x1)/2,(y0+y1)/2,(x1-x0)*.75)
      const col=k=>'rgb('+[lit,1,white].map(v=>Math.round(255*v*a*k)).join()+')'
      q.addColorStop(0,col(1));q.addColorStop(1,col(.5));g.fillStyle=q;g.fillRect(x0,y0,x1-x0,y1-y0)
    }
    if(kind==='street'){
      room(104,92,512,276,.62);room(543,78,1000,238,.5,1);room(1080,76,1192,164,.8);room(1328,76,1474,164,.8);room(1612,84,1972,228,.55);room(1992,84,2096,222,.85,1)
      room(136,478,456,702,.34,0,2.9);room(1600,474,1968,700,.34,.9,2.9)
      room(1152,360,1416,424,.8);room(1462,356,1556,404,.6,1)
      spot(300,442,240,.95,.4);spot(1812,432,300,.95,.36)
      for(const x of [440,1050,1366,1970])spot(x,400,230,.75,1.3)
      spot(600,440,200,.4);spot(1285,520,260,.4)
    }else if(kind==='gate'){
      room(404,116,784,288,.72);room(26,166,90,248,.9,1);room(212,180,246,262,.8);room(1606,60,1694,202,.7);room(1784,126,1956,264,.72);room(2076,40,2168,212,.6,1);room(1610,310,1760,366,.6)
      for(const x of [450,1130,1660,2040])spot(x,440,310,.72,.95)
    }else{
      // Lights of the far village, the tea stall on the bank and a lamp in every boat.
      room(1946,300,2168,430,.6,0,1.6);spot(2060,400,260,.9,.8)
      for(const x of [615,960,1185,1225,1540,198])room(x-13,255,x+9,265,1)
      for(const [x,y] of [[500,425],[728,430],[942,446]]){spot(x,y,96,.95,.8);room(x-24,y-14,x+20,y+18,.9)}
      for(const x of [230,1310,1430,1620,1800])spot(x,450,200,.22)
    }
  })
  map.colorSpace=T.NoColorSpace
  return painted[kind]=map
}
export function photograph(mat,kind){
  if(style.painted){
    // By night a painted wall turns to violet in flat tones, the lamps lay rings of amber on it, and every
    // window is filled with one warm or one cool colour.
    mat.customProgramCacheKey=()=>'mural-'+kind
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{night,clock,glowMap:{value:glowMap(kind)},big:{value:K}})
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 at;uniform float big;')
        .replace('#include <project_vertex>','#include <project_vertex>\nat=(modelMatrix*vec4(transformed,1.)).xyz/big;')
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 at;uniform float night,clock;uniform sampler2D glowMap;'+noise)
        .replace('#include <map_fragment>',`#include <map_fragment>
        vec3 tex=diffuseColor.rgb;float lum=dot(tex,vec3(.2126,.7152,.0722));
        `+(kind==='bank'?`
        vec2 u=vMapUv;float river=step(u.y,.588)*step(.27,u.y)*step(tex.r+.04,tex.b);
        // Strokes of light that wander over the water.
        float wave=step(.63,n2(vec2(at.x*1.3+sin(clock*.4+at.y*5.)*.4,at.y*15.+clock*.5)));
        vec3 day=tex+river*wave*vec3(.16,.2,.17);`:`
        // Late sun on the upper floors, with a hard edge.
        float sun=smoothstep(-.03,.03,at.y-3.55-.075*at.x-.34*sin(at.x*.55)-.3*sin(at.x*1.7));
        vec3 day=mix(tex*mix(vec3(.86,.82,.95),vec3(1.08,1.04,.96),sun),vec3(.86,.62,.42),.1);`)+`
        if(night>0.){
          vec3 g=texture2D(glowMap,vMapUv).rgb;
          float ring=smoothstep(.1,.115,g.r)*.3+smoothstep(.3,.315,g.r)*.33+smoothstep(.55,.565,g.r)*.37;
          vec3 lit=(tex*.72+lum*.28)*vec3(.27,.17,.6)+vec3(.012,.004,.03);
          lit=mix(lit,tex*vec3(1.2,.86,.5)+vec3(.05,.016,0.),ring);
          float room=smoothstep(.2,.22,g.g)*(1.-smoothstep(.1,.13,lum));
          lit=mix(lit,mix(vec3(1.,.55,.1),vec3(.5,.85,1.),step(.3,g.b))*(.62+.38*step(.42,g.g)),room*.92);
          `+(kind==='bank'?`
          lit=mix(lit,mix(vec3(.13,.05,.33),vec3(.4,.1,.33),smoothstep(.36,.58,u.y))+tex*.1,river*.8);
          float path=step(abs(at.x-1.7+.25*sin(at.y*21.+clock)),.35+(.6-u.y)*2.2)*step(.5,fract(at.y*5.3+.25*sin(at.x*3.+clock*.8)));
          lit+=river*(wave*vec3(.2,.08,.26)+path*vec3(.75,.42,.14));`:'')+`
          day=mix(day,lit,night);
        }
        diffuseColor.rgb=day;`)
    }
    return
  }
  mat.customProgramCacheKey=()=>'photo-'+kind
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{night,clock,glowMap:{value:glowMap(kind)},big:{value:K}})
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 at;uniform float big;')
      .replace('#include <project_vertex>','#include <project_vertex>\nat=(modelMatrix*vec4(transformed,1.)).xyz/big;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 at;uniform float night,clock;uniform sampler2D glowMap;'+noise)
      .replace('#include <map_fragment>',`#include <map_fragment>
      vec3 tex=diffuseColor.rgb,lit=vec3(0.);float lum=dot(tex,vec3(.2126,.7152,.0722));
      if(night>0.){
      vec3 g=texture2D(glowMap,vMapUv).rgb;
      vec3 cool=mix(vec3(lum),tex,.62)*vec3(.17,.2,.44);
      g.r*=g.r;
      lit=cool+pow(tex,vec3(.8))*mix(vec3(1.55,.92,.44),vec3(1.05,1.15,1.2),step(.35,g.b))*g.r*1.15;
      lit+=mix(vec3(1.,.5,.15),vec3(.62,.86,1.),smoothstep(.2,.6,g.b/max(.05,g.g)))*g.g*g.g*(.05+(.5+.75*n2(vMapUv*vec2(26.,14.)))*(1.-smoothstep(.0,.2,lum)));
      }
      `+(kind==='bank'?`
      // The sky of the photograph turns to dusk; trees and huts in front of it are dark enough to stay.
      vec2 u=vMapUv;float far=step(abs(at.x),15.1);
      float river=smoothstep(.592,.576,u.y)*smoothstep(.27,.33,u.y)*smoothstep(.09,.2,lum);
      float wave=n2(vec2(at.x*2.6+sin(at.y*9.+clock)*.3,at.y*34.+clock*1.3));
      if(night>0.){
      float open=smoothstep(.17,.34,lum)*smoothstep(.674,.7,u.y);
      vec3 sky=dusk((u.y-.66)*1.55,u*vec2(5.,1.7),clock);
      vec4 m=moon((vec2(at.x+3.5,at.y-5.5))/.46)*far;
      sky=mix(sky+m.rgb*.6,m.rgb,m.a);
      // The river holds the colours of the sky, and a broken path of moonlight.
      lit+=river*(mix(${c(0x8a4a78)},${c(0x2b2f6e)},smoothstep(.58,.3,u.y))*(.34+.22*wave)
        +vec3(1.,.86,.66)*far*smoothstep(.56,.8,wave)*exp(-pow((at.x+3.5)/(.5+(.58-u.y)*4.),2.))*.9);
      lit=mix(lit,sky,open);
      }
      vec3 day=tex+vec3(1.,.72,.4)*river*smoothstep(.66,.86,wave)*exp(-pow((u.x-.12)*8.,2.))*.5;`:`
      // Late sun on the upper floors, open shade below.
      float sun=smoothstep(-.35,.5,at.y-3.55-.075*at.x-.34*sin(at.x*.55)-.5*step(.2,sin(at.x*.37+1.)));
      vec3 day=tex*mix(vec3(1.0,.96,.9),vec3(1.5,1.2,.82),sun);`)+`
      diffuseColor.rgb=mix(day,lit,night);`)
  }
}

// ---- The ground: pools of light at night, and the shade of leaves that move in the wind by day.
// Lamplight on a piece of ground of wide by deep units around the middle of the pitch.
export function poolMap(venue,w,h,wide){
  const s=w/wide,map=canvas(w,h,g=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(s,s);g.globalCompositeOperation='lighter'
    const pool=(x,z,r,col,a)=>{
      const q=g.createRadialGradient(x,z,0,x,z,r),k=v=>'rgba('+col+','+v*a+')'
      if(style.painted){
        // Three flat rings instead of a soft pool.
        for(const [f,v] of [[.92,.2],[.66,.24],[.36,.3]]){g.fillStyle=k(v);g.beginPath();g.arc(x,z,r*f,0,2*PI);g.fill()}
        return
      }
      q.addColorStop(0,k(1));q.addColorStop(.3,k(.62));q.addColorStop(.65,k(.18));q.addColorStop(1,k(0));g.fillStyle=q;g.fillRect(x-r,z-r,2*r,2*r)
    }
    for(const l of lamps(venue)){
      const z=l.z+(Math.abs(l.z)>6?.75:0),x=l.x-(l.post?Math.sign(l.x)*.5:0)
      pool(x,z,l.pool,l.type==='tube'?'196,222,255':l.type==='lantern'?'255,142,52':'255,170,84',l.type==='tube'?.85:1)
    }
    if(venue===0){pool(-8.6,-6.9,3.2,'255,160,70',.8);pool(8.2,-6.9,3.4,'255,196,130',.7)}
    // The middle of the pitch is evenly lit so the ball can be followed anywhere.
    g.scale(1,.55);pool(0,0,14.5,venue===1?'255,190,124':'255,192,126',.4)
  })
  map.colorSpace=T.NoColorSpace;return map
}
// rural is false, true or, for the field, 2.
export function groundLight(mat,rural){
  const fine=rural===2||rural===1||rural===0,w=fine?1024:512,h=fine?555:266,s=w/32,pools=poolMap(+rural,w,h,32) // 0 and 1: the modelled lane and riverbank, false and true: the older ones
  const leaves=canvas(w,h,g=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(s,s);g.globalCompositeOperation='lighter'
    // Two layers of leaves, in red and in green, sway against each other.
    const tree=(x,z,rx,rz,n)=>{
      for(const col of ['255,0,0','0,255,0'])for(let i=0;i<n;i++){
        // Bunches of leaves with gaps of sun between them, thinner toward the edge of the crown.
        const a=rnd()*2*PI,r=Math.sqrt(rnd()),px=x+Math.cos(a)*rx*r,pz=z+Math.sin(a)*rz*r,m=2+Math.floor((1-r)*4)
        for(let j=0;j<m;j++){
          g.save();g.translate(px+(rnd()-.5)*1.3,pz+(rnd()-.5)*1.1);g.rotate(rnd()*PI);g.fillStyle='rgba('+col+','+(.9-.3*r)+')'
          g.beginPath();g.ellipse(0,0,(fine?.11:.24)+rnd()*.28,.07+rnd()*.13,0,0,2*PI);g.fill();g.restore()
        }
      }
    }
    if(rural===2){
      for(const crown of [[-13,2,4.6,5,420],[-3.7,-6.4,5,2.6,360],[5.8,-6.5,3.7,2.1,255],[13.3,-3.7,3.6,5,340],
        [-5,5.8,5.7,3.1,550],[-2.3,4.1,2.3,1.6,120],[3.3,6.5,5,3.6,440],[7,4.6,3.6,2.6,270],[13.2,5.2,3.5,2.5,240]])tree(...crown)
    }
    else if(rural===1){
      // The rain tree at the far left, trees at both ends, and the fronds of palms on the near side and at the right.
      for(const crown of [[-10.4,-6.6,5.2,2.3,280],[-5.2,-4.5,5,2.1,200],[-13.6,4.6,3.4,3.6,250],[13.6,-4.6,3.2,3,210],[12.6,6.6,3.8,2.2,190],[-6.6,5.6,4,2.2,230]])tree(...crown)
      const palm=(x,z,r)=>{for(const col of ['255,0,0','0,255,0'])for(let i=0;i<11;i++){
        const a=i/11*2*PI+rnd()*.3,l=r*(.8+rnd()*.3);g.strokeStyle='rgba('+col+',.85)';g.lineWidth=.042*r
        for(let j=1;j<15;j++){const t=j/15,px=x+Math.cos(a)*l*t,pz=z+Math.sin(a)*l*t*.8,w=.2*r*Math.sin(PI*Math.min(1,t*.85+.12));for(const q of [-1,1]){g.beginPath();g.moveTo(px,pz);g.lineTo(px+Math.cos(a+q*.95)*w,pz+Math.sin(a+q*.95)*w*.8);g.stroke()}}
      }}
      for(const p of [[-1.1,7.3,2.5],[5.2,6.4,2.9],[9.4,-5.7,2.9],[4.1,-4.4,3.1],[-.6,-6.6,2.3],[8.3,2.3,2.7]])palm(...p)
    }
    else if(rural){tree(-12.4,-4.4,4.4,3.2,95);tree(13,-5.2,3.6,2.5,62);tree(-13.6,6.4,3.4,2.2,50)}
    else if(rural===0){
      // Trees at both ends, and in blue the steady shade of the roofs behind the camera, with a tank, a stair-head and washing.
      for(const crown of [[-13.6,1.2,3,3.6,150],[-9.6,-6.6,3.4,1.5,110],[4.9,-7.5,2.6,1.1,90],[13.6,4.6,3,2.8,170],[9.6,6.7,3,1.3,110],[-5.4,-4.9,3.3,1.6,78],[6.4,-4.6,3.5,1.6,84],[-6.2,3.1,3.1,1.4,66],[1.2,4.4,3.6,1.4,76],[8,2.4,2.6,1.3,50]])tree(...crown)
      g.fillStyle='#00f'
      const roof=(x0,x1,z)=>{const s=9-z;g.beginPath();g.moveTo(x0-1.2,9);g.lineTo(x0+s*1.1,z);g.lineTo(x1+s*1.1,z);g.lineTo(x1-1.2,9);g.fill()}
      roof(-17,-10.6,4.9);roof(-11.2,-6.3,6);roof(-9.6,-8.3,4.7);roof(-3.8,2.6,5.5);roof(-2.4,-1.5,4.4);roof(2.4,6,6.5);roof(10.4,17,5.7);roof(11.4,12.5,4.6)
      for(let i=0;i<5;i++)g.fillRect(.9+i*.52,4.55+.05*i*(4-i),.4,.55);g.fillRect(.6,4.5,3,.035)
    }
    else{tree(-13,-2.6,4,4.4,120);tree(-11,6.9,4.6,1.9,60);tree(13.8,5.2,3.2,2.9,66)}
  })
  leaves.colorSpace=T.NoColorSpace
  if(fine)mat.canopy=leaves
  mat.lightMap=pools;mat.lightMapIntensity=0
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{night,clock,leaves:{value:leaves}})
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D leaves;uniform float night,clock;')
      .replace('#include <opaque_fragment>',`
      vec2 wind=vec2(sin(clock*.9+vMapUv.y*9.)+.5*sin(clock*2.1+vMapUv.x*24.),sin(clock*.7+vMapUv.x*11.)*.8);
      float leaf=min(1.,texture2D(leaves,vMapUv+wind*.006).r+texture2D(leaves,vMapUv+.003-wind.yx*.005).g);
      `+(rural===2?'outgoingLight*=mix(vec3(1.,1.11,1.02),vec3(.13,.34,.58),leaf*(1.-night))*mix(vec3(1.),vec3(.36,.52,.84),night);':rural===1?'outgoingLight*=mix(vec3(1.),vec3(.37,.42,.62),leaf*(1.-night))*mix(vec3(1.),vec3(.39,.50,.78),night);':rural===0?'leaf=max(leaf,texture2D(leaves,vMapUv).b);outgoingLight*=mix(vec3(1.),vec3(.34,.42,.64),leaf*(1.-night))*mix(vec3(1.),vec3(.52,.56,.76),night);':style.painted?'leaf=smoothstep(.4,.52,leaf);outgoingLight*=mix(vec3(1.),vec3(.56,.5,.72),leaf*(1.-night))*mix(vec3(1.),vec3(.52,.56,.84),night);':'outgoingLight*=mix(vec3(1.),vec3(.36,.4,.53),leaf*(1.-night*.8))*(1.-.42*night);')+`
      #include <opaque_fragment>`)
  }
  mat.addEventListener('dispose',()=>{pools.dispose();leaves.dispose()})
  return mat
}

const quad=()=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g
}
// Every glow, insect, bird, kite and puff of steam is one small square that faces the camera, all in one draw call.
const GLOW=0,FIREFLY=1,MOTH=2,STEAM=3,BIRD=4,KITE=5,BOAT=6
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
    // Crows, and kites over the road and in the gaps between the houses.
    for(let i=0;i<9;i++)add(BIRD,0,(i<5?4.5:5.6)*K+rnd()*.7,-14.5*K,.24,.17,i%4?0x23242a:0x4a4e58,[80*K,i<5?i*.012:.45+i*.013,.16,2.4])
    for(const [x,y,z,h,s] of [[6.3,5,-19,0xe0342b,0],[8.6,6.3,-22,0xf0c02e,1],[-4.8,5.5,-20,0x2f7dc0,2],[-17,9,-20,0xe0342b,3],[17.6,7.5,-20,0xf0c02e,4]])add(KITE,x*K,y*K,z*K,.42*K,.6*K,h,[1.1,.5,0,.36+s*.05])
  }else if(venue===1&&!style.painted){
    // Jonaki in the reeds along the water and at both ends, never over the pitch.
    for(let i=0;i<34;i++){
      const end=i%3===0,s=i%2?1:-1,x=rnd()*30-15
      add(FIREFLY,(end?s*(16.4+rnd()*2):x)*K,(.5+rnd()*1.9)*K,(end?rnd()*13-7:-9.2-rnd()*2.6)*K,.13,.13,0xb9f24a,[end?.6:1.3+rnd(),.35,.5,.25+rnd()*.3])
    }
    for(let i=0;i<7;i++)add(STEAM,-6.5*K-.5,1.24,-8.95*K,.11,.11,0xe8e4de,[i/7,1.05,.42,.5])
    // Smoke of a cooking fire behind the huts and of the brick kiln across the river.
    for(let i=0;i<6;i++)add(STEAM,12.2*K,2.1*K,-11.6*K,.3,.3,0xc9beb4,[i/6,2.8,.14,.34])
    for(let i=0;i<9;i++)add(STEAM,-22*K,10.6*K,-41*K,1.5,1.5,0x8f7f80,[i/9,7,.9,.42])
    for(const [x,y,z,h,s] of [[-1.6,6.9,-17,0xe0342b,1],[3.4,6.3,-20,0xf0c02e,2],[11.5,6.7,-19,0x2f7d5a,3],[-16.5,7,-17,0xf0c02e,4]])add(KITE,x*K,y*K,z*K,.42*K,.6*K,h,[1.1,.5,0,.36+s*.05])
    // Egrets low over the water, and crows higher up.
    for(let i=0;i<10;i++)add(BIRD,0,(i<6?2.5+i%3*.16:5.6)*K+rnd()*.4,(i<6?-22:-17)*K,.3,.19,i<6?0xf4efe4:0x2a2630,[84*K,i<6?i*.011:.5+i*.013,.16,2.1])
    // Lamps of the village across the water.
    for(const [x,z] of [[-31,-36],[-14.5,-42],[-9,-43],[5.5,-44],[8.8,-43.6],[13,-43],[24,-38.5],[33,-33]])add(GLOW,x*K,.95*K,z*K,1.5,1.5,0xffb055,[0,.12,0,.8])
  }else if(venue===1){
    // Jonaki: along the bank, behind the goals and on the near side, never over the pitch, where a small
    // bright spot could be taken for the ball.
    for(let i=0;i<34;i++){
      const end=i%4===0,near=i%9===1,x=rnd()*29-14.5
      add(FIREFLY,(end?Math.sign(x)*(14.2+rnd()*.8):x)*K,(near?.3:.5)+rnd()*(near?.5:2.7),(end?rnd()*14-7:near?7.7+rnd()*.6:-7.7+rnd()*.4)*K,.13,.13,0xb9f24a,[end?.9:1.3+rnd(),near?.15:.4,end?1.1:.5,.25+rnd()*.3])
    }
    // Smoke from the cooking fire behind the hut.
    for(let i=0;i<6;i++)add(STEAM,-4*K,2.5*K,-8*K,.3,.3,0xb9b2ac,[i/6,2.6,.14,.4])
    for(const [x,y,h,s] of [[-8.4,5.55,0xe0342b,1],[6.2,5.75,0xf0c02e,2],[10.4,5.4,0x2f7d5a,3]])add(KITE,x*K,y*K,-8.05*K,.34*K,.5*K,h,[.9,.45,0,.35+s*.06])
    for(let i=0;i<7;i++)add(BIRD,0,(5.35+rnd()*.7)*K,-8.1*K,.2*K,.14*K,0x2a2026,[62*K,i*.013+(i>3?.42:0),.12,1.5])
    add(BOAT,0,3.12*K,-8.28*K,.42*K,.46*K,0x2b2024,[17*K,.33,0,.22])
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
        p+=vec3(sin(t*move.w+s),cos(t*move.w*1.6+s),0.)*move.xyz;form.z=sin(t*3.+s);a=1.-night;solid=1.;${venue===1&&!style.painted?`
        // Lifted and carried by the gust.
        float g=.5+.5*sin(3.15*gale-1.46*at.x/${K.toFixed(4)}+.84*at.z/${K.toFixed(4)});p+=vec3(.55*g,.30*g,0.);form.z+=1.1*g;`:''}
      }else{
        float u=fract(t*.011+move.y);p.x+=(.5-u)*move.x-.35*move.x*.5;p.y+=sin(t*1.1)*.012;a=smoothstep(0.,.08,u)*smoothstep(1.,.9,u);solid=1.;
      }
      vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*q;
      if(kind<2.5)v.z+=.12;
      m=position.xy*(kind<.5?q/q.y:vec2(1.));if(kind<.5)form.y=q.x/q.y-1.;
      tone=vec4(hue*(kind>2.5?mix(1.,kind<3.5?.55:.3,night):1.),a);form.x=kind+solid*10.;
      gl_Position=projectionMatrix*v;
      if(a<.004)gl_Position=vec4(2.,2.,2.,1.);
    }`,
    fragmentShader:`varying vec2 m;varying vec4 tone;varying vec3 form;uniform float night;
    void main(){
      float a=0.,solid=step(9.,form.x),kind=form.x-solid*10.;vec3 k=tone.rgb;
      if(kind<2.5){
        // A bright core along the tube or bulb, and a halo that dies away.
        float d=length(vec2(max(abs(m.x)-form.y,0.),m.y)),core=smoothstep(kind<.5?(form.y>0.?.1:.17):.42,.03,d);
        LAMP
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
        // A country boat under sail.
        float hull=smoothstep(.02,-.02,abs(m.y+.8-m.x*m.x*.22)-.1*(1.-m.x*m.x*.8))*step(abs(m.x),.98);
        // A patched square sail, wider at the foot and full of wind.
        float v=(m.y+.55)/1.4,edge=mix(.46,.3,v);float sail=smoothstep(.03,0.,abs(m.x-.05-.16*sin(v*3.1))-edge)*step(0.,v)*step(v,1.);
        sail=max(sail,smoothstep(.03,.015,abs(m.x-.04))*step(abs(m.y),.98));
        a=max(hull,sail*.96);k=mix(k,mix(vec3(.55,.2,.09),vec3(.16,.06,.13),night)*(.75+.25*step(.5,fract(m.y*1.9))+.2*step(.3,m.x)),sail*(1.-hull));
        float lamp=night*exp(-length((m-vec2(-.6,-.62))*vec2(1.,.8))*13.);k+=vec3(2.,1.,.35)*lamp;a=max(a,lamp);
      }
      a=clamp(a,0.,1.)*tone.a;if(a<.004)discard;
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*a,a*solid);
    }`.replace('LAMP',style.painted?`
        // Drawn light: a white heart, a gold disc and a ring of short rays.
        if(form.y>0.){d*=2.1;}
        float w=atan(m.y,m.x),ray=step(form.y,.0)*step(.0,sin(w*10.))*step(.4,d)*step(d,kind<.5?.68:.0);
        core=1.-smoothstep(.14,.17,d);a=max(core,max((1.-smoothstep(.29,.32,d))*.62,ray*.3));if(kind>.5)a=1.-smoothstep(.42,.5,d);k=mix(k,vec3(1.,.98,.88),core);`:`
        float halo=pow(max(0.,1.-d),2.6);a=halo*(kind>1.5?.3:.42)+core;k=mix(k,vec3(1.,.97,.9),core*.75);`)})
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=4;return mesh
}

// ---- Soft contact shadows under the hips, chest, head and feet of every player, drawn together.
const SPOTS=5
function contacts(count){
  const g=quad(),spot=new T.InstancedBufferAttribute(new Float32Array(count*SPOTS*4),4)
  spot.setUsage(T.DynamicDrawUsage);g.setAttribute('spot',spot)
  const mesh=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 spot;varying vec3 q;void main(){q=vec3(position.xy,spot.w);
      gl_Position=projectionMatrix*viewMatrix*vec4(spot.x+position.x*spot.z,.022,spot.y-position.y*spot.z,1.);}`,
    fragmentShader:'varying vec3 q;void main(){float d=1.-dot(q.xy,q.xy);if(d<=0.)discard;gl_FragColor='+(style.painted?'vec4(.05,.012,.06,(.45*smoothstep(.3,.36,d)+.4*smoothstep(.62,.68,d))*q.z)':'vec4(.035,.02,.045,d*d*q.z)')+';}'}))
  mesh.frustumCulled=false;mesh.renderOrder=1;mesh.userData.spot=spot;return mesh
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

// The angle round the pitch and the height are the canvas; the sun and the moon stand where the cameras look.
const paintedDome=(venue,low,high)=>`
      vec3 o=normalize(d);vec2 a=vec2(atan(o.x,-o.z),o.y);float up=max(0.,o.y);
      vec2 s=(a-vec2(${['-.1,.4','.1,.33','.06,.36'][venue]}))/.062;
      vec3 k=clouds(flatDay(up,a,s,${c(low)},${c(high)}),a,clock,vec3(1.,.97,.88),${c(0xf3b7a2)});
      if(night>0.)k=mix(k,clouds(flatNight(up,a,s,clock),a,clock,${c(0xb45aa6)},${c(0x6a3392)}),night);
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    `
// Wind carries two banks of cumulus behind the rooftops. Sample in angle space so
// the cloud silhouettes keep their distance when the camera follows the play.
const monsoon=`
  vec3 ray=normalize(d);
  float h=max(ray.y,0.);
  vec2 a=vec2(atan(ray.x,-ray.z),h);
  float altitude=smoothstep(-.008,.25,h);
  vec3 day=mix(vec3(1.,.905,.61),vec3(.023,.284,.80),pow(altitude,.54));
  vec3 duskSky=mix(vec3(1.,.32,.14),vec3(.038,.033,.20),smoothstep(.012,.217,h));
  duskSky+=vec3(.31,.08,.12)*exp(-430.*(h-.093)*(h-.093));
  vec3 k=mix(day,duskSky,night);
  vec2 tile=a*145.;
  k+=night*step(.986,h1(floor(tile)))*smoothstep(.13,.21,h)*(1.-smoothstep(.015,.16,length(fract(tile)-.5)));
  for(int i=0;i<2;i++){
    float f=float(i);
    vec2 p=(a-vec2(clock*(.0034+.0016*f),.026))*vec2(7.,11.)+vec2(4.6,0.);
    p.x+=f*17.;
    float detail=cloud(p*3.5)+.24*cloud(p*11.);
    vec2 u=p+vec2(.19,.33)*(detail-.62);
    float mound=0.;
    for(int j=-1;j<=1;j++){
      float cell=floor(u.x)+float(j),r=h1(vec2(cell,9.3+f));
      float width=.38+.44*r;
      float top=.16+1.38*r+.32*f;
      float dx=(u.x-cell-.46)/width;
      mound=max(mound,top*sqrt(max(0.,1.-dx*dx)));
    }
    float billow=cloud(p*vec2(2.35,1.42)+vec2(3.,.7));
    float body=mound-u.y+.45*(detail-.55)+1.16*(billow-.53);
    float alpha=smoothstep(-.028,.028,body)*smoothstep(.006,.065,h);
    float rim=1.-smoothstep(.03,.74,body+.19*(1.-detail));
    float bright=clamp(.21+rim*.79+.52*(detail-.52)+.19*cloud(p*1.1),0.,1.);
    vec3 white=mix(vec3(.26,.50,.78),vec3(1.18,1.09,.97),bright);
    vec3 pink=mix(vec3(.11,.066,.26),vec3(1.28,.38,.24),bright*bright);
    k=mix(k,mix(white,pink,night),alpha*(.78+.21*f));
  }
  float sun=length(a-vec2(-.268,.125));
  k+=mix(vec3(.68,.49,.17),vec3(.8,.18,.08),night)*exp(-sun*8.);
  k+=vec3(1.1,.94,.61)*(1.-smoothstep(.017,.019,sun));
  gl_FragColor=vec4(k,1.);
  #include <colorspace_fragment>
`
// Evening over the river, for the modelled riverbank. "air" is the open sky, which the water in bank.mjs reflects too.
// Angles: x round the pitch from straight ahead, y up. The sun and the moon stand over the water in sight of the cameras.
// The time of the match, for the gust that crosses the modelled riverbank: the same as in physics.mjs and meadow.mjs.
export const gale={value:0}
export const riverAir=`
  const vec2 SUN=vec2(-.215,.128),MOON=vec2(.30,.158);
  vec3 air(vec2 a,float night){
    float h=max(a.y,0.);
    vec3 day=mix(vec3(1.,.66,.33),vec3(.93,.50,.31),smoothstep(0.,.10,h));
    day=mix(day,vec3(.47,.46,.52),smoothstep(.07,.24,h));day=mix(day,vec3(.105,.265,.50),smoothstep(.17,.62,h));
    float d=length((a-SUN)*vec2(.8,1.));day=mix(day,vec3(1.06,.62,.22),.75*exp(-d*7.));day+=vec3(.26,.12,.02)*exp(-d*4.);
    vec3 dark=mix(vec3(.21,.085,.125),vec3(.062,.046,.145),smoothstep(0.,.13,h));dark=mix(dark,vec3(.010,.015,.062),smoothstep(.10,.42,h));
    dark+=vec3(.16,.17,.24)*exp(-length(a-MOON)*7.);
    return mix(day,dark,night);
  }
`
// Long banks of evening cloud with burning edges toward the sun; at night the moon silvers them.
const evening=`
  vec3 ray=normalize(d);vec2 a=vec2(atan(ray.x,-ray.z),max(ray.y,0.));float h=a.y;
  vec3 k=air(a,night);
  vec2 tile=a*145.;
  k+=night*vec3(.9,.95,1.1)*step(.982,h1(floor(tile)))*smoothstep(.09,.2,h)*(1.-smoothstep(.015,.17,length(fract(tile)-.5)))*(.6+.4*sin(clock*2.+h1(floor(tile)+3.)*40.));
  float sun=length(a-SUN),near=exp(-length((a-SUN)*vec2(.55,1.))*4.2),lunar=exp(-length(a-MOON)*5.5);
  float disc=(1.-night)*(1.-smoothstep(.0295,.033,sun));
  vec4 m=moon((a-MOON)/.030);k=mix(k,mix(k+m.rgb*.30,m.rgb,m.a),night);
  // Thin streaks low over the horizon.
  float streak=smoothstep(.54,.78,cloud(vec2(a.x*3.1+clock*.004,h*46.)))*smoothstep(.02,.06,h)*(1.-smoothstep(.12,.21,h));
  k=mix(k,mix(vec3(1.18,.62,.33)+near*vec3(.6,.42,.1),vec3(.20,.10,.19),night),streak*.55);
  for(int i=0;i<2;i++){
    float f=float(i);
    vec2 p=(a-vec2(clock*(.0028+.0014*f),.050+.022*f))*vec2(5.4,11.5)+vec2(2.3+f*17.,0.);
    float detail=cloud(p*3.5)+.24*cloud(p*11.);
    vec2 u=p+vec2(.19,.33)*(detail-.62);
    float mound=0.;
    for(int j=-1;j<=1;j++){
      float cell=floor(u.x)+float(j),r=h1(vec2(cell,3.7+f)),width=.36+.46*r,dx=(u.x-cell-.46)/width,q=max(0.,1.-dx*dx);
      mound=max(mound,(-.12+1.42*r+.25*f)*q*(1.7-.7*q));
    }
    float billow=cloud(p*vec2(2.35,1.42)+vec2(3.,.7));
    float body=mound-u.y+.45*(detail-.55)+1.1*(billow-.53);
    // No cloud right behind, where the sky meets itself, and only wisps before the sun and the moon.
    float alpha=smoothstep(-.03,.05,body)*smoothstep(.035,.085,h)*smoothstep(3.1,2.7,abs(a.x))*mix(smoothstep(.035,.15,sun),smoothstep(.03,.12,length(a-MOON)),night);
    float rim=1.-smoothstep(.02,.52,body+.19*(1.-detail));
    float bright=clamp(.12+rim*.85+.5*(detail-.52),0.,1.);
    vec3 gold=mix(vec3(.40,.27,.34),vec3(1.12,.66,.40),bright)+near*vec3(1.05,.66,.22)*rim;
    vec3 silver=mix(vec3(.026,.026,.075),vec3(.13,.11,.21),bright)+lunar*vec3(.62,.62,.70)*rim;
    k=mix(k,mix(gold,silver,night),alpha*(.80+.17*f));
  }
  k=mix(k,vec3(1.,.97,.80),disc);
  gl_FragColor=vec4(k,1.);
  #include <colorspace_fragment>
`
// Old Dhaka in the Real look has the same drifting cumulus in a hazy, warm afternoon, and by night a low moon over
// the roofs in a deep blue-violet evening.
const oldTown=[
  ['vec3(1.,.905,.61),vec3(.023,.284,.80),pow(altitude,.54)','vec3(1.,.80,.50),vec3(.085,.33,.68),pow(altitude,.62)'],
  ['vec3(1.,.32,.14),vec3(.038,.033,.20)','vec3(.52,.19,.24),vec3(.026,.028,.17)'],['vec3(.31,.08,.12)*exp','vec3(.10,.03,.10)*exp'],
  ['vec3(.26,.50,.78),vec3(1.18,1.09,.97)','vec3(.52,.54,.66),vec3(1.22,1.06,.84)'],['vec3(.11,.066,.26),vec3(1.28,.38,.24)','vec3(.055,.045,.18),vec3(.46,.24,.40)'],
  ['vec2(-.268,.125)','vec2(.075,.135)'],['vec3(.68,.49,.17),vec3(.8,.18,.08),night)*exp(-sun*8.)','vec3(.42,.27,.08),vec3(.34,.24,.26),night)*exp(-sun*7.)'],
  ['k+=vec3(1.1,.94,.61)*(1.-smoothstep(.017,.019,sun));','vec4 m=moon((a-vec2(.075,.135))/.034);k=mix(k,mix(k+m.rgb*.3,m.rgb,m.a),night);']
].reduce((t,[from,to])=>t.replace(from,()=>to),monsoon)
function dome(venue){
  const rural=venue===1,art=style.painted,[low,high]=art?[[0xffd98a,0x4fb4d8],[0xffc27a,0x58bcd0],[0xffdf8f,0x3fa9dc]][venue]:[[0xf6e2bd,0x9fc0d8],[0xdfbcae,0xd2b3ac],[0xffe3b0,0x86b9dd]][venue]
  const mesh=new T.Mesh(new T.SphereGeometry(1,20,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,uniforms:{night,clock},
    vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`varying vec3 d;uniform float night,clock;${noise}${art?flatSky:''}${venue===1&&!art?riverAir:''}
    void main(){
      ${venue===2?monsoon+'}void real(){':venue===0&&!art?oldTown+'}void real(){':venue===1&&!art?evening+'}void real(){':art?paintedDome(venue,low,high)+'}void real(){':''}
      vec3 q=normalize(d);float h=max(0.,q.y);vec2 p=q.xz/(h+.28);
      vec3 day=mix(${c(low)},${c(high)},smoothstep(0.,.5,h));
      day=mix(day,${c(0xfff6e4)},smoothstep(.48,.78,cloud(p*1.4+clock*.01))*${rural?.2:.7});
      vec3 k=day;
      if(night>0.){
        vec3 n=dusk(h*${rural?'.5+.53':'1.25'},p*.9,clock);
        vec3 e=normalize(vec3(${venue===2?'.2,.15,-.97':'-.3,.5,-.9'}));vec2 s=vec2(dot(q,normalize(cross(vec3(0,1,0),e)))*-1.,q.y-e.y)/.042;
        if(q.z<${rural?'-9.':'0.'}){vec4 m=moon(s);n=mix(n+m.rgb*.6,m.rgb,m.a);}
        k=mix(day,n,night);
      }
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }`}))
  // Drawn after everything solid, so it costs only the part of the screen where the sky can be seen.
  mesh.frustumCulled=false;mesh.renderOrder=9;return mesh
}

// Light and colour of each pitch by day and by night. dir points from the pitch to the light.
const looks=[
  {day:{sky:0xcfe2ff,earth:0xd9b48c,amb:1.8,sun:0xffd9a0,power:3.9,dir:[-13.5,11.6,8.6],fog:0xe6cfa8,rim:0xffe6c4,back:.5,shade:.9},
    night:{sky:0x7086fa,earth:0x54394e,amb:1.1,sun:0xffc88c,power:2.85,dir:[-5,11.5,8],fog:0x3a2c5c,rim:0xa99cf0,back:.95,shade:.62}},
  {day:{sky:0xfff0e0,earth:0xe2b088,amb:1.72,sun:0xffd08a,power:3.1,dir:[-17,10.6,-5],fog:0xf5cb9c,rim:0xffdca8,back:.5,shade:.88},
    night:{sky:0x7488f8,earth:0x503a50,amb:1.1,sun:0xffc890,power:2.75,dir:[-5.5,11.5,7],fog:0x5a3f62,rim:0xa8baff,back:.9,shade:.6}},
  {day:{sky:0xd1eeff,earth:0xb7ac83,amb:1.6,sun:0xffeabc,power:3.05,dir:[-17,10.4,6],fog:0xc3deef,rim:0xffe6c4,back:.64,shade:.88},
    night:{sky:0x8499fe,earth:0x554762,amb:1.15,sun:0xffbf88,power:2.55,dir:[-5,11.5,8],fog:0x49396a,rim:0xd59fc9,back:.9,shade:.62}}]
// The same for the Painted look: strong light over a violet shade, so that each form falls into clear tones.
const flats=[
  {day:{sky:0xe9ddff,earth:0xe6b99a,amb:1.72,sun:0xffe3b0,power:2.35,dir:[-15,13.2,7.5],fog:0xf6d6a4,rim:0xffe0a0,back:.35,shade:.8},
    night:{sky:0x8a68ff,earth:0x6e3568,amb:1.3,sun:0xffbf74,power:2.15,dir:[-5,11.5,8],fog:0x4a2a80,rim:0xa77dff,back:1.1,shade:.62}},
  {day:{sky:0xf3e2ff,earth:0xf0b98a,amb:1.72,sun:0xffe0a6,power:2.3,dir:[-18.5,13,6],fog:0xffd79a,rim:0xffe0a0,back:.35,shade:.8},
    night:{sky:0x8a6cff,earth:0x6e3568,amb:1.3,sun:0xffbf74,power:2.1,dir:[-5.5,11.5,7],fog:0x6a3488,rim:0xa990ff,back:1.1,shade:.6}},
  {day:{sky:0xdaf4ff,earth:0xc0a685,amb:1.53,sun:0xfff2ce,power:2.85,dir:[-14,12,3],fog:0xc2e5f4,rim:0xffedbc,back:.63,shade:.8},
    night:{sky:0x7679ed,earth:0x563b62,amb:1.3,sun:0xffbd86,power:2.15,dir:[-5,11.5,8],fog:0x563e80,rim:0xe396bf,back:1.1,shade:.62}}]
// How far the change has come. It is kept when another pitch is loaded.
let level=0
export class Sky{
  constructor(scene,venue,{hemi,sun,land,dirt}){
    Object.assign(this,{hemi,sun,land,dirt,scene,fog:scene.fog})
    scene.background=null
    const look=(style.painted?flats:looks)[venue]
    this.a=look.day;this.b=look.night
    this.tint=[look.day,look.night].map(l=>[l.sky,l.earth,l.sun,l.fog,l.rim].map(v=>new T.Color(v)))
    this.back=new T.DirectionalLight(0xffffff,0);this.back.position.set(3,6,-10);scene.add(this.back)
    this.fits=[this.fit(look.day.dir),this.fit(look.night.dir)]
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
  players(poses){
    if(this.spots){this.scene.remove(this.spots);this.spots.geometry.dispose();this.spots.material.dispose()}
    this.spots=contacts(poses.length);this.scene.add(this.spots)
    this.bones=poses.map(pose=>{
      let skin
      // The flat shadows that come with each player are replaced by the ones drawn here.
      pose.group.traverse(m=>{if(m.isSkinnedMesh)skin=m;else if(m.isMesh&&m.material.map&&m.material.transparent&&!m.material.depthWrite)m.visible=false})
      const b=skin.skeleton.bones;return [b[0],b[1],b[2],b[5],b[11]]
    })
    const wide=[.62,.44,.24,.21,.21],dark=[.5,.3,.22,.62,.62],low=[.8,.95,1.3,.09,.09]
    // Runs after the skeletons are placed and before anything is drawn, for the reflections too.
    this.scene.onBeforeRender=()=>{
      const out=this.spots.userData.spot.array,n=night.value;let k=0
      for(const set of this.bones)for(let i=0;i<SPOTS;i++){
        const e=set[i].matrixWorld.elements,h=Math.max(0,e[13]-low[i]),foot=i>2
        // Higher means smaller and fainter, so a jump or a dive leaves the ground visibly.
        // Low hips, as in a slide, press a darker shadow.
        const f=foot?clamp(1-h*3.2,0,1):Math.exp(-h*1.5)
        out[k++]=e[12];out[k++]=e[14];out[k++]=wide[i]*(foot?1:1-.3*(1-f));out[k++]=dark[i]*f*(foot?1:.62+.38*n)
      }
      this.spots.userData.spot.needsUpdate=true
    }
  }
  // Moves toward day (0) or night (1) in about a second, or at once when no time passes.
  fade(to,dt){
    if(level===to&&this.shown===level)return
    level=dt?clamp(level+(to?dt:-dt)/1.1,0,1):to
    this.shown=level;night.value=ease(level);this.apply()
  }
  apply(){
    const k=night.value,{a,b}=this,[p,q]=this.tint
    const {hemi,sun,back,fog}=this
    hemi.color.lerpColors(p[0],q[0],k);hemi.groundColor.lerpColors(p[1],q[1],k);hemi.intensity=mix(a.amb,b.amb,k)
    sun.color.lerpColors(p[2],q[2],k);sun.intensity=mix(a.power,b.power,k)
    fog.color.lerpColors(p[3],q[3],k);back.color.lerpColors(p[4],q[4],k);back.intensity=mix(a.back,b.back,k)
    // The light moves from the sun to the lamps while its shadows are faded out.
    const turn=ease((k-.35)/.3);sun.position.lerpVectors(this.fits[0].at,this.fits[1].at,turn)
    sun.shadow.intensity=k<.5?a.shade*(1-ease(k/.35)):b.shade*ease((k-.65)/.35)
    const fit=this.fits[k<.5?0:1]
    if(fit!==this.used){this.used=fit;Object.assign(sun.shadow.camera,fit.box);sun.shadow.camera.updateProjectionMatrix()}
    this.land.night(k)
    this.dirt.night(k)
    // A little light of its own keeps the ball easy to find in the dark.
    this.ball?.emissive.setRGB(.09*k,.085*k,.075*k)
  }
  update(dt,t,game){
    clock.value=t;ballAt.value.set(game.b.x,game.b.y,game.b.z)
    const goal=game.phase==='goal'
    this.joy=clamp(this.joy+(goal?dt*4:-dt*1.6),0,1);cheer.value=this.joy
    const p=this.petals
    if(goal&&!this.was){p.material.uniforms.from.value.set(Math.sign(game.b.x)*14.6*K,0,0);p.material.uniforms.big.value=K;this.goal=0;p.visible=true}
    this.was=goal
    if(p.visible){this.goal+=dt;p.material.uniforms.t.value=this.goal;if(this.goal>6)p.visible=false}
  }
}
