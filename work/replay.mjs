// The replay of a goal. While a person shoots, the view keeps what there is to see, picture by picture: the skeletons of all the players, their faces and the ball. After
// a goal worth it (see REPLAY in duel.mjs) all of that is played once more, in one piece and nearly as fast as it was, and the camera goes along with it as on
// television (the views of the part 'again' in montage.mjs). The match goes on meanwhile and knows nothing of it.
import {NP} from './engine/doll/skeleton.mjs'
const {min,max,hypot}=Math
// Numbers kept of each player: the places of his bones, their turns, and where he looks. Of the ball: where it is drawn, its turn, its speed, where the match has it, and the time of the match.
const P3=NP*3,Q4=NP*4,ONE=P3+Q4+2,BALL=14
// So many pictures at the most, at least STEP seconds apart on the clock of the scene.
const MOST=330,STEP=1/80
export class Replay{
  constructor(){this.on=false;this.n=0;this.time=new Float32Array(MOST);this.of=0}
  /** A new scene: nothing of the last one is kept. count: how many players there are. */
  begin(count){
    if(this.count!==count){this.count=count;this.data=new Float32Array(MOST*(count*ONE+BALL));this.moods=[];this.rigs=Array.from({length:count},()=>({p:new Float64Array(P3),q:new Float64Array(Q4),x:0,z:0,look:['calm',0,0]}))}
    this.n=0;this.on=false;this.b={x:0,y:0,z:0,vx:0,vy:0,vz:0,spin:0,shot:false,perfect:false,hot:false}
  }
  /** Keeps a moment. t: on the clock of the scene. looks: for each player [mood, eyes x, eyes y]. ball: what is drawn. m: match time that has passed. */
  keep(t,actors,looks,ball,b,m){
    const n=this.n;if(n>=MOST||n&&t-this.time[n-1]<STEP)return
    const d=this.data;let o=n*(this.count*ONE+BALL);this.time[n]=t;this.n=n+1
    for(const [i,a] of actors.entries()){d.set(a.rig.p,o);d.set(a.rig.q,o+P3);const l=looks[i];d[o+P3+Q4]=l[1];d[o+P3+Q4+1]=l[2];this.moods[n*this.count+i]=l[0];o+=ONE}
    const p=ball.position,q=ball.quaternion;d[o]=p.x;d[o+1]=p.y;d[o+2]=p.z;d[o+3]=q.x;d[o+4]=q.y;d[o+5]=q.z;d[o+6]=q.w;d[o+7]=b.vx;d[o+8]=b.vy;d[o+9]=b.vz;d[o+10]=b.x;d[o+11]=b.y;d[o+12]=b.z;d[o+13]=m
  }
  /** Begins to play. info: {from, to: on the clock of the scene, beat: when the ball is struck, seconds: how long it takes, power: of the strike}. */
  play(info){Object.assign(this,info,{on:true,age:0,hit:false,first:true});this.from=max(this.from,this.time[0]);this.to=min(this.to,this.time[this.n-1]);this.i=0;this.m=null;this.step(0)}
  /** The next picture, dt real seconds later: rigs, b and what is drawn of the ball (at, turn). speed: how fast the match goes in it. Returns the time on the clock of the scene. */
  step(dt){
    this.age+=dt;const k=min(1,this.age/this.seconds),t=this.t=this.from+(this.to-this.from)*k,T=this.time;while(this.i<this.n-2&&T[this.i+1]<t)this.i++
    const i=this.i,j=min(i+1,this.n-1),f=j>i?max(0,min(1,(t-T[i])/(T[j]-T[i]||1))):0,d=this.data,L=this.count*ONE+BALL;let o=i*L,w=j*L
    for(const [n,r] of this.rigs.entries()){
      for(let c=0;c<P3;c++)r.p[c]=d[o+c]+(d[w+c]-d[o+c])*f
      this.turn(r.q,0,o+P3,w+P3,Q4,f);r.look[0]=this.moods[i*this.count+n];r.look[1]=d[o+P3+Q4];r.look[2]=d[o+P3+Q4+1];r.x=r.p[0];r.z=r.p[2];o+=ONE;w+=ONE
    }
    const v=c=>d[o+c]+(d[w+c]-d[o+c])*f,b=this.b,at=this.at||={x:0,y:0,z:0},m=v(13);at.x=v(0);at.y=v(1);at.z=v(2);this.turn(this.spun||=new Float64Array(4),0,o+3,w+3,4,f)
    b.vx=v(7);b.vy=v(8);b.vz=v(9);b.x=v(10);b.y=v(11);b.z=v(12);b.shot=t>=this.beat&&hypot(b.vx,b.vz)>4;b.perfect=this.power>1;b.hot=this.power>2
    this.speed=dt>0&&this.m!==null?max(0,(m-this.m)/dt):0;this.m=m;return t
  }
  // Turns, mixed between two pictures.
  turn(out,at,o,w,n,f){
    const d=this.data;for(let c=0;c<n;c+=4){
      const s=d[o+c]*d[w+c]+d[o+c+1]*d[w+c+1]+d[o+c+2]*d[w+c+2]+d[o+c+3]*d[w+c+3]<0?-f:f,g=1-f,x=d[o+c]*g+d[w+c]*s,y=d[o+c+1]*g+d[w+c+1]*s,z=d[o+c+2]*g+d[w+c+2]*s,q=d[o+c+3]*g+d[w+c+3]*s,l=1/(Math.sqrt(x*x+y*y+z*z+q*q)||1)
      out[at+c]=x*l;out[at+c+1]=y*l;out[at+c+2]=z*l;out[at+c+3]=q*l
    }
  }
}
