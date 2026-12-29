// Duels. A tackle on the ball carrier and a shot at the goalkeeper turn into a short scene in slow motion. Each side has one press at the
// perfect moment, which a wheel shows him (wheel.mjs, duel-hud.mjs); whoever is nearer to it wins. The same windows for both, and nobody
// sees how the other one does. A person who presses perfectly always beats the computer, and is paid for it (see finish).
// The better the winner's timing, the better the move he does (skills.mjs), and it is another one every time.
// The match runs slower while a duel lasts (game.speed), so everything that depends on the match slows down by itself.
// The scene also moves the two players and the ball: smoothly to their places for the beat, and out of it as the winner deserves.
// The fields of game.duel are described where they are made, in begin().
import {X,Z,MOUTH,BAR,R,POST,G,CURL,clamp,integrate,boundaries} from './physics.mjs'
import {DIVE,SLIDE,BIKE,stride,keepOff} from './match.mjs'
import {START,SKILLS,stage,places,pick,skill,lasts,speedAt,turned,moment,flipped} from './skills.mjs'
import {deal,airborne,shot as shotOf,foot as footOf,hopped,spun,SHOTS} from './moves-shots.mjs'
import {choose,saved} from './moves-saves.mjs'
import {opening,RISE} from './openings.mjs'
export const LEAD=.6,PERFECT=.032,GOOD=.12,POOR=.22
// So long before a beat the clock of a scene shows real seconds again, whatever it did until then (see clock).
export const EVEN=.34
// A held kick that was let go in the green of the power bar makes the shooter's green field in the scene this many times as wide.
export const WIDE=1.7
// Seconds a person runs faster after winning a tackle with a perfect press: with the first one, the second in a row, the third and all after it.
export const BOOST=[2.2,3,4]
// How the computer presses on Easy, Normal and Hard: how often perfectly, well, and poorly; the rest misses. So a good press of a person wins
// in about 86, 70 and 55 of 100 duels, a poor one in 54, 32 and 18.
export const NERVES=[[.04,.2,.44],[.1,.4,.36],[.2,.5,.24]]
// Real seconds that a scene waits longer for its beat than its clock says, at least and at most: nobody can learn the moment by heart. First for a
// scene from its beginning, then for a shortened one. A shot takes longer to begin, because the camera has more to tell (montage.mjs): VIEW has a
// third for one that begins with a street move and a fourth for one that follows straight on another scene. And how much later than the ball needs
// the goalkeeper's beat comes.
export const HOLD=[[.2,.95],[.25,.75]],VIEW=[[1.1,1.6],[.3,.62],[.25,.6],[.85,1.2]],REACT=[0,.45]
// Seconds of play after a duel in which nobody can start a new tackle, and the longest wait for a press from far away.
export const TRUCE=1.2,PATIENCE=.55
// A tackle within this many seconds of play after a scene is settled at once, without one of its own. A shot always gets its scene.
export const SETTLE=4.5
// A scene that follows soon after the last one, or one of a kind that has been seen in FULL length often enough in a match, skips its first part.
export const AGAIN=8,FULL={tackle:4,slide:4,shot:8},SKIP={tackle:.3,slide:.3,shot:.25}
const BOLD=[6.5,4.8,3.8],BREATH=3
// At the verdict everything stops for a blink: HIT. Against the computer the clock runs RUSH times as fast to the beat once a person has pressed.
const HIT=.09,STOP=.12,RUSH=3
// Against the computer everything also stands still for a moment when a person strikes a shot, longer when he strikes it better: seconds.
export const FREEZE={perfect:.13,good:.075}
// So long the ball of a person's shot flies until the glove, on the clock of the scene: the better he struck it, the more there is to see of it. For
// somebody 8 metres away or more; from nearer it is a little less.
export const SHOW={miss:.85,poor:.95,good:1.2,perfect:1.45}
// A press after that is for somebody in a hurry: the scene runs on RUSH times as fast. Not within PAUSE seconds of the strike, that was a double tap.
// QUICK: how long its end is then.
const PAUSE=.3,QUICK=.55
/** So many seconds a goal of a person is shown once more (replay.mjs), in a match that has replays: always when it was struck perfectly or out of the
    air, every second time when it was struck well. The celebration waits for it. */
export const REPLAY=2.3
/** A save is not always the end, and neither is a man who throws himself in the way: the ball goes up, and somebody of the shooter's side is there first, while the
    goalkeeper is only just getting up. How often after a shot of a person and of the computer, and so many times in a row at most.
    Tools: game.rebounds is how often. */
export const REBOUND={often:[.62,.3],most:2}
// So long the end of the first shot is seen, how much match time passes in it, and how much of its way the ball has behind it then.
const LOOSE=.8,LOOSE_TIME=.21,LOOSE_WAY=.45
/** Whoever wins a duel this near to the goal he attacks, in metres, strikes at once, scene after scene; and how often. First a person, then the computer. A person
    whose stick points back keeps the ball. Tools: game.chain is how often. */
