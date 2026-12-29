// Goal celebrations: the fourteen there are, which five of them are offered, and who goes where. What they look like is in moves-joy.mjs.
// They come from Chuti: a rickshaw ride, a boat race on dry land, a kite that gets cut, the snake dance, a drum that is not there.
//
// match.mjs asks begin() when one is chosen and run() in every step until the kick-off. It leaves its result with the players, and that is
// also all an online guest is told:
//   p.cel    the key of the celebration, only on the player who scored       p.celT   seconds since it began
//   p.part   what a friend does in it, a number of POSE in moves-joy.mjs      p.turn   1 or -1, which way round
import {X,Z,clamp,stride} from './match.mjs'
import {SIZE} from './engine/config.mjs'

/** id: its number, here, in moves-joy.mjs and on the line. time: how long it is worth looking at, in seconds. mates: how many friends it needs. */
export const CELEBRATIONS={
  knee:{id:4,label:'Knee slide',time:3.1,mates:0},flip:{id:5,label:'Backflip',time:2.6,mates:0},wheel:{id:6,label:'Cartwheel',time:3,mates:0},
  snake:{id:7,label:'Snake dance',time:4,mates:0},drum:{id:8,label:'Dhol',time:4,mates:1},kite:{id:10,label:'Kite',time:3.6,mates:0},
  six:{id:11,label:'Hit a six',time:3.5,mates:0},boat:{id:12,label:'Boat race',time:4.4,mates:2},rickshaw:{id:13,label:'Rickshaw',time:4,mates:1},
  heart:{id:14,label:'Heart',time:3.2,mates:0},listen:{id:15,label:'Listen',time:3.5,mates:0},spin:{id:16,label:'Spin',time:2.8,mates:0},
  huddle:{id:18,label:'Huddle',time:3.8,mates:2},photo:{id:19,label:'Photo',time:3.6,mates:2}
}
export const KEYS=Object.keys(CELEBRATIONS)
/** The celebration with a number, or '' for one that this page does not know. */
export const keyOf=id=>KEYS.find(k=>CELEBRATIONS[k].id===id)||''
// The computer's teams are short about it.
const SHORT=['knee','flip','wheel','snake','heart','listen','spin']
/** Seconds after a goal: when the buttons come, when one begins by itself if nobody has pressed, and when the computer's teams begin. */
export const OFFER=.35,ALONE=1.95,THEIRS=.75
const {sin,cos,abs,atan2,hypot,PI,min,max}=Math,TAU=PI*2,wrap=a=>atan2(sin(a),cos(a)),L=(a,b,k)=>a+(b-a)*k,S1=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
/** The five that are offered after this goal. All fourteen are shuffled like cards, by the names of those who play, and five are dealt after every goal:
 *  so they are the same on both sides of an online match, never the same twice running, and after three goals everybody has seen them all. */
