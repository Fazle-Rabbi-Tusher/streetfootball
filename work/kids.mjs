// The players: kids of the neighbourhood, those of cast.mjs. kid-kit.mjs models their bodies and clothes, head.mjs their heads, and stature.mjs gives
// everybody a build of his or her own. Here the body is tied to the rig and painted, and the head is put on it.
//
// One skin over 15 joints: every corner follows up to four of them through dual quaternions, so knees, elbows and hips
// keep their volume however far they bend. The light is that of the head (FIGURE), so that arms and face are one skin.
import * as T from 'three'
import {NP,P} from './engine/doll/skeleton.mjs'
import {SIZE} from './engine/config.mjs'
import {whois} from './cast.mjs'
import {Stature} from './stature.mjs'
import {PAINT,airUniforms,paint} from './paint.mjs'
import {makeHead,FIGURE} from './head.mjs'
import {Mesher,shirt,shorts,arms,legs,waistcloth,orna,print,smooth} from './kid-kit.mjs'

// ---- What the teams wear: green, red, and the two goalkeepers. Three kinds of shorts and socks belong to a team, and everybody has a favourite. ----
const CREAM='#e6d8b8',GREEN='#0b7a53',DEEP='#075039',RED='#d3222a'
const KITS=[
  {shirt:{base:GREEN,trim:CREAM,band:CREAM,print:CREAM,edge:'#053a29'},shorts:[{base:CREAM,side:GREEN},{base:DEEP,band:CREAM},{base:CREAM,band:GREEN}],
    socks:[{base:CREAM,band:GREEN},{base:GREEN,band:CREAM,ring:CREAM},{base:'#f6ead0'}],scarf:['#0a6245',CREAM]},
  {shirt:{base:RED,trim:CREAM,band:CREAM,print:CREAM,edge:'#6d0d17'},shorts:[{base:'#3b3f57',side:CREAM},{base:CREAM,side:RED},{base:'#5b1622',band:CREAM}],
    socks:[{base:CREAM,band:RED},{base:RED,band:CREAM,ring:CREAM},{base:'#f6ead0'}],scarf:['#a01722',CREAM]},
  {shirt:{base:'#f5b81c',trim:'#12355f',band:'#12355f',print:'#12355f',edge:'#ffe9a8'},shorts:[{base:'#12355f',side:'#f5b81c',long:true}],
    socks:[{base:'#f5b81c',band:'#12355f'}],gloves:{palm:'#f7f0de',back:'#e2462f',cuff:'#12355f'},scarf:['#12355f','#f5b81c']},
  {shirt:{base:'#7a45b8',trim:'#ffd23e',band:'#ffd23e',print:'#ffd23e',edge:'#41206b',sleeve:'#8f5bcb'},shorts:[{base:'#2b2140',side:'#ffd23e'}],
    socks:[{base:'#7a45b8',band:'#ffd23e'}],gloves:{palm:'#fff4dc',back:'#1fa39a',cuff:'#ffd23e'},scarf:['#41206b','#ffd23e']}
]
// Everything there is to know about somebody who plays for a team: himself or herself, and the clothes.
function dressed(who){
  const me=whois(who.name),k=KITS[who.keeper?2+who.team:who.team],[girth,limb,belly]=me.round,own=list=>list[me[list===k.shorts?'shorts':'socks']%list.length]
  return {...me,girth,limb,belly,keeper:who.keeper,full:who.keeper,shirt:{...k.shirt,vee:me.shirt==='vee',style:me.shirt},shorts:own(k.shorts),socks:own(k.socks),gloves:k.gloves,scarf:me.scarf&&k.scarf}
}

