// The heads of the kids: skull, face, ears and neck here, the hair and what is worn on it in hair.mjs.
// A head is a mesh of its own in the frame of the head joint (chin y .04, crown .35, face to +z), so the body only has to
// put it there. The face is drawn by the shader out of curves: its moods are sets of numbers that run over into each
// other, and the lines stay sharp however close the camera comes.
// FIGURE is the light on people: one light, one shade, a drawn edge between them. Bodies and spectators use it too.
import * as T from 'three'
import {PAINT,air,airUniforms,paint} from './paint.mjs'
import {hair} from './hair.mjs'

export const HY=.195 // the middle of the head above its joint
const {PI,sin,cos,abs,min,max,exp,sign,hypot,round,floor}=Math
export const smooth=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
// What a surface is; the shader paints each in its own way. HARD: glasses and the like.
export const SKIN=0,FACE=1,CLOTH=2,HAIR=3,CHECKS=4,HARD=5

// ---- The shape of a head and the drawing of a face, where somebody in cast.mjs says nothing else (what the words mean is written there)
const FACE_OF={wide:1,jaw:1,cheek:1,nose:1,ear:1,long:1,chin:1,eye:[1,0,.0042,0],apart:0,iris:'#46260f',lip:.5,lash:0}

// ---- Building
export class Form{
  /** fine: 1 for close-ups, less for the copy that is drawn from afar and into the shadows. */
  constructor(fine=1){this.fine=fine;this.pos=[];this.nor=[];this.col=[];this.ex=[];this.lk=[];this.idx=[];this.c=new T.Color();this.v=new T.Vector3()}
  n(k,least=3){return max(least,round(k*this.fine))}
  /**
   * Rows of points become a smooth skin. Options may be values or functions of (x,y,z,t,u); t runs over the rows, u along them.
   * kind, col, sway: how loose it hangs, shade: 1 lies always in the shade, lock: [across, number+along] for hair, nor(n,x,y,z,t,u): bends the normal.
   */
  skin(rows,{kind=SKIN,col='#fff',sway=0,shade=0,lock,nor,ring=true}={}){
    const R=rows.length,W=rows[0].length,base=this.pos.length/3,p=[],n=new Float32Array(R*W*3),of=(f,...a)=>typeof f==='function'?f(...a):f,{c,v}=this
    for(const r of rows)for(const q of r)p.push(q[0],q[1],q[2])
    const face=(a,b,d)=>{
      a*=3;b*=3;d*=3;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[a],vy=p[d+1]-p[a+1],vz=p[d+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
      if(x*x+y*y+z*z<1e-18)return
      for(const i of [a,b,d]){n[i]+=x;n[i+1]+=y;n[i+2]+=z}this.idx.push(base+a/3,base+b/3,base+d/3)
    }
    for(let r=0;r<R-1;r++)for(let k=0;k<W-1;k++){const a=r*W+k;face(a,a+1,a+W+1);face(a,a+W+1,a+W)}
    const join=l=>{let x=0,y=0,z=0;for(const i of l){x+=n[i*3];y+=n[i*3+1];z+=n[i*3+2]}for(const i of l){n[i*3]=x;n[i*3+1]=y;n[i*3+2]=z}}
    if(ring)for(let r=0;r<R;r++)join([r*W,r*W+W-1])
    for(const r of [0,R-1]){const a=rows[r],b=a[W>>1];if(hypot(a[0][0]-b[0],a[0][1]-b[1],a[0][2]-b[2])<1e-5)join(a.map((_,k)=>r*W+k))}
    for(let r=0;r<R;r++)for(let k=0;k<W;k++){
      const i=(r*W+k)*3,x=p[i],y=p[i+1],z=p[i+2],t=r/(R-1),u=k/(W-1);v.set(n[i],n[i+1],n[i+2]).normalize();if(nor)nor(v,x,y,z,t,u);v.normalize()
      this.pos.push(x,y,z);this.nor.push(v.x,v.y,v.z);c.set(of(col,x,y,z,t,u));this.col.push(c.r,c.g,c.b)
      this.ex.push(kind,of(sway,x,y,z,t,u),of(shade,x,y,z,t,u));const l=lock?lock(t,u):null;this.lk.push(l?l[0]:0,l?l[1]:0)
    }
    return this
  }
  /** A round lump. turn: [about x, y, z]. */
  lump(x,y,z,rx,ry,rz,{rows=7,seg=12,turn,...o}={}){
    const N=this.n(rows),S=this.n(seg,5),e=turn&&new T.Euler(turn[0],turn[1]||0,turn[2]||0,'YXZ'),list=[],v=new T.Vector3()
    for(let i=0;i<=N;i++){
      const a=-PI/2+PI*i/N,k=i%N?cos(a):0,row=[]
      for(let j=0;j<=S;j++){const b=j%S/S*PI*2;v.set(sin(b)*k*rx,sin(a)*ry,cos(b)*k*rz);if(e)v.applyEuler(e);row.push([x+v.x,y+v.y,z+v.z])}
      list.push(row)
    }return this.skin(list,o)
  }
  /** A tube through points [x,y,z]; sides[i] is the direction of its width there. */
  tube(pts,sides,width,thick,{seg=6,...o}={}){
    const S=this.n(seg,4),N=pts.length,list=[],t=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
    for(let i=0;i<N;i++){
      const q=pts[i],l=pts[max(0,i-1)],m=pts[min(N-1,i+1)],k=i/(N-1),w=width(k),h=thick(k),row=[];t.set(m[0]-l[0],m[1]-l[1],m[2]-l[2]).normalize()
      a.set(...sides[min(i,sides.length-1)]);a.addScaledVector(t,-a.dot(t)).normalize();b.crossVectors(t,a)
      for(let j=0;j<=S;j++){const g=j%S/S*PI*2,x=cos(g)*w,y=sin(g)*h;row.push([q[0]+a.x*x+b.x*y,q[1]+a.y*x+b.y*y,q[2]+a.z*x+b.z*y])}
      list.push(row)
    }return this.skin(list,o)
  }
}

// ---- The skull. [height over the middle, half width, front, back]: from the crown down to the chin, then in under the jaw.
const RINGS=[[.155,0,-.012,-.012],[.149,.036,.026,-.056],[.136,.062,.053,-.085],[.115,.086,.079,-.108],[.088,.1025,.0975,-.124],[.056,.1115,.1085,-.133],[.024,.1145,.1125,-.136],[-.004,.1135,.1115,-.133],[-.030,.1105,.1095,-.125],[-.054,.1065,.1095,-.110],[-.076,.1015,.1095,-.088],[-.094,.0935,.1085,-.060],[-.110,.0830,.1060,-.034],[-.124,.0690,.1020,-.010],[-.135,.0530,.0945,.010],[-.1425,.0360,.0830,.025],[-.1465,.0185,.0680,.039],[-.147,0,.0550,.055]]
const STEPS=[2,2,2,2,2,3,3,3,3,3,3,3,2,2,1,1,1]
// Along the middle of the face: brow, bridge, nose, lip, chin. [height, out]
const NOSE=[[.04,0],[.012,-.001],[-.014,-.0035],[-.030,.003],[-.046,.0105],[-.058,.0168],[-.0645,.0178],[-.071,.0115],[-.0755,.002],[-.081,0]]
const LIPS=[[-.076,0],[-.0855,.0036],[-.094,.0004],[-.1015,.003],[-.1115,-.003],[-.122,.0008],[-.1305,.0042],[-.140,.0015],[-.146,0]]
const along=(list,y)=>{if(y>=list[0][0]||y<=list.at(-1)[0])return 0;let i=0;while(y<list[i+1][0])i++;return mix(list[i][1],list[i+1][1],smooth(list[i][0],list[i+1][0],y)*.5+(list[i][0]-y)/(list[i][0]-list[i+1][0])*.5)}
function skull(f,h){
  const rows=[],S=f.n(56,16),at=(i,k)=>RINGS[max(0,min(RINGS.length-1,i))][k]
  for(let i=0;i<RINGS.length-1;i++){
    const n=f.fine>.7?STEPS[i]:1
    for(let q=0;q<(i===RINGS.length-2?n+1:n);q++){
      const t=q/n,[y,X,F,B]=[0,1,2,3].map(k=>{const a=at(i-1,k),b=at(i,k),c=at(i+1,k),d=at(i+2,k);return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}),row=[]
      const jaw=smooth(-.03,-.14,y),half=max(0,X)*h.wide*(1-.12*jaw*(h.jaw-1)),mid=(F+B)/2,deep=(F-B)/2
      for(let j=0;j<=S;j++){
        // More of the columns lie on the face than on the back of the head.
        const u=1-j%S/S*2,a=PI*(u*.5+.5*u*u*u),s=sin(a),c=cos(a);let x=half*s,z=mid+deep*(c>0?c**.82:c)
        const ax=abs(x);
        if(c>0){
          const wn=mix(.0095,.0136,smooth(-.03,-.066,y))*h.nose;z+=along(NOSE,y)*exp(-((x/wn)**2))+along(LIPS,y)*(y<-.116?h.chin:1)*exp(-((x/.021)**2))
          z-=.0045*exp(-(((ax-.043)/.021)**2)-((y+.012)/.0135)**2)
          const g=h.cheek*exp(-(((ax-.066)/.03)**2)-((y+.056)/.032)**2);x+=sign(x)*.0052*g;z+=.0045*g
        }
        row.push([x,HY+y,z])
      }rows.push(row)
    }
  }
  // Small bumps do not break up the edge of the shade: the light sees a rounder face than there is, except at the nose.
  const nor=(v,x,y,z)=>{const n=exp(-((x/.02)**2)-((y-HY+.058)/.024)**2);v.lerp(new T.Vector3(x/.0131,(y-HY)/.024,(z+.012)/.0155).normalize(),.72*(1-n))}
  f.skin(rows,{kind:FACE,col:h.skin,nor,shade:(x,y,z)=>smooth(-.134,-.144,y-HY)*smooth(.1,.075,z)})
  for(const s of [1,-1]){
    const e=h.ear,x=s*(.1115*h.wide),y=HY-.026;
    f.lump(x+s*.0045,y,-.012,.0085*e,.032*e,.021*e,{rows:9,seg:14,turn:[-.2,s*.38,-s*.12],col:h.skin})
    f.lump(x+s*.0105*e,y+.002,-.0075,.0052*e,.021*e,.0118*e,{rows:6,seg:9,turn:[-.2,s*.42,-s*.12],col:h.skin,shade:1})
  }
  if(h.studs)for(const s of [1,-1])f.lump(s*(.1115*h.wide+.0075),HY-.026-.027*h.ear,-.004,.0048,.0048,.0048,{rows:4,seg:7,kind:HARD,col:h.studs})
  // The neck. Under the jaw it is always in the shade.
  const N=[[-.1,.051,.047,-.014],[-.05,.0465,.0445,-.013],[-.005,.0445,.0435,-.012],[.035,.0445,.0455,-.01],[.075,.048,.052,-.008],[.105,.05,.055,-.006]],M=f.n(22,9)
  f.skin(N.toReversed().map(([y,X,Z,z])=>Array.from({length:M+1},(_,j)=>{const a=PI-j%M/M*PI*2;return [sin(a)*X,y,z+cos(a)*Z]})),{col:h.skin,shade:(x,y,z)=>smooth(-.03,.012,y-z*.25)})
}

/** Round glasses: two rings a little in front of the face, the bridge over the nose and the bows to the ears. */
function glasses(f,h){
  const N=f.n(22,10),o={seg:5,kind:HARD,col:h.glasses},at=.0462+h.apart,z=x=>.1215-.0215*smooth(.012,.08,x)
  for(const s of [1,-1]){
    const p=[],d=[];for(let i=0;i<=N;i++){const g=i/N*PI*2,x=at+cos(g)*.0318;p.push([s*x,HY-.0150+sin(g)*.0285,z(x)]);d.push([cos(g)*s,sin(g),0])}
    f.tube(p,d,()=>.0026,()=>.0034,o)
    const side=.1115*h.wide+.004;f.tube([[s*(at+.031),HY-.010,z(at+.031)],[s*mix(at+.034,side,.62),HY-.0085,.077],[s*side*.985,HY-.007,.042],[s*(side+.003),HY-.005,.004],[s*(side+.004),HY-.012,-.022]],[[0,1,0]],()=>.0030,()=>.0022,o)
  }
  f.tube([-1,-.5,0,.5,1].map(k=>[k*(at-.0305),HY-.0105+.0045*(1-k*k),z(.012)+.0035*(1-k*k)]),[[0,1,0]],()=>.0027,()=>.0026,o)
}

// ---- The light on people
/** figure(albedo, place, normal, to the eye, shadow, what: 0 cloth .5 hair 1 skin, forced shade, brush): GLSL, needs PAINT. */
export const FIGURE=`
float nl0(vec3 n){return dot(n,uSunDir)-.05;}
vec3 figure(vec3 alb,vec3 wp,vec3 n,vec3 v,float sh,float what,float force,float br){
  float skin=smoothstep(.6,1.,what),hair=1.-abs(what-.5)*2.,edge=nl0(n)+br*mix(.12,.05,skin),open=min(mix(sh,1.,.75*skin),canopy(wp)),form=smoothstep(-.014,.014,edge)*(1.-smoothstep(.44,.56,force+br*.1)),nl=dot(n,uSunDir);
  alb*=mix(vec3(1.),vec3(1.02,.90,1.12),skin*(1.-uNight));
  vec3 sun=mix(uSun,vec3(dot(uSun,vec3(.34,.40,.26))),mix(.30,.62,skin)),full=mix(uGroundAmb,uSkyAmb,.72)*1.25+sun*.8,one=mix(mix(vec3(.42,.40,.50),vec3(.62,.56,.62),hair),vec3(.73,.655,.67),skin),two=one*mix(vec3(.60,.62,.74),vec3(.60,.58,.68),what);
  vec3 c=alb*full*mix(mix(two,one,form),mix(one,vec3(1.),form),open);
  // Where the light turns the corner its colour is strongest: a thin band, drawn along the edge.
  c+=alb*alb*sun*vec3(.26,.07,.04)*smoothstep(-.014,.014,edge)*(1.-smoothstep(.04,.10,edge))*open*(1.-force)*skin;
  // A line of sun along the lit side.
  float f=1.-max(dot(n,v),0.),side=smoothstep(.15,.5,nl)*open;c+=(alb*1.4+.08)*sun*.30*smoothstep(.70,.76,f+br*.06)*side*(1.-force)*(1.-.6*hair);
  c+=uRim*uNight*pow(f,3.)*(alb+.1)*1.4*smoothstep(-.4,.6,n.y);
  return c+lamplight(alb,wp,n,br)*1.15+alb*uNight*mix(vec3(.16,.17,.27),vec3(.30,.23,.27),what);
}`

// ---- The face
// [eyes open, lower lid up, closed: 1 smiling -1 squeezed, slant] [brow up, brow angry, brow arched, one-sided]
// [mouth width, open, smile, skew] [teeth, clenched, tongue, pupil] [blush, dizzy, tongue out, chin down]
const M=(...v)=>new Float32Array(v.flat())
export const FACES={
  calm:M([.84,.05,-.3,0],[0,.02,.25,0],[.029,0,.42,.1],[0,0,0,1],[.3,0,0,0]),
  focus:M([.74,.14,-.3,.06],[-.006,.3,.1,0],[.025,0,-.12,.5],[0,0,0,.97],[.28,0,0,0]),
  effort:M([.6,.24,-.4,.1],[-.008,.42,.05,.15],[.036,.4,-.1,.2],[0,1,0,.9],[.55,0,0,.25]),
  happy:M([0,0,1,0],[.008,-.1,.5,0],[.044,.8,.95,0],[1,0,.8,1],[.9,0,0,.6]),
  shout:M([1.08,0,-.4,.02],[.009,.12,.4,0],[.036,1,.18,0],[.9,0,.8,.88],[.5,0,0,1]),
  sad:M([.76,.06,-.6,-.12],[.003,-.45,.1,0],[.023,0,-.8,0],[0,0,0,1.05],[.22,0,0,0]),
  ouch:M([0,0,-1,.15],[-.008,.4,-.1,.2],[.036,.46,-.35,-.3],[0,1,0,1],[.6,0,0,.3]),
  proud:M([.62,.3,.6,0],[.010,-.04,.5,.4],[.034,0,.95,.45],[0,0,0,1],[.55,0,0,0]),
  cheeky:M([.84,.2,.9,.02],[.003,.05,.45,1],[.034,.14,.85,.7],[1,0,0,1.04],[.6,0,0,.1]),
  dizzy:M([.95,0,-.3,0],[.008,-.35,.2,.5],[.027,.5,-.2,.4],[.4,0,.6,1],[.45,1,0,.3])
}
FACES.smile=FACES.proud
const BINS=24
const DRAW=`
uniform vec4 uF[5],uEye,uMarks,uPlaster;uniform vec3 uIris,uBrow;uniform vec2 uGaze;uniform float uGap,uFuzz,uFreckles,uCut,uLip,uSunSide,uGlass;uniform vec4 uMore;uniform vec3 uTip;uniform float uFringe[${BINS}];
float over(float d,float a){return 1.-smoothstep(-a,a,d);}
float stick(vec2 p,vec2 a,vec2 b,float r,float R){vec2 d=b-a,q=p-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(r,R,t);}
float dots(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float locks(float x){float t=clamp((x+.12)/.24,0.,1.)*${(BINS-1).toFixed(1)};int i=int(t);return mix(uFringe[i],uFringe[min(i+1,${BINS-1})],fract(t));}
// p: in the frame of the head. Draws on "c"; "glow" lifts eyes and teeth out of the shade, "force" puts the brow in the shade of the hair.
void face(vec3 p,inout vec3 c,inout float glow,inout float force){
  // uMore: length of the lashes, how far the eyes stand apart, a brace, and how long the face is.
  vec2 q=vec2(atan(p.x,max(p.z+.004,.001))*.112,(p.y-${HY.toFixed(3)})/uMore.w);float s=q.x<0.?-1.:1.,a=clamp(length(vec2(length(dFdx(q)),length(dFdy(q))))*.6,1e-5,.004);
  if(p.z<.0)return;
  vec3 ink=c*vec3(.15,.085,.095);
  force=max(force,over(locks(q.x+.012*uSunSide)-.0135-q.y,max(a,.0008)));
  // Blood under the skin: cheeks, the tip of the nose, the lips.
  c*=mix(vec3(1.),vec3(1.10,.74,.68),(.16+.44*uF[4].x)*(1.-smoothstep(.006,.030,length((vec2(abs(q.x),q.y)-vec2(.064,-.052))*vec2(.85,1.2)))));
  c*=mix(vec3(1.),vec3(1.04,.84,.80),.6*(1.-smoothstep(.002,.013,length((q-vec2(0.,-.061))*vec2(.9,1.)))));
  c*=1.-.09*(1.-smoothstep(.012,.034,length((vec2(abs(q.x),q.y)-vec2(.043,-.010))*vec2(.9,1.25))));
  // Eyes. x runs outwards from the nose on both sides.
  float z=uEye.x,w=.0252*z,h=.0170*z,wink=uF[1].w>.7&&s<0.?1.:0.,open=mix(uF[0].x,.0,wink),low=uF[0].y;
  vec2 e=vec2(abs(q.x)-.0452-uMore.y,q.y+.0145);e.y-=(uF[0].w+uEye.y)*e.x;
  float u=e.x/w,k=sqrt(clamp(1.-u*u,0.,1.)),arch=h*(1.04*pow(k,.82)+.14*u),shutY=h*(-.36*k+.10*u),base=h*(-.80*pow(k,1.15)+.05*u);
  float top=mix(shutY,arch,open),bot=mix(base,mix(shutY,arch,.4),low),side=(abs(u)-1.)*w,d=max(max(e.y-top,bot-e.y),side),shut=1.-smoothstep(.05,.16,open);
  if(shut<1.){
    vec3 eye=vec3(.95,.92,.86);
    vec2 g=vec2(uGaze.x*s*.0082-.0008,uGaze.y*.0055+.0008),f=e-g;float r=.0140*uF[3].w*z,l=length(f*vec2(1.1,.94)),n=over(l-r,a);
    vec3 iris=mix(uIris*.42,uIris*2.2+vec3(.05,.02,0.),smoothstep(.3,-.9,f.y/r)*.85);iris=mix(iris,uIris*.2,smoothstep(r*.70,r*.92,l));iris=mix(iris,vec3(.010,.007,.012),over(l-r*.50,a));
    eye=mix(eye,iris,n);
    // Two lights in the eye, on the side of the sun in both.
    vec2 t=vec2(f.x*s,f.y);eye=mix(eye,vec3(1.3),over(length(t-vec2(.34*uSunSide,.36)*r)-r*.25,a));eye=mix(eye,vec3(1.),.7*over(length(t-vec2(-.38*uSunSide,-.42)*r)-r*.12,a));
    eye*=mix(1.,.62,over(top-e.y-.0052*z,max(a,.0009)));
    if(uF[4].y>.5){float m=length(e),sp=sin(m*900.-atan(e.y,e.x*s)-uClock*7.);eye=mix(vec3(.95,.92,.86),ink,smoothstep(.0,.5,sp)*over(m-.016*z,a));}
    float in1=over(d,a)*(1.-shut);c=mix(c,eye,in1);glow=max(glow,in1);
    // The upper lid is one thick stroke that runs out in a lash; the lower one is hardly there.
    float th=z*(.0016+(.0036+.0010*uMore.x)*smoothstep(-1.05,.25,u)),lash=max(max(e.y-top-th,top-.0008-e.y),(abs(u)-1.02)*w);
    lash=min(lash,stick(e,vec2(w*.86,mix(shutY,arch,open)+th*.45),vec2(w*(1.24+.13*uMore.x),h*(.30+.18*open+.16*uMore.x)),.0024*z,.0003));
    // Longer ones have a second stroke above the first.
    if(uMore.x>.1)lash=min(lash,stick(e,vec2(w*.66,h*(-.2+1.14*open)),vec2(w*(.84+.26*uMore.x),h*(.02+(1.08+.24*uMore.x)*open)),.0020*z,.0003));
    c=mix(c,ink,over(lash,a)*(1.-shut));glow*=1.-over(lash,a);
    c=mix(c,ink,.55*over(max(abs(e.y-bot+.0004)-.0007,max(-.25-u,u-.98)*w),a)*(1.-shut));
    c=mix(c,ink,.42*over(max(abs(e.y-top-th-.0048*z+u*u*.0016)-.0006,max(-.7-u,u-.96)*w),a)*step(.4,open)*(1.-shut));
  }
  if(shut>0.){
    float b=mix(uF[0].z,.9,wink),l,y;
    if(b<-.8)l=max(abs(abs(e.y)-(w*.55-e.x)*.42)-.0022*z,max(abs(e.x)-w*.72,-e.x-w*.72)); // squeezed shut
    else{y=mix(shutY,h*(1.0*k-.42),step(0.,b));l=max(abs(e.y-y)-.0026*z*(1.-.45*u*u),(abs(u)-1.)*w);
      if(uMore.x>.1){float o=step(0.,b);l=min(l,min(stick(e,vec2(w*.90,mix(-.05,.02,o)*h),vec2(w*(1.06+.22*uMore.x),mix(-.42,.16,o)*h),.0021*z,.0003),stick(e,vec2(w*.66,mix(-.19,.33,o)*h),vec2(w*(.80+.20*uMore.x),mix(-.72,.60,o)*h),.0019*z,.0003)));}}
    c=mix(c,ink,over(l,a)*shut);
  }
  // Brows: thick at the nose, running out to the temple.
  float lone=uF[1].w*(s>0.?1.:-.4);vec2 b=vec2(abs(q.x)-.0455-uMore.y,q.y-.0225-uF[1].x-lone*.0065);
  b.y-=(b.x+.004)*(uF[1].y*(.8-lone*.4)+uEye.w);b.y+=(uF[1].z*9.+3.5)*b.x*b.x-.0028;
  float bt=uEye.z*smoothstep(-.031,-.018,b.x)*mix(1.,.16,smoothstep(.002,.030,b.x));
  float brow=max(abs(b.y)-bt,abs(b.x)-.030);if(uCut>.5&&s<0.)brow=max(brow,.0011-abs(b.x-.010+b.y*.5));
  c=mix(c,uBrow,over(brow,a));
  // The dot between the brows.
  if(uTip.x>=0.)c=mix(c,uTip,over(length((q-vec2(0.,.0265))*vec2(1.,.96))-.0052,a));
  // The nose: a stroke under its tip, the nostrils only when one is close.
  c=mix(c,ink,.62*over(max(abs(q.y+.0722-.0042*(q.x*q.x)/7.2e-5)-.0009,abs(q.x)-.0088),a));
  c=mix(c,ink,.55*over(length((vec2(abs(q.x),q.y)-vec2(.0062,-.0692))*vec2(1.,1.9))-.0021,a)*smoothstep(.0012,.0006,a));
  // Mouth, in the size it was first drawn in.
  const float Z=.70;float mx=(q.x)/Z-uF[2].w*.006,my=(q.y+.0945)/Z,A=a/Z,mw=uF[2].x,v=mx/mw,kk=max(0.,1.-v*v),curl=uF[2].z*.0165*(mw/.034);
  float yU=curl*(v*v-.45)*1.15+uF[2].w*.0042*v,yo=uF[2].y,wob=uF[4].y*.0028*sin(mx*260.+uClock*5.);yU+=wob;
  float deep=yo*(.048*smoothstep(-.4,1.,uF[2].z+.6)+.002)*pow(kk,mix(.5,.36,uF[3].y))*(1.-.35*uF[3].y),yL=yU-deep,dm=max(max(my-yU,yL-my),(abs(v)-1.)*mw);
  // Lips: a warmer, darker tone above and below the line.
  float lip=max(over(max(yL-.0105*uLip*1.3*kk-my,my-yL),A*2.),.8*over(max(my-yU-.0078*uLip*1.3*pow(kk,.8)*(1.-.35*exp(-mx*mx*9000.)),yU-my),A*2.))*smoothstep(1.02,.90,abs(v));c*=mix(vec3(1.),vec3(.90,.62,.60),lip*.75);
  if(yo>.05){
    vec3 m=vec3(.15,.018,.026);
    float ty=yL+deep*.36*(1.-.6*v*v);m=mix(m,vec3(.72,.18,.18),uF[3].z*over(my-ty,A)*step(.25,deep/.05));
    float teeth=max(uF[3].x*over(yU-.0115*kk-.002-my,A),uF[3].y);
    vec3 tc=vec3(.95,.92,.84);tc*=1.-.42*uF[3].y*over(abs(my-(yU+yL)*.5)-.0009,A);
    if(uMore.z>.5&&uF[3].x>.3){float wire=yU-.0064*kk-.0012;tc=mix(tc,vec3(.50,.57,.68),over(abs(my-wire)-.0007,A));tc=mix(tc,vec3(.36,.43,.56),over(max(abs(fract(mx/.0068+.5)-.5)*.0068-.0014,abs(my-wire)-.0016),A));}
    if(abs(uGap)>.01)teeth*=1.-over(abs(mx-uGap*.006)-.0014,A)*step((yU+yL)*.5,my)*step(uF[3].y,.5);
    m=mix(m,tc,teeth);float in2=over(dm,A);c=mix(c,m,in2);glow=max(glow,in2*teeth*.8);
  }
  c=mix(c,ink,over(max(min(abs(my-yU),mix(9.,abs(my-yL)+.0006,step(.05,yo)))-.0018*(1.-.45*v*v),(abs(v)-1.)*mw),A));
  vec2 co=vec2(abs(mx)-mw,my-curl*.63-uF[2].w*.0042*sign(mx)-wob);c=mix(c,ink,.9*over(length(co*vec2(1.,.8))-.0023,A)*step(.25,abs(uF[2].z)));
  c*=1.-.16*over(length(vec2(mx*.5,my-yL+.0185))-.0042,max(A,.002));
  // Small things that make him himself.
  if(uFuzz>.0)c=mix(c,uBrow,uFuzz*.34*over(length(vec2((abs(q.x)-.0085)*.55,q.y+.0835+abs(q.x)*.12))-.0036,.0018));
  if(uMarks.z>.5)c=mix(c,ink,.85*over(length(q-uMarks.xy)-.0019,a));
  if(uFreckles>.5){vec2 t=vec2(abs(q.x),q.y)*300.,i=floor(t),o=fract(t)-.5;float r=dots(i+s*7.),in3=1.-smoothstep(.016,.034,length((vec2(abs(q.x),q.y)-vec2(.040,-.050))*vec2(.8,1.5)));
    c*=1.-.26*step(.62,r)*in3*over(length(o-(vec2(dots(i+3.),dots(i+9.))-.5)*.5)-.24,max(a*300.,.05));}
  if(uPlaster.w>.5){
    vec2 t=q-uPlaster.xy;float co2=cos(uPlaster.z),si=sin(uPlaster.z);t=vec2(t.x*co2+t.y*si,t.y*co2-t.x*si);float l=length(max(abs(t)-vec2(.0108,.0014),0.))-.0044;
    vec3 pc=vec3(.80,.52,.32);pc=mix(pc,vec3(.95,.79,.58),over(max(abs(t.x)-.0042,abs(t.y)-.0042),a));c=mix(c,pc,over(l,a));c=mix(c,ink,.8*over(abs(l)-.0006,a));
  }
  // Behind glass it is a little lighter, and two streaks of sky lie on it.
  if(uGlass>.5){vec2 g=vec2(abs(q.x)-.0462-uMore.y,q.y+.0150);float in4=over(length(g*vec2(.0285/.0318,1.))-.0275,a),d=q.x*.8+g.y-(s>0.?.0370:-.0370);c=mix(c,c*1.05+vec3(.030,.036,.044),in4);
    c=mix(c,vec3(1.),.26*in4*max(over(abs(d-.0145)-.0032,a),over(abs(d-.0225)-.0012,a)));}
}`

// ---- The finished head
const v3=(...a)=>new T.Vector3(...a),v4=(...a)=>new T.Vector4(...a),of=c=>new T.Color(c)
const WAVE=`
attribute vec3 extra;attribute vec2 lock;uniform vec3 uSwing,uDown;uniform vec2 uWind;uniform float uJaw;varying vec3 vL,vX;varying vec2 vK;
vec3 loose(vec3 p){
  if(extra.x>.5&&extra.x<1.5)p.y-=uJaw*.011*smoothstep(${(HY-.085).toFixed(3)},${(HY-.125).toFixed(3)},p.y)*smoothstep(0.,.07,p.z);
  float s=extra.y;if(s>0.)p+=uSwing*s*s+uWind.y*s*vec3(sin(uWind.x*23.+p.y*41.+p.x*23.),.4*sin(uWind.x*29.+p.z*47.),sin(uWind.x*19.+p.y*37.+p.z*29.))*.007;
  // Below 0 it hangs free: so many metres of it below the point that holds it. It swings, falls the way the earth pulls it, and lies down on the ground.
  if(s<0.){
    p+=(uDown+vec3(0.,1.,0.))*-s+uSwing*min(-s*8.5,1.7)+uWind.y*vec3(sin(uWind.x*11.+s*17.),0.,sin(uWind.x*13.+s*21.+1.))*-s*.055;
    vec3 up=vec3(modelMatrix[0][1],modelMatrix[1][1],modelMatrix[2][1]);float y=(modelMatrix*vec4(p,1.)).y-.016;if(y<0.)p-=up*y/dot(up,up);
  }
  return p;
}`
const LOOK=`
varying vec3 vL,vX;varying vec2 vK;uniform vec3 uChecks;uniform vec3 uToSun;float glow,force,what,brush;
${DRAW}
void head(inout vec3 c){
  float kind=floor(vX.x+.5);glow=0.;force=vX.z;what=kind<1.5?1.:kind>2.5&&kind<3.5?.5:0.;
  brush=texture2D(tBrush,vec2(vL.y*2.3+vL.x*.7,atan(vL.x,vL.z+.02)*.45+vL.z)).r-.5;
  if(kind>.5&&kind<1.5)face(vL,c,glow,force);
  else if(kind>2.5&&kind<3.5){
    // Strands run along a lock; two or three of them catch the sun.
    float id=floor(vK.y),k=fract(vK.y)/.98,x=vK.x,r=dots(vec2(id,3.)),r2=dots(vec2(id,8.)),aw=fwidth(x)*.8+.01,up=smoothstep(.1,.55,dot(normalize(vL-vec3(0.,${(HY-.03).toFixed(3)},-.01)),uToSun));
    c*=mix(.56,1.02,smoothstep(.0,.45,k))*(.84+.32*r);
    float line=0.;for(int i=0;i<3;i++){float f=float(i),o=(f-1.)*.46+(r-.5)*.34,wd=(.050+.05*dots(vec2(id,f)))*smoothstep(.0,.18,k-.10-.12*r2)*smoothstep(.0,.2,.52+.22*dots(vec2(id,f+4.))-k);line=max(line,over(abs(x-o+.10*sin(k*5.+r*6.))-wd,aw));}
    c=mix(c,c*2.3+vec3(.026,.019,.016),line*up*step(.25,r2)*.9);
    c*=1.-.30*over(abs(x-.18+r*.3)-.022,aw)*smoothstep(.25,.5,k);
  }else if(kind>3.5&&kind<4.5){
    vec2 u=vec2(atan(vL.x,vL.z+.012)*.13,vL.y)/.0125,f=abs(fract(u)-.5),a=fwidth(u)*.75+1e-4;float far=smoothstep(1.2,.3,max(a.x,a.y));
    vec2 l=1.-smoothstep(vec2(.14)-a,vec2(.14)+a,f);c=mix(c,uChecks,mix(.38,max(l.x,l.y)*.72+.28*l.x*l.y,far));
  }
}
${FIGURE}
vec3 headLight(vec3 alb,vec3 wp,vec3 n,vec3 v,float sh){
  vec3 c=figure(alb,wp,n,v,sh,what,force,brush);
  float open=min(sh,canopy(wp));return mix(c,max(c,alb*(uSkyAmb*1.2+uSun*(.18+.52*open)+uNight*vec3(.30,.28,.36))),glow*.85);
}`
// Where the hair ends over the face, in steps from his right to his left: that is where its shade falls on the brow.
function fringe(f){
  const e=new Float32Array(BINS).fill(.2),{pos,ex,idx}=f,at=i=>{const x=pos[i*3],z=pos[i*3+2];return [(Math.atan2(x,max(z+.004,.001))*.112+.12)/.24*(BINS-1),pos[i*3+1]-HY,z]}
  for(let t=0;t<idx.length;t+=3){
    if(ex[idx[t]*3]<1.5||ex[idx[t]*3]>4.5)continue
    const q=[at(idx[t]),at(idx[t+1]),at(idx[t+2])];if(q.some(a=>a[2]<.045))continue
    for(let k=0;k<3;k++){const a=q[k],b=q[(k+1)%3],lo=max(0,Math.ceil(min(a[0],b[0]))),hi=min(BINS-1,floor(max(a[0],b[0])));for(let i=lo;i<=hi;i++){const y=abs(b[0]-a[0])<1e-6?min(a[1],b[1]):mix(a[1],b[1],(i-a[0])/(b[0]-a[0]));if(y<e[i])e[i]=y}}
  }
  // It never ends in a step.
  for(let i=1;i<BINS;i++)e[i]=min(e[i],e[i-1]+.013);for(let i=BINS-2;i>=0;i--)e[i]=min(e[i],e[i+1]+.013)
  return e
}
// A longer or shorter face: everything is drawn out from the middle of the head.
const stretch=(f,k)=>{for(let i=1;i<f.pos.length;i+=3)f.pos[i]=HY+(f.pos[i]-HY)*k;return f}
/**
 * who: somebody as in cast.mjs, dressed (kids.mjs): {style, hair, skin, seed, face, glasses, studs, and what hair.mjs wants to know}.
 * Gives {mesh, express(mood,dt,x,y), night(k), dispose()}. Set mesh.matrix (or its parent) from the head joint before express().
 */
export function makeHead(who){
  const c={...FACE_OF,...who.face,...who},shade=[],make=fine=>{const f=new Form(fine);skull(f,c);hair(f,c);shade.push(fringe(f));if(c.glasses)glasses(f,c);return stretch(f,c.long)}
  const fine=make(1),plain=make(.5),P=[],join=k=>[...fine[k],...plain[k]],n=fine.pos.length/3,geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(join('pos'),3));geo.setAttribute('normal',new T.Float32BufferAttribute(join('nor'),3));geo.setAttribute('color',new T.Float32BufferAttribute(join('col'),3))
  geo.setAttribute('extra',new T.Float32BufferAttribute(join('ex'),3));geo.setAttribute('lock',new T.Float32BufferAttribute(join('lk'),2));geo.setIndex([...fine.idx,...plain.idx.map(i=>i+n)])
  P.push([0,fine.idx.length],[fine.idx.length,plain.idx.length])
  const face=Float32Array.from(FACES.calm),F=Array.from({length:5},()=>v4()),gaze=new T.Vector2(),jaw={value:0},swing=v3(),wind=new T.Vector2(),sunSide={value:-1},toSun=v3(0,1,0),e=c.eye,m=c.mole,p=c.plaster
  const down=v3(0,-1,0),fall=v3(0,-1,0),shape={uSwing:{value:swing},uDown:{value:down},uWind:{value:wind},uJaw:jaw},look={...shape,uF:{value:F},uGaze:{value:gaze},uEye:{value:v4(...e)},uIris:{value:of(c.iris)},uBrow:{value:of(c.hair[0]).lerp(of(c.skin),.12)},uChecks:{value:of(c.gamcha?.[1]||'#fff')},
    uMarks:{value:m?v4(m[0],m[1],1,0):v4()},uPlaster:{value:p?v4(...p,1):v4(0,0,0,0)},uGap:{value:c.gap||0},uFuzz:{value:c.fuzz||0},uFreckles:{value:c.freckles||0},uCut:{value:c.cut?1:0},uLip:{value:c.lip},uSunSide:sunSide,uToSun:{value:toSun},uFringe:{value:shade[0]},
    uMore:{value:v4(c.lash,c.apart,c.brace?1:0,c.long)},uTip:{value:c.tip?v3(...of(c.tip).toArray()):v3(-1,0,0)},uGlass:{value:c.glasses?1:0}}
  const material=paint({vertexColors:true,more:{key:'head',uniforms:look,vertPars:WAVE,vert:'vL=position;vX=extra;vK=lock;transformed=loose(position);',fragPars:LOOK,albedo:'head(diffuseColor.rgb);',lit:'headLight(diffuseColor.rgb,vPW,inverseTransformDirection(normal,viewMatrix),toEye,sunShade)'}})
  const mesh=new T.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
  // The drawn outline: the same head, a little fatter and inside out.
  const rim=new T.BufferGeometry();rim.attributes=geo.attributes;rim.index=geo.index
  const ink=new T.Mesh(rim,new T.ShaderMaterial({side:T.BackSide,uniforms:{...airUniforms(),...shape},vertexShader:WAVE+`attribute vec3 color;varying vec3 vC,vP;
    void main(){vec4 q=modelMatrix*vec4(loose(position),1.);vec3 n=normalize(mat3(modelMatrix)*normal),p=q.xyz;float l=length(p-cameraPosition),tall=projectionMatrix[1][1]/l,px=mix(.85,2.,smoothstep(.12,1.1,tall));
    p+=n*px/(360.*tall);vP=p;vC=color;vL=vX=vec3(0.);vK=vec2(0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position.z+=.0006*gl_Position.w/l;}`,
    fragmentShader:PAINT+'varying vec3 vC,vP;void main(){gl_FragColor=vec4(haze(mix(vec3(.022,.009,.014),vC*vC*.30,.5),vP),1.);}'}))
  ink.frustumCulled=false;mesh.add(ink);mesh.renderOrder=3;ink.renderOrder=4
  const at=v3(),pick=(g,r,cam)=>{const px=.31/max(.1,cam.position.distanceTo(at))*cam.projectionMatrix.elements[5]*.5*r.domElement.height,q=px>52?P[0]:P[1];g.setDrawRange(q[0],q[1])}
  mesh.onBeforeRender=(r,s,cam)=>pick(geo,r,cam);ink.onBeforeRender=(r,s,cam)=>pick(rim,r,cam);mesh.onBeforeShadow=()=>geo.setDrawRange(P[1][0],P[1][1])
  // Hair is a weight on a spring: it lags behind the head and swings back.
  const speed=v3(),was=v3(),pull=v3(),last=v3(),turn=new T.Quaternion(),tmp=v3(),sc=v3(),off=v3();let fresh=true,time=(c.seed%7)*.6,gust=0,blink=1+(c.seed%5)*.6,lid=1
  const step=dt=>{
    mesh.updateMatrixWorld(true);mesh.matrixWorld.decompose(at,turn,sc);turn.invert();toSun.copy(air.uSunDir.value).applyQuaternion(turn);sunSide.value=toSun.x<0?-1:1
    if(!(dt>1e-5)){last.copy(at);return}
    tmp.copy(at).sub(last).divideScalar(dt)
    if(fresh||tmp.lengthSq()>400){off.set(0,0,0);speed.set(0,0,0);was.set(0,0,0);tmp.set(0,0,0)}
    pull.copy(tmp).sub(was).divideScalar(dt).clampScalar(-60,60).multiplyScalar(-.42).addScaledVector(tmp,-1.9);const n=Math.ceil(dt/.012),h=dt/n
    for(let i=0;i<n;i++){speed.addScaledVector(pull,h).addScaledVector(off,-190*h).addScaledVector(speed,-13*h);off.addScaledVector(speed,h)}
    if(off.length()>.07)off.setLength(.07);was.copy(tmp);last.copy(at);fresh=false
    gust+=(min(9,hypot(tmp.x,tmp.z))/6-gust)*(1-exp(-dt*7));time+=dt;wind.set(time,.10+gust);swing.copy(off).applyQuaternion(turn);down.copy(fall).applyQuaternion(turn)
  }
  // hang: which way loose hair falls, in the world. Whoever puts the head on a body says when the back is in the way (kids.mjs).
  const head={mesh,hang:fall,tris:P.map(q=>q[1]/3),
    /** mood: one of FACES. x, y: where he looks, -1 to 1 (+x is his left). */
    express(mood,dt,x=0,y=0){
      step(dt);const to=FACES[mood]||FACES.calm,k=1-exp(-dt*17);for(let i=0;i<20;i++)face[i]+=(to[i]-face[i])*k
      blink-=dt;if(blink<-.13)blink=1.4+Math.random()*3.6;lid=blink<0?min(1,abs(blink+.065)/.055):1
      const lim=a=>max(-1,min(1,a)),s=1-exp(-dt*15);gaze.x+=(lim(x)*.9-gaze.x)*s;gaze.y+=(lim(y)*.8-gaze.y)*s
      for(let i=0;i<5;i++)F[i].fromArray(face,i*4);F[0].x*=lid;jaw.value=face[19]
    },
    night(){},reset(){fresh=true},
    dispose(){geo.dispose();rim.dispose();material.dispose();ink.material.dispose()}
  }
  head.express('calm',1);fresh=true;return head
}