export function offer(g){
  let s=7;for(const c of g.names.join())s=(s*33+c.charCodeAt(0))%1000003
  const a=[...KEYS],n=max(0,g.points[0]+g.points[1]-1);s+=11;for(let i=a.length-1;i>0;i--){s=s*16807%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return Array.from({length:5},(_,i)=>a[(n*5+i)%a.length])
}
// How long after the goal the play goes on at the latest: whoever scored himself has the most time for it, unless somebody else is waiting.
const most=g=>g.users[g.scorer?.team]?g.versus?6.4:8:3.6
/** Whether there is still time to choose one, or another one. */
export const choosing=g=>g.since>OFFER&&g.since<(g.versus?6.4:8)-2.4
/** What there is to hear, and what he shouts: [seconds since it began, what]. A word with a + is one of the lines of shouts.mjs. */
export const CUES={
  knee:[[0,'slide'],[.2,'cheer'],[1.3,'+goal']],
  flip:[[.4,'swing'],[.5,'ooh'],[1.08,'foot'],[1.35,'clap'],[1.4,'+goal']],
  wheel:[[.35,'swing'],[.7,'foot'],[1.15,'swing'],[1.5,'foot'],[1.95,'foot'],[2.05,'clap'],[2.1,'cheer']],
  snake:[[.35,'+snake']],
  drum:[[.5,'clap'],[2.1,'shout']],
  kite:[[.1,'whoosh'],[.6,'swing'],[1.4,'swing'],[2,'+kite'],[2.05,'cheer']],
  six:[[.66,'swing'],[.8,'bat'],[.95,'cheer'],[1.25,'+six'],[2,'clap']],
  boat:[[.1,'+heave'],[1,'oar'],[2,'+heave'],[2,'oar'],[3,'oar'],[4,'+heave'],[4,'oar'],[5,'oar']],
  rickshaw:[[0,'bell'],[.2,'+bell'],[1.7,'bell'],[3.2,'bell']],
  heart:[[.25,'cheer'],[.6,'clap']],
  listen:[[.25,'+hear'],[1,'ooh'],[1.9,'cheer'],[2,'clap']],
  spin:[[.3,'swing'],[.86,'foot'],[.9,'+goal'],[.95,'cheer']],
  huddle:[[.3,'cheer'],[1.6,'shout']],
  photo:[[.5,'+photo'],[1.5,'snap'],[2.6,'snap'],[2.7,'cheer']]
}
/** The ones with music, which stops with them. */
export const MUSIC={snake:'been',drum:'dance',boat:'dance',huddle:'dance'}

// ---- Who goes where. Directions are those of the match: yaw 0 looks at the camera (+z), PI/2 along +x.
const near=(p,s)=>hypot(p.x-s.x,p.z-s.z),to=(p,x,z)=>atan2(x-p.x,z-p.z)
const EDGE=.34,inX=v=>clamp(v,-X+EDGE,X-EDGE),inZ=v=>clamp(v,-Z+EDGE,Z-EDGE)
const PACE=3.1,BEND=.34,GLIDE=1.25/2.35
/** Cartwheels: how far round he is q seconds after he began (both turns together are 4 PI), and how far he has come by then, in lengths of the figure. ROLL: one whole turn. */
export const whirl=q=>{const u=clamp((q-.24)/1.72,0,1);return 2*TAU*L(u,S1(u),.45)}
// The way over the first foot is short, the one from there to the hands and over them is long. The second half is the first one backwards.
const WAY=[0,.10,.235,.43,.67,.91,1.12,1.295,1.45],half=a=>{const v=a/PI*8,i=min(7,Math.floor(v)),u=v-i,p=WAY[i-1]??-WAY[1],a0=WAY[i],a1=WAY[i+1],n=WAY[i+2]??2*WAY[8]-WAY[7],m0=(a1-p)/2,m1=(n-a0)/2;return a0+u*(m0+u*(3*(a1-a0)-2*m0-m1+u*(2*(a0-a1)+m0+m1)))}
export const ROLL=2*WAY[8],rolled=f=>{const n=Math.floor(f/TAU+1e-9),a=max(0,f-n*TAU);return n*ROLL+(a<PI?half(a):ROLL-half(TAU-a))}
/** Where the scorer runs to after his goal: out to where there is room for a party, and for a picture of it. The beaten goalkeeper stays where he is,
 *  so it is not beside him, and he is neither before it in the picture nor on the way to the middle. */
export function stage(x,z,gk,out){
  const wx=max(2,X-3),lo=-Z+min(2.3,Z*.4),hi=Z-min(2.5,Z*.4);x=out.x=clamp(x,-wx,wx);z=out.z=clamp(z,lo,hi);let least=Infinity
  for(let r=0;r<3.3;r+=.8)for(let i=0;i<(r?16:1);i++){
    const u=x+sin(i*TAU/16)*r,w=z+cos(i*TAU/16)*r;if(abs(u)>wx||w<lo||w>hi)continue
    const dx=gk.x-u,dz=gk.z-w,cost=r+max(0,2.4-hypot(dx,dz))*4+(dx*x<0?max(0,1.3-abs(dz))*1.5:0)+(abs(dx)<1&&dz>0&&dz<5?1:0);if(cost<least-1e-6){least=cost;out.x=u;out.z=w}
  }
  return out
}
const crammed=(g,s)=>abs(s.x)>X-2.1||s.z<-Z+1.5||s.z>Z-1.7||near(s,g.keeper(1-s.team))<1.8
// What still has to be finished before he can begin: he may lie on the ground.
const TIMERS=['kick','volley','scoop','feint','tap','roll','lunging','stun','dive','head','bike','grab','slide','hands','set','block','beaten','call']
const lying=p=>p.bike>.06||p.slide>.06||p.stun>.06||p.dive>.06||p.head>.3
/** How many friends are near enough to take part. */
export const friends=g=>{const s=g.scorer;return s?g.team(s.team).filter(p=>p!==s&&near(p,s)<15).length:0}
export function any(g,list=KEYS){const n=friends(g),l=list.filter(k=>k!==g.lastParty&&CELEBRATIONS[k].mates<=n);return l[Math.floor(Math.random()*l.length)]||'flip'}

/** One is chosen. Returns whether it is taken. It begins as soon as he is on his feet, and another one may follow it at any time. */
export function begin(g,kind){
  if(!Object.hasOwn(CELEBRATIONS,kind))return false
  const o=g.show;if(o&&o.kind===kind&&o.q<1.2||g.since>most(g)-2)return false
  g.scorer||=g.author();g.party=g.lastParty=kind;g.want=kind;g.joy=0;return true
}
function open(g,kind){
  const s=g.scorer,c=CELEBRATIONS[kind],id=c.id,v=hypot(s.vx,s.vz);for(const k of TIMERS)s[k]=0
  const mates=g.squad(s.team).filter(p=>p!==s&&(!p.gk||near(p,s)<9)).sort((a,b)=>near(a,s)+(a.gk?6:0)-near(b,s)-(b.gk?6:0))
  // He turns to whoever is watching, and a little to the goal he has scored in.
  const face=atan2(-.12*s.dir,1),o=g.show={kind,id,q:0,mates,x:s.x,z:s.z,face,head:face,gk:g.keeper(1-s.team),side:Math.random()<.5?1:-1,trail:[],ring:[],way:[],row:[],at:[],haste:[],off:[],over:[],met:false,v,go:0,from:face}
  if(id===6)o.side=s.x>0?1:-1                                  // toward the middle: his right is our left
  else if(id===12){
    // The boat points to the nearer end: there is room for the rest of it behind him. Unless the beaten goalkeeper is there.
    const bad=h=>{let c=0;for(let n=1;n<4;n++){const x=s.x-sin(h)*.8*n;c+=max(0,abs(x)-X+.5)*4+max(0,1.2-hypot(o.gk.x-x,o.gk.z-s.z))*3}return c},h=s.x>0?PI/2:-PI/2;o.head=bad(-h)<bad(h)-.3?-h:h
  }
  else if(id===13){
    // A wide bend with room all along it, away from the beaten goalkeeper, and he rather comes toward us than goes away.
    const gk=o.gk;let least=Infinity
    for(let i=0;i<24;i++)for(const side of [1,-1]){
      const a=i*TAU/24,way=[];let x=s.x,z=s.z,h=a,cost=abs(wrap(a-s.angle))*.25;for(const p of mates.slice(0,2))cost+=max(0,sin(a)*(p.x-s.x)+cos(a)*(p.z-s.z))*.16
      for(let q=0;q<3.9;q+=.3){way.push([x,z]);h+=side*BEND*.3;x+=sin(h)*PACE*.3;z+=cos(h)*PACE*.3;cost+=max(0,abs(x)-X+1.6)*3+max(0,abs(z)-Z+1.3)*3+max(0,2.2-hypot(gk.x-x,gk.z-z))*2-cos(h)*.16-abs(sin(h))*.1}
      if(cost<least){least=cost;o.head=a;o.side=side;o.way=way}
    }
  }else if(id===4){o.head=glideWay(g,s,face,v);o.v=clamp(v,5.4,6.2)}
  else if(id===18){
    // He has his place at the far side of the ring, so that his face is seen between the others. They close it in the order in which they stand.
    const in7=mates.slice(0,6),R=ring(in7.length+1);o.head=PI-o.side*.5;o.x=inX(s.x-sin(o.head)*R);o.z=min(inZ(s.z-cos(o.head)*R),Z-1.1)
    const b=p=>{const a=atan2(p.x-o.x,p.z-o.z)-o.head;return a-Math.floor(a/TAU)*TAU};o.ring=[s,...in7.sort((p,q)=>b(p)-b(q))]
  }
  o.from=o.head;o.ghost=[1,2].map(()=>({x:s.x,z:s.z}));o.all=[s,...mates,...(mates.includes(o.gk)?[]:[o.gk]),...(id===4||id===6?o.ghost:[])];for(const p of mates){p.part=0;p.partT=0;p.via=null}
  if(id!==18)share(o,s)
  Object.assign(s,{cel:kind,celT:0,turn:o.side});clear(g,o,s)
  const now=g.since;g.celebrateTill(min(most(g),max(now+g.delay,now+c.time+.15)))
  g.event('celebrate',s)
}
// The places next to him go to those who have the least way to them, and none of them through him.
const orders=l=>l.length<2?[l]:l.flatMap((p,i)=>orders([...l.slice(0,i),...l.slice(i+1)]).map(r=>[p,...r]))
const passes=(p,x,z,s)=>{const dx=x-p.x,dz=z-p.z,k=clamp(((s.x-p.x)*dx+(s.z-p.z)*dz)/(dx*dx+dz*dz||1),0,1);return hypot(p.x+dx*k-s.x,p.z+dz*k-s.z)}
function share(o,s){
  const k=min(3,o.mates.length);let best=null,least=Infinity
  for(const l of orders(o.mates.slice(0,k))){
    let cost=0;for(const [n,p] of l.entries()){spot(o,s,p,n);cost+=hypot(O.x-p.x,O.z-p.z)+(passes(p,O.x,O.z,s)<.75?2.2:0)+(p.gk&&n<2?4:0)}
    if(cost<least){least=cost;best=l}
  }
  if(best)o.mates.splice(0,k,...best)
  // Who would have to run across his slide comes after him instead, on his feet.
  if(o.id===4)for(const [n,p] of o.mates.slice(0,2).entries()){const dx=p.x-s.x,dz=p.z-s.z,side=(dx*cos(o.head)-dz*sin(o.head))*(n?-1:1);if(side<-.2&&dx*sin(o.head)+dz*cos(o.head)>-1)o.off[p.i]=true}
}
// Nobody who has just lost one stands in the middle of the other side's party, before it or right behind it in the picture. They have new places as soon as it begins.
function clear(g,o,s){
  // The places it takes, and how much room there has to be round them.
  const line=(dx,dz)=>{for(let k=0;k<=1;k+=.2)o.way.push([s.x+dx*k,s.z+dz*k])},r=o.id===4?2:o.id===6||o.id===13?2.2:3.3
  if(o.id===4)line(sin(o.head)*2.9,cos(o.head)*2.9);else if(o.id===6)line(-o.side*2*ROLL*SIZE,0);else if(o.id===12)line(-sin(o.head)*2.4,0);else if(o.id!==13)o.way.push([o.x,o.z])
  const off=(x,z)=>{let l=99;for(const [a,b] of o.way)l=min(l,hypot(x-a,z-b));return l}
  g.crowd();const at=g.huddle?.at;if(!at)return
  for(const p of g.team(1-s.team)){
    let best=null,least=Infinity
    for(const d of [0,.8,1.6,2.4,3.2,4.2,5.4])for(let i=0;i<(d?20:1);i++){
      const w=i*TAU/20,x=p.x+sin(w)*d,z=p.z+cos(w)*d;if(abs(x)>X-.6||abs(z)>Z-.6)continue
      let seen=0;for(const [a,b] of o.way)seen=max(seen,abs(x-a)<2.4?z>b+.6?3:z<b+1?1.8:0:0)
      const cost=d*.5+max(0,r-off(x,z))*4+max(0,off(p.x,p.z)-off((x+p.x)/2,(z+p.z)/2))*1.5+seen+(passes(p,x,z,s)<1.1&&d?2.5:0)+(g.players.some(q=>q!==p&&q.team===p.team&&at[q.i]&&hypot(at[q.i].x-x,at[q.i].z-z)<.9)?1.5:0)
      if(cost<least){least=cost;best={x,z}}
    }
    if(best)at[p.i]=best;o.haste[p.i]=off(p.x,p.z)<r*.7
  }
}
// Where he slides to: the way he runs, if we see his face then and there is room; else toward us, or along the line.
function glideWay(g,s,face,v){
  const run=atan2(s.vx,s.vz),gk=g.keeper(1-s.team),ways=[...(v>2.5&&cos(run)>-.35?[run]:[]),face,-s.dir*.7,s.dir*.5,-s.dir*1.2,-s.dir*1.62]
  return ways.find(a=>{
    for(const d of [1.2,3.1]){const x=s.x+sin(a)*d,z=s.z+cos(a)*d;if(abs(x)>X-.75||z>Z-.75||z<-Z+.75||hypot(gk.x-x,gk.z-z)<1)return false}
    return true
  })??(-s.dir*1.62)
}
// How wide a ring of m players is: everybody reaches the shoulders beside him.
const ring=m=>m<3?.4:.435/sin(PI/m)
const O={x:0,z:0,part:17,face:0,go:0,turn:1,ux:0,uz:0,ex:{x:0,z:0}}
// Friend n (0 is the nearest one): his place, what he does there, which way he looks. go: 1 he has to be right there, 2 he follows the trail.
function spot(o,s,p,n){
  const q=o.q,sd=n%2?-1:1,r=n>>1;O.go=0;O.part=n%3===1?1:17;O.turn=sd;O.face=null
  switch(o.id){
    case 12:O.x=s.x-sin(o.head)*.8*(n+1);O.z=s.z;O.part=12;O.face=o.head;O.go=1;break
    case 7:O.x=s.x+sd*(1.2+r*1.05);O.z=s.z-.4-r*.35;O.part=7;O.face=o.face;break
    // Not between him and the picture: to and fro on both sides of him, a little behind.
    case 8:{const a=sd*(1.2-r*.75+.4*sin(q*1.25+r)),d=1.4+r*.1;O.x=s.x+sin(a)*d;O.z=s.z-cos(a)*d*.9;O.part=9;O.go=1;break}
    case 18:{
      const i=o.ring.indexOf(p),m=o.ring.length;if(i<0){O.x=o.x+sd*1.9;O.z=o.z-1.1;break}
      const a=o.head+i/m*TAU+o.side*q*.27,R=ring(m);O.x=o.x+sin(a)*R;O.z=o.z+cos(a)*R;O.part=18;O.go=1;O.face=to(O,o.x,o.z);break
    }
    case 19:if(n<2){const two=o.mates.length>1;O.x=s.x+sd*(two?.42:.4);O.z=s.z-(two?.74:.42);O.part=24}else{O.x=s.x+sd*(.9+(r-1)*.75);O.z=s.z-.06;O.part=23}O.face=o.face;break
    case 13:{
      const i0=o.row.indexOf(p);n=i0<0?o.row.length:i0;if(i0<0||p.partT<.5)for(const q of o.mates)if(q!==p&&!o.row.includes(q)&&near(q,s)<near(p,s)-(i0<0?0:.1))n++
      const back=.64*(n+1),t=o.trail;let l=0,i=t.length-1;O.x=i<0?s.x:t[i][0];O.z=i<0?s.z:t[i][1];O.ux=sin(o.head);O.uz=cos(o.head)
      l=hypot(s.x-O.x,s.z-O.z);if(t.length){O.x=t[i][0];O.z=t[i][1]}
      for(;i>0;i--){const a=t[i],b=t[i-1],d=hypot(a[0]-b[0],a[1]-b[1])||1e-3;O.ux=(a[0]-b[0])/d;O.uz=(a[1]-b[1])/d;if(l+d>=back){const f=(back-l)/d;O.x=L(a[0],b[0],f);O.z=L(a[1],b[1],f);break}l+=d}
      if(i<=0){if(t.length){O.x=t[0][0];O.z=t[0][1]}O.x-=sin(o.from)*(back-l);O.z-=cos(o.from)*(back-l)}O.part=20;O.go=2;break
    }
    case 4:{const l=GLIDE*o.v*Math.pow(max(0,1-q/1.25),2.35),x=s.x+sin(o.head)*l,z=s.z+cos(o.head)*l;O.ex.x=x;O.ex.z=z;if(n<2&&!o.off[p.i]){O.x=x+sin(o.head+sd*1.78)*1.5;O.z=z+cos(o.head+sd*1.78)*1.5;O.part=4;O.face=o.head}else{const w=o.head+(n<2?PI-sd*.2:sd*2.45);O.x=x+sin(w)*1.95;O.z=z+cos(w)*1.95}break}
    case 6:{const c=o.x-o.side*min(2*ROLL,ROLL*.5+rolled(whirl(q)))*SIZE;O.x=c+sd*(.8+r*1.2);O.z=s.z-1.6-(r%2)*.4;O.face=n%2?o.face:null;break}
    default:O.x=s.x+sd*(r%2?.75:1.5)*(r>1?1.35:1);O.z=s.z-(r%2?1.4:.45);if(o.id===11)O.part=q>1.25?21:17;else if(o.id===10)O.part=22;else if(o.id===14&&n<2){O.part=14;O.face=o.face}
  }
  if(O.go!==2){O.x=inX(O.x);O.z=inZ(O.z)}if(O.face===null)O.face=to(O,s.x,s.z)
}
const steer=(p,vx,vz,dt,k=12)=>{const e=1-Math.exp(-dt*k);p.vx+=(vx-p.vx)*e;p.vz+=(vz-p.vz)*e}
// Turns him, as fast as somebody turns on his feet.
const face=(p,a,dt,k=11,most=9)=>{p.angle+=clamp(wrap(a-p.angle)*(1-Math.exp(-dt*k)),-most*dt,most*dt);p.fx=sin(p.angle);p.fz=cos(p.angle)}
// Where p runs to first on his way to a place: straight there, or past one of twelve points round somebody who stands in it. Returns how far it is in all.
const U={x:0,z:0},ROOM=.68
function past(p,x,z,others){
  const blocked=(ax,az,bx,bz)=>{
    const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1;let c=0
    for(const q of others)if(q!==p){const k=clamp(((q.x-ax)*dx+(q.z-az)*dz)/l,0,1),room=min(ROOM,hypot(ax-q.x,az-q.z)-.03,hypot(bx-q.x,bz-q.z)-.03),d=hypot(ax+dx*k-q.x,az+dz*k-q.z);if(d<room)c+=2+(room-d)*4}
    return c
  }
  const straight=hypot(x-p.x,z-p.z),v=p.via;let c=blocked(p.x,p.z,x,z),least=straight+c,far=straight;U.x=x;U.z=z;if(!c){p.via=null;return straight}
  let best=null;for(const q of others)if(q!==p)for(let i=0;i<12;i++){
    const u=q.x+sin(i*TAU/12)*.86,w=q.z+cos(i*TAU/12)*.86;if(abs(u)>X-.3||abs(w)>Z-.29)continue
    const l=hypot(u-p.x,w-p.z)+hypot(x-u,z-w);let cost=l+blocked(p.x,p.z,u,w)+blocked(u,w,x,z)-(v&&hypot(v.x-u,v.z-w)<.5?.25:0);for(const r of others)if(r!==p)cost+=max(0,.8-hypot(u-r.x,w-r.z))*8;if(cost<least){least=cost;far=l;best={x:u,z:w};U.x=u;U.z=w}
  }
  p.via=best;return far
}
// He runs to a place, round the others, and not over a place that somebody else reaches first.
function runTo(o,s,p,x,z,dt,fast=6.3){
  const all=[...o.all];for(const q of o.mates){const a=q!==p&&!q.part&&o.at[q.i];if(a&&o.id!==13&&near(q,a)<near(p,a))all.push(a)}
  const v=min(fast,past(p,x,z,all)*4.2+.4),dx=U.x-p.x,dz=U.z-p.z,d=hypot(dx,dz)||1
  steer(p,dx/d*v,dz/d*v,dt,9);if(hypot(p.vx,p.vz)>.8)face(p,atan2(p.vx,p.vz),dt,12)
}
function friend(g,o,p,n,dt){
  const s=g.scorer;spot(o,s,p,n);const d=hypot(O.x-p.x,O.z-p.z),v=hypot(p.vx,p.vz),on=p.part===O.part&&O.part>0
  p.partT=(p.partT||0)+dt;const at=o.at[p.i]||={x:0,z:0},fixed=hypot(O.x-at.x,O.z-at.z)<.5*dt;at.x=O.x;at.z=O.z
  if(O.part===4){
    // The two at his side go down on their knees as well, a moment later.
    if(on){const k=Math.exp(-dt*(p.partT<1?3.2:14));p.vx*=k;p.vz*=k;face(p,o.head,dt,8);return}
    if(o.q>.12+n*.16&&o.q<1.1&&d<3.4&&v>2.2&&passes(p,O.x,O.z,O.ex)>.8&&passes(p,O.x,O.z,s)>.8){p.part=4;p.partT=0;p.turn=O.turn;const k=min(3.3,7.4/(d||1));p.vx=(O.x-p.x)*k;p.vz=(O.z-p.z)*k;return}
    if(o.q>1.1)O.part=3
  }
  if(O.go===2){
    if(d>(p.part===20?1.5:.5)){runTo(o,s,p,O.x+O.ux*o.pace*.2,O.z+O.uz*o.pace*.2,dt,6.6);p.part=0;return}
    // With the ones in front of him, not after them.
    const k=min(8,3/(d||1)),v=hypot(s.vx,s.vz);steer(p,O.ux*v+(O.x-p.x)*k,O.uz*v+(O.z-p.z)*k,dt,22);if(hypot(p.vx,p.vz)>.5)face(p,atan2(p.vx,p.vz),dt,10);p.phase+=wrap(s.phase-p.phase)*(1-Math.exp(-dt*5));if(p.part!==20){p.partT=0;if(!o.row.includes(p)){let i=o.row.length;while(i&&o.row[i-1].partT<.5&&near(p,s)+.1<near(o.row[i-1],s))i--;o.row.splice(i,0,p)}}p.part=20;p.turn=O.turn;return
  }
  if(d<(on?.85:.42)||O.go&&d<.9){
    if(O.go||d>.14&&!on)steer(p,(O.x-p.x)*(O.go?5:3),(O.z-p.z)*(O.go?5:3),dt);else steer(p,0,0,dt)
    // As long as the scorer still runs out, a place next to him moves with him. Cartwheels are cheered on the way.
    if(on||hypot(p.vx,p.vz)<1.9&&(O.go||fixed||o.id===6)){if(!on)p.partT=0;p.part=O.part;p.turn=O.part===12||O.part===7||O.part===24||O.part===23?O.turn:1;face(p,O.face,dt)}
    return
  }
  p.part=0
  // Nobody runs across right in front of somebody who turns cartwheels. Who can be over in good time goes at once, and is not between him
  // and the camera any more. The others wait on their side of the line until he is past.
  if(o.id===6&&p.z>s.z-.9){
    const gone=rolled(whirl(o.q)),left=(2*ROLL-gone)*SIZE,ahead=(s.x-p.x)*o.side
    if(left>.3&&ahead>-1.2&&ahead<left+1.2){
      if(o.over[p.i]===undefined){let t=0;while(t<2&&(rolled(whirl(o.q+t))-gone)*SIZE<ahead-1.3)t+=.05;o.over[p.i]=t>(p.z-s.z+.9)/4.6+.25}
      if(o.over[p.i]||p.z<=s.z&&(p.z<=s.z-.35||ahead>=1.6))runTo(o,s,p,p.x,s.z-1.6,dt);else runTo(o,s,p,p.x+o.side*.5,s.z+1.5,dt)
      return
    }
  }
  runTo(o,s,p,O.x,O.z,dt)
}
function lead(g,o,s,dt){
  const q=o.q;let want=o.face,slow=9
  // Where a slide or a cartwheel will be next is not free either.
  const ahead=(x,z,l)=>o.ghost.forEach((e,i)=>{const d=min(l,1.1*(i+1));e.x=s.x+x*d;e.z=s.z+z*d})
  switch(o.id){
    case 4:{const v=q<1.25?o.v*Math.pow(1-q/1.25,1.35):0;s.vx=sin(o.head)*v;s.vz=cos(o.head)*v;slow=0;want=o.head;ahead(sin(o.head),cos(o.head),GLIDE*o.v*Math.pow(max(0,1-q/1.25),2.35));break}
    case 6:{ahead(-o.side,0,(2*ROLL-rolled(whirl(q)))*SIZE);if(q<.2)slow=30;else{s.vx=-o.side*(rolled(whirl(q))-rolled(whirl(q-dt)))/dt*SIZE;s.vz=0;slow=0}break}
    case 12:want=o.head;break
    case 13:{
      const ax=s.x+sin(o.head)*2.6,az=s.z+cos(o.head)*2.6;let w=o.side*BEND;if(abs(ax)>X-1.5||abs(az)>Z-1)w=clamp(wrap(to(s,0,0)-o.head)*4,-2.4,2.4)
      if(!o.go&&(q>.85||q>.25&&(!o.mates.length||o.mates.some(p=>p.part===20&&p.partT>.12))))o.go=q
      if(o.go)o.head+=w*dt;o.pace=o.go?PACE*S1((q-o.go)/.5):0;steer(s,sin(o.head)*o.pace,cos(o.head)*o.pace,dt,12);slow=0;want=o.head;const l=o.trail.at(-1);if(!l||hypot(s.x-l[0],s.z-l[1])>.1){o.trail.push([s.x,s.z]);if(o.trail.length>90)o.trail.shift()}break
    }
    case 18:{spot(o,s,s,0);steer(s,(O.x-s.x)*4,(O.z-s.z)*4,dt);slow=0;want=O.face;break}
    case 15:want=o.face+(q%3<1.5?-.35:.35)*-o.side;break
  }
  if(slow)steer(s,0,0,dt,slow);face(s,want,dt)
}
// He runs out from the goal line, the corner or the wall, his arms up.
function run0(g,s,dt){
  // Decided once, so that he does not think again on the way.
  const W=g.stage||=stage(s.x+s.vx/4.5,s.z+s.vz/4.5,g.keeper(1-s.team),{}),x=W.x-s.x,z=W.z-s.z,d=hypot(x,z);if(!crammed(g,s)&&!s.outing||d<.12){s.outing=0;return null}
  s.outing=1;const v=min(5.4,past(s,W.x,W.z,[g.keeper(1-s.team)])*4.5),l=hypot(U.x-s.x,U.z-s.z)||1;steer(s,(U.x-s.x)/l*v,(U.z-s.z)/l*v,dt,7);if(hypot(s.vx,s.vz)>1)face(s,atan2(s.vx,s.vz),dt,9);s.x=clamp(s.x+s.vx*dt,-X+.28,X-.28);s.z=clamp(s.z+s.vz*dt,-Z+.27,Z-.27);const w=hypot(s.vx,s.vz);s.phase+=dt*w*TAU/stride(w);s.aside*=Math.exp(-dt*10);return [s]
}
/** One step after a goal. Returns the players it has moved: the others are left to match.mjs. */
export function run(g,dt){
  const s=g.scorer;if(!s)return null
  // Nobody has pressed: one begins by itself. Those who do it alone have pressed nothing at all.
  if(g.joy&&g.since>=g.joy){g.joy=0;begin(g,any(g,g.users[s.team]?offer(g):SHORT))}
  if(g.want){if(lying(s)||!g.show&&crammed(g,s)&&(g.cram=(g.cram||0)+dt)<.7)g.delay=max(g.delay,.8);else{const k=g.want;g.want='';open(g,k)}}
  const o=g.show;if(!o){if(lying(s)){g.stage=null;return null}return run0(g,s,dt)}
  o.q+=dt;s.celT=o.q;s.turn=o.side;lead(g,o,s,dt);let here=0
  for(const [n,p] of o.mates.entries()){
    if(p.stun||p.slide||p.bike||p.dive){p.part=0;continue}
    friend(g,o,p,n,dt);if(p.part>3&&p.part!==17)here++;p.celT=p.part===4?p.partT:o.q
  }
  // Friends have come from far away: it goes on until everybody has seen them.
  const need=CELEBRATIONS[o.kind].mates;if(need&&!o.met&&here>=min(need,o.mates.length)){o.met=true;g.celebrateTill(min(max(4.4,most(g)),g.since+2.8))}
  const all=[s,...o.mates.filter(p=>!p.stun&&!p.slide&&!p.bike&&!p.dive)]
  // Nobody runs through anybody.
  for(const p of all)if(p!==s&&!p.part)for(const q of all)if(q!==p){const dx=p.x-q.x,dz=p.z-q.z,d=hypot(dx,dz)||1e-3,at=o.at[p.i],k=(q.part||q===s?min(.66,at?hypot(at.x-q.x,at.z-q.z)-.03:1):.6)-d;if(k>0){p.vx+=dx/d*k*24*dt*(q.part||q===s?6:3);p.vz+=dz/d*k*24*dt*(q.part||q===s?6:3)}}
  for(const p of all){
    p.x=clamp(p.x+p.vx*dt,-X+.28,X-.28);p.z=clamp(p.z+p.vz*dt,-Z+.27,Z-.27);const v=hypot(p.vx,p.vz);p.phase+=dt*v*TAU/stride(v);p.aside*=Math.exp(-dt*10)
  }
  return all
}
