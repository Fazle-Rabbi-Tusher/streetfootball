// The painted summer light. One sun, one cool shade and a brushed edge between them, shared by everything on the
// Bangladeshi pitches: ground, grass, leaves, walls, water, people and the ball. The shade of the trees is a picture
// laid over the whole pitch (the canopy), so a player who runs under a tree goes dark and comes out bright again.
//
// Three ways to use it:
//   paint({color,map,vertexColors,...})  a new material
//   repaint(material)                    changes a MeshLambertMaterial that exists already
//   PAINT + airUniforms                  the same light inside a ShaderMaterial of your own:
//                                        vec3 c=painted(albedo,worldPos,worldNormal,toEye,shadow); c=haze(c,worldPos);
//                                        paintedBy(...,open) is the same without the shade of the trees: open is 1 in the sun
// A pitch asks for its own colours in what it returns to worlds.mjs: air:{day:{...},night:{...}}, only the entries that differ.
import * as T from 'three'
import {K} from './physics.mjs'
import {tShade,SUNREADER} from './engine/render/shade.mjs'

// Throws the same numbers every time for the same seed.
export const dice=seed=>()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296

export const LAMPS=10
const U=value=>({value})
export const air={
  uSunDir:U(new T.Vector3(-.52,.66,.54).normalize()),uSun:U(new T.Color()),uSkyAmb:U(new T.Color()),uGroundAmb:U(new T.Color()),
  uRim:U(new T.Color()),uTurn:U(new T.Color()),uHaze:U(new T.Color()),uHazeSun:U(new T.Color()),
  // Density, how fast it thins out with height, where it begins, and the most it may cover.
  uHazeK:U(new T.Vector4(.012,.03,22,.8)),
  // Red and green: two layers of leaves that sway against each other. Blue: steady shade, as of a roof.
  tCanopy:U(null),uCanopy:U(new T.Vector4(1/32/K,-1/(1664/96)/K,.5,.5)),uCanopyK:U(1),
  tShade,
  tBrush:U(null),uClock:U(0),uNight:U(0),uFlood:U(new T.Color()),
  uLampP:U(Array.from({length:LAMPS},()=>new T.Vector4(0,-99,0,.01))),uLampC:U(Array.from({length:LAMPS},()=>new T.Color(0,0,0)))
}
// What a pitch may ask for. Every colour is an ordinary screen colour; "power" multiplies it. Missing entries come from here.
// By day the sun is warm but not white, the shade is blue and the haze thin: whatever is white stays the brightest thing in the picture, and nothing else gets near it.
export const DAY={sun:'#ffeec4',power:1.66,sky:'#6188d0',ground:'#5c7466',amb:.62,rim:'#ffecc0',edge:.26,turn:'#ff9440',haze:'#8cb9e6',hazeSun:'#ffdfae',fog:[.011,.03,27,.37],dir:[-.60,.66,.45],canopy:.96,flood:'#000000',wash:0}
export const NIGHT={sun:'#8f9dff',power:.42,sky:'#4a52b8',ground:'#2c2f6e',amb:.62,rim:'#a9b4ff',edge:.5,turn:'#5a4cff',haze:'#3b3f86',hazeSun:'#5b61a8',fog:[.012,.035,20,.8],dir:[-.36,.78,.5],canopy:.55,flood:'#ffc24a',wash:.66}

