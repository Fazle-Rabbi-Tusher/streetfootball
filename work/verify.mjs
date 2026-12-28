// The rules of the match, in plain node: kick-off, ball control, passes, shots, tackles, street moves, goalkeepers, throw-ins and corners, celebrations, squads and whole matches.
// node verify.mjs play shots ... runs only those parts; without a name all of them run.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Match,X,Z,R,SPAN,SLIDE,RUN,BREATH,clamp} from './match.mjs'
import {BAR,MOUTH,POST,integrate} from './physics.mjs'
import * as strikes from './strike.mjs'
import * as tricks from './tricks.mjs'
import * as cue from './cue.mjs'
import * as outs from './outs.mjs'
import {SKILLS} from './skills.mjs'
import {SHOTS} from './moves-shots.mjs'
import {Link} from './net.mjs'
import {plan,reel,tempo,epic} from './slowmo.mjs'
import {Cuts,VIEWS} from './cuts.mjs'
import {P} from './engine/doll/skeleton.mjs'
const PARTS=['play','passes','shots','tackles','moves','montage','keeper','outs','party','squads','matches'],only=process.argv.slice(2),on=name=>!only.length||only.includes(name);assert.ok(only.every(n=>PARTS.includes(n)),'no such part')
const neutral={x:0,z:0},right={x:1,z:0},dt=1/120,far=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),mean=l=>l.reduce((a,b)=>a+b,0)/l.length
function advance(g,n,k=neutral){for(let i=0;i<n;i++)g.update(dt,k)}
// Goes on until f says so. Says how many steps that took.
const until=(g,f,k=neutral,most=600)=>{let n=0;while(!f()&&n<most){g.update(dt,k);n++}assert.ok(n<most,'it never happens: '+f);return n}
// Everybody but the person's man is far away and out of the match, and the computer does not go in on anybody.
function isolation(level=1,versus=false,venue=false){
  const events=[],m=new Match(level,60,e=>events.push(e),venue,versus);m.nerve=[99,99]
  for(const p of m.players.slice(1))if(!p.gk){p.x=-11;p.z=-5+p.i;p.stun=99}
  m.events=events;return m
}
const put=(p,x,z,o={})=>Object.assign(p,{x,z,vx:0,vz:0,fx:p.dir,fz:0,angle:p.dir*Math.PI/2,stun:0,safe:0,wait:0,...o})
const give=(m,p,x=p.x,z=p.z,v=0)=>{put(p,x,z,{vx:v*p.dir});Object.assign(m.b,{x:x+p.dir*.45,z,y:R,vx:v*p.dir,vy:0,vz:0,last:p,shot:false,spin:0,free:0});m.owner=m.hit=p;m.receiver=null;m.air=null;m.opening=false;m.phase='play';if(m.users[p.team])m.users[p.team]=p}
if(on('play')){
{
  // Controls that arrive in another order than they were sent: the newest counts.
  const link=Object.assign(Object.create(Link.prototype),{role:'host',ack:0})
  for(const q of [40,42,41])link.take({t:'i',q,k:[q===42?0:1,0,0]})
  assert.equal(link.ack,42);assert.equal(link.k2.x,0)
}
{
  // Against the computer the first kick-off waits for the person, however long that takes. Pass starts it, and so does any direction.
  const g=new Match(1,60);assert.equal(g.phase,'ready');assert.equal(g.owner,g.user);advance(g,3000);assert.equal(g.phase,'ready');assert.equal(g.time,60)
  g.action('pass',{x:0,z:1});assert.equal(g.phase,'play');until(g,()=>g.owner===g.players[1],neutral,200)
  assert.equal(g.user,g.owner,'he plays the one who gets it');assert.equal(g.stats[0].passes,1)
  const h=new Match(1,60);advance(h,1,right);assert.equal(h.phase,'play')
  // Between two people it comes by itself, and so does every later one.
  const two=new Match(1,60,()=>{},false,true);assert.ok(until(two,()=>two.phase==='play')*dt>3);g.restart(0);const own=until(g,()=>g.phase==='play')*dt;assert.ok(own>1&&own<2,'after a goal of the computer nobody waits long for his own kick-off '+own)
  g.restart(1);assert.ok(until(g,()=>g.phase==='play')*dt<1.5,'the computer does not wait long')
  // The computer's kick-off: it has a man free for the first pass, also when somebody runs at it from the first moment.
  let kept=0;for(let i=0;i<40;i++){const m=new Match(i%3,60);m.restart(1);until(m,()=>m.phase==='play');m.action('shoot',right);advance(m,130,right);kept+=(m.owner||m.receiver)?.team===1}
  assert.ok(kept>30,'the computer keeps the ball at its kick-off: '+kept+' of 40')
}
{
  // Goals at both ends.
  const g=new Match(1,60)
  for(const t of [0,1]){
    g.restart(t);g.phase='play';g.owner=null;const s=t?-1:1
    Object.assign(g.b,{x:(X-.051)*s,z:0,y:R,vx:s*18,vz:0});advance(g,1);assert.equal(g.phase,'play');advance(g,1);assert.equal(g.phase,'goal');assert.equal(g.points[t],1)
    // It goes in slowly, and then the match runs on as before. Somebody always celebrates, and the kick-off waits for it.
    assert.ok(g.speed<.5);advance(g,200);assert.equal(g.speed,1);for(let i=0;i<1000&&g.phase==='goal';i++)advance(g,1)
    assert.equal(g.owner.team,1-t);assert.equal(g.phase,'ready')
  }
}
for(const side of [-1,1])for(const mode of ['post','bar','goal','miss']){
  const m=isolation(),b=m.b;m.owner=null;m.phase='play';for(const t of [0,1])Object.assign(m.keeper(t),{x:t,z:Z-1,stun:99})
  Object.assign(b,{x:side*(X-.52),y:mode==='bar'?BAR:R+.12,z:mode==='post'?-MOUTH:mode==='miss'?MOUTH+.28:0,vx:side*25,vz:0,vy:0,shot:true,last:m.players[side>0?0:3]})
  advance(m,7)
  if(mode==='goal'){
    assert.equal(m.phase,'goal');assert.equal(m.goalTeam,side===1?0:1)
    advance(m,60);assert.ok(m.ripple);assert.ok(side*b.x>X+R)
    assert.equal(m.events.filter(e=>e==='net').length,1)
  }else if(mode==='miss'){
    // Past the post it is out, and does not come back.
    assert.equal(m.phase,'play');assert.ok(m.gone.kind==='goal'&&side*b.x>X&&!m.events.includes('post')&&m.events.includes('miss'));assert.deepEqual(m.points,[0,0])
  }else{
    assert.equal(m.phase,'play');assert.ok(b.vx*side<0&&!m.gone);assert.ok(m.events.includes('post'))
    assert.ok(side*b.x<X-POST)
  }
}
for(const s of [0,1]){
  // Over the bar it flies out over the fence. Whoever has shot it holds his head, and a moment later their goalkeeper has it in his hands.
  const m=isolation(1,true),p=m.players[s*m.n],d=p.dir,k=m.keeper(1-s);put(p,d*(X-9),0);m.phase='play';m.owner=null;Object.assign(m.b,{x:d*(X-2),z:.4,y:BAR+.9,vx:d*20,vy:1,vz:0,last:p,shot:true})
  until(m,()=>m.gone,neutral,60);assert.ok(m.events.includes('over')&&p.rue>1);const n=until(m,()=>m.owner===k,neutral,300)*dt;assert.ok(n>.8&&n<1.4&&k.hands,'their ball after '+n);assert.deepEqual(m.points,[0,0]);assert.equal(m.phase,'play')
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
  // His legs do what the stick says, at once: at full speed, right round and to a stop within a sixth of a second.
  const m=isolation(),u=m.user;m.phase='play';m.owner=null;Object.assign(m.b,{x:9,z:8});put(u,-9,0)
  const start=until(m,()=>u.vx>.9*RUN,right)*dt;advance(m,60,right);const back=until(m,()=>u.vx<-.8*RUN,{x:-1,z:0})*dt,halt=until(m,()=>Math.abs(u.vx)<.3)*dt;assert.ok(start<.17&&back<.17&&halt<.17,[start,back,halt].join())
  // A dash is a good deal faster for a moment, costs some breath, and takes the ball along.
  for(const own of [true,false]){
    const m=isolation(),u=m.user;if(own)give(m,u,-9,0);else{m.phase='play';m.owner=null;put(u,-9,0);Object.assign(m.b,{x:9,z:8})}
    advance(m,40,right);const x=u.x,e=u.energy;m.action('dash',right);assert.ok(m.events.includes('dash')&&Math.abs(e-u.energy-BREATH.dash)<1e-9);let top=0;for(let i=0;i<60;i++){advance(m,1,right);top=Math.max(top,u.vx)}
    assert.ok(top>8&&u.x-x>RUN*.5*1.2,'dash '+top+' '+(u.x-x));advance(m,90,right);assert.ok(u.vx<RUN+.01);if(own)assert.ok(m.owner===u&&far(m.b,u)<1,'with the ball')
  }
  // Without breath there is none, and nobody dashes while he is still in one.
  {const m=isolation(),u=m.user;give(m,u,0,0);u.energy=.05;m.action('dash',right);assert.equal(u.burst,0);u.energy=1;m.action('dash',right);const e=u.energy;m.action('dash',right);assert.equal(u.energy,e)}
}
{
  // Ball control. How far the ball gets ahead of him at most: furthest when he runs fast, and nearest with an opponent beside him.
  const run=(k,beside)=>{let most=0;const m=isolation();give(m,m.user,-6,0);for(let i=0;i<150;i++){if(beside)Object.assign(m.players[3],{x:m.user.x+.3,z:m.user.z+2.1,stun:9});advance(m,1,k);assert.equal(m.owner,m.user);if(i>30)most=Math.max(most,m.b.x-m.user.x)}return {most,m}}
  const fast={x:1,z:0,sprint:true},loose=run(fast),plain=run(right),tight=run(right,true);assert.ok(loose.most>plain.most+.12&&plain.most>tight.most+.05&&loose.most<1.05,'fast '+loose.most+', run '+plain.most+', with somebody near '+tight.most)
  // A run is a row of separate touches, with the ball rolling on its own between them.
  const m=loose.m;assert.ok(m.events.filter(e=>e==='tap').length>=3)
  // Stopping, cutting back and turning must never shake the ball loose.
  for(const k of [neutral,{x:-1,z:0,sprint:true},{x:0,z:1},neutral,{x:.7,z:-.7,sprint:true},{x:-.7,z:-.7},fast])for(let i=0;i<70;i++){m.update(dt,k);assert.equal(m.owner,m.user);assert.ok(far(m.b,m.user)<1.3)}
  advance(m,90);assert.equal(m.owner,m.user);assert.ok(far(m.b,m.user)<.8&&Math.hypot(m.b.vx,m.b.vz)<.3)
  // Turning back at full speed: the ball comes round with him.
  const back=isolation();give(back,back.user,-3,0);advance(back,100,fast);for(let i=0;i<100;i++){advance(back,1,{x:-1,z:0,sprint:true});assert.equal(back.owner,back.user);assert.ok(far(back.b,back.user)<1.3)}
  assert.ok(back.b.vx<-3&&back.b.x<back.user.x)
  // Every way round, a new one every quarter of a second, also in a dash.
  const wild=isolation();give(wild,wild.user,0,0);for(let i=0;i<60;i++){const a=i*2.4,k={x:Math.cos(a),z:Math.sin(a)};if(Math.abs(wild.user.x)>12||Math.abs(wild.user.z)>6){k.x=-Math.sign(wild.user.x)*.7;k.z=-Math.sign(wild.user.z)*.7}if(i%7===3)wild.action('dash',k);advance(wild,30,k);assert.equal(wild.owner,wild.user,'turn '+i)}
  // Running fast takes breath. Without any he runs on more slowly until he has some again.
  const breath=isolation(),k={z:0,sprint:true,get x(){return breath.user.x>0?-1:1}};breath.phase='play';until(breath,()=>breath.user.tired,k,2400);assert.ok(breath.user.energy<.05);until(breath,()=>!breath.user.tired,neutral,2400);assert.ok(breath.user.energy>.2)
}
{
  // Two people: the second one's controls move a red player and can win the ball.
  const m=new Match(1,60,()=>{},false,true);assert.equal(m.users[1],m.players[3]);const x=m.users[1].x
  m.action('pass',neutral);for(let i=0;i<120;i++)m.update(dt,neutral,{x:-1,z:0})
  assert.ok(m.users[1].x<x-2||m.users[1]!==m.players[3]);m.side=1;assert.equal(m.user,m.users[1])
}
{
  // Team-mates tell a carrier in range to shoot, and a shot past the goal is reported as a miss.
  const seen=[],m=new Match(1,60,e=>seen.push(e)),u=m.user,k=m.keeper(1);m.nerve=[99,99]
  give(m,u,X-6.56,0);m.callWait=[0,0];u.held=1;advance(m,20);assert.ok(seen.includes('callShoot'))
  m.owner=null;Object.assign(m.b,{x:X-4.56,z:4.5,y:.3,vx:14,vz:0,vy:0,shot:true,last:u,free:.3});advance(m,60);assert.ok(seen.includes('miss')&&m.gone);m.gone=null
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
  // Nothing of the older ways to play is left beside the new one: no scenes that stop the match, no presses inside them, no rage and no super shots.
  const m=new Match(1,60);for(const k of ['duel','duels','duelled','truce','press','engage','josh','hot','cheer','charge','volley','feint','roll','slideWait'])assert.ok(!(k in m),k)
  for(const f of ['duel.mjs','duel-hud.mjs','bar.mjs','moves-duel.mjs','montage.mjs','reel.mjs'])assert.ok(!fs.existsSync(new URL(f,import.meta.url)),f)
}
console.log('Kick-off, goals, posts, misses, balls over the bar, mud, wind, running, dashes, ball control, breath, two people, calls and the goalkeeper\'s place passed.')
}
if(on('passes')){
{
  // One press: to the friend the stick points at, whichever way he runs, and he does not turn round for it. Back with the heel, and to the side now and then
  // with the outside of the boot or without a look.
  const kinds={};let late=0,slow=0
  for(let i=0;i<360;i++){
    const way=i%24*Math.PI/12,m=isolation(),u=m.user,q=m.players[1],at={x:Math.cos(way),z:Math.sin(way)};give(m,u,0,0,3);u.stepSide=i%2?1:-1;put(q,5.5*at.x,5.5*at.z)
    m.action('pass',at);const f=m.pending.flair;(kinds[f]??=[]).push(Math.cos(way));assert.equal(m.pending.span,SPAN[f||'pass']);assert.ok(['','heel','out','look'].includes(f))
    let n=0;while(m.owner===u&&n++<80){advance(m,1,right);if(f)assert.ok(Math.abs(Math.atan2(u.fz,u.fx))<.5,f+' without turning to it')}
    late=Math.max(late,n*dt);assert.equal(m.receiver,q,'to the one he points at '+way);assert.equal(m.user,q,'and he plays him from now on');assert.equal(u.kind,f||'pass');assert.ok(m.b.vx*(q.x-m.b.x)+m.b.vz*(q.z-m.b.z)>0)
    slow=Math.max(slow,until(m,()=>m.owner===q,neutral,260)*dt)
  }
  assert.ok(late<.25,'soon after the press '+late);assert.ok(slow<.75,'and soon there '+slow);assert.ok(kinds.heel.every(c=>c<0)&&Math.min(...kinds[''])>-.51&&kinds.out.length>12&&kinds.look.length>12,'with some flair: '+Object.entries(kinds).map(([k,l])=>k+' '+l.length))
  // Nobody he points at: the one whose way is nearest to it. No stick at all: the way he looks.
  const m=isolation();give(m,m.user,0,0);put(m.players[1],4,3);put(m.players[2],-5,0);m.action('pass',neutral);assert.equal(m.pending.chosen,m.players[1])
  // A second press during the first is no second pass.
  m.action('pass',{x:-1,z:0});assert.equal(m.pending.chosen,m.players[1]);advance(m,90);assert.equal(m.stats[0].passes,1)
}
{
  // The ring under a friend's feet shows beforehand who gets it, and he does.
  let n=0
  for(let i=0;i<200;i++){
    const m=isolation(),u=m.user,a=i*.7,k=i%5?{x:Math.cos(a),z:Math.sin(a)}:neutral;give(m,u,i%7-3,i%5-2);put(m.players[1],5*Math.cos(i),5*Math.sin(i));put(m.players[2],6*Math.sin(i*1.7),4*Math.cos(i*1.3))
    advance(m,1+i%9,k);const who=m.sight[0];assert.ok(who&&who!==u&&who.team===0);m.action('pass',k);if(!m.pending)continue
    assert.equal(m.pending.chosen,who);n++
  }
  assert.ok(n>190)
  // Without the ball it shows whom Pass takes instead.
  const m=isolation(),[u,a,b]=m.players;give(m,m.players[3],0,0);m.players[3].stun=99;put(u,-9,3);put(a,-2,2);put(b,-7,-2);advance(m,1);assert.equal(m.sight[0],a);m.action('pass',neutral);assert.equal(m.user,a)
}
{
  // A through ball: into the space ahead of a friend, who runs onto it. He is there before it has stopped, and further up the pitch than he was.
  let n=0
  for(const x of [-9,-3,2])for(const z of [-4,0,4])for(const [ahead,aside] of [[2,3],[3,-3],[5,0],[-1,4]]){
    const m=isolation(),[u,a]=m.players;give(m,u,x,z,3);put(a,x+ahead,clamp(z+aside,2-Z,Z-2));const from=a.x;m.action('through',right);assert.equal(m.pending.a,'through');until(m,()=>m.lead,neutral,60);assert.ok(m.receiver===a&&m.user===a&&m.lead.x>from+1.5)
    const t=until(m,()=>m.owner===a,neutral,400)*dt;assert.ok(a.x>from+1.2&&t<2.2,[x,z,ahead,aside,a.x-from,t].join());n++
  }
  assert.equal(n,36)
}
// ---- Lobs
{
  // To whoever the stick points at, and rather far up the pitch than near.
  const scene=(near={x:-4,z:.4},up={x:3.5,z:-.6})=>{const m=isolation();give(m,m.user,-8,0);const [,a,b]=m.team(0);put(a,near.x,near.z);put(b,up.x,up.z);return {m,a,b}}
  for(const k of [right,neutral]){
    const {m,b}=scene();m.action('lob',k);assert.equal(m.pending.a,'lob');assert.equal(m.pending.chosen,b,'the one further up');until(m,()=>m.air,neutral,60);assert.ok(m.events.includes('lob')&&m.receiver===b&&m.user===b&&m.lobs[0]===1)
    let top=0;const t=until(m,()=>{top=Math.max(top,m.b.y);return m.owner},neutral,400)*dt;assert.equal(m.owner,b,'he receives it');assert.ok(top>1.5&&top<4&&t<1.3,'high '+top+', for '+t+' s')
  }
  for(const [k,near,up,who] of [[{x:0,z:1},{x:-7.7,z:5},{x:0,z:0},'a'],[right,{x:-7.7,z:5},{x:0,z:0},'b'],[right,{x:-12,z:0},{x:-5,z:5.5},'b'],[{x:-1,z:0},{x:-13,z:0},{x:-5,z:5.5},'a']]){const s=scene(near,up);s.m.action('lob',k);assert.equal(s.m.pending.chosen,s[who],JSON.stringify([k,near,up]))}
  {const s=scene({x:-12,z:0},{x:-14,z:1});s.m.action('lob',right);assert.ok(s.m.pending.chosen,'with nobody in front of him it still goes')}
}
// ---- Presses that come too early
const roll=(z=6,v=9)=>{
  const m=isolation(),u=m.players[1];put(u,0,0);put(m.players[2],6,3);m.phase='play';m.users[0]=u;m.owner=null;m.receiver=u
  Object.assign(m.b,{x:0,z,y:R,vx:0,vz:-v,vy:0,last:m.players[2],shot:false,free:.2});return {m,u}
}
const wait=(m,t)=>{for(let i=0;i<300&&m.arrival(m.players[1])>t;i++)advance(m,1)}
{
  // Pass, Through, Lob and Skill while the ball is still on its way to him: he does it with his first touch.
  for(const t of [.5,.3,.08])for(const [a,said] of [['pass','pass'],['lob','lob'],['through','pass']]){
    const {m,u}=roll();wait(m,t);m.action(a,{x:1,z:.4});assert.equal(m.user,u,'he waits for it, '+t);let had=0
    for(let i=0;i<170&&!m.events.includes(said);i++){advance(m,1);had+=m.owner===u}assert.ok(m.events.includes(said),a);assert.ok(had>2&&had<34,'on with the first touch '+had)
  }
  {const {m,u}=roll();wait(m,.25);m.action('skill',right);until(m,()=>m.trick,right,120);assert.equal(m.trick.a,u.i,'and a street move too')}
  // Somebody else gets to it, or it never comes: nothing is left over.
  {const {m,u}=roll();wait(m,.3);m.action('pass',right);const o=m.players[4];put(o,m.b.x,m.b.z);m.gain(o);advance(m,2);assert.ok(!u.next);assert.equal(m.stats[0].passes,0)}
  {const {m,u}=roll();wait(m,.3);m.action('pass',right);Object.assign(m.b,{x:9,z:-8,vx:0,vz:0});advance(m,150);assert.ok(!u.next)}
  // The ball comes to his feet before he has it.
  {const {m,u}=roll(7,8);for(let i=0;i<200&&m.owner!==u;i++)advance(m,1);assert.equal(m.owner,u);assert.ok(far(m.b,u)<.62)}
  // Without the ball Pass is the next man: the nearest one to it.
  {const m=isolation(),[u,a,b]=m.players;give(m,m.players[3],0,0);m.players[3].stun=99;put(u,6,0);put(a,-2,1);put(b,-7,0);m.users[0]=u;m.action('pass',neutral);assert.equal(m.user,a)}
}
{
  // What is worth pressing now, for the display. It says what then happens.
  const own=(x,o,o2={})=>m=>{give(m,m.user,x,0);if(o)put(m.players[3],x+.45+o,.3,{vx:-3,...o2})},foe=(d,o={})=>m=>{give(m,m.players[3],0,0);Object.assign(m.players[3],{stun:0,...o});put(m.players[0],-.45-d,0);m.users[0]=m.players[0]}
  const comes={lunge:cue.COME-.1},gold=d=>m=>{foe(d)(m);m.ring[0]={o:3,k:1,s:1,t:0,T:1,now:true,firm:true}}
  for(const [f,want] of [[own(X-8),'shoot'],[own(0),''],[own(0,1),''],[own(0,1,{lunge:cue.COME+.3}),''],[own(0,1,comes),'skill'],[own(X-8,1,comes),'skill'],[own(X-8,1),'shoot'],[own(0,5,comes),''],[gold(1.2),'steal'],[gold(2.8),'steal'],[foe(1.2),'tackle'],[foe(4.5),''],[foe(1.2,{safe:1}),''],[m=>{own(X-8)(m);m.user.stun=1},''],[m=>{own(X-8)(m);m.phase='goal'},''],[m=>{own(X-8)(m);m.action('pass',right)},''],[m=>{own(X-8)(m);m.action('shoot',right)},'']]){
    const m=isolation();f(m);const p=m.users[0],got=m.chance(p);assert.equal(got,want,String(f)+' '+want);if(!got)continue
    m.action(got==='skill'||got==='steal'?'skill':'shoot',right);if(got==='skill')assert.ok(m.trick?.d===3&&m.trick.prime);else if(got==='steal')assert.ok(m.trick?.a===3&&m.trick.win===1&&m.trick.prime);else if(got==='shoot')assert.ok(m.down[0]);else assert.ok(m.events.includes('poke'))
  }
  assert.equal(new Match(1,60).chance(null),'')
}
console.log('Passes and their flair, the friend who is shown, through balls, lobs, early presses and the sign for a chance passed.')
}
if(on('shots')){
const {FROM,GOLD,SHOW,SPARE,LATE,AIM,OUT,full,grade,height}=strikes
// He presses Shoot at (x,z), holds it for so many seconds and lets go. The gold is from 0.52 to 0.77 s then (Normal).
const hold=(s,{x=X-8,z=0,k=right,level=1,side=0,venue=false,f=()=>{}}={})=>{
  const m=isolation(level,!!side,venue),u=m.players[side*m.n];m.steady=true;give(m,u,x,z);f(m,u);const run=n=>{for(let i=0;i<n;i++)side?m.update(dt,neutral,k):m.update(dt,k)}
  m.action('shoot',k,side);const w=m.down[side];run(Math.round(s*120));const mark=w.z,speed=Math.hypot(u.vx,u.vz);m.action('strike',k,side);return {m,u,w,mark,speed,run}
}
{
  // The bar: the gold begins at another moment each time, and the harder the level the shorter it is. Between two people it is as on Normal.
  for(const [level,versus,long] of [[0,false,GOLD[0]],[1,false,GOLD[1]],[2,false,GOLD[2]],[2,true,GOLD[1]]]){
    const from=[];for(let i=0;i<80;i++){const m=isolation(level,versus);give(m,m.user,0,0);m.action('shoot',right);const [a,b]=m.down[0].gold;assert.ok(a>=FROM[0]&&a<=FROM[1]&&Math.abs(b-a-long)<1e-9);from.push(a)}
    assert.ok(Math.max(...from)-Math.min(...from)>.1&&new Set(from).size>45,'not in the same place every time')
  }
  assert.ok(GOLD[0]>GOLD[1]&&GOLD[1]>GOLD[2])
  // How good it is depends only on when he lets go. In the red it leaves by itself in the end.
  for(const [s,want] of [[.04,'tap'],[.11,'tap'],[.2,'early'],[.48,'early'],[.56,'perfect'],[.74,'perfect'],[.81,'good'],[.92,'late'],[1.3,'late']]){
    const {m,u,w,run}=hold(s,{x:X-13});for(let i=0;i<40&&!m.stats[0].shots;i++)run(1);assert.equal(w.said,want,s+' s');assert.ok(m.b.last===u,s+' s, last '+m.b.last?.i+' '+m.events);assert.ok(m.b.shot||m.gone||m.phase==='goal',want);assert.equal(m.stats[0].shots,1);assert.equal(m.stats[0].perfect,+(want==='perfect'));assert.equal(m.events.includes(want==='late'?'late':want==='perfect'?'perfect':'struck'),true)
  }
  // A blink in which everything stands still, and only for a perfect one. Never between two people.
  {const {m,run}=hold(.6);let still=0;for(let i=0;i<60;i++){run(1);still=Math.max(still,m.still)}assert.ok(still>0&&still<.06);const two=hold(.6,{side:1});let any=0;for(let i=0;i<60;i++){two.run(1);any=Math.max(any,two.m.still)}assert.equal(any,0)}
  // The mark climbs with the bar: low at first, as high as a chest in the gold, over the bar in the red.
  const w={gold:[.52,.77]};let was=0;for(let c=SHOW;c<full(w);c+=.02){const y=height(w,c);assert.ok(y>=was);was=y;if(grade(w,c)==='perfect')assert.ok(y>1&&y<1.5);if(grade(w,c)==='late'&&c>.97)assert.ok(y>BAR,'over the bar')}
}
{
  // He runs on while he holds it, towards their goal, and the match runs on round him. Pulled back, the stick holds him up.
  const a=hold(.45),b=hold(.45,{k:{x:-1,z:0}});assert.ok(a.speed>3.4&&a.u.x>X-8+1.2,'on the run '+a.speed);assert.ok(b.speed<1.6&&b.u.x<X-8+.8)
  const m=new Match(1,60);m.nerve=[99,99];give(m,m.user,X-9,0);const was=m.players.map(p=>[p.x,p.z]);m.action('shoot',right);let moved=0;for(let i=0;i<50;i++){advance(m,1,right);assert.equal(m.speed,1)}for(const p of m.players)moved+=Math.hypot(p.x-was[p.i][0],p.z-was[p.i][1])>.2;assert.ok(moved>3,'the others play on: '+moved)
  // The stick moves the mark, up and down the goal. It begins on the side that the goalkeeper has left open, and it takes some pushing to get it past a post.
  for(const s of [-1,1]){
    const {mark}=hold(.4,{k:{x:.5,z:s},f:m=>{m.keeper(1).z=s*.4}});assert.ok(mark*s>0,'to that side '+mark);const quiet=hold(.4,{f:m=>{const k=m.keeper(1);put(k,X-1,s*.6,{stun:9})}});assert.ok(quiet.mark*s<0,'away from the goalkeeper')
    const m=isolation();give(m,m.user,X-9,0);m.action('shoot',right);const w=m.down[0];w.gold=[5,6];let edge=0,out=0;for(let i=0;i<240;i++){m.update(dt,{x:0,z:s});if(!edge&&w.z*s>MOUTH-.34)edge=i;if(!out&&strikes.wide(w.z))out=i;m.user.x=X-9;m.user.vx=0}assert.ok(edge*dt<.75&&(out-edge)*dt>.12,'past the post '+[edge*dt,out*dt]);assert.ok(Math.abs(w.z)<=MOUTH+OUT+1e-9)
  }
  // He presses again while his shot is still on its way, be it a plain one or not: there is no second bar. When the ball comes back to him there is.
  for(const grade of ['perfect','early']){
    const m=isolation(),u=m.user;m.steady=true;give(m,u,X-9,0);for(const t of [0,1])put(m.keeper(t),0,Z-1,{stun:99});m.fire(u,{grade,z:3.4,y:.8});m.action('shoot',right);const w=m.down[0];let on=0
    for(let i=0;i<400&&m.phase==='play'&&!(m.stats[0].shots&&m.b.vx<1);i++){advance(m,1,neutral);if(!(m.stats[0].shots&&m.b.vx<=2)&&w.p>=0)on++}
    assert.ok(m.stats[0].shots===1&&!on,grade+': no second bar while it flies '+on);Object.assign(m,{gone:null,owner:null,receiver:null});Object.assign(m.b,{x:u.x+2,y:R,z:u.z,vx:-1,vy:0,vz:0,shot:false});m.phase='play';advance(m,4,right);assert.ok(w.p===u.i&&w.c>0,grade+': but one for the ball that comes back')
  }
  // He changes his mind: nothing leaves his foot. The same when he loses the ball.
  {const m=isolation();give(m,m.user,X-8,0);m.action('shoot',right);advance(m,50,right);m.action('cancel',right);advance(m,60,right);assert.ok(m.owner===m.user&&!m.stats[0].shots)}
  {const m=isolation(),o=m.players[3];give(m,m.user,X-8,0);m.action('shoot',right);advance(m,50,right);put(o,m.b.x+.2,0);m.gain(o);m.action('strike',right);advance(m,30,right);assert.equal(m.stats[0].shots,0)}
}
{
  // With nobody in goal a perfect one goes in where the mark is. From everywhere, for both sides, on every pitch, and in every one of the ways to strike it.
  let n=0;const seen=new Set()
  for(const side of [0,1])for(const venue of [0,1,2,3])for(const [out,z] of [[3,0],[6,0],[10,0],[16,0],[5.6,5.6],[5.6,-5.6],[3,3.5],[9,7]])for(const a of [-1.45,-.7,0,.7,1.45]){
    const seenBy=[],m=new Match(1,60,e=>seenBy.push(e),venue,side===1),u=m.players[side*m.n],s=u.dir;m.nerve=[99,99];for(const p of m.players)if(p!==u)Object.assign(p,{x:-s*(X-1.5),z:p.i-3,stun:99})
    give(m,u,s*(X-out-.45),z);m.fire(u,{grade:'perfect',z:a,y:.9});assert.ok(m.strike||m.pending?.a==='shot');if(m.strike)seen.add(m.strike.style);let top=0;for(let i=0;i<500&&m.phase==='play';i++){top=Math.max(top,m.b.y);side?m.update(dt,neutral,neutral):m.update(dt,neutral)}
    const what=JSON.stringify({side,venue,out,z,a,style:m.b.last===u&&[...seen].at(-1),end:m.b.z});assert.ok(!seenBy.includes('post')&&m.phase==='goal','goes in: '+what);assert.ok(Math.abs(m.b.z-a)<.62&&Math.abs(m.b.z)<MOUTH-R-POST,'where the mark is: '+what);assert.ok(top<BAR+.6,'not over the moon '+top+what);n++
  }
  assert.equal(n,320);assert.equal(seen.size,[...SHOTS.values()].filter(s=>!s.air).length,'every way along the ground: '+[...seen])
  // Somebody stands between him and the goal: a perfect one goes round him and still ends where the mark is, any other one often hits him.
  const past=(grade,near)=>{
    let hit=0,off=0;for(let i=0;i<80;i++){
      const seenBy=[],m=new Match(1,60,e=>seenBy.push(e)),u=m.players[0],o=m.players[m.n],x=X-8,z=i%7-3,a=i%2?1.3:-1.3,d=near+i%4*.45;m.nerve=[99,99];for(const p of m.players)if(p!==u&&p!==o)Object.assign(p,{x:1.5-X,z:p.i-3,stun:99})
      give(m,u,x,z);const L=Math.hypot(X-x-.45,a-z);put(o,x+.45+(X-x-.45)*d/L,z+(a-z)*d/L,{rethink:99});m.style=0;m.fire(u,{grade,z:a,y:.7});for(let j=0;j<300&&m.phase==='play'&&!seenBy.includes('block');j++)m.update(dt,neutral)
      hit+=seenBy.includes('block');if(grade==='perfect'&&m.phase==='goal')off=Math.max(off,Math.abs(m.b.z-a))
    }
    return [hit/80,off]
  }
  {const [hit,off]=past('perfect',1.4),good=past('good',1.4)[0],what='stopped by a man: '+hit+' of the perfect ones, '+good+' of the good ones';console.log('  '+what);assert.ok(hit<.12&&good>hit+.3,what);assert.ok(off<.62,'round him and still where the mark is '+off)}
  // One that is held too long goes over the bar, from anywhere, and is their goalkeeper's ball.
  let over=0;for(let i=0;i<60;i++){const {m,run}=hold(.95,{x:X-6-i%9,z:i%7-3,f:m=>put(m.keeper(1),0,Z-1,{stun:99})});run(200);assert.notEqual(m.phase,'goal');over+=m.events.includes('over')}assert.equal(over,60,'over the bar')
}
{
  // Against a goalkeeper on his feet: a perfect one towards a corner goes in far more often than any other, a tap or an early one seldom, and on Hard he is better.
  const rate=(level,grade,z,n=160)=>{
    let goals=0;for(let i=0;i<n;i++){const m=isolation(level);give(m,m.user,X-6-i%4*1.5,i%5-2);advance(m,20,right);m.fire(m.user,{grade,z:z*(i%2?1:-1),y:grade==='tap'?.2:.9});for(let j=0;j<260&&m.phase==='play'&&!m.owner?.gk&&!m.gone;j++)advance(m,1);goals+=m.phase==='goal'}
    return goals/n
  }
  const corner=[0,1,2].map(l=>rate(l,'perfect',1.45,320)),good=rate(1,'good',1),early=rate(1,'early',.8),tap=rate(1,'tap',.6),what=JSON.stringify({corner,good,early,tap});console.log('  goals: '+what)
  assert.ok(corner[1]>.6&&corner[1]<.93,what);assert.ok(corner[0]>corner[2]+.04,'easier on Easy '+what);assert.ok(corner[1]>good+.08&&good>tap+.08&&early<.3&&tap<.2,what)
}
{
  // After the strike a new move of the stick bends it. The one that set the mark does not.
  const end=(z,wait)=>{let sum=0;for(let i=0;i<12;i++){const m=isolation();m.keeper(1).stun=99;put(m.keeper(1),0,Z-1,{stun:99});give(m,m.user,X-13,0);m.style=61;m.fire(m.user,{grade:'perfect',z:0,y:.7});let n=0;while(m.b.x<X-.3&&n++<300)m.update(dt,{x:1,z:wait&&!m.b.shot?0:z});sum+=m.b.z/12}return sum}
  assert.ok(end(1,true)>end(0,true)+.25&&end(-1,true)<end(0,true)-.25,'bent '+[end(-1,true),end(0,true),end(1,true)]);assert.ok(Math.abs(end(1,false)-end(0,true))<.2,'not by the stick that was held before '+end(1,false))
}
// ---- First time: the ball is still on its way to him
{
  const strike=(lead,s,versus=false)=>{
    const m=isolation(1,versus),[u,from]=m.players;m.steady=true;put(u,X-7.5,0);give(m,from,X-13,5);m.users[0]=from;m.pass(from,0,0,u);let w=null,n=0
    while(!m.stats[0].shots&&n++<400){m.users[0]=u;const t=m.arrival(u);if(!w&&t!==null&&t<=lead){m.action('shoot',{x:1,z:.5});w=m.down[0]}if(w&&m.down[0]===w&&w.t>=s)m.action('strike',{x:1,z:.5});m.update(dt,neutral)}
    assert.ok(w&&m.stats[0].shots===1&&m.b.last===u&&m.b.shot,'pressed '+lead+' s before, held '+s);return {m,w}
  }
  // Pressed in time he strikes it without taking it down. Pressed only just before it arrives he takes it and shoots. Either way one press is one shot.
  for(const versus of [false,true])for(const lead of [.5,.42,.36])for(const s of [.05,.3,.6]){const {m,w}=strike(lead,s,versus);assert.equal(m.strike?.style,74,'first time from '+lead);assert.ok(w.said!=='late'&&w.said!=='tap',w.said)}
  for(const s of [.05,.6]){const {m}=strike(.02,s);advance(m,200);assert.equal(m.stats[0].shots,1)}
  // Still holding as he meets it: it is as good as the bar says at this moment. The same when he gives it up on the way, because the window has lost the focus, say.
  for(const how of ['cancel','shoot','gone']){
    const m=isolation(),[u,from]=m.players;put(u,X-7.5,0);give(m,from,X-13,5);m.users[0]=from;m.pass(from,0,0,u);until(m,()=>{m.users[0]=u;const t=m.arrival(u);return t!==null&&t<=.45});m.action('shoot',right);until(m,()=>m.strike);if(how==='gone')m.down[0]=null;else m.action(how,right)
    until(m,()=>m.stats[0].shots);assert.ok(['early','perfect','good'].includes(m.b.grade));advance(m,60);assert.ok(Number.isFinite(m.b.x+m.b.z+m.b.vx+m.b.vz)&&m.players.every(p=>Number.isFinite(p.x+p.z)),how)
  }
  {const {w}=strike(.5,9);assert.ok(['early','perfect','good'].includes(w.said))}
  // The other side gets to it: nothing is left of his press.
  const m=isolation(),[u,from,,foe]=m.players;put(u,4,0);give(m,from,-3,0);m.pass(from,0,0,u);advance(m,20);m.action('shoot',neutral);advance(m,5);m.action('strike',neutral);assert.ok(u.next?.shot);put(foe,m.b.x,m.b.z);m.gain(foe);advance(m,200);assert.equal(m.stats[0].shots,0);assert.ok(!m.strike)
}
{
  // In front of their goal a lob is struck out of the air: from where the stick has sent him, and not only from the best place. With his back to the goal, when the stick
  // points away from it, it is a bicycle kick. Nobody presses: he takes it down on his thigh.
  const ways={};let n=0,hits=0,back=0,backs=0
  for(let i=0;i<180;i++){
    const m=isolation(),[u,a]=m.players,x=X-3-i%5*1.6,z=i%7*1.1-3.3,k=i%6===5?{x:-1,z:0}:neutral;give(m,u,X-9-i%3,i%2?6:-6);put(a,x,z);m.action('lob',{x:(x-u.x)/9,z:(z-u.z)/9});if(m.pending.chosen!==a)continue
    until(m,()=>m.air,neutral,60);if(!m.air.near)continue;n++;advance(m,4+i%25);m.action('shoot',k);const w=m.down[0];let style=0
    for(let j=0;j<260&&!m.stats[0].shots&&m.owner!==a;j++){if(w.c>w.gold[0]+.04&&m.down[0]===w)m.action('strike',k);advance(m,1,k);if(m.strike)style=m.strike.style}
    if(!m.stats[0].shots)continue;hits++;assert.ok(SHOTS.get(style).leap&&m.b.last===a,'he strikes it in the air');assert.ok(['early','good','perfect'].includes(m.b.grade));if(k.x<0){back++;backs+=style===71}ways[SHOTS.get(style).key]=(ways[SHOTS.get(style).key]||0)+1
    until(m,()=>!m.strike&&!a.bike||m.phase!=='play'||m.gone,neutral,400)
  }
  console.log('  crosses: '+hits+' of '+n+' struck in the air, '+JSON.stringify(ways));assert.ok(n>120&&hits>n*.9,hits+' of '+n);assert.ok(back>15&&backs>back*.8,'with his back to the goal '+backs+' of '+back);assert.equal(Object.keys(ways).length,[...SHOTS.values()].filter(s=>s.leap).length,'every way to do it: '+JSON.stringify(ways))
  const m=isolation(),[u,a]=m.players;give(m,u,X-10,5);put(a,X-5,0);m.action('lob',{x:.7,z:-.7});until(m,()=>m.owner===a,neutral,400);assert.ok(!m.strike&&!m.stats[0].shots)
}
{
  // A loose ball in front of their goal: he goes for it and shoots in one go. In his own half he only takes it, and what he held for that does not become a shot.
  for(const [x,shoots] of [[X-6,true],[-4,false]]){
    const m=isolation(),u=m.user;m.phase='play';m.owner=null;put(u,x,0);Object.assign(m.b,{x:x+1.6,z:.2,vx:0,vz:0,last:null});m.action('shoot',right);const w=m.down[0];advance(m,8,right);if(shoots)m.action('strike',right)
    advance(m,160,right);assert.equal(m.stats[0].shots,+shoots,'at '+x);if(!shoots){assert.equal(m.owner,u);assert.ok(w.used);m.action('strike',right);advance(m,60,right);assert.equal(m.stats[0].shots,0)}
  }
}
console.log('The bar and its gold, the mark, perfect shots, shots over the bar, goalkeepers, bent shots, first-time shots and crosses passed.')
}
if(on('tackles')){
// The person's man u stands so many metres in front of an opponent c, who has the ball and comes towards him.
const face=(gap,o={})=>{
  const m=isolation(o.level??1,o.versus),u=m.players[0],c=m.players[3];give(m,c,0,.5);m.b.x=-.45;put(u,m.b.x-gap,.5,{fx:1,angle:Math.PI/2});m.users[0]=u;c.rethink=9;return {m,u,c}
}
{
  // Hold Shoot without the ball: he runs at it by himself and takes it when he is there, from near and from far, whatever the stick says.
  for(const [gap,most] of [[1,.35],[2,.6],[4.5,1],[8,1.6]])for(const k of [neutral,{x:-1,z:0},{x:0,z:1}]){
    const {m,u,c}=face(gap);m.action('shoot',k);const w=m.down[0];if(gap<1.7)assert.ok(m.events.includes('poke'),'near enough he stabs at it at once');assert.ok(m.hunts(u));const t=until(m,()=>m.owner===u,k,300)*dt;assert.ok(t<most,gap+' m took '+t);assert.ok(m.events.includes('take')&&c.stun>0&&m.stats[0].won===1)
    // What he has held for that is no shot.
    assert.ok(w.used);advance(m,120,k);m.action('strike',k);advance(m,30,k);assert.equal(m.stats[0].shots,0);assert.equal(m.owner,u,'and he keeps it')
  }
  // Only tapped he goes on running for a moment, and then goes where the stick points again.
  const m=isolation(),u=m.user;m.phase='play';m.owner=null;put(u,-15,-5);Object.assign(m.b,{x:2,z:5,vx:0,vz:0});m.action('shoot',neutral);advance(m,4);m.action('strike',neutral);advance(m,60);assert.ok(m.hunts(u)&&u.vx>5);advance(m,90);assert.ok(!m.hunts(u)&&Math.hypot(u.vx,u.vz)<1)
  // Let go of: at once.
  {const {m,u}=face(8);m.action('shoot',neutral);advance(m,130);if(m.owner!==u){m.action('strike',neutral);advance(m,8);assert.ok(!m.hunts(u))}}
}
{
  // Whoever has only just got it cannot lose it at once, and nobody takes it out of a goalkeeper's hands.
  {const {m,u,c}=face(1);c.safe=.4;c.stun=9;m.action('shoot',neutral);const t=until(m,()=>m.owner===u,neutral,200)*dt;assert.ok(t>.36,'after '+t)}
  {const {m,u}=face(1.5),k=m.keeper(1);put(k,.6,.5);m.gain(k);m.action('shoot',neutral);assert.ok(!m.hunts(u));advance(m,60);assert.equal(m.owner,k);assert.ok(far(u,k)>2.4,'and everybody leaves him alone')}
  // From behind the body of the carrier shields the ball.
  {const {m,u,c}=face(1);put(u,1.1,.5,{fx:-1});c.stun=99;for(let i=0;i<60;i++)m.update(dt,{x:-1,z:0});assert.equal(m.owner,c)}
  // Running about near him is not enough: it takes the button, or he has to run right over the ball.
  {const {m,u,c}=face(3);c.stun=99;for(let i=0;i<240;i++){u.x=c.x-1.4;u.z=c.z+1;m.update(dt,neutral)}assert.equal(m.owner,c)}
}
{
  // Skill without the ball, a step away from it: he picks the pocket with a move of his own. Further off he slides: he finds the ball by himself, takes it, and is up again soon.
  for(const [gap,what] of [[.6,'steal'],[1.1,'steal'],[2.2,'slide'],[3.4,'slide']]){
    const {m,u,c}=face(gap);m.action('skill',neutral);if(what==='steal'){assert.ok(m.trick?.win===1&&m.trick.d===u.i&&m.owner===u);continue}
    assert.ok(!m.trick&&u.slide>0&&m.events.includes('slide'));const t=until(m,()=>m.owner===u,neutral,120)*dt;assert.ok(t<.55,'there after '+t);assert.ok(c.stun>.5,'the other one goes over his leg');advance(m,Math.ceil(SLIDE*120));assert.ok(!u.slide&&m.owner===u)
  }
  // At nothing he slides where the stick points, and until he is up he can do nothing else.
  const m=isolation(),u=m.user;m.phase='play';m.owner=null;put(u,-6,0);Object.assign(m.b,{x:9,z:5,vx:0,vz:0});m.action('skill',{x:0,z:1});advance(m,30);assert.ok(u.z>1.4&&Math.abs(u.x+6)<.1);m.action('dash',right);m.action('skill',right);assert.ok(!u.burst);const t=until(m,()=>!u.slide)*dt;assert.ok(t>.7&&t<SLIDE);advance(m,60,right);assert.ok(u.vx>5)
  // One of the computer can be seen coming: whoever turns aside in time keeps the ball, and whoever runs on loses it.
  for(const aside of [true,false])for(let i=0;i<20;i++){
    const m=isolation(i%3),u=m.user,o=m.players[3];give(m,u,-4,0);advance(m,50+i%9,right);put(o,m.b.x+4,(i%5-2)*.15,{rethink:9,vx:-3});assert.ok(m.tackle(o,neutral));let lost=false
    for(let j=0;j<130&&!lost;j++){m.update(dt,aside&&j>14?{x:0,z:i%2?1:-1}:right);lost=m.owner!==u}assert.equal(lost,!aside)
  }
}
{
  // The computer goes in on a person by itself: less often on Easy than on Hard, and never one attempt right after the other.
  const after=level=>{
    let tries=0,secs=0;for(let i=0;i<24;i++){const m=new Match(level,60),u=m.user;let was=false;for(const p of m.team(0))if(p!==u)p.stun=99
      for(let n=0;n<2400;n++){if(m.owner!==u||m.phase!=='play'){give(m,u,clamp(u.x,-9,3),clamp(u.z,-5,5));u.safe=1}m.update(dt,neutral);secs+=dt;const now=!!cue.attacker(m,u);if(now&&!was)tries++;was=now}}
    return secs/tries
  }
  const [easy,normal,hard]=[0,1,2].map(after);console.log('  the computer tries for the ball every '+[easy,normal,hard].map(v=>v.toFixed(1)).join(', ')+' s (Easy, Normal, Hard)');assert.ok(easy>normal&&normal>hard&&hard>2,[easy,normal,hard].join())
}
{
  // The ring round the ball (cue.mjs): it closes in as he comes near, never in the same time twice, and when it is gold Skill is a perfect tackle, from close by and from further off.
  // So is a fresh press of Shoot. The computer's man stands still for this.
  const still=(gap,o)=>{const f=face(gap,o);f.m.aimAI=p=>{p.dx=p.dz=0};return f},times=[],moves=[new Set(),new Set()]
  for(let i=0;i<60;i++){
    const far=i%3===2,{m,u,c}=still([1.2,1.5,2.4][i%3]),t=until(m,()=>m.ring[0]?.now,neutral,200)*dt;times.push(t);assert.equal(m.ring[0].o,3);assert.equal(m.chance(u),'steal')
    const by=i%5===4?'shoot':'skill';m.action(by,neutral);const k=m.trick;assert.ok(k?.win===1&&k.a===3&&k.prime&&k.tier===3&&SKILLS.get(k.move).tier===3,by+' at '+i);assert.equal(k.kind,far?'slide':'tackle');moves[+far].add(k.move)
    assert.ok(m.owner===u&&u.energy===1&&m.stats[0].prime===1&&m.stats[0].won===1);assert.deepEqual(m.events.filter(e=>e==='take'||e==='prime'),['take','prime']);if(by==='shoot')assert.ok(m.down[0].used)
    until(m,()=>!m.trick,right);assert.ok(c.stun>.7&&m.owner===u&&!m.ring[0],'the other one is out of it for longer')
  }
  assert.ok(Math.min(...times)>=cue.CLOSE[0]-.02&&Math.max(...times)<cue.CLOSE[1]+.06&&Math.max(...times)-Math.min(...times)>.2,times.map(t=>t.toFixed(2)).join());assert.ok(moves[0].size>=4&&moves[1].size>=3,'many different ones')
  // Whoever is not there in time gets another one a little later, and at any other moment it is only a simple tackle.
  {const {m}=still(1.6);until(m,()=>m.ring[0]?.now);const on=until(m,()=>!m.ring[0])*dt;assert.ok(on>=cue.GLOW[1]-.02&&on<=cue.GLOW[1]*2+.02,'gold for '+on);const off=until(m,()=>m.ring[0])*dt;assert.ok(off>=cue.AWAY[0]-.02&&off<=cue.AWAY[1]+.02,'away for '+off)}
  for(const gap of [1.1,2.2]){const {m,u}=still(gap);until(m,()=>m.ring[0]?.k>.3);assert.ok(!m.ring[0].now);m.action('skill',neutral);if(gap<1.5)assert.ok(m.trick.win===1&&!m.trick.prime&&m.trick.tier<3&&u.energy<1);else assert.ok(u.slide>0&&!m.trick);assert.ok(!m.events.includes('prime'))}
  // Running at him with Shoot held it is gold just before he gets there, and for a moment after it.
  for(let i=0;i<20;i++){const {m,u,c}=face(4.5);m.action('shoot',neutral);until(m,()=>m.ring[0]?.now,neutral,200);if(i%2){assert.ok(m.owner===c);until(m,()=>m.owner===u,neutral,120);advance(m,4)}m.action('skill',neutral);assert.ok(m.trick?.win===1&&m.trick.a===3&&m.trick.prime,'run '+i);assert.equal(m.stats[0].won,1);assert.equal(m.owner,u)}
  // Not from behind, not against a goalkeeper, not when he is about to pass, and nothing is left of it when the match goes on elsewhere.
  {const {m,u}=still(1);put(u,1.9,.5,{fx:-1,angle:-Math.PI/2});for(let i=0;i<200;i++){m.update(dt,neutral);assert.ok(!m.ring[0])}}
  {const {m}=still(1.6),k=m.keeper(1);put(k,.6,.5);m.gain(k);for(let i=0;i<120;i++){m.update(dt,neutral);assert.ok(!m.ring[0])}}
  {const {m,c}=still(1.6);until(m,()=>m.ring[0]);put(m.players[4],5,-3);m.request(c,'pass',{x:0,z:0,chosen:m.players[4]});advance(m,2);assert.ok(!m.ring[0]);m.restart(0);assert.ok(!m.ring[0]&&!m.ring[1])}
  // Two people: each has his own, and what a guest saw on his own screen counts, unless there is nothing to be had there.
  {const {m,u,c}=still(1.6,{versus:true});put(m.players[4],9,5);m.users[1]=m.players[4];until(m,()=>m.ring[0]?.now);assert.ok(!m.ring[1]);give(m,m.players[0],0,0);const g=m.players[4];put(g,1.9,0);m.users[1]=g;c.stun=99;advance(m,2);assert.ok(!m.ring[1]?.now);m.action('skill',{x:0,z:0,now:true},1);assert.ok(m.trick?.win===1&&m.trick.a===0&&m.trick.prime&&m.stats[1].prime===1)}
  {const {m,c}=still(1.6,{versus:true});c.stun=99;give(m,m.players[0],0,0);const g=m.players[4];put(g,8,0);m.users[1]=g;m.action('skill',{x:0,z:0,now:true},1);assert.ok(!m.trick,'not from eight metres')}
}
{
  // The "!" (cue.mjs): an opponent who is going to go in makes up his mind first, never in the same time twice. Then he comes, and it takes a while until he can have the ball.
  const see=(m,u)=>cue.attacker(m,u)
  for(const level of [0,1,2]){
    const minds=[],grace=[];for(let i=0;i<30;i++){
      const m=isolation(level),u=m.user,o=m.players[3];give(m,u,0,0);put(o,3,.4*(i%3));m.nerve=[0,0];until(m,()=>see(m,u),neutral,200);assert.ok(see(m,u).o===o&&!see(m,u).now&&!m.chance(u));minds.push(until(m,()=>see(m,u)?.now,neutral,200)*dt)
      if(i%2){grace.push(until(m,()=>m.owner!==u,neutral,400)*dt);assert.equal(m.owner,o);continue}
      // Skill now is a move with everything that belongs to it, and costs no breath.
      assert.equal(m.chance(u),'skill');m.action('skill',right);const k=m.trick;assert.ok(k.a===0&&k.d===3&&!k.win&&k.prime&&k.tier===3&&u.energy===1&&m.stats[0].prime===1);assert.deepEqual(m.events.filter(e=>e==='beaten'||e==='prime'),['beaten','prime']);until(m,()=>!m.trick,right);assert.ok(m.owner===u&&o.stun>.7&&u.burst>0&&!see(m,u))
    }
    assert.ok(Math.min(...minds)>=cue.MIND[0]-.02&&Math.max(...minds)<=cue.MIND[1]+.02&&Math.max(...minds)-Math.min(...minds)>.25,minds.map(t=>t.toFixed(2)).join());assert.ok(Math.min(...grace)>=cue.NOTICE[level]-.02,'level '+level+': '+grace.map(t=>t.toFixed(2)).join())
  }
  // Too early it is a move like any other.
  {const m=isolation(),u=m.user,o=m.players[3];give(m,u,0,0);put(o,2,0);m.nerve=[0,0];until(m,()=>see(m,u));assert.ok(!see(m,u).now);m.action('skill',right);assert.ok(m.trick.d===3&&!m.trick.prime&&u.energy<1&&!m.events.includes('prime'))}
  // In a whole match nobody of the computer has the ball off a person's foot before that one could have seen him coming.
  let lost=0;for(let i=0;i<9;i++){const level=i%3,m=new Match(level,60);let since=null;m.event=(e,p)=>{if(e==='take'&&p.team===1&&!p.gk){lost++;assert.ok(since!==null&&m.elapsed-since>=cue.NOTICE[level]-.03,'level '+level+' after '+(since===null?'nothing':m.elapsed-since))}}
    for(let n=0;n<7200&&m.phase!=='end';n++){if(m.phase==='ready'||n%400===0)m.action('pass',right);if(m.owner?.team===1&&n%200===0)m.action('shoot',neutral);if(n%200===150)m.action('strike',neutral);const own=m.owner===m.user&&m.phase==='play';m.update(dt,{x:Math.cos(n*.007+i),z:Math.sin(n*.011)});since=own&&see(m,m.user)?.now?since??m.elapsed:null}}
  assert.ok(lost>12,'he loses it now and then: '+lost)
}
{
  // Pass takes the next man, and when the ball is much nearer to another one he is taken by himself. Never while he is on the ground or in the middle of something.
  const m=isolation(),[u,a,b]=m.players;give(m,m.players[3],0,0);m.players[3].stun=99;put(u,8,0);put(a,-2,1);put(b,-7,0);m.users[0]=u;m.switchWait=[0,0];advance(m,3);assert.equal(m.user,a);assert.ok(m.events.includes('switch'))
  const n=isolation(),[v,c]=n.players;give(n,n.players[3],0,0);n.players[3].stun=99;put(v,8,0);put(c,-2,1);n.users[0]=v;n.action('shoot',neutral);n.switchWait=[0,0];advance(n,20);assert.equal(n.user,v,'not while he holds the button')
}
console.log('Pressing, stabs, picked pockets, slides, the ring and perfect tackles, the computer\'s attempts and their sign, and changing players passed.')
}
if(on('moves')){
const PACE=tricks.PACE
{
  // With the ball and somebody in front of him, Skill is a street move past him. With nobody there he shows one for the fun of it.
  for(const [x,z,duel] of [[1.2,0,true],[2.3,.5,true],[1.5,-1.5,true],[-1.6,0,false],[4,0,false],[1,3.5,false]]){
    const m=isolation(),u=m.user,o=m.players[3];give(m,u,0,0);put(o,x,z,{rethink:9});const e=u.energy;m.action('skill',right);assert.equal(m.trick?.a,0);assert.equal(m.trick.d,duel?3:-1,x+' '+z);assert.ok(Math.abs(e-u.energy-tricks.COST[duel?'skill':'show'])<1e-9,'it costs breath')
    // Everybody else plays on, at the same speed as always.
    const t=until(m,()=>{assert.equal(m.speed,1);return !m.trick},right)*dt;assert.ok(t<2.3);assert.equal(m.owner,u);assert.equal(m.stats[0].tricks,1)
    if(duel)assert.ok(o.stun>.15&&far(u,o)>.6&&u.x>x-.6,'past him: '+[u.x-o.x,o.stun]);assert.ok(far(m.b,u)<1.2&&m.b.y<.6,'the ball is at his feet')
  }
  // The goalkeeper too, and past him the goal is open.
  const m=isolation(),k=m.keeper(1);give(m,m.user,X-3.4,0);put(k,X-1.6,0);m.action('skill',right);assert.equal(m.trick?.d,k.i);until(m,()=>!m.trick,right);assert.ok(k.stun>0)
}
{
  // The moment counts: the nearer the other one is to the ball, the better the move, and a poor moment gives a simple one.
  const tiers=[[],[],[],[]];for(let i=0;i<400;i++){const m=isolation(),o=m.players[3];give(m,m.user,0,0);put(o,.75+i%16*.11,0,{vx:-(i%4)*2,rethink:9});const t=tricks.timing(m,m.user,o);m.action('skill',right);assert.equal(m.trick.tier,t);tiers[t].push(SKILLS.get(m.trick.move).tier)}
  assert.ok(tiers.slice(1).every(l=>l.length>20),tiers.map(l=>l.length).join());assert.ok(mean(tiers[3])>mean(tiers[2])+.3&&mean(tiers[2])>mean(tiers[1])+.3,tiers.slice(1).map(mean).join())
  // Another one every time: never the same twice running, and many different ones. A pocket that is picked at any moment has fewer of them than a perfect tackle (see above).
  for(const steal of [false,true]){
    const seen=[];for(let i=0;i<60;i++){const m=isolation(),u=m.user,o=m.players[3];if(steal){give(m,o,0,0);put(u,-1.2,0,{fx:1,angle:Math.PI/2});m.users[0]=u}else{give(m,u,0,0);put(o,1+i%3*.5,0,{rethink:9})}m.action('skill',steal?neutral:right);assert.equal(m.trick.win,+steal);seen.push(m.trick.move)}
    for(let i=1;i<seen.length;i++)assert.notEqual(seen[i],seen[i-1]);assert.ok(new Set(seen).size>=(steal?2:12),'many different ones: '+new Set(seen).size)
  }
}
{
  // Somebody slides at him: he jumps over it, flicks the ball over it, or drags it away. For a person that is always the right moment. For the computer it is the better the
  // nearer it lets it come.
  const seen=new Set();for(let i=0;i<90;i++){
    const his=i%4===3,m=isolation(),[c,o]=his?[m.user,m.players[3]]:[m.players[3],m.user],k={x:c.dir,z:0};give(m,c,0,0);c.rethink=9;put(o,3.6*c.dir,0);o.slide=SLIDE;o.sx=-c.dir;o.sz=0;until(m,()=>far(o,m.b)<[1.4,2,2.4][i%3],neutral,60)
    if(his)m.action('skill',k);else assert.ok(tricks.skillful(m,c,k));assert.equal(m.trick?.kind,'slide');assert.equal(m.trick.tier,his?3:3-i%3);assert.equal(m.trick.prime,his);assert.equal(m.trick.d,o.i);seen.add(m.trick.move);until(m,()=>!m.trick,k);assert.equal(m.owner,c);assert.ok(o.stun>0)
  }
  assert.equal(seen.size,[...SKILLS.values()].filter(s=>s.kind==='slide'&&!s.win).length,'every one of them: '+[...seen])
}
{
  // Out of breath nothing comes of it, on the ground neither, and while a shot or a move is on nobody begins another one.
  {const m=isolation(),o=m.players[3];give(m,m.user,0,0);put(o,1.2,0);m.user.energy=.1;m.action('skill',right);assert.ok(!m.trick)}
  {const m=isolation();give(m,m.user,0,0);m.user.stun=.1;m.action('skill',right);assert.ok(!m.trick);until(m,()=>m.trick,right,60)}
  {const m=isolation();give(m,m.user,X-9,0);m.fire(m.user,{grade:'perfect',z:1,y:1});assert.ok(m.strike);m.action('skill',right);advance(m,2);assert.ok(!m.trick)}
  // What he presses meanwhile is kept.
  {const m=isolation();give(m,m.user,0,0);put(m.players[1],4,2);m.action('skill',right);advance(m,20,right);m.action('pass',right);until(m,()=>m.stats[0].passes===1,right,400)}
}
{
  // Every move from everywhere: nothing jumps, nobody leaves the pitch, he keeps the ball, and it takes as long as it should.
  const names=new Set();let worst=0,ball=0
  for(let i=0;i<120;i++){
    const m=isolation(),u=m.user,turn=i%8*Math.PI/4,k={x:Math.cos(turn),z:Math.sin(turn)};give(m,u,i%5*1.5-3-6*k.x,i%3*2-2);u.vx=3*k.x;u.vz=3*k.z;advance(m,40,k);assert.equal(m.owner,u);const o=m.players[3];if(i%2)put(o,u.x+k.x*1.7,u.z+k.z*1.7,{vx:-3*k.x,vz:-3*k.z,rethink:9})
    m.action('skill',k);assert.ok(m.trick);const s=SKILLS.get(m.trick.move);names.add(s.key);let was={x:u.x,z:u.z,bx:m.b.x,by:m.b.y,bz:m.b.z},n=0
    while(m.trick&&n++<600){advance(m,1,k);const v=Math.hypot(u.x-was.x,u.z-was.z)/dt,w=Math.hypot(m.b.x-was.bx,m.b.y-was.by,m.b.z-was.bz)/dt;worst=Math.max(worst,v);ball=Math.max(ball,w);assert.equal(m.owner,u);assert.ok(Math.abs(u.x)<X&&Math.abs(u.z)<Z&&Math.abs(m.b.x)<=X&&Math.abs(m.b.z)<=Z);was={x:u.x,z:u.z,bx:m.b.x,by:m.b.y,bz:m.b.z}}
    assert.ok(Math.abs(n*dt-s.long/PACE)<.03,s.key+' lasts '+n*dt);advance(m,60,k);assert.equal(m.owner,u,s.key)
  }
  assert.ok(names.size>=16,'many different ones: '+names.size);assert.ok(worst<14&&ball<32,'nothing jumps: '+[worst,ball])
  // All that he can show alone come before one comes twice.
  const alone=[];for(let i=0;i<24;i++){const m=isolation();give(m,m.user,0,0);m.action('skill',right);alone.push(m.trick.move)}assert.equal(new Set(alone).size,12)
  // Past a man and alone by turns: never the same one twice running either.
  const both=[];for(let i=0;i<300;i++){const m=isolation();give(m,m.user,0,0);if(i%3)put(m.players[3],1+i%4*.4,0,{rethink:9});m.action('skill',right);both.push(m.trick.move)}
  both.forEach((k,i)=>assert.ok(k!==both[i-1],'twice running: '+both.slice(i-2,i+1)));assert.ok(new Set(both).size>=18,'many different ones: '+new Set(both).size)
  for(const [x,z,k] of [[0,Z-.5,{x:0,z:1}],[X-.8,Z-.6,{x:.7,z:.7}],[1-X,4,{x:-1,z:0}]]){const m=isolation();give(m,m.user,x,z);for(const t of [0,1])put(m.keeper(t),0,0,{stun:99});m.action('skill',k);for(let i=0;i<360;i++){advance(m,1,k);assert.ok(Math.abs(m.user.x)<X&&Math.abs(m.user.z)<Z&&Math.abs(m.b.x)<=X&&Math.abs(m.b.z)<=Z)}}
}
{
  // The computer does one now and then as well: more often on Hard than on Easy, and never one after the other.
  const count=[0,0,0],gaps=[];for(const level of [0,1,2])for(let i=0;i<5;i++){const m=new Match(level,60);let last=-99;m.event=(e,p)=>{if(e==='beaten'&&p?.team===1){count[level]++;gaps.push(m.elapsed-last);last=m.elapsed}};let t=0;while(m.phase!=='end'&&t++<120*200){if(m.phase==='ready')m.action('pass',{x:0,z:1});if(t%30===0&&!m.down[0]&&m.owner?.team===1)m.action('shoot',neutral);if(t%30===20)m.action('strike',neutral);m.update(dt,neutral)}}
  console.log('  street moves of the computer in five matches: '+count.join(', '));assert.ok(count[2]>=count[0]&&count[2]>0,count.join());assert.ok(gaps.every(g=>g>8),'not one after the other: '+Math.min(...gaps))
}
console.log('Street moves past a man, over a slide and alone, picked pockets, the right moment, walls and the computer\'s own moves passed.')
}
if(on('montage')){
// ---- What is timed perfectly is shown in slow motion (slowmo.mjs says how slowly, cuts.mjs from where).
const see=(m,u)=>cue.attacker(m,u),GREAT=[...SKILLS.values()].filter(s=>s.tier===3)
// A perfect move or, win: 1, a perfect tackle, by the way a person gets to it. wish: that one, and at once.
const prime=(win,x=0,z=0,wish=0)=>{
  const m=isolation(),u=m.user,o=m.players[3]
  if(wish){if(win){give(m,o,x,z);o.stun=0;put(u,x-1.15,z,{fx:1,angle:Math.PI/2});m.users[0]=u;m.ring[0]={o:3,k:1,s:1,t:0,T:.5,now:true,firm:true}}else{give(m,u,x,z);put(o,x+1.3,z,{lunge:.5})}}
  else if(win){give(m,o,x,z);o.stun=0;put(u,x-1.6,z,{fx:1,angle:Math.PI/2});m.users[0]=u;m.closing=0;until(m,()=>m.ring[0]?.now,neutral,900)}
  else{give(m,u,x,z);put(o,x+3,z);m.nerve=[0,0];until(m,()=>see(m,u)?.now,neutral,900);m.nerve=[99,99]}
  m.wish=wish;m.action('skill',win?neutral:right);assert.ok(m.trick?.prime&&m.trick.win===win,'a perfect one '+[win,m.trick?.prime]);return m
}
// A bicycle kick, half a second before he meets the ball, let go as s says. who: whose man it is.
const kick=(grade,who=0,z=1.1)=>{
  const m=isolation(),p=m.players[who];for(const q of m.players)if(!q.gk&&q!==p)put(q,-p.dir*12,q.i-3,{stun:99});m.phase='play';m.opening=false;m.owner=null;put(p,p.dir*(X-6),0,{stun:0});m.receiver=p
  if(m.users[p.team])m.users[p.team]=p;Object.assign(m.b,{x:p.dir*(X-7),y:2.7,z:-.4,vx:p.dir*2,vy:0,vz:.8,last:p,shot:false,spin:0,free:0});strikes.take(m,p,71,.5,p.x,1.45,p.z,{grade,z,y:1.2});return m
}
{
  // The plans: two or three shots, none of them too short to be seen, and the whole neither long nor hurried. All but still at the best moment, which is never where it is cut.
  const all=[];assert.equal(GREAT.length,19)
  for(const {id,long} of GREAT){
    const p=plan(id,long),[a,b,c]=p.secs,n=c<.3?2:3;all.push(p.all);assert.ok(p.all>2.2&&p.all<3.2,id+' takes '+p.all);assert.ok(a>.45&&(n===2?b+c:b)>.5&&(n===2||c>=.3)&&Math.max(a,b,c)<1.7,id+' '+p.secs.map(s=>s.toFixed(2)))
    assert.ok(p.c[0]<p.c[1]&&p.c[1]<p.out&&p.out<=long);for(const [t,,wide] of p.h)for(const cut of p.c)assert.ok(Math.abs(t-cut)>wide,id+' is cut at '+cut+' in the middle of the best at '+t)
  }
  assert.ok(Math.abs(mean(all)-2.7)<.2,'on average '+mean(all));assert.equal(plan(1),plan(1),'worked out once')
}
{
  // A perfect move and a perfect tackle: the whole match runs slower until it is over, everybody in it and the clock alike, and then at once as before. There is nothing to press meanwhile.
  for(const win of [0,1])for(let i=0;i<6;i++){
    const m=prime(win,i*2-6,i-3),k=m.trick,p=plan(k.move,SKILLS.get(k.move).long),far=m.players[4];put(far,-2,5,{vx:0,stun:0});let slow=1,secs=0,was=m.time,game=0
    assert.equal(reel(m)?.kind,'trick');assert.equal(reel(m).w,win?k.d:k.a);assert.equal(reel(m).l,win?k.a:k.d)
    while(m.trick){const x=far.x,z=far.z;m.update(dt,neutral);secs+=dt;slow=Math.min(slow,m.speed);assert.ok(m.speed>.05&&m.speed<=1);assert.ok(Math.abs(was-m.time-dt*m.speed)<1e-9,'the clock');was=m.time;game+=dt*m.speed;assert.ok(Math.hypot(far.x-x,far.z-z)<=8.2*dt*m.speed+1e-9,'the others');assert.ok(secs<4)}
    assert.ok(slow<.35,'slow '+slow);assert.ok(Math.abs(secs-p.all)<.06,'as long as planned '+[secs,p.all]);assert.ok(Math.abs(game-SKILLS.get(k.move).long/tricks.PACE)<.03);assert.equal(reel(m),null);m.update(dt,neutral);assert.equal(m.speed,1);assert.equal(m.owner,win?m.players[k.d]:m.players[k.a])
  }
  // Nothing else is: not a move at another moment, and not what the computer does.
  for(let i=0;i<6;i++){const m=isolation(),u=m.user;give(m,u,0,0);put(m.players[3],1.3,0,{rethink:9});m.action('skill',right);assert.ok(m.trick&&!m.trick.prime);while(m.trick){assert.equal(reel(m),null);m.update(dt,neutral);assert.equal(m.speed,1)}}
}
{
  // A bicycle kick: only a person's, and only one that he has let go in the gold. It is known before he meets the ball. A goal from it is not shown a second time.
  let goals=0;for(const [grade,who] of [['perfect',0],['good',0],['early',0],['perfect',3]])for(let i=0;i<8;i++){
    const m=kick(grade,who,i%2?1.2:-1.1),film=grade==='perfect'&&!who,u=m.strike;m.replays=true;assert.equal(!!epic(u),film,grade+who);let slow=1,secs=0,before=0;put(m.keeper(1-m.players[who].team),(X-1)*m.players[who].dir,i%2?-1.7:1.7,{stun:9})
    while(m.strike&&m.phase==='play'){m.update(dt,neutral);secs+=dt;if(!u.hit)before+=dt;if(m.phase==='play'){slow=Math.min(slow,m.speed);if(!film)assert.equal(m.speed,1)}assert.ok(secs<4);assert.ok(!(m.still>0))}
    assert.ok(u.hit);if(film){assert.ok(slow<.12,'slow '+slow);assert.ok(before>1.1&&before<2,'before he meets it '+before);assert.ok(m.b.epic||m.phase==='goal')}else assert.ok(before<.6)
    if(m.phase==='goal'){goals+=film;assert.equal(m.replay>0,!film&&!who,'shown again '+grade)}
  }
  assert.ok(goals>4,goals+' goals')
  // Nobody takes the ball away from in front of him once he has let go in the gold, not even a goalkeeper who stands right there.
  for(const grade of ['perfect','early']){
    let hit=0;for(let i=0;i<10;i++){const m=kick(grade),u=m.strike;m.b.vx=2;put(m.keeper(1),X-5.6,.05*i-.25,{stun:0});while(m.strike===u&&!u.hit&&!u.miss){m.keeper(1).x=X-5.6;m.update(dt,neutral)}hit+=u.hit}
    assert.ok(grade==='perfect'?hit===10:hit<9,grade+': '+hit+' of 10 struck')
  }
}
{
  // The cameras. Each move from everywhere on the pitch, with every camera that suits it: always inside the room there is for them, never deep down looking up at somebody, and left stays left.
  const {roomy}=await import('./director.mjs'),room=roomy(),beyond=(x,z)=>Math.max(0,Math.abs(x)-room.x,z-room.near,-z-room.far),used={},seen=new Set();let n=0,cuts=0
  const film=(m,c,rig)=>{
    const r=reel(m);assert.ok(r);c.begin(r,m);let t=0,last=-1,way=0
    for(;t<240;t++){
      for(let k=0;k<2;k++)m.update(dt,neutral);const now=reel(m);if(!now||now.id!==r.id||now.t>=now.plan.out)break
      const cut=c.shoot(1/60,now.t,m,rig,beyond,room),[x,y,z]=c.at,[a,h,b]=c.to,w=m.players[now.w];assert.ok([x,y,z,a,h,b,c.fov,c.roll,c.soft].every(Number.isFinite),c.name);if(cut){cuts++;assert.ok(c.n>last);last=c.n;seen.add(c.name);used[now.move]=(used[now.move]||new Set()).add(c.name)}
      assert.ok(beyond(x,z)<1e-9,c.name+' at '+[x,z]);assert.ok(y>=.3&&y<4.3&&c.fov>30&&c.fov<62,c.name+' '+y);assert.ok(Math.atan2(h-y,Math.hypot(a-x,b-z))*57.3<12,c.name+' looks up by '+Math.atan2(h-y,Math.hypot(a-x,b-z))*57.3)
      // Which way across the picture he is heading: the same in every shot, unless he comes at the lens or runs away from it.
      if(now.kind==='trick'&&c.name!=='fallen'){const fx=a-x,fz=b-z,s=(c.d[0]*-fz+c.d[1]*fx)/Math.hypot(fx,fz);if(Math.abs(s)>.35){if(!way)way=Math.sign(s);assert.equal(Math.sign(s),way,'the other way round in '+c.name+' of '+now.move)}}
      // Only once the ball is on its way it is about that, and he may be left out.
      const out=c.hides(w,now.w,{x,z});if(!c.ball){assert.ok(!out,'the one it is about is hidden');n++}else{const k=m.keeper(1);if(c.name==='flight')assert.ok(out);assert.ok(Math.hypot(k.x-x,k.z-z)<.7||!c.hides(k,k.i,{x,z}),'the goalkeeper vanishes')}
    }
    assert.ok(last>=1&&t>100,'cuts '+last+' after '+t)
  }
  const rig=m=>i=>{const p=m.players[i],q=[];for(const [j,y] of [[P.pelvis,.95],[P.head,1.5]]){q[j*3]=p.x;q[j*3+1]=p.stun>0?y*.5:y;q[j*3+2]=p.z}return {p:q}}
  const c=new Cuts();for(const wide of [1,1.56])for(const [i,s] of GREAT.entries())for(let j=0;j<5;j++){c.wide=wide;const over=s.kind==='slide'&&!s.win,x=(i*5.7+j*7.1)%30-15,z=(i*3.3+j*4.7)%15-7.5;if(over){const m=isolation(),u=m.user,o=m.players[3];give(m,u,x,z);put(o,x+1.5,z,{slide:.9,sx:-1,sz:0,vx:-6});m.wish=s.id;m.action('skill',right);if(!m.trick?.prime||m.trick.move!==s.id)continue;film(m,c,rig(m))}else{const m=prime(s.win?1:0,x,z,s.id);film(m,c,rig(m))}}
  for(let j=0;j<12;j++){c.wide=j%2?1:1.56;const m=kick('perfect',0,j%2?1.3:-1.3);film(m,c,rig(m))}
  assert.ok(Object.keys(used).length>=18,'moves '+Object.keys(used).join());for(const [id,l] of Object.entries(used))assert.ok(l.size>=5,id+' only from '+[...l]);assert.deepEqual(Object.keys(VIEWS).filter(v=>!seen.has(v)),[],'cameras that nobody ever sees')
  // For those who want no camera that moves, each shot is one view.
  const m=prime(0,0,0,1),still=new Cuts();still.still=true;still.wish=['duel','hero','track'];still.begin(reel(m),m);let at=null,moved=0;for(let i=0;i<40;i++){m.update(dt,neutral);const cut=still.shoot(1/60,reel(m).t,m,rig(m),beyond,room);if(at&&!cut)moved=Math.max(moved,Math.hypot(still.at[0]-at[0],still.at[2]-at[2]));at=[...still.at]}assert.ok(moved<.2)
  // Back to its place in the match the camera flies, but not through one of the two, and not when it would have to turn round.
  const w=m.players[still.w],l=m.players[still.l],to=(x,y,z)=>({x:w.x+x,y,z:w.z+z}),live=to(1,4.6,11),spot=to(2,.6,0),back=(at,on)=>still.far(at,on,live,spot);Object.assign(l,{x:w.x-3,z:w.z});still.gone.clear();still.see(m,rig(m))
  assert.ok(!back(to(3.2,1,2),to(0,.8,0)),'beside him');assert.ok(back(to(1.2,1,-3),to(0,.8,0)),'behind him, and he would be in its way');assert.ok(back(to(4,1,1),to(6,.8,5)),'it would have to turn round')
  l.x=w.x+2.6;l.z=w.z+4;assert.ok(back(to(3.2,1,2),to(0,.8,0)),'the other one is in its way');l.x=w.x-3;still.gone.add(still.w);assert.ok(back(to(3.2,1,2),to(0,.8,0)),'he is not to be seen')
  console.log('  '+cuts+' shots from '+seen.size+' cameras')
}
console.log('Slow motion for perfect moves, tackles and bicycle kicks, its length, and its cameras passed.')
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
    const {seen,m,k}=scene();m.action('shoot',neutral);m.action('strike',neutral);assert.ok(!k.hands&&m.owner===k&&seen.includes('drop'));assert.ok(!m.pending&&!m.down[0])
    advance(m,300);assert.ok(m.owner===k&&m.b.y<.3,'the ball is at his feet two and a half seconds later')
    m.action('shoot',right);advance(m,40);assert.ok(seen.includes('lob')&&m.receiver?.team===0&&!m.receiver.gk,'a long kick up the pitch')
  }
  // Lob: a long kick out of the hands, struck as the ball drops.
  {const {seen,m,k}=scene();m.action('lob',right);assert.ok(!k.hands&&m.owner===k);advance(m,70);assert.ok(seen.includes('lob')&&m.receiver?.team===0&&!m.receiver.gk&&m.air,'struck on the drop to a team-mate')}
  // A ball put down is played out at once if an opponent closes in.
  {const {m,k}=scene(),q=m.team(1)[0];m.action('shoot',neutral);advance(m,30);Object.assign(q,{x:k.x+1.6,z:k.z,stun:0});advance(m,110);assert.ok(m.owner!==k,'he does not wait to be tackled')}
  // The computer's goalkeeper still lets go after about a second, and the buttons do nothing to him.
  {const m=new Match(1,90),k=m.keeper(1);m.phase='play';m.gain(k);advance(m,20);m.action('pass',up);assert.ok(k.hands&&m.owner===k);advance(m,400);assert.ok(m.owner!==k)}
  // Whoever plays him runs about with somebody else meanwhile: the skill button is none of his.
  {const {m,k}=scene();m.action('skill',right);assert.ok(k.hands&&m.owner===k&&!m.trick&&!m.user.slide)}
}
{
  // He dives, blocks, tips and catches on his own, and it stays in play: what he only parries can be shot again. He never leaves his goal for it.
  const ways={},end={goal:0,held:0,parried:0},goals={perfect:0,good:0,early:0,tap:0},weak={held:0,all:0},hard={held:0,all:0};let furthest=0
  for(let i=0;i<400;i++){
    const m=isolation(i%3),k=m.keeper(1);give(m,m.user,X-5-i%5*1.6,i%7-3);advance(m,10,right);const grade=['perfect','good','early','tap'][i%4],l=i%4>1?weak:hard;m.fire(m.user,{grade,z:(i%2?1:-1)*(.2+i%9*.17),y:grade==='tap'?.2:.2+i%6*.22});let first=''
    for(let j=0;j<240&&m.phase==='play'&&!m.gone;j++){advance(m,1);if(k.save)ways[k.save]=1;furthest=Math.max(furthest,X-Math.abs(k.x));if(!first&&m.owner===k){first='held';assert.ok(k.hands)}else if(!first&&m.events.includes('save')){first='parried';assert.ok(m.phase==='play'&&!m.b.shot)}}
    if(m.phase==='goal'){end.goal++;goals[grade]++}if(first){end[first]++;l.all++;l.held+=first==='held'}
  }
  console.log('  '+end.goal+' goals of 400 shots ('+Object.entries(goals).map(([g,n])=>n+' '+g).join(', ')+'), '+end.held+' held, '+end.parried+' parried, saves '+Object.keys(ways).join(' '));assert.ok(end.goal>30&&end.held>60&&end.parried>60,JSON.stringify(end));assert.ok(goals.perfect>25&&goals.perfect>goals.good*1.5&&goals.perfect+goals.good>(goals.early+goals.tap)*1.5,'above all the perfect ones go in: '+JSON.stringify(goals));assert.ok(weak.held/weak.all>.5&&hard.held/hard.all<.35,'he holds the weak ones: '+JSON.stringify([weak,hard]));assert.ok(Object.keys(ways).length>=6,'many different saves: '+Object.keys(ways));assert.ok(furthest<4,'near his goal '+furthest)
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
    assert.ok(q.beaten>1.8&&q.set===.2&&q.block===.3&&q.call===.4);tick(guest,.05);assert.ok(guest.speed<.5&&Math.abs(q.set-.2+.05*guest.speed)<.01)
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
console.log('Goalkeeper under the player\'s control, his saves, set step, dive and gather, spread block, beaten goalkeeper, moving team-mates and their online copy passed.')
}
if(on('outs')){
// ---- The ball is out: throw-ins, corner kicks and goal kicks.
// The ball goes out at a place, and p has touched it last. Everybody is somewhere on the pitch and on his feet.
const off=(x,z,vx,vz,last,{level=1,venue=2,versus=false}={})=>{
  const said=[],m=new Match(level,60,(e,p)=>said.push([e,p?.i]),venue,versus);m.said=said;m.opening=false;m.nerve=[99,99];m.phase='play';m.time=40
  m.players.forEach((p,i)=>{if(!p.gk)put(p,clamp(x-Math.sign(x)*(1.5+i%3*2.5),-X+2,X-2),(i%3-1)*3.2+(p.team?.8:-.8))})
  Object.assign(m.b,{x,z,y:R,vx,vz,vy:0,spin:0,shot:false,free:0,last:m.players[last]});m.owner=m.receiver=null;m.hit=m.b.last;until(m,()=>m.gone,neutral,120);return m
}
const has=(m,e)=>m.said.some(v=>v[0]===e),near=(m,p)=>Math.min(...m.team(1-p.team).map(o=>far(o,p)))
{
  // Over a touchline: a throw-in for the others, on every pitch and at every place of the line. Whoever is nearest takes it, and a person goes on with him.
  for(const venue of [0,1,2,3])for(const line of [-1,1])for(const side of [0,1])for(const x of [-15,-4,0,9,16.5]){
    const what=[venue,line,side,x].join(),m=off(x,line*(Z-.4),1.5,line*7,side?1:4,{venue}),g=m.gone,p=m.players[g.p];assert.equal(g.kind,'throw',what);assert.equal(g.side,side);assert.ok(Math.abs(g.z)===Z&&Math.abs(g.x-x)<.9&&g.z*line>0)
    assert.ok(p.team===side&&!p.gk&&m.team(side).every(o=>!Number.isFinite(far(o,g))||far(o,g)>=far(p,g)-1e-9),'the nearest one');if(!side)assert.equal(m.user,p);assert.ok(has(m,'throwin'))
    // The clock stands still until he has thrown it. He has the ball within a moment, over his head, behind the line, and nobody is near him.
    const time=m.time,wait=until(m,()=>g.on,neutral,360)*dt;assert.ok(wait<2.2,'he has it after '+wait+' '+what);advance(m,20);assert.ok(m.gone===g&&m.b.y>1.75&&far(m.b,p)<.4&&p.hands,'over his head '+m.b.y)
    assert.ok(venue===3?Math.abs(p.z)<Z:Math.abs(p.z)>Z,'where he stands '+p.z);assert.ok(near(m,p)>outs.ROOM.throw-.9,'room '+near(m,p)+' '+what);assert.equal(m.time,time)
    if(!side)m.action('pass',neutral);const n=until(m,()=>!m.gone,neutral,200)*dt;assert.ok(n<(side?.9:.25),'he throws it after '+n);assert.ok(has(m,'throw')&&m.receiver?.team===side&&m.receiver!==p&&m.air?.type==='throw'&&!m.owner)
    // It flies to a friend, and he himself is back on the pitch soon.
    assert.ok(m.b.y>1.5&&Math.hypot(m.b.vx,m.b.vz)>3);advance(m,150);assert.ok(Math.abs(p.z)<=Z-.27+1e-9&&!p.off,'back on the pitch '+p.z);assert.ok(m.time<time)
  }
}
{
  // Pressed too early it counts as well, and every button for a kick does. Nobody has to press at all.
  for(const a of ['pass','through','lob','shoot']){const m=off(3,Z-.4,0,7,4),g=m.gone;advance(m,6);m.action(a,neutral);if(a==='shoot'){advance(m,8);m.action('strike',neutral)}const n=until(m,()=>!m.gone,neutral,300)*dt;assert.ok(n<1.7,a+' '+n);assert.equal(m.said.filter(v=>v[0]==='throw').length,1);assert.ok(m.stats[0].shots===0&&!m.strike)}
  {const m=off(3,Z-.4,0,7,4);const n=until(m,()=>!m.gone,neutral,900)*dt;assert.ok(n>3&&n<5,'by himself after '+n)}
  // The stick says to whom.
  for(const way of [-1,1]){
    const m=off(0,Z-.4,0,7,4),g=m.gone;until(m,()=>g.on);advance(m,70);const [u,v]=m.team(0).filter(p=>p.i!==g.p).sort((a,b)=>a.x-b.x),to=way<0?u:v,p=m.players[g.p],l=far(to,p);m.action('pass',{x:(to.x-p.x)/l,z:(to.z-p.z)/l});until(m,()=>!m.gone);assert.equal(m.receiver,to,'to the one he points at')
  }
  // Skill and Dash do nothing for him, and nobody can take the ball off him or slide into him.
  const m=off(3,Z-.4,0,7,4),g=m.gone;until(m,()=>g.on);for(const a of ['skill','dash'])m.action(a,right);advance(m,40);assert.ok(m.gone===g&&!m.trick&&!has(m,'poke')&&!has(m,'slide'))
}
{
  // Whom he throws it to mostly gets it, also when nobody helps.
  let got=0,all=0;for(let i=0;i<60;i++){const m=off(-12+i%9*3,(i%2?1:-1)*(Z-.4),0,i%2?7:-7,4,{level:i%3}),g=m.gone;until(m,()=>g.on);advance(m,30);m.action('pass',neutral);until(m,()=>!m.gone);const to=m.receiver;let who=null;for(let j=0;j<200&&!who;j++){advance(m,1);who=m.owner}all++;got+=who===to}
  console.log('  throw-ins: '+got+' of '+all+' to the one they were for');assert.ok(got>all*.55)
}
{
  // Over a goal line, touched last by somebody who defends it: a corner kick, on the side where it went out. The ball lies in the corner, and the others stay away from it.
  const ways={};let struck=0,all=0
  for(const venue of [0,1,2,3])for(const line of [-1,1])for(const side of [0,1])for(let i=0;i<4;i++){
    const d=side?-1:1,what=[venue,line,side].join(),m=off(d*(X-.4),line*(3+i),d*8,line,side?1:4,{venue}),g=m.gone,p=m.players[g.p];assert.equal(g.kind,'corner',what);assert.equal(g.side,side);assert.ok(g.x*d>X-1&&g.z*line>Z-1&&Math.abs(g.x)<X&&Math.abs(g.z)<Z);assert.ok(has(m,'corner')&&p.team===side&&!p.gk);if(!side)assert.equal(m.user,p)
    const n=until(m,()=>g.on,neutral,600)*dt;assert.ok(n<3.6,'he is there after '+n);if(side)advance(m,8);else advance(m,45);assert.ok(m.gone===g&&Math.abs(m.b.y-R)<.02&&Math.hypot(m.b.x-g.x,m.b.z-g.z)<.02,'it lies on its spot');assert.ok(near(m,p)>outs.ROOM.corner-1.2,'room '+near(m,p))
    if(side){until(m,()=>!m.gone,neutral,200);continue}
    // The others are in front of the goal by now, and it comes to one of them there, high enough for a header or a volley.
    m.action('pass',neutral);until(m,()=>m.air,neutral,120);const to=m.air&&m.receiver;assert.ok(to?.team===0&&to!==p&&m.air.near&&X-m.air.tx<9&&Math.abs(m.air.tz)<4,'in front of the goal '+[m.air.tx,m.air.tz])
    assert.equal(m.user,to,'a person goes on with him');let top=0;all++
    for(let j=0;j<200&&!m.strike&&!m.owner&&m.phase==='play'&&!m.gone;j++){const t=m.arrival(m.user);if(!m.down[0]&&t!==null&&t<.42)m.action('shoot',neutral);if(m.down[0]&&t!==null&&t<.24)m.action('strike',neutral);advance(m,1);top=Math.max(top,m.b.y)}
    assert.ok(top>1.9,'it flies '+top);if(m.strike){struck++;ways[SHOTS[m.strike.style]?.name||m.strike.style]=(ways[SHOTS[m.strike.style]?.name||m.strike.style]||0)+1}
  }
  console.log('  corners: '+struck+' of '+all+' struck out of the air, '+JSON.stringify(ways));assert.ok(struck>all*.6)
}
{
  // Over a goal line, touched last by an attacker: a goal kick. Their goalkeeper has it in his hands about a second later, and nobody waits for it.
  for(const venue of [0,1,2,3])for(const side of [0,1]){
    const d=side?1:-1,m=off(d*(X-.4),3.4,d*9,1,side?1:4,{venue}),g=m.gone,k=m.keeper(side);assert.equal(g.kind,'goal');assert.ok(g.side===side&&has(m,'goalkick')&&g.p===k.i);const n=until(m,()=>!m.gone,neutral,300)*dt;assert.ok(n>.8&&n<1.3&&m.owner===k&&k.hands&&!has(m,'throwin')&&!has(m,'corner'));assert.deepEqual(m.points,[0,0])
  }
}
{
  // Between two people each of them takes his own.
  for(const side of [0,1]){
    const m=off(2,Z-.4,0,7,side?1:4,{versus:true}),g=m.gone;assert.equal(m.users[side].i,g.p);until(m,()=>g.on);m.action('pass',neutral,1-side);advance(m,30);assert.equal(m.gone,g,'not with the button of the other one');m.action('pass',neutral,side);until(m,()=>!m.gone,neutral,60);assert.equal(m.receiver.team,side)
  }
  // Time does not run out while the ball is out, a goal scored from a corner counts, and a match that is over is over.
  const m=off(2,Z-.4,0,7,4);m.time=.01;advance(m,100);assert.ok(m.phase==='play'&&m.time===.01);m.action('pass',neutral);until(m,()=>m.phase==='end'||m.golden,neutral,900)
}
{
  // A person sees the same on the other end of the line: who takes it, where the ball is, and that it is out.
  const {encode,decode}=await import('./net.mjs'),copy=v=>JSON.parse(JSON.stringify(v))
  for(const [x,z,vx,vz,last,kind] of [[3,Z-.4,0,7,4,'throw'],[X-.4,5,8,1,4,'corner'],[X-.4,5,8,1,1,'goal']]){
    const m=off(x,z,vx,vz,last,{versus:true}),guest=new Match(1,60,()=>{},2,true);decode(guest,copy(encode(m,[])));assert.ok(guest.gone&&guest.gone.kind===kind&&guest.gone.side===m.gone.side&&guest.gone.p===m.gone.p&&!guest.gone.on)
    if(kind==='goal'){until(m,()=>!m.gone,neutral,300);decode(guest,copy(encode(m,[])));assert.equal(guest.gone,null);continue}
    until(m,()=>m.gone.on,neutral,600);advance(m,5);decode(guest,copy(encode(m,[])));assert.ok(guest.gone.on>0);m.action('pass',neutral,m.gone.side);until(m,()=>!m.gone,neutral,120);decode(guest,copy(encode(m,[])));assert.equal(guest.gone,null)
  }
}
console.log('Throw-ins, corner kicks and goal kicks, against the computer, between two people and online, passed.')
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
    advance(m,60);assert.ok(!m.celebrate('kite',0));assert.ok(p.celT>.15)
    assert.ok(m.celebrate('heart',0));advance(m,1);assert.equal(p.cel,'heart');assert.ok(p.celT<.02)
    advance(m,200);assert.ok(m.celebrate('heart',0));advance(m,1);assert.ok(p.celT<.02)
    // But the other side need not wait for ever.
    for(let i=0;i<12;i++){advance(m,60);m.celebrate(['kite','spin','heart'][i%3],0)}
    while(m.phase==='goal'){assert.ok(m.since<8.1,'the kick-off comes');advance(m,1)}
    assert.ok(m.players.every(q=>!q.cel&&!q.part))
  }
  // Every one of them: in the open, at both ends, on both lines and before the goal; for both sides; with friends near him and far away.
  const tight=[]
  for(const [kind,{time,mates}] of Object.entries(CELEBRATIONS))for(const team of [0,1])for(const x of [2,9,15.4,17.6])for(const z of [-7.8,0,7.8])for(const close of [true,false]){
    const {m,p}=goal(team,{x,z},team===1,close),what=[kind,team?'red':'green',x,z,close?'friends near':'alone'].join(),gk=m.keeper(1-team),at={x:gk.x,z:gk.z}
    advance(m,60);assert.ok(m.celebrate(kind,team));let from=null,last=0,there=0,nearest=9,foe=9
    while(m.phase==='goal'){
      const was=m.players.map(q=>({x:q.x,z:q.z})),t=p.celT;advance(m,1);if(m.phase!=='goal')break
      assert.ok(m.since<8.05,'it ends '+what)
      for(const q of m.players){assert.ok(inPitch(q),'in the pitch '+what);assert.ok(apart(q,was[q.i])*120<8.2,'nobody jumps '+what)}
      if(!p.cel){assert.ok(m.since<1.25,'he begins '+what);continue}
      if(from)assert.ok(p.celT>t&&p.celT-t<1/120+1e-6);else from={x:p.x,z:p.z}
      last=p.celT;from.go=apart(p,from)
      if(m.team(team).filter(q=>q!==p&&q.part>3&&q.part!==17).length>=mates)there+=1/120
      if(p.celT>1)for(const a of m.players)for(const b of m.players)if(a.i<b.i){if(a.team===team&&b.team===team)nearest=Math.min(nearest,apart(a,b));else if(a.team!==b.team)foe=Math.min(foe,apart(a,b))}
    }
    assert.ok(last>=time,'long enough to be seen: '+last+' '+what);assert.equal(m.phase,'ready')
    const [least,most]={knee:[2.6,3],wheel:[2*ROLL*SIZE-.1,2*ROLL*SIZE+.3],rickshaw:[4,16],huddle:[0,.9]}[kind]||[0,.55]
    assert.ok(from.go>=least&&from.go<=most,'he has moved '+from.go+' '+what)
    if(nearest<.4)tight.push(nearest.toFixed(2)+' '+what);assert.ok(foe>.6,'nor inside somebody who has lost: '+foe+' '+what)
    if(close&&mates)assert.ok(there>1.4,'his friends take part for '+there+' s '+what)
    assert.ok(apart(gk,at)<.4,'the beaten goalkeeper stays '+what)
    assert.ok(m.players.every(q=>q.cel===''&&!q.part&&q.celT===0&&!q.vx&&!q.vz)&&!m.show&&!m.huddle)
  }
  // Friends who come running from far away may brush past each other, but hardly ever.
  assert.ok(tight.length<3,'nobody inside a friend: '+tight.join(' | '))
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
// ---- Whole matches with people who press anything at any time: on every level and pitch, with every squad, against the computer and against each other. Nobody leaves the pitch but for
// a throw-in or a corner, nothing jumps, nobody stays on the ground, and every match comes to its end.
{
  const count={};let most=0,ball=0,where='',who='',lain=0,slow=0
  for(const [level,venue,size,versus] of [[0,0,4,false],[1,2,4,false],[2,1,4,false],[1,3,4,false],[1,3,4,true],[2,0,4,true],[1,2,5,true],[1,1,5,false],[0,2,3,false]]){
    const what=JSON.stringify([level,venue,size,versus]),m=new Match(level,60,e=>{count[e]=(count[e]||0)+1},venue,versus,size),stick=[neutral,neutral],hold=[0,0],was=m.players.map(p=>({x:p.x,z:p.z,down:0})),b=m.b,old={x:0,y:0,z:0};let t=0;m.replays=!versus
    while(m.phase!=='end'){
      assert.ok(t++<120*1500,'the match ends '+what)
      for(const s of versus?[0,1]:[0]){
        if(Math.random()<.02){const a=Math.random()*6.283;stick[s]=Math.random()<.15?neutral:{x:Math.cos(a),z:Math.sin(a),sprint:Math.random()<.4}}
        if(Math.random()<.012)m.action(['pass','through','lob','skill','dash'][Math.floor(Math.random()*5)],stick[s],s)
        if(hold[s]>0){hold[s]-=dt;if(hold[s]<=0)m.action(Math.random()<.1?'cancel':'strike',stick[s],s)}else if(Math.random()<.012){hold[s]=Math.random()<.2?2:.02+Math.random()*1.3;m.action('shoot',stick[s],s)}
        if(m.phase==='goal'&&Math.random()<.01)m.celebrate(['kite','flip','huddle'][t%3],s);if(Math.random()<.0005)m.hurry()
      }
      const phase=m.phase,gone=!!m.gone,other=!m.gone?.from,film=tempo(m);Object.assign(old,{x:b.x,y:b.y,z:b.z});m.update(dt,stick[0],stick[1]);const same=m.phase===phase&&phase!=='ready'
      // Whoever just gets to it on the line itself brings it back in.
      assert.ok(Number.isFinite(b.x+b.y+b.z+b.vx+b.vy+b.vz)&&b.y<30&&b.y>=R-.02&&(m.gone||Math.abs(b.x)<X+3&&Math.abs(b.z)<=Z+outs.over(venue)+(m.owner?.25:1e-6)),'ball at '+[b.x,b.y,b.z]+what)
      // Out there somebody may throw in another ball, when the one they have played with is far away.
      if(same&&gone===!!m.gone&&!(other&&m.gone?.from)){const v=Math.hypot(b.x-old.x,b.y-old.y,b.z-old.z)/dt;if(v>ball){ball=v;where=what+m.phase+(m.trick?' trick '+m.trick.move:'')+(m.strike?' strike '+m.strike.style:'')+' '+m.owner?.i}}
      for(const [i,p] of m.players.entries()){
        const w=was[i];assert.ok(Number.isFinite(p.x+p.z+p.angle)&&Math.abs(p.x)<=X+(p.off?.6:-.28)+1e-9&&Math.abs(p.z)<=Z+(p.off?.6:-.27)+1e-9,'player '+i+' at '+[p.x,p.z]+what);assert.ok(p.energy>=0&&p.energy<=1)
        if(same){const v=Math.hypot(p.x-w.x,p.z-w.z)/dt;if(v>most){most=v;who=what+(m.trick?' trick '+m.trick.move:'')+(m.strike?' strike '+m.strike.style:'')+' '+i}}w.x=p.x;w.z=p.z;w.down=p.stun>0||p.bike>0||p.slide>0?w.down+dt*m.speed:0;lain=Math.max(lain,w.down);assert.ok(w.down<5,'player '+i+' stays on the ground '+what)
      }
      assert.ok(m.users[0]&&!m.users[0].gk&&m.users[0].team===0&&(!versus||m.users[1].team===1));assert.ok(!(m.strike&&m.trick));if(phase==='play'&&m.phase==='play'){assert.ok(Math.abs(m.speed-film)<1e-9,'slow for no reason '+[m.speed,film]);slow+=(m.speed<1)*dt}
    }
    assert.ok(m.time===0&&!m.trick&&m.points[0]!==m.points[1],'nobody goes home with a draw '+what+m.points)
  }
  console.log('  '+count.shot+' shots, '+count.goal+' goals, '+(count.over||0)+' over the bar, '+count.save+' saves, '+(count.beaten||0)+' street moves; at most '+most.toFixed(1)+' m/s for a player ('+who+') and '+ball.toFixed(1)+' for the ball ('+where+'), '+lain.toFixed(1)+' s on the ground, '+slow.toFixed(1)+' s in slow motion')
  assert.ok(most<17,'a player jumps '+most+' '+who);assert.ok(ball<46,'the ball jumps '+ball+' '+where);for(const e of ['shot','perfect','struck','late','over','keeperball','pass','lob','dash','poke','slide','trick','beaten','tap','take','save','goal','switch','throwin','corner','goalkick','throw','catch'])assert.ok(count[e]>0,'never '+e)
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
{
  // Somebody who plays as well as most people (see simulate.mjs): there is a shot every few seconds, he wins on Easy, and on Hard it is a match.
  const {person}=await import('./simulate.mjs'),play=(level,miss)=>{const l=Array.from({length:8},()=>person(level,miss,90)),sum=f=>l.reduce((s,c)=>s+f(c),0);return {own:sum(c=>c.points[0]),theirs:sum(c=>c.points[1]),every:sum(c=>c.match)/sum(c=>c.stats[0].shots+c.stats[1].shots)}},easy=play(0,.1),hard=play(2,.1)
  console.log('  against the computer, eight short matches each: Easy '+easy.own+':'+easy.theirs+', Hard '+hard.own+':'+hard.theirs+', a shot every '+easy.every.toFixed(1)+' and '+hard.every.toFixed(1)+' s')
  assert.ok(easy.own>easy.theirs*2+4&&easy.own-easy.theirs>hard.own-hard.theirs+4);assert.ok(hard.theirs>4,'the computer can score');assert.ok(easy.every<8&&hard.every<8)
}
console.log('Whole matches at random, with nobody at the controls and with somebody who plays well passed.')
}
