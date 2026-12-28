// The "Live" camera: low, close and moving with the play. It only does sums (no Three.js), so it
// allocates nothing per frame. view.mjs reads x, y, z, yaw, pitch, fov and reach after each update.
import {X,Z} from './physics.mjs'
const clamp=(v,m,M)=>Math.max(m,Math.min(M,v))
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
const mix=(a,b,t)=>a+(b-a)*t
const {sin,cos,tan,atan,abs,sign,min,max,hypot}=Math
export const LIVE={
  height:3.4,           // metres above the ground at the closest distance
  near:7,far:17,        // distance along the ground to the point it looks at
  fov:36,tall:55,       // vertical field of view: landscape, and the most it opens to on an upright phone
  turn:.25,             // the furthest it turns toward a goal (14 degrees)
  glide:.34,swing:.6,out:.3,in:.9,near2:.4,switch:.2, // smoothing times in seconds (near2: closer in for a throw-in or a corner)
  speed:17              // fastest catch-up, m/s
}
// Springs, two numbers each (value, speed).
const PX=0,PZ=2,YAW=4,PITCH=6,DIST=8,UX=10,UZ=12
// Points that have to stay in the picture: the ball, the player, where a lob lands, and the goal. For a throw-in or a corner of ours the last two friends as well.
const BALL=0,USER=1,LAND=2,GOAL=3,MATE=4,N=5
export class LiveCamera{
  constructor(){
    this.s=new Float64Array(14)
    this.q=new Float64Array(N);this.e=new Float64Array(N);this.l=new Float64Array(N);this.r=new Float64Array(N)
    this.rest={x:0,y:.137,z:0,vx:0,vy:0,vz:0};this.x=this.y=this.z=this.yaw=this.pitch=0;this.fov=LIVE.fov;this.reach=LIVE.near
    this.reset()
  }
  reset(){this.fresh=true;this.settle=1}
  // A critically damped spring with a top speed: it never overshoots and never jumps.
  spring(i,to,time,dt,top=1e9){
    const s=this.s
    if(this.fresh){s[i]=to;s[i+1]=0;return to}
    if(!dt)return s[i]
    const w=2/time,a=w*dt,k=1/(1+a+.48*a*a+.235*a*a*a),d=clamp(s[i]-to,-top*time,top*time),goal=s[i]-d
    const v=(s[i+1]+w*d)*dt
    s[i+1]=(s[i+1]-w*v)*k
    return s[i]=goal+(d+v)*k
  }
  // A point in the camera's own directions: q to the right, e away from it. l and r are how far to the
  // left and right of the middle it may be, where 1 is the edge of the screen.
  point(i,x,z,l,r){
    this.q[i]=x*this.c+z*this.n;this.e[i]=x*this.n-z*this.c
    this.l[i]=l*this.wide;this.r[i]=r*this.wide
  }
  // How far forward the camera can be and still have room for every point.
  room(e){
    const {q,l,r}=this
    // Nobody who matters stands right in front of the lens.
    e=min(e,this.e[BALL]-5.9,this.e[USER]-5.9);if(this.wait)e=min(e,this.e[LAND]-5.4,this.e[MATE]-5.4)
    for(let i=0;i<N;i++)for(let j=0;j<N;j++)e=min(e,(q[j]+l[j]*this.e[j]-q[i]+r[i]*this.e[i])/(l[j]+r[i]))
    return e
  }
  // The sideways position that keeps point i in the picture.
  hold(i,q,e){
    const d=max(1,this.e[i]-e)
    return clamp(q,this.q[i]-this.r[i]*d,this.q[i]+this.l[i]*d)
  }
  // The angle from the camera down to a point.
  down(x,y,z){return atan((this.y-y)/max(2,x*this.n-z*this.c-this.back))}
  update(dt,game,aspect,touch,lefty){
    // A ball that has gone over the bar is not worth looking at: the camera goes back to whoever has struck it. For a throw-in or a corner it goes to the place, and has the
    // friend in the picture whom he would play it to.
    const {user,air,gone}=game,out=gone&&gone.t>.12?gone.kind==='goal'?game.b.last:gone:null,b=out?Object.assign(this.rest,{x:out.x,z:out.z}):game.b,wait=this.wait=!air&&!!gone&&gone.kind!=='goal',s=this.s,upright=aspect<1
    // They may still be on their way to where they wait.
    let one=b,two=b;const kick=wait&&gone.kind==='corner',mid=wait?kick?sign(gone.x)*(X-5.8):gone.x:0,far=kick?1.4:6.6
    if(wait)for(const p of game.players)if(p.team===gone.side&&!p.gk&&p.i!==gone.p){if(one===b)one=p;else two=p}
    // Narrow screens open the lens, the rest comes from distance.
    // The three pitches under the open sky show more of it. The workbench is filmed from the touchline with a longer lens.
    const open=game.venue<3,fov=open?45:34,close=open?LIVE.near:11.5
    const lens=clamp(tan(fov*Math.PI/360)*1.6/aspect,tan(fov*Math.PI/360),tan(LIVE.tall*Math.PI/360))
    this.wide=lens*aspect
    const settle=this.settle=max(0,this.settle-dt/1.7)
    // The player being controlled can change in an instant, so the camera follows a point that glides over to the new one.
    const ux=this.spring(UX,user.x,LIVE.switch,dt,45),uz=this.spring(UZ,user.z,LIVE.switch,dt,45)
    // What to look at: mostly the ball, partly the player, a little ahead of the ball, and toward the landing spot of a lob.
    const lead=clamp(b.vx*.36,-3.2,3.2)
    let fx=b.x*.68+ux*.32+lead,fz=b.z*.68+uz*.32+clamp(b.vz*.2,-1,1)
    if(air){fx=mix(b.x,air.tx,.5);fz=mix(b.z,air.tz,.5)}
    const end=X-2.4;fx=clamp(fx,-end,end)
    // On the far side the camera comes in over the touchline, so that nobody gets small there.
    const lookZ=max(open?wait&&gone.kind==='throw'?-6.4:-3.5:Z*.6+3.4-close,fz*.75)
    // Turn toward the goal being approached, a little less from the near corner so the end of the side wall stays out of the picture.
    const turn=LIVE.turn*ease((abs(fx)/X-.12)/.72)*sign(fx)*(1-.35*ease(fz/Z))
    this.c=cos(turn);this.n=sin(turn)
    // The thumbs cover the bottom corners of a phone.
    const pad=upright?.82:touch?.45:.7,stick=upright?.82:touch?.56:.7
    const L=lefty?pad:stick,Rt=lefty?stick:pad
    this.point(BALL,b.x,b.z,L,Rt);this.point(USER,user.x,user.z,L,Rt)
    if(air)this.point(LAND,air.tx,air.tz,L,Rt);else if(wait){
      // By the goal, one of them waits for the throw in front of it.
      const s=sign(gone.z),low=gone.x*(gone.side?-1:1)>X-9?.7:Z-4.7,z=p=>kick?clamp(p.z,-2.4,2.4):s*max(low,p.z*s);this.point(LAND,clamp(one.x,mid-far,mid+far),z(one),L,Rt);this.point(MATE,clamp(two.x,mid-far,mid+far),z(two),L,Rt)
    }else this.point(LAND,b.x,b.z,L,Rt)
    if(!wait)this.point(MATE,b.x,b.z,L,Rt)
    // The goal comes in as the ball gets within shooting distance of it.
    const ahead=b.x+clamp(b.vx*.6,-5,5),near=ease((min(13.5,X-1)-X+abs(ahead))/4)
    const edge=1/mix(.02,upright?.5:1.09,near)
    this.point(GOAL,sign(ahead)*X,1.9,edge,edge)
    // Distance: closer in tight play, further for spread players, high balls and at the kick-off.
    const apart=hypot(b.x-user.x,b.z-user.z),apex=b.y+(b.vy>0?b.vy*b.vy/19.62:0)
    let dist=close+(upright?1.5:0)+clamp((apart-2.5)*.2,0,1.8)+clamp(apex-1.4,0,4)*.85+clamp(hypot(b.vx,b.vz)-4,0,8)*.07+settle*settle*2+(air?.6:0)
    const q0=fx*this.c+lookZ*this.n,e0=fx*this.n-lookZ*this.c
    dist=clamp(max(dist,e0-this.room(e0-dist)),0,LIVE.far+(upright?6:0))
    dist=this.spring(DIST,dist,dist>s[DIST]?LIVE.out:wait?LIVE.near2:LIVE.in,dt,14)
    let e=e0-dist,q=this.hold(BALL,this.hold(USER,this.hold(LAND,this.hold(MATE,this.hold(GOAL,q0,e),e),e),e),e)
    // Back to pitch directions, and glide there.
    let x=this.spring(PX,q*this.c+e*this.n,LIVE.glide,dt,LIVE.speed),z=this.spring(PZ,q*this.n-e*this.c,LIVE.glide*1.25,dt,LIVE.speed)
    const yaw=this.spring(YAW,turn,LIVE.swing,dt,.6)
    // Whatever the springs do, the player and above all the ball stay in the picture.
    this.c=cos(yaw);this.n=sin(yaw)
    this.point(USER,ux,uz,L+.06,Rt+.06);this.point(BALL,b.x,b.z,L+.05,Rt+.05)
    q=x*this.c+z*this.n;e=x*this.n-z*this.c
    q=this.hold(BALL,this.hold(USER,q,e),e)
    x=s[PX]=q*this.c+e*this.n;z=s[PZ]=q*this.n-e*this.c
    // Height and tilt. A high ball lifts the view, the feet of the nearest player hold it down.
    const field=open&&!upright
    const back=dist-close,h=(field?3.05:LIVE.height)+back*.17+(upright?1.5:0)
    this.y=h;this.back=e
    const base=atan((h-(upright?.2:field?1.98:1.15))/dist),half=atan(lens)
    const top=atan((upright?.6:.62)*lens),low=atan((upright?.38:.74)*lens)
    let tilt=min(base,this.down(b.x,b.y+.2,b.z)+top)
    // Whoever waits for a throw-in or a corner is seen down to his feet as well.
    if(wait)tilt=max(tilt,atan(h/max(4.5,min(this.e[LAND],this.e[MATE])-e))-low)
    tilt=clamp(tilt,this.down(ux,0,uz)-low,this.down(ux,2.2,uz)+top)
    tilt=clamp(tilt,this.down(b.x,max(0,b.y-.2),b.z)-low,this.down(b.x,b.y+.2,b.z)+top)
    this.x=x;this.z=z;this.yaw=yaw;this.pitch=this.spring(PITCH,tilt,.3,dt)
    this.fov=2*half*180/Math.PI;this.reach=dist
    this.fresh=false
  }
}
