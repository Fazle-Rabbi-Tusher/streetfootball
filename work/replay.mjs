// The replay of a goal. The view keeps the last few seconds of a match, picture by picture: the skeletons of all the players, their faces and the ball. When a person
// has scored, the shot is played once more, slowly where the ball is struck, and the camera flies along with the ball (director.mjs). The match waits as long
// as it says itself (see REPLAY in match.mjs) and knows nothing of it.
import {NP} from './engine/doll/skeleton.mjs'
const {min,max,hypot}=Math
// Numbers kept of each player: the places of his bones, their turns, and where he looks. Of the ball: where it is drawn, its turn, its speed, and where the match has it.
const P3=NP*3,Q4=NP*4,ONE=P3+Q4+2,BALL=13
// So many pictures, at least STEP seconds of the match apart. The oldest ones make room for the new ones.
const MOST=330,STEP=1/80
// The seconds of the match that are shown before the strike, around it and after the goal, and how slowly the part around it goes.
const BEFORE=.62,ROUND=.13,AFTER=.34,SLOW=.3
export class Replay{
  constructor(){this.on=false;this.n=this.start=0;this.now=0;this.time=new Float64Array(MOST);this.last=null}
  /** Forgets everything. count: how many players there are. */
  clear(count=this.count||8){
    if(this.count!==count){this.count=count;this.data=new Float32Array(MOST*(count*ONE+BALL));this.moods=[];this.rigs=Array.from({length:count},()=>({p:new Float64Array(P3),q:new Float64Array(Q4),x:0,z:0,look:['calm',0,0]}))}
    this.n=this.start=0;this.on=false;this.last=null;this.b={x:0,y:0,z:0,vx:0,vy:0,vz:0,spin:0,shot:false,perfect:false}
  }
  /** Keeps a moment. dt: seconds of the match that have passed. looks: for each player [mood, eyes x, eyes y]. ball: what is drawn. */
  keep(dt,actors,looks,ball,b){
    this.now+=dt;const T=this.time,last=(this.start+this.n-1)%MOST;if(this.n&&this.now-T[last]<STEP)return
    if(this.n===MOST){this.start=(this.start+1)%MOST;this.n--}
    const s=(this.start+this.n++)%MOST,d=this.data;let o=s*(this.count*ONE+BALL);T[s]=this.now
    for(const [i,a] of actors.entries()){d.set(a.rig.p,o);d.set(a.rig.q,o+P3);const l=looks[i];d[o+P3+Q4]=l?l[1]:0;d[o+P3+Q4+1]=l?l[2]:0;this.moods[s*this.count+i]=l?l[0]:'calm';o+=ONE}
    const p=ball.position,q=ball.quaternion;d[o]=p.x;d[o+1]=p.y;d[o+2]=p.z;d[o+3]=q.x;d[o+4]=q.y;d[o+5]=q.z;d[o+6]=q.w;d[o+7]=b.vx;d[o+8]=b.vy;d[o+9]=b.vz;d[o+10]=b.x;d[o+11]=b.y;d[o+12]=b.z
  }
  /** Somebody has just struck the ball at the goal. by: his number, dir: the way he plays. power: 0 to 3, how good it was. way: of a bicycle kick, the way to the goal. */
  strike(by,dir,power,b,way=null){this.last={t:this.now,by,dir,power,way,x:b.x,y:b.y,z:b.z}}
  /** The ball is in. */
  goal(b){this.in={t:this.now,x:b.x,y:b.y,z:b.z}}
  /** Whether there is something to show. */
  get ready(){return this.n>40&&!!this.last&&!!this.in&&this.in.t-this.last.t<2.6&&this.last.t-this.time[this.start]>.25}
  /** Begins to play what led to the goal. seconds: how long it may take. */
  play(seconds){
    const s=this.last,first=this.time[this.start],end=this.time[(this.start+this.n-1)%MOST],from=max(first,s.t-BEFORE),to=min(end,this.in.t+AFTER)
    // The way from the seconds that pass to those of the match: quick, slow around the strike, quick again.
    const a=max(from,s.t-ROUND),c=min(to,s.t+ROUND),slow=(c-a)/SLOW,quick=(a-from+to-c)/max(.3,seconds-slow)
    this.way=[[0,from],[(a-from)/quick,a],[(a-from)/quick+slow,c],[seconds,to]]
    Object.assign(this,{on:true,age:0,seconds,hit:false,i:0,t:from,speed:1,shot:s,goalAt:this.in});this.step(0)
  }
  /** Which time of the match it shows after so many real seconds. */
  when(age){const w=this.way;let k=0;while(k<w.length-2&&w[k+1][0]<=age)k++;const [s0,t0]=w[k],[s1,t1]=w[k+1];return t0+(t1-t0)*max(0,min(1,(age-s0)/(s1-s0||1)))}
  /** Where player i was at the time t of the match, or without him the ball: [x,y,z]. */
  where(t,i=this.count){let a=0,b=this.n-1;while(a<b){const m=a+b>>1;if(this.time[(this.start+m)%MOST]<t)a=m+1;else b=m}const o=(this.start+a)%MOST*(this.count*ONE+BALL)+i*ONE;return this.data.subarray(o,o+3)}
  /** The next picture, dt real seconds later: rigs, b and what is drawn of the ball (at, spun). speed: how fast the match goes in it. t: its time. */
  step(dt){
    this.age=min(this.seconds,this.age+dt);const t=this.when(this.age);this.speed=dt>0?max(0,(t-this.t)/dt):0;this.t=t
    const T=this.time,at=i=>(this.start+i)%MOST;while(this.i<this.n-2&&T[at(this.i+1)]<t)this.i++
    const i=at(this.i),j=at(min(this.i+1,this.n-1)),f=j!==i?max(0,min(1,(t-T[i])/(T[j]-T[i]||1))):0,d=this.data,L=this.count*ONE+BALL;let o=i*L,q=j*L
    for(const [n,r] of this.rigs.entries()){
      for(let c=0;c<P3;c++)r.p[c]=d[o+c]+(d[q+c]-d[o+c])*f
      this.turn(r.q,0,o+P3,q+P3,Q4,f);r.look[0]=this.moods[i*this.count+n];r.look[1]=d[o+P3+Q4];r.look[2]=d[o+P3+Q4+1];r.x=r.p[0];r.z=r.p[2];o+=ONE;q+=ONE
    }
    const v=c=>d[o+c]+(d[q+c]-d[o+c])*f,b=this.b,p=this.at||={x:0,y:0,z:0};p.x=v(0);p.y=v(1);p.z=v(2);this.turn(this.spun||=new Float64Array(4),0,o+3,q+3,4,f)
    b.vx=v(7);b.vy=v(8);b.vz=v(9);b.x=v(10);b.y=v(11);b.z=v(12);b.shot=t>=this.shot.t&&hypot(b.vx,b.vz)>4;b.perfect=this.shot.power>1;return t
  }
  // Turns, mixed between two pictures.
  turn(out,at,o,w,n,f){
    const d=this.data;for(let c=0;c<n;c+=4){
      const s=d[o+c]*d[w+c]+d[o+c+1]*d[w+c+1]+d[o+c+2]*d[w+c+2]+d[o+c+3]*d[w+c+3]<0?-f:f,g=1-f,x=d[o+c]*g+d[w+c]*s,y=d[o+c+1]*g+d[w+c+1]*s,z=d[o+c+2]*g+d[w+c+2]*s,q=d[o+c+3]*g+d[w+c+3]*s,l=1/(Math.sqrt(x*x+y*y+z*z+q*q)||1)
      out[at+c]=x*l;out[at+c+1]=y*l;out[at+c+2]=z*l;out[at+c+3]=q*l
    }
  }
}