const A=new T.Color(),B=new T.Color(),va=new T.Vector3(),vb=new T.Vector3(),fa=new T.Vector4(),fb=new T.Vector4()
/** Sets the light: 0 is all of `day`, 1 is all of `night`. Call it whenever the hour or the pitch changes. */
export function setAir(k,day=DAY,night=NIGHT){
  const d={...DAY,...day},n={...NIGHT,...night},mix=(to,x,p,y,q)=>to.value.copy(A.set(x).multiplyScalar(p)).lerp(B.set(y).multiplyScalar(q),k)
  mix(air.uSun,d.sun,d.power,n.sun,n.power);mix(air.uSkyAmb,d.sky,d.amb,n.sky,n.amb);mix(air.uGroundAmb,d.ground,d.amb,n.ground,n.amb)
  mix(air.uRim,d.rim,d.edge,n.rim,n.edge);mix(air.uTurn,d.turn,.5,n.turn,.12);mix(air.uHaze,d.haze,1,n.haze,1);mix(air.uHazeSun,d.hazeSun,1,n.hazeSun,1);mix(air.uFlood,d.flood,d.wash,n.flood,n.wash)
  air.uHazeK.value.copy(fa.set(...d.fog)).lerp(fb.set(...n.fog),k);air.uCanopyK.value=d.canopy+(n.canopy-d.canopy)*k
  air.uSunDir.value.copy(va.set(...d.dir).normalize()).lerp(vb.set(...n.dir).normalize(),k).normalize();air.uNight.value=k
}
/** The leaf shade of a pitch. It covers `w` by `h` metres around x,z; a picture may bring these in its userData (canopyMap in sky.mjs does). */
export function setCanopy(map,{w=32*K,h=1664/96*K,x=0,z=0}=map?.userData||{}){air.tCanopy.value=map||clear();air.uCanopy.value.set(1/w,-1/h,.5-x/w,.5+z/h)}
/** Lamps that light people and walls at night: [{x,y,z,reach,color,power}], the nearest ten count. */
export function setLamps(list=[]){
  for(let i=0;i<LAMPS;i++){
    const l=list[i];air.uLampP.value[i].set(l?l.x:0,l?l.y:-99,l?l.z:0,l?l.reach:.01);air.uLampC.value[i].set(l?l.color:0).multiplyScalar(l?l.power??1:0)
  }
}

let none,strokes
const clear=()=>none||=Object.assign(new T.DataTexture(new Uint8Array([0,0,0,255]),1,1),{needsUpdate:true})
/** Strokes of a broad brush. It breaks up the edge between light and shade. */
export function brushes(){
  if(strokes)return strokes
  let s=91;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,256,256);g.lineCap='round'
  for(let i=0;i<620;i++){
    const x=rnd()*256,y=rnd()*256,l=14+rnd()*52,a=(rnd()-.5)*1.5,v=Math.round(40+rnd()*175)
    g.strokeStyle='rgba('+v+','+v+','+v+',.42)';g.lineWidth=2+rnd()*9
    for(const u of [-256,0,256])for(const w of [-256,0,256]){g.beginPath();g.moveTo(x+u,y+w);g.lineTo(x+u+Math.cos(a)*l,y+w+Math.sin(a)*l);g.stroke()}
  }
  strokes=new T.CanvasTexture(c);strokes.wrapS=strokes.wrapT=T.RepeatWrapping;strokes.anisotropy=4;return strokes
}