export const ONTO={near:[11.5,9.5],often:[1,.7]}
/** How often a perfect shot of a person flies straight at the goalkeeper and takes him along into the net. */
export const TAKEN=.3
// How long the one who was beaten is out of the match after the scene, at least: the better the press that beat him, the longer.
const DAZED={perfect:1.15,good:.85}
const SLOW=.2,HANG=.04,IN=.16,OUT=.45
// When whoever threw himself at a ball in the air comes down on the ground, on the clock of the scene.
const DOWN=1.39
// Where the two stand when it is decided, measured from the ball: see START in skills.mjs. The computer's shooter begins his scene WIND seconds before the strike.
const AHEAD=-START.a,APART=START.d+AHEAD,FOOT=START.slide,WIND=.85
// A man in the way of a shot: how near to its line he has to be, and how near he gets to it with his hips when he throws himself down.
const NEARBY=1.5,LEG=1.02
// A goalkeeper meets the man with the ball this far in front of his line, and not far beside the middle: whoever gets past him has the goal before him.
const RUSH_OUT=2.9,ASIDE=1
export const begin=(id,kind,a,d,human,x,z,from=0)=>({
  id,kind,                 // a new number for each duel; 'tackle', 'slide' or 'shot'
  a,d,                     // numbers of the players: a has the ball or shoots, d tackles or keeps goal
  human,                   // [a,d]: whether a person plays that side
  wait:[0,0],              // real seconds added before the beat of a tackle or shot, and before the goalkeeper's: the clock runs slower for them
  seed:0,                  // the wheel follows from this number, the same one on both screens (wheel.mjs)
  x,z,                     // where it happens on the pitch
  from,                    // the clock starts here: above 0 when a scene is shortened, and at the strike for a first-time shot
  t:from,                  // the clock of the scene: real seconds, this does not slow down
  beat:kind==='shot'?[1,2.15]:[1.05,1.05], // [a,d]: the perfect moment to press, on that clock. The goalkeeper's follows from the way the
                           // ball has to fly (see FLIGHT) and is settled before the last `lead` seconds
  lead:LEAD,               // a press counts from this long before the beat on
  gate:[1,1],              // [a,d]: how many times as wide as usual his field for a perfect press is
  err:[null,null],         // [a,d]: how many seconds too early (-) or too late (+) he pressed; null: not yet
  grade:['',''],           // [a,d]: 'perfect', 'good', 'poor' or 'miss', once known
  move:0,                  // tackle, slide, once decided: the number of the move that ends it (skills.mjs)
  style:0,                 // a shot: the number of the way he strikes it (moves-shots.mjs), known from the start. Tools ask for one with game.style
  leap:false,              // a shot: he strikes a ball that is still on its way to him, out of the air or along the ground
  foot:0,                  // a shot after a move: the foot he will strike with (see foot in moves-shots.mjs), until his way to the ball is known
  man:-1,block:false,      // a shot: the number of the opponent who throws himself in its way, and whether it hits him
  save:0,                  // a shot: the number of the way the goalkeeper goes for it (moves-saves.mjs), known from the strike on, or game.save
  win:-1,done:-1,          // 0: a wins, 1: d wins, -1: open; and when it was decided
  end:kind==='shot'?3:2.5, // when the scene is over; settled with the verdict
  struck:false,sure:false, // a shot: the ball has left the foot; and it has its way for good
  hold:0,                  // a shot against the computer: so many real seconds everything stands still yet
  hurry:false,             // and whether the person has seen enough of it
  again:null,              // a shot that has been saved or blocked: {p,x,z,style} who strikes the ball once more, where and how (see loose)
  rebound:0,low:false,     // a shot that is such a second one: 1, or 2 for the third; and whether the goalkeeper still lies on the ground when it begins
  then:false,              // tackle, slide, once decided: the winner strikes at once when it is over (see onto)
  blast:false,             // a shot: it goes straight at the goalkeeper, and takes him with it into the net if he does not hold it (see sweep). Tools: game.blast
  at:null,                 // a shot: {x,y,z} where glove and ball meet at beat[1]. Known from the strike on; a shooter who presses
                           // after the strike can still move it, until beat[0]+POOR
  hand:0,                  // a shot: the goalkeeper's side to which he goes for it: 1 his right, -1 his left, 0 it comes at him
  out:'',                  // how it ended: 'steal' or 'past' (tackle, slide), 'hold', 'push', 'block' or 'goal' (shot)
  nx:0,nz:0,pa:null,pb:null, // the way the carrier or shooter looks at the beat, and the ways of him and of the ball there, which end at (x1,z1)
  flip:false,              // tackle, slide: played mirrored, so that the winner comes out where there is room (see stage() in skills.mjs)
  turn:0,                  // tackle, slide, once decided: how far the winner's way out bends to his left, in radians
  pre:null                 // a shot: the street move he shows before it (openings.mjs), as a move on the run (flaunt) with {till, to, up, over}: it has him and
                           // the ball until the clock is at `to`. up: {t,x,y,z}, when and from where the ball flies up to the place of the strike
})
/** How good a press with an error of e seconds is. gate: see the duel. */
export const grade=(e,gate=1)=>e===null?'miss':(e=Math.abs(e),e<=PERFECT*gate?'perfect':e<=GOOD?'good':e<=POOR?'poor':'miss')
/** How good the press of side i was. */
export const mark=(u,i)=>grade(u.err[i],u.gate[i])
/** Whether one person plays against the computer. */
export const solo=u=>u.human[0]!==u.human[1]
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)}
const STEPS=[0,PERFECT,GOOD,POOR,.34]
/** A press of the computer's: how far off it is. */
export const guess=game=>{let r=Math.random(),i=0;for(const n of NERVES[game.level])if((r-=n)<0)break;else i++;return (Math.random()<.5?-1:1)*(STEPS[i]+(STEPS[i+1]-STEPS[i])*Math.random())}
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
/** Starts a duel between player a (ball) and player d. err: the error of a shooter whose timing is known already, how: and what he has struck it with (a
 *  first-time shot: 'volley', 'head', 'bicycle' or 'shot'). after: a shot that follows straight on another scene: {rebound, low, style, at:{x,y,z}} or {}. */
