// The cameras of a montage in slow motion; slowmo.mjs says when there is one, how fast time goes in it and where it is cut. It has up to three shots: how it begins, the best
// moment, and how he gets away. For each of them there are several cameras, dealt like cards, so that the same move looks different the next time.
// They stand on the side from which the match is watched, so that left stays left and right stays right, never outside of the room that a pitch has, and at the height of a
// ball, a hip or a pair of eyes: nobody is looked at from below. It only does sums, like camera.mjs; director.mjs puts the camera there.
import {X,MOUTH} from './physics.mjs'
import {P} from './engine/doll/skeleton.mjs'
import {lasts} from './slowmo.mjs'
import {PACE} from './tricks.mjs'
const {sin,cos,abs,sign,hypot,min,max,PI,random}=Math,ease=(a,b,v)=>{const k=max(0,min(1,(v-a)/(b-a)));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k
const unit=(x,z)=>{const m=hypot(x,z)||1;return [x/m,z/m]}
// ---- The cameras. c.from: x and z of what it goes round, the direction it is seen from (0: he comes toward the lens, 90: from the side, 180: from behind; in degrees), how far off, how
// high. c.look: the point in the middle of the picture. c.sharp: what it is about. m: w and l the winner and the other one, b the ball, mid: half way between the two, head: the
// winner's, low and top: the hips and the head of the other one, way: where the winner runs, q: 0 to 1 through the shot.
export const VIEWS={
  // How it begins: down to the two from high up; his face; past the other one, and past himself; the two of them.
  dive(c,m,q){const e=ease(0,1,q);c.from(m.mid[0],m.mid[1],mix(118,86,e),mix(4.3,3.15,e),mix(2.6,.8,e));c.look(m.mid[0],mix(.68,.86,e),m.mid[1],mix(43,39,e));c.sharp(m.w.x,1,m.w.z,.38);c.roll=mix(-.06,.02,e)},
  face(c,m,q){const [x,y,z]=m.head;c.from(x,z,mix(44,30,q),mix(1.75,1.5,q),y+.02);c.look(x,y-.12,z,36);c.sharp(x,y,z,.7);c.roll=mix(.05,.02,q)},
  shoulder(c,m,q){c.from(m.l.x,m.l.z,mix(46,36,q),mix(2.1,1.85,q),1.42);c.look(mix(m.w.x,m.l.x,.22),.78,mix(m.w.z,m.l.z,.22),40);c.sharp(m.w.x,1,m.w.z,.36)},
  back(c,m,q){c.from(m.w.x,m.w.z,mix(138,150,q),mix(2.75,2.4,q),1.3);c.look(mix(m.w.x,m.l.x,.55),.92,mix(m.w.z,m.l.z,.55),42);c.sharp(m.w.x,1,m.w.z,.34)},
  duel(c,m,q){c.from(m.mid[0],m.mid[1],mix(98,84,q),mix(3.5,3.05,q),.62);c.look(m.mid[0],.8+.55*max(0,min(.9,m.hip[1]-.95)),m.mid[1],37);c.sharp(m.w.x,1,m.w.z,.4)},
  slide(c,m,q){const k=.5*c.thin;c.from(mix(m.w.x,m.b.x,.4),mix(m.w.z,m.b.z,.4),mix(122,108,q),mix(3.1,2.75,q),.95);c.look(mix(m.b.x,m.w.x,k),.6,mix(m.b.z,m.w.z,k),40);c.sharp(m.b.x,m.b.y,m.b.z,.36)},
  // The best moment: the camera swings round the two while time all but stands still; from low beside them; from above; along the ground, so that the ball comes at the lens.
  swing(c,m,q){const e=ease(0,1,q);c.from(m.mid[0],m.mid[1],mix(148,58,e),mix(3.35,3,e),mix(.72,1.18,e));c.look(m.mid[0],m.y,m.mid[1],42+m.up);c.sharp(m.w.x,1.1,m.w.z,.4);c.roll=mix(-.07,.05,e)},
  sweep(c,m,q){const e=ease(0,1,q);c.from(m.mid[0],m.mid[1],mix(30,116,e),mix(3.05,3.35,e),mix(1.2,.7,e));c.look(m.mid[0],m.y,m.mid[1],42+m.up);c.sharp(m.w.x,1.1,m.w.z,.4);c.roll=mix(.07,-.04,e)},
  above(c,m,q){c.from(m.mid[0],m.mid[1],mix(42,92,q),mix(2.4,2,q),mix(3.6,4,q));c.look(m.mid[0],.6,m.mid[1],41);c.sharp(m.w.x,1.2,m.w.z,.3);c.roll=mix(.09,-.07,q)},
  hero(c,m,q){c.from(m.mid[0],m.mid[1],mix(74,96,q),mix(3.2,2.95,q),.5+.6*(m.y-.84));c.look(m.mid[0],m.y+.08,m.mid[1],47);c.sharp(m.w.x,1.1,m.w.z,.34);c.roll=-.05},
  crane(c,m,q){c.from(m.mid[0],m.mid[1],mix(118,64,q),mix(1.9,1.55,q),mix(4.1,3.7,q));c.look(m.mid[0],.55,m.mid[1],41);c.sharp(m.w.x,1.2,m.w.z,.3);c.roll=mix(-.1,.1,q)},
  // How he gets away: he runs at the lens; past the one who sits there; along behind him, and beside him.
  away(c,m,q){c.beside(m.w.x,m.w.z,m.way,mix(3.35,3,q),mix(.75,1.15,q),mix(.78,.98,q));c.look(m.w.x,.83,m.w.z,39);c.sharp(m.w.x,1.1,m.w.z,.55)},
  fallen(c,m,q){const [x,z]=unit(m.w.x-m.low[0],m.w.z-m.low[2]);c.beside(m.low[0],m.low[2],[-x,-z],mix(1.5,1.6,q),1.3,mix(1.12,1.22,q));c.look(mix(m.low[0],m.w.x,.5),max(.62,min(.98,m.top[1]+.14)),mix(m.low[2],m.w.z,.5),42);c.sharp(m.top[0],m.top[1],m.top[2],.4)},
  chase(c,m,q){c.beside(m.w.x,m.w.z,[-m.way[0],-m.way[1]],mix(2.4,2.8,q),1.05,mix(.95,1.25,q));c.look(m.w.x+m.way[0]*1.4,.82+.3*max(0,min(1,m.b.y-1.3)),m.w.z+m.way[1]*1.4,44);c.sharp(m.w.x,1.1,m.w.z,.35)},
  track(c,m,q){const [x,z]=m.way;c.beside(m.w.x,m.w.z,m.way,mix(1.5,.7,q),mix(2.9,3.3,q),mix(.8,1,q));c.look(m.w.x+x*.35,.86,m.w.z+z*.35,38);c.sharp(m.w.x,1.1,m.w.z,.45)},
  wide(c,m,q){c.from(m.mid[0],m.mid[1],mix(100,82,q),mix(4.1,3.7,q),1.2);c.look(m.mid[0],m.y+.05,m.mid[1],40+m.up);c.sharp(m.w.x,1.1,m.w.z,.4);c.roll=mix(-.04,.04,q)},
  // A bicycle kick (0 is where the goal is): he leaps, the ball comes down to him; round him while he strikes; and with the ball to the goal, or past the goalkeeper.
  leap(c,m,q){const x=mix(m.w.x,m.u.x1,.5),z=mix(m.w.z,m.u.z1,.5);c.from(x,z,mix(104,84,q),mix(3.7,3.2,q),mix(.85,1.1,q));c.look(x,mix(1.2,1.35,q),z,46);c.sharp(m.w.x,1.2,m.w.z,.4);c.roll=mix(.05,0,q)},
  waits(c,m,q){const x=mix(m.w.x,m.u.x1,.5),z=mix(m.w.z,m.u.z1,.5);c.from(x,z,mix(62,80,q),mix(3.8,3.3,q),mix(1.5,1.2,q));c.look(x,mix(1.25,1.4,q),z,45);c.sharp(m.w.x,1.2,m.w.z,.4);c.roll=-.04},
  kick(c,m,q){const e=ease(0,1,q),[x,y,z]=m.hip;c.from(x,z,mix(102,50,e),mix(3.2,2.85,e),mix(1.1,1.55,e));c.look(x,mix(y,1.5,.5),z,44);c.sharp(x,y,z,.36);c.roll=mix(-.1,.09,e)},
  round(c,m,q){const e=ease(0,1,q),[x,y,z]=m.hip;c.from(x,z,mix(40,98,e),mix(2.95,3.2,e),mix(1.6,1.15,e));c.look(x,mix(y,1.5,.5),z,44);c.sharp(x,y,z,.36);c.roll=mix(.1,-.08,e)},
  flight(c,m,q){const g=m.goal;c.beside(m.b.x,m.b.z,[-g[0],-g[1]],mix(2.1,2.5,q),.85,.5+.55*m.b.y);const far=abs(m.end)-3.6-abs(c.at[0]);if(far<0)c.at[0]+=sign(m.end)*far;c.look(m.b.x+g[0]*1.8,.35+.6*m.b.y,m.b.z+g[1]*1.8,48);c.sharp(m.b.x,m.b.y,m.b.z,.2)},
  mouth(c,m,q){const s=sign(m.b.x-m.at[0]||1)||1,x=m.end,z=m.keeper.z,e=sign(m.b.z-z)||1;c.at[0]=x-sign(x)*mix(3.3,3,q);c.at[1]=1.05;c.at[2]=z+e*2.6*min(1.2,c.wide);c.look(mix(m.keeper.x,m.b.x,.35),1,mix(z,m.b.z,.35),50);c.sharp(m.b.x,m.b.y,m.b.z,.2)}
}
// Which of them suit which move or shot: for the beginning, for the best moment, and for the end of it. Chosen by eye: nobody stands in the way, and nobody who lies there or
// has his legs in the air is seen from where his feet are.
const SETS=Object.fromEntries(Object.entries({
  1:'dive duel back shoulder|hero swing sweep|away fallen chase track',2:'dive duel back|hero swing sweep|away track',3:'dive back face duel|hero swing sweep|away track',4:'dive back face shoulder|hero swing sweep|away fallen chase track',
  5:'dive back face duel|hero swing sweep|away fallen chase track',6:'duel back|hero swing sweep above|away chase track',7:'duel back|hero swing crane|away fallen chase track',8:'dive duel back face|hero swing sweep crane|away fallen chase',
  9:'dive duel back|hero swing sweep crane|away chase track',31:'dive back duel|hero swing sweep crane above|away track',32:'dive duel face|hero swing sweep crane|away track',33:'dive duel back face|hero swing sweep crane|away track',
  34:'dive back duel|hero swing sweep crane|away fallen',41:'slide duel back|hero wide swing|away fallen track',44:'slide duel back|hero wide swing|away fallen',45:'slide duel back|hero wide swing|away fallen track',
  51:'duel face slide|wide hero|away fallen chase track',52:'duel|hero wide crane|away fallen chase track',53:'dive duel|hero wide sweep|away track',71:'leap waits|kick round|flight mouth'
}).map(([id,v])=>[id,v.split('|').map(v=>v.split(' '))])),ANY=SETS[31]
export class Cuts{
  /** rig(i): how player i is drawn. outside(x,z): how far outside of its room a camera would be there, room(): how far it may go. wide: how much further off it stands on a narrow screen. still: for those who do not want a camera that moves. view: half the width of the picture one metre away. */
  constructor(){this.at=[0,0,0];this.to=[0,0,0];this.on=[0,0,0];this.deck={};this.wide=1;this.still=false;this.gone=new Set();this.wish=null;this.view=.65;this.clear()}
  clear(){this.id=0;this.n=-1;this.name='';this.gone.clear()}
  // ---- What a camera says of itself.
  from(x,z,a,r,h){const q=a*PI/180,[dx,dz]=this.d,[ex,ez]=this.e,f=r*cos(q)*this.wide,s=r*sin(q)*this.wide;this.at[0]=x+f*dx+s*ex;this.at[1]=h;this.at[2]=z+f*dz+s*ez}
  // r metres off in a direction, and s to the open side of that.
  beside(x,z,[wx,wz],r,s,h){const o=-wz*this.e[0]+wx*this.e[1]<0?-1:1;r*=.5+.5*this.wide;this.at[0]=x+wx*r-wz*s*o;this.at[1]=h;this.at[2]=z+wz*r+wx*s*o}
  // On an upright screen it stands further off and has a wider lens, or one of the two would be cut off at the edge.
  get thin(){return min(1,(this.wide-1)/.56)}
  look(x,y,z,fov){this.to[0]=x;this.to[1]=y;this.to[2]=z;this.fov=fov*(1+.15*this.thin)}
  sharp(x,y,z,soft){this.on[0]=x;this.on[1]=y;this.on[2]=z;this.soft=soft}
  /** A montage begins. r: see reel() in slowmo.mjs. */
  begin(r,game){
    const u=r.kind==='kick'?game.strike:game.trick,k=r.win?-1:1;this.id=r.id;this.kind=r.kind;this.move=r.move;this.plan=r.plan;this.w=r.w;this.l=r.l;this.n=-1;this.gone.clear();this.rate=r.kind==='kick'?1:PACE
    // Somebody who lets go only just before he meets the ball: no shot of a blink, it begins with the strike.
    this.least=lasts(r.plan,r.t,r.plan.c[0],this.rate)<.32?1:0
    const p=game.players[r.w];this.end=p.dir*X;this.goal=unit(this.end-p.x,-p.z*.6);this.u=u;this.start=[p.x,p.z]
    // Where he is heading, and the open side of that. Of two that run up or down the pitch: the side with more room.
    const d=this.d=r.kind==='kick'?unit(this.end-u.x1,-u.z1):[u.nx*k,u.nz*k];let e=[-d[1],d[0]];if(abs(e[1])<.3?e[0]*p.x>0:e[1]<0)e=[-e[0],-e[1]];this.e=e
  }
  // What the cameras know of everybody now.
  see(game,rig){
    const m=this.m||={hip:[0,0,0],low:[0,0,0],head:[0,0,0],top:[0,0,0],mid:[0,0],way:[0,0],at:[0,0]},w=m.w=game.players[this.w],l=m.l=game.players[this.l]||w,b=m.b=game.b,R=rig(this.w).p,Q=rig(l.i).p
    for(let i=0;i<3;i++){m.hip[i]=R[P.pelvis*3+i];m.low[i]=Q[P.pelvis*3+i];m.head[i]=R[P.head*3+i];m.top[i]=Q[P.head*3+i]}m.head[1]+=.2;m.u=this.u;m.goal=this.goal;m.end=this.end;m.at=this.start;m.keeper=game.keeper(1-w.team)
    // In the middle of the picture is the middle between the two, a little nearer to whom it is about, and a little higher when somebody or the ball is in the air.
    m.mid[0]=mix(w.x,l.x,.42);m.mid[1]=mix(w.z,l.z,.42);m.y=.84+.2*max(0,min(1.2,max(b.y,m.hip[1])-.95));m.up=9*ease(1.7,2.4,max(b.y,m.hip[1]+.85));m.y+=.012*m.up;m.way[0]=sin(w.angle);m.way[1]=cos(w.angle);return m
  }
  aim(name,q){this.roll=0;VIEWS[name](this,this.m,q)}
  // How badly a camera would stand there: outside of its room, in a goal, or with somebody right before the lens.
  cost(name,game,outside){
    let s=0;for(const q of [0,.5,1]){
      this.aim(name,q);const [x,,z]=this.at;s+=2.5*max(0,outside(x,z)-.1);if(abs(x)>X-.45&&abs(z)<MOUTH+.4)s+=1.5
      s+=1.2*max(0,1.35-hypot(x-this.on[0],z-this.on[2]));for(const p of game.players)if(p.i!==this.w&&p.i!==this.l&&!p.away)s+=.12*max(0,1.6-hypot(p.x-x,p.z-z))
    }
    // To see one who has fallen he has to be on his way down. In the other shots he must not stand before the one they are about.
    if(name==='fallen')return s+1.5*max(0,this.m.top[1]-1)
    if(this.l>=0&&name!=='shoulder'){
      this.aim(name,0);const [x,,z]=this.at,{w,l}=this.m,ax=w.x-x,az=w.z-z,px=l.x-x,pz=l.z-z,far=hypot(ax,az),k=(px*ax+pz*az)/(far*far),off=abs(px*az-pz*ax)/far
      if(k>0&&k<.9)s+=1.6*max(0,1-off/.55)
    }
    return s
  }
  // Whether it is about the ball now, and no longer about whoever has struck it.
  get ball(){return this.kind==='kick'&&this.n===2}
  /** Whether there had better be a cut than a flight from a, where the camera looks at c, to b, where it looks at d: it would have to turn round, or come right past one of the two. */
  far(a,c,b,d){
    const x=b.x-a.x,z=b.z-a.z,s=x*x+z*z||1,near=p=>{const k=max(0,min(1,((p.x-a.x)*x+(p.z-a.z)*z)/s));return hypot(p.x-a.x-x*k,p.z-a.z-z*k)<1.5&&mix(a.y,b.y,k)<2.4}
    return this.gone.has(this.w)||(c.x-a.x)*(d.x-b.x)+(c.z-a.z)*(d.z-b.z)<0||near(this.m.w)||near(this.m.l)
  }
  // The next shot: the first card that will do, or else the one that does best. The one that was there the last time comes last.
  cut(game,outside){
    const key=this.move+'.'+this.n,last=this.deck[key],list=(SETS[this.move]||ANY)[this.n].map(v=>[v===last?2:random(),v]).sort((a,b)=>a[0]-b[0])
    let best='',least=Infinity;for(const [,v] of list){const c=this.cost(v,game,outside);if(c<least-.01){least=c;best=v}if(c<.3)break}
    // Picture tools may ask for certain ones.
    const w=this.wish?.[this.n];if(VIEWS[w])best=w
    this.deck[key]=this.name=best;this.gone.clear();this.s=0
    // Whoever is going to run through the front of the picture meanwhile is left out of it from the beginning. So is he himself, right behind the ball that he has struck.
    const {c,out,from}=this.plan,t=[c[0]-from,c[1]-c[0],out-c[1]][this.n]/this.rate;if(best==='flight')this.gone.add(this.w)
    for(const q of [0,.5,1]){
      this.aim(best,q);const [x,,z]=this.at,ax=this.on[0]-x,az=this.on[2]-z,far=hypot(ax,az)
      for(const p of game.players)if((this.ball?p!==this.m.keeper:p.i!==this.w)&&p.i!==this.l){const px=p.x+p.vx*t*q-x,pz=p.z+p.vz*t*q-z,k=(px*ax+pz*az)/(far*far);const side=abs(px*az-pz*ax)/far,half=k*far*this.view;if(k>-.1&&k<.86&&side<.6+1.1*half||k>.5&&k<1.08&&side>.5*half&&side<.5+half)this.gone.add(p.i)}
    }
  }
  /** One picture of it. t: which second of the plan it is, or null once it is over; the last shot goes on until the camera is back. Returns whether there has been a cut. */
  shoot(dt,t,game,rig,outside,room){
    const {c,secs}=this.plan;this.see(game,rig);let n=max(0,this.n);if(t!==null)n=max(n,this.least,t<c[0]?0:t<c[1]||secs[2]<.3?1:2)
    const cut=n!==this.n;if(cut){this.n=n;this.cut(game,outside)}else this.s+=dt
    const long=n===1&&secs[2]<.3?secs[1]+secs[2]:secs[n];this.aim(this.name,this.still?.5:min(1.25,this.s/long))
    // Never outside of its room.
    const r=room;this.at[0]=max(-r.x,min(r.x,this.at[0]));this.at[2]=max(-r.far,min(r.near,this.at[2]));return cut
  }
  /** Whether player p is left out of the picture: somebody else who stands right before the lens or between it and what it is about, until the next cut. */
  hides(p,i,c){
    if(this.gone.has(i))return true
    if(i===this.w&&!this.ball)return false
    const dx=this.on[0]-c.x,dz=this.on[2]-c.z,x=p.x-c.x,z=p.z-c.z,d=hypot(x,z),k=(x*dx+z*dz)/(dx*dx+dz*dz),off=hypot(x-dx*k,z-dz*k)
    // The goalkeeper belongs to the way of the ball.
    if(i===this.l||this.ball&&p===this.m.keeper?d<.7:d<1.45&&k>-.2||k>0&&k<.94&&off<.4+.15*k){this.gone.add(i);return true}
    return false
  }
}
