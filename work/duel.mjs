// Duels. A tackle on the ball carrier and a shot at the goalkeeper turn into a short scene in slow motion. A person has one press in it, at the
// moment that a bar shows him (bar.mjs, duel-hud.mjs): he stops a ball in a green field.
// Against the computer that is all there is to it: in the green he wins. Nothing is decided by dice after that. How hard a scene is shows in the
// length of the green (see length), and what the computer does is settled when he has pressed, so nobody ever waits for it or sees it aim.
// Two people online have the same green, and whoever is nearer to its middle wins.
// The better the winner's timing, the better the move he does (skills.mjs), and it is another one every time.
// The match runs slower while a duel lasts (game.speed), so everything that depends on the match slows down by itself.
// The scene also moves the two players and the ball: smoothly to their places for the beat, and out of it as the winner deserves.
// The fields of game.duel are described where they are made, in begin().
import {X,Z,MOUTH,BAR,R,POST,G,CURL,clamp,integrate,boundaries} from './physics.mjs'
import {DIVE,SLIDE,stride,keepOff} from './match.mjs'
import {START,stage,places,pick,skill,lasts,speedAt,turned,when,flipped} from './skills.mjs'
import {deal,shot as shotOf,airborne,hopped} from './moves-shots.mjs'
import {choose,saved} from './moves-saves.mjs'
export const LEAD=.45,PERFECT=.04,GOOD=.13,POOR=.22
// So long before a beat the clock of a scene shows real seconds again, whatever it did until then (see clock).
export const EVEN=.34
// A held kick that was let go in the green of the power bar makes the gold of the shooter's bar in the scene this many times as wide.
export const WIDE=1.7
// Against the computer the green of a person is this many times as long, on Easy, Normal and Hard. After every duel he loses it grows by the first of
// FORM, at most three times; after every one he wins it shrinks by the second, at most four times.
export const HELP=[1.5,1.15,.84],FORM=[.15,.06]
// How often a person who missed the green gets away with it all the same: just beside it, and further off.
export const LUCK=[[.45,.3,.15],[.2,.1,.05]]
// And how often a first-time shot goes in that was struck just beside its moment.
const VOLLEY=[.8,.65,.5]
// Seconds a person runs faster after winning a tackle with a perfect press: with the first one, the second in a row, the third and all after it.
export const BOOST=[2.2,3,4]
// How good the computer is in a scene on Easy, Normal and Hard: how often perfect, good, and poor; the rest misses. A better shot of his leaves the
// goalkeeper a shorter green, and when he wins, his move is a better one.
export const NERVES=[[.04,.2,.44],[.1,.4,.36],[.2,.5,.24]]
// Real seconds that a scene waits longer for its beat than its clock says, at least and at most: nobody can learn the moment by heart. First for a
// scene from its beginning, then for a shortened one. And how much later than the ball needs the goalkeeper's beat comes.
export const HOLD=[[.25,.95],[.35,.8]],REACT=[0,.45]
// Seconds of play after a duel in which nobody can start a new tackle, and the longest wait for a press from far away.
export const TRUCE=1.2,PATIENCE=.55
// A tackle within this many seconds of play after a scene is settled at once, without one of its own. A shot always gets its scene.
export const SETTLE=4.5
// A scene that follows soon after the last one, or the fifth and later of its kind in a match, skips its first part.
export const AGAIN=8,FULL=4,SKIP={tackle:.3,slide:.3,shot:.25}
const BOLD=[6.5,4.8,3.8],BREATH=3
// At the verdict everything stops for a blink: HIT. Once a person has pressed the clock runs RUSH times as fast to the beat.
const HIT=.07,STOP=.12,RUSH=3
// How long the one who was beaten is out of the match after the scene, at least: the better the press that beat him, the longer.
const DAZED={perfect:1.15,good:.85}
const SLOW=.2,HANG=.04,IN=.16,OUT=.45
// Where the two stand when it is decided, measured from the ball: see START in skills.mjs. The computer's shooter begins his scene WIND seconds before the strike.
const AHEAD=-START.a,APART=START.d+AHEAD,FOOT=START.slide,WIND=.5
// A goalkeeper meets the man with the ball this far in front of his line, and not far beside the middle: whoever gets past him has the goal before him.
const RUSH_OUT=2.9,ASIDE=1
export const begin=(id,kind,a,d,human,x,z,from=0)=>({
  id,kind,                 // a new number for each duel; 'tackle', 'slide' or 'shot'
  a,d,                     // numbers of the players: a has the ball or shoots, d tackles or keeps goal
  human,                   // [a,d]: whether a person plays that side
  wait:[0,0],              // real seconds added before the beat of a tackle or shot, and before the goalkeeper's: the clock runs slower for them
  seed:0,                  // the bar follows from this number, the same one on both screens (bar.mjs)
  x,z,                     // where it happens on the pitch
  from,                    // the clock starts here: above 0 when a scene is shortened, and at the strike for a first-time shot
  t:from,                  // the clock of the scene: real seconds, this does not slow down
  beat:kind==='shot'?[1,2.15]:[1.05,1.05], // [a,d]: the perfect moment to press, on that clock. The goalkeeper's follows from the way the
                           // ball has to fly (see FLIGHT) and is settled before the last `lead` seconds
  lead:LEAD,               // a press counts from this long before the beat on
  gate:[1,1],              // [a,d]: how many times as wide as usual the gold on his bar is
  size:[1,1],              // [a,d]: how many times as long as usual his green is, with everything that belongs to it
  err:[null,null],         // [a,d]: how many seconds too early (-) or too late (+) he pressed; null: not yet, or he is the computer's
  grade:['',''],           // [a,d]: 'perfect', 'good', 'poor' or 'miss', once known. The computer's is dealt out
  move:0,                  // tackle, slide, once decided: the number of the move that ends it (skills.mjs)
  style:0,                 // a shot: the number of the way he strikes it (moves-shots.mjs), known from the start. Tools ask for one with game.style
  save:0,                  // a shot: the number of the way the goalkeeper goes for it (moves-saves.mjs), known from the strike on, or game.save
  win:-1,done:-1,          // 0: a wins, 1: d wins, -1: open; and when it was decided
  end:kind==='shot'?3:2.5, // when the scene is over; settled with the verdict
  cut:0,                   // a shot has two parts: 0 the shooter's, 1 the goalkeeper's
  struck:kind==='shot'&&from>=1, // a shot: the ball has left the foot
  at:null,                 // a shot: {x,y,z} where glove and ball meet at beat[1]. Known from the strike on; a shooter who presses
                           // after the strike can still move it, until beat[0]+POOR
  hand:0,                  // a shot: the goalkeeper's side to which he goes for it: 1 his right, -1 his left, 0 it comes at him
  out:'',                  // how it ended: 'steal' or 'past' (tackle, slide), 'hold', 'push' or 'goal' (shot)
  nx:0,nz:0,pa:null,pb:null, // unless the ball is in the air already: the way the carrier or shooter looks at the beat, and the ways of him
                           // and of the ball there, which end at (x1,z1)
  flip:false,              // tackle, slide: played mirrored, so that the winner comes out where there is room (see stage() in skills.mjs)
  turn:0                   // tackle, slide, once decided: how far the winner's way out bends to his left, in radians
})
/** How good a press with an error of e seconds is. gate, size: see the duel. */
export const grade=(e,gate=1,size=1)=>e===null?'miss':(e=Math.abs(e)/size,e<=PERFECT*gate?'perfect':e<=GOOD?'good':e<=POOR?'poor':'miss')
/** How good the press of side i was. */
export const mark=(u,i)=>grade(u.err[i],u.gate[i],u.size[i])
/** Whether one person plays against the computer. */
export const solo=u=>u.human[0]!==u.human[1]
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const STEPS=[0,PERFECT,GOOD,POOR,.34]
/** What the computer does in a scene, as the error of a press. */
export const guess=game=>{let r=Math.random(),i=0;for(const n of NERVES[game.level])if((r-=n)<0)break;else i++;return (Math.random()<.5?-1:1)*(STEPS[i]+(STEPS[i+1]-STEPS[i])*Math.random())}
// How long the green of a person is who plays against the computer. Everything that makes a scene easier or harder is in here, so he sees it.
function length(game,u,me){
  const p=game.players[u.a],f=game.form[game.players[me?u.d:u.a].team]
  let n=HELP[game.level]*(1+(f<0?Math.min(3,-f)*FORM[0]:-Math.min(4,f)*FORM[1]))*(.92+.16*Math.random())
  // From far out it is harder to beat the goalkeeper, and a better shot is harder to save.
  if(u.kind==='shot')n*=me?{perfect:.74,good:.9,poor:1.1,miss:1.25}[grade(u.err[0])]:clamp(1.22-.05*Math.hypot(p.dir*X-game.b.x,game.b.z),.5,1)
  return clamp(n,.45,2.2)
}
const between=([a,b])=>a+(b-a)*Math.random()
const unit=(x,z)=>{const m=Math.hypot(x,z)||1;return [x/m,z/m]}
// Match time that has passed t seconds into the scene, while it slows down from full speed to SLOW.
const passed=t=>{const k=clamp(t/IN,0,1);return t-(1-SLOW)*(IN*(k*k*k-k*k*k*k/2)+Math.max(0,t-IN))}
// A smooth way from one place and speed to another in S seconds of match time.
const way=(x,z,vx,vz,x1,z1,vx1,vz1,S)=>({x,z,vx,vz,x1,z1,vx1,vz1,S})
const spot={x:0,z:0,vx:0,vz:0}
function along(w,s){
  const k=clamp(s/w.S,0,1),k2=k*k,k3=k2*k,h0=2*k3-3*k2+1,h1=k3-2*k2+k,h2=1-h0,h3=k3-k2
  const d0=6*(k2-k)/w.S,d1=3*k2-4*k+1,d3=3*k2-2*k
  spot.x=h0*w.x+h1*w.S*w.vx+h2*w.x1+h3*w.S*w.vx1;spot.z=h0*w.z+h1*w.S*w.vz+h2*w.z1+h3*w.S*w.vz1
  spot.vx=d0*(w.x-w.x1)+d1*w.vx+d3*w.vx1;spot.vz=d0*(w.z-w.z1)+d1*w.vz+d3*w.vz1
  return spot
}
// ---- Starting
const calm=p=>{for(const k of ['feint','roll','lunging','kick','volley','head','scoop','tap'])p[k]=0}
/** Starts a duel between player a (ball) and player d. err: the error of a shooter whose timing is known already (a first-time shot). */
export function start(game,kind,a,d,err=null){
  const p=game.players[a],q=game.players[d],person=o=>!!game.users[o.team],late=err!==null
  const often=++game.scenes[kind]>FULL,soon=!late&&(often||game.elapsed-game.duelled<AGAIN)
  const his=kind==='shot'&&!person(p)
  const u=game.duel=begin(++game.duelCount,kind,a,d,[person(p),person(q)],(p.x+q.x)/2,(p.z+q.z)/2,late?1:his?1-WIND:soon?SKIP[kind]:0)
  // The computer's shot is settled from the start, because the goalkeeper's green depends on it.
  if(late)u.err[0]=err;else if(his)u.err[0]=guess(game)
  const me=u.human[0]?0:1;if(solo(u)&&(me||!late))u.size[me]=length(game,u,me);if(!game.level)u.lead=LEAD*.8
  u.seed=Math.floor(Math.random()*1e6);if(!game.steady)u.wait=[late||his?0:between(HOLD[+soon])+(game.level?0:.25),between(REACT)]
  u.pace=1;u.since=game.elapsed-game.duelled;u.S=passed(u.beat[0]-u.from)
  game.idle();game.receiver=null;game.air=null;game.volley=null
  if(kind==='shot'){if(late){u.style=airborne(p.kind);join(game,u)}else approach(game,u,p)}else{game.pending=null;meet(game,u,p,q)}
  game.event('duel',p);return u
}
// Works out where the two of them and the ball will be at the beat of a tackle: face to face, near where their own runs take them.
function meet(game,u,p,q){
  const b=game.b,S=u.S,slide=u.kind==='slide';calm(p);if(!slide)calm(q)
  if(game.owner!==p){game.owner=game.hit=p;p.hands=0;Object.assign(b,{x:p.x+p.fx*AHEAD,z:p.z+p.fz*AHEAD,y:R,vx:0,vy:0,vz:0})}
  // The line between them. A man caught from behind turns half way round to it, and the tackler comes round the other half.
  const from=Math.atan2(q.x-p.x,q.z-p.z);let turn=from-p.angle;turn=Math.atan2(Math.sin(turn),Math.cos(turn))
  const axis=p.angle+turn*(Math.abs(turn)<1.2?1:clamp(1-(Math.abs(turn)-1.2)*.3,.45,1)),nx=Math.sin(axis),nz=Math.cos(axis)
  const far=slide?AHEAD+FOOT:APART,half=far/2
  // Half way between the places where each of them would come to a stop by himself.
  let cx=(p.x+q.x+(p.vx+q.vx)*S*.5)/2,cz=(p.z+q.z+(p.vz+q.vz)*S*.5)/2
  const wx=X-.75-Math.abs(nx)*half,wz=Z-.75-Math.abs(nz)*half;cx=clamp(cx,-wx,wx);cz=clamp(cz,-wz,wz)
  if(q.gk){cx=p.dir*Math.min(p.dir*cx,X-RUSH_OUT);cz=clamp(cz,-ASIDE,ASIDE)}
  const ax=cx-nx*half,az=cz-nz*half
  u.x=cx;u.z=cz;u.nx=nx;u.nz=nz
  // Whoever wins comes past on the side from which the match is seen, so that the other one never hides him: on the carrier's left (nz,-nx), or, played
  // mirrored, on his right. With a wall there: the other way round.
  const room=s=>Math.min(X-Math.abs(cx+nz*s*1.6),Z-Math.abs(cz-nx*s*1.6)),left=room(1),right=room(-1)
  u.flip=nx>0?right>1.1||right>left:left<=1.1&&left<right
  u.pa=way(p.x,p.z,p.vx,p.vz,ax,az,0,0,S);u.pd=way(q.x,q.z,q.vx,q.vz,cx+nx*half,cz+nz*half,0,0,S)
  u.pb=way(b.x,b.z,b.vx,b.vz,ax+nx*AHEAD,az+nz*AHEAD,0,0,S);u.y=b.y
  if(slide){if(!q.slide)Object.assign(q,{slide:SLIDE,slideWait:SLIDE+.45,slideV:6.5,swept:0});q.sx=-nx;q.sz=-nz;u.slid=SLIDE-q.slide}
}
// The shooter's last step to the ball, which slows down for him.
function approach(game,u,p){
  const b=game.b,S=u.S,w=game.pending
  if(game.owner!==p){game.owner=game.hit=p;p.hands=0;Object.assign(b,{x:p.x+p.dir*.5,z:p.z,y:R,vx:0,vy:0,vz:0})}
  if(w?.p!==p)game.pending={p,a:'shot',x:p.dir,z:0,power:.6,perfect:false,span:1,remaining:1,prep:0,chosen:null}
  game.pending.ttl=9;u.power=game.pending.power;if(game.pending.perfect&&u.human[0])u.gate[0]=WIDE
  const k=game.keeper(1-p.team),z=game.pending.z;u.side=Math.abs(z)>.15?Math.sign(z):k.z>p.z*.15?-1:1
  // Room for the ball to fly, also when he is almost at the goalkeeper's feet.
  const near=plane(k)+k.dir*1.3,x1=clamp(p.dir>0?Math.min(near,b.x+b.vx*S*.5):Math.max(near,b.x+b.vx*S*.5),-X+.7,X-.7),z1=clamp(b.z+b.vz*S*.5,-Z+.5,Z-.5),[fx,fz]=unit(p.dir*X-x1,u.side*1.2-z1)
  u.style=game.style||deal(p.dir*(p.dir*X-x1),z1);const s=shotOf(u),foot=(p.strikeFoot||1)*s.beside
  u.pb=way(b.x,b.z,b.vx,b.vz,x1,z1,b.vx*.15,b.vz*.15,S);u.y=b.y
  u.pa=way(p.x,p.z,p.vx,p.vz,x1-fx*s.reach-fz*foot,z1-fz*s.reach+fx*foot,fx*s.pace,fz*s.pace,S);u.nx=fx;u.nz=fz
  calm(p)
}
// ---- One step
// The part of the clock before beat i that u.wait[i] draws out. It goes slower and slower, then faster again, and is as fast as real time EVEN
// seconds before the beat. Too short a part is left alone.
const stretch=(u,i)=>i?[u.beat[0]+POOR,u.beat[1]-EVEN]:[u.from,u.beat[0]-EVEN]
const drawn=(u,i)=>{const [a,b]=stretch(u,i);return b-a<.1?0:u.wait[i]}
/** How far the clock of a scene goes on in dt seconds. At the verdict it all but stops for a blink, which is felt as a hit. */
export function clock(u,dt){
  if(u.done>=0)return u.t<u.done+HIT*STOP?dt*STOP:dt
  const i=+(u.kind==='shot'&&u.t>=u.beat[0])
  // Whoever plays against the computer has pressed: there is nothing more to wait for.
  const me=u.human[0]?0:1;if(solo(u)&&u.err[me]!==null&&(u.kind!=='shot'||me===i)&&u.t<u.beat[me])return Math.max(dt,Math.min(dt*RUSH,u.beat[me]-u.t))
  const [a,b]=stretch(u,i),w=u.t>a&&u.t<b?drawn(u,i):0
  return w?dt/(1+w/(b-a)*(1-Math.cos(2*Math.PI*(u.t-a)/(b-a)))):dt
}
/** Real seconds from now to the beat of side i, below 0 after it. For the goalkeeper only once the ball is on its way. */
export function left(u,i){
  const n=u.kind==='shot'?i:0,[a,b]=stretch(u,n),k=clamp((u.t-a)/(b-a||1),0,1)
  return u.beat[i]-u.t+(k<1?drawn(u,n)*(1-k+Math.sin(2*Math.PI*k)/(2*Math.PI)):0)
}
/** One step of the duel. dt is real time. Returns how much time passes for the match. */
export function run(game,dt){
  const u=game.duel,shot=u.kind==='shot',lag=u.human.map((h,i)=>h?wait(game,u,i):0),q=clock(u,dt);u.t+=q
  const over=i=>!u.human[i]||u.err[i]!==null||u.t>=u.beat[i]+POOR*u.size[i]+lag[i]
  if(shot&&game.phase==='play'){
    if(u.t>=u.beat[0]&&!u.struck){u.struck=true;strike(game,u,over(0))}
    else if(u.struck&&!u.sure&&over(0))send(game,u,true)
  }
  if(u.done<0&&u.t>=u.beat[1]&&over(0)&&over(1))decide(game,u)
  if(shot&&u.done<0)u.cut=+(u.t>u.beat[0]+.12)
  if(u.t>=u.end&&u.done>=0){finish(game,u);return dt}
  // Slow until the beat; almost still while the verdict is open; and back to full speed at the end. A move has a pace of its own.
  let want=SLOW
  if(u.done>=0&&u.t<u.done+HIT*STOP)want=.02
  else if(u.done>=0)want=shot?SLOW+(1-SLOW)*ease(u.end-OUT,u.end,u.t):speedAt(skill(u),u.t-u.done)
  else if(shot&&u.struck)want=!u.sure||u.t>=u.beat[1]?HANG:flight(u)
  else if(u.t>=u.beat[0])want=HANG
  else want=1+(SLOW-1)*ease(0,IN,u.t-u.from)
  u.pace=u.done<0&&(!u.struck||!u.sure||u.t>=u.beat[1])&&u.t<u.beat[0]?want:want<=HANG&&u.done>=0?want:u.pace+clamp(want-u.pace,-9*dt,(u.done<0?9:25)*dt)
  // While the clock runs slower for a wait, or faster after a press, so does the match.
  const slow=u.done<0&&dt>0?q/dt:1;game.speed=u.pace*slow;return dt*u.pace*slow
}
// An online guest's press needs time to arrive: his error is measured on his own screen, and the scene hangs a little for it.
const delay=game=>game.versus&&!game.mirror?(game.inputs[1].rtt||0)/1000:0
const wait=(game,u,i)=>game.versus&&!game.mirror&&game.players[i?u.d:u.a].team===1?Math.min(PATIENCE,delay(game)+.08):0
/** Somebody pressed. side: his team. err: what an online guest measured on his own screen. id: the duel he means. */
export function press(game,side,err=null,id=null){
  const u=game.duel;if(!u||id!==null&&id!==u.id)return false
  const i=game.players[u.a].team===side?0:1,away=side===1?delay(game):0,now=-left(u,i),seen=now-away
  // The tap that started the scene, or a double tap, is not a press yet. And once the ball is on its way for good the shooter is too late.
  if(!u.human[i]||u.err[i]!==null||u.done>=0||!i&&u.sure||seen<-u.lead||seen<u.from+.3-u.beat[i])return false
  // His own measurement counts as far as it can be true: not later than now, and not much older than the delay explains.
  u.err[i]=away||game.versus&&side===1&&!game.mirror?typeof err==='number'&&Number.isFinite(err)?clamp(err,now-away-.25,now+.03):seen:seen
  game.event('duelpress',game.players[i?u.d:u.a]);return true
}
function decide(game,u){
  const alone=solo(u),me=u.human[0]?0:1,side=i=>game.players[i?u.d:u.a].team,shot=u.kind==='shot'
  u.grade=[0,1].map(i=>u.human[i]?mark(u,i):grade(u.err[i]??guess(game)))
  for(const i of [0,1])if(u.human[i]){const ace=u.grade[i]==='perfect';game.streak[side(i)]=ace?game.streak[side(i)]+1:0;if(ace)game.stats[side(i)].aces++}
  if(alone){
    // In the green he wins. A first-time shot has no bar in the scene: the green of its power bar counts as perfect, and beside it he may still be lucky.
    const g=u.grade[me],first=shot&&!me&&u.from>=1,odds=g==='perfect'||g==='good'&&!first?1:(g==='good'?VOLLEY:LUCK[+(g==='miss')])[game.level]
    u.win=Math.random()<odds?me:1-me
    const f=game.form[side(me)];game.form[side(me)]=u.win===me?Math.max(1,f+1):Math.min(-1,f-1)
  }else{
    const e=u.err.map(v=>v===null?9:Math.abs(v));u.win=e[0]<=e[1]?0:1
    // Both missed their moment: the carrier keeps the ball, and a shot is as good as any other.
    if(e[0]>POOR&&e[1]>POOR)u.win=shot?+(Math.random()<.82-(u.hand?.1:0)):0
  }
  u.done=u.t
  if(shot){u.end=u.t+(u.win?1.25:.95);keep(game,u)}else{part(game,u);u.end=u.t+lasts(skill(u))}
  const w=game.players[u.win?u.d:u.a];game.stats[w.team].duels++;game.event('duelwin',w)
}
function finish(game,u){
  // Scenes that come thick and fast are tiring: a carrier who has beaten his man is safe for longer when the last scene was not long ago.
  const rest=TRUCE+(u.out==='past'?BREATH*clamp(1-(u.since-2)/7,0,1):0)
  game.duel=null;game.speed=1;game.duelled=game.elapsed;game.truce=rest
  // The computer gathers his courage before he goes in on a person again, longest when he has just been beaten.
  game.nerve=Math.max(SETTLE,BOLD[game.level]*(.6+Math.random()*.8)*(u.out==='past'?1:.6))
  // A perfect press is paid for: his whole side gets its breath back, and a man who won a tackle with it runs faster for a while.
  const w=game.players[u.win?u.d:u.a],ace=u.human[u.win]&&u.grade[u.win]==='perfect'
  if(ace)for(const o of game.team(w.team)){o.energy=1;o.tired=false}
  if(u.kind==='shot')return
  // Somebody who won it on the ground is only just getting up; everybody else is running already.
  const go=skill(u).go??1,l=game.players[u.win?u.a:u.d],b=game.b
  if(u.empty){tapIn(game,w,l);return}
  // He runs on the way he looks, the ball a step ahead of him. The other one lies on the ground, and nobody pushes him about.
  w.fx=Math.sin(w.angle);w.fz=Math.cos(w.angle);if(!w.gk){w.vx=w.fx*3.8*go;w.vz=w.fz*3.8*go;b.vx=w.fx*4.3*go;b.vz=w.fz*4.3*go}
  // Next to a wall he turns off it with the ball.
  if(Math.abs(b.x)>X-1.3&&b.x*b.vx>0){b.vx*=-.4;w.vx*=.2}if(Math.abs(b.z)>Z-1.1&&b.z*b.vz>0){b.vz*=-.4;w.vz*=.2}
  l.vx=l.vz=0;game.fallen=l
  w.safe=Math.max(w.safe,rest);if(!w.gk)w.burst=ace?BOOST[Math.min(game.streak[w.team],BOOST.length)-1]:.9
  // Whoever lost his man to the ground goes on with another one.
  if(game.users[l.team]===l){const m=game.closest(game.team(l.team).filter(o=>o!==l&&!o.stun&&!o.slide),game.b);if(m)game.control(m)}
}
// The goalkeeper is beaten and the goal is empty: he rolls the ball in.
function tapIn(game,w,k){
  const b=game.b,z=clamp(b.z*.35,-MOUTH*.5,MOUTH*.5),dx=w.dir*X-b.x,dz=z-b.z,m=Math.hypot(dx,dz)||1
  w.fx=dx/m;w.fz=dz/m;w.vx=w.fx*3.2;w.vz=w.fz*3.2;k.vx=k.vz=0;game.fallen=k
  b.y=Math.max(b.y,R);game.launch(w,dx,dz,8.5,.5,'shot');b.spin=0;b.through=true;b.beat=k;k.set=0;w.burst=.9
}
// ---- Tackles: how it ends
function part(game,u){
  const p=game.players[u.a],q=game.players[u.d],w=u.win?q:p,l=u.win?p:q,b=game.b,k=game.inputs[w.team],look=u.win?-1:1
  // Which move it is: the better his timing, the better. Near a wall only one that has the room.
  const side=u.flip?-1:1,free=(f,s)=>Math.min(X-.45-Math.abs(b.x+f*u.nx+s*side*u.nz),Z-.4-Math.abs(b.z+f*u.nz-s*side*u.nx))
  u.move=u.want||pick(u.kind,u.win,{perfect:3,good:2}[u.grade[u.win]]||1,(f,s)=>free(f,s)>0)
  // He goes where the stick points, otherwise toward goal, but not into a wall. His way bends there once he is clear of the other one.
  let [ex,ez]=game.users[w.team]===w&&(k.x||k.z)?unit(k.x,k.z):unit(w.dir,clamp(-w.z*.08,-.4,.4))
  if(Math.abs(b.x+ex*2.4)>X-.6)[ex,ez]=unit(ex*.1,ez||(b.z>0?-1:1));if(Math.abs(b.z+ez*2.4)>Z-.6)[ex,ez]=unit(ex||w.dir,ez*.1)
  u.yaw=Math.atan2(u.nx,u.nz);u.empty=!!q.gk&&!u.win
  // Past the goalkeeper there is only one way: into the goal.
  if(u.empty){const s=skill(u),o=places(s,s.bend,{});u.bx=b.x;u.bz=b.z;place(u,o.af,o.as*side);[ex,ez]=unit(p.dir*Math.max(.3,X-p.dir*at.x),clamp(at.z*.3,-.8,.8)-at.z)}const t=Math.atan2(ex,ez)-Math.atan2(u.nx*look,u.nz*look)
  u.turn=clamp(Math.atan2(Math.sin(t),Math.cos(t)),-1.6,1.6);u.bx=b.x;u.bz=b.z;u.angle=[p.angle,q.angle]
  u.out=u.win?'steal':'past'
  if(u.win){game.gain(q);game.event('take',q)}
  else{game.owner=game.hit=p;game.event('beaten',p)}
  // The loser is on the ground until his part of the move is over.
  q.slide=0;q.swept=0;w.stun=0;w.wait=.2;const s=skill(u);l.stun=Math.max(s.down,s.long+(DAZED[u.grade[u.win]]||.6));l.wait=l.stun+.1
}
// ---- Shots
// The flight ahead of the ball: when and where it meets the plane x, and whether it goes in. Nothing in the match changes.
const quiet=()=>{},fly={},met={t:0,x:0,y:0,z:0,in:false,post:false}
function ahead(game,b,x,walls=true){
  const f=Object.assign(fly,{x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,spin:b.spin,shot:true}),s=Math.sign(b.vx),h=1/240;met.t=-1;met.in=met.post=false
  for(let n=1;n<520;n++){
    integrate(f,h,game.venue,quiet,game.elapsed+n*h)
    if(met.t<0&&(f.x-x)*s>=0){met.t=n*h;met.x=x;met.y=f.y;met.z=f.z}
    if(!walls){if(met.t<0)continue;break}
    const r=boundaries(f,e=>{if(e==='post')met.post=true});if(r){met.in=r>0;met.wide=f.z;met.high=f.y;break}
  }
  return met
}
const plane=k=>k.x+k.dir*.22
// The beat of a goalkeeper who is a person comes at least and at most this late on the clock of the scene: his bar needs the time.
export const FLIGHT=[2.3,2.6]
/** Whether a ball flying at goal now is worth a scene: on target or a hand's breadth beside it, and nobody in the way. */
export function onTarget(game,p){
  const b=game.b,k=game.keeper(1-p.team),x=plane(k),m=ahead(game,b,x)
  if(m.t<.04||m.t>1.25||!(m.in||m.post||Math.abs(m.wide)<MOUTH+.2&&m.high<BAR+.2))return false
  return !blocked(game,p,b.x,b.z,m.x,m.z)
}
export function blocked(game,p,x,z,x1,z1){
  const dx=x1-x,dz=z1-z,n=dx*dx+dz*dz||1
  for(const o of game.team(1-p.team)){const t=clamp(((o.x-x)*dx+(o.z-z)*dz)/n,0,1);if(Math.hypot(o.x-x-dx*t,o.z-z-dz*t)<.5)return true}
  return false
}
/** Whether the goalkeeper is on his feet and far enough from the ball for a scene. */
export const awake=(game,k)=>k.dive<.35&&!k.block&&!k.stun&&!k.beaten&&(game.b.x-k.x)*k.dir>.9
// 1 for a perfect press, down to 0 for one that missed.
const NONE={}
const quality=(e,gate,size)=>e===null?0:clamp(1-(Math.abs(e)/size-PERFECT*gate)/(POOR-PERFECT*gate),0,1)
function strike(game,u,sure){
  const p=game.players[u.a],b=game.b,power=u.power,s=shotOf(u);game.pending=null
  if(s.hop)b.y=R+hopped(s,1)
  game.launch(p,p.dir*X-b.x,u.side*1.2-b.z,16,1,'shot');p.kick=.31;send(game,u,sure,power)
}
// Gives the ball its way: hard into the corner after a good press, weaker and nearer to the middle after a poor one.
function send(game,u,sure){
  const p=game.players[u.a],k=game.players[u.d],b=game.b,q=sure?quality(u.err[0],u.gate[0],u.size[0]):.35,stick=game.users[p.team]?game.inputs[p.team].z:0,s=u.from>=1?NONE:shotOf(u).ball
  u.sure=sure
  if(!u.kept){
    if(Math.abs(stick)>.3)u.side=Math.sign(stick)
    const d=Math.max(.6,X-b.x*p.dir),room=(R+POST+.1)*Math.hypot(d,Math.abs(b.z)+1.5)/d,inside=Math.max(.5,MOUTH-Math.max(.36,room))
    const D=Math.max(1,(b.x-plane(k))*k.dir),L=Math.hypot(d,b.z),v=s.air?L/s.air:clamp((12.5+8.5*q+2.5*u.power)*(s.fast||1),D/.75,Math.max(9,D/.75,D/.17))
    let z=u.side*(.4+(inside-.4)*q),y=s.high||clamp(.55+((.25+u.power*1.3)-.55)*(.3+.7*q),R+.12,BAR-.42)
    // One that is bent turns by the same angle on every way, so it is always seen. To the side of the foot he stands on: that is the left one unless
    // the ball lies to his left.
    const foot=((u.pb?.x1-u.pa?.x1)*u.nz-(u.pb?.z1-u.pa?.z1)*u.nx)*shotOf(u).beside>0?-1:1
    b.spin=s.curve?-foot*s.curve*(.5+.5*q)/(CURL*L/v):2.5*q*Math.sign(z-b.z)*p.dir
    for(let shrink=0;shrink<5;shrink++){
      // The way it leaves the foot, turned towards the target until it gets there. A bent one starts half of its bend beside it.
      const to=v=>Math.atan2(v-b.z,d+R),t=Math.hypot(z-b.z,d+R)/v;let a=to(z)-p.dir*b.spin*CURL*t/2,ty=y
      for(let i=0;i<5;i++){
        b.vx=p.dir*Math.cos(a)*v;b.vz=Math.sin(a)*v;b.vy=(ty-b.y)/t+G*t*.5
        const m=ahead(game,b,p.dir*X,false);if(m.t<0)break
        a+=to(z)-to(m.z);ty+=y-m.y
      }
      if(ahead(game,b,plane(k)).in&&!met.post)break
      z*=.8;y=.6+(y-.6)*.7
    }
    b.shot=true;b.perfect=sure&&mark(u,0)==='perfect'
  }
  aim(game,u,k)
}
// A shot that is in the air already: the scene goes on with the goalkeeper's part.
function join(game,u){
  const b=game.b,k=game.players[u.d],m=ahead(game,b,plane(k))
  u.side=Math.sign(m.z)||1;u.power=.7;u.sure=true;u.struck=true
  // A ball that would only brush the frame is brought just inside it.
  u.kept=m.in&&!m.post;if(!u.kept)send(game,u,true);else aim(game,u,k)
}
// Where glove and ball meet, and what the goalkeeper does to get there.
function aim(game,u,k){
  const m=ahead(game,game.b,plane(k));u.at={x:m.x,y:m.y,z:m.z};u.fly=0;u.T=m.t
  const need=m.z-k.z,s=Math.sign(need)||1,far=Math.abs(need)>.62;u.save=game.save||choose(far,m.y,u.save)
  // For a foot he makes room, also when the ball comes at him.
  const how=saved(u),foot=how.by==='foot',dive=far||foot
  u.hand=dive?s*k.dir:0;u.kz=k.z
  // His beat: as long as the flight takes at a bit more than a third of the speed, or half of it when only the computer has to wait for it.
  // Once a press of his counts it stays.
  if(!u.human[1])u.beat[1]=clamp(u.t+m.t/.5,u.t+.6,u.t+Math.max(.95,m.t*1.2))
  else if(u.t<u.beat[1]-u.lead||u.from>=1&&u.t===u.from)u.beat[1]=clamp(u.t+m.t/.33,Math.max(FLIGHT[0],u.t+u.lead+.05),FLIGHT[1])
  u.span=Math.max(.05,u.beat[1]-u.t)
  u.kend=foot?m.z-s*how.beside:dive?k.z+s*Math.max(.12,(m.z-s*(how.beside||.9)-k.z)*s):m.z-s*Math.min(.12,Math.abs(need))
}
// The pace that brings the ball to the glove exactly on the beat: quick off the foot, slowest just before the hands.
function flight(u){
  const left=u.beat[1]-u.t,rest=Math.max(0,u.T-u.fly),k=clamp(left/u.span,0,1)
  return clamp(rest/Math.max(left,.008)*(.45+.9*k)/(.45+.45*k),HANG,1)
}
function keep(game,u){
  const p=game.players[u.a],k=game.players[u.d],b=game.b
  // The verdict is a goal: nobody on the line takes it back.
  if(!u.win){u.out='goal';b.beat=k;b.through=true;return}
  const speed=Math.hypot(b.vx,b.vy,b.vz),perfect=u.grade[1]==='perfect',how=saved(u),hold=!how.away&&(perfect||speed<17||u.grade[1]==='good'&&speed<20||!u.hand)
  game.saves[k.team]++;u.out=hold?'hold':'push'
  if(hold){game.event('save',k);game.gain(k);game.event('touch',k);return}
  const s=Math.sign(b.z-k.z)||1,[back,side,up]=how.away||[3.5,7.2,2.7],to=perfect&&friend(game,k),rough=()=>.8+Math.random()*.4
  if(to){const T=clamp(Math.hypot(to.x-b.x,to.z-b.z)/9,.7,1.2);b.vx=(to.x+to.vx*T*.5-b.x)/T;b.vz=(to.z+to.vz*T*.5-b.z)/T;b.vy=(R-b.y)/T+G*T*.5}
  else{b.vx=k.dir*back*rough();b.vz=s*side*rough();b.vy=up*rough()}
  b.shot=false;b.last=k;b.spin=0;game.lock=.3;game.event('save',k)
}
// After a perfect press a ball that he cannot hold goes to a friend: the one with the most room round him.
function friend(game,k){
  let best=null,top=1.2
  for(const o of game.team(k.team)){
    const far=Math.hypot(o.x-k.x,o.z-k.z);if(o.gk||o.stun||far<3||far>14)continue
    const room=Math.min(...game.team(1-k.team).map(q=>Math.hypot(q.x-o.x,q.z-o.z)))-far*.1;if(room>top){top=room;best=o}
  }
  return best
}
// ---- Moving the players and the ball of the scene
function put(p,x,z,vx,vz,fx,fz,dt){
  p.x=x;p.z=z;p.vx=p.dx=vx;p.vz=p.dz=vz;p.fx=fx;p.fz=fz
  const a=Math.atan2(fx,fz)-p.angle,v=Math.hypot(vx,vz);p.angle+=clamp(Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*22)),-16*dt,16*dt)
  p.phase+=dt*v*2*Math.PI/stride(v,p.aside)
}
const lines={},at={x:0,z:0}
// A point f metres ahead of the ball and s to the left, the way the carrier looked.
const place=(u,f,s)=>{const n=Math.sin(u.yaw),c=Math.cos(u.yaw);at.x=u.bx+f*n+s*c;at.z=u.bz+f*c-s*n;return at}
/** Moves player p if he is one of the two of the scene. dt is match time. Returns false for everybody else. */
export function drive(game,p,dt){
  const u=game.duel,a=p.i===u.a,d=p.i===u.d
  if(!a&&!d||game.phase!=='play')return false
  if(u.kind==='shot'){
    if(a&&u.struck){
      if(u.from>=1)return false
      // He goes through the ball and lands on the foot he shot with, a step further on. There he stays until the scene is over.
      const k=clamp(u.t-1,0,1),s=shotOf(u).step*(k*k*(3-2*k)+.6*k*(1-k)*(1-k))
      put(p,clamp(u.pa.x1+u.nx*s,-X+.3,X-.3),clamp(u.pa.z1+u.nz*s,-Z+.3,Z-.3),0,0,u.nx,u.nz,dt);return true
    }
    if(a){
      const s=passed(u.t-u.from),o=along(u.pa,s);if(game.pending)game.pending.prep=clamp(s/u.S,0,1)
      put(p,o.x,o.z,o.vx,o.vz,u.nx,u.nz,dt);return true
    }
    if(!u.at||u.done>=0)return false
    // He leaves the ground late enough to be at full stretch as the ball comes.
    const k=ease(u.beat[1]-.62,u.beat[1],u.t),z=u.kz+(u.kend-u.kz)*k,v=dt>0?clamp((z-p.z)/dt,-7,7):0
    if(k>0&&u.sure){
      const flat=u.hand||saved(u).fall
      if(flat&&!p.dive){Object.assign(p,{dive:DIVE,diveZ:(u.hand||1)*p.dir,diveY:clamp(u.at.y,.2,BAR),diveV:1.5,diveLeft:.12,wait:1.65,set:0});game.event('dive',p)}
      if(!flat&&k>.5){p.grab=.4;p.diveY=clamp(u.at.y,.2,2.1)}
    }
    put(p,p.x,z,0,v,p.dir,0,dt);return true
  }
  const w=a?u.pa:u.pd
  if(u.done<0){
    const o=along(w,passed(u.t-u.from)),s=a?1:-1;put(p,o.x,o.z,o.vx,o.vz,u.nx*s,u.nz*s,dt)
    // The slide is at full stretch on the beat.
    if(d&&u.kind==='slide'){p.sx=-u.nx;p.sz=-u.nz;p.slide=SLIDE-(u.slid+(.32-u.slid)*clamp(passed(u.t-u.from)/passed(u.beat[1]-u.from),0,1))}
    return true
  }
  // Decided: both follow the lines of the moves, which are measured from where the ball was then.
  const o=stage(u,u.t-u.done,lines),x=clamp(place(u,a?o.af:o.df,a?o.as:o.ds).x,-X+.3,X-.3),z=clamp(at.z,-Z+.3,Z-.3)
  if(dt>0){p.vx=p.dx=clamp((x-p.x)/dt,-8,8);p.vz=p.dz=clamp((z-p.z)/dt,-8,8)}
  // Turned as the move says; the winner's way out bends, and he with it.
  const s=skill(u),role=+d;p.x=x;p.z=z;p.angle=u.angle[role]+turned(s,role,when(s,u.t-u.done))*(flipped(u)?-1:1)+(role===u.win?o.turn:0)
  p.fx=Math.sin(p.angle);p.fz=Math.cos(p.angle);p.phase+=dt*Math.hypot(p.vx,p.vz)*2*Math.PI/stride(Math.hypot(p.vx,p.vz),p.aside)
  return true
}
/** Moves the ball while the scene has it. Returns false when it flies or rolls by itself. */
export function carry(game,dt){
  const u=game.duel,b=game.b
  if(u.kind==='shot'){
    if(u.struck){u.fly+=dt;return false}
    const s=passed(u.t-u.from),o=along(u.pb,s),h=hopped(shotOf(u),Math.min(u.t,1));if(h&&!u.hopped){u.hopped=true;game.event('touch',game.players[u.a])}
    b.x=o.x;b.z=o.z;b.vx=o.vx;b.vz=o.vz;b.vy=0;b.y=R+(u.y-R)*(1-ease(0,.5,s/u.S))+h;return true
  }
  if(u.done<0){
    const s=passed(u.t-u.from),o=along(u.pb,s);b.x=clamp(o.x,-X+R,X-R);b.z=clamp(o.z,-Z+R,Z-R);b.vx=o.vx;b.vz=o.vz;b.vy=0;b.y=R+(u.y-R)*(1-ease(0,.5,s/u.S));b.spin=0
    return true
  }
  const o=stage(u,u.t-u.done,lines),x=clamp(place(u,o.bf,o.bs).x,-X+.5,X-.5),z=clamp(at.z,-Z+.3,Z-.3)
  if(dt>0){b.vx=clamp((x-b.x)/dt,-9,9);b.vz=clamp((z-b.z)/dt,-9,9)}
  b.x=x;b.z=z;b.y=R+o.bh;b.vy=0
  return true
}
/** Whether the scene places this player just now, so that nobody can push him aside. */
export const fixed=(game,p)=>{const u=game.duel;return p.i===u.a?!u.struck||u.from<1:p.i===u.d&&(u.kind!=='shot'||!!u.at&&u.done<0)}
// Everybody else keeps out of the picture: off the two in a tackle, and out of the way of a shot. The middle of what player p keeps off, and how far.
const off={x:0,z:0,far:0}
function middle(game,p){
  const u=game.duel,b=game.b;off.x=u.x;off.z=u.z;off.far=1.55
  if(u.kind==='shot'){
    const to=u.at||game.players[u.d],dx=to.x-b.x,dz=to.z-b.z,t=clamp(((p.x-b.x)*dx+(p.z-b.z)*dz)/(dx*dx+dz*dz||1),0,1);off.x=b.x+dx*t;off.z=b.z+dz*t;off.far=.7
  }
  return off
}
/** Changes the way player p wants to go (dx,dz) during a scene: a shooter watches his shot, the others walk out of the picture. */
export function steer(game,p){
  const u=game.duel
  if(p.i===u.a){if(u.struck)p.dx=p.dz=0;return}
  if(p.i===u.d||p.gk)return
  const o=middle(game,p);keepOff(p,o.x,o.z,o.far)
}
/** Whoever is still in the way after that is pushed out. */
export function clear(game,dt){
  const u=game.duel
  for(const p of game.players){
    if(p.i===u.a||p.i===u.d||p.gk)continue
    const o=middle(game,p),x=p.x-o.x,z=p.z-o.z,d=Math.hypot(x,z)||1,go=Math.min(o.far-.35-d,3*dt);if(go>0){p.x+=x/d*go;p.z+=z/d*go}
  }
}
