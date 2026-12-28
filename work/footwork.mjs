// Feet by plan. In a skill move every step and every touch of the ball is written down, and this file puts the boots there after the pose is
// made: a foot that stands does not slide, and a boot that touches the ball really touches it. The clip of such a move has no keys for the legs.
// A plan is {L:[...],R:[...]}, the left and the right foot, each a list in the order of time made with
//   on(from,to,f,s,turn)      stands there, flat. f, s: metres as in skills.mjs. turn: how far the toe points to the left (radians) of the way this
//                             player looked at the decision. Without a place: wherever the foot is at that moment
//   by(from,to,part,{...})    touches the ball with this part of the boot, see BOOT, and goes with it. way: which way the ball goes, radians to
//                             the left of f; for a sole: which way the toe points, from where he looks. Left out: the way the ball really goes, or
//                             where he looks. off: metres of air between them
//   via(at,f,s,h,turn,pitch)  passes this place in the air, the ankle h metres over the ground, the toe down by pitch. air(from,to,...) waits there
// In between a foot swings by itself, the longer the way the higher. {h} with on() or by(): how high it swings on the way there, in metres.
// Everything is written for a move that is not mirrored. Lengths in the code are those of the figure: metres on the pitch divided by SIZE.
import {P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE as S} from './engine/config.mjs'
import {clamp,smooth} from './engine/core/math.mjs'
const {sin,cos,hypot,min,max,PI}=Math
export const on=(a,b,f,s,turn=0,o)=>({a,b,f,s,turn,...o}),by=(a,b,part,o)=>({a,b,part,...o}),air=(a,b,f,s,h,turn=0,pitch=0)=>({a,b,f,s,up:h,turn,pitch}),via=(a,...o)=>air(a,a,...o)
const BALL=.137/S,THICK=.042,SOLE=DIM.ankle-.003,TOE=.135,LEG=(DIM.thigh+DIM.shin)*.9985,RISE=1
// How a boot meets the ball, seen along the way the ball goes: [forward, up, outward] on the side of that foot. For a sole forward is where the toe points.
//   toe, lace  where the toe points and where the instep looks     n   from the boot to the middle of the ball     at   metres from the ankle to the toe
const BOOT={
  sole:{toe:[.98,-.12,.08],lace:[.12,.99,0],n:[0,-1,0],at:.07},     // on top of it
  inside:{toe:[.2,-.04,.98],lace:[0,1,0],n:[1,.02,0],at:.05},
  outside:{toe:[.22,-.16,-.96],lace:[.3,.95,0],n:[1,.04,0],at:.075},
  laces:{toe:[.36,-.9,.24],lace:[.92,.39,0],n:[.95,.3,0],at:.045},
  toe:{toe:[.9,-.36,-.2],lace:[.36,.93,0],n:[.99,.1,0],at:.125},
  lift:{toe:[.97,-.2,.1],lace:[.2,.98,0],n:[.8,.6,0],at:.12},       // the toe under it
  heel:{toe:[-.97,-.2,.05],lace:[-.2,.97,0],n:[1,.1,0],at:-.035},
  hook:{toe:[-.42,-.9,.1],lace:[.9,-.42,0],n:[.42,.9,0],at:-.05},   // the heel of a leg that is folded up behind him: the ball lies on it
  bed:{toe:[.97,.18,.1],lace:[-.18,.97,0],n:[.1,.99,0],at:.075}     // it lies on the instep
}
const unit=v=>{const l=hypot(...v);return v.map(x=>x/l)}
for(const T of Object.values(BOOT)){T.toe=unit(T.toe);const d=T.toe.reduce((s,x,i)=>s+x*T.lace[i],0);T.lace=unit(T.lace.map((x,i)=>x-d*T.toe[i]));T.n=unit(T.n)}