// ---- The skin over the bones ----
const BEND=`
attribute vec4 boneI,boneW,extra;uniform vec4 uQ[${NP}],uD[${NP}];uniform vec3 uCloth;uniform vec4 uFlap;uniform vec2 uShrug,uHips;
vec4 bR,bD;
void bones(){
  vec4 n=boneI*255.+.5,q=uQ[int(n.x)];bR=q*boneW.x;bD=uD[int(n.x)]*boneW.x;
  for(int i=1;i<4;i++){float w=i==1?boneW.y:i==2?boneW.z:boneW.w;if(w<=0.)break;int b=int(i==1?n.y:i==2?n.z:n.w);if(dot(uQ[b],q)<0.)w=-w;bR+=uQ[b]*w;bD+=uD[b]*w;}
  float l=1./length(bR);bR*=l;bD*=l;
}
vec3 bent(vec3 v){return v+2.*cross(bR.xyz,cross(bR.xyz,v)+bR.w*v)+2.*(bR.w*bD.xyz-bD.w*bR.xyz+cross(bR.xyz,bD.xyz));}
vec3 turned(vec3 n){return n+2.*cross(bR.xyz,cross(bR.xyz,n)+bR.w*n);}
// Legs and seat push the shirt before them: what of it would be inside the shorts lies on them instead. uHips: how high the hips are, his girth.
vec3 draped(vec3 o,vec3 p){
  for(int k=0;k<3;k++){
    int b=k==0?0:k*3+6;vec4 r=uQ[b],d=uD[b];vec3 t=2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz)),v=o-t;v=(v+2.*cross(r.xyz,cross(r.xyz,v)-r.w*v))/${SIZE.toFixed(4)};
    float y=v.y-uHips.x;vec2 c=k==0?vec2(0.,-.005):vec2(k==1?.084:-.084,-.003),a=k==0?vec2(.134,.104)*uHips.y+.013:mix(mix(vec2(.030,.035),vec2(.083,.098*uHips.y),smoothstep(.05,-.10,y)),vec2(.090,.102),smoothstep(-.11,-.23,y))+.013,q=(v.xz-c)/a;float l=length(q);
    if(l>=1.||y>(k==0?.10:.05)||k==0&&y<-.10)continue;
    q+=normalize(q+.5*normalize(p.xz-c)+1e-4)*(1.-l);q/=min(1.,max(length(q),.01));v.xz=c+q*a;v*=${SIZE.toFixed(4)};o=v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v)+t;
  }
  return o;
}
vec3 fleshed(vec3 p){
  vec3 o=bent(p*${SIZE.toFixed(4)});float s=extra.y;
  // A raised arm lifts the shoulder of the shirt with it.
  if(extra.x>2.5&&extra.x<3.5){float k=p.x>0.?uShrug.x:uShrug.y;o+=turned(vec3(0.,k*.045,0.))*smoothstep(.03,.12,abs(p.x))*smoothstep(1.0,1.12,p.y);}
  // Loose cloth lags behind and flutters in the wind of a run.
  if(s>0.)o+=uCloth*s+uFlap.w*s*vec3(sin(uFlap.x*23.+p.y*31.+p.x*17.),.4*sin(uFlap.x*29.+p.z*37.),sin(uFlap.x*19.+p.y*27.+p.z*21.))*.012;
  if(extra.x>2.9&&extra.x<3.1&&p.y<uHips.x+.10)o=draped(o,p);
  return o;
}`
const LOOK=`
varying vec3 vL;varying vec4 vX;uniform sampler2D tPrint;uniform vec3 uPrint,uEdge,uStripe,uChecks;uniform vec3 uBands[4],uGlove[2];uniform vec4 uMarks;float what,force,brush;
// One stroke of the pen along a bow from a to b; it swells in the middle and runs out at both ends.
float pen(vec2 p,vec2 a,vec2 b,float bow,float wide){
  vec2 d=b-a;float l=length(d);d/=l;p-=a;vec2 q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x)));float t=clamp(q.x/l,0.,1.),k=4.*t*(1.-t);
  float w=wide*k,o=abs(q.y-bow*k)+max(0.,max(-q.x,q.x-l)),e=max(fwidth(o),1e-4);return (1.-smoothstep(w-e*.5,w+e*.5,o))*step(.02,k)*clamp(wide*2.6/e,0.,1.);
}
// The few folds that a hand would draw: from the armpits, over the waist, across the shorts and at the elbow and knee.
float folds(vec3 p,float kind){
  float s=sign(p.x),x=abs(p.x),b=step(p.z,0.),k=0.;vec2 q=vec2(x,p.y);
  if(kind>2.5){
    k=max(pen(q,vec2(.148,1.045),vec2(.082+.02*b,.985),.008,.0034),pen(q,vec2(.156,1.0),vec2(.112,.93+.01*s),-.007,.003));
    k=max(k,pen(vec2(p.x,p.y),vec2(-.15,.845),vec2(-.055,.815+.02*b),-.009,.003));k=max(k,pen(vec2(p.x,p.y),vec2(.152,.815),vec2(.075,.79),.008,.0032));
    k=max(k,pen(vec2(p.x,p.y),vec2(.06,.755),vec2(.075,.70),.006,.0028));k=max(k,pen(vec2(p.x,p.y),vec2(-.1,.77),vec2(-.092,.70),-.006,.0028));
  }else if(vX.x<2.05&&p.y>.44&&p.y<.79&&x<.22){
    k=max(pen(q,vec2(.022,.715),vec2(.105,.675+.02*b),-.01,.0032),pen(q,vec2(.028,.675),vec2(.085,.625),-.008,.003));k=max(k,pen(q,vec2(.125,.56),vec2(.118,.485),.006,.0028));
  }else if(vX.x>2.15&&vX.x<2.25){float a=atan(p.x-s*.16,p.z);k=max(pen(vec2(a*.06,p.y),vec2(-.05,1.075),vec2(.03,1.05),.007,.003),pen(vec2(a*.06,p.y),vec2(-.13,1.04),vec2(-.07,1.0),.005,.0028));}
  return k;
}
void dress(inout vec3 c){
  float kind=floor(vX.x+.5);vec3 p=vL;float ang=atan(p.x,p.z);
  // Strokes of the brush that sit still on the body.
  brush=texture2D(tBrush,vec2(p.y*1.3+p.x*.4,ang*.31+p.z*.7)).r-.5;what=kind<.5?1.:0.;force=smoothstep(.9,.72,vX.z);
  if(kind<.5){
    // Blood under the skin at the knees, the elbows and the knuckles.
    float red=smoothstep(.05,.0,abs(p.y-.415))*smoothstep(.02,.06,p.z)*.55+smoothstep(.04,0.,abs(p.y-.895))*smoothstep(-.02,-.05,p.z)*.5+smoothstep(.645,.6,p.y)*step(.12,abs(p.x))*.5;
    c*=mix(vec3(1.),vec3(1.1,.78,.72),red*.5);
  }else if(kind<3.5){
    // The second colour: a stripe down the shorts and round their hem, rings on the socks, the end of a sleeve.
    if(kind<2.5){
      float d=-1.;int i=int((vX.x-2.)*10.+.5);
      if(i==0)d=max(uMarks.y-p.y,uMarks.x*step(.1,abs(p.x))*.018-.005-abs(p.z+.003));
      else if(i==1)d=max(p.y-.282,uMarks.z*.016-.005-abs(p.y-.25));
      else d=1.0-p.y;
      if(i<4&&(i>0||p.y<.79))c=mix(c,uBands[i],smoothstep(-.0012,.0012,d));
    }else{
      vec2 u=vec2(p.x/.32+.5,(p.y-.785)/.32);bool front=p.z>0.;if(!front)u.x=1.-u.x;
      if(all(greaterThan(u,vec2(.01)))&&all(lessThan(u,vec2(.99)))){
        vec3 k=texture2D(tPrint,vec2(u.x*.5+(front?0.:.5),u.y)).rgb*smoothstep(.005,.03,abs(p.z));
        c=mix(c,uStripe,k.b);c=mix(c,uEdge,smoothstep(.3,.6,k.g)*(1.-smoothstep(.4,.6,k.r)));c=mix(c,uPrint,smoothstep(.4,.6,k.r));
      }
    }
    // Flat colour, with only a breath of the brush in it, and the pen over it.
    c*=1.+.05*brush;c=mix(c,c*vec3(.2,.17,.2)+vec3(.012,.006,.004),.85*folds(p,kind));
  }else if(kind<5.5){
    vec2 u=vec2(ang*.15,p.y)/.0155,f=abs(fract(u)-.5),a=fwidth(u)*.75+1e-4;float far=smoothstep(1.2,.3,max(a.x,a.y));
    vec2 l=1.-smoothstep(vec2(.13)-a,vec2(.13)+a,f);c=mix(c,uChecks,mix(.38,max(l.x,l.y)*.72+.28*l.x*l.y,far));
  }else{
    // The toe of a shoe; the palm and the cuff of a glove.
    if(vX.x>6.15){c=mix(uGlove[0],c,smoothstep(-.001,.001,abs(p.x)-.158));c=mix(c,uGlove[1],smoothstep(-.001,.001,p.y-.697));}
    else if(vX.x>6.05)c=mix(c,uBands[3],smoothstep(-.001,.001,p.z-.098));
    c*=1.+.06*brush;}
}
${FIGURE}`

