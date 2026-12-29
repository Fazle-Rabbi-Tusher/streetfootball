// The rules of the duels, in plain node: when one starts, who wins, what happens then, and the online copy.
import assert from 'node:assert/strict'
import {Match,X,Z,R,MOUTH,SLIDE} from './match.mjs'
import {grade,guess,left,mark,showy,PERFECT,GOOD,POOR,EVEN,HOLD,VIEW,REACT,TRUCE,SETTLE,PATIENCE,SKIP,BOOST,WIDE,FLIGHT,REBOUND,ONTO,REPLAY} from './duel.mjs'
import {wheel,field,clicks,TRICKS} from './wheel.mjs'
import {SKILLS,START,pick,lasts} from './skills.mjs'
import {SHOTS,shot as shotOf} from './moves-shots.mjs'
import {SAVES,saved,choose} from './moves-saves.mjs'
import {OPENINGS} from './openings.mjs'
import {Reel,BEST} from './reel.mjs'
import {Actor} from './actor.mjs'
import {encode,decode,tick,tap,predict,stick,Link,VERSION} from './net.mjs'
const still={x:0,z:0},dt=1/120,wire=o=>JSON.parse(JSON.stringify(o)),ok=assert.ok,eq=assert.equal
const apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// A match in play with everybody but the named players far away and out of the game.
const scene=({level=1,versus=false,keep=[]}={})=>{
  const seen=[],m=new Match(level,60,(e,p)=>seen.push([e,p]),false,versus);m.duels=true;m.phase='play';m.opening=false;m.truce=0;m.owner=null
  // What comes by chance is off, but where it is asked for: a move before the shot, a second shot after a save, a shot right after a duel, a goalkeeper who is taken along.
  Object.assign(m,{nerve:99,prelude:0,rebounds:0,chain:0,blast:false})
  for(const p of m.players)if(!p.gk)Object.assign(p,{x:-14+p.i*.2,z:p.i*2-6,stun:keep.includes(p.i)?0:99})
  return {m,seen,has:e=>seen.some(x=>x[0]===e),count:e=>seen.filter(x=>x[0]===e).length}
}
const give=(m,p,x,z,vx=0)=>{Object.assign(p,{x,z,vx,vz:0,fx:p.dir,fz:0,angle:p.dir*Math.PI/2,stun:0,safe:0});Object.assign(m.b,{x:x+p.dir*.5,z,y:R,vx,vz:0,vy:0,shot:false,last:p,spin:0});m.owner=m.hit=p;p.safe=0}
// The moves that a winner gets for his timing. One that would come alone is dealt together with the better ones, or else the plainer ones.
const deal=(kind,win,tier)=>{const of=t=>[...SKILLS.values()].filter(s=>s.kind===kind&&s.win===win&&s.tier===t).map(s=>s.id),own=of(tier);return own.length>1?own:[...own,...(of(tier+1).length?of(tier+1):of(tier-1))]}
// Runs to the end of the duel. e: what each side presses, null for nothing. Checks that nothing ever jumps.
const play=(o,e,{k=still,k2=still,after=0,limit=7}={})=>{
  const {m}=o,u=m.duel;let n=0
  const was=m.players.map(p=>({x:p.x,z:p.z})),ball={...m.b};o.speeds=[]
  while((m.duel===u||after-->0)&&n++<limit*120+after+200){
    for(const i of [0,1])if(m.duel===u&&u.err[i]===null&&e[i]!==null&&u.t>=u.beat[i]+e[i]&&u.done<0){if(u.human[i])ok(m.press(m.players[i?u.d:u.a].team));else u.err[i]=e[i]}
    if(m.duel===u&&!u.human.every(Boolean))u.plan=e.map(v=>v??9)
    // Whoever is in the scene moves by its clock, which goes on while the match all but stands still.
    const t0=u.t;m.update(dt,k,k2);const g=dt*Math.max(m.speed,.05),own=Math.max(g,u.t-t0)
    for(const [i,p] of m.players.entries()){ok(m.party||Math.hypot(p.x-was[i].x,p.z-was[i].z)<=16*([u.a,u.d,u.man].includes(i)?own:g)+(i>5?.03:.004),'player '+i+' jumps '+JSON.stringify([Math.hypot(p.x-was[i].x,p.z-was[i].z)/g,u.kind,u.t,u.a,u.d,was[i].x,was[i].z,p.x,p.z,m.b.x,m.speed,e,o.seen.slice(-3).map(v=>v[0])]));Object.assign(was[i],{x:p.x,z:p.z});ok(Math.abs(p.x)<X+(p.carried?1.4:0)&&Math.abs(p.z)<Z)}
    const b=m.b;if(m.phase==='play'&&!b.hands&&!m.owner?.hands)ok(Math.hypot(b.x-ball.x,b.y-ball.y,b.z-ball.z)<=32*g+.004,'the ball jumps')
    Object.assign(ball,{x:b.x,y:b.y,z:b.z});if(m.duel===u)o.speeds.push(m.speed);ok(Number.isFinite(b.x+b.y+b.z))
  }
  ok(n<limit*120+200,'the scene ends');return u
}
// The parts of this test, for running some of them side by side: node duel-test.mjs start moves ... Without a name all of them run.
const PARTS=['start','moves','chance','shots','again','online','camera','matches'],only=process.argv.slice(2),on=name=>!only.length||only.includes(name);ok(only.every(n=>PARTS.includes(n)),'no such part')
// ---- Windows and fairness
for(const [e,g] of [[0,'perfect'],[PERFECT,'perfect'],[-.051,'good'],[GOOD,'good'],[-.14,'poor'],[POOR,'poor'],[.23,'miss'],[null,'miss']])eq(grade(e),g)
const tackle=(o={},gap=1.4)=>{
  const s=scene({keep:[0,3],...o}),{m}=s,[a,d]=o.mine?[m.players[0],m.players[3]]:[m.players[3],m.players[0]]
  give(m,a,a.dir*-1,.5,a.dir*4);Object.assign(d,{x:m.b.x+a.dir*gap*.95,z:.8,vx:a.dir*-3,vz:0,stun:0,wait:0});m.users[0]=m.players[0];if(m.users[1])m.users[1]=m.players[3]
  return Object.assign(s,{a,d})
}
// A held kick that is let go. By how much it would miss is a matter of luck: here by nothing, unless luck is what it is about.
const kick=({far=8,z=1,stick=.8,power=.6,mine=true,versus=false,level=1,perfect=false,ago=99,luck=false}={})=>{
  const s=scene({versus,level,keep:[mine?0:3]}),{m}=s;m.duelled=-ago;const p=m.players[mine?0:3],k=m.keeper(mine?1:0);give(m,p,p.dir*(X-far-.5),z,p.dir*3);m.users[p.team]=mine||versus?p:null
  for(const q of m.team(1-p.team))q.x=-p.dir*14
  const real=Math.random;if(!luck)Math.random=()=>.5;m.request(p,'shot',{x:p.dir,z:stick},power,perfect);Math.random=real;return Object.assign(s,{p,k})
}
// A shot at goal from anywhere. stick: where the shooter points. leap: the number of a shot that strikes a ball on its way to him.
// ask: what comes by chance otherwise (see scene). keep: who else is in the game.
const shot=({far=8,z=1,stick=.8,mine=true,versus=false,level=1,ago=99,style=0,save=0,foot=1,leap=0,ask={},keep=[]}={})=>{
  const s=scene({versus,level,keep:[mine?0:3,...keep]}),{m}=s;Object.assign(m,ask);m.duelled=-ago;m.style=style;m.save=save;m.players[mine?0:3].strikeFoot=foot;const p=m.players[mine?0:3],k=m.keeper(mine?1:0);p.rethink=9;give(m,p,p.dir*(X-far-.5),z,p.dir*3);m.users[p.team]=mine||versus?p:null
  for(const q of m.team(1-p.team))q.x=-p.dir*14
  m.inputs=[0,1].map(t=>t===p.team?{x:p.dir,z:stick}:still);m.startDuel('shot',p.i,k.i,null,'',leap?{style:leap}:null);return Object.assign(s,{p,k})
}
if(on('start')){
// ---- Whatever is named on the screen has a number, a name in both languages and one to five stars of its own
{
  const all=[SKILLS,SHOTS,SAVES].flatMap(m=>[...m.values()]);eq(all.length,64)
  for(const k of ['id','key'])eq(new Set(all.map(s=>s[k])).size,all.length,'one '+k+' each');for(const l of [0,1])eq(new Set(all.map(s=>s.name[l])).size,all.length)
  for(const s of all)ok(/^[A-Z][A-Za-zÀ-ÿ' -]+$/.test(s.name[0])&&/^[\u0980-\u09ff\u200c\u200d '-]+$/.test(s.name[1])&&s.stars>=1&&s.stars<=5&&s.stars%1===0,s.key+' '+s.name)
}
// ---- When a tackle starts
{
  let finished=0
  const s=tackle();s.m.action('shoot',{x:1,z:0});const u=s.m.duel
  ok(u&&u.kind==='tackle'&&u.a===3&&u.d===0&&u.human[1]&&!u.human[0]&&s.has('duel'),'a person tackles')
  const far=tackle({},3);far.m.action('shoot',{x:1,z:0});ok(!far.m.duel&&far.d.lunging>0,'from too far away it is only a lunge')
  const me=tackle({mine:true});me.m.nerve=0;me.d.rethink=0;for(let i=0;i<240&&!me.m.duel;i++){me.m.nerve=0;give(me.m,me.a,-1,.5);me.m.update(dt,still)}
  ok(me.m.duel?.human[0]&&me.m.duel.a===0,'the computer goes in on a person')
  const sl=tackle({},2);sl.m.action('slide',{x:1,z:0});sl.m.update(dt,still);eq(sl.m.duel?.kind,'slide')
  // Computer against computer, and any tackle with duels off, is decided as before.
  const cpu=tackle();cpu.m.users[0]=cpu.m.players[2];cpu.m.tackle(cpu.d);cpu.m.update(dt,still);ok(!cpu.m.duel);for(let i=0;i<30&&cpu.m.owner!==cpu.d;i++)cpu.m.update(dt,still);eq(cpu.m.owner,cpu.d)
  const off=tackle();off.m.duels=false;off.m.action('shoot',{x:1,z:0});for(let i=0;i<30;i++){off.m.update(dt,still);ok(!off.m.duel&&off.m.speed===1)}ok(off.has('take'))
  // Not while the ball is protected, too soon after the last scene, just after the kick-off, during a kick or after time.
  for(const f of [m=>m.owner.safe=1,m=>m.truce=.5,m=>m.request(m.owner,'pass',{x:-1,z:0}),m=>m.time=0,m=>m.owner.stun=1]){const t=tackle();f(t.m);t.m.action('shoot',{x:1,z:0});t.m.goesIn(t.d,t.a);ok(!t.m.duel);if(t.m.time){t.m.update(dt,still);ok(t.m.owner!==t.d,'and he does not take it without one')}}
  // Soon after a scene a tackle is settled at once, by the plain rules; a shot has its scene all the same.
  for(const mine of [true,false]){
    const t=tackle({mine});t.m.duelled=t.m.elapsed-SETTLE+1;ok(!t.m.engage('tackle',t.d,t.a));let won=false
    for(let i=0;i<40&&!won;i++){if(i===2){Object.assign(t.d,{x:t.m.b.x+t.a.dir*.75,z:t.m.b.z,wait:0,stun:0});t.m.tackle(t.d)}t.m.update(dt,still);won=t.m.owner===t.d;ok(!t.m.duel)}
    ok(won,'the ball is won without a scene')
  }
  const kick=new Match(1,60);kick.duels=true;kick.action('pass',{x:0,z:1});ok(kick.truce>1.5,'none in the first moments')
  // A person who runs the ball at the goalkeeper has his scene even straight after beating a defender; the computer's man has not.
  const run=(mine,z,fresh)=>{
    const s=scene({keep:[0,3]}),{m}=s,p=m.players[mine?0:3];for(const o of m.players)if(!o.gk&&o!==p)Object.assign(o,{x:0,z:7,stun:99})
    m.users[0]=m.players[0];give(m,p,p.dir*(X-4.5),z,p.dir*5);m.elapsed=20;if(fresh){m.duelled=19;m.truce=.4;p.safe=.5}
    for(let i=0;i<240&&!m.duel&&m.owner===p;i++)m.update(dt,mine?{x:1,z:0,sprint:true}:still)
    return Object.assign(s,{p,k:m.keeper(1-p.team)})
  }
  for(let i=0;i<12;i++){
    const z=-1.5+i/4,s=run(true,z,true);ok(s.m.duel?.kind==='tackle'&&s.m.duel.d===s.k.i,'the goalkeeper has his scene, z '+z)
    ok(!run(false,z,true).m.duel,'not with the computer')
    // Past the goalkeeper the goal is open. The computer's man does not wait there for a defender.
    const c=run(false,z,false);if(c.m.duel?.d===c.k.i&&c.m.duel.kind==='tackle'){play(c,[.01,null],{after:200});eq(c.m.points[1],1,'he scores, z '+z);finished++}
  }
  ok(finished>3,'he got past '+finished+' times')
  // Whoever gets past the goalkeeper scores, with every move, from wherever he comes, and wherever he points the stick. A shot is counted for it, and nobody stops it.
  let past=0
  for(const mine of [true,false])for(const id of [...SKILLS.values()].filter(s=>s.kind==='tackle'&&!s.win).map(s=>s.id))for(const [x,z,k] of [[4.2,-1.4,still],[4.4,.3,{x:-1,z:0}],[4,1.6,{x:0,z:1}],[3.6,-3.2,still],[3.4,3.4,{x:1,z:0}]]){
    const s=scene({keep:[0,3]}),{m}=s,p=m.players[mine?0:3];for(const o of m.players)if(!o.gk&&o!==p)Object.assign(o,{x:0,z:7,stun:99});m.users[0]=m.players[0];const g=m.keeper(1-p.team);give(m,p,p.dir*(X-x),z,p.dir*4);p.rethink=9
    for(let i=0;i<240&&!m.duel&&m.owner===p;i++)m.update(dt,mine?{x:1,z:Math.sign(-z)*.6}:still);if(m.duel?.kind!=='tackle'||m.duel.d!==g.i)continue
    past++;const u=m.duel,why=[SKILLS.get(id).key,mine,x,z].join(' ');u.want=id;play(s,[0,null],{after:150,k});eq(u.win,0,why);eq(m.points[p.team],1,'past the goalkeeper: a goal '+why);eq(m.stats[p.team].shots,1);ok(!s.has('post')&&!s.has('save')&&m.goalTeam===p.team,why)
  }
  ok(past>120,'past the goalkeeper: '+past)
}
// ---- Who wins, and what he gets
const places=[]
for(const slide of [false,true])for(const mine of [false,true])for(const [e,win] of [[[.02,.1],0],[[.1,-.02],1],[[-.04,.05],0],[[null,.2],1],[[.2,null],0],[[null,null],0],[[.3,.25],0]]){
  const s=tackle({mine}),{m,a,d}=s
  if(slide){m.slide(d,{x:-a.dir,z:0});m.engage('slide',d,a)}else m.engage('tackle',d,a)
  const u=m.duel;ok(u);const spy=m.update;let beat=null
  m.update=function(...x){spy.apply(this,x);if(m.duel===u&&u.done<0&&(!beat||u.t<=u.beat[0]))beat={gap:apart(a,d),ball:apart(a,m.b),reach:apart(d,m.b),face:Math.cos(a.angle-Math.atan2(d.x-a.x,d.z-a.z)),slide:SLIDE-d.slide}}
  play(s,e);m.update=spy;const what=JSON.stringify({slide,mine,e})
  if(slide)ok(Math.abs(beat.reach-START.slide)<.05&&Math.abs(beat.slide-.32)<.03,'the slide is at the ball on the beat '+what+JSON.stringify(beat));else ok(Math.abs(beat.gap-START.d+START.a)<.03,'face to face '+beat.gap)
  ok(Math.abs(beat.ball+START.a)<.03&&beat.face>.95,'ball and faces '+JSON.stringify(beat))
  const move=SKILLS.get(u.move),earned={perfect:3,good:2}[u.grade[win]]||1;ok(move&&move.kind===u.kind&&move.win===win&&deal(u.kind,win,earned).includes(move.id),'the move he has earned '+what+u.move)
  eq(u.win,win,what);eq(u.out,win?'steal':'past');eq(m.owner?.i,win?d.i:a.i,'the winner has the ball '+what+s.seen.slice(-6).map(v=>v[0]));const w=win?d:a,l=win?a:d
  ok(apart(w,m.b)<1.15,'at his feet '+apart(w,m.b)+what);ok(l.stun>.55&&m.fallen===l,'the loser is still out of it '+l.stun);ok(!w.stun&&w.safe>=TRUCE-.05&&m.truce>=TRUCE-.05&&!m.duel&&m.speed===1)
  eq(s.count('duelwin'),1);ok(s.has(win?'take':'beaten'));ok(m.stats[0].shots===0)
  eq(m.stats[w.team].duels,1);eq(m.stats[l.team].duels,0);eq(m.stats[0].aces+m.stats[1].aces,u.grade.filter((g,i)=>g==='perfect'&&u.human[i]).length)
  places.push([apart(w,l),what,move.key])
  // Protected: the same man cannot start again at once, and nobody else can.
  const f=m.players[win===+mine?0:3];if(m.owner!==f){Object.assign(f,{x:m.b.x+.6,z:m.b.z,stun:0,wait:0,slide:0});m.tackle(f);m.update(dt,still);ok(!m.duel&&m.owner===w)}
}
places.sort((a,b)=>a[0]-b[0]);ok(places[0][0]>.6,'nobody stands in the other: '+places.slice(0,4).join(' | '))
// Along the walls, in the corners and from behind it works too, with either stick.
for(const [x,z] of [[X-1,Z-1],[1-X,1-Z],[0,Z-.5],[X-.9,4],[2,1]])for(const mine of [false,true])for(const from of [0,1.6,3.1,4.5])for(const win of [0,1])for(const k of [still,{x:0,z:-1},{x:1,z:0}]){
  const s=tackle({mine}),{m,a,d}=s;give(m,a,x*.99,z*.97,a.dir*3);Object.assign(m.b,{x:Math.max(-X+.3,Math.min(X-.3,m.b.x))});Object.assign(d,{x:Math.max(-X+.4,Math.min(X-.4,x+Math.cos(from)*1.5)),z:Math.max(-Z+.4,Math.min(Z-.4,z+Math.sin(from)*1.5)),vx:-3*Math.cos(from),vz:-3*Math.sin(from)})
  m.engage('tackle',d,a);play(s,win?[.2,0]:[0,.2],{k});eq(m.owner?.i,win?d.i:a.i,'from '+[x,z,mine,from,win,m.b.x,m.b.z,a.x,a.z,d.x,d.z])
}
}
if(on('moves')){
// Every move, on both sides: it ends well for whoever wins it, and a perfect press never brings a plain one.
{
  for(const s of SKILLS.values())for(const flip of [false,true]){
    const t=tackle({mine:!s.win}),{m,a,d}=t;give(m,a,-2,0,a.dir*3);Object.assign(d,{x:m.b.x+a.dir*1.3,z:0});m.engage(s.kind,d,a);const u=m.duel;u.want=s.id;u.flip=flip
    let high=0;const spy=m.update;m.update=function(...x){spy.apply(this,x);high=Math.max(high,m.b.y)};play(t,[0,0]);m.update=spy;const w=s.win?d:a,l=s.win?a:d
    eq(u.move,s.id);eq(u.win,s.win);eq(m.owner,w,s.key);ok(apart(w,m.b)<.9&&m.b.y<.6,s.key+': the ball is at his feet '+[apart(w,m.b),m.b.y]);ok(l.stun>1.05,s.key+': the other one is out of it for a while '+l.stun);ok(apart(w,l)>.7,s.key+': apart '+apart(w,l));ok(high<4,s.key)
    ok(u.end-u.done<=[0,1.56,2.06,2.76][s.tier]&&u.end-u.done>1.1,s.key+' lasts '+(u.end-u.done));ok(s.stars>=1&&s.stars<=5&&(s.tier===3?s.stars>3:s.tier===2?s.stars>2&&s.stars<5:s.stars===1),s.key);ok(s.name[0]&&/[\u0980-\u09ff]/.test(s.name[1]),s.key)
  }
  // Dealt like cards: all of a kind come before one comes twice, and never the same one twice running.
  for(const kind of ['tackle','slide'])for(const win of [0,1])for(const tier of [3,2,1]){
    const all=deal(kind,win,tier),n=all.length,alone=[...SKILLS.values()].filter(s=>s.kind===kind&&s.win===win&&s.tier===tier).length<2;for(let i=0;i<n*3;i++)pick(kind,win,tier)
    const seen=[];for(let i=0;i<n*12;i++)seen.push(pick(kind,win,tier));for(const [i,id] of seen.entries())ok(all.includes(id)&&id!==seen[i+1],'never twice running '+[kind,win,tier,seen]);eq(new Set(seen).size,n,'all of them come')
    if(!alone)for(let i=0;i+2*n-1<=seen.length;i++)eq(new Set(seen.slice(i,i+2*n-1)).size,n);else ok(seen.filter(id=>id===all[0]).length>=n*5,'mostly the one he has earned')
  }
  ok(SKILLS.size>=36&&Math.max(...[...SKILLS.values()].map(lasts))<2.76)
}
  console.log('Duels: all '+SKILLS.size+' moves passed.')
}
if(on('chance')){
// The computer gets better with the level, and does not mind which side he plays. An average person, who misses by .09 s, wins more often than he loses.
{
  const bell=()=>{let s=0;for(let i=0;i<12;i++)s+=Math.random();return s-6},rate=(level,mine)=>{
    let won=0;const n=260
    for(let i=0;i<n;i++){const s=tackle({mine,level});s.m.engage('tackle',s.d,s.a);const u=s.m.duel,plan=bell()*.09*1.2533,seat=mine?0:1;while(u.done<0){if(u.t>=u.beat[seat]+plan)s.m.press(0);s.m.update(dt,still)}if(u.win===seat)won++}
    return won/n}
  const [easy,mid,mid2,hard]=[rate(0,true),rate(1,true),rate(1,false),rate(2,false)];console.log('  a person who misses by .09 s wins '+[easy,(mid+mid2)/2,hard].map(v=>Math.round(100*v)+'%').join(', ')+' on Easy, Normal and Hard')
  ok(Math.abs((mid+mid2)/2-.67)<.08&&Math.abs(mid-mid2)<.14,'two of three on Normal, on either side');ok(easy>.7&&hard>.42&&hard<.68)
  for(const [level,good,poor] of [[0,.86,.54],[1,.7,.32],[2,.55,.18]]){
    const n=20000;let a=0,b=0;for(let i=0;i<n;i++){const e=Math.abs(guess({level})),mine=PERFECT+(GOOD-PERFECT)*Math.random(),bad=GOOD+(POOR-GOOD)*Math.random();a+=mine<=e;b+=bad<=e}
    ok(Math.abs(a/n-good)<.02&&Math.abs(b/n-poor)<.02,'a good press wins '+a/n+', a poor one '+b/n+' on level '+level)
  }
}
// ---- Nobody can learn the moment by heart, and an error is measured in real seconds all the same.
{
  const waits=[[],[],[],[]],seeds=new Set(),say={}
  for(const kind of ['tackle','slide','shot'])for(const soon of [false,true])for(let i=0;i<40;i++){
    let s;do s=kind==='shot'?shot({ago:soon?1:99}):tackle();while(kind==='shot'&&!s.m.duel);const {m}=s;if(kind!=='shot'){if(soon)m.duelled=m.elapsed-SETTLE-.1;m.engage(kind,s.d,s.a)}
    const u=m.duel;seeds.add(u.seed);const said=left(u,0);let real=0,at=null,last=u.t
    while(u.t<u.beat[0]){m.update(dt,still);real+=dt;if(u.t<u.beat[0]){ok(Math.abs(left(u,0)-(said-real))<.012,'the wheel knows how long it takes '+[left(u,0),said-real]);if(u.beat[0]-last<=EVEN-.01)ok(Math.abs(u.t-last-dt)<1e-9,'real seconds at the end')}last=u.t}
    // Before a shot there is something to see: that takes a little longer (VIEW).
    waits[(kind==='shot'?2:0)+soon].push(real-(u.beat[0]-u.from));(say[kind+(soon?' again':'')]??=[]).push(real)
  }
  // The goalkeeper's wheel begins with the strike. The computer's shooter has no time to lose before it.
  for(let i=0;i<60;i++){
    let s;do s=shot({mine:false,z:i%7-3,far:5+i%9});while(!s.m.duel);const {m}=s,u=m.duel;ok(u.human[1]&&!u.human[0]);let run=0,at=null,t=0;while(!u.struck){m.update(dt,still);run+=dt}ok(run>.8&&run<.9,'he shoots at once, but he is seen to '+run)
    while(u.t<u.beat[1]){m.update(dt,still);t+=dt;if(u.sure){at??=[left(u,1),t];ok(Math.abs(left(u,1)-(at[0]-(t-at[1])))<.02,'so does that of the goalkeeper')}}(say.save??=[]).push(t)
  }
  ok(seeds.size>235,'every wheel is another one: '+seeds.size)
  for(const [k,list] of Object.entries(say)){const lo=Math.min(...list),hi=Math.max(...list);ok(hi-lo>.24&&lo>.85&&hi<({shot:2.7,save:2.3}[k]||2.2),k+' takes '+lo.toFixed(2)+' to '+hi.toFixed(2)+' s')}
  for(const [i,w] of [...HOLD,...VIEW.slice(0,2)].entries())ok(Math.min(...waits[i])>=w[0]-.01&&Math.max(...waits[i])<=w[1]+.02,'waits '+i+': '+Math.min(...waits[i])+' to '+Math.max(...waits[i]));ok(Math.min(...say.save)>=FLIGHT[0]-1.02&&Math.max(...say.save)<=FLIGHT[1]-.98+REACT[1],'the save '+[Math.min(...say.save),Math.max(...say.save)])
  // The wheels themselves: the hand is in the green only when it is time, and every kind of wheel comes up.
  const kinds={}
  for(let i=0;i<9000;i++){
    const room=.9+i%23*.05,plain=i%9===0,w=wheel(i*7919%1e6,room,plain),f=field(w,i%5?1:WIDE);kinds[w.trick]=(kinds[w.trick]||0)+1
    ok(f[0]<f[1]&&f[1]<0&&f[2]>0&&f[3]>f[2]&&w.run<room-.09,'in order '+[i,f]);ok(!plain||w.trick==='steady')
    for(let t=-w.run-.2;t<-GOOD-.002;t+=.008){const off=w.edge(t);ok(off<f[0]&&off+2*Math.PI>f[3],'not before its time '+[i,w.trick,t])}
    ok(Math.abs(w.edge(-GOOD)-f[0])<1e-9&&Math.abs(w.edge(GOOD)-f[3])<1e-9,'what he sees is what counts');ok(clicks(w).every(t=>t<0)&&clicks(w).length>2)
    if(!i)eq(JSON.stringify([wheel(5).at,wheel(5).trick]),JSON.stringify([wheel(5).at,wheel(5).trick]),'the same number, the same wheel')
  }
  ok(Object.keys(TRICKS).every(k=>kinds[k]>200),JSON.stringify(kinds))
}
}
if(on('start')){
// A person's perfect press beats the computer's, however near that one was. Between two persons the nearer one wins. (A press counts from the next
// step of the match, up to .0083 s later.)
for(const mine of [true,false])for(const [me,cpu,win] of [[.022,.004,true],[-.03,0,true],[.05,.02,false],[.05,.09,true]]){
  const s=tackle({mine});s.m.engage('tackle',s.d,s.a);eq(play(s,mine?[me,cpu]:[cpu,me]).win===(mine?0:1),win,JSON.stringify([mine,me,cpu]))
}
{const s=tackle({versus:true});s.m.users=[s.m.players[0],s.m.players[3]];s.m.engage('tackle',s.d,s.a);eq(play(s,[.022,.004]).win,1)}
// Once he has pressed against the computer nothing is left to wait for; between two people the clock keeps its pace.
for(const versus of [false,true]){
  const s=tackle({versus,mine:true});if(versus)s.m.users=[s.m.players[0],s.m.players[3]];s.m.steady=true;s.m.engage('tackle',s.d,s.a);const u=s.m.duel;while(left(u,0)>.4)s.m.update(dt,still);ok(s.m.press(0));let n=0;while(u.t<u.beat[0]){s.m.update(dt,still);n++}
  ok(versus?n*dt>.37:n*dt<.16,'from the press to the beat: '+n*dt)
}
// It is paid for: breath for the whole side, and pace for the man with the ball, more with every perfect press in a row.
{
  const s=tackle({mine:true}),{m,a,d}=s
  for(const [e,burst,full] of [[0,BOOST[0],true],[.02,BOOST[1],true],[0,BOOST[2],true],[0,BOOST[2],true],[.08,.9,false],[0,BOOST[0],true]]){
    for(const p of m.team(0))Object.assign(p,{energy:.3,tired:true})
    give(m,a,-1,.5,4);Object.assign(d,{x:m.b.x+1.33,z:.8,vx:-3,vz:0,stun:0,wait:0,slide:0});m.duelled=-99;m.truce=0;m.users[0]=a;ok(m.engage('tackle',d,a))
    eq(play(s,[e,.2]).win,0);ok(Math.abs(a.burst-burst)<.05,'pace for '+a.burst+' s after '+e);ok(m.team(0).every(p=>full?p.energy>.97&&!p.tired:p.energy<.6),'breath after '+e+': '+m.team(0).map(p=>p.energy))
  }
}
// The display says when a press would start a scene, and then it does.
{
  const s=tackle(),{m,a,d}=s;eq(m.chance(d),'tackle');eq(m.chance(null),'')
  for(const f of [m=>m.owner.safe=1,m=>m.truce=.5,m=>m.duelled=m.elapsed-1,m=>m.request(m.owner,'pass',{x:-1,z:0}),m=>m.time=0,m=>m.duels=false,(m,d)=>d.wait=1,(m,d)=>d.stun=1,(m,d)=>d.x-=3,m=>m.phase='goal']){const t=tackle();f(t.m,t.d);eq(t.m.chance(t.d),'',String(f))}
  let said=0;for(let i=0;i<400;i++){const t=tackle();Object.assign(t.d,{x:t.m.b.x+(Math.random()-.5)*4,z:t.m.b.z+(Math.random()-.5)*4});const says=t.m.chance(t.d);t.m.action('shoot',{x:1,z:0});eq(t.m.duel?'tackle':'',says);said+=!!says}ok(said>60&&said<340)
}
console.log('Duels: windows, starts, protection, tackles and slides won and lost, walls, fairness, rewards and the sign for a chance passed.')
// ---- Pressing
{
  const s=tackle(),{m}=s;m.action('shoot',{x:1,z:0});const u=m.duel
  ok(!m.press(0),'the tap that started it does not count');m.action('shoot',{x:1,z:0});eq(u.err[1],null,'nor does a double tap')
  ok(!m.press(1),'nobody plays the other side');while(u.t<.9)m.update(dt,still)
  m.action('release',still);m.action('lobRelease',still);eq(u.err[1],null,'letting go is not a press');m.action('pass',still)
  ok(Math.abs(u.err[1]+.15)<.02,'any button is');ok(!m.press(0),'only the first press counts');eq(s.count('duelpress'),1);eq(m.stats[0].passes,0)
  ok(!u.grade[0]&&!u.grade[1]&&u.done<0,'nothing is told before the verdict')
  const t=tackle();t.m.action('shoot',{x:1,z:0});for(let i=0;i<400&&t.m.duel?.done<0;i++){t.m.press(0);t.m.update(dt,still)}ok(t.m.duel.grade[1]==='miss','hammering is a miss '+t.m.duel.err)
  // Scenes that follow quickly are shorter, and their beat stays where it is.
  const q=tackle();q.m.duelled=q.m.elapsed-SETTLE-.1;q.m.engage('tackle',q.d,q.a);eq(q.m.duel.from,SKIP.tackle);eq(q.m.duel.beat[0],1.05);play(q,[.1,.0]);ok(q.speeds.length<(.75+HOLD[1][1]+2.76+.15)*120,'it lasts '+q.speeds.length/120)
}
// ---- A pause stops everything, a restart and a goal end the scene, and the whistle waits for it
{
  const s=tackle(),{m}=s;m.engage('tackle',s.d,s.a);m.restart(0);ok(!m.duel&&m.speed===1&&m.phase==='ready')
  const t=tackle();t.m.time=.1;t.m.engage('tackle',t.d,t.a);const u=t.m.duel;while(t.m.duel){t.m.update(dt,still);ok(t.m.phase==='play'||!t.m.duel)}ok(u.done>0&&t.m.time===0);eq(t.m.phase,'end');eq(t.count('end'),1)
}
}
// ---- Shots
const flown=(s,e,o)=>{const u=s.m.duel;let met=null;const w=s.m.update,b=s.m.b;s.m.update=function(...x){w.apply(this,x);if(!met&&u.struck&&u.t>=u.beat[1]){met={d:Math.hypot(b.x-u.at.x,b.y-u.at.y,b.z-u.at.z),z:s.k.z,dive:s.k.dive,vz:Math.hypot(b.vx,b.vz)}}};play(s,e,o);s.m.update=w;return {u,met}}
if(on('shots')){
{
  for(const mine of [true,false]){ok(shot({mine,ago:.5}).m.duel,'a shot always has its scene, however soon');ok(kick({mine,ago:.5}).m.duel)}
  let n=0,goals=0
  for(const from of [shot,kick])for(const mine of [true,false])for(const far of [2.2,8,16.5])for(const z of [-5,1])for(const stick of [-.9,0,.9])for(const [e,win] of [[[.0,.06],0],[[.11,.03],1],[[null,.2],1],[[.21,null],0],[[.18,-.04],1],[[-.04,.05],0]]){
    const s=from({mine,far,z,stick});if(!s.m.duel){ok(from===kick&&(Math.hypot(far,z)<3||far>16),'a shot from '+far+','+z+' is a scene');continue}
    n++;eq(s.m.duel.kind,'shot');eq(s.m.duel.a,s.p.i);eq(s.m.duel.d,s.k.i);const {u,met}=flown(s,e,{after:80,k:mine?{x:.3,z:stick}:still}),what=JSON.stringify({mine,far,z,stick,e,at:u.at,met})
    eq(u.win,win,what);ok(met.d<.45,'the ball is at the glove on the beat '+what);eq(s.count('shot'),1);eq(s.m.stats[s.p.team].shots,1)
    ok(Math.abs(u.at.z)<MOUTH+1.1&&u.at.y<(shotOf(u).key==='chip'?2.3:1.9)&&u.at.y>=R-.01,what);if(u.hand)ok(Math.sign(u.at.z-met.z)===u.hand*s.k.dir&&Math.abs(Math.abs(u.at.z-met.z)-.9)<.55&&met.dive>.4,'he is there with that hand '+what)
    else ok(Math.abs(u.at.z-met.z)<.3&&!met.dive===!saved(u).fall,'on his feet, unless he throws himself down '+what)
    if(win){ok(s.has('save')&&!s.has('goal'),'saved '+what);eq(s.m.saves[s.k.team],1);ok(u.out==='hold'?s.m.owner===s.k||s.has('pass')||s.has('lob'):u.out==='push'&&!s.m.b.shot,what)}
    else{eq(u.out,'goal');ok(s.m.phase==='goal'&&s.m.goalTeam===s.p.team&&!s.has('save')&&!s.has('post'),'goal '+what);goals++}
  }
  ok(n>390&&goals>170,n+' shots, '+goals+' goals')
  // A better press is a harder shot, nearer to the post.
  const hard=shot({far:9,z:0,style:61}),weak=shot({far:9,z:0,style:61}),a=flown(hard,[0,.2]),b=flown(weak,[.2,.21])
  ok(a.met.vz>b.met.vz+4&&Math.abs(a.u.at.z)>Math.abs(b.u.at.z)+.4,'hard into the corner, weakly at him')
  // A held kick let go in the green of the power bar: the shooter's green field is wider, but only a person's.
  for(const [perfect,mine,win] of [[true,true,0],[false,true,1],[true,false,1]]){const s=kick({mine,perfect});eq(s.m.duel.gate[0],perfect&&mine?WIDE:1);eq(play(s,[.05,.01]).win,win);eq(s.m.duel?.grade[0]??(win?'good':'perfect'),win?'good':'perfect')}
  // Near the goal, with nobody right in front of him, the display says so. A man further on may still throw himself in the way.
  for(const [far,z,man,says] of [[8,0,null,'shoot'],[14,0,null,''],[8,0,[4,0],'shoot'],[8,0,[6.6,0],''],[8,-5,null,'shoot']]){const s=scene({keep:[0]}),{m}=s;give(m,m.players[0],X-far,z);m.users[0]=m.players[0];if(man)Object.assign(m.players[4],{x:X-man[0],z:man[1],stun:0});eq(m.chance(m.players[0]),says,JSON.stringify([far,z,man]))}
  // Both missed: it goes in sometimes, mostly not.
  let in0=0;for(let i=0;i<60;i++){const s=shot();if(flown(s,[null,null]).u.win===0)in0++}ok(in0>1&&in0<35,'both missed: '+in0+' of 60 went in')
  // Once the ball is on its way for good he is too late.
  {const s=shot({far:9}),u=s.m.duel;u.plan=[9,9];while(!u.sure)s.m.update(dt,still);ok(u.done<0&&!s.m.press(0)&&u.err[0]===null,'a press after his time')}
  // Not a scene: wide, a man in the way, a goalkeeper on the ground, and computer against computer.
  const none=f=>{const s=kick({far:30});ok(!s.m.duel);give(s.m,s.p,X-8,0);s.m.pending=null;f(s.m,s);s.m.request(s.p,'shot',{x:1,z:0},.6);return !s.m.duel}
  ok(none((m,s)=>Object.assign(m.players[4],{x:X-6.6,z:0}))&&none((m,s)=>s.k.dive=1)&&none(m=>m.users[0]=null)&&none(m=>m.duels=false));ok(!none(()=>{}))
  const real=Math.random;Math.random=()=>.999;const wide=scene({keep:[0]});give(wide.m,wide.m.players[0],X-15,4);wide.m.request(wide.m.players[0],'shot',{x:1,z:1},1);Math.random=real;ok(!wide.m.duel,'a shot that will miss is no scene')
}
{
  // First-time shots: the timing he showed is the shooter's error, and the scene goes on with the goalkeeper.
  for(const [high,press] of [[false,'shoot'],[true,'shoot'],[true,'lob'],[true,'skill']])for(const [lead,better] of [[.15,true],[.42,false]]){
    let scenes=0
    for(let i=0;i<12;i++){
      const s=scene({keep:[0,1]}),{m}=s,u=m.players[0],from=m.players[1];s.k=m.keeper(1);Object.assign(u,{x:X-7.5,z:0});Object.assign(from,{x:X-13,z:5});Object.assign(m.b,{x:X-12.6,z:5,y:R,vx:0,vy:0,vz:0});m.owner=from;m.users[0]=from;for(const q of m.team(1))q.x=-15
      m.pass(from,0,0,u,high);let done=false;for(let n=0;n<400&&!m.duel&&!m.b.shot;n++){m.users[0]=u;const t=m.arrival(u);if(!done&&t!==null&&t<=lead){m.action(press,{x:1,z:.5});done=true}m.update(dt,still)}
      if(!m.duel)continue
      scenes++;const d=m.duel;ok(d.kind==='shot'&&d.from===1&&d.t>=1&&d.struck&&d.leap&&d.at&&d.err[0]!==null,'starts at the strike');eq(Math.abs(d.err[0])<=PERFECT+1e-9,better,'error '+d.err[0]);if(!better)ok(d.err[0]<0,'too early is negative')
      // The picture changes with the strike: he is where that shot wants him.
      const x0=u.x,z0=u.z;ok(!m.press(0),'he has pressed already');m.update(dt,still);ok(Math.hypot(u.x-x0,u.z-z0)<1.3,'not far from there '+Math.hypot(u.x-x0,u.z-z0)+shotOf(d).key);const w=flown(s,[null,better?.1:.02],{after:200}),what=press+' '+shotOf(d).key;ok(w.met.d<.45,what);eq(w.u.win,better?0:1);if(better)ok(m.phase==='goal'&&!s.has('post'),'a goal that is shown is one '+what);else ok(!s.has('goal'),what)
    }
    ok(scenes>=(better?10:2),press+' '+lead+': '+scenes)
  }
}
{
  // Another shot every time, and only those that can be done from there.
  let last=0;const from7=[];for(let i=0;i<60;i++){const id=shot({far:6.5,z:0}).m.duel.style;ok(id!==last,'the same shot twice running');last=id;from7.push(id)}
  const all=[...SHOTS.values()].filter(s=>!s.air),fit=all.filter(s=>s.range[0]<6&&s.range[1]>7).length;ok(all.length===12&&fit>9);for(let i=0;i+2*fit-1<=60;i++)ok(new Set(from7.slice(i,i+2*fit-1)).size>=fit,'every shot in '+(2*fit-1)+' of them')
  for(let i=0;i<300;i++){const s=shot({far:1.5+i%16,z:i%7-3}),u=s.m.duel;if(!u)continue;const v=shotOf(u),d=Math.hypot(X-u.pb.x1,u.pb.z1);eq(v.id,u.style);ok(d>=v.range[0]-1e-9&&d<=v.range[1]+1e-9,v.key+' from '+d)}
  // Each of them, struck well: in from everywhere, clean past the posts, with either foot. A bent one is seen to bend, to the side that its foot gives it;
  // the chip goes over the goalkeeper's head; and the one that is flicked up is struck in the air.
  for(const v of all){
    let n=0,bends=0,flat=0
    for(const far of [3.2,6,9,12.5,16])for(const z of [-3,0,2.5])for(const foot of [1,-1])for(const stick of [-.9,.9]){
      if(far<v.range[0]+1||far>v.range[1]-.5||Math.hypot(far,z)>16.6||Math.abs(z)>far)continue
      const s=shot({far,z,stick,foot,style:v.id}),u=s.m.duel,b=s.m.b;if(!u)continue;const what=v.key+' '+JSON.stringify([far,z,foot,stick]);eq(u.style,v.id);n++
      let y=0,low=9,a=null,e=null;const w=s.m.update;s.m.update=function(...x){w.apply(this,x);if(u.sure&&u.done<0){a||=[b.x,b.z,b.vx,b.vz,b.y];e=[b.vx,b.vz];y=Math.max(y,b.y);low=Math.min(low,b.y)}}
      play(s,[0,null],{after:200,k:{x:.3,z:stick}});eq(u.out,'goal',what);ok(s.m.phase==='goal'&&!s.has('post')&&s.m.goalTeam===0,what)
      const turn=Math.atan2(a[2]*e[1]-a[3]*e[0],a[2]*e[0]+a[3]*e[1]),side=Math.sign((u.pb.x1-u.pa.x1)*u.nz-(u.pb.z1-u.pa.z1)*u.nx)*Math.sign(v.beside)
      if(v.ball.curve){ok(Math.abs(turn)>Math.abs(v.ball.curve)*.3&&Math.sign(turn)===side*Math.sign(v.ball.curve),what+' turns by '+turn);bends++}else ok(Math.abs(turn)<.1,what+' is straight '+turn)
      if(v.ball.air)ok(y>1.7,what+' goes up to '+y);if(v.hop)ok(a[4]>R+.3,what+' is struck '+a[4]+' high');ok(low>=R-.01)
    }
    ok(n>11,v.key+' '+n)
  }
}
{
  // Another save every time too, as long as two of them fit: how high the ball comes, and whether he has to fly to it.
  let last=0;for(let i=0;i<4000;i++){const side=i%3>0,y=.14+(i*7%23)/12,id=choose(side,y),v=SAVES.get(id),fit=[...SAVES.values()].filter(s=>(s.side===undefined||s.side===side)&&y>=s.high[0]&&y<=s.high[1]);ok(fit.includes(v),v.key+' '+y);ok(fit.length>1&&id!==last,'the same save twice running');last=id;eq(choose(side,y,id),id,'he keeps to what he had in mind')}
  // In matches: held, or sent away from the goal, never into it; and past him when he misses.
  const n={};for(let i=0;i<420;i++){
    const mine=i%2>0,s=shot({mine,far:3+i%11,z:i%7-3,stick:[-.9,0,.9][i%3]}),u=s.m.duel,{k}=s;if(!u)continue
    const good=i%5,e=[.2,.2];e[1]=good===4?null:good>1?0:.07;e[0]=good===4?0:.18;const w=flown(s,e,{after:150}),v=saved(u),what=v.key+' '+JSON.stringify({i,mine,at:u.at,out:u.out});eq(u.save,v.id);const c=n[v.key]||=[0,0]
    ok((v.side===undefined||v.side===(Math.abs(u.at.z-u.kz)>.62))&&u.at.y>=v.high[0]&&u.at.y<=v.high[1],'it fits '+what);ok(w.met.d<.45,what)
    if(good===4){eq(u.out,'goal',what);ok(s.m.phase==='goal'&&s.m.goalTeam===s.p.team,what)}
    else{ok(s.has('save')&&!s.has('goal')&&u.win===1,'it stays out '+what+' '+s.seen.map(v=>v[0]));if(v.away)eq(u.out,'push',what);c[u.out==='hold'?0:1]++}
  }
  for(const v of SAVES.values()){const c=n[v.key]||[];ok(v.away?!c[0]&&c[1]>5:c[0]>5,v.key+' held, pushed: '+c)}
  for(const v of SAVES.values())for(const z of [-1,1]){const s=shot({mine:false,far:7,z:.5*z,stick:.9*z,save:v.id});eq(play(s,[0,null],{after:200}).out,'goal');ok(s.m.phase==='goal'&&s.m.goalTeam===1&&!s.has('save'),v.key+' comes too late')}
  // From very close the ball does not come back to the feet of the shooter, who would only have to roll it in.
  for(let i=0;i<160;i++){const s=shot({mine:i%2>0,far:3,z:(i%4>1?1:-1)*(2.4+i%5*.2),save:i%3?84:83});flown(s,[.18,.07],{after:150});ok(s.has('save')&&!s.has('goal'),'he rolls it in '+i)}
  // Beaten, he stays the way he fell and never turns over on the ground, and the next goal finds him on his feet.
  for(const v of SAVES.values())for(const z of [-1,1]){
    const s=shot({mine:false,far:7,z:.5*z,stick:.9*z,save:v.id}),{m,k}=s,a=new Actor(k),q=a.rig.p,past=[],real=m.update;let t=0,fast=0
    m.update=function(...x){
      real.apply(this,x);t+=dt;a.update(this,t,k,Math.max(1e-5,this.speed*dt));if(this.phase!=='goal')return
      const u=[0,1,2].map(i=>q[6+i]-q[i]),l=Math.hypot(...u);past.push(u.map(c=>c/l));if(past.length>9)past.shift()
      fast=Math.max(fast,Math.acos(Math.min(1,past[0].reduce((n,c,i)=>n+c*past.at(-1)[i],0))))
    }
    play(s,[0,null],{after:150});ok(k.beaten&&fast<.6,v.key+' turns over '+fast)
    // The ball is in again while he stands.
    Object.assign(k,{beaten:0,dive:0});m.phase='play';for(let i=0;i<150;i++)a.update(m,t+=dt,k,dt);k.beaten=2;for(let i=0;i<40;i++){k.beaten-=dt;a.update(m,t+=dt,k,dt)}eq(a.anim.playing,'gkBeaten',v.key)
  }
  // What he cannot hold goes to a free friend after a perfect press.
  for(const v of SAVES.values())if(v.away)for(const z of [-1,1])for(const free of [true,false]){
    const s=shot({mine:false,far:7,z:.5*z,stick:.9*z,save:v.id}),{m,k}=s,u=m.duel,o=m.players.find(q=>q.team===k.team&&!q.gk);if(free)Object.assign(o,{x:k.x+k.dir*8,z:-4*z,stun:0});let got=false
    const w=m.update;m.update=function(...x){w.apply(this,x);if(u.done>=0&&!m.b.shot&&Math.hypot(m.b.x-o.x,m.b.z-o.z)<1)got=true};play(s,[.2,0],{after:170});eq(u.out,'push');eq(got,free,v.key+' to a friend '+free)
  }
}
{
  // A ball that is still on its way to him: struck out of the air, or along the ground at the first touch. Every way to do it, from every distance that suits it, from either side,
  // for both teams: well timed it goes in, and otherwise he saves it. The ball comes to him as any ball does and never jumps (see play).
  const ways=[...SHOTS.values()].filter(s=>s.leap||s.id===74);eq(ways.length,9)
  for(const v of ways){
    let n=0
    for(const mine of [true,false])for(const far of [3,5.5,8,11])for(const side of [-1,1])for(const [press,well] of [[0,true],[null,false]]){
      if(far>v.range[1])continue;const s=shot({mine,far,z:side*1.4,stick:-side*.8,leap:v.id}),u=s.m.duel,me=mine?0:1,win=well?me:1-me,what=v.key+' '+JSON.stringify([mine,far,side,press]);ok(u?.leap&&u.style===v.id,what);let high=0
      const w=s.m.update;s.m.update=function(...x){w.apply(this,x);if(u.struck&&!high)high=s.m.b.y};const e=[.05,.05];e[me]=press;const r=flown(s,e,{after:60});s.m.update=w;eq(r.u.win,win,what);ok(r.met.d<.45,what);n++
      ok(Math.abs(high-(v.leap||R))<.3,what+' struck '+high+' high');if(win)ok(s.has('save')&&!s.has('goal'),what);else ok(s.m.phase==='goal'&&s.m.goalTeam===s.p.team&&!s.has('post'),what)
    }
    ok(n>=8,v.key+' '+n)
  }
  // Counted for the end of the match, by what he struck it with.
  for(const [id,k] of [[71,'bikes'],[72,'headers'],[76,'headers'],[73,'volleys'],[75,'volleys'],[77,'volleys'],[88,'volleys'],[89,'volleys']]){const s=shot({far:6,leap:id});play(s,[0,null]);eq(s.m[k][0],1,k)}
}
{
  // A man who throws himself in the way: in the green the shot gets past him and then past the goalkeeper; beside it he blocks it, and it is no goal and no save.
  let blocked=0
  for(const far of [7,10,13])for(const off of [-1.3,-.6,.1])for(const press of [0,null]){
    const s=scene({keep:[0,4]}),{m}=s,p=m.players[0],o=m.players[4];s.p=p;s.k=m.keeper(1);give(m,p,X-far-.5,1);m.users[0]=p;Object.assign(o,{x:X-far+2.6,z:1+off,stun:0});m.inputs=[{x:1,z:-.8},still];m.startDuel('shot',0,s.k.i);const u=m.duel,what=JSON.stringify([far,off,press]);eq(u.man,4,what)
    const lone=shot({far,z:1});ok(lone.m.duel.man<0);play(s,[press,null],{after:40})
    if(press===0){eq(u.out,'goal',what);ok(m.phase==='goal'&&!u.block,what)}else{eq(u.out,'block',what);ok(s.has('block')&&!s.has('save')&&!s.has('goal')&&u.win===1&&!m.b.shot,what);eq(m.stats[1].duels,1);blocked++}
  }
  eq(blocked,9)
}
console.log('Duels: presses, short scenes, whistle, restart, shots, saves, goals, both missed, first-time shots, balls out of the air and blocks passed.')
// ---- At the edge: the ball stays on the pitch, whoever wins; and a shot that has beaten the goalkeeper goes in
for(const side of [1,-1])for(const x of [-9,0,X-.5])for(const e of [[0,.1],[.1,0]]){
  const {m}=scene({keep:[0,3]}),[a,,,d]=m.players,z=side*(Z-.28);give(m,a,x,z,3);a.vz=side*3;Object.assign(d,{x:x+(x>9?-.9:.9),z:z-side*.2,vx:0,vz:0});m.engage('tackle',d,a);const u=m.duel;ok(u)
  while(m.duel===u){for(const i of [0,1])if(u.err[i]===null)u.err[i]=e[i];m.update(dt,{x:0,z:side},still);ok(Math.abs(m.b.z)<=Z-R+1e-6&&Math.abs(m.b.x)<=X-R+1e-6,'the ball is off the pitch '+[m.b.x,m.b.z,u.t])}
}
{
  // The goalkeeper is far off his line, so the ball still has a way to go when the scene is over, and a defender gets into it.
  let through=0
  for(let i=0;i<8;i++){
    const {m,k}=shot({far:9}),u=m.duel,p=m.players[4],b=m.b;let n=0;Object.assign(k,{x:X-6.6,z:0});u.plan=[9,9]
    while(u.out==='')for(const j of [0,1]){if(u.err[j]===null&&u.t>=u.beat[j])u.err[j]=j?.2:0;m.update(dt/2,still)}
    eq(u.out,'goal');while(m.phase==='play'&&n++<400){Object.assign(p,{x:Math.min(X-.2,b.x+.3),z:b.z,stun:0,vx:0,vz:0});m.update(dt,still)}
    through+=m.phase==='goal'
  }
  eq(through,8,'goals that were goals')
}
}
if(on('again')){
// ---- What leads to a shot, and what comes after it
{
  // A street move first, and out of that he strikes. He has the ball until then, nobody can press before it, and play() sees to it that nothing jumps.
  const ways=new Set(),moves=new Set();let n=0,lack=0
  for(const {move,up} of OPENINGS)for(const far of [7,10,13])for(const z of [-3.5,0,3])for(const stick of [-.8,.8]){
    const s=shot({far,z,stick,ask:{prelude:move}}),{m,p}=s,u=m.duel,what=JSON.stringify({move,far,z,stick,style:u.style});if(!u.pre){lack++;continue}
    n++;moves.add(move);ways.add(u.style);eq(u.pre.move,move);eq(!!u.pre.up,!!up,what);eq(u.leap,!!up,what);ok(up?SHOTS.get(u.style).leap>0:!SHOTS.get(u.style).leap,what)
    ok(showy(u)&&left(u,0)>1.05&&left(u,0)<4.2,'there is time to see it: '+left(u,0)+what);ok(!m.press(0)&&u.err[0]===null)
    let most=0;while(!u.struck){m.update(dt,still);if(showy(u)&&!(u.pre.up&&u.t>u.pre.up.t))most=Math.max(most,apart(p,m.b));if(!u.struck&&left(u,0)<.02&&u.err[0]===null)m.press(0)}
    ok(u.pre.over&&most<1.9,'the ball stays with him '+most+what);ok(Math.hypot(m.b.x-u.pb.x1,m.b.z-u.pb.z1)<.75&&apart(p,m.b)<1.6,'he strikes it where it was meant to be '+JSON.stringify([m.b.x-u.pb.x1,m.b.z-u.pb.z1,apart(p,m.b)])+what)
    eq(mark(u,0),'perfect',what);play(s,[0,.2],{after:40});eq(u.win,0);ok(s.has('goal'),what);eq(s.count('shot'),1)
  }
  eq(moves.size,OPENINGS.length);ok(ways.size>12,'shots after it: '+ways.size);ok(lack<n*.35,'no room for it: '+lack+' of '+n)
  // The computer never shows one, and neither does somebody who strikes a ball on its way.
  ok(!shot({mine:false,far:11,ask:{prelude:3}}).m.duel.pre);ok(!shot({far:8,leap:73,ask:{prelude:3}}).m.duel.pre)
  // By chance every second shot has one.
  {let k=0;for(let i=0;i<60;i++)if(shot({far:10,z:i%5-2,ask:{prelude:undefined}}).m.duel.pre)k++;ok(k>=27&&k<=33,'openings: '+k+' of 60')}
  // The next one is another one.
  let was=0;for(let i=0;i<80;i++){const v=shot({far:11,z:i%3-1,ask:{prelude:undefined}}).m.duel.pre?.move;if(!v)continue;ok(v!==was);was=v}
  console.log('Shots out of '+moves.size+' street moves: '+n+' scenes with '+ways.size+' kinds of shots passed.')
}
{
  // A save is not always the end. The ball goes up, somebody of the shooter's side strikes it, and that scene follows at once, twice at most.
  const e=mine=>mine?[null,.1]:[.2,.08],set=(mine,k,ask)=>{const s=shot({mine,far:5+k%7,z:k%7-3,keep:mine?[1,2]:[4,5],ask:{rebounds:1,...ask}}),{m,p}=s;for(const [n,i] of (mine?[1,2]:[4,5]).entries())Object.assign(m.players[i],{x:p.dir*(X-4.5-k%4),z:n?-3:3.2,vx:0,vz:0,rethink:9});return s}
  let seconds=0,thirds=0,others=0,low=0,goals=0
  for(const mine of [true,false])for(let k=0;k<70;k++){
    const s=set(mine,k,{}),{m}=s;let u=m.duel,row=0;const saves=m.saves[mine?1:0]
    for(;;){
      const first=u,what=JSON.stringify({mine,k,row,style:u.style});play(s,e(mine));eq(first.win,1,what);ok(['push','hold','block'].includes(first.out),what);u=m.duel
      if(!first.again){ok(!u,'nothing follows '+what);break}
      ok(first.out!=='hold');row++;eq(u.rebound,row);eq(u.a,first.again.p,what);eq(u.d,first.d);ok(u.kind==='shot'&&u.leap&&SHOTS.get(u.style).leap>0,what);eq(u.pre,null);ok(row<=REBOUND.most)
      if(mine)ok(m.users[0]===m.players[u.a],'the person plays whoever strikes it');if(u.a!==first.a)others++;if(u.low)low++;ok(left(u,0)>.5&&left(u,0)<3,'time to press: '+left(u,0));ok(X-Math.abs(u.pb.x1)<7.6)
    }
    if(row)seconds++;if(row>1)thirds++;eq(m.phase,'play');ok(m.saves[mine?1:0]>saves)
  }
  ok(seconds>120&&thirds>60,'second shots: '+seconds+', third ones: '+thirds);ok(others>30&&low>30,'by somebody else '+others+', with the goalkeeper on the ground '+low)
  // The second one goes in when it is struck well, and that is the end of it.
  for(let k=0;k<24;k++){const s=set(true,k,{}),{m}=s;play(s,[null,.1]);if(!m.duel)continue;const u=m.duel;play(s,[0,.2],{after:60});eq(u.win,0);ok(s.has('goal')&&!u.again);goals++}
  ok(goals>18);eq(set(true,3,{rebounds:0}).m.rebounds,0)
  {const s=set(true,3,{rebounds:0});play(s,[null,.1]);ok(!s.m.duel)}
  console.log('Second shots after a save: '+seconds+', '+thirds+' of them with a third one, '+others+' by somebody else, '+goals+' goals passed.')
}
{
  // Whoever wins a duel near the goal strikes at once. A person who pulls his stick back keeps the ball.
  let n=0
  for(const mine of [true,false])for(const past of [true,false])for(const far of [4.5,6.5,8])for(const z of [-3,0,3])for(const back of mine?[false,true]:[false]){
    // past: who is near the goal had the ball already; otherwise he has just won it there.
    const s=scene({keep:[0,3]}),{m}=s,w=m.players[mine?0:3],l=m.players[mine?3:0],[a,d]=past?[w,l]:[l,w],k={x:back?-w.dir:w.dir,z:0};m.chain=1;give(m,a,w.dir*(X-far),z,a.dir*2)
    Object.assign(d,{x:m.b.x+a.dir*1.2,z:z+.3,vx:a.dir*-2,vz:0,stun:0,wait:0});m.users[0]=m.players[0];m.engage('tackle',d,a);const u=m.duel,what=JSON.stringify({mine,past,far,z,back});ok(u&&u.kind==='tackle',what)
    play(s,past?[.01,.2]:[.2,.01],{k});eq(u.win,past?0:1,what);const v=m.duel;if(!u.then)continue
    if(back){ok(!v,'he keeps it '+what);continue}
    if(!v)continue
    n++;eq(v.kind,'shot',what);eq(v.a,w.i,what);ok(v.human[mine?0:1],what);ok(!v.pre&&left(v,0)<2.2,what);if(mine)ok(m.users[0]===w);play(s,mine?[0,.2]:[.2,0],{after:30});eq(v.win,mine?0:1)
  }
  ok(n>20,'duels that end in a shot: '+n)
  // Far from the goal nobody does.
  {const s=tackle({mine:true});s.m.chain=1;s.m.engage('tackle',s.d,s.a);const u=play(s,[.01,.2]);ok(u.win===0&&!u.then&&!s.m.duel&&ONTO.near[0]<X)}
  console.log('Shots right after a won duel: '+n+' passed.')
}
{
  // A shot at his body takes the goalkeeper along: into the net, no further, and at the kick-off he stands on his line again.
  let n=0
  for(const mine of [true,false])for(const far of [3,4,5.5,7,8.5,10,12])for(const z of [-2,-1,0,.8,1.5]){
    const s=shot({mine,far,z,stick:0,ask:{blast:true}}),{m,k}=s,u=m.duel,what=JSON.stringify({mine,far,z});play(s,mine?[0,.2]:[.2,null],{after:1});if(!u.blast)continue
    n++;eq(u.out,'goal',what);ok(k.carried>0,what);let deep=0,c=0
    while(m.phase==='goal'&&c++<2400){m.update(dt,still);if(m.phase!=='goal')break;deep=Math.max(deep,Math.abs(k.x)-X);if(c>200)ok(Math.abs(k.x)>X-.35&&Math.abs(k.z)<MOUTH&&(m.b.x-k.x)*k.dir>-.5,'he lies in the net, the ball before him '+JSON.stringify([Math.abs(k.x)-X,k.z,m.b.x-k.x])+what)}
    ok(deep>.1&&deep<1.35,'into the net: '+deep+what);eq(m.phase,'ready');ok(!k.carried&&Math.abs(k.x)<X&&Math.abs(k.x)>X-2.5,'back on his line '+k.x+what)
  }
  ok(n>30,'taken along: '+n)
  // When it is held, nobody goes anywhere.
  {const s=shot({far:8,z:0,stick:0,ask:{blast:true}});const u=play(s,[null,.01],{after:60});ok(u.win===1&&!s.k.carried&&!s.has('goal'))}
  console.log('Goalkeepers taken along into the net: '+n+' passed.')
}
{
  // Against the computer nobody has to wait. A press ends the celebration and brings on the next kick-off, but not the press that has just scored.
  const after=press=>{const s=shot({far:8,z:1}),{m}=s;m.replays=true;play(s,[0,.2],{after:1});eq(m.phase,'goal');ok(m.replay>REPLAY-.01,'it is shown once more');ok(!m.hurry());let t=0;while(m.phase==='goal'&&t<30){m.update(dt,still);t+=dt;if(press&&t>.6)m.hurry()}eq(m.phase,'ready');return t}
  const slow=after(false),fast=after(true);ok(slow>4&&fast<slow-2.5&&fast<3.2,'with a press '+fast+' s, without '+slow+' s')
  const theirs=press=>{const s=shot({mine:false,far:8,z:1}),{m}=s;m.replays=true;play(s,[.2,null],{after:1});eq(m.phase,'goal');ok(!m.replay,'a goal of the computer is not shown again');let t=0;while(m.phase==='goal'&&t<30){m.update(dt,still);t+=dt;if(press&&t>.6)m.hurry()}return t}
  const long=theirs(false),short=theirs(true);ok(short<2.4&&short<long-.8,'after a goal of the computer '+long+' s, with a press '+short+' s')
  // Between two people nobody can cut it short.
  {const s=shot({versus:true,far:8,z:1}),{m}=s;m.users=[s.p,m.players[3]];play(s,[0,.2],{after:200});eq(m.phase,'goal');ok(!m.hurry()&&!m.replay)}
  console.log('Nobody has to wait: '+slow.toFixed(1)+' s after a goal, '+fast.toFixed(1)+' s with a press, '+long.toFixed(1)+' and '+short.toFixed(1)+' s after one of the computer passed.')
}
{
  // The best goals of a match: three of them, the finest last. A replay that is still needed is not written over.
  const goal=(style,err,more)=>({style,err:[err,null],gate:[1,1],leap:false,...more}),r=new Reel();ok(!r.start()&&!r.on&&r.now===null)
  let R=r.fresh({name:'first'});const all=[];for(const [u,name] of [[goal(61,.2),'poor'],[goal(71,0,{leap:true}),'bicycle'],[goal(61,.1),'good'],[goal(62,0,{blast:true}),'taken along'],[goal(61,.2),'late']]){all.push(R);r.add(R,u,name);const n=r.fresh(R);ok(!r.goals.some(g=>g.replay===n),'free');R=n}
  eq(r.goals.length,BEST);ok(r.goals.every((g,i)=>!i||g.worth>=r.goals[i-1].worth));ok(['bicycle','taken along'].includes(r.goals[2].name)&&!r.goals.some(g=>g.name==='poor'));eq(new Set(r.goals.map(g=>g.replay)).size,BEST)
  ok(r.start()&&r.on&&r.now===r.goals[0]);r.next();r.next();ok(r.now===r.goals[2]);eq(r.next(),null);ok(!r.on);r.clear();ok(!r.goals.length&&!r.start()&&r.spare.length<=BEST)
  console.log('The film of the best goals passed.')
}
}
if(on('online')){
// ---- Online. The guest sees the scene later and presses by his own clock; the host counts what the guest saw.
{
  // lag: seconds one way. shake: up to this much more, at random. loss: part of the pictures that never arrive.
  const online=(host,{lag=.05,shake=0,loss=0,seat=1,e=[0,0],twice=false,known=true}={})=>{
    const guest=new Match(0,60,()=>{},false,true),line=[],mail=(way,f)=>line.push([now+lag+Math.random()*shake,f]);guest.side=1;guest.mirror=true
    let now=0,n=0,seen=0,held=0,jump=0,u=null,g=null,told=true,late=0,off=0,said='';const way=[],k2={x:0,z:0,rtt:known?Math.round((2*lag+shake)*1000):0}
    decode(guest,wire(encode(host,[])));tick(guest,dt)
    const was={x:0,z:0},shown={}
    while(now<7.5&&(!u||host.duel===u||guest.duel||now<shown.end+.3)){
      now+=dt;n++;u??=host.duel
      if(u&&host.duel===u){
        const mine=1-seat;if(u.err[mine]===null&&e[mine]!==null&&u.t>=u.beat[mine]+e[mine])ok(host.press(0))
        if(u.done<0&&u.t>Math.max(...u.beat)+POOR)held+=dt
      }
      host.update(dt,still,k2);if(u&&host.duel!==u)shown.end??=now
      // Where the two and the ball are, by the time since the verdict: both screens have to show the same move.
      const where=(m,o)=>[m.players[o.a],m.players[o.d],m.b].flatMap(v=>[v.x,v.y||0,v.z])
      if(u&&host.duel===u&&u.done>=0&&u.kind!=='shot')way[Math.round((u.t-u.done)*120)]=where(host,u)
      if(n%4===0&&Math.random()>=loss){const q=wire(encode(host,[])),at=n;mail(0,()=>{if(at>seen){seen=at;decode(guest,q)}})}
      for(const m of line.filter(m=>m[0]<=now)){line.splice(line.indexOf(m),1);m[1]()}
      const p=guest.players[host.duel?.a??0],id=p.i;Object.assign(was,{x:p.x,z:p.z});tick(guest,dt);predict(guest,dt,{x:1,z:0});if(guest.duel&&g)jump=Math.max(jump,Math.hypot(p.x-was.x,p.z-was.z))
      if(guest.duel){
        g=guest.duel;if(g.done>=0&&g.kind!=='shot'&&g.t-g.done>.35){const v=way[Math.round((g.t-g.done)*120)],q=where(guest,g);if(v)for(let i=0;i<9;i++)if(Math.abs(v[i]-q[i])>off){off=Math.abs(v[i]-q[i]);said=[i,g.t-g.done].join()}}if(g.done<0&&g.err[1-seat]!==null)told=false
        if(g.err[seat]===null&&g.done<0&&e[seat]!==null&&g.t>=g.beat[seat]+e[seat]){const m=wire(tap(guest));ok(m&&m.d===g.id&&Math.abs(m.v-e[seat])<.012,'his own clock '+JSON.stringify(m));eq(tap(guest),null);for(let i=twice?3:1;i>0;i--)mail(1,()=>{if(host.press(1,m.v,m.d))late++})}
      }
    }
    return {u,g,guest,held,jump,told,late,off,said}
  }
  const start=(kind,seat)=>{
    if(kind==='shot'){const s=shot({mine:seat===1,versus:true});return s}
    const s=tackle({versus:true,mine:seat===1});s.m.users=[s.m.players[0],s.m.players[3]];s.m.engage('tackle',s.d,s.a);return s
  }
  let n=0
  for(const kind of ['tackle','shot'])for(const seat of [0,1])for(const net of [{lag:.01},{lag:.05,shake:.03,loss:.1},{lag:.12,shake:.02,loss:.2,twice:true},{lag:.03,known:false}])for(const e of [[-.02,.1],[.1,.03],[.21,-.18],[-.05,.2]]){
    // seat: the side of the duel that the guest plays.
    const s=start(kind,seat),{m}=s;ok(m.duel?.human.every(Boolean),'both press');const r=online(m,{...net,e,seat}),what=JSON.stringify({kind,seat,net,e,err:r.u.err});n++
    ok(Math.abs(r.u.err[seat]-e[seat])<=(net.known===false?.07:.013),'the host counts what the guest saw '+what);eq(r.late,1,'once')
    eq(r.u.win,Math.abs(e[0])<=Math.abs(e[1])?0:1,what);ok(r.held<=PATIENCE+.02,'the wait is short '+r.held)
    ok(r.g.id===r.u.id&&r.g.win===r.u.win&&r.g.out===r.u.out&&r.g.grade.join()===r.u.grade.join()&&Math.abs(r.g.end-r.g.done-(r.u.end-r.u.done))<.01,'the guest sees the same verdict '+what)
    ok(r.told,'he is not told early');ok(!r.guest.duel&&r.guest.speed===1,'it ends for him too');ok(r.jump<.14,'nothing jumps on his screen '+r.jump+what)
    eq(r.g.move,r.u.move);eq(r.g.style,r.u.style);eq(r.g.save,r.u.save);ok(kind!=='shot'||SAVES.has(r.g.save));ok(r.off<.2,'he sees the same move, '+r.off+' m beside '+r.said+what)
    ok(kind==='shot'?r.g.at&&Math.abs(r.g.at.z-r.u.at.z)<.01&&r.g.hand===r.u.hand:Math.hypot(r.g.nx,r.g.nz)>.99&&r.g.flip===r.u.flip&&r.g.pa.x1!==undefined)
  }
  // A move before the shot, a second shot after a save, a shot right after a duel, and a goalkeeper who is taken along into the net: both screens show the same, scene after scene.
  // want(u,i): how many seconds beside his moment side i of the scene presses, or null.
  const both=(host,want,{lag=.05,shake=.02,loss=.05,seconds=9}={})=>{
    const guest=new Match(0,60,()=>{},false,true),line=[],H=new Map(),G=new Map(),track=new Map();guest.side=1;guest.mirror=true;let now=0,n=0,seen=0,off=0,said='',deep=0
    const k2={x:0,z:0,rtt:Math.round((2*lag+shake)*1000)},mail=f=>line.push([now+lag+Math.random()*shake,f]),place=(m,o)=>[m.players[o.a],m.b].flatMap(v=>[v.x,v.y||0,v.z]);decode(guest,wire(encode(host,[])));tick(guest,dt)
    while(now<seconds&&host.phase!=='ready'){
      now+=dt;n++;const u=host.duel;if(u){H.set(u.id,u);const i=host.players[u.a].team?1:0,e=want(u,i);if(u.err[i]===null&&e!==null&&u.done<0&&left(u,i)<=-e&&(!i||u.struck))host.press(0)}
      host.update(dt,still,k2);const v=host.duel;if(v&&v.done<0)track.set(v.id+' '+Math.round(v.t*60),place(host,v))
      if(n%4===0&&Math.random()>=loss){const q=wire(encode(host,[])),at=n;mail(()=>{if(at>seen){seen=at;decode(guest,q)}})}
      for(const m of line.filter(m=>m[0]<=now)){line.splice(line.indexOf(m),1);m[1]()}
      tick(guest,dt);predict(guest,dt,{x:0,z:0});const g=guest.duel;if(!g)continue;G.set(g.id,g);const i=guest.players[g.a].team?0:1,e=want(g,i)
      if(g.err[i]===null&&e!==null&&g.done<0&&left(g,i)<=-e&&(!i||g.struck)){const m=wire(tap(guest));if(m)mail(()=>host.press(1,m.v,m.d))}
      // The same moment of the scene, once the guest has seen a little of it, until the ball is struck: of that he hears a little later.
      const w=g.done<0&&g.t<g.beat[0]&&g.t-g.from>.3&&track.get(g.id+' '+Math.round(g.t*60)),q=place(guest,g);if(w)for(let c=0;c<6;c++)if(Math.abs(w[c]-q[c])>off){off=Math.abs(w[c]-q[c]);said=[g.id,c,g.t.toFixed(2),g.style,g.pre?.move,g.struck].join()}
      deep=Math.max(deep,...guest.players.filter(p=>p.carried).map(p=>Math.abs(p.x)-X))
    }
    for(const [id,u] of H){
      const g=G.get(id),what=JSON.stringify({id,kind:u.kind,a:u.a,style:u.style,rebound:u.rebound,pre:u.pre?.move});ok(g,'he sees it too '+what);if(u.done<0||g.done<0)continue
      for(const k of ['kind','a','d','style','leap','rebound','low','win','out','move','then'])eq(g[k],u[k],k+' '+what);eq(!!g.pre,!!u.pre,what);eq(g.again?.p,u.again?.p,what);if(u.pre)eq(g.pre.move,u.pre.move)
    }
    return {H:[...H.values()],off,said,guest,deep,longest:0}
  }
  let more=0,far=0;const offs=[]
  // When several messages in a row are lost, his screen is behind for a moment. That is rare: half of the time it is much less.
  const check=(name,r)=>{more++;far=Math.max(far,r.off);offs.push(r.off);ok(r.off<.8,name+': both screens differ by '+r.off+' m at '+r.said);return r}
  for(const seat of [0,1])for(const net of [{lag:.02},{lag:.07,shake:.04,loss:.15}]){
    // The guest shoots with seat 1.
    const mine=seat===0
    for(const prelude of [1,3,4,5,8,11,12,13,14,15,16,17]){const s=shot({mine,versus:true,far:11,z:prelude%3-1,ask:{prelude}});ok(s.m.duel.pre);const long=JSON.stringify(encode(s.m,[]).du).length;ok(long<330,'it is small: '+long);const r=check('opening',both(s.m,(u,i)=>i?.1:.01,net));ok(r.H[0].out==='goal')}
    for(let k=0;k<6;k++){const s=shot({mine,versus:true,far:6+k,z:k-3,keep:mine?[1,2]:[4,5],ask:{rebounds:1}}),{m,p}=s;for(const [n,i] of (mine?[1,2]:[4,5]).entries())Object.assign(m.players[i],{x:p.dir*(X-5-k%3),z:n?-3:3.2,rethink:9});const r=check('second',both(m,(u,i)=>i?.07:.12,{...net,seconds:14}));ok(r.H.length>1&&r.H[1].rebound===1,'a second shot')}
    for(const z of [-2,1]){const s=scene({versus:true,keep:[0,3]}),{m}=s,a=m.players[mine?0:3],d=m.players[mine?3:0];m.chain=1;give(m,a,a.dir*(X-9),z,a.dir*2);Object.assign(d,{x:m.b.x+a.dir*1.2,z:z+.3,vx:a.dir*-2,vz:0,stun:0,wait:0});m.users=[m.players[0],m.players[3]];m.engage('tackle',d,a);const r=check('chain',both(m,(u,i)=>i?.12:.02,{...net,seconds:12}));ok(r.H.length===2&&r.H[1].kind==='shot'&&r.H[1].a===a.i,'and then the shot')}
    for(const z of [-1,0,1]){const s=shot({mine,versus:true,far:8,z,stick:0,ask:{blast:true}});const r=check('taken along',both(s.m,(u,i)=>i?.15:0,net));if(r.H[0].blast)ok(r.deep>.1&&r.deep<1.4,'he sees him in the net: '+r.deep)}
  }
  // Nobody at the other end presses, or his press is lost: it goes on without him.
  for(const seat of [0,1]){const e=[.1,.1];e[seat]=null;const r=online(start('tackle',seat).m,{lag:.12,e,seat});eq(r.u.win,1-seat);ok(r.held<=PATIENCE+.02);eq(r.u.grade[seat],'miss')}
  // Nonsense is brought back to what can be true, a press for another duel is not taken, and only one counts.
  for(const v of [NaN,'0',{},1e9,-1e9,Infinity,undefined,null]){
    const {m}=start('tackle',1),u=m.duel;while(u.t<1.1)m.update(dt,still,{x:0,z:0,rtt:60})
    ok(!m.press(1,0,u.id+1),'another duel');ok(m.press(1,v,u.id));const err=u.err[1];ok(Number.isFinite(err)&&err>-.3&&err<.1,'nonsense '+String(v)+' gives '+err);ok(!m.press(1,0,u.id));eq(u.err[1],err)
  }
  // He cannot claim a perfect moment that has not come yet, nor one long gone.
  {const {m}=start('tackle',1),u=m.duel;while(u.t<.75)m.update(dt,still,{x:0,z:0,rtt:40});m.press(1,0,u.id);ok(u.err[1]<-.2)}
  {const {m}=start('tackle',1),u=m.duel;u.human[0]=true;while(u.t<1.05+.22+.1)m.update(dt,still,{x:0,z:0,rtt:40});if(u.done<0){m.press(1,-.5,u.id);ok(u.err[1]>-.1)}}
  // A button that he pressed for the play, before he saw the scene, is not his press. The one he means for it still counts.
  for(const a of ['shoot','slide','pass','lob']){
    const {m}=start('tackle',1),u=m.duel,k={x:0,z:0,rtt:120};while(u.t<.6)m.update(dt,still,k);m.action(a,{x:0,z:0},1);eq(u.err[1],null,a)
    while(u.t<u.beat[1]+.06)m.update(dt,still,k);ok(m.press(1,0,u.id));ok(Math.abs(u.err[1])<.02)
  }
  // The guest sees what is special about a shot: a ball that is struck out of the air, and the man who throws himself in its way. He is not told how well the other one has hit it.
  for(const mine of [true,false]){
    const g=new Match(1,60,()=>{},false,true);g.side=1;g.mirror=true;const s=shot({versus:true,mine,far:6,leap:71});decode(g,wire(encode(s.m,[])));const u=g.duel;ok(u.leap&&u.style===71&&u.man===-1&&u.a===s.p.i&&u.seed===s.m.duel.seed)
    while(!s.m.duel.struck){if(mine&&s.m.duel.t>.99)s.m.press(0);s.m.update(dt,still,still)}decode(g,wire(encode(s.m,[])));ok(g.b.shot&&g.duel.struck);eq(g.duel.err[0],null)
  }
  {
    const {m}=scene({versus:true,keep:[0,4]}),p=m.players[0],o=m.players[4],g=new Match(1,60,()=>{},false,true);g.side=1;g.mirror=true;give(m,p,X-8,1);m.users=[p,m.players[3]];Object.assign(o,{x:X-5.5,z:1.4,stun:0});m.startDuel('shot',0,m.keeper(1).i)
    decode(g,wire(encode(m,[])));eq(g.duel.man,4);while(m.duel&&m.duel.out===''){m.update(dt,still,still);if(m.duel)decode(g,wire(encode(m,[])))}ok(m.duel.block&&g.duel.block&&g.duel.out==='block','he sees that it is blocked')
  }
  // A first-time shot opens the scene: a guest who took it sees at once how well he hit it. One he has to save tells him nothing.
  for(const [i,knows] of [[3,true],[0,false]]){
    const {m}=scene({versus:true,keep:[0,3]}),p=m.players[i];m.users=[m.players[0],m.players[3]];give(m,p,p.dir*(X-7),0);m.strike(p,.7,.5,'shot',1,true,0)
    const g=new Match(1,60,()=>{},false,true);g.side=1;g.mirror=true;decode(g,wire(encode(m,[])));eq(m.duel.from,1);eq(m.duel.err[0],0);eq(g.duel.err[0],knows?0:null)
  }
  // Controls that make no sense harm nobody's match, and nobody runs faster than the others.
  for(const [x,z] of [[NaN,0],['a',{}],[1e9,-1e9],[undefined,null],[Infinity,1]]){const k=stick(x,z);ok(Number.isFinite(k.x+k.z)&&Math.hypot(k.x,k.z)<=1+1e-9)}
  eq(stick(.6,0).x,.6);eq(stick('.5',-.5).z,-.5)
  // An opponent with another version of the game, older or newer: there is no match, and he is told so. With the same one there is.
  for(const [hello,want] of [[{score:0,moves:VERSION},'start'],[{score:0,moves:VERSION-1},'old'],[{score:0,duels:2},'old'],[{score:0,moves:String(VERSION)},'old'],[{score:0},'old']]){const said=[],l=new Link(t=>said.push(t));l.seat='host';l.score=1;l.useDirect=false;l.agree(hello);assert.deepEqual(said,[want]);eq(l.role,want==='start'?'host':null);l.reset()}
  // A picture without a scene ends the one he sees.
  const {m}=start('shot',0),g=new Match(1,60,()=>{},false,true);g.side=1;g.mirror=true;decode(g,wire(encode(m,[])));ok(g.duel);const old=wire(encode(m,[]));delete old.du;delete old.sp;decode(g,old);ok(!g.duel&&g.speed===1);tick(g,dt)
  const wide=kick({versus:true,perfect:true}).m;decode(g,wire(encode(wide,[])));eq(g.duel.gate[0],WIDE,'the guest sees the wide field too')
  ok(JSON.stringify(encode(m,[]).du).length<215,'it is small');ok(!('du' in encode(new Match(1,60),[])))
  const half=offs.sort((a,b)=>a-b)[offs.length>>1];ok(half<.3,'half of the scenes under '+half+' m')
  console.log('Duels online: '+n+' scenes with delay, jitter and loss, repeated, missing and impossible presses, special shots, other versions, and '+more+' with an opening, a second shot, a shot after a duel or a goalkeeper in the net, mostly under '+half.toFixed(2)+' m apart, at most '+far.toFixed(2)+', passed.')
}
}
if(on('camera')){
// ---- The camera of a scene near a goal: no post and no net between the lens and the two at the ball, and it never jumps while it goes along with them
{
  const {PerspectiveCamera,Vector3}=await import('three'),{Director}=await import('./director.mjs'),DEEP=1.32;let frames=0,hidden=0,scenes=0,most=0
  // Whether the way from the lens to a point goes through a post, the side, the roof or the back of a goal.
  const covered=(c,p)=>[1,-1].some(s=>{let was=null;for(let i=0;i<=60;i++){const k=i/60,x=(c.x+(p[0]-c.x)*k)*s-X,y=c.y+(p[1]-c.y)*k,z=c.z+(p[2]-c.z)*k,inside=x>0&&x<DEEP&&Math.abs(z)<MOUTH&&y<1.9;if(Math.hypot(x,Math.abs(z)-MOUTH)<.08&&y<1.9)return true;if(was&&inside!==was[0]&&(inside?was[1]:x)>0)return true;was=[inside,x]}return false})
  const run=(m,u,aspect,e,who)=>{
    const lens=new PerspectiveCamera(41,aspect,.1,200),v=new Director({camera:lens});let n=0,last=null;lens.position.set(m.b.x,6,m.b.z+12);scenes++
    while(m.duel===u&&n++<900){
      for(const i of [0,1])if(u.human[i]&&u.err[i]===null&&u.t>=u.beat[i]+e[i])m.press(m.players[i?u.d:u.a].team)
      m.update(1/60,still);v.update(1/60,n/60,m,0);if(m.duel!==u||!v.scene||v.k<1){last=null;continue}
      const part=v.scene.part,at=[v.at.x,v.at.z];if(last&&last[2]===part)most=Math.max(most,Math.hypot(at[0]-last[0],at[1]-last[1])*60);last=[...at,part];frames++
      if(who(part).filter(p=>covered(lens.position,[p.x,1.35,p.z])||covered(lens.position,[p.x,.6,p.z])).length>1||who(part).length===1&&covered(lens.position,[who(part)[0].x,1.35,who(part)[0].z]))hidden++
    }
  }
  for(const aspect of [16/9,.47])for(const goal of [1,-1])for(const off of [.9,2.2,3.6])for(const z of [-3.2,-1.5,0,1.5,3.2])for(const id of [1,3,13,33,45,51]){
    const to=id===33||id===45||id===13?-goal:goal,mine=to>0,{m}=scene(),a=m.players[mine?0:4],d=m.players[mine?4:0],s=SKILLS.get(id);m.steady=true
    give(m,a,goal*(X-off),z);Object.assign(d,{x:goal*Math.min(X-.2,Math.abs(a.x+to*1.6)),z:z+.25,fx:-to,fz:0,angle:-to*Math.PI/2,stun:0});m.users[0]=mine?a:d;ok(m.startDuel(s.kind,a.i,d.i));const u=m.duel;u.want=id
    const e=[s.win?.3:.005,s.win?.005:.3];for(const i of [0,1])if(!u.human[i])u.err[i]=e[i];run(m,u,aspect,e,()=>[a,d])
  }
  ok(hidden/frames<.004,'a goal in the way in '+hidden+' of '+frames+' pictures');ok(most<20,'the camera jumps: '+most+' m/s');ok(scenes>300)
  // A shot is cut together like a film (montage.mjs). No picture is too short to be seen, what has to be pressed is never cut up and always in the picture, and no two shots look alike.
  const {PRESS,SAVE,HIT}=await import('./montage.mjs'),spot=new Vector3(),films=new Set(),names=new Set(),all=[[],[]];let made=0,shown=0,away=0,least=9
  const film=(s,aspect,e,{calm=false,hurry=false}={})=>{
    const {m}=s,u=m.duel;if(!u)return;const me=u.human[0]?0:1,lens=new PerspectiveCamera(41,aspect,.1,200),v=new Director({camera:lens}),cuts=[],what=JSON.stringify({aspect,me,style:u.style,pre:u.pre?.move,far:X-Math.abs(u.pb.x1),z:u.pb.z1});let now=0,open=0
    v.calm=calm;v.told.push((w,part)=>{if(w==='cut')cuts.push({now,part,name:v.montage.view.name,left:[left(u,0),left(u,1)],done:u.done>=0,pressed:u.err[me]!==null||!me&&u.sure})});let last=null
    const seen=(p,y,wide=.98)=>{spot.set(p.x,y,p.z).project(lens);return spot.z<1&&Math.abs(spot.x)<wide&&Math.abs(spot.y)<wide}
    while(m.duel===u&&now<16){
      for(const i of [0,1])if(u.human[i]&&u.err[i]===null&&u.t>=u.beat[i]+e[i]&&!(!i&&u.sure))m.press(m.players[i?u.d:u.a].team)
      if(hurry&&u.sure&&!u.hurry)m.press(m.players[me?u.d:u.a].team)
      m.update(1/60,still);now+=1/60;if(m.duel!==u)break;v.update(1/60,now,m,0);if(!v.scene||v.k<1)continue
      const c=lens.position,{view,part}=v.montage,p=m.players[u.a],k=m.players[u.d];open++
      // Between two cuts the camera goes along, it does not leap. The first one may come down from above.
      const {x,y,z}=v.at;if(last?.n===cuts.length&&!view.rides){const l=Math.hypot(x-last.x,y-last.y,z-last.z)*60;ok(l<(aspect<1?28:v.montage.q.first?24:18),'it leaps, '+l.toFixed(1)+' m/s: '+part+' '+view.name+' at '+u.t.toFixed(2)+', save '+u.save+what)}last={n:cuts.length,x,y,z}
      ok(Number.isFinite(c.x+c.y+c.z)&&c.y>.12&&c.y<9,'it stands on the pitch '+view.name+what);ok(view.deep||v.outside(c.x,c.z)<.3,'it stays where there is room: '+view.name+what)
      // Whoever has to press sees his player, and a goalkeeper sees the ball too, once it is near.
      if(u.done<0&&part===(me?'save':'press')&&u.err[me]===null){shown++;const w=me?k:p;if(!seen(w,.95)||(me?left(u,1)<.3&&!seen(m.b,m.b.y):!u.leap&&!seen(m.b,m.b.y)))away++}
    }
    ok(open>60,'it is seen '+what);made++
    for(const [i,c] of cuts.entries()){
      // After a move he strikes a little sooner, and the goalkeeper has as long as the ball flies.
      if(i&&!c.pressed&&!c.done)ok(c.left[me]>(me?Math.min(SAVE,FLIGHT[0]-1-HIT):u.pre?.83:PRESS)-.05,'nothing changes any more before the press: '+c.part+' '+c.name+' '+c.left[me]+what)
      const next=cuts[i+1];if(next&&!(next.done&&!c.done)){const l=next.now-c.now;least=Math.min(least,l);ok(l>.19,'a picture of only '+l+' s: '+c.part+' '+c.name+', then '+next.part+' '+next.name+what)}
      names.add(c.part+' '+c.name)
    }
    if(calm)ok(cuts.length<7,'calm: '+cuts.map(c=>c.name));else{all[me].push(cuts.length);films.add(cuts.map(c=>c.name).join())}
  }
  for(const aspect of [16/9,2.1,.47])for(const mine of [true,false])for(const far of [3,5,8,12])for(const z of [-4,-1.5,0,2.5,5])film(shot({mine,far,z}),aspect,[[.005,.2],[.2,.005]][+(z>0)])
  for(const aspect of [16/9,.47])for(const mine of [true,false])for(const leap of [71,72,73,74,75,76,77,88,89])film(shot({mine,far:5+leap%3,z:leap%5-2,leap}),aspect,[.02,.02])
  for(const aspect of [16/9,.47])for(const prelude of [1,3,4,5,8,11,12,13,14,15,16,17])film(shot({far:12,z:prelude%5-2,ask:{prelude}}),aspect,[.02,.02])
  for(const mine of [true,false])for(const far of [4,9])film(shot({mine,far}),16/9,[.02,.02],{calm:true})
  for(const far of [4,6,9,12])for(const z of [-3,0,3])film(shot({far,z}),16/9,[.02,.02],{hurry:true})
  const mean=l=>l.reduce((a,b)=>a+b,0)/l.length
  ok(made>180);ok(away/shown<.01,'out of the picture in '+away+' of '+shown);ok(mean(all[0])>5&&mean(all[1])>3,'cuts: '+mean(all[0])+' and '+mean(all[1]));ok(films.size>(made-16)*.8,'different ones: '+films.size+' of '+made);ok(names.size>40,'views used: '+names.size)
  console.log('The camera beside a goal: '+scenes+' tackles, '+(hidden/frames*100).toFixed(2)+' % hidden, at most '+most.toFixed(1)+' m/s. '+made+' shots with '+mean(all[0]).toFixed(1)+' cuts of the own ones and '+mean(all[1]).toFixed(1)+' of the others, '+films.size+' different ones, none shorter than '+least.toFixed(2)+' s, out of the picture '+(away/shown*100).toFixed(2)+' % passed.')
}
}
if(on('matches')){
// ---- Whole matches: nothing breaks, every scene ends, slow motion never stays on
{
  const {person}=await import('./simulate.mjs');let scenes=0,slow=0,all=0
  for(const level of [0,1,2])for(const miss of [.05,.15]){const c=person(level,miss,90);ok(c.ended);scenes+=c.scenes;slow+=c.slow;all+=c.match}
  ok(all/scenes>5&&all/scenes<14&&slow/all<.48,'a scene every '+all/scenes+' s, slow '+slow/all)
}
console.log('Duels: whole matches passed.')
}