// A key: where an ankle is, where the toe points and where the instep looks, and which way the foot looks. That one is not cut off at half a turn: a
// foot turns along with a player who spins, not back the shorter way.
const key=()=>({x:0,y:0,z:0,tx:0,ty:0,tz:1,lx:0,ly:1,lz:0,yaw:0}),NAMES=Object.keys(key())
const copy=(o,k)=>{for(const n of NAMES)o[n]=k[n];return o}
const B={x:0,y:0,z:0},B2={x:0,y:0,z:0},Q={x:0,y:0,z:0}
// A foot on the ground, its heel raised by a.
function stand(o,x,z,yaw,a){
  const sx=sin(yaw),sz=cos(yaw),c=cos(a),n=sin(a),go=TOE-TOE*c+SOLE*n
  o.x=x+sx*go;o.z=z+sz*go;o.y=SOLE*c+TOE*n+.003;o.tx=sx*c;o.ty=-n;o.tz=sz*c;o.lx=sx*n;o.ly=c;o.lz=sz*n;o.yaw=yaw;return o
}
// Which way a foot looks, however far its toe points down: as if it stood flat again. Counted on from where he looks himself.
const heading=(o,look)=>{const a=Math.atan2(o.tx*o.ly-o.lx*o.ty,o.tz*o.ly-o.lz*o.ty)-look;return look+a-2*PI*Math.round(a/2/PI)}
// Where entry e has a foot at second t. c: the move as he sees it, see scene() in moves-live.mjs. sg: 1 for his left foot, -1 for his right one.
function spot(e,t,c,sg,o){
  if(e.part){
    const T=BOOT[e.part],b=c.ball(t,B);let yaw
    if(e.part==='sole')yaw=c.look(t)+c.side*(e.way||0)
    else if(e.way!==undefined)yaw=c.yaw+c.side*e.way
    else{const to=c.ball(e.b+.05,B2),x=to.x,z=to.z,from=c.ball(e.a-.01,B2);yaw=hypot(x-from.x,z-from.z)>.01?Math.atan2(x-from.x,z-from.z):c.look(t);c.ball(t,B)}
    const dx=sin(yaw),dz=cos(yaw),r=BALL+THICK+(e.off||0)/S,f=-T.n[0]*r-T.toe[0]*T.at+T.lace[0]*.034,u=-T.n[1]*r-T.toe[1]*T.at+T.lace[1]*.034,w=(-T.n[2]*r-T.toe[2]*T.at+T.lace[2]*.034)*sg
    o.x=b.x+dx*f+dz*w;o.y=max(SOLE,b.y+u);o.z=b.z+dz*f-dx*w
    o.tx=dx*T.toe[0]+dz*T.toe[2]*sg;o.ty=T.toe[1];o.tz=dz*T.toe[0]-dx*T.toe[2]*sg;o.lx=dx*T.lace[0]+dz*T.lace[2]*sg;o.ly=T.lace[1];o.lz=dz*T.lace[0]-dx*T.lace[2]*sg;o.yaw=heading(o,c.look(t));return o
  }
  const at=c.place(e.f,e.s,Q),yaw=c.base+c.side*e.turn
  if(e.up===undefined)return stand(o,at.x,at.z,yaw,0)
  const p=e.pitch,sx=sin(yaw),sz=cos(yaw);o.x=at.x;o.z=at.z;o.y=max(SOLE,e.up/S);o.tx=sx*cos(p);o.ty=-sin(p);o.tz=sz*cos(p);o.lx=sx*sin(p);o.ly=cos(p);o.lz=sz*sin(p);o.yaw=yaw;return o
}
const A0=key(),A1=key(),N0=key(),N1=key(),OUT=[key(),key()],POINT={x:0,y:0,z:0}
// The foot as the rig has it now.
function seen(rig,ft,o,look){
  const p=rig.p;o.x=p[ft*3];o.y=p[ft*3+1];o.z=p[ft*3+2];rig.point(ft,0,0,1,POINT);o.tx=POINT.x-o.x;o.ty=POINT.y-o.y;o.tz=POINT.z-o.z;rig.point(ft,0,1,0,POINT);o.lx=POINT.x-o.x;o.ly=POINT.y-o.y;o.lz=POINT.z-o.z;o.yaw=heading(o,look);return o
}
// What a vector is like for somebody who looks that way: to his left, up, ahead.
const L0=[0,0,0],L1=[0,0,0],T1=[0,0,0],own=(x,y,z,yaw,o)=>{const n=sin(yaw),k=cos(yaw);o[0]=x*k-z*n;o[1]=y;o[2]=x*n+z*k;return o}
// Between two of them, u of the way, one long.
const mix=(a,b,u,o)=>{for(let i=0;i<3;i++)o[i]=a[i]+(b[i]-a[i])*u;const l=hypot(o[0],o[1],o[2])||1;for(let i=0;i<3;i++)o[i]/=l;return o}
const between=(a,b,ta,tb,o)=>{const h=max(.02,tb-ta);o.x=(b.x-a.x)/h;o.y=(b.y-a.y)/h;o.z=(b.z-a.z)/h;return o},still=o=>{o.x=o.y=o.z=0;return o}
const V0={x:0,y:0,z:0},V1={x:0,y:0,z:0}
// A foot in the air at second t, on its way to entry n of its list. st: what is remembered of it.
function swing(list,n,t,c,sg,st,o){
  const e=list[n],p=list[n-1],q=p?.up!==undefined?p:null,t0=q?q.b:st.at,t1=e.a,h=max(.005,t1-t0),u=clamp((t-t0)/h,0,1)
  const a=q?spot(q,t0,c,sg,A0):st.from,b=spot(e,t1,c,sg,A1)
  if(q){const r=list[n-2],w=r?.up!==undefined;q.b>q.a?still(V0):between(w?spot(r,r.a,c,sg,N0):st.from,b,w?r.b:st.at,t1,V0)}else still(V0)
  if(e.up!==undefined){const r=list[n+1];if(r&&e.b===e.a&&!(r.f===undefined&&!r.part))between(a,spot(r,r.a,c,sg,N1),t0,r.a,V1);else still(V1)}
  else if(e.part&&e.b>e.a+.015)between(b,spot(e,t1+.012,c,sg,N1),0,.02,V1);else still(V1)
  const u2=u*u,u3=u2*u,h0=2*u3-3*u2+1,h1=(u3-2*u2+u)*h,h2=1-h0,h3=(u3-u2)*h
  o.x=a.x*h0+V0.x*h1+b.x*h2+V1.x*h3;o.y=a.y*h0+V0.y*h1+b.y*h2+V1.y*h3;o.z=a.z*h0+V0.z*h1+b.z*h2+V1.z*h3
  // The toe turns on the way there, and hangs down behind a longer step.
  const far=hypot(b.x-a.x,b.z-a.z),free=!q&&e.up===undefined,k=u2*(3-2*u),d=free?.55*smooth(.1,.45,far)*sin(PI*u**.8):0,cd=cos(d),sd=sin(d)
  const yaw=o.yaw=a.yaw+(b.yaw-a.yaw)*k,ns=sin(yaw),cs=cos(yaw);let v=mix(own(a.tx,a.ty,a.tz,a.yaw,L0),own(b.tx,b.ty,b.tz,b.yaw,L1),k,T1),tx=v[0]*cs+v[2]*ns,ty=v[1],tz=v[2]*cs-v[0]*ns
  v=mix(own(a.lx,a.ly,a.lz,a.yaw,L0),own(b.lx,b.ly,b.lz,b.yaw,L1),k,T1);let lx=v[0]*cs+v[2]*ns,ly=v[1],lz=v[2]*cs-v[0]*ns;const dot=lx*tx+ly*ty+lz*tz;lx-=dot*tx;ly-=dot*ty;lz-=dot*tz;const l=hypot(lx,ly,lz)||1;lx/=l;ly/=l;lz/=l
  o.tx=tx*cd-lx*sd;o.ty=ty*cd-ly*sd;o.tz=tz*cd-lz*sd;o.lx=lx*cd+tx*sd;o.ly=ly*cd+ty*sd;o.lz=lz*cd+tz*sd
  if(free)o.y+=(e.h!==undefined?e.h/S:clamp(.02+.2*far,.03,.14))*sin(PI*u)
  o.y=max(SOLE*max(0,o.ly)-min(0,o.ty)*TOE+.003,o.y);return o
}
/** Puts both feet where the plan has them at second t. c: see scene() in moves-live.mjs. m.feet: what is remembered from picture to picture. m.hold, 0 to 1:
 * how much of the plan holds yet.
 * Returns how much of it holds, 1 to 0: after the last entry a foot goes back to the pose, or to his own running. */