const v3=()=>new T.Vector3(),v4=(...a)=>new T.Vector4(...a),of=c=>new T.Color(c),V=v3(),Q=new T.Quaternion()
// Cloth is a weight on a spring: it lags behind the body and swings back.
class Swing{
  constructor(stiff,damp,most){Object.assign(this,{stiff,damp,most,at:v3(),speed:v3(),last:v3(),was:v3(),fresh:true})}
  step(x,y,z,dt){
    if(!(dt>1e-5))return
    const {at,speed:v,last,was}=this,vx=(x-last.x)/dt,vy=(y-last.y)/dt,vz=(z-last.z)/dt,jump=this.fresh||vx*vx+vy*vy+vz*vz>400,n=Math.ceil(dt/.012),h=dt/n
    if(jump){at.set(0,0,0);v.set(0,0,0);was.set(0,0,0)}else{
      const lim=a=>Math.max(-60,Math.min(60,a)),ax=-lim((vx-was.x)/dt)*.5-vx*2.4,ay=-lim((vy-was.y)/dt)*.4-vy*1.6,az=-lim((vz-was.z)/dt)*.5-vz*2.4
      for(let i=0;i<n;i++){v.x+=(ax-at.x*this.stiff-v.x*this.damp)*h;v.y+=(ay-at.y*this.stiff-v.y*this.damp)*h;v.z+=(az-at.z*this.stiff-v.z*this.damp)*h;at.addScaledVector(v,h)}
      const l=at.length();if(l>this.most)at.multiplyScalar(this.most/l);was.set(vx,vy,vz)
    }
    last.set(x,y,z);this.fresh=false
  }
}
/** The whole body of somebody (see dressed), without the head. fine: how close its corners lie. */
export function model(c,fine,build){const m=new Mesher(fine);shirt(m,c);shorts(m,c);arms(m,c);legs(m,c);if(c.waist)waistcloth(m,c);if(c.orna)orna(m,c);return m.fit(build)}
export class Kid{
  constructor(who){
    const c=dressed(who),build=this.build=new Stature(c.build),{geo,parts}=Mesher.join([model(c,1,build),model(c,.4,build)]);this.rise=build.rise;this.size=new T.Vector3().setScalar(SIZE*build.head);this.tris=parts.map(p=>p[1]/3)
    this.q=Float32Array.from({length:NP*4},(_,i)=>i%4===3?1:0);this.d=new Float32Array(NP*4);this.cloth=new Swing(150,12,.075);this.t=Math.random()*9;this.wind=0;this.flap=v4();this.shrug=new T.Vector2()
    const shape={uQ:{value:this.q},uD:{value:this.d},uCloth:{value:this.cloth.at},uFlap:{value:this.flap},uShrug:{value:this.shrug},uHips:{value:new T.Vector2(build.hip,c.girth)}},k=c.shirt,S=c.shorts
    const look={...shape,tPrint:{value:this.print=print(c,who)},uPrint:{value:of(k.print)},uEdge:{value:of(k.edge)},uStripe:{value:of(k.trim)},uChecks:{value:of(c.gamcha?.[1]||'#fff')},uBands:{value:[S.side||S.band||S.base,c.socks?.band||'#fff',k.band,c.boot?.toe||c.boot?.base||'#fff'].map(of)},uGlove:{value:[c.gloves?.palm||'#fff',c.gloves?.cuff||'#fff'].map(of)},uMarks:{value:v4(S.side?1:0,S.band?(S.long?.46:.495):-1,c.socks?.ring?1:0,0)}}
    this.material=paint({vertexColors:true,more:{key:'kid',uniforms:look,vertPars:BEND+'attribute vec3 base;varying vec3 vL;varying vec4 vX;',normal:'bones();objectNormal=turned(objectNormal);',vert:'vL=base;vX=extra;transformed=fleshed(position);',fragPars:LOOK,albedo:'dress(diffuseColor.rgb);',lit:'figure(diffuseColor.rgb,vPW,inverseTransformDirection(normal,viewMatrix),toEye,sunShade,what,force,brush)'}})
    const mesh=new T.Mesh(geo,this.material);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
    const shade=this.shade=mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});shade.onBeforeCompile=s=>{Object.assign(s.uniforms,shape);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+BEND).replace('#include <begin_vertex>','bones();vec3 transformed=fleshed(position);')};shade.customProgramCacheKey=()=>'kid shade'
    // The drawn outline, the same as round the head: the figure once more, a little fatter and inside out.
    const rim=new T.BufferGeometry();rim.attributes=geo.attributes;rim.index=geo.index
    const ink=new T.Mesh(rim,new T.ShaderMaterial({side:T.BackSide,uniforms:{...airUniforms(),...shape},vertexShader:BEND+`attribute vec3 color;varying vec3 vC,vP;
      void main(){bones();vec3 p=fleshed(position),n=turned(normal);float l=length(p-cameraPosition),tall=projectionMatrix[1][1]/l,px=mix(.85,2.,smoothstep(.12,1.1,tall));
      p+=n*px/(360.*tall);vP=p;vC=color;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position.z+=.0006*gl_Position.w/l;}`,
      fragmentShader:PAINT+'varying vec3 vC,vP;void main(){gl_FragColor=vec4(haze(mix(vec3(.022,.009,.014),vC*vC*.30,.5),vP),1.);}'}))
    ink.frustumCulled=false;mesh.add(ink)
    // All bodies, then all outlines, then the heads: the graphics chip changes its shader four times instead of thirty.
    mesh.renderOrder=1;ink.renderOrder=2
    const [fine,plain]=parts,at=this.at=v3(),pick=(g,r,cam)=>{const p=1.56*SIZE/Math.max(.1,cam.position.distanceTo(at))*cam.projectionMatrix.elements[5]*.5*r.domElement.height>400?fine:plain;g.setDrawRange(p[0],p[1])}
    mesh.onBeforeRender=(r,s,cam)=>pick(geo,r,cam);ink.onBeforeRender=(r,s,cam)=>pick(rim,r,cam);mesh.onBeforeShadow=()=>geo.setDrawRange(plain[0],plain[1])
    this.head=makeHead(c);this.mesh=new T.Group();this.mesh.add(mesh,this.head.mesh);this.free=()=>{geo.dispose();rim.dispose();ink.material.dispose()}
  }
  /** Follows the finished rig of an actor. ball: {x,y,z}, what his hands and feet may be busy with. */
  update(rig,dt,ball){
    const {p,q}=this.build.fit(rig,ball),REST=this.build.rest
    for(let i=0;i<NP;i++){
      const x=q[i*4],y=q[i*4+1],z=q[i*4+2],w=q[i*4+3],[a,b,c]=REST[i],X=a*SIZE,Y=b*SIZE,Z=c*SIZE,tx=2*(y*Z-z*Y),ty=2*(z*X-x*Z),tz=2*(x*Y-y*X)
      const px=p[i*3]-(X+w*tx+y*tz-z*ty),py=p[i*3+1]-(Y+w*ty+z*tx-x*tz),pz=p[i*3+2]-(Z+w*tz+x*ty-y*tx)
      const j=i*4,Q=this.q,D=this.d;Q[j]=x;Q[j+1]=y;Q[j+2]=z;Q[j+3]=w;D[j]=.5*(px*w+py*z-pz*y);D[j+1]=.5*(py*w+pz*x-px*z);D[j+2]=.5*(pz*w+px*y-py*x);D[j+3]=-.5*(px*x+py*y+pz*z)
    }
    // How far each upper arm points up, seen from the chest.
    const up=(i,k)=>{const x=q[i*4],y=q[i*4+1],z=q[i*4+2],w=q[i*4+3];return k===0?2*(x*y-w*z):k===1?1-2*(x*x+z*z):2*(y*z+w*x)},lift=i=>{const a=-(up(i,0)*up(P.chest,0)+up(i,1)*up(P.chest,1)+up(i,2)*up(P.chest,2));return smooth(-.25,.95,a)}
    this.shrug.set(lift(P.uaL),lift(P.uaR))
    const h=P.head*3,j=P.head*4;this.head.mesh.matrix.compose(V.set(p[h],p[h+1],p[h+2]),Q.set(q[j],q[j+1],q[j+2],q[j+3]),this.size);this.head.mesh.matrixWorldNeedsUpdate=true
    // Long hair falls straight down, but not through the back: there it slides along it.
    const c0=P.chest*4,X=q[c0],Y=q[c0+1],Z=q[c0+2],W=q[c0+3],bx=-2*(X*Z+W*Y),by=-2*(Y*Z-W*X),bz=-(1-2*(X*X+Y*Y)),k=Math.max(0,.10+by),fall=this.head.hang.set(bx*k,-1+by*k,bz*k).normalize()
    // Face down his back is level and shows it no way: from the head, which is higher, it falls towards the hips and comes to lie there.
    if(by>.5){
      const c=P.chest*3,ax=p[0]-p[c],ay=p[1]-p[c+1],az=p[2]-p[c+2],l=Math.hypot(ax,ay,az)||1,w=smooth(.5,.9,by)*(1-smooth(-.05,.25,ay/l))
      if(w>0)fall.lerp(V.set(ax/l*.92,-.40,az/l*.92),w).normalize()
    }
    this.at.set(p[0],p[1],p[2]);const c=P.chest*3,was=this.cloth.last,v=dt>1e-5&&!this.cloth.fresh?Math.min(9,Math.hypot(p[c]-was.x,p[c+2]-was.z)/dt):0
    this.wind+=(v/6-this.wind)*(1-Math.exp(-dt*7));this.t+=dt;this.flap.set(this.t,0,0,.12+this.wind)
    this.cloth.step(p[c],p[c+1],p[c+2],dt)
  }
  /** It is somewhere else all at once: nothing of the last picture swings on. */
  still(){this.cloth.fresh=true;this.head.reset()}
  /** mood: one of FACES in head.mjs. x, y: where he looks, -1 to 1 (+x is his left). */
  express(mood,dt,x=0,y=0){this.head.express(mood,dt,x,y)}
  // The hour comes to the body with the light of the pitch.
  night(k){this.head.night(k)}
  dispose(){this.head.dispose();this.free();this.material.dispose();this.shade.dispose();this.print.dispose()}
}