// Only the shade of the trees, for a vertex shader (repaint has declared uClock there already).
const CANOPY=`
uniform vec3 uSunDir;uniform vec4 uCanopy;uniform sampler2D tCanopy;uniform float uCanopyK;
// 1 in the open, 0 under leaves. A point above the ground is shaded by what lies between it and the sun.
float canopy(vec3 wp){
  vec2 uv=(wp.xz-uSunDir.xz/max(uSunDir.y,.25)*wp.y)*uCanopy.xy+uCanopy.zw;
  vec2 w=vec2(sin(uClock*.9+uv.y*9.)+.5*sin(uClock*2.1+uv.x*24.),sin(uClock*.7+uv.x*11.)*.8);
  vec3 a=texture2D(tCanopy,uv+w*.0045).rgb; // blue is the steady shade of roofs, which does not sway
 float s=max(min(1.,a.r+texture2D(tCanopy,uv+.003-w.yx*.004).g),texture2D(tCanopy,uv).b);
  vec2 e=1.-smoothstep(vec2(.47),vec2(.5),abs(uv-.5));return 1.-s*e.x*e.y*uCanopyK;
}
`
const LIGHT=`
uniform vec3 uFlood,uSun,uSkyAmb,uGroundAmb,uRim,uTurn,uHaze,uHazeSun;uniform vec4 uHazeK;uniform sampler2D tBrush;
uniform float uNight;uniform vec4 uLampP[${LAMPS}];uniform vec3 uLampC[${LAMPS}];
`+CANOPY+`
float brushAt(vec3 wp){return texture2D(tBrush,vec2(wp.x+wp.z*.37,wp.y*.9-wp.z*.61)*.29).r-.5;}
// Everything the lamps add at night, in the same flat tones as the sun.
vec3 lamplight(vec3 alb,vec3 wp,vec3 n,float br){
  vec3 c=vec3(0.);if(uNight<.02)return c;
  for(int i=0;i<${LAMPS};i++){vec3 d=uLampP[i].xyz-wp;float q=length(d),a=1.-min(1.,q/uLampP[i].w);if(a>0.)c+=uLampC[i]*a*a*(.35+.65*smoothstep(-.1,.3,dot(n,d/q)+br*.3));}
  // All the lamps round the pitch together light its middle, with a brushed edge.
  c+=uFlood*(1.-smoothstep(.35,1.05,length(wp.xz/vec2(19.5,10.8))+br*.22))*exp(-max(0.,wp.y)*.22)*(.6+.4*n.y);
  return alb*c*uNight;
}
vec3 paintedBy(vec3 alb,vec3 wp,vec3 n,vec3 v,float open){
  float br=brushAt(wp),nl=dot(n,uSunDir),lit=smoothstep(-.03,.15,nl+br*.2)*open;
  vec3 c=alb*(mix(uGroundAmb,uSkyAmb,smoothstep(-.8,.7,n.y+br*.14))+uSun*lit);
  // Colour is strongest where the light turns the corner.
  c+=alb*sqrt(alb)*uTurn*smoothstep(-.03,.12,nl)*(1.-smoothstep(.16,.5,nl))*open;
  float f=1.-max(dot(n,v),0.);f*=f*f;c+=uRim*f*(alb*.7+.3)*(.25+.75*open)*smoothstep(-.35,.5,n.y+.35*nl);
  return c+lamplight(alb,wp,n,br);
}
vec3 painted(vec3 alb,vec3 wp,vec3 n,vec3 v,float sh){return paintedBy(alb,wp,n,v,min(sh,canopy(wp)));}
vec3 haze(vec3 c,vec3 wp){
  vec3 d=wp-cameraPosition;float l=length(d),f=(1.-exp(-max(0.,l-uHazeK.z)*uHazeK.x))*uHazeK.w*exp(-max(0.,wp.y)*uHazeK.y);
  return mix(c,mix(uHaze,uHazeSun,pow(max(dot(d/l,uSunDir),0.),5.)),f);
}`
export const PAINT='\nuniform float uClock;'+LIGHT
/** Hand these to a ShaderMaterial that uses PAINT: uniforms:{...airUniforms(),mine:{value:1}} */
export function airUniforms(){air.tBrush.value||=brushes();air.tCanopy.value||=clear();return {...air}}

// The shadow of the sun light.
export const SUNSHADOW=`
  float sunShade=1.;
  #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
  if(receiveShadow){DirectionalLightShadow q=directionalLightShadows[0];sunShade=softShadow(q.shadowMapSize,q.shadowIntensity,q.shadowBias,q.shadowRadius,vDirectionalShadowCoord[0]);}
  #endif`
