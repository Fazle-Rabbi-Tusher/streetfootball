// The rules of the duels, in plain node: when one starts, who wins, what happens then, and the online copy.
import assert from 'node:assert/strict'
import {Match,X,Z,R,MOUTH,SLIDE} from './match.mjs'
import {grade,guess,left,PERFECT,GOOD,POOR,EVEN,HOLD,REACT,TRUCE,SETTLE,PATIENCE,SKIP,BOOST,WIDE} from './duel.mjs'
import {wheel,field,clicks,TRICKS} from './wheel.mjs'
import {encode,decode,tick,tap,predict,remember,settle,stick,Link} from './net.mjs'
const still={x:0,z:0},dt=1/120,wire=o=>JSON.parse(JSON.stringify(o)),ok=assert.ok,eq=assert.equal
const apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// A match in play with everybody but the named players far away and out of the game.
const scene=({level=1,versus=false,keep=[]}={})=>{
  const seen=[],m=new Match(level,60,(e,p)=>seen.push([e,p]),false,versus);m.duels=true;m.phase='play';m.truce=0;m.owner=null
  for(const p of m.players)if(!p.gk)Object.assign(p,{x:-14+p.i*.2,z:p.i*2-6,stun:keep.includes(p.i)?0:99})
  return {m,seen,has:e=>seen.some(x=>x[0]===e),count:e=>seen.filter(x=>x[0]===e).length}
}
const give=(m,p,x,z,vx=0)=>{Object.assign(p,{x,z,vx,vz:0,fx:p.dir,fz:0,angle:p.dir*Math.PI/2,stun:0,safe:0});Object.assign(m.b,{x:x+p.dir*.5,z,y:R,vx,vz:0,vy:0,shot:false,last:p,spin:0});m.owner=m.hit=p;p.safe=0}
// Runs to the end of the duel. e: what each side presses, null for nothing. Checks that nothing ever jumps.
const play=(o,e,{k=still,k2=still,after=0,limit=6}={})=>{
  const {m}=o,u=m.duel;let n=0
  const was=m.players.map(p=>({x:p.x,z:p.z})),ball={...m.b};o.speeds=[]
  while((m.duel===u||after-->0)&&n++<limit*120+after+200){
    for(const i of [0,1])if(m.duel===u&&u.err[i]===null&&e[i]!==null&&u.t>=u.beat[i]+e[i]&&u.done<0){if(u.human[i])ok(m.press(m.players[i?u.d:u.a].team));else u.err[i]=e[i]}
    if(m.duel===u&&!u.human.every(Boolean))u.plan=[9,9]
    m.update(dt,k,k2);const g=dt*Math.max(m.speed,.05)
    for(const [i,p] of m.players.entries()){ok(m.party||Math.hypot(p.x-was[i].x,p.z-was[i].z)<=16*g+(i>5?.03:.004),'player '+i+' jumps '+JSON.stringify([Math.hypot(p.x-was[i].x,p.z-was[i].z)/g,u.kind,u.t,u.a,u.d,was[i].x,was[i].z,p.x,p.z,m.b.x,m.speed,e,o.seen.slice(-3).map(v=>v[0])]));Object.assign(was[i],{x:p.x,z:p.z});ok(Math.abs(p.x)<X&&Math.abs(p.z)<Z)}
    const b=m.b;if(m.phase==='play'&&!b.hands&&!m.owner?.hands)ok(Math.hypot(b.x-ball.x,b.y-ball.y,b.z-ball.z)<=32*g+.004,'the ball jumps')
    Object.assign(ball,{x:b.x,y:b.y,z:b.z});if(m.duel===u)o.speeds.push(m.speed);ok(Number.isFinite(b.x+b.y+b.z))
  }
  ok(n<limit*120+200,'the scene ends');return u
}
// ---- Windows and fairness
for(const [e,g] of [[0,'perfect'],[PERFECT,'perfect'],[-.051,'good'],[GOOD,'good'],[-.14,'poor'],[POOR,'poor'],[.23,'miss'],[null,'miss']])eq(grade(e),g)
const tackle=(o={},gap=1.4)=>{
  const s=scene({keep:[0,3],...o}),{m}=s,[a,d]=o.mine?[m.players[0],m.players[3]]:[m.players[3],m.players[0]]
  give(m,a,a.dir*-1,.5,a.dir*4);Object.assign(d,{x:m.b.x+a.dir*gap*.95,z:.8,vx:a.dir*-3,vz:0,stun:0,wait:0});m.users[0]=m.players[0];if(m.users[1])m.users[1]=m.players[3]
  return Object.assign(s,{a,d})
}
const shot=({far=8,z=1,stick=.8,power=.6,mine=true,versus=false,level=1,perfect=false,ago=99,luck=false}={})=>{
  const s=scene({versus,level,keep:[mine?0:3]}),{m}=s;m.duelled=-ago;const p=m.players[mine?0:3],k=m.keeper(mine?1:0);give(m,p,p.dir*(X-far-.5),z,p.dir*3);m.users[p.team]=mine||versus?p:null
  for(const q of m.team(1-p.team))q.x=-p.dir*14
  // By how much it would miss is a matter of luck: here by nothing, unless luck is what it is about.
  const real=Math.random;if(!luck)Math.random=()=>.5;m.request(p,'shot',{x:p.dir,z:stick},power,perfect);Math.random=real;return Object.assign(s,{p,k})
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
}
// ---- Who wins, and what he gets
const places=[]
for(const slide of [false,true])for(const mine of [false,true])for(const [e,win] of [[[.02,.1],0],[[.1,-.02],1],[[-.04,.05],0],[[null,.2],1],[[.2,null],0],[[null,null],0],[[.3,.25],0]]){
  const s=tackle({mine}),{m,a,d}=s
  if(slide){m.slide(d,{x:-a.dir,z:0});m.engage('slide',d,a)}else m.engage('tackle',d,a)
  const u=m.duel;ok(u);const spy=m.update;let beat=null
  m.update=function(...x){spy.apply(this,x);if(!beat&&m.duel===u&&u.t>=u.beat[0])beat={gap:apart(a,d),ball:apart(a,m.b),reach:apart(d,m.b),face:Math.cos(a.angle-Math.atan2(d.x-a.x,d.z-a.z)),slide:SLIDE-d.slide}}
  play(s,e);m.update=spy;const what=JSON.stringify({slide,mine,e})
  if(slide)ok(Math.abs(beat.reach-1.1)<.05&&Math.abs(beat.slide-.32)<.03,'the slide is at the ball on the beat '+what+JSON.stringify(beat));else ok(Math.abs(beat.gap-.95)<.03,'face to face '+beat.gap)
  ok(Math.abs(beat.ball-.42)<.03&&beat.face>.95,'ball and faces '+JSON.stringify(beat))
  eq(u.win,win,what);eq(u.out,win?'steal':'past');eq(m.owner?.i,win?d.i:a.i,'the winner has the ball '+what+s.seen.slice(-6).map(v=>v[0]));const w=win?d:a,l=win?a:d
  ok(apart(w,m.b)<1.15,'at his feet '+apart(w,m.b)+what);ok(l.stun>.5||l.slide>.5,'the loser is out of it for about a second');ok(!w.stun&&w.safe>=TRUCE-.05&&m.truce>=TRUCE-.05&&!m.duel&&m.speed===1)
  eq(s.count('duelwin'),1);ok(s.has(win?'take':'beaten'));ok(m.stats[0].shots===0)
  eq(m.stats[w.team].duels,1);eq(m.stats[l.team].duels,0);eq(m.stats[0].aces+m.stats[1].aces,u.grade.filter((g,i)=>g==='perfect'&&u.human[i]).length)
  // Protected: the same man cannot start again at once, and nobody else can.
  const f=m.players[win===+mine?0:3];if(m.owner!==f){Object.assign(f,{x:m.b.x+.6,z:m.b.z,stun:0,wait:0,slide:0});m.tackle(f);m.update(dt,still);ok(!m.duel&&m.owner===w)}
  places.push(apart(w,l))
}
ok(Math.min(...places)>.6,'nobody stands in the other: '+Math.min(...places))
// Along the walls, in the corners and from behind it works too, with either stick.
for(const [x,z] of [[X-1,Z-1],[1-X,1-Z],[0,Z-.5],[X-.9,4],[2,1]])for(const mine of [false,true])for(const from of [0,1.6,3.1,4.5])for(const win of [0,1])for(const k of [still,{x:0,z:-1},{x:1,z:0}]){
  const s=tackle({mine}),{m,a,d}=s;give(m,a,x*.99,z*.97,a.dir*3);Object.assign(m.b,{x:Math.max(-X+.3,Math.min(X-.3,m.b.x))});Object.assign(d,{x:Math.max(-X+.4,Math.min(X-.4,x+Math.cos(from)*1.5)),z:Math.max(-Z+.4,Math.min(Z-.4,z+Math.sin(from)*1.5)),vx:-3*Math.cos(from),vz:-3*Math.sin(from)})
  m.engage('tackle',d,a);play(s,win?[.2,0]:[0,.2],{k});eq(m.owner?.i,win?d.i:a.i,'from '+[x,z,mine,from,win,m.b.x,m.b.z,a.x,a.z,d.x,d.z])
}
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
  const waits=[],seeds=new Set(),say={}
  for(const kind of ['tackle','slide','shot'])for(const soon of [false,true])for(let i=0;i<40;i++){
    let s;do s=kind==='shot'?shot({ago:soon?1:99,luck:true}):tackle();while(kind==='shot'&&!s.m.duel);const {m}=s;if(kind==='tackle'&&soon)m.duelled=m.elapsed-SETTLE-.1
    if(kind==='slide'){m.slide(s.d,{x:-s.a.dir,z:0});if(soon)m.duelled=m.elapsed-SETTLE-.1;m.engage('slide',s.d,s.a)}else if(kind==='tackle')m.engage('tackle',s.d,s.a)
    const u=m.duel;u.plan=[9,9];seeds.add(u.seed);const said=left(u,0);let real=0,at=null,last=u.t,strike=0
    while(u.t<u.beat[0]){m.update(dt,still);real+=dt;if(u.t<u.beat[0]){ok(Math.abs(left(u,0)-(said-real))<.012,'the wheel knows how long it takes '+[left(u,0),said-real]);if(u.beat[0]-last<=EVEN-.01)ok(Math.abs(u.t-last-dt)<1e-9,'real seconds at the end')}last=u.t}
    waits.push(real-(u.beat[0]-u.from));(say[kind+(soon?' again':'')]??=[]).push(real)
    if(kind==='shot'){strike=0;let was=left(u,1),t=0;while(u.t<u.beat[1]){m.update(dt,still);strike+=dt;t+=dt;if(u.sure){at??=[left(u,1),t];ok(Math.abs(left(u,1)-(at[0]-(t-at[1])))<.02,'so does that of the goalkeeper')}}(say.save??=[]).push(strike);ok(was>.5)}
  }
  ok(seeds.size>235,'every wheel is another one: '+seeds.size)
  for(const [k,list] of Object.entries(say)){const lo=Math.min(...list),hi=Math.max(...list);ok(hi-lo>.3&&lo>.85&&hi<2.1,k+' takes '+lo.toFixed(2)+' to '+hi.toFixed(2)+' s')}
  ok(Math.min(...waits)>=HOLD[0][0]-.01&&Math.max(...waits)<=HOLD[0][1]+.02);ok(Math.min(...say.save)>=1.05&&Math.max(...say.save)<=1.45+REACT[1],'the save '+[Math.min(...say.save),Math.max(...say.save)])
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
// A person's perfect press beats the computer's, however near that one was. Between two persons the nearer one wins.
for(const mine of [true,false])for(const [me,cpu,win] of [[.028,.004,true],[-.034,0,true],[.05,.02,false],[.05,.09,true]]){
  const s=tackle({mine});s.m.engage('tackle',s.d,s.a);eq(play(s,mine?[me,cpu]:[cpu,me]).win===(mine?0:1),win,JSON.stringify([mine,me,cpu]))
}
{const s=tackle({versus:true});s.m.users=[s.m.players[0],s.m.players[3]];s.m.engage('tackle',s.d,s.a);eq(play(s,[.028,.004]).win,1)}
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
  const q=tackle();q.m.duelled=q.m.elapsed-SETTLE-.1;q.m.engage('tackle',q.d,q.a);eq(q.m.duel.from,SKIP.tackle);eq(q.m.duel.beat[0],1.05);play(q,[.1,.0]);ok(q.speeds.length<(2.45+HOLD[1][1])*120)
}
// ---- A pause stops everything, a restart and a goal end the scene, and the whistle waits for it
{
  const s=tackle(),{m}=s;m.engage('tackle',s.d,s.a);m.restart(0);ok(!m.duel&&m.speed===1&&m.phase==='ready')
  const t=tackle();t.m.time=.1;t.m.engage('tackle',t.d,t.a);const u=t.m.duel;while(t.m.duel){t.m.update(dt,still);ok(t.m.phase==='play'||!t.m.duel)}ok(u.done>0&&t.m.time===0);eq(t.m.phase,'end');eq(t.count('end'),1)
}
// ---- Shots
const flown=(s,e,o)=>{const u=s.m.duel;let met=null;const w=s.m.update,b=s.m.b;s.m.update=function(...x){w.apply(this,x);if(!met&&u.struck&&u.t>=u.beat[1]){met={d:Math.hypot(b.x-u.at.x,b.y-u.at.y,b.z-u.at.z),z:s.k.z,dive:s.k.dive,vz:Math.hypot(b.vx,b.vz)}}};play(s,e,o);s.m.update=w;return {u,met}}
{
  for(const mine of [true,false])ok(shot({mine,ago:.5}).m.duel,'a shot always has its scene, however soon')
  let n=0,goals=0
  for(const mine of [true,false])for(const far of [2.2,8,16.5])for(const z of [-5,1])for(const stick of [-.9,0,.9])for(const [e,win] of [[[.0,.06],0],[[.12,.03],1],[[null,.2],1],[[.21,null],0],[[.18,-.04],1],[[-.04,.05],0]]){
    const s=shot({mine,far,z,stick});if(!s.m.duel){ok(Math.hypot(far,z)<3||far>16,'a shot from '+far+','+z+' is a scene');continue}
    n++;eq(s.m.duel.kind,'shot');eq(s.m.duel.a,s.p.i);eq(s.m.duel.d,s.k.i);const {u,met}=flown(s,e,{after:80,k:mine?{x:.3,z:stick}:still}),what=JSON.stringify({mine,far,z,stick,e,at:u.at,met})
    eq(u.win,win,what);ok(met.d<.45,'the ball is at the glove on the beat '+what);eq(s.count('shot'),1);eq(s.m.stats[s.p.team].shots,1)
    ok(Math.abs(u.at.z)<MOUTH+1.1&&u.at.y<1.9&&u.at.y>=R-.01,what);if(u.hand)ok(Math.sign(u.at.z-met.z)===u.hand*s.k.dir&&Math.abs(Math.abs(u.at.z-met.z)-.9)<.55&&met.dive>.4,'he is there with that hand '+what)
    else ok(Math.abs(u.at.z-met.z)<.3&&!met.dive,'on his feet '+what)
    if(win){ok(s.has('save')&&!s.has('goal'),'saved '+what);eq(s.m.saves[s.k.team],1);ok(u.out==='hold'?s.m.owner===s.k||s.has('pass')||s.has('lob'):u.out==='push'&&!s.m.b.shot,what)}
    else{eq(u.out,'goal');ok(s.m.phase==='goal'&&s.m.goalTeam===s.p.team&&!s.has('save')&&!s.has('post'),'goal '+what);goals++}
  }
  ok(n>170&&goals>60,n+' shots')
  // A better press is a harder shot, nearer to the post.
  const hard=shot({far:9,z:0}),weak=shot({far:9,z:0}),a=flown(hard,[0,.2]),b=flown(weak,[.2,.21])
  ok(a.met.vz>b.met.vz+4&&Math.abs(a.u.at.z)>Math.abs(b.u.at.z)+.4,'hard into the corner, weakly at him')
  // A held kick let go in the green of the power bar: the shooter's green field is wider, but only a person's.
  for(const [perfect,mine,win] of [[true,true,0],[false,true,1],[true,false,1]]){const s=shot({mine,perfect});eq(s.m.duel.gate[0],perfect&&mine?WIDE:1);eq(play(s,[.06,.01]).win,win);eq(s.m.duel?.grade[0]??(win?'good':'perfect'),win?'good':'perfect')}
  // Near the goal, with nobody in the way, the display says so.
  for(const [far,z,man,says] of [[8,0,null,'shoot'],[14,0,null,''],[8,0,[4,0],''],[8,-5,null,'shoot']]){const s=scene({keep:[0]}),{m}=s;give(m,m.players[0],X-far,z);m.users[0]=m.players[0];if(man)Object.assign(m.players[4],{x:X-man[0],z:man[1],stun:0});eq(m.chance(m.players[0]),says,JSON.stringify([far,z,man]))}
  // Both missed: it goes in sometimes, mostly not.
  let in0=0;for(let i=0;i<60;i++){const s=shot();if(flown(s,[null,null]).u.win===0)in0++}ok(in0>1&&in0<35,'both missed: '+in0+' of 60 went in')
  // Not a scene: wide, a man in the way, a goalkeeper on the ground, and computer against computer.
  const none=f=>{const s=shot({far:30});ok(!s.m.duel);give(s.m,s.p,X-8,0);s.m.pending=null;f(s.m,s);s.m.request(s.p,'shot',{x:1,z:0},.6);return !s.m.duel}
  ok(none((m,s)=>Object.assign(m.players[4],{x:X-5,z:0}))&&none((m,s)=>s.k.dive=1)&&none(m=>m.users[0]=null)&&none(m=>m.duels=false));ok(!none(()=>{}))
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
      scenes++;const d=m.duel;ok(d.kind==='shot'&&d.from===1&&d.t>=1&&d.struck&&d.at&&d.err[0]!==null,'starts at the strike');eq(Math.abs(d.err[0])<=PERFECT+1e-9,better,'error '+d.err[0]);if(!better)ok(d.err[0]<0,'too early is negative')
      ok(!m.press(0),'he has pressed already');const w=flown(s,[null,better?.1:.02],{after:60});ok(w.met.d<.45);eq(w.u.win,better?0:1)
    }
    ok(scenes>=(better?10:2),press+' '+lead+': '+scenes)
  }
}
console.log('Duels: presses, short scenes, whistle, restart, shots, saves, goals, both missed and first-time shots passed.')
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
// ---- Online. The guest sees the scene later and presses by his own clock; the host counts what the guest saw.
{
  // lag: seconds one way. shake: up to this much more, at random. loss: part of the pictures that never arrive.
  const online=(host,{lag=.05,shake=0,loss=0,seat=1,e=[0,0],twice=false,known=true}={})=>{
    const guest=new Match(0,60,()=>{},false,true),line=[],mail=(way,f)=>line.push([now+lag+Math.random()*shake,f]);guest.side=1;guest.mirror=true
    let now=0,n=0,seen=0,held=0,jump=0,u=null,g=null,told=true,late=0;const k2={x:0,z:0,rtt:known?Math.round((2*lag+shake)*1000):0}
    decode(guest,wire(encode(host,[])));tick(guest,dt)
    const was={x:0,z:0},shown={}
    while(now<7.5&&(!u||host.duel===u||guest.duel||now<shown.end+.3)){
      now+=dt;n++;u??=host.duel
      if(u&&host.duel===u){
        const mine=1-seat;if(u.err[mine]===null&&e[mine]!==null&&u.t>=u.beat[mine]+e[mine])ok(host.press(0))
        if(u.done<0&&u.t>Math.max(...u.beat)+POOR)held+=dt
      }
      host.update(dt,still,k2);if(u&&host.duel!==u)shown.end??=now
      if(n%4===0&&Math.random()>=loss){const q=wire(encode(host,[])),at=n;mail(0,()=>{if(at>seen){seen=at;decode(guest,q)}})}
      for(const m of line.filter(m=>m[0]<=now)){line.splice(line.indexOf(m),1);m[1]()}
      const p=guest.players[host.duel?.a??0],id=p.i;Object.assign(was,{x:p.x,z:p.z});tick(guest,dt);predict(guest,dt,{x:1,z:0});if(guest.duel&&g)jump=Math.max(jump,Math.hypot(p.x-was.x,p.z-was.z))
      if(guest.duel){
        g=guest.duel;if(g.done<0&&g.err[1-seat]!==null)told=false
        if(g.err[seat]===null&&g.done<0&&e[seat]!==null&&g.t>=g.beat[seat]+e[seat]){const m=wire(tap(guest));ok(m&&m.d===g.id&&Math.abs(m.v-e[seat])<.012,'his own clock '+JSON.stringify(m));eq(tap(guest),null);for(let i=twice?3:1;i>0;i--)mail(1,()=>{if(host.press(1,m.v,m.d))late++})}
      }
    }
    return {u,g,guest,held,jump,told,late}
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
    ok(kind==='shot'?r.g.at&&Math.abs(r.g.at.z-r.u.at.z)<.01&&r.g.hand===r.u.hand:Math.hypot(r.g.nx,r.g.nz)>.99&&r.g.flip===r.u.flip&&r.g.pa.x1!==undefined)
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
  for(const a of ['shoot','slide','pass']){
    const {m}=start('tackle',1),u=m.duel,k={x:0,z:0,rtt:120};while(u.t<.6)m.update(dt,still,k);m.action(a,{x:0,z:0},1);eq(u.err[1],null,a)
    while(u.t<u.beat[1]+.06)m.update(dt,still,k);ok(m.press(1,0,u.id));ok(Math.abs(u.err[1])<.02)
  }
  // A first-time shot opens the scene: a guest who took it sees at once how well he hit it. One he has to save tells him nothing.
  for(const [i,knows] of [[3,true],[0,false]]){
    const {m}=scene({versus:true,keep:[0,3]}),p=m.players[i];m.users=[m.players[0],m.players[3]];give(m,p,p.dir*(X-7),0);m.strike(p,.7,.5,'shot',1,true,0)
    const g=new Match(1,60,()=>{},false,true);g.side=1;g.mirror=true;decode(g,wire(encode(m,[])));eq(m.duel.from,1);eq(m.duel.err[0],0);eq(g.duel.err[0],knows?0:null)
  }
  // Controls that make no sense harm nobody's match, and nobody runs faster than the others.
  for(const [x,z] of [[NaN,0],['a',{}],[1e9,-1e9],[undefined,null],[Infinity,1]]){const k=stick(x,z);ok(Number.isFinite(k.x+k.z)&&Math.hypot(k.x,k.z)<=1+1e-9)}
  eq(stick(.6,0).x,.6);eq(stick('.5',-.5).z,-.5)
  // An opponent with an older copy of the game: he says nothing of duels, so there are none; his pictures have none in them.
  for(const [hello,want] of [[{score:0,duels:2},2],[{score:0,duels:1},1],[{score:0,duels:'x'},0],[{score:0},0],[null,0]]){const l=new Link(()=>{});l.seat='host';l.score=1;l.useDirect=false;l.agree(hello);eq(l.duels,want);l.reset();eq(l.duels,0)}
  // One whose copy is from before the wheel expects a fixed beat, so he gets it.
  for(let i=0;i<20;i++){const {m}=i%2?tackle({versus:true}):start('shot',0);m.steady=true;if(i%2){m.users=[m.players[0],m.players[3]];m.engage('tackle',m.players[0],m.players[3])}else{const p=m.players[3];m.duel=null;give(m,p,p.dir*8,0,p.dir*3);m.request(p,'shot',{x:p.dir,z:.5},.6)};if(!m.duel)continue;let n=0;const u=m.duel;while(u.t<u.beat[0]){m.update(dt,still);n++}ok(Math.abs(n*dt-(u.beat[0]-u.from))<.02,'no wait')}
  const {m}=start('shot',0),g=new Match(1,60,()=>{},false,true);g.side=1;g.mirror=true;decode(g,wire(encode(m,[])));ok(g.duel);const old=wire(encode(m,[]));delete old.du;delete old.sp;decode(g,old);ok(!g.duel&&g.speed===1);tick(g,dt)
  const wide=shot({versus:true,perfect:true}).m;decode(g,wire(encode(wide,[])));eq(g.duel.gate[0],WIDE,'the guest sees the wide field too')
  ok(JSON.stringify(encode(m,[]).du).length<215,'it is small');ok(!('du' in encode(new Match(1,60),[])))
  console.log('Duels online: '+n+' scenes with delay, jitter and loss, repeated, missing and impossible presses, and older copies passed.')
}
// ---- Whole matches: nothing breaks, every scene ends, slow motion never stays on
{
  const {person}=await import('./simulate.mjs');let scenes=0,slow=0,all=0
  for(const level of [0,1,2])for(const miss of [.05,.15]){const c=person(level,miss,90);ok(c.ended);scenes+=c.scenes;slow+=c.slow;all+=c.match}
  ok(all/scenes>6&&all/scenes<16&&slow/all<.34,'a scene every '+all/scenes+' s, slow '+slow/all)
}
console.log('Duels: whole matches passed.')