export function step(rig,anim,plan,t,c,m,dt,free){
  const feet=m.feet||=[0,1].map(()=>({list:null,from:key(),at:0,now:key(),live:false,own:null,yaw:0,x:0,z:0,miss:0}));let drop=0
  for(let i=0;i<2;i++){
    const st=feet[i],list=plan[(i===0)===c.side>0?'L':'R']||[],sg=i?-1:1,th=i?P.thR:P.thL,ft=th+2,o=OUT[i]
    if(st.list!==list){copy(st.from,st.live?st.now:seen(rig,ft,A0,c.look(t)));st.at=min(t,list[0]?.a??t);st.list=list;st.own=null}
    st.k=0;st.on=null;st.miss=0;st.hits=false
    let n=0;while(n<list.length&&list[n].b<t)n++
    const e=list[n]
    if(e&&e.a<=t){
      st.k=1;st.hits=!!e.part
      if(e.part||e.up!==undefined)spot(e,t,c,sg,o)
      else{
        // A foot that comes from the pose sets down softly.
        if(e.f===undefined){if(st.own!==e){st.own=e;st.soft=!st.live;const g=st.live?st.now:seen(rig,ft,A0,c.look(t));st.x=g.x;st.z=g.z;st.yaw=g.yaw}}
        else{const q=c.place(e.f,e.s,Q);st.x=q.x;st.z=q.z;st.yaw=c.base+c.side*e.turn}
        st.on=e;if(e.f===undefined&&st.soft)st.k=smooth(e.a-.01,e.a+.05,t)
      }
    }else if(e){
      // Until he stands wherever he happens to be, the pose has the foot.
      if(e.f===undefined&&!e.part)st.k=0;else{st.k=1;swing(list,n,t,c,sg,st,o)}
    }
    else if(list.length){
      // The plan is over. His own running goes on from here; a pose takes the foot back within a moment.
      const last=list[list.length-1];st.k=free?0:1-smooth(last.b,last.b+.14,t);if(st.k>0){if(last.up===undefined)copy(o,st.from);else spot(last,last.b,c,sg,o)}
    }
    if(st.on){
      // Too far behind him to stand flat: up onto the toes. Too far ahead, or still too far: the hips come down.
      const hx=rig.p[th*3],hy=rig.p[th*3+1],hz=rig.p[th*3+2],far=a=>{stand(o,st.x,st.z,st.yaw,a);return hypot(o.x-hx,o.y-hy,o.z-hz)-LEG};let a=0
      if(far(0)>0){
        const ahead=(st.x-hx)*sin(st.yaw)+(st.z-hz)*cos(st.yaw)>.02,most=ahead?0:RISE
        if(!ahead){let lo=0,hi=most;for(let k=0;k<9;k++){const v=(lo+hi)/2;if(far(v)>0)lo=v;else hi=v}a=hi}
        far(a);const d=hypot(o.x-hx,o.z-hz);drop=max(drop,min(.3,hy-o.y-Math.sqrt(max(.04,LEG*LEG-d*d))))
      }
      st.tilt=a
    }
  }
  if(m.hold<1)for(const st of feet)st.k*=m.hold
  if(anim)for(let i=0;i<2;i++)anim.planned[i]=feet[i].k
  drop=max(0,drop);m.sink=drop>(m.sink||0)?drop:(m.sink||0)+(drop-(m.sink||0))*(1-Math.exp(-14*dt));if(m.sink<.0005)m.sink=0
  if(m.sink)for(let i=1;i<45;i+=3)rig.p[i]-=m.sink
  rig.point(P.pelvis,0,0,1,POINT);const px=POINT.x-rig.p[0],pz=POINT.z-rig.p[2]
  for(let i=0;i<2;i++){
    const st=feet[i],o=OUT[i],th=i?P.thR:P.thL,ft=th+2,sg=i?-1:1;st.live=st.k>.99;if(!st.k)continue
    const yaw=o.yaw
    // The knee looks half where the hips do and half where the toe does, and a little outward.
    let kx=px*.55+sin(yaw)*.45+pz*.14*sg,kz=pz*.55+cos(yaw)*.45-px*.14*sg
    rig.ik(th,o.x,o.y,o.z,kx,.22,kz,st.k);rig.face(ft,o.tx,o.ty,o.tz,o.lx,o.ly,o.lz,st.k)
    st.miss=st.k*hypot(rig.p[ft*3]-o.x,rig.p[ft*3+1]-o.y,rig.p[ft*3+2]-o.z)
    if(st.live){
      copy(st.now,o);const n=st.list.findIndex(e=>e.up===undefined&&e.a<=t&&t<=e.b);if(n>=0||t<=st.at){copy(st.from,o);st.at=t}
      if(!anim)continue
      // The animator goes on from here when the legs are his own again.
      const f=anim.feet[i];anim.keep(f,rig,th,yaw);f.rx=f.lx=f.x-c.x;f.rz=f.lz=f.z-c.z;f.on=!!st.on;f.u=st.on?0:.45;f.tilt=st.on?st.tilt:0;anim.legs=true
    }
  }
}