// Grass and leaves are thousands of small cards that cover each other: their light is worked out at the corners only.
// How much of the sun reaches a pixel, "open", still counts for each.
const CARDS='varying vec3 vLow,vRim;varying vec4 vHigh,vAir;',CORNER=`{
  vec3 v=normalize(cameraPosition-vPW);float nl=dot(cardN,uSunDir),f=1.-max(dot(cardN,v),0.);f*=f*f;
  vLow=mix(uGroundAmb,uSkyAmb,smoothstep(-.8,.7,cardN.y))+lamplight(vec3(1.),vPW,cardN,0.);
  vHigh=vec4(uSun*smoothstep(-.03,.15,nl),smoothstep(-.03,.12,nl)*(1.-smoothstep(.16,.5,nl)));
  vRim=uRim*f*smoothstep(-.35,.5,cardN.y+.35*nl);
  vec3 a=haze(vec3(0.),vPW),b=haze(vec3(1.),vPW);vAir=vec4(a,1.-(b.r-a.r));}`,
  CARDLIGHT='vec3 card(vec3 a,float o){return a*(vLow+vHigh.rgb*o)+a*sqrt(a)*uTurn*vHigh.a*o+vRim*(a*.7+.3)*(.25+.75*o);}'
/**
 * Gives a MeshLambertMaterial the painted light. `more` may hold extra GLSL and uniforms:
 *   {uniforms,vertPars,vert (after begin_vertex: change "transformed"),normal (after beginnormal_vertex: change "objectNormal"),
 *    fragPars,albedo (change diffuseColor),light (change "vec3 c", the finished colour),key (a name for this variant),
 *    lit (GLSL that takes the place of painted(...); it may use toEye and sunShade),
 *    bare (true: no ink line round it, for leaves and grass; stage.mjs reads that from the alpha),
 *    cards (true: light from the corners. vert must set "vec3 cardN", the way the card looks; lit is card(colour,open))}
 */
export function repaint(m,more={}){
  if(m.userData.painted)return m
  m.userData.painted=true
  // Whatever the material did to its shader before (wind, waves, lettering) still happens, first.
  const own=more.uniforms||{},before=Object.hasOwn(m,'onBeforeCompile')?m.onBeforeCompile:null,name=Object.hasOwn(m,'customProgramCacheKey')?m.customProgramCacheKey():''
  m.onBeforeCompile=(s,r)=>{
    before?.(s,r)
    Object.assign(s.uniforms,airUniforms(),own)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPW;uniform float uClock;\n'+(more.cards?LIGHT+CARDS:'')+(more.vertPars||''))
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(more.normal||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(more.vert||''))
      .replace('#include <project_vertex>','#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvPW=(modelMatrix*q).xyz;}'+(more.cards?CORNER:''))
    let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPW;\n'+PAINT+SUNREADER+(more.cards?CARDS+CARDLIGHT:'')+(more.fragPars||''))
    for(const part of ['lights_lambert_fragment','lights_fragment_begin','lights_fragment_maps','lights_fragment_end','aomap_fragment'])f=f.replace('#include <'+part+'>','')
    f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+(more.albedo||''))
      .replace(/vec3 outgoingLight = [^;]+;/,SUNSHADOW+'\nvec3 toEye=normalize(cameraPosition-vPW);vec3 c='+(more.lit||'painted(diffuseColor.rgb,vPW,inverseTransformDirection(normal,viewMatrix),toEye,sunShade)')+';\n'+(more.light||'')+'\nvec3 outgoingLight=c+totalEmissiveRadiance;')
      .replace('#include <fog_fragment>',(more.cards?'gl_FragColor.rgb=gl_FragColor.rgb*(1.-vAir.a)+vAir.rgb;':'gl_FragColor.rgb=haze(gl_FragColor.rgb,vPW);')+(more.bare?'if(gl_FragColor.a>.97)gl_FragColor.a=2.;':''))
    s.fragmentShader=f
  }
  m.customProgramCacheKey=()=>'paint '+(more.key||'')+name;return m
}
export const paint=({more,...opts}={})=>repaint(new T.MeshLambertMaterial(opts),more)
