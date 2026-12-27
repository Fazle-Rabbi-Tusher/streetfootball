// The rules of the match, in plain node: kick-off, ball control, kicks, tackles, goalkeepers, celebrations, squads and whole matches.
// The slow scenes have a test of their own (duel-test.mjs). node verify.mjs play kicks ... runs only those parts; without a name all of them run.
import assert from 'node:assert/strict'
import {Match,X,Z,R,SPAN,SLIDE,clamp} from './match.mjs'
import {BAR,MOUTH,POST,integrate} from './physics.mjs'
import {SKILLS} from './skills.mjs'
import {SHOTS} from './moves-shots.mjs'
import {SETTLE} from './duel.mjs'
import {Link} from './net.mjs'
const PARTS=['play','kicks','tackles','josh','keeper','party','squads','matches'],only=process.argv.slice(2),on=name=>!only.length||only.includes(name);assert.ok(only.every(n=>PARTS.includes(n)),'no such part')
const neutral={x:0,z:0},right={x:1,z:0},dt=1/120,far=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
function advance(g,n,k=neutral){for(let i=0;i<n;i++)g.update(dt,k)}
// Goes on until f says so. Says how many steps that took.
const until=(g,f,k=neutral,most=600)=>{let n=0;while(!f()&&n<most){g.update(dt,k);n++}assert.ok(n<most,'it never happens: '+f);return n}
// Everybody but the person's man is far away and out of the match.
function isolation(level=1,versus=false){
  const events=[],m=new Match(level,60,e=>events.push(e),false,versus);m.truce=0
  for(const p of m.players.slice(1))if(!p.gk){p.x=-11;p.z=-5+p.i;p.stun=99}
  m.events=events;return m
}
const put=(p,x,z,o={})=>Object.assign(p,{x,z,vx:0,vz:0,fx:p.dir,fz:0,angle:p.dir*Math.PI/2,stun:0,safe:0,wait:0,...o})
const give=(m,p,x=p.x,z=p.z,v=0)=>{put(p,x,z,{vx:v*p.dir});Object.assign(m.b,{x:x+p.dir*.45,z,y:R,vx:v*p.dir,vy:0,vz:0,last:p,shot:false,spin:0,free:0});m.owner=m.hit=p;m.receiver=null;m.air=null;m.opening=false;m.phase='play';if(m.users[p.team])m.users[p.team]=p}
if(on('play')){
{
  // Controls that arrive in another order than they were sent: the newest counts.
  const link=Object.assign(Object.create(Link.prototype),{role:'host',ack:0})
  for(const q of [40,42,41])link.take({t:'i',q,k:[q===42?0:1,0,false,false]})
  assert.equal(link.ack,42);assert.equal(link.k2.x,0)
}
{
  // Against the computer the first kick-off waits for the person, however long that takes. Pass starts it, and so does any direction.
  const g=new Match(1,60);assert.equal(g.phase,'ready');assert.equal(g.owner,g.user);advance(g,3000);assert.equal(g.phase,'ready');assert.equal(g.time,60)
  g.action('pass',{x:0,z:1});assert.equal(g.phase,'play');until(g,()=>g.owner===g.players[1],neutral,200)
  assert.equal(g.user,g.owner,'he plays the one who gets it');assert.equal(g.stats[0].passes,1)
  const h=new Match(1,60);advance(h,1,right);assert.equal(h.phase,'play')
  // Between two people it comes by itself, and so does every later one.
  const two=new Match(1,60,()=>{},false,true);assert.ok(until(two,()=>two.phase==='play')*dt>3);g.restart(0);const own=until(g,()=>g.phase==='play')*dt;assert.ok(own>1.5&&own<2.2,'after a goal of the computer nobody waits long for his own kick-off '+own)
  g.restart(1);assert.ok(until(g,()=>g.phase==='play')*dt<1.5,'the computer does not wait long')
  // The computer's kick-off: nobody takes the ball off it in the first moment, and it has a man free for the first pass.
  let kept=0;for(let i=0;i<40;i++){const m=new Match(i%3,60);m.restart(1);until(m,()=>m.phase==='play');for(let n=0;n<170&&!m.duel;n++){if(n%20===5)m.action('shoot',right);m.update(dt,right)}kept+=(m.owner||m.receiver)?.team===1}
  assert.ok(kept>34,'the computer keeps the ball at its kick-off: '+kept+' of 40')
}
{
  // Goals at both ends, and what comes off the end wall.
  const g=new Match(1,60)
  for(const t of [0,1]){
    g.restart(t);g.phase='play';g.owner=null;const s=t?-1:1
    Object.assign(g.b,{x:(X-.051)*s,z:3,y:R,vx:s*18,vz:0});advance(g,1);assert.equal(g.phase,'play');assert.ok(g.b.vx*s<0)
    Object.assign(g.b,{x:(X-.051)*s,z:0,y:R,vx:s*18});advance(g,1);assert.equal(g.phase,'play');advance(g,1);assert.equal(g.phase,'goal');assert.equal(g.points[t],1)
    // Somebody always celebrates, and the kick-off waits for it.
    for(let i=0;i<1000&&g.phase==='goal';i++)advance(g,1)
    assert.equal(g.owner.team,1-t);assert.equal(g.phase,'ready')
  }
}
for(const side of [-1,1])for(const mode of ['post','bar','goal','miss']){
  const m=isolation(),b=m.b;m.owner=null;m.phase='play';for(const t of [0,1])Object.assign(m.keeper(t),{x:t,z:Z-1,stun:99})
  Object.assign(b,{x:side*(X-.52),y:mode==='bar'?BAR:R+.12,z:mode==='post'?-MOUTH:mode==='miss'?MOUTH+.28:0,vx:side*25,vz:0,vy:0,shot:true})
  advance(m,7)
  if(mode==='goal'){
    assert.equal(m.phase,'goal');assert.equal(m.goalTeam,side===1?0:1)
    advance(m,33);assert.ok(m.ripple);assert.ok(side*b.x>X+R)
    assert.equal(m.events.filter(e=>e==='net').length,1)
  }else{
    assert.equal(m.phase,'play');assert.ok(b.vx*side<0);assert.equal(m.events.includes('post'),mode!=='miss')
    assert.ok(side*b.x<X-POST)
  }
}
{
  const dry={x:0,z:0,y:R,vx:4,vz:0,vy:0,spin:0},mud={...dry,x:3.2,z:.45}
  for(let step=0;step<19;step++)for(const b of [dry,mud])integrate(b,1/120,false,()=>{})
  assert.ok(mud.vx<dry.vx-.27)
  // A high, lofted pass meets the breeze. It cannot move a resting ball.
  const drift=venue=>{const b={x:0,y:2.5,z:0,vx:0,vy:2,vz:8,spin:0};for(let i=0;i<75;i++)integrate(b,1/120,venue,()=>{},i/120);return b.x}
  // It blows as hard on the riverbank as on the field, more lightly between the houses of Old Dhaka, and not at all in the workshop.
  assert.ok(drift(2)>.018&&drift(2)<.1&&Math.abs(drift(1)-drift(2))<1e-9);assert.ok(drift(0)>.2*drift(2)&&drift(0)<.6*drift(2));assert.equal(drift(3),0)
  for(const venue of [0,1,2,3]){const b={x:0,y:R,z:0,vx:0,vy:0,vz:0,spin:0};integrate(b,1/120,venue,()=>{},1);assert.equal(b.x,0)}
}
{
  // Ball control. How far the ball gets ahead of him at most: furthest in a sprint, and nearest with an opponent beside him.
  const run=(k,beside)=>{let most=0;const m=isolation();for(let i=0;i<150;i++){if(beside)Object.assign(m.players[3],{x:m.user.x+.3,z:m.user.z+2.1,stun:9});advance(m,1,k);assert.equal(m.owner,m.user);if(i>30)most=Math.max(most,m.b.x-m.user.x)}return {most,m}}
  const fast={x:1,z:0,sprint:true},loose=run(fast),plain=run(right),tight=run(right,true);assert.ok(loose.most>plain.most+.12&&plain.most>tight.most+.12,'sprint '+loose.most+', run '+plain.most+', with somebody near '+tight.most)
  // A sprint is a run of separate touches, with the ball rolling on its own between them.
  const m=loose.m;assert.ok(m.events.filter(e=>e==='tap').length>=2)
  // Stopping, cutting back and turning must never shake the ball loose.
  for(const k of [neutral,{x:-1,z:0,sprint:true},{x:0,z:1},neutral,{x:.7,z:-.7,sprint:true},{x:-.7,z:-.7},fast])for(let i=0;i<70;i++){m.update(dt,k);assert.equal(m.owner,m.user);assert.ok(far(m.b,m.user)<1.3)}
  advance(m,90);assert.equal(m.owner,m.user);assert.ok(far(m.b,m.user)<.8&&Math.hypot(m.b.vx,m.b.vz)<.3)
  // A shorter touch can be stopped by the sole.
  advance(tight.m,40);assert.equal(tight.m.owner,tight.m.user);assert.ok(Math.hypot(tight.m.b.vx,tight.m.b.vz)<.15)
  // Turning back at full speed: the ball comes round with him.
  const back=isolation();advance(back,122,fast);for(let i=0;i<120;i++){advance(back,1,{x:-1,z:0,sprint:true});assert.equal(back.owner,back.user);assert.ok(far(back.b,back.user)<1.3)}
  assert.ok(back.b.vx<-3&&back.b.x<back.user.x)
  // Sprinting takes breath. Without any he runs on more slowly until he has some again.
  const breath=isolation();let v=0;until(breath,()=>breath.user.tired,{x:0,z:0,sprint:true,get x(){return breath.user.x>0?-1:1}},2400);assert.ok(breath.user.energy<.05);until(breath,()=>!breath.user.tired,neutral,2400);assert.ok(breath.user.energy>.24)
}
{
  // Two people: the second one's controls move a red player and can win the ball.
  const m=new Match(1,60,()=>{},false,true);assert.equal(m.users[1],m.players[3]);const x=m.users[1].x
  m.action('pass',neutral);for(let i=0;i<120;i++)m.update(dt,neutral,{x:-1,z:0})
  assert.ok(m.users[1].x<x-2||m.users[1]!==m.players[3]);m.side=1;assert.equal(m.user,m.users[1])
}
{
  // Team-mates tell a carrier in range to shoot, and a shot against the end wall is reported as a miss.
  const seen=[],m=new Match(1,60,e=>seen.push(e)),u=m.user,k=m.keeper(1);m.duelled=0
  give(m,u,X-6.56,0);m.callWait=[0,0];u.held=1;advance(m,20);assert.ok(seen.includes('callShoot'))
  m.owner=null;Object.assign(m.b,{x:X-4.56,z:4.5,y:.3,vx:14,vz:0,vy:0,shot:true,last:u,free:.3});advance(m,60);assert.ok(seen.includes('miss'))
  // A goalkeeper holds the ball at the chest until his men are in their places, then plays it straight out of his hands.
  m.gain(k);advance(m,40);assert.ok(k.hands&&m.b.y>.8&&m.owner===k)
  const before=seen.length;let near=9,distributed=false
  for(let tick=0;tick<330&&!distributed;tick++){advance(m,1);if(k.hands&&tick>60)for(const p of m.team(0))near=Math.min(near,far(p,k));distributed=seen.slice(before).some(e=>e==='pass'||e==='lob')}
  assert.ok(distributed&&!k.hands);assert.ok(near>2,'nobody crowds him: '+near)
  // He stands on the line between the ball and the middle of the goal instead of following it sideways.
  const wide=new Match(1,60),kp=wide.keeper(1);wide.phase='play';wide.owner=null;for(const p of wide.players)if(!p.gk)Object.assign(p,{x:-9,z:-5})
  for(let i=0;i<240;i++){Object.assign(wide.b,{x:0,z:6,y:R,vx:0,vy:0,vz:0,free:9});wide.update(dt,neutral)}
  assert.ok(kp.z>.2&&kp.z<1.2,'keeper z '+kp.z)
}
{
  // Nothing of the older ways to play is left beside the new ones: no bar to charge, no letting go, no feints, rolls and plain slides.
  const m=new Match(1,60);for(const k of ['ch','charge','strike','volley','feint','roll','flick','dodge','slide','sweep','cue','goesPast','goesIn2'])assert.ok(!(k in m),k)
  for(const k of ['feint','lunging','roll','skillWait','slideWait','again'])assert.ok(!(k in m.user),k)
  const rules=await import('./match.mjs');for(const k of ['CHARGE','sweetSpot','timing','CUE','slideContact','PERFECT_SPEED'])assert.ok(!(k in rules),k)
}
console.log('Kick-off, goals, posts, misses, mud, wind, ball control, breath, two people, calls and the goalkeeper\'s place passed.')
}
if(on('kicks')){
// ---- Passes
{
  // One press: to the friend the stick points at, whichever way he runs, and he does not turn round for it. Back with the heel, and to the side now and then
  // with the outside of the boot or without a look.
  const kinds={};let late=0
  for(let i=0;i<360;i++){
    const way=i%24*Math.PI/12,m=isolation(),u=m.user,q=m.players[1],at={x:Math.cos(way),z:Math.sin(way)};give(m,u,0,0,3);u.stepSide=i%2?1:-1;put(q,5.5*at.x,5.5*at.z)
    m.action('pass',at);const f=m.pending.flair;(kinds[f]??=[]).push(Math.cos(way));assert.equal(m.pending.span,SPAN[f||'pass']);assert.ok(['','heel','out','look'].includes(f))
    let n=0;while(m.owner===u&&n++<80){advance(m,1,right);if(f)assert.ok(Math.abs(Math.atan2(u.fz,u.fx))<.5,f+' without turning to it')}
    late=Math.max(late,n*dt);assert.equal(m.receiver,q,'to the one he points at '+way);assert.equal(m.user,q);assert.equal(u.kind,f||'pass');assert.ok(m.b.vx*(q.x-m.b.x)+m.b.vz*(q.z-m.b.z)>0)
    until(m,()=>m.owner===q,neutral,260)
  }
  assert.ok(late<.34,'soon after the press '+late);assert.ok(kinds.heel.every(c=>c<0)&&Math.min(...kinds[''])>-.51&&kinds.out.length>12&&kinds.look.length>12,'with some flair: '+Object.entries(kinds).map(([k,l])=>k+' '+l.length))
  // Nobody he points at: the one whose way is nearest to it. No stick at all: the way he looks.
  const m=isolation();give(m,m.user,0,0);put(m.players[1],4,3);put(m.players[2],-5,0);m.action('pass',neutral);assert.equal(m.pending.chosen,m.players[1]);
  // A second press during the first is no second pass.
  m.action('pass',{x:-1,z:0});assert.equal(m.pending.chosen,m.players[1])
}
// ---- Lobs
{
  // One tap as well: to whoever the stick points at, and rather far up the pitch than near.
  const scene=(near={x:-4,z:.4},up={x:3.5,z:-.6})=>{const m=isolation();give(m,m.user,-8,0);const [,a,b]=m.team(0);put(a,near.x,near.z);put(b,up.x,up.z);return {m,a,b}}
  for(const k of [right,neutral]){
    const {m,b}=scene();m.action('lob',k);assert.equal(m.pending.a,'lob');assert.equal(m.pending.chosen,b,'the one further up');until(m,()=>m.air,neutral,60);assert.ok(m.events.includes('lob')&&m.receiver===b&&m.user===b&&m.lobs[0]===1)
    let top=0;until(m,()=>{top=Math.max(top,m.b.y);return m.owner},neutral,400);assert.equal(m.owner,b,'he receives it');assert.ok(top>1.5&&top<6,'high '+top);assert.ok(!m.duel)
  }
  for(const [k,near,up,who] of [[{x:0,z:1},{x:-7.7,z:5},{x:0,z:0},'a'],[right,{x:-7.7,z:5},{x:0,z:0},'b'],[right,{x:-12,z:0},{x:-5,z:5.5},'b'],[{x:-1,z:0},{x:-13,z:0},{x:-5,z:5.5},'a']]){const s=scene(near,up);s.m.action('lob',k);assert.equal(s.m.pending.chosen,s[who],JSON.stringify([k,near,up]))}
  {const s=scene({x:-12,z:0},{x:-14,z:1});s.m.action('lob',right);assert.ok(s.m.pending.chosen,'with nobody in front of him it still goes')}
}
{
  // Down in front of their goal a lob becomes a scene: he strikes it out of the air, as he takes off for it. From where the stick has sent him, and not only from the best place.
  const shots={};let n=0,scenes=0
  for(let i=0;i<150;i++){
    const m=isolation(),[u,a]=m.players,x=X-3-i%5*1.6,z=i%7*1.1-3.3;give(m,u,X-9-i%3,i%2?6:-6);put(a,x,z);m.action('lob',{x:(x-u.x)/9,z:(z-u.z)/9});if(m.pending.chosen!==a)continue
    until(m,()=>m.air,neutral,60);n++;const shot=m.air.shot;if(!shot){assert.ok(X-m.air.tx>12.9||Math.abs(m.air.tz)>Z-1.4);continue}
    for(let j=0;j<400&&!m.duel&&!m.owner;j++)advance(m,1);if(!m.duel)continue
    scenes++;const d=m.duel;assert.ok(d.kind==='shot'&&d.leap&&d.a===a.i&&d.human[0]&&d.style===shot.id&&SHOTS.get(d.style).leap,'he strikes it in the air');shots[SHOTS.get(d.style).key]=(shots[SHOTS.get(d.style).key]||0)+1
  }
  assert.ok(n>120&&scenes>n*.85,'crosses that become a shot: '+scenes+' of '+n);assert.equal(Object.keys(shots).length,[...SHOTS.values()].filter(s=>s.leap).length,'every way to do it: '+JSON.stringify(shots))
  // Without scenes he takes it down on his thigh.
  const m=isolation(),[u,a]=m.players;m.duels=false;give(m,u,X-10,5);put(a,X-5,0);m.action('lob',{x:.7,z:-.7});until(m,()=>m.owner===a,neutral,400);assert.ok(!m.duel)
}
// ---- Shots
{
  // In their half one press of Shoot is a scene, whoever stands in the way; from his own half it is a long ball. With his side fired up it is a scene from anywhere.
  for(const [x,z,hot,want] of [[X-2,0,0,'shot'],[X-8,3,0,'shot'],[.5,0,0,'shot'],[3,-7,0,'shot'],[-1.5,0,0,'lob'],[-9,2,0,'lob'],[-9,2,1,'shot'],[3-X,-4,1,'shot']]){
    const m=isolation();give(m,m.user,x,z);put(m.players[2],4,1);m.josh[0]=hot;m.action('shoot',right);const what=JSON.stringify([x,z,hot]);assert.equal(m.duel?.kind||m.pending?.a,want,what);if(m.duel)assert.ok(m.duel.human[0]&&m.duel.d===m.keeper(1).i&&m.duel.hot===!!hot,what)
  }
  const m=isolation(),o=m.players[4];give(m,m.user,X-8,0);put(o,X-6,.1);m.action('shoot',right);assert.equal(m.duel.man,o.i,'a man in the way throws himself in front of it')
}
{
  // With nobody on his feet in goal he only has to hit it. From everywhere, for both sides and on every pitch it goes in, beside the post it was aimed at, and never touches post or bar.
  let n=0
  for(const side of [0,1])for(const venue of [0,1,2,3])for(const [out,z] of [[3,0],[6,0],[10,0],[16,0],[5.6,5.6],[5.6,-5.6],[3,3.5],[9,7]])for(const a of [-1,-.7,.7,1]){
    const seen=[],m=new Match(1,60,e=>seen.push(e),venue,side===1),u=m.players[side*m.n],s=u.dir;m.truce=0;for(const p of m.players)if(p!==u)Object.assign(p,{x:-s*(X-1.5),z:p.i-3,stun:99})
    give(m,u,s*(X-out-.45),z);m.action('shoot',{x:s,z:a},side);assert.ok(!m.duel&&m.pending?.a==='shot'&&m.pending.perfect);let top=0;for(let i=0;i<500&&m.phase==='play';i++){top=Math.max(top,m.b.y);side?m.update(dt,neutral,neutral):m.update(dt,neutral)}
    const what=JSON.stringify({side,venue,out,z,a,end:m.b.z});assert.ok(!seen.includes('post')&&m.phase==='goal','goes in: '+what);assert.ok(m.b.z*a>0&&Math.abs(m.b.z)<MOUTH-R-POST,'inside the post: '+what);if(out<=10)assert.ok(top<1.3,'flat: '+top);n++
  }
  assert.equal(n,256)
}
{
  // Shoot while a pass is on its way to him: a first-time shot. Pressed only just before it arrives he stops it and shoots. Either way one press is one shot.
  const strike=(lead,versus=false)=>{
    const m=isolation(1,versus),[u,from]=m.players;put(u,X-7.5,0);give(m,from,X-13,5);m.users[0]=from;m.pass(from,0,0,u);let done=false,n=0
    while(!m.duel&&n++<400){m.users[0]=u;const t=m.arrival(u);if(!done&&t!==null&&t<=lead){m.action('shoot',{x:1,z:.5});done=true}m.update(dt,neutral)}
    assert.ok(done&&m.duel?.kind==='shot'&&m.duel.a===u.i,'pressed '+lead+' s before');return m.duel
  }
  for(const versus of [false,true])for(const lead of [.75,.6,.5,.35,.2]){const d=strike(lead,versus);assert.ok(d.leap&&d.style===74,'first time from '+lead)}
  strike(.02)
  // The other side gets to it: nothing is left of his press.
  const m=isolation(),[u,from,,foe]=m.players;put(u,4,0);give(m,from,-3,0);m.pass(from,0,0,u);advance(m,20);m.action('shoot',neutral);assert.ok(u.next?.shot);put(foe,m.b.x,m.b.z);m.gain(foe);advance(m,200);assert.ok(!m.duel||m.duel.a===foe.i);assert.equal(m.stats[0].shots,0)
}
// ---- Presses that come too early
{
  const roll=(z=6,v=9)=>{
    const m=isolation(),u=m.players[1];put(u,0,0);put(m.players[2],6,3);m.phase='play';m.users[0]=u;m.owner=null;m.receiver=u
    Object.assign(m.b,{x:0,z,y:R,vx:0,vz:-v,vy:0,last:m.players[2],shot:false,free:.2});return {m,u}
  }
  const wait=(m,t)=>{for(let i=0;i<300&&m.arrival(m.players[1])>t;i++)advance(m,1)}
  // Pass: on with the first touch. While the ball is still far off it means somebody else.
  for(const [t,kept] of [[.3,true],[.08,true],[.5,false]]){
    const {m,u}=roll();wait(m,t);m.action('pass',{x:1,z:.4});assert.equal(m.user===u,kept,'he waits for it, '+t);if(!kept)continue
    let had=0;for(let i=0;i<140&&!m.stats[0].passes;i++){advance(m,1);had+=m.owner===u}
    assert.equal(m.stats[0].passes,1);assert.ok(had>2&&had<34&&m.receiver===m.players[2]&&m.b.vx>3,'on with the first touch '+had)
  }
  {const {m}=roll();wait(m,.25);m.action('lob',right);advance(m,110);assert.ok(m.events.includes('lob'))}
  {const {m,u}=roll();wait(m,.25);m.action('skill',right);until(m,()=>m.trick,right,120);assert.equal(m.trick.a,u.i,'and a trick too')}
  // Somebody else gets to it, or it never comes: nothing is left over.
  {const {m,u}=roll();wait(m,.3);m.action('pass',right);const o=m.players[4];put(o,m.b.x,m.b.z);m.gain(o);advance(m,2);assert.ok(!u.next);assert.equal(m.stats[0].passes,0)}
  {const {m,u}=roll();wait(m,.3);m.action('pass',right);Object.assign(m.b,{x:9,z:-8,vx:0,vz:0});advance(m,130);assert.ok(!u.next)}
  // A loose ball in front of their goal: he goes for it and shoots in one go. In his own half he only takes it.
  for(const [x,shoots] of [[X-6,true],[-4,false]]){const {m,u}=roll(8,0);m.receiver=null;put(u,x,0);Object.assign(m.b,{x:x+1.3,z:.2,vx:0,vz:0});m.action('shoot',right);advance(m,70);assert.equal(!!m.duel,shoots,'at '+x);if(!shoots)assert.equal(m.owner,u)}
  // The ball comes to his feet before he has it.
  {const {m,u}=roll(7,8);for(let i=0;i<200&&m.owner!==u;i++)advance(m,1);assert.equal(m.owner,u);assert.ok(far(m.b,u)<.62)}
  // Without the ball Pass is the next man: the nearest one to it.
  {const m=isolation(),[u,a,b]=m.players;give(m,m.players[3],0,0);m.players[3].stun=99;put(u,6,0);put(a,-2,1);put(b,-7,0);m.users[0]=u;m.action('pass',neutral);assert.equal(m.user,a)}
}
{
  // What is worth pressing now, for the display. It says what then happens.
  const says=(f,hot=0)=>{const m=isolation();give(m,m.user,X-8,0);m.josh[0]=hot;const p=f(m)||m.user;return [m,p,m.chance(p)]}
  for(const [f,want,hot] of [[m=>{},'shoot'],[m=>{},'super',1],[m=>give(m,m.user,0,0),''],[m=>give(m,m.user,-9,0),'super',1],[m=>{give(m,m.user,0,0);put(m.players[3],2,.3)},'skill'],[m=>{give(m,m.user,0,0);put(m.players[3],-2,.3)},''],[m=>{give(m,m.user,0,0);put(m.players[3],2,.3);m.truce=1},''],
    [m=>{give(m,m.players[3],0,0);m.players[3].stun=0;put(m.user,-2,0);m.users[0]=m.players[0];return m.players[0]},'tackle'],[m=>{give(m,m.players[3],0,0);put(m.players[0],-4.5,0);m.users[0]=m.players[0];return m.players[0]},''],[m=>{give(m,m.players[3],0,0);m.players[3].safe=1;put(m.players[0],-2,0);m.users[0]=m.players[0];return m.players[0]},''],
    [m=>{m.keeper(1).stun=2},''],[m=>{m.user.stun=1},''],[m=>{m.time=0},''],[m=>{m.phase='goal'},''],[m=>{m.action('pass',right)},'']]){
    const [m,p,got]=says(f,hot);assert.equal(got,want,String(f));if(!got)continue
    m.action({super:'shoot',shoot:'shoot',skill:'skill',tackle:'shoot'}[got],right);assert.equal(m.duel?.kind,got==='super'||got==='shoot'?'shot':'tackle',String(f));assert.equal(m.duel.human[got==='tackle'?1:0],true)
  }
  assert.equal(new Match(1,60).chance(null),'')
}
console.log('Passes and their flair, lobs, crosses, shots, empty goals, first-time shots, early presses and the sign for a chance passed.')
}
if(on('tackles')){
// One button: Shoot without the ball. On his feet when he is near enough, with a slide from a bit further away, and otherwise he runs after the ball first.
const face=(gap,o={})=>{
  const m=isolation(o.level??1,o.versus),u=m.players[0],c=m.players[3];give(m,c,0,.5);m.b.x=-.4;put(u,m.b.x-gap,.5,{fx:1,angle:Math.PI/2});m.users[0]=u;c.rethink=9;return {m,u,c}
}
{
  for(const [gap,a,want] of [[1,'shoot','tackle'],[1.9,'shoot','tackle'],[2.2,'shoot','slide'],[2.9,'shoot','slide'],[1,'skill','slide'],[2.5,'skill','slide']]){
    const {m,u,c}=face(gap);m.action(a,right);const d=m.duel;assert.equal(d?.kind,want,a+' from '+gap);assert.ok(d.a===c.i&&d.d===u.i&&d.human[1]&&!d.human[0])
  }
  for(const [gap,a,want] of [[4.5,'shoot',['slide','tackle']],[4.5,'skill',['slide']],[7,'shoot',['slide','tackle']]]){
    const {m,u}=face(gap);m.action(a,neutral);assert.ok(!m.duel&&m.hunts(u),'he runs after it');const n=until(m,()=>m.duel,neutral,200);assert.ok(want.includes(m.duel.kind)&&m.duel.d===u.i,a+' from '+gap);assert.ok(n*dt<1.3)
  }
  // Too far away: he gives up after a while, and goes where the stick points again.
  const m=isolation(),u=m.user;m.phase='play';m.owner=null;put(u,-15,-5);Object.assign(m.b,{x:2,z:5,vx:0,vz:0});m.action('shoot',neutral);advance(m,60);assert.ok(m.hunts(u)&&u.vx>5);advance(m,120);assert.ok(!m.hunts(u)&&!m.duel);advance(m,60);assert.ok(Math.hypot(u.vx,u.vz)<1)
}
{
  // In the moments in which nobody can go in on him the press is kept, and it counts as soon as he can.
  for(const f of [(m,c)=>{m.truce=.5},(m,c)=>{c.safe=.5},(m,c,u)=>{u.stun=.3}]){const {m,u,c}=face(1.5);f(m,c,u);m.action('shoot',neutral);assert.ok(!m.duel);const n=until(m,()=>m.duel,neutral,150);assert.ok(n>20&&m.duel.d===u.i,String(f))}
  // Not on a goalkeeper with the ball in his hands, and not after time.
  {const {m,u}=face(1.5);const k=m.keeper(1);put(k,.6,.5);m.gain(k);m.action('shoot',neutral);advance(m,60);assert.ok(!m.duel&&!u.next)}
  {const {m}=face(1.5);m.time=0;m.points=[1,0];m.action('shoot',neutral);assert.ok(!m.duel)}
  // Without scenes a tackle is settled at once: whoever gets to the ball from the front has it.
  {const {m,u,c}=face(1.2);m.duels=false;for(let i=0;i<90&&m.owner!==u;i++)m.update(dt,right);assert.equal(m.owner,u);assert.ok(m.events.includes('take')&&!m.duel)}
  // From behind the body of the carrier shields the ball.
  {const {m,u,c}=face(1.2);m.duels=false;put(u,1.1,.5,{fx:-1});c.stun=99;for(let i=0;i<60;i++)m.update(dt,{x:-1,z:0});assert.equal(m.owner,c)}
}
{
  // Nobody has pressed: the two of them can run side by side for as long as they like. Only when a person runs right into him it is a scene, or when the computer goes in.
  const {m,u,c}=face(3);m.nerve=99;let near=9;for(let i=0;i<240;i++){u.x=c.x-1.4;u.z=c.z+1;m.update(dt,neutral);assert.ok(!m.duel)}
  const b=face(1.6);b.m.nerve=99;until(b.m,()=>b.m.duel,right,60);assert.equal(b.m.duel.kind,'tackle')
  // The computer goes in on a person by itself: not too soon after the last scene, later on Easy than on Hard, and never on somebody who has just got away.
  const after=level=>{let sum=0;for(let i=0;i<12;i++){const m=isolation(level),u=m.user,o=m.players[4];give(m,u,-4,0);m.elapsed=10;m.duelled=10;m.nerve=SETTLE[level];put(o,-1,.4);let n=0;while(!m.duel&&n++<2400){u.x=clamp(u.x,-9,3);m.update(dt,{x:Math.sin(n*.01),z:Math.cos(n*.013)*.6})}sum+=n*dt/12}return sum}
  const [easy,normal,hard]=[0,1,2].map(after);assert.ok(easy>=SETTLE[0]&&normal>=SETTLE[1]&&hard>=SETTLE[2]&&easy>hard+1,'until it goes in '+[easy,normal,hard])
}
// ---- One button for every trick
{
  // An opponent in front of him: he takes him on. Behind him or too far away: he shows something of his own.
  for(const [x,z,duel] of [[1.2,0,true],[2.4,.6,true],[1.5,-1.5,true],[-1.6,0,false],[4,0,false],[1,3.5,false]]){
    const m=isolation(),o=m.players[3];give(m,m.user,0,0);put(o,x,z,{rethink:9});m.nerve=99;m.action('skill',right);assert.equal(m.duel?.kind,duel?'tackle':undefined,x+' '+z);assert.equal(!!m.trick,!duel);if(duel)assert.ok(m.duel.a===0&&m.duel.d===3&&m.duel.human[0])
  }
  // The goalkeeper too, straight after a defender, and past him the goal is open (duel-test.mjs).
  const m=isolation();give(m,m.user,X-3,0);m.duelled=m.elapsed-.6;m.truce=1;m.action('skill',right);assert.equal(m.duel?.d,m.keeper(1).i)
}
{
  // With nobody near: a street trick at full speed. All of them come before one comes twice. Nothing jumps, he keeps the ball, and it fires his side up.
  const seen=[],names=[];let josh=0
  for(let i=0;i<48;i++){
    const m=isolation(),u=m.user,turn=i%8*Math.PI/4,k={x:Math.cos(turn),z:Math.sin(turn)};give(m,u,i%5*3-6,i%3*2-2);u.vx=3*k.x;u.vz=3*k.z;advance(m,40,k);if(m.owner!==u)continue
    const e=u.energy;m.action('skill',k);assert.ok(m.trick&&!m.duel&&m.events.includes('trick'));assert.ok(u.energy<e);const s=SKILLS.get(m.trick.move);seen.push(s.id);names.push(s.key);let was={x:u.x,z:u.z,bx:m.b.x,by:m.b.y,bz:m.b.z},n=0
    while(m.trick&&n++<600){
      assert.equal(m.speed,1);advance(m,1,k);const v=Math.hypot(u.x-was.x,u.z-was.z)/dt,w=Math.hypot(m.b.x-was.bx,m.b.y-was.by,m.b.z-was.bz)/dt;assert.ok(v<12&&w<26,s.key+' jumps '+v+' '+w);assert.equal(m.owner,u);was={x:u.x,z:u.z,bx:m.b.x,by:m.b.y,bz:m.b.z}
      // What he presses meanwhile is kept.
      if(n===20&&i%2)m.action('pass',{x:1,z:0})
    }
    assert.ok(n*dt<2.9&&Math.abs(n*dt-s.long)<.05,s.key+' lasts '+n*dt);assert.equal(m.stats[0].tricks,1);assert.ok(m.josh[0]>.05);josh=Math.max(josh,m.josh[0]);assert.ok(far(m.b,u)<1.1&&m.b.y<.6,s.key+': the ball is at his feet')
    if(i%2)until(m,()=>m.stats[0].passes===1,k,60);else{advance(m,60,k);assert.equal(m.owner,u,s.key)}
  }
  const all=new Set(seen);assert.ok(all.size>=11,'many different ones: '+[...new Set(names)]);assert.equal(new Set(seen.slice(0,8)).size,8,'none twice before he has shown the others: '+names.slice(0,8));assert.ok(josh<.25)
  // Nobody goes in on him while he shows it. Out of breath, or with no room beside a wall, there is none that he cannot do.
  const m=isolation(),o=m.players[3];give(m,m.user,0,0);m.action('skill',right);assert.ok(m.trick);put(o,m.user.x-1,.3);m.nerve=0;while(m.trick){assert.ok(!m.engage('tackle',o,m.user)&&!m.duel);advance(m,1,right)}
  const tired=isolation();give(tired,tired.user,0,0);tired.user.energy=.05;tired.action('skill',right);assert.ok(!tired.trick)
  for(const [x,z,k] of [[0,Z-.5,{x:0,z:1}],[X-.8,Z-.6,{x:.7,z:.7}],[1-X,4,{x:-1,z:0}]]){const m=isolation();give(m,m.user,x,z);m.keeper(0).x=0;m.keeper(1).x=0;m.keeper(0).stun=m.keeper(1).stun=99;m.action('skill',k);for(let i=0;i<360;i++){advance(m,1,k);assert.ok(Math.abs(m.user.x)<X&&Math.abs(m.user.z)<Z&&Math.abs(m.b.x)<=X&&Math.abs(m.b.z)<=Z)}}
}
console.log('Tackles from every distance, kept presses, no scene without a reason, taking men on and street tricks passed.')
}
if(on('josh')){
{
  // What goes well fires a side up. Full, its next shot is the big one, from anywhere, and then it begins again from nothing.
  const m=isolation(),u=m.user;give(m,u,-6,0);assert.deepEqual(m.josh,[0,0]);put(m.players[1],0,0);m.action('pass',right);until(m,()=>m.owner===m.players[1],neutral,300);assert.ok(m.josh[0]>0&&m.josh[0]<.05,'a pass that arrives')
  m.cheer(0,.5);assert.ok(!m.hot(0));m.cheer(0,.9);assert.ok(m.hot(0)&&m.josh[0]===1);assert.equal(m.events.filter(e=>e==='josh').length,1);m.cheer(0,.9);assert.equal(m.events.filter(e=>e==='josh').length,1,'said once')
  give(m,m.user,-7,1);assert.equal(m.chance(m.user),'super');m.action('shoot',right);assert.ok(m.duel?.hot&&m.josh[0]===0);let flame=false;while(m.duel){if(m.duel.t>=m.duel.beat[0]&&m.duel.err[0]===null)m.press(0);advance(m,1);flame||=!!m.b.hot}assert.ok(flame,'the ball is on fire')
  m.restart(0);give(m,m.user,X-8,0);m.action('shoot',right);assert.ok(m.duel&&!m.duel.hot,'only the one shot')
}
{
  // Whoever concedes gets angry. The computer gets less of it than a person, least on Easy.
  const angry=(level,t)=>{const m=isolation(level);m.phase='play';m.owner=null;Object.assign(m.b,{x:(X+.05)*(t?-1:1),z:0,y:R,vx:t?-14:14,vy:0,vz:0,last:m.players[t*3],shot:true});until(m,()=>m.phase==='goal',neutral,20);assert.equal(m.josh[t],0);return m.josh[1-t]}
  assert.equal(angry(1,1),.5);const his=[0,1,2].map(l=>angry(l,0));assert.ok(his[0]>0&&his[0]<his[1]&&his[1]<his[2]&&his[2]<.5,his.join())
  // It lasts over the kick-off, and a match in which only the computer plays has none.
  const m=isolation();m.cheer(0,.7);m.restart(1);assert.equal(m.josh[0],.7);m.users=[null,null];m.cheer(0,1);assert.equal(m.josh[0],.7)
}
{
  // A draw when the time is up: the next goal wins, and both sides are fired up. Anything else, and it is over.
  const m=isolation();give(m,m.user,-3,0);m.points=[2,2];m.time=.05;advance(m,10);assert.ok(m.golden&&m.phase==='play'&&m.live&&m.hot(0)&&m.hot(1)&&m.time===0);assert.equal(m.events.filter(e=>e==='golden').length,1);assert.equal(m.chance(m.user),'super')
  advance(m,600);assert.equal(m.phase,'play','as long as it takes');m.owner=null;Object.assign(m.b,{x:X+.05,z:0,y:R,vx:14,vy:0,vz:0,last:m.user,shot:true});until(m,()=>m.phase==='goal',neutral,20);assert.deepEqual(m.points,[3,2]);until(m,()=>m.phase==='end',neutral,1200);assert.ok(m.events.includes('end'))
  const n=isolation();give(n,n.user,-3,0);n.points=[1,2];n.time=.05;advance(n,10);assert.ok(n.phase==='end'&&!n.golden)
  // The whistle waits for a scene.
  const w=isolation();give(w,w.user,X-7,0);w.points=[0,1];w.time=.02;w.action('shoot',right);assert.ok(w.duel);let ended=0;while(w.duel){if(w.duel.t>=w.duel.beat[0]&&w.duel.err[0]===null)w.press(0);advance(w,1);assert.ok(w.phase!=='end');if(++ended>1500)break}assert.ok(ended<1500)
  until(w,()=>w.phase!=='play',neutral,200);assert.deepEqual(w.points,[1,1]);until(w,()=>w.phase==='end'||w.golden,neutral,2400);assert.ok(w.golden,'and a goal in it still counts')
}
console.log('Josh, the big shot, anger, the golden goal and the whistle passed.')
}
if(on('keeper')){
{
  // The player's goalkeeper: he keeps hold of the ball until the player chooses what to do with it.
  const scene=()=>{
    const seen=[],m=new Match(1,90,e=>seen.push(e)),k=m.keeper(0);m.phase='play';m.owner=null
    for(const p of m.team(1))Object.assign(p,{x:9,z:p.role*2-2,stun:60})
    const [a,b,c]=m.team(0);Object.assign(a,{x:-6,z:-4});Object.assign(b,{x:-6,z:4});Object.assign(c,{x:2,z:0});m.gain(k);advance(m,30);return {seen,m,k,a,b,c}
  }
  const up={x:.4,z:-.9},down={x:.4,z:.9}
  // Left alone he holds it for four seconds, then plays it out by himself.
  {const {m,k}=scene();advance(m,360);assert.ok(k.hands&&m.owner===k,'still holding after three seconds');advance(m,420);assert.ok(m.owner!==k,'let go by himself in the end')}
  // Pass: a throw straight from the hands to the team-mate the stick points at.
  for(const [aim,who] of [[up,'a'],[down,'b']]){
    const s=scene(),{m,k}=s;m.action('pass',aim);assert.ok(!k.hands&&m.owner===null&&m.receiver===s[who],'thrown toward the aim')
    assert.ok(m.b.y>.7,'from the hands');assert.equal(m.stats[0].passes,1);advance(m,200);assert.equal(m.owner,s[who],'the team-mate receives it')
  }
  {
    // Shoot: he puts the ball down and waits. The same button then kicks it long.
    const {seen,m,k}=scene();m.action('shoot',neutral);assert.ok(!k.hands&&m.owner===k&&seen.includes('drop'));assert.ok(!m.duel&&!m.pending)
    advance(m,300);assert.ok(m.owner===k&&m.b.y<.3,'the ball is at his feet two and a half seconds later')
    m.action('shoot',right);advance(m,40);assert.ok(seen.includes('lob')&&m.receiver?.team===0&&!m.receiver.gk,'a long kick up the pitch')
  }
  // Lob: a long kick out of the hands, struck as the ball drops.
  {const {seen,m,k}=scene();m.action('lob',right);assert.ok(!k.hands&&m.owner===k);advance(m,70);assert.ok(seen.includes('lob')&&m.receiver?.team===0&&!m.receiver.gk&&m.air,'struck on the drop to a team-mate')}
  // A ball put down is played out at once if an opponent closes in, and nobody makes a scene of it.
  {const {m,k}=scene(),q=m.team(1)[0];m.action('shoot',neutral);advance(m,30);Object.assign(q,{x:k.x+1.6,z:k.z,stun:0});for(let i=0;i<110;i++){advance(m,1);assert.ok(!m.duel)}assert.ok(m.owner!==k,'he does not wait to be tackled')}
  // The computer's goalkeeper still lets go after about a second, and the buttons do nothing to him.
  {const m=new Match(1,90),k=m.keeper(1);m.phase='play';m.gain(k);advance(m,20);m.action('pass',up);assert.ok(k.hands&&m.owner===k);advance(m,400);assert.ok(m.owner!==k)}
  // Whoever plays him runs about with somebody else meanwhile: the skill button is none of his.
  {const {m,k}=scene();m.action('skill',right);assert.ok(k.hands&&m.owner===k&&!m.duel&&!m.trick)}
}
{
  // A shot that is no scene, with him on his line: he stops most of them from range, and stays near his goal.
  const m=new Match(1,600);m.duels=false;assert.equal(m.players.length,8);let saves=0,goals=0
  for(let r=0;r<60;r++){
    m.restart(0);m.phase='play';m.owner=null;for(const p of m.players.slice(0,6)){p.x=-9;p.z=p.i-3;p.stun=9}
    Object.assign(m.b,{x:4,z:(r%5-2)*.8,y:R,vx:0,vz:0,vy:0});m.shoot(m.players[0],.5,(r%2?1:-1)*1.3);const before=m.saves[1]
    for(let i=0;i<200&&m.phase==='play'&&m.saves[1]===before;i++)m.update(dt,neutral)
    if(m.phase==='goal')goals++;else if(m.saves[1]>before)saves++
    assert.ok(Math.abs(m.keeper(1).x)>10)
  }
  assert.ok(saves>18&&goals>3,'saves '+saves+' goals '+goals)
}
{
  // The goalkeeper's other moves, and an arm raised for the ball.
  const {SET,BLOCK,BEATEN,DIVE}=await import('./match.mjs'),{encode,decode,tick}=await import('./net.mjs')
  const shot=(far,z,speed,size=4)=>{
    const seen=[],m=new Match(1,60,e=>seen.push(e),false,false,size),k=m.keeper(0),o=m.players[m.n]
    m.phase='play';m.owner=null
    for(const p of m.players)if(p!==k)Object.assign(p,{x:X-2,z:p.i*.8-3,stun:60})
    Object.assign(m.b,{x:k.x+far,z:0,y:R,vx:0,vy:0,vz:0});m.launch(o,-far,z,speed,1,'shot')
    return {m,k,seen}
  }
  // He hops to set himself as the shot is struck, and dives for the corner without leaving the goal.
  const real=Math.random
  for(const size of [4,5])for(const s of [-1,1]){
    const {m,k,seen}=shot(8,1.45*s,16,size)
    assert.equal(k.set,SET)
    Math.random=()=>.6
    let wide=0;for(let i=0;i<70;i++){advance(m,1);wide=Math.max(wide,Math.abs(k.z))}
    Math.random=real
    assert.ok(seen.includes('dive')&&k.diveZ===s&&wide<MOUTH-.8,'dives inside the goal: '+wide)
    if(m.owner===k){
      assert.ok(m.b.y<.5,'gathered on the ground');m.action('pass',neutral)
      assert.equal(m.owner,k,'a throw waits until he is up');advance(m,DIVE*120);assert.ok(m.owner!==k&&seen.includes('pass'),'then he throws')
    }
  }
  {
    const {m,k,seen}=shot(3,.4,17);advance(m,14)
    assert.ok(seen.includes('spread')&&k.block>0&&!k.dive,'a close shot at his body is met with a spread block')
    advance(m,BLOCK*120+2);assert.equal(k.block,0)
  }
  {
    // A goal leaves him down for a while; then he turns to the net. The guest sees every clock.
    const {m,k}=shot(8,1.4,30);k.wait=9
    for(let i=0;i<120&&m.phase!=='goal';i++)advance(m,1)
    assert.equal(m.phase,'goal');assert.ok(k.beaten>BEATEN-.02)
    const guest=new Match(1,60,()=>{},false,true);k.set=.2;k.block=.3;k.call=.4
    decode(guest,JSON.parse(JSON.stringify(encode(m,[]))));const q=guest.keeper(0)
    assert.ok(q.beaten>1.8&&q.set===.2&&q.block===.3&&q.call===.4);tick(guest,.05);assert.ok(Math.abs(q.set-.15)<.01)
    for(let i=0;i<230&&m.phase==='goal';i++)advance(m,1)
    assert.ok(m.phase==='ready'||Math.sin(k.angle)*k.dir<0,'he has turned to the goal')
  }
  {
    // Computer players hardly ever stand still.
    let slow=0,all=0
    for(const size of [4,5]){
      const m=new Match(1,60,()=>{},false,false,size);m.phase='play'
      while(m.phase!=='end'){m.users[0]=null;m.update(1/120,neutral);if(m.phase==='play')for(const p of m.players)if(!p.gk){all++;if(Math.hypot(p.vx,p.vz)<.3)slow++}}
    }
    assert.ok(slow/all<.04,'standing '+slow/all)
  }
}
console.log('Goalkeeper under the player\'s control, shots without a scene, set step, dive and gather, spread block, beaten goalkeeper, moving team-mates and their online copy passed.')
}
if(on('party')){
{
  // Celebrations: fourteen of them, five on offer after every goal.
  const {CELEBRATIONS,KEYS,CUES,MUSIC,OFFER,ALONE,THEIRS,ROLL,offer,choosing}=await import('./celebrate.mjs'),{SIZE}=await import('./engine/config.mjs'),{line}=await import('./shouts.mjs'),{t:say,setLang}=await import('./lang.mjs')
  const apart=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),inPitch=p=>Math.abs(p.x)<=X-.28+1e-9&&Math.abs(p.z)<=Z-.27+1e-9
  // A goal by the first player of a side, who stands at this place. close: his friends are near him, otherwise where the kick-off has them.
  const goal=(team=0,at={x:6,z:1},versus=false,close=false)=>{
    const seen=[],m=new Match(1,60,(e,v)=>{seen.push(e);seen.last={...seen.last,[e]:v}},false,versus),s=team?-1:1,p=m.players[team*m.n]
    m.phase='play';m.owner=null;p.x=at.x*s;p.z=at.z
    if(close)for(const [i,q] of m.team(team).filter(q=>q!==p).entries())Object.assign(q,{x:p.x-(2.6+i)*s,z:Math.max(-8.8,Math.min(8.8,p.z+(i?2.4:-2.4)))})
    Object.assign(m.b,{x:(X+.05)*s,z:0,y:R,vx:s*14,vy:0,vz:0,last:p,shot:true})
    for(let i=0;i<20&&m.phase!=='goal';i++)advance(m,1)
    assert.equal(m.phase,'goal');assert.equal(m.goalTeam,team)
    return {m,p,seen}
  }
  {
    // Not before a goal, only the scoring side, only a known one. A page from before the update may still ask for the old three.
    const early=new Match(1,60);assert.ok(!early.celebrate('kite',0));early.phase='play';assert.ok(!early.celebrate('kite',0))
    const {m,p,seen}=goal();assert.ok(!m.celebrate('kite',1))
    for(const k of ['','twerk','siu','toString','constructor','Kite',undefined,null,7])assert.ok(!m.celebrate(k,0),'no '+k)
    advance(m,1);assert.ok(m.players.every(q=>!q.cel))
    assert.ok(m.celebrate('kite',0));advance(m,1);assert.equal(p.cel,'kite');assert.equal(seen.last.celebrate,p)
    // The same one again at once is only a second press on the button. Another one takes its place, and so does the same one after a while.
    advance(m,60);assert.ok(!m.celebrate('kite',0));assert.ok(p.celT>.49)
    assert.ok(m.celebrate('heart',0));advance(m,1);assert.equal(p.cel,'heart');assert.ok(p.celT<.02)
    advance(m,150);assert.ok(m.celebrate('heart',0));advance(m,1);assert.ok(p.celT<.02)
    // But the other side need not wait for ever.
    for(let i=0;i<12;i++){advance(m,60);m.celebrate(['kite','spin','heart'][i%3],0)}
    while(m.phase==='goal'){assert.ok(m.since<8.1,'the kick-off comes');advance(m,1)}
    assert.ok(m.players.every(q=>!q.cel&&!q.part))
  }
  // Every one of them: in the open, at both ends, on both lines and before the goal; for both sides; with friends near him and far away.
  for(const [kind,{time,mates}] of Object.entries(CELEBRATIONS))for(const team of [0,1])for(const x of [2,9,15.4,17.6])for(const z of [-7.8,0,7.8])for(const close of [true,false]){
    const {m,p}=goal(team,{x,z},team===1,close),what=[kind,team?'red':'green',x,z,close?'friends near':'alone'].join(),gk=m.keeper(1-team),at={x:gk.x,z:gk.z}
    advance(m,60);assert.ok(m.celebrate(kind,team));let from=null,last=0,there=0,nearest=9,foe=9
    while(m.phase==='goal'){
      const was=m.players.map(q=>({x:q.x,z:q.z})),t=p.celT;advance(m,1);if(m.phase!=='goal')break
      assert.ok(m.since<8.05,'it ends '+what)
      for(const q of m.players){assert.ok(inPitch(q),'in the pitch '+what);assert.ok(apart(q,was[q.i])*120<8.2,'nobody jumps '+what)}
      if(!p.cel){assert.ok(m.since<1.25,'he begins '+what);continue}
      if(from)assert.ok(Math.abs(p.celT-t-1/120)<1e-6);else from={x:p.x,z:p.z}
      last=p.celT;from.go=apart(p,from)
      if(m.team(team).filter(q=>q!==p&&q.part>3&&q.part!==17).length>=mates)there+=1/120
      if(p.celT>1)for(const a of m.players)for(const b of m.players)if(a.i<b.i){if(a.team===team&&b.team===team)nearest=Math.min(nearest,apart(a,b));else if(a.team!==b.team)foe=Math.min(foe,apart(a,b))}
    }
    assert.ok(last>=time,'long enough to be seen: '+last+' '+what);assert.equal(m.phase,'ready')
    const [least,most]={knee:[2.6,3],wheel:[2*ROLL*SIZE-.1,2*ROLL*SIZE+.3],rickshaw:[4,16],huddle:[0,.9]}[kind]||[0,.55]
    assert.ok(from.go>=least&&from.go<=most,'he has moved '+from.go+' '+what)
    assert.ok(nearest>.45,'nobody inside a friend: '+nearest+' '+what);assert.ok(foe>.6,'nor inside somebody who has lost: '+foe+' '+what)
    if(close&&mates)assert.ok(there>1.4,'his friends take part for '+there+' s '+what)
    assert.ok(apart(gk,at)<.4,'the beaten goalkeeper stays '+what)
    assert.ok(m.players.every(q=>q.cel===''&&!q.part&&q.celT===0&&!q.vx&&!q.vz)&&!m.show&&!m.huddle)
  }
  {
    // Until one begins, the scorer's team-mates come and stand round him, open to the camera, and nobody stands in another one.
    for(const side of [0,1])for(const x of [-17.5,-6,9,17.5])for(const z of [-9,2,9]){
      const m=new Match(1,60),s=m.players[side*m.n],b=m.b,what=[side,x,z].join();m.phase='play';m.owner=null
      for(const [i,p] of m.players.entries())if(!p.gk&&p!==s){p.x=Math.max(-17.9,Math.min(17.9,x+4*Math.cos(i*1.3)));p.z=Math.max(-9,Math.min(9,z+4*Math.sin(i*1.3)))}
      Object.assign(s,{x,z,vx:s.dir*3});m.hit=s;Object.assign(b,{x:s.dir*(X-.1),z:1.1,y:.3,vx:s.dir*15,vy:0,vz:0,last:s,shot:true});while(m.phase==='play')m.update(1/120,{x:0,z:0})
      const gk=m.keeper(1-side),at={x:gk.x,z:gk.z},mates=m.team(side).filter(p=>p!==s);m.joy=0;let n=0
      while(m.delay>1/60){m.update(1/120,{x:0,z:0});assert.ok(++n<900&&m.players.every(p=>Math.abs(p.x)<X&&Math.abs(p.z)<Z))}
      for(const p of mates)assert.ok(apart(p,s)>.85&&apart(p,s)<1.7,'round the scorer '+apart(p,s)+' '+what)
      for(const p of m.players)for(const q of m.players)if(p.i<q.i)assert.ok(apart(p,q)>.45,'nobody inside another one '+[p.i,q.i,apart(p,q)]+' '+what)
      assert.ok(apart(gk,at)<.4,'the goalkeeper stays '+what);assert.ok(apart(gk,s)>1.4,'and the scorer has come away from him '+what)
      for(const p of mates){
        const cx=-s.x*.1,cz=Math.min(Z+1.5,s.z+4.4)-s.z,dx=p.x-s.x,dz=p.z-s.z
        assert.ok(dx*cx+dz*cz<0||Math.abs(dx*cz-dz*cx)/Math.hypot(cx,cz)>.28,'not between him and the camera '+what)
      }
      while(m.phase==='goal')m.update(1/120,{x:0,z:0});assert.equal(m.phase,'ready');assert.ok(m.players.every(p=>!p.vx&&!p.vz)&&!m.huddle)
    }
    // The kick-off clears a celebration that is still going.
    const {m,p}=goal(0,{x:6,z:1},false,true);m.celebrate('huddle',0);advance(m,200);assert.ok(p.cel&&m.players.some(q=>q.part));m.restart(1);assert.ok(m.players.every(q=>!q.cel&&!q.celT&&!q.part))
    // Who celebrates: the shooter when it goes in off the keeper, the human after an own goal, and not the unlucky one.
    const own=goal(0).m;own.phase='play';own.owner=null;own.hit=own.players[4]
    Object.assign(own.b,{x:X+.05,z:0,y:R,vx:14,vy:0,vz:0,last:own.players[4]})
    for(let i=0;i<20&&own.phase!=='goal';i++)advance(own,1)
    own.celebrate('spin',0);advance(own,120);assert.equal(own.user.cel,'spin');assert.ok(own.squad(1).every(q=>!q.cel&&!q.part))
    const off=new Match(1,60),mate=off.players[1];off.phase='play';off.owner=null;off.hit=mate
    Object.assign(off.b,{x:X+.05,z:0,y:R,vx:14,vy:0,vz:0,last:off.keeper(1)})
    for(let i=0;i<20&&off.phase!=='goal';i++)advance(off,1)
    off.celebrate('knee',0);advance(off,120);assert.equal(mate.cel,'knee')
  }
  {
    // On offer: five different ones after each goal, never one of the last time, all fourteen within three goals. The guest of an online match works out the same ones.
    const {encode,decode,tick}=await import('./net.mjs'),copy=(m,guest)=>decode(guest,JSON.parse(JSON.stringify(encode(m,[]))))
    for(let i=0;i<30;i++){
      const m=new Match(1,60,()=>{},false,true),guest=new Match(1,60,()=>{},false,true,undefined,m.names),all=[];guest.side=1
      for(let n=1;n<13;n++){
        m.points=[n>>1,n-(n>>1)];copy(m,guest);const five=offer(m)
        assert.equal(new Set(five).size,5);assert.ok(five.every(k=>CELEBRATIONS[k]));if(n>1)assert.ok(!five.some(k=>all.at(-1).includes(k)),'others than last time');all.push(five);assert.deepEqual(offer(guest),five)
      }
      for(let n=0;n+3<=all.length;n++)assert.equal(new Set(all.slice(n,n+3).flat()).size,14)
    }
    // Nobody presses: one of the five begins by itself. The computer's teams do not wait so long, and are short about it.
    const had=[new Set(),new Set()]
    for(let i=0;i<60;i++)for(const team of [0,1]){
      const {m,p}=goal(team,{x:4+i%12,z:i%9-4},false,true),wait=team?THEIRS:ALONE,five=offer(m)
      while(m.since<wait-.02){advance(m,1);assert.ok(!p.cel);assert.equal(choosing(m),m.since>OFFER)}
      advance(m,Math.round((.02+.75)*120));assert.ok(p.cel,'it begins by itself');if(!team)assert.ok(five.includes(p.cel));else assert.ok(!CELEBRATIONS[p.cel].mates)
      had[team].add(p.cel);while(m.phase==='goal')advance(m,1);if(team)assert.ok(m.since<4.2,'the computer is short '+m.since)
    }
    assert.ok(had[0].size>9&&had[1].size>4,'many different ones: '+[...had[0]]+' / '+[...had[1]])
    // Between two people the scoring side chooses, whichever it is.
    const two=goal(1,{x:6,z:1},true).m;assert.ok(!two.celebrate('six',0)&&two.celebrate('six',1));advance(two,1);assert.equal(two.players[3].cel,'six')
    // The guest sees what the host does: who, which one, how far along it is, which way round, and what his friends do in it.
    for(const kind of KEYS){
      const {m,p}=goal(1,{x:9,z:1},true,true),guest=new Match(1,60,()=>{},false,true,undefined,m.names);guest.side=1;m.celebrate(kind,1);advance(m,200);copy(m,guest)
      assert.equal(guest.players[p.i].cel,kind);if(CELEBRATIONS[kind].mates)assert.ok(guest.players.some(q=>q.part>3))
      for(const q of m.players){const w=guest.players[q.i];assert.equal(w.cel,q.cel);assert.equal(w.part||0,q.part||0);if(q.cel||q.part)assert.ok(Math.abs(w.celT-q.celT)<.01&&w.turn===(q.turn<0?-1:1),'the same moment '+kind)}
      const t=guest.players[p.i].celT,since=guest.since;tick(guest,.05);assert.ok(Math.abs(guest.players[p.i].celT-t-.05)<.01);assert.ok(guest.since>since||guest.since>0)
      // From a newer version may come a number nobody knows here: then there is nothing to see.
      const s=JSON.parse(JSON.stringify(encode(m,[]))),row=s.p[p.i],at=row.indexOf(CELEBRATIONS[kind].id*(p.turn<0?-1:1),row.length-3);assert.ok(at>0)
      for(const n of [77,-77,199,1e6]){row[at]=n;decode(guest,s);assert.ok(!guest.players[p.i].cel&&!guest.players[p.i].part)}
      m.restart(0);m.phase='play';copy(m,guest);assert.ok(guest.phase==='play'&&guest.players.every(q=>!q.cel&&!q.part))
    }
  }
  {
    // What there is to hear and to read: in the order of time, while it lasts; every word has its lines, every button a name in both languages that fits on it.
    assert.deepEqual(Object.keys(CUES).sort(),[...KEYS].sort());assert.ok(Object.keys(MUSIC).every(k=>CELEBRATIONS[k]))
    for(const [k,l] of Object.entries(CUES))for(const [i,[t,w]] of l.entries()){assert.ok(t>=0&&(!i||t>=l[i-1][0])&&(i||t<1),k+' '+t);if(w[0]==='+')assert.ok(line(w.slice(1),1)&&line(w.slice(1),2)&&!line(w.slice(1),0),w)}
    const names=KEYS.map(k=>CELEBRATIONS[k].label);setLang('bn');const theirs=names.map(n=>say(n));setLang('en')
    for(const l of [names,theirs]){assert.equal(new Set(l).size,14);assert.ok(l.every(n=>n.length<=12),'short names '+l)}assert.ok(theirs.every(n=>/^[ঀ-৿ -]+$/.test(n)),'Bangla '+theirs)
    const ids=KEYS.map(k=>CELEBRATIONS[k].id);assert.ok(new Set(ids).size===14&&ids.every(n=>n>3&&n<100),'numbers the first version does not take for its own three')
  }
}
console.log('Celebrations: who, when, how long, how far, their friends, the goalkeeper, the five on offer, computer sides, the online copy and the words passed.')
}
if(on('squads')){
{
  // The game is 4 v 4: three outfield players and a goalkeeper a side, whatever an older copy asks for.
  const {SIZE,lineup}=await import('./match.mjs'),{VERSION}=await import('./net.mjs')
  assert.equal(SIZE,4)
  for(const size of [undefined,4,0,7,null,'5','x',NaN]){
    const m=new Match(1,60,()=>{},false,false,size)
    assert.ok(Math.abs(X-18.2)<1e-9&&Math.abs(Z-9.38)<1e-9,'pitch for '+size);assert.equal(m.players.length,8)
    for(const s of [0,1]){
      const squad=m.squad(s);assert.equal(squad.length,4);assert.equal(squad.filter(p=>p.gk).length,1)
      assert.equal(new Set(squad.map(p=>p.name)).size,4);assert.equal(new Set(squad.map(p=>p.num)).size,4)
    }
    assert.equal(new Set(m.players.map(p=>p.name)).size,8)
  }
  // The cast: every match deals out twelve of the 25 kids. On each side play two girls and two boys, and sooner or later everybody does.
  const {CAST,whois,deal}=await import('./cast.mjs'),met=new Set(),kids=Object.values(CAST);assert.equal(kids.length,25);assert.equal(kids.filter(c=>c.girl).length,13);assert.ok(CAST.Suhi.girl)
  for(let i=0;i<300;i++){
    const l=lineup();assert.equal(l.length,12);assert.equal(new Set(l).size,12)
    for(const s of [0,1]){const on=[l[s*5],l[s*5+1],l[s*5+2],l[10+s]];assert.equal(on.filter(n=>CAST[n].girl).length,2);for(const n of on)met.add(n)}
  }
  assert.equal(met.size,25);assert.ok(kids.every(c=>/^[\u0980-\u09ff]+$/.test(c.bn)));assert.equal(new Set(kids.map(c=>c.bn)).size,25);assert.equal(new Set(kids.map(c=>c.seed)).size,25)
  // On one device everybody gets a turn: after four matches all have played. Whoever has joined the list begins in the first one.
  for(let i=0;i<60;i++){
    const turns={},seen=new Set()
    for(let m=0;m<4;m++){
      const l=deal(turns);assert.equal(new Set(l).size,12);if(!m)assert.equal(l[0],'Suhi')
      for(const s of [0,1]){const on=[l[s*5],l[s*5+1],l[s*5+2],l[10+s]];assert.equal(on.filter(n=>CAST[n].girl).length,2);for(const n of on)seen.add(n)}
    }
    assert.equal(seen.size,25)
  }
  for(const turns of [{had:'x'},{had:['Nobody',3,null],known:'?'},{had:Object.keys(CAST),known:25}]){assert.equal(new Set(deal(turns)).size,12);assert.ok(turns.had.length>=8&&turns.had.every(n=>CAST[n]))}
  assert.equal(whois('Somebody',true),null);assert.ok(kids.includes(whois('Somebody'))&&whois('Somebody')===whois('Somebody'));assert.ok(kids.includes(whois('constructor')))
  // Kick-off: everyone on his own half, spread out, the taker at the ball.
  for(const side of [0,1]){
    const m=new Match(1,60);m.restart(side)
    for(const p of m.players){assert.ok(p.x*p.dir<0);for(const q of m.players)if(q!==p)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>2.4)}
    assert.ok(Math.hypot(m.owner.x-m.b.x,m.owner.z-m.b.z)<.6)
  }
  // The online room settings no longer carry a size. One that an old copy sends is ignored.
  for(const size of [undefined,3,5,99,'x',null]){
    let got=null;const l=new Link((t,m)=>{if(t==='start')got=m});l.seat='guest';l.score=1;l.useDirect=false
    l.agree({score:9,moves:VERSION,cfg:{pitch:1,minutes:5,size}});assert.deepEqual(got,{role:'guest',cfg:{pitch:1,minutes:5}});l.reset()
  }
  // Two copies of the game that do not have the same rules do not play each other: both are told so.
  for(const moves of [undefined,1,VERSION+1,'2']){const said=[],l=new Link(t=>said.push(t));l.seat='guest';l.score=1;l.useDirect=false;l.agree({score:9,moves,cfg:{pitch:1,minutes:5}});assert.deepEqual(said,['old']);l.reset()}
  // In possession one stays back while the others are ahead of him, and the job changes hands during a match.
  // Long spells of possession are few in one match, so the count runs over up to four.
  let back=0,all=0;const stayed=new Set()
  for(let round=0;round<4&&stayed.size<3;round++){
  const m=new Match(1,90,()=>{},false,false);m.phase='play'
  while(m.phase!=='end'){
    m.users[0]=null;m.update(1/120,neutral)
    if(m.phase!=='play'||!m.owner||m.owner.gk||m.owner.held<1.5)continue
    const s=m.owner.team,a=m.anchor[s];stayed.add(a.i);all++
    if(m.team(s).every(p=>p===a||p.x*p.dir>a.x*a.dir-1))back++
  }
  }
  assert.ok(back/all>.8,'someone stays back: '+back/all);assert.ok(stayed.size>=3,'the job rotates: '+[...stayed])
}
{
  // The rules still run with the two older squads, which only the tests use: five outfield players a side on a bigger pitch, and three on a smaller one. The keepers stand on its goal lines.
  const m=new Match(2,60,()=>{},true,true,5);assert.equal(m.players.length,12);assert.equal(m.team(1).length,5);assert.equal(m.users[1],m.players[5])
  assert.ok(Math.abs(X-18.85)<1e-9&&Math.abs(Z-9.715)<1e-9);assert.ok(Math.abs(m.keeper(1).x)>17.5);assert.ok(m.keeper(0).gk&&m.keeper(1).gk&&m.keeper(1).team===1)
  const small=new Match(1,60,()=>{},false,false,3);assert.ok(Math.abs(X-14.56)<1e-9&&Math.abs(Z-7.504)<1e-9);assert.equal(small.players.filter(p=>p.gk).length,2)
}
console.log('4 v 4: squads, names, kick-off, unknown sizes, one player staying back and the older squads passed.')
}
if(on('matches')){
// ---- Whole matches with people who press anything at any time: on every level and pitch, with every squad, against the computer and against each other. Nobody and nothing leaves the
// pitch or jumps, every scene ends, nobody stays on the ground, and every match comes to its end.
{
  const count={};let scenes=0,most=0,ball=0,where='',long=0
  for(const [level,venue,size,versus] of [[0,0,4,false],[1,2,4,false],[2,1,4,false],[1,3,4,false],[1,3,4,true],[2,0,4,true],[1,2,5,true],[1,1,5,false],[0,2,3,false]]){
    const what=JSON.stringify([level,venue,size,versus]),m=new Match(level,60,e=>{count[e]=(count[e]||0)+1},venue,versus,size),stick=[neutral,neutral],was=m.players.map(p=>({x:p.x,z:p.z,down:0})),b=m.b,old={x:0,y:0,z:0};let t=0,scene=0,phase=''
    while(m.phase!=='end'){
      assert.ok(t++<120*1500,'the match ends '+what)
      for(const s of versus?[0,1]:[0]){
        if(Math.random()<.02){const a=Math.random()*6.283;stick[s]=Math.random()<.15?neutral:{x:Math.cos(a),z:Math.sin(a),sprint:Math.random()<.4}}
        if(Math.random()<.012)m.action(['pass','shoot','lob','skill'][Math.floor(Math.random()*4)],stick[s],s);if(m.duel&&Math.random()<.02)m.press(s);if(m.phase==='goal'&&Math.random()<.01)m.celebrate(['kite','flip','huddle'][t%3],s)
      }
      phase=m.phase;Object.assign(old,{x:b.x,y:b.y,z:b.z});m.update(dt,stick[0],stick[1]);const same=m.phase===phase&&phase!=='ready'
      assert.ok(Number.isFinite(b.x+b.y+b.z+b.vx+b.vy+b.vz)&&Math.abs(b.x)<X+3&&Math.abs(b.z)<=Z+1e-6&&b.y<30&&b.y>=R-.02,'ball at '+[b.x,b.y,b.z]+what)
      if(same){const v=Math.hypot(b.x-old.x,b.y-old.y,b.z-old.z)/dt;if(v>ball){ball=v;where=what+m.phase+(m.duel?.kind||'')+(m.trick?'trick':'')+' '+m.owner?.i+' '+[old.x,old.y,old.z,b.x,b.y,b.z].map(v=>v.toFixed(2))}}
      for(const [i,p] of m.players.entries()){
        const w=was[i];assert.ok(Number.isFinite(p.x+p.z+p.angle)&&Math.abs(p.x)<=(p.swept?X+1.5:X-.28)+1e-9&&Math.abs(p.z)<=(p.swept?1.9:Z-.27)+1e-9,'player '+i+' at '+[p.x,p.z]+what);assert.ok(p.energy>=0&&p.energy<=1)
        // A goalkeeper whom the ball takes along is as fast as that.
        if(same&&!p.swept)most=Math.max(most,Math.hypot(p.x-w.x,p.z-w.z)/dt);w.x=p.x;w.z=p.z;w.down=p.stun>0||p.bike>0?w.down+dt*m.speed:0;assert.ok(w.down<5,'player '+i+' stays on the ground '+what)
      }
      // One scene may follow the other at once: a shot after a won duel, or after a save.
      scene=m.duel?scene+dt:0;if(m.duel&&m.duel.id!==m.last){m.last=m.duel.id;scenes++;scene=0}long=Math.max(long,scene);assert.ok(scene<9,'a scene that does not end '+what+m.duel?.kind);if(!m.duel)assert.equal(m.speed,1)
      assert.ok(m.users[0]&&!m.users[0].gk&&m.users[0].team===0&&(!versus||m.users[1].team===1));assert.ok(!(m.duel&&m.trick))
    }
    assert.ok(m.time===0&&!m.duel&&(m.points[0]!==m.points[1]||!m.played),'nobody goes home with a draw '+what+m.points)
  }
  // After a press a scene runs three times as fast (RUSH in duel.mjs), and everything in it.
  assert.ok(most<8*3,'a player jumps '+most);assert.ok(ball<32*3,'the ball jumps '+ball+' '+where);assert.ok(scenes>60,scenes+' scenes');for(const e of ['duel','shot','pass','lob','trick','tap','take','beaten','save','goal','josh','switch'])assert.ok(count[e]>0,'never '+e)
  console.log('  '+scenes+' scenes, '+count.goal+' goals, '+(count.trick||0)+' tricks, the longest scene '+long.toFixed(1)+' s; at most '+most.toFixed(1)+' m/s for a player and '+ball.toFixed(1)+' for the ball '+(ball>32?where:''))
}
{
  // Somebody who puts the phone down: the match goes on without him. The ball never lies about for long, and the computer comes and takes it.
  const goals=[0,0]
  for(const level of [0,1,2]){
    const m=new Match(level,60);m.action('pass',right);let still=0,most=0,t=0,had=0
    while(m.phase!=='end'){assert.ok(t++<120*900);m.update(dt,neutral);const b=m.b;still=m.phase==='play'&&Math.hypot(b.vx,b.vz)<.1&&!m.owner?.hands?still+dt:0;most=Math.max(most,still);had+=m.owner?.team===1}
    assert.ok(most<13,'the ball lies about for '+most+' s');assert.ok(had*dt>5,'level '+level+': '+had*dt);for(const s of [0,1])goals[s]+=m.points[s]
  }
  assert.ok(goals[1]>goals[0]&&goals[1]>2,'and the computer wins: '+goals)
}
console.log('Whole matches at random and with nobody at the controls passed.')
}