export function start(game,kind,a,d,err=null,how='',after=null){
  const p=game.players[a],q=game.players[d],person=o=>!!game.users[o.team],shot=kind==='shot',late=err!==null,his=shot&&!late&&!person(p),w=game.pending?.p===p?game.pending:null
  const often=++game.scenes[kind]>FULL[kind],soon=!late&&!after&&(often||game.elapsed-game.duelled<AGAIN)
  // A person's shot may begin with a street move, and out of that he strikes. Tools: game.prelude is the number of the move that is asked for, 0 for none.
  const first=shot&&!late&&!after&&person(p)&&game.prelude!==0&&opening(game,p,game.prelude)
  const u=game.duel=begin(++game.duelCount,kind,a,d,[person(p),person(q)],(p.x+q.x)/2,(p.z+q.z)/2,late?1:first?first.to-first.till:his?1-WIND:soon?SKIP[kind]:0)
  if(late)u.err[0]=err
  if(after?.rebound){u.rebound=after.rebound;u.low=after.low}
  u.pace=1;u.since=game.elapsed-game.duelled;u.S=passed(u.beat[0]-u.from)
  game.idle();game.receiver=game.air=game.volley=game.pending=game.trick=null
  if(w?.perfect&&u.human[0])u.gate[0]=WIDE
  if(!shot)meet(game,u,p,q);else if(late)join(game,u,p,how);else if(first)perform(game,u,p,first,w);else approach(game,u,p,w,after)
  u.seed=Math.floor(Math.random()*1e6);if(!game.steady)u.wait=[late||his?0:between((shot?VIEW:HOLD)[first?2:after?3:+soon]),between(REACT)]
  game.event('duel',p);return u
}
// Which side he shoots to and how hard: as the kick says that he has let go, else where his stick points, else to the side the goalkeeper has left open.
function aimed(game,u,p,w){
  const k=game.keeper(1-p.team),z=w?w.z:game.users[p.team]?game.inputs[p.team].z:0
  u.power=w?.power??.45+.5*Math.random();u.side=Math.abs(z)>.15?Math.sign(z):k.z>p.z*.15?-1:1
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
  if(slide){if(!q.slide){Object.assign(q,{slide:SLIDE,slideWait:SLIDE+.45,slideV:6.5,swept:0});game.event('slide',q)}q.sx=-nx;q.sz=-nz;u.slid=SLIDE-q.slide}
}
// The shooter's last step to the ball, which slows down for him, or to the place where he meets it on its way. at: where that is in the air.
function approach(game,u,p,w,after){
  const b=game.b,S=u.S,k=game.keeper(1-p.team),leap=after?.style,at=after?.at;let x1,z1
  aimed(game,u,p,w);calm(p);p.hands=0
  if(leap){
    // From tools there may be no ball in the air: then one comes from the side.
    const s=SHOTS.get(leap);u.leap=true;u.style=leap;u.y1=at?at.y:s.leap||R
    if(!at&&s.leap){x1=p.x+p.dir*.4;z1=p.z;Object.assign(b,{x:x1-p.dir*2.1,z:z1+(z1>0?-3:3),y:u.y1+.2})}
    else if(at){x1=at.x;z1=at.z}
    else{x1=b.x+b.vx*S*.95;z1=b.z+b.vz*S*.95}
    // It goes on the way it came. y: high enough to fall to that height just then.
    const vx=(x1-b.x)/S,vz=(z1-b.z)/S;u.pb=way(b.x,b.z,vx,vz,x1,z1,vx,vz,S);u.y=b.y;u.in=[vx,vz]
  }else{
    if(game.owner!==p){game.owner=game.hit=p;Object.assign(b,{x:p.x+p.dir*.5,z:p.z,y:R,vx:0,vy:0,vz:0})}
    // Room for the ball to fly, also when he is almost at the goalkeeper's feet.
    const near=plane(k)+k.dir*1.3;x1=clamp(p.dir>0?Math.min(near,b.x+b.vx*S*.5):Math.max(near,b.x+b.vx*S*.5),-X+.7,X-.7);z1=clamp(b.z+b.vz*S*.5,-Z+.5,Z-.5)
    u.style=game.style||deal(p.dir*(p.dir*X-x1),z1);u.pb=way(b.x,b.z,b.vx,b.vz,x1,z1,b.vx*.15,b.vz*.15,S);u.y=b.y
  }
  game.owner=game.hit=p;stance(game,u,p,x1,z1,S)
}
// How he stands when he strikes the ball at (x1,z1), and his way there in S seconds.
function stance(game,u,p,x1,z1,S){
  const s=shotOf(u),back=s.back?-1:1,[gx,gz]=unit(p.dir*X-x1,u.side*1.2-z1),fx=gx*back,fz=gz*back
  // With the foot on the side from which it comes to him, so that it does not have to go through the other leg.
  const foot=(u.in?(u.in[1]*fx-u.in[0]*fz>=0?1:-1):p.strikeFoot||1)*s.beside
  u.pa=way(p.x,p.z,p.vx,p.vz,x1-fx*s.reach-fz*foot,z1-fz*s.reach+fx*foot,fx*s.pace,fz*s.pace,S);u.nx=fx;u.nz=fz
  if(S&&u.human[0]&&!s.leap)inWay(game,u,p,x1,z1,gx,gz,S)
}
// He shows a move first. o: what openings.mjs has settled. Where the ball will be struck is known from the start.
function perform(game,u,p,o,w){
  const b=game.b;aimed(game,u,p,w);p.hands=0
  if(game.owner!==p){game.owner=game.hit=p;Object.assign(b,{x:p.x+p.dir*.5,z:p.z,y:R,vx:0,vy:0,vz:0})}
  const v=u.pre=routine(game,p,o.move,o.x,o.z,o.nx,o.nz,o.flip);v.till=o.till;v.to=o.to;v.over=false;u.foot=-(p.strikeFoot||1);u.style=o.style;u.nx=o.nx;u.nz=o.nz
  if(o.up){u.leap=true;u.y1=o.y1;const w=places(skill(v),o.up,{});place(v,w.bf,w.bs*(o.flip?-1:1));v.up={t:1-RISE,x:at.x,y:R+w.bh,z:at.z}}
  u.pb={x:v.up?.x??b.x,z:v.up?.z??b.z,x1:o.x1,z1:o.z1}
}
// The move is over: from here on it is a shot like any other, only that its ways run on the clock of the scene.
function takeOver(game,u){
  const p=game.players[u.a],b=game.b,v=u.pre,{x1,z1}=u.pb,S=1-v.to;v.over=true;v.t=v.till
  if(!v.up)u.pb=way(b.x,b.z,b.vx,b.vz,x1,z1,b.vx*.2,b.vz*.2,S)
  stance(game,u,p,x1,z1,S)
}
/** Seconds that somebody has been on his way to the place where he strikes it. */
const gone=u=>u.pre?Math.max(0,u.t-u.pre.to):passed(u.t-u.from)
/** Whether the shooter still shows his move. */
export const showy=u=>!!u.pre&&!u.pre.over
// Whoever of the others is nearest to the line of a shot throws himself down in front of it: he slides from where he is, and his boot ends on the line.
function inWay(game,u,p,x,z,gx,gz,S){
  let best=NEARBY
  for(const o of game.team(1-p.team)){
    const dx=o.x-x,dz=o.z-z,f=dx*gx+dz*gz,q=dx*gz-dz*gx,d=Math.abs(q);if(o.stun>0||o.bike>0||f<1.2||f>7||f>p.dir*(game.players[u.d].x-x)-1.2||d>=best)continue
    const s=q<0?-1:1,to=Math.max(1.9,f),lx=x+gx*to,lz=z+gz*to;best=d;u.man=o.i
    u.pm=way(o.x,o.z,o.vx,o.vz,clamp(lx+gz*s*LEG,-X+.3,X-.3),clamp(lz-gx*s*LEG,-Z+.3,Z-.3),0,0,S);u.pm.fx=-gz*s;u.pm.fz=gx*s;u.leg=[lx+gz*s*.12,lz-gx*s*.12]
  }
  if(u.man>=0){const o=game.players[u.man];calm(o);Object.assign(o,{slide:SLIDE,slideWait:SLIDE+.45,slideV:0,swept:1,sx:u.pm.fx,sz:u.pm.fz});game.event('slide',o)}
}
// A shot struck first time in the match is one of the leaps of its kind. The scene begins with the strike, and with a cut: he is where that shot wants him.
const STRIKES={bicycle:[71],head:[72,76],volley:[73,75,88,89],shot:[74]};let shotBefore=0
function join(game,u,p,how){
  const b=game.b,m=ahead(game,b,plane(game.players[u.d])),far=X-b.x*p.dir,all=STRIKES[how]||STRIKES.shot,fit=all.filter(i=>i!==shotBefore&&SHOTS.get(i).range[1]>=far),list=fit.length?fit:all
  u.side=Math.sign(m.z)||1;u.power=.7;shotBefore=u.style=all.includes(game.style)?game.style:list[Math.floor(Math.random()*list.length)]
  u.leap=u.struck=true;u.y1=SHOTS.get(u.style).leap||R;u.y=b.y=u.y1;u.pb={x:b.x,z:b.z,x1:b.x,z1:b.z};calm(p);p.bike=0
  stance(game,u,p,b.x,b.z,0);p.angle=Math.atan2(u.nx,u.nz);send(game,u,true);if(solo(u)&&u.human[0])u.hold=FREEZE[mark(u,0)]||0
}
// ---- One step
// The part of the clock before beat i that u.wait[i] draws out. It goes slower and slower, then faster again, and is as fast as real time EVEN
// seconds before the beat. Too short a part is left alone.
const stretch=(u,i)=>i?[u.beat[0]+POOR,u.beat[1]-EVEN]:[u.pre?u.pre.to:u.from,u.beat[0]-EVEN]
const drawn=(u,i)=>{const [a,b]=stretch(u,i);return b-a<.1?0:u.wait[i]}
/** How far the clock of a scene goes on in dt seconds. At the verdict it all but stops for a blink, which is felt as a hit. */
export function clock(u,dt){
  if(u.hold>0){const still=Math.min(u.hold,dt);u.hold-=still;dt-=still;if(dt<=0)return 0}
  if(u.done>=0)return u.t<u.done+HIT*STOP?dt*STOP:dt
  const i=+(u.kind==='shot'&&u.t>=u.beat[0])
  // Whoever plays against the computer has pressed: there is nothing more to wait for.
  const me=u.human[0]?0:1;if(solo(u)&&u.err[me]!==null&&(u.kind!=='shot'||me===i)&&u.t<u.beat[me])return Math.max(dt,Math.min(dt*RUSH,u.beat[me]-u.t))
  if(u.hurry&&u.t<u.beat[1])return Math.max(dt,Math.min(dt*RUSH,u.beat[1]-u.t))
  const [a,b]=stretch(u,i),w=u.t>a&&u.t<b?drawn(u,i):0
  return w?dt/(1+w/(b-a)*(1-Math.cos(2*Math.PI*(u.t-a)/(b-a)))):dt
}
/** Real seconds from now to the beat of side i, below 0 after it. For the goalkeeper only once the ball is on its way. */
export function left(u,i){
  const n=u.kind==='shot'?i:0,[a,b]=stretch(u,n),k=clamp((u.t-a)/(b-a||1),0,1)
  return u.beat[i]-u.t+u.hold+(k<1?drawn(u,n)*(1-k+Math.sin(2*Math.PI*k)/(2*Math.PI)):0)
}
/** One step of the duel. dt is real time. Returns how much time passes for the match. */
export function run(game,dt){
  const u=game.duel,shot=u.kind==='shot',lag=u.human.map((h,i)=>h?wait(game,u,i):0),q=clock(u,dt);u.t+=q;u.step=q
  if(showy(u)){u.pre.t=u.t-u.from;if(u.t>=u.pre.to)takeOver(game,u)}
  // The computer presses like a person would: early, when it means to, or as soon as it is late. At the beat it is settled.
  for(const i of [0,1])if(!u.human[i]&&u.err[i]===null){u.plan??=[0,0].map(()=>guess(game));if(u.t>=u.beat[i]+Math.min(0,u.plan[i]))u.err[i]=u.plan[i]}
  const over=i=>u.err[i]!==null||u.t>=u.beat[i]+POOR+lag[i]
  if(shot&&game.phase==='play'){
    const was=u.sure;if(u.t>=u.beat[0]&&!u.struck){u.struck=true;strike(game,u,over(0))}
    else if(u.struck&&!u.sure&&over(0))send(game,u,true)
    // The strike is felt.
    if(u.sure&&!was&&solo(u)&&u.human[0])u.hold=FREEZE[mark(u,0)]||0
  }
  if(!u.fell&&shotOf(u).floor&&u.t>=(shotOf(u).down||DOWN)){u.fell=true;game.event('fall',game.players[u.a])}
  if(u.done<0&&u.t>=u.beat[1]&&over(0)&&(u.block||over(1)))decide(game,u)
  if(u.t>=u.end&&u.done>=0){finish(game,u);return dt}
  // Slow until the beat; almost still while the verdict is open; and back to full speed at the end. A move has a pace of its own.
  let want=SLOW
  if(u.done>=0&&u.t<u.done+HIT*STOP)want=.02
  else if(u.done>=0)want=shot?SLOW+(u.again?.25:1-SLOW)*ease(u.end-OUT,u.end,u.t):speedAt(skill(u),u.t-u.done)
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
  const i=game.players[u.a].team===side?0:1
  // Whoever plays against the computer may cut a scene short that has nothing more for him to press.
  if(u.kind==='shot'&&solo(u)&&u.human[i]&&!u.hurry&&(u.done>=0?u.t>u.done+PAUSE:!i&&u.sure&&u.t>u.beat[0]+PAUSE)){u.hurry=true;if(u.done>=0)u.end=Math.min(u.end,Math.max(u.t+.2,u.done+QUICK));return false}
  const away=side===1?delay(game):0,now=-left(u,i),seen=now-away
  // The tap that started the scene, or a double tap, is not a press yet. And once the ball is on its way for good the shooter is too late.
  if(!u.human[i]||u.err[i]!==null||u.done>=0||!i&&u.sure||seen<-u.lead||seen<u.from+.3-u.beat[i])return false
  // His own measurement counts as far as it can be true: not later than now, and not much older than the delay explains.
  u.err[i]=away||game.versus&&side===1&&!game.mirror?typeof err==='number'&&Number.isFinite(err)?clamp(err,now-away-.25,now+.03):seen:seen
  game.event('duelpress',game.players[i?u.d:u.a]);return true
}
function decide(game,u){
  const e=u.err.map(v=>v===null?9:Math.abs(v)),shot=u.kind==='shot',side=i=>game.players[i?u.d:u.a].team
  u.grade=[0,1].map(i=>mark(u,i));u.win=e[0]<=e[1]?0:1
  // A perfect press always beats the computer.
  for(const i of [0,1])if(u.human[i]){
    const ace=u.grade[i]==='perfect';game.streak[side(i)]=ace?game.streak[side(i)]+1:0;if(ace)game.stats[side(i)].aces++
    if(ace&&!u.human[1-i])u.win=i
  }
  // Both missed their moment: the carrier keeps the ball, and a shot is as good as any other: the goalkeeper stops it as often as he would in play.
  if(e[0]>POOR&&e[1]>POOR)u.win=shot?+(Math.random()<[.7,.82,.9][game.users[side(1)]?1:game.level]-(u.hand?.1:0)):0
  // Somebody has thrown himself in the way.
  if(u.block)u.win=1
  u.done=u.t
  if(u.block){u.end=u.t+.8;bounce(game,u)}
  else if(shot){u.end=u.t+(u.hurry?QUICK:u.win?1.25:1.2);keep(game,u)}else{part(game,u);u.end=u.t+lasts(skill(u))}
  const w=game.players[u.block?u.man:u.win?u.d:u.a];game.stats[w.team].duels++;game.event('duelwin',w)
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
  if(u.again&&game.phase==='play'){again(game,u);return}
  if(u.kind==='shot'){
    const p=game.players[u.a],mine=game.users[p.team]===p,g=u.grade[0]
    if(game.replays&&u.out==='goal'&&u.human[0]&&game.phase==='goal'&&(g==='perfect'||shotOf(u).leap>0||g==='good'&&(game.odd=!game.odd))){game.replay=game.joy=game.since+REPLAY;game.celebrateTill(game.replay+.8)}
    // Some shots end on the ground, and there he may have turned. Until he is up his player goes on with another one.
    const s=shotOf(u);if(s.floor){p.angle=Math.atan2(u.nx,u.nz)+spun(s,9)*footOf(u);p.fx=Math.sin(p.angle);p.fz=Math.cos(p.angle);p.bike=BIKE;p.vx=p.vz=0}
    if(mine&&p.bike&&game.phase==='play'){const m=game.closest(game.team(p.team).filter(o=>o!==p&&!o.stun&&!o.slide),game.b);if(m)game.control(m)}
    return
  }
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
  const him=game.users[w.team],k=game.keeper(1-w.team)
  if(u.then&&game.phase==='play'&&awake(game,k,.2)&&!(him===w&&game.inputs[w.team].x*w.dir<-.3)){if(him&&him!==w)game.control(w);start(game,'shot',w.i,k.i,null,'',{})}
}
// Who gets to the ball first after a save or a block, and what he does with it. Null when it is over. He comes from no further away than he can run while everybody
// holds his breath, and strikes it before the goal, out of the air.
function loose(game,u){
  const s=game.players[u.a],b=game.b,often=game.rebounds??REBOUND.often[+!u.human[0]];if(u.rebound>=REBOUND.most||Math.random()>=often)return null
  let best=null,near=4.6
  for(const p of game.team(s.team)){
    if(p.gk||p.stun||p.slide||p.bike||p===s&&shotOf(u).floor)continue
    const x=p.dir*(X-clamp(X-p.x*p.dir-1.4,3.7,7.4)),z=clamp(p.z*.62+b.z*.1,-3.2,3.2),far=Math.hypot(x-p.x,z-p.z)+(p===s?0:.5);if(far<near){near=far;best={p:p.i,x,z}}
  }
  if(!best)return null
  best.style=airborne(Math.hypot(X-Math.abs(best.x),best.z)).id;return best
}
// The ball goes up, and towards whoever will strike it.
function popUp(game,u,by){
  const b=game.b,to=u.again,T=LOOSE_TIME;u.end=u.t+LOOSE;b.vx=(to.x-b.x)*LOOSE_WAY/T;b.vz=(to.z-b.z)*LOOSE_WAY/T;b.vy=Math.max(4,(2.45-b.y)/T+G*T/2);b.shot=false;b.last=by;b.spin=0;game.lock=.3
}
// The second scene follows the first one at once.
function again(game,u){
  const {p:i,x,z,style}=u.again,p=game.players[i],k=game.players[u.d],down=k.dive>0||!!saved(u).fall&&!u.block
  Object.assign(k,{dive:0,grab:0,set:0,block:0,wait:0});p.kick=0;if(game.users[p.team])game.control(p)
  start(game,'shot',i,u.d,null,'',{rebound:u.rebound+1,low:down,style,at:{x,z,y:SHOTS.get(style).leap}})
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
  q.slide=0;q.swept=0;w.stun=0;w.wait=.2;const s=skill(u);l.stun=Math.max(s.down,s.long+(DAZED[u.grade[u.win]]||.6));l.wait=l.stun+.1;u.then=onto(game,u,w)
}
// Whether the winner strikes at once when the scene is over.
function onto(game,u,w){
  const far=X-w.x*w.dir,i=+!game.users[w.team];return !u.empty&&!w.gk&&far>2.2&&far<ONTO.near[i]&&Math.abs(w.z)<far+2.5&&Math.random()<(game.chain??ONTO.often[i])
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
// The beat of a goalkeeper who is a person comes at least and at most this late on the clock of the scene: his wheel needs the time.
export const FLIGHT=[2.5,2.8]
/** Whether the goalkeeper is on his feet and far enough from the ball for a scene. */
export const awake=(game,k,far=.9)=>k.dive<.35&&!k.block&&!k.stun&&!k.beaten&&(game.b.x-k.x)*k.dir>far
/** Whether a ball flying at goal now is worth a scene: on target or a hand's breadth beside it, and nobody in the way. */
export function onTarget(game,p){
  const b=game.b,k=game.keeper(1-p.team),x=plane(k),m=ahead(game,b,x)
  if(m.t<.04||m.t>1.25||!(m.in||m.post||Math.abs(m.wide)<MOUTH+.2&&m.high<BAR+.2))return false
  return !blocked(game,p,b.x,b.z,m.x,m.z)
}
/** Whether one of the others stands in the way from (x,z) to (x1,z1), no more than near metres along it. */
export function blocked(game,p,x,z,x1,z1,near=99){
  const dx=x1-x,dz=z1-z,n=dx*dx+dz*dz||1
  for(const o of game.team(1-p.team)){const t=clamp(((o.x-x)*dx+(o.z-z)*dz)/n,0,1);if(t*Math.sqrt(n)<near&&Math.hypot(o.x-x-dx*t,o.z-z-dz*t)<.5)return true}
  return false
}
// 1 for a perfect press, down to 0 for one that missed.
const quality=(e,gate)=>e===null?0:clamp(1-(Math.abs(e)-PERFECT*gate)/(POOR-PERFECT*gate),0,1)
function strike(game,u,sure){
  const p=game.players[u.a],b=game.b,s=shotOf(u)
  if(s.hop)b.y=R+hopped(s,1);if(u.leap)b.y=u.y1
  // Counted for the end of the match.
  const kind=s.air&&{bicycle:game.bikes,head:game.headers,volley:game.volleys}[s.air];if(kind)kind[p.team]++
  game.launch(p,p.dir*X-b.x,u.side*1.2-b.z,16,1,'shot');p.fx=u.nx;p.fz=u.nz;p.kick=s.air?0:.31;send(game,u,sure)
}
// Gives the ball its way: hard into the corner after a good press, weaker and nearer to the middle after a poor one.
function send(game,u,sure){
  const p=game.players[u.a],k=game.players[u.d],b=game.b,q=sure?quality(u.err[0],u.gate[0]):.35,stick=game.users[p.team]?game.inputs[p.team].z:0,s=shotOf(u).ball
  u.sure=sure;if(sure)u.blast=!s.air&&u.human[0]&&(game.blast??(mark(u,0)==='perfect'&&Math.random()<TAKEN))
  // With a man in the way it is settled now whether it gets past him.
  if(sure&&u.man>=0&&!['perfect','good'].includes(mark(u,0))){u.block=true;hitMan(game,u);return}
  {
    if(Math.abs(stick)>.3&&u.man<0)u.side=Math.sign(stick)
    const d=Math.max(.6,X-b.x*p.dir),room=(R+POST+.1)*Math.hypot(d,Math.abs(b.z)+1.5)/d,inside=Math.max(.5,MOUTH-Math.max(.36,room))
    const D=Math.max(1,(b.x-plane(k))*k.dir),L=Math.hypot(d,b.z),v=s.air?L/s.air:clamp((12.5+8.5*q+2.5*u.power)*(s.fast||1),D/.75,Math.max(9,D/.75,D/.17))
    let z=u.side*(.4+(inside-.4)*q),y=s.high||clamp(.55+((.25+u.power*1.3)-.55)*(.3+.7*q),R+.12,BAR-.42)
    // One that is bent turns by the same angle on every way, so it is always seen. To the side of the foot he stands on: that is the left one unless
    // the ball lies to his left.
    const foot=footOf(u),thru=b.z+(k.z-b.z)*(d+R)/D;if(u.blast&&=Math.abs(thru)<inside-.05){z=thru;y=.92}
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
// The shot goes straight at the man who has thrown himself in its way.
function hitMan(game,u){
  const p=game.players[u.a],b=game.b,[x,z]=u.leg,dx=x-b.x,dz=z-b.z,far=Math.hypot(dx,dz)||1,v=17,t=far/v
  b.vx=dx/far*v;b.vz=dz/far*v;b.vy=(.24-b.y)/t+G*t*.5;b.spin=0;b.shot=true
  u.at={x,y:.24,z};u.hand=0;u.kz=u.kend=game.players[u.d].z;u.fly=0;u.T=t;u.beat[1]=u.t+.42;u.span=.42
}
function bounce(game,u){
  const p=game.players[u.a],o=game.players[u.man],b=game.b;u.out='block'
  b.shot=false;b.last=o;b.spin=0;b.vx=-p.dir*(2+2.5*Math.random());b.vz=(Math.random()<.5?-1:1)*(1.5+3*Math.random());b.vy=2.8+1.4*Math.random();game.lock=.3;if(u.again=loose(game,u))popUp(game,u,o);game.event('block',o)
}
// Where glove and ball meet, and what the goalkeeper does to get there.
function aim(game,u,k){
  const m=ahead(game,game.b,plane(k));u.at={x:m.x,y:m.y,z:m.z};u.fly=0;u.T=m.t
  const need=m.z-k.z,s=Math.sign(need)||1,far=Math.abs(need)>.62;u.save=game.save||(u.blast?85:choose(far,m.y,u.save))
  // For a foot he makes room, also when the ball comes at him.
  const how=saved(u),foot=how.by==='foot',dive=far||foot
  u.hand=dive?s*k.dir:0;u.kz=k.z;u.kt=u.t
  // His beat: as long as the flight takes at a bit more than a third of the speed, or, when it is the computer's, as long as there is something to see of it.
  // Once a press of his counts it stays.
  if(!u.human[1])u.beat[1]=u.t+Math.max(m.t*1.1,SHOW[mark(u,0)]*clamp(.36+.08*(game.b.x-k.x)*k.dir,.55,1))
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
  if(!u.win){u.out='goal';b.beat=k;b.through=true;if(u.blast){k.carried=.001;k.set=k.grab=0}return}
  const speed=Math.hypot(b.vx,b.vy,b.vz),perfect=u.grade[1]==='perfect',how=saved(u),hold=!how.away&&(perfect||speed<17||u.grade[1]==='good'&&speed<20||!u.hand)
  const to=perfect&&friend(game,k);if(!perfect)u.again=loose(game,u)
  game.saves[k.team]++;u.out=hold&&!u.again?'hold':'push'
  if(u.again){popUp(game,u,k);game.event('save',k);return}
  if(hold){game.event('save',k);game.gain(k);game.event('touch',k);return}
  const s=Math.sign(b.z-k.z)||1,[back,side,up]=how.away||[3.5,7.2,2.7],rough=()=>.8+Math.random()*.4
  if(to){const T=clamp(Math.hypot(to.x-b.x,to.z-b.z)/9,.7,1.2);b.vx=(to.x+to.vx*T*.5-b.x)/T;b.vz=(to.z+to.vz*T*.5-b.z)/T;b.vy=(R-b.y)/T+G*T*.5}
  else{const f=back*rough(),l=s*side*rough(),v=Math.hypot(f,l),a=wide(game,k,Math.atan2(l,f));b.vx=k.dir*v*Math.cos(a);b.vz=v*Math.sin(a);b.vy=up*rough()}
  b.shot=false;b.last=k;b.spin=0;game.lock=.3;game.event('save',k)
}
// Which way he sends a ball: not to the feet of somebody who stands right there and would only have to roll it in. a: the way he has in mind, 0 is straight ahead.
function wide(game,k,a){
  const b=game.b,near=game.team(1-k.team).filter(o=>!o.gk&&Math.hypot(o.x-b.x,o.z-b.z)<4.5)
  const room=a=>Math.min(1.3,...near.map(o=>{const f=(o.x-b.x)*k.dir,l=o.z-b.z,n=Math.sin(a),c=Math.cos(a);return f*c+l*n<0?9:Math.abs(l*c-f*n)}))
  let best=a,top=room(a);for(const t of [.3,-.3,.6,-.6,.9,-.9,1.2,-1.2]){const w=clamp(a+t,-1.3,1.3),r=room(w);if(r>top+.1){top=r;best=w}}
  return best
}
/** A shot takes the goalkeeper along, into the net. He hangs on to the ball, and it is in front of him all the way. dt: seconds on the clock of the scene. */
export function sweep(game,k,dt){
  const b=game.b;k.carried+=dt;const x=b.x-k.dir*(.22+.14*ease(0,.1,k.carried));if((x-k.x)*k.dir<0)k.x+=(x-k.x)*(1-Math.exp(-dt*60))
  k.z+=(b.z-k.z)*(1-Math.exp(-dt*6))*ease(.5,.2,k.carried);k.vx=k.vz=k.dx=k.dz=0;k.fx=k.dir;k.fz=0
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
  const u=game.duel||game.trick,a=p.i===u.a,d=p.i===u.d
  if(p.i===u.a&&u.pre&&!u.struck&&game.phase==='play'){
    if(!u.pre.over)return follow(u.pre,p,true,u.step)
    const o=along(u.pa,gone(u));put(p,o.x,o.z,o.vx,o.vz,u.nx,u.nz,u.step);return true
  }
  if(p.i===u.man&&game.phase==='play'){const o=along(u.pm,gone(u));put(p,o.x,o.z,o.vx,o.vz,u.pm.fx,u.pm.fz,dt);return true}
  if(!a&&!d||game.phase!=='play')return false
  if(u.kind==='shot'){
    if(a&&u.struck){
      // He goes through the ball and lands on the foot he shot with, a step further on. There he stays until the scene is over.
      const k=clamp(u.t-1,0,1),s=shotOf(u).step*(k*k*(3-2*k)+.6*k*(1-k)*(1-k))
      put(p,clamp(u.pa.x1+u.nx*s,-X+.3,X-.3),clamp(u.pa.z1+u.nz*s,-Z+.3,Z-.3),0,0,u.nx,u.nz,dt);return true
    }
    if(a){
      const o=along(u.pa,passed(u.t-u.from))
      put(p,o.x,o.z,o.vx,o.vz,u.nx,u.nz,dt);return true
    }
    if(p.carried){sweep(game,p,u.step);return true}
    if(!u.at||u.done>=0||u.block)return false
    // He leaves the ground late enough to be at full stretch as the ball comes.
    const k=ease(Math.max(u.beat[1]-.62,u.kt||0),u.beat[1],u.t),z=u.kz+(u.kend-u.kz)*k,v=dt>0?clamp((z-p.z)/dt,-7,7):0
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
  return follow(u,p,a,dt)
}
// Decided: both follow the lines of the moves, which are measured from where the ball was then.
function follow(u,p,a,dt){
  const o=stage(u,u.t-u.done,lines),fade=u.solo?1-ease(0,.24,u.t):0;place(u,a?o.af:o.df,a?o.as:o.ds);if(u.solo)drift(u.ea,u.t)
  const x=clamp(at.x,-X+.3,X-.3),z=clamp(at.z,-Z+.3,Z-.3)
  if(dt>0){p.vx=p.dx=clamp((x-p.x)/dt,-8,8);p.vz=p.dz=clamp((z-p.z)/dt,-8,8)}
  // Turned as the move says; the winner's way out bends, and he with it.
  const s=skill(u),role=+!a;p.x=x;p.z=z;p.angle=u.angle[role]+fade*(u.off||0)+turned(s,role,moment(s,u))*(flipped(u)?-1:1)+(role===u.win?o.turn:0)
  p.fx=Math.sin(p.angle);p.fz=Math.cos(p.angle);p.phase+=dt*Math.hypot(p.vx,p.vz)*2*Math.PI/stride(Math.hypot(p.vx,p.vz),p.aside)
  return true
}
/** Moves the ball while the scene has it. Returns false when it flies or rolls by itself. */
export function carry(game,dt){
  const u=game.duel||game.trick,b=game.b
  if(u.kind==='shot'){
    if(u.struck){u.fly+=dt;return false}
    if(u.pre)return juggle(game,u)
    const s=passed(u.t-u.from),o=along(u.pb,s),h=hopped(shotOf(u),Math.min(u.t,1));if(h&&!u.hopped){u.hopped=true;game.event('touch',game.players[u.a])}
    const q=clamp(s/u.S,0,1);b.x=o.x;b.z=o.z;b.vx=o.vx;b.vz=o.vz;b.vy=0
    // A ball in the air falls to him as any ball does.
    b.y=u.leap?u.y+(u.y1-u.y)*q+(shotOf(u).leap?G/2*u.S*u.S*q*(1-q):0):R+(u.y-R)*(1-ease(0,.5,q))+h;return true
  }
  if(u.done<0){
    const s=passed(u.t-u.from),o=along(u.pb,s);b.x=clamp(o.x,-X+R,X-R);b.z=clamp(o.z,-Z+R,Z-R);b.vx=o.vx;b.vz=o.vz;b.vy=0;b.y=R+(u.y-R)*(1-ease(0,.5,s/u.S));b.spin=0
    return true
  }
  return dribble(u,b,dt)
}
// The ball in a move.
function dribble(u,b,dt){
  const o=stage(u,u.t-u.done,lines);place(u,o.bf,o.bs);if(u.solo)drift(u.eb,u.t)
  const x=clamp(at.x,-X+.5,X-.5),z=clamp(at.z,-Z+.3,Z-.3)
  if(dt>0){b.vx=clamp((x-b.x)/dt,-9,9);b.vz=clamp((z-b.z)/dt,-9,9)}
  b.x=x;b.z=z;b.y=R+o.bh+(u.solo?(u.y-R)*(1-ease(0,.2,u.t)):0);b.vy=0
  return true
}
// The ball of a shot that begins with a move: in the move, then on its way to the place of the strike, along the ground or through the air.
function juggle(game,u){
  const v=u.pre,b=game.b,h=u.step,up=v.up
  if(up&&u.t>=up.t){
    if(!v.sent){v.sent=true;game.event('touch',game.players[u.a])}
    const {x1,z1}=u.pb,T=1-up.t,q=clamp((u.t-up.t)/T,0,1);b.x=up.x+(x1-up.x)*q;b.z=up.z+(z1-up.z)*q;b.y=up.y+(u.y1-up.y)*q+G/2*T*T*q*(1-q);b.vx=(x1-up.x)/T;b.vz=(z1-up.z)/T;b.vy=0;return true
  }
  if(!v.over)return dribble(v,b,h)
  const o=along(u.pb,gone(u)),hop=hopped(shotOf(u),Math.min(u.t,1));if(hop&&!u.hopped){u.hopped=true;game.event('touch',game.players[u.a])}
  b.x=o.x;b.z=o.z;b.vx=o.vx;b.vz=o.vz;b.vy=0;b.y=R+hop;return true
}
/** Whether the scene places this player just now, so that nobody can push him aside. */
export const fixed=(game,p)=>{const u=game.duel;return p.i===u.a||p.i===u.man||p.i===u.d&&(u.kind!=='shot'||!!u.at&&u.done<0)}
// Everybody else keeps out of the picture: off the two in a tackle, and out of the way of a shot. The middle of what player p keeps off, and how far.
const off={x:0,z:0,far:0}
function middle(game,p){
  const u=game.duel,b=game.b;off.x=u.x;off.z=u.z;off.far=1.55
  if(showy(u)){const a=game.players[u.a];off.x=a.x;off.z=a.z;off.far=1.8}
  else if(u.kind==='shot'){
    const to=u.at||game.players[u.d],dx=to.x-b.x,dz=to.z-b.z,t=clamp(((p.x-b.x)*dx+(p.z-b.z)*dz)/(dx*dx+dz*dz||1),0,1);off.x=b.x+dx*t;off.z=b.z+dz*t;off.far=.7
  }
  return off
}
/** Changes the way player p wants to go (dx,dz) during a scene: a shooter watches his shot, the others walk out of the picture. */
export function steer(game,p){
  const u=game.duel
  if(p.i===u.a){if(u.struck)p.dx=p.dz=0;return}
  if(p.i===u.d||p.i===u.man||p.gk)return
  const o=middle(game,p);keepOff(p,o.x,o.z,o.far)
}
/** Whoever is still in the way after that is pushed out. */
export function clear(game,dt){
  const u=game.duel
  for(const p of game.players){
    if(p.i===u.a||p.i===u.d||p.i===u.man||p.gk)continue
    const o=middle(game,p),x=p.x-o.x,z=p.z-o.z,d=Math.hypot(x,z)||1,go=Math.min(o.far-.35-d,3*dt);if(go>0){p.x+=x/d*go;p.z+=z/d*go}
  }
}
// ---- On the run
// The moves that need no opponent. One that takes longer than LONG seconds only when nobody is within ROOM metres. INTO: seconds in which he gets out of
// his run into it.
const ALONE=[1,3,4,5,8,11,12,13,14,15,16,17],LONG=1.7,ROOM=6.5,INTO=.36
// Those he has shown, the latest one last.
let shown=[]
// Adds what is still left of his run (or of the ball's) to a place of the move.
function drift(e,t){
  if(t>=INTO)return;const q=t/INTO,h=2*q*q*q-3*q*q+1,g=(q*q*q-2*q*q+q)*INTO;at.x+=e[0]*h+e[2]*g;at.z+=e[1]*h+e[3]*g
}
/** A move of player p with no opponent. It begins with the ball at (x,z) and goes the way (nx,nz). */
function routine(game,p,move,x,z,nx,nz,flip){
  const b=game.b,yaw=Math.atan2(nx,nz),u={id:-++game.tricks,solo:true,kind:'tackle',a:p.i,d:-1,win:0,move,t:0,done:0,x,z,nx,nz,bx:x,bz:z,yaw,flip,turn:0,angle:[yaw,0],human:[!!game.users[p.team],false]}
  // From where and how he stands now he gets into it within the first steps.
  place(u,START.a,0);u.ea=[p.x-at.x,p.z-at.z,p.vx,p.vz];u.eb=[b.x-x,b.z-z,b.vx,b.vz];u.off=Math.atan2(Math.sin(p.angle-yaw),Math.cos(p.angle-yaw));u.y=b.y;calm(p);return u
}
/** With nobody near him somebody shows one of his moves, for the fun of it. The match goes on at full speed, and nobody goes
 * in on him before it is over. k: the way he wants to go. Returns whether there is room for one. */
export function flaunt(game,p,k){
  const b=game.b,[nx,nz]=unit(k.x,k.z),yaw=Math.atan2(nx,nz),x=b.x+p.vx*INTO*.4,z=b.z+p.vz*INTO*.4
  const free=(f,s)=>Math.min(X-.45-Math.abs(x+f*nx+s*nz),Z-.4-Math.abs(z+f*nz-s*nx)),flip=free(1,-1)>free(1,1),side=flip?-1:1,near=Math.min(...game.team(1-p.team).map(o=>Math.hypot(o.x-p.x,o.z-p.z)))
  // One that nobody has seen yet, or one of the third that was seen longest ago. So none comes again soon.
  const fits=ALONE.filter(i=>{const s=SKILLS.get(i);return (s.long<LONG||near>ROOM)&&(s.need||[[1.6,.2]]).every(([f,q])=>free(f,q*side)>0)}),left=fits.filter(i=>!shown.includes(i));if(!fits.length)return false
  const list=[...left,...shown.filter(i=>fits.includes(i))].slice(0,Math.max(left.length,Math.ceil(fits.length/3))),move=game.want||list[Math.floor(Math.random()*list.length)];shown=[...shown.filter(i=>i!==move),move]
  game.trick=routine(game,p,move,x,z,nx,nz,flip);p.energy=Math.max(0,p.energy-.08);p.safe=Math.max(p.safe,SKILLS.get(move).long+.5);game.event('trick',p);return true
}
/** One step of that. */
export function showing(game,dt){
  const u=game.trick,p=game.players[u.a],s=skill(u),b=game.b;u.t+=dt
  if(game.owner!==p||p.stun>0){game.trick=null;return}
  if(u.t<s.long)return
  game.trick=null;p.fx=Math.sin(p.angle);p.fz=Math.cos(p.angle);p.vx=p.fx*3.8;p.vz=p.fz*3.8;b.vx=p.fx*4.3;b.vz=p.fz*4.3;b.vy=0;p.burst=.7
  game.stats[p.team].tricks++
}
