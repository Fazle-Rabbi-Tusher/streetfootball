import {Match,X,Z,R} from './match.mjs'
import assert from 'node:assert/strict'
import {BAR,MOUTH,POST,integrate} from './physics.mjs'
import {Link} from './net.mjs'
const link=Object.assign(Object.create(Link.prototype),{role:'host',ack:0})
for(const q of [40,42,41])link.take({t:'i',q,k:[q===42?0:1,0,false,false]})
assert.equal(link.ack,42);assert.equal(link.k2.x,0)
const neutral={x:0,z:0},right={x:1,z:0}
function advance(g,n,k=neutral){for(let i=0;i<n;i++)g.update(1/120,k)}
const g=new Match(1,60)
assert.equal(g.phase,'ready');assert.equal(g.owner,g.user)
g.action('pass',{x:0,z:1})
advance(g,110,right)
assert.equal(g.user.i,1);assert.equal(g.owner,g.user)
assert.equal(g.stats[0].passes,1)
// With an opponent before him it is a body feint. With room round him it is a street move, see below.
Object.assign(g.players[3],{x:g.user.x+1.9,z:g.user.z,stun:9});g.action('skill',right)
advance(g,15,right)
assert.ok(g.user.feint>0);assert.ok(g.user.energy<1)
g.restart(0)
g.action('shoot',neutral);advance(g,32)
assert.ok(g.charge>.3)
g.action('release',neutral)
assert.ok(g.pending);assert.equal(g.b.shot,false);advance(g,16)
assert.ok(g.b.shot);assert.equal(g.owner,null);assert.equal(g.stats[0].shots,1)
for(const t of [0,1]){
  g.restart(t);g.phase='play';g.owner=null
  const s=t?-1:1
  Object.assign(g.b,{x:(X-.051)*s,z:3,y:R,vx:s*18,vz:0})
  advance(g,1);assert.equal(g.phase,'play');assert.ok(g.b.vx*s<0)
  Object.assign(g.b,{x:(X-.051)*s,z:0,y:R,vx:s*18})
  advance(g,1);assert.equal(g.phase,'play');advance(g,1);assert.equal(g.phase,'goal');assert.equal(g.points[t],1)
  // Somebody always celebrates, and the kick-off waits for it.
  for(let i=0;i<1000&&g.phase==='goal';i++)advance(g,1)
  assert.equal(g.owner.team,1-t);assert.equal(g.phase,'ready')
}
g.restart(1);g.phase='play'
g.user.x=.01;g.user.z=-.63;g.owner.safe=0
g.action('shoot',neutral);advance(g,2)
assert.equal(g.owner,g.user)
for(let level=0;level<3;level++){
  const m=new Match(level,60)
  for(let i=0;i<20000&&m.phase!=='end';i++){
    const k={x:Math.cos(i*.01),z:Math.sin(i*.01),sprint:i%503<211}
    if(i%187===0)m.action('pass',k)
    if(i%137===0)m.action('shoot',k)
    if(i%137===70)m.action('release',k)
    if(i%395===0)m.action('skill',k)
    m.update(1/120,k)
    for(const p of m.players){assert.ok(Math.abs(p.x)<X&&Math.abs(p.z)<Z);assert.ok(p.energy>=0&&p.energy<=1)}
    assert.ok(Number.isFinite(m.b.x+m.b.z+m.b.y))
  }
  assert.equal(m.phase,'end');assert.equal(m.time,0)
}
console.log('Pass, feint, shot, rebound, goals, restart, tackle and three full matches passed.')
function isolation(){
  const events=[]
  const m=new Match(1,60,e=>events.push(e))
  for(const p of m.players.slice(1)){p.x=-11;p.z=-5+p.i;p.stun=5}
  m.events=events
  return m
}
for(const side of [-1,1])for(const mode of ['post','bar','goal','miss']){
  const m=isolation(),b=m.b;m.owner=null;m.phase='play'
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
const dry={x:0,z:0,y:R,vx:4,vz:0,vy:0,spin:0},mud={...dry,x:3.2,z:.45}
for(let step=0;step<19;step++){
  for(const b of [dry,mud])integrate(b,1/120,false,()=>{})
}
assert.ok(mud.vx<dry.vx-.27)
// A high, lofted pass meets the breeze. It cannot move a resting ball.
const drift=venue=>{const b={x:0,y:2.5,z:0,vx:0,vy:2,vz:8,spin:0};for(let i=0;i<75;i++)integrate(b,1/120,venue,()=>{},i/120);return b.x}
// It blows as hard on the riverbank as on the field, and more lightly between the houses of Old Dhaka.
assert.ok(drift(2)>.018&&drift(2)<.1&&Math.abs(drift(1)-drift(2))<1e-9)
assert.ok(drift(0)>.2*drift(2)&&drift(0)<.6*drift(2))
for(const venue of [0,1,2]){
  const atRest={x:0,y:R,z:0,vx:0,vy:0,vz:0,spin:0}
  integrate(atRest,1/120,venue,()=>{},1)
  assert.equal(atRest.x,0)
}
const sprint=isolation(),close=isolation()
// The furthest the ball gets ahead of him, whichever moment of a touch the run ends on.
const furthest=(m,k)=>{let far=0;for(let i=0;i<136;i++){advance(m,1,k);if(i>30)far=Math.max(far,m.b.x-m.user.x)}return far}
const loose=furthest(sprint,{x:1,z:0,sprint:true}),tight=furthest(close,{x:1,z:0,close:true})
assert.ok(loose>tight+.25,'sprint '+loose+' close '+tight)
// A sprint is a run of separate touches, with the ball rolling on its own between them.
assert.ok(sprint.events.filter(e=>e==='tap').length>=2)
// Stopping, cutting back and turning must never shake the ball loose.
for(const k of [neutral,{x:-1,z:0,sprint:true},{x:0,z:1},neutral,{x:.7,z:-.7,sprint:true},{x:-.7,z:-.7},{x:1,z:0,sprint:true}]){
  for(let i=0;i<70;i++){
    sprint.update(1/120,k)
    assert.equal(sprint.owner,sprint.user);assert.ok(Math.hypot(sprint.b.x-sprint.user.x,sprint.b.z-sprint.user.z)<1.3)
  }
}
advance(sprint,90)
assert.equal(sprint.owner,sprint.user)
assert.ok(Math.hypot(sprint.b.x-sprint.user.x,sprint.b.z-sprint.user.z)<.8&&Math.hypot(sprint.b.vx,sprint.b.vz)<.3)
// A shorter close-control touch can be stopped by the sole.
advance(close,40)
assert.equal(close.owner,close.user)
assert.ok(Math.hypot(close.b.vx,close.b.vz)<.15)
// Turning back at full speed: the ball comes round with him.
const retreat=isolation()
advance(retreat,122,{x:1,z:0,sprint:true})
for(let i=0;i<120;i++){
  advance(retreat,1,{x:-1,z:0,sprint:true})
  assert.equal(retreat.owner,retreat.user);assert.ok(Math.hypot(retreat.b.x-retreat.user.x,retreat.b.z-retreat.user.z)<1.3)
}
assert.ok(retreat.b.vx<-3&&retreat.b.x<retreat.user.x)
const roll=isolation()
roll.action('roll',neutral)
advance(roll,23)
assert.ok(Math.abs(roll.b.z)>.55)
// A ball roll at the right moment beats a defender who is closing in. Too early, or with nobody near, it is only a roll.
{
  const duel=(at,side)=>{
    const m=isolation(),u=m.user,f=m.players.find(p=>p.team===1&&!p.gk)
    Object.assign(u,{x:0,z:0,vx:0,vz:0});Object.assign(m.b,{x:.5,z:0,y:R,vx:0,vy:0,vz:0});m.gain(u);u.safe=0
    Object.assign(f,{x:at,z:0,vx:-4.5,vz:0,stun:0,wait:0,lunging:0})
    m.events.length=0;m.action('roll',{x:1,z:side});return {m,u,f}
  }
  for(const side of [-1,1]){
    const {m,u,f}=duel(1.75,side)
    assert.ok(m.events.includes('beaten')&&f.stun>.5&&u.safe>.5&&u.burst>0,'a timed roll beats him')
    let ran=0;for(let i=0;i<100;i++){advance(m,1,{x:1,z:0,sprint:true});ran=Math.max(ran,Math.hypot(u.vx,u.vz));assert.equal(m.owner,u)}
    assert.ok(Math.sign(u.z)===side&&u.x>f.x+.5,'and leaves him behind');assert.ok(ran>6.8)
  }
  const early=duel(4,1);assert.ok(!early.m.events.includes('beaten')&&!early.f.stun&&early.u.roll>0&&!early.u.burst)
  const still=duel(4,1);still.m.phase='play';still.u.roll=still.u.skillWait=0;Object.assign(still.f,{x:still.u.x+.9,z:still.u.z,vx:0,vz:0});assert.equal(still.m.dodge(still.u),null)
}
for(const aerial of ['lob','flick']){
  const m=new Match(1,60)
  m.action(aerial,neutral);if(aerial==='lob')m.action('lobRelease',neutral)
  m.action('shoot',neutral)
  let top=0,impact=0
  for(let i=0;i<200;i++){
    m.update(1/120,neutral);top=Math.max(top,m.b.y)
    if(m.volleys[0]){impact=m.b.y;break}
  }
  assert.ok(top>1.5);assert.ok(impact>.55);assert.equal(m.volleys[0],1);assert.ok(m.b.vx>0)
  assert.equal(m.lobs[0],aerial==='lob'?1:0)
}
const launch=isolation()
const pos=[launch.b.x,launch.b.y,launch.b.z]
launch.action('shoot',neutral);launch.action('release',neutral)
assert.deepEqual([launch.b.x,launch.b.y,launch.b.z],pos)
const leg=launch.user.strikeFoot
for(let i=0;i<21&&!launch.b.shot;i++){
  assert.equal(launch.user.strikeFoot,leg)
  assert.deepEqual([launch.b.x,launch.b.y,launch.b.z],pos)
  launch.update(1/120,neutral)
}
assert.ok(launch.b.shot&&launch.user.kick>0)
const flick=isolation()
flick.action('flick',neutral);flick.action('shoot',neutral)
advance(flick,75)
assert.ok(flick.b.y>1.4&&flick.b.x-flick.user.x>.375)
advance(flick,58);assert.equal(flick.volleys[0],1)
console.log('Post and bar on both ends, net, misses, mud drag, sprint touches, carried turns, wind, ball roll, lob, flick and volleys passed.')
// Aerial finishes: after a lob, Shoot volleys, Lob heads and Feint tries a bicycle kick.
for(const [press,stat] of [['lob','headers'],['skill','bikes']]){
  const m=new Match(1,60)
  m.action('lob',neutral);m.action('lobRelease',neutral);m.action(press,neutral)
  for(let i=0;i<260&&!m[stat][0];i++)m.update(1/120,neutral)
  assert.equal(m[stat][0],1);assert.ok(m.b.shot&&m.b.vx>0)
  // On his back after the bicycle kick he can neither tackle nor feint.
  if(press==='skill'){const p=m.players.find(q=>q.bike>0);m.users[0]=p;m.owner=null;m.action('skill',neutral);m.tackle(p);assert.ok(p.bike>.5&&!p.feint&&!p.lunging)}
}
// Goalkeepers: eight players, the keepers stay near their lines and stop most shots from range.
{
  const m=new Match(1,600);assert.equal(m.players.length,8)
  let saves=0,goals=0
  for(let r=0;r<40;r++){
    m.restart(0);m.phase='play';m.owner=null
    for(const p of m.players.slice(0,6)){p.x=-9;p.z=p.i-3;p.stun=9}
    Object.assign(m.b,{x:4,z:(r%5-2)*.8,y:R,vx:0,vz:0,vy:0})
    m.shoot(m.players[0],.5,(r%2?1:-1)*1.3)
    const before=m.saves[1]
    for(let i=0;i<200&&m.phase==='play'&&m.saves[1]===before;i++)m.update(1/120,neutral)
    if(m.phase==='goal')goals++;else if(m.saves[1]>before)saves++
    assert.ok(Math.abs(m.keeper(1).x)>10)
  }
  assert.ok(saves>12&&goals>2,'saves '+saves+' goals '+goals)
}
// Two humans: the second player's controls move a red player and can win the ball.
{
  const m=new Match(1,60,()=>{},false,true)
  assert.equal(m.users[1],m.players[3])
  const x=m.users[1].x
  m.action('pass',neutral)
  for(let i=0;i<120;i++)m.update(1/120,neutral,{x:-1,z:0})
  assert.ok(m.users[1].x<x-2||m.users[1]!==m.players[3])
  m.side=1;assert.equal(m.user,m.users[1])
}
console.log('Headers, bicycle kicks, goalkeeper saves and two-player control passed.')
// The rules still run with the larger squad the game no longer offers: five outfield players and a goalkeeper each, through a full match with both humans.
{
  const m=new Match(2,60,()=>{},true,true,5)
  assert.equal(m.players.length,12);assert.equal(m.team(1).length,5);assert.equal(m.users[1],m.players[5])
  // The 5 v 5 pitch is 45% longer and wider than the original street pitch, and the keepers stand on its goal lines.
  assert.ok(Math.abs(X-18.85)<1e-9&&Math.abs(Z-9.715)<1e-9);assert.ok(Math.abs(m.keeper(1).x)>17.5)
  assert.ok(m.keeper(0).gk&&m.keeper(1).gk&&m.keeper(1).team===1)
  for(let i=0;i<20000&&m.phase!=='end';i++){
    const k={x:Math.cos(i*.013),z:Math.sin(i*.013),sprint:i%400<150},k2={x:-Math.cos(i*.009),z:Math.sin(i*.011)}
    if(i%151===0)m.action('pass',k)
    if(i%173===0)m.action('shoot',k2,1)
    if(i%173===60)m.action('release',k2,1)
    if(i%211===0)m.action('lob',k)
    if(i%211===60)m.action('lobRelease',k)
    m.update(1/120,k,k2)
    for(const p of m.players)assert.ok(Math.abs(p.x)<X&&Math.abs(p.z)<Z)
    assert.ok(Number.isFinite(m.b.x+m.b.z+m.b.y))
  }
  assert.equal(m.phase,'end')
  // The other older squad: three outfield players and a goalkeeper on the small pitch (12% bigger than the original).
  const small=new Match(1,60,()=>{},false,false,3)
  assert.ok(Math.abs(X-14.56)<1e-9&&Math.abs(Z-7.504)<1e-9);assert.equal(small.players.filter(p=>p.gk).length,2)
}
console.log('Larger squads, bigger pitch and a full two-player match passed.')
{
  // Team-mates tell a carrier in range to shoot, and a shot against the end wall is reported as a miss.
  const seen=[],m=new Match(1,60,e=>seen.push(e)),u=m.user,k=m.keeper(1)
  m.phase='play';m.owner=u;m.callWait=[0,0];u.held=1
  Object.assign(u,{x:X-6.56,z:0});Object.assign(m.b,{x:X-6.16,z:0,y:R,vx:0,vy:0,vz:0})
  advance(m,20)
  assert.ok(seen.includes('callShoot'))
  m.owner=null
  Object.assign(m.b,{x:X-4.56,z:4.5,y:.3,vx:14,vz:0,vy:0,shot:true,last:u,free:.3})
  advance(m,60)
  assert.ok(seen.includes('miss'))
  // A goalkeeper holds the ball at the chest until his men are in their places, then plays it straight out of his hands.
  m.gain(k);advance(m,40)
  assert.ok(k.hands&&m.b.y>.8&&m.owner===k)
  // Observe the first release and distribution. The keeper can legitimately
  // collect a return ball before the end of the observation window.
  const before=seen.length
  let near=9,distributed=false
  for(let tick=0;tick<330;tick++){
    advance(m,1)
    if(k.hands&&tick>60)for(const p of m.team(0))near=Math.min(near,Math.hypot(p.x-k.x,p.z-k.z))
    if(seen.slice(before).some(e=>e==='pass'||e==='lob')){distributed=true;break}
  }
  assert.ok(distributed&&!k.hands)
  assert.ok(near>2,'nobody crowds him: '+near)
  // He stands on the line between the ball and the middle of the goal instead of following it sideways.
  const far=new Match(1,60),kp=far.keeper(1)
  far.phase='play';far.owner=null;Object.assign(far.b,{x:0,z:6,y:R,vx:0,vy:0,vz:0,free:9})
  for(const p of far.players)if(!p.gk)Object.assign(p,{x:-9,z:-5})
  for(let i=0;i<240;i++){Object.assign(far.b,{x:0,z:6,vx:0,vz:0});far.update(1/120,neutral)}
  assert.ok(kp.z>.2&&kp.z<1.2,'keeper z '+kp.z)
}
console.log('Shouts, misses, ball in the keeper\'s hands and keeper positioning passed.')
{
  // Slide tackle. An opponent carries the ball toward the user; everyone else is out of the way.
  const {SLIDE,slideContact}=await import('./match.mjs')
  // The boot can block a low ball in front, not behind or over the player.
  for(const i of [0,1]){
    const p={i,x:0,z:0,slide:SLIDE-.25,sx:1,sz:0,swept:0}
    assert.ok(slideContact(p,{x:1,z:0,y:R}))
    for(const [x,z,y] of [[-.6,0,R],[.4,.72,R],[.9,0,.6]])assert.ok(!slideContact(p,{x,z,y}))
    p.swept=2
    assert.ok(!slideContact(p,{x:1,z:0,y:R}))
  }
  const scene=(size=4)=>{
    const seen=[],m=new Match(1,60,e=>seen.push(e),false,false,size),u=m.user,o=m.players[m.n]
    m.phase='play';m.owner=o;o.safe=0;m.b.last=o
    for(const p of m.players)if(p!==u&&p!==o)Object.assign(p,{x:p.dir*-(X-1),z:Z-1,stun:9})
    Object.assign(u,{x:-3,z:1,vx:0,vz:0});Object.assign(o,{x:-1,z:1,stun:9});Object.assign(m.b,{x:-1.35,z:1,y:R,vx:0,vy:0,vz:0})
    return {seen,m,u,o}
  }
  {
    const {m,u,o}=scene()
    Object.assign(u,{sx:1,sz:0,slideV:7,slide:SLIDE-.21})
    Object.assign(m.b,{x:u.x+.98,z:u.z+.12,vz:7})
    m.sweep(u,o)
    const free={...m.b}
    for(let i=0;i<12;i++){advance(m,1);integrate(free,1/120,m.venue,()=>{})}
    assert.ok(Math.hypot(m.b.x-free.x,m.b.z-free.z)<.001,'a deflection rolls free after contact')
  }
  const inside=(m,p)=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=X-.28+1e-9&&Math.abs(p.z)<=Z-.27+1e-9
  {
    // Two quick presses of the tackle key: a standing tackle, then the slide. It wins the ball.
    const {seen,m,u,o}=scene()
    u.x=-5.6
    advance(m,30,right)
    m.action('shoot',right);assert.ok(u.lunging>0&&!u.slide,'first press is a standing tackle')
    advance(m,12,right)
    m.action('shoot',right);assert.ok(u.slide>0,'second press slides')
    assert.ok(seen.includes('slide'))
    let far=0,top=0
    for(let i=0;i<SLIDE*120+5;i++){
      const x=u.x;m.update(1/120,right)
      assert.ok(inside(m,u));far=Math.max(far,Math.abs(u.x-x)*120);top=Math.max(top,m.b.y)
      // Nothing else can be done on the ground.
      if(i===40){m.action('skill',right);m.action('shoot',right);assert.equal(u.feint,0)}
    }
    assert.equal(u.slide,0,'he is back on his feet')
    assert.ok(far<9.5,'no jump in position: '+far)
    assert.ok(top<1,'the ball stays low: '+top)
    assert.equal(m.owner,u,'the slider gets up with the ball')
    assert.ok(seen.includes('take'))
    // A double press whose first tackle wins the ball does not also start a shot.
    {
      const {m,u}=scene()
      advance(m,30,right);m.action('shoot',right);advance(m,14,right)
      assert.equal(m.owner,u);m.action('shoot',right);assert.ok(!m.ch[0].on&&!u.slide)
      advance(m,4,right);assert.equal(m.owner,u);m.action('shoot',right);assert.ok(m.ch[0].on,'the next press shoots as usual')
    }
    // He cannot slide again at once.
    m.owner=null;m.action('slide',right);assert.equal(u.slide,0)
  }
  {
    // A miss: he slides past, stays down for the full time and the carrier keeps the ball.
    const {m,u,o}=scene()
    o.stun=0;Object.assign(u,{x:-3,z:-3})
    m.action('slide',{x:0,z:-1})
    assert.ok(u.slide>0)
    advance(m,60,right);assert.ok(u.slide>0&&Math.hypot(u.vx,u.vz)<2,'still down after half a second')
    assert.equal(m.owner,o)
    advance(m,SLIDE*120);assert.equal(u.slide,0)
  }
  {
    // Into the corner at full speed: he stops at the wall and never leaves the pitch.
    for(const size of [4,5]){
      const {m,u}=scene(size)
      Object.assign(u,{x:X-1,z:Z-1,vx:6,vz:6})
      m.action('slide',{x:.7,z:.7})
      for(let i=0;i<200;i++){m.update(1/120,{x:.7,z:.7});assert.ok(inside(m,u),'in the pitch: '+u.x+' '+u.z)}
    }
  }
  {
    // With the ball at his feet the slide key does nothing, and a goalkeeper never slides.
    const {m,u}=scene()
    m.owner=u;m.action('slide',right);assert.equal(u.slide,0)
    const k=m.keeper(0);m.slide(k,right);assert.equal(k.slide,0)
    // A goal scored during a slide still lets him finish getting up.
    m.owner=null;u.slideWait=0;m.action('slide',right);assert.ok(u.slide>0)
    m.phase='goal';m.delay=3;m.goalTeam=0
    advance(m,SLIDE*120+5);assert.equal(u.slide,0)
  }
  {
    // Random slides in a full match never break anything.
    for(let run=0;run<6;run++){
      const m=new Match(run%3,40,()=>{},run%2===1,false,run<3?4:5)
      let t=0
      while(m.phase!=='end'&&t++<40*120+2000){
        const a=t*.013+run,k={x:Math.cos(a),z:Math.sin(a*1.7),sprint:t%400<250}
        if(t%37===0)m.action('shoot',k)
        if(t%41===0)m.action('shoot',k)
        if(t%53===0)m.action('slide',k)
        if(t%90===0)m.action('release',k)
        if(t%131===0)m.action('pass',k)
        m.update(1/120,k)
        for(const p of m.players)assert.ok(inside(m,p),'player '+p.i+' at '+p.x+','+p.z)
        assert.ok(Number.isFinite(m.b.x+m.b.y+m.b.z)&&Math.abs(m.b.x)<X+3&&m.b.y<30,'ball at '+m.b.x+','+m.b.y+','+m.b.z)
      }
    }
  }
}
console.log('Slide tackle: double press, winning the ball, a miss, the walls and random matches passed.')
{
  // The player's goalkeeper: he keeps hold of the ball until the player chooses what to do with it.
  const scene=()=>{
    const seen=[],m=new Match(1,90,e=>seen.push(e)),k=m.keeper(0)
    m.phase='play';m.owner=null
    for(const p of m.team(1))Object.assign(p,{x:9,z:p.role*2-2,stun:60})
    const [a,b,c]=m.team(0)
    Object.assign(a,{x:-6,z:-4});Object.assign(b,{x:-6,z:4});Object.assign(c,{x:2,z:0})
    m.gain(k);advance(m,30)
    return {seen,m,k,a,b,c}
  }
  const up={x:.4,z:-.9},down={x:.4,z:.9}
  {
    // Left alone he holds it for four seconds, then plays it out by himself.
    const {m,k}=scene()
    advance(m,360);assert.ok(k.hands&&m.owner===k,'still holding after three seconds')
    advance(m,420);assert.ok(m.owner!==k,'let go by himself in the end')
  }
  {
    // Pass: a throw straight from the hands to the team-mate the stick points at.
    for(const [aim,who] of [[up,'a'],[down,'b']]){
      const s=scene(),{m,k}=s
      m.action('pass',aim)
      assert.ok(!k.hands&&m.owner===null&&m.receiver===s[who],'thrown toward the aim')
      assert.ok(m.b.y>.7,'from the hands');assert.equal(m.stats[0].passes,1)
      advance(m,200);assert.equal(m.owner,s[who],'the team-mate receives it')
    }
  }
  {
    // Shoot: he puts the ball down and waits. The same button then kicks it long.
    const {seen,m,k,c}=scene()
    m.action('shoot',neutral)
    assert.ok(!k.hands&&m.owner===k&&seen.includes('drop'))
    assert.ok(!m.ch[0].on,'no shot is charged')
    advance(m,300);assert.ok(m.owner===k&&m.b.y<.3,'the ball is at his feet two and a half seconds later')
    m.action('shoot',{x:1,z:0});advance(m,40)
    assert.ok(seen.includes('lob')&&m.receiver?.team===0&&!m.receiver.gk,'a long kick up the pitch')
  }
  {
    // Lob: a long kick out of the hands, struck as the ball drops.
    const {seen,m,k,c}=scene()
    m.action('lob',{x:1,z:0});assert.ok(!k.hands&&m.owner===k)
    advance(m,70);assert.ok(seen.includes('lob')&&m.receiver?.team===0&&!m.receiver.gk&&m.air,'struck on the drop to a team-mate')
  }
  {
    // A ball put down is played out at once if an opponent closes in.
    const {m,k}=scene(),q=m.team(1)[0]
    m.action('shoot',neutral);advance(m,30)
    Object.assign(q,{x:k.x+1.6,z:k.z});advance(m,110)
    assert.ok(m.owner!==k,'he does not wait to be tackled')
  }
  {
    // The computer's goalkeeper still lets go after about a second, and the buttons do nothing to him.
    const m=new Match(1,90),k=m.keeper(1)
    m.phase='play';m.gain(k);advance(m,20)
    m.action('pass',up);assert.ok(k.hands&&m.owner===k)
    advance(m,400);assert.ok(m.owner!==k)
  }
}
console.log('Goalkeeper under the player\'s control: hold, throw, put down, long kick and pressure passed.')
{
  // Lob by power and direction. The user has the ball at the centre; two team-mates stand ahead of
  // him, one near and one far, and everyone else is out of the way.
  const scene=(near={x:4,z:.4},far={x:11,z:-.6})=>{
    const seen=[],m=new Match(1,60,e=>seen.push(e)),[u,a,b]=m.team(0)
    m.phase='play'
    for(const p of m.team(1))Object.assign(p,{x:-12,z:p.role*2-2,stun:60})
    Object.assign(a,near);Object.assign(b,far)
    return {seen,m,u,a,b}
  }
  const hold=(m,n,k)=>{m.action('lob',k);advance(m,n,neutral);m.action('lobRelease',k)}
  for(const k of [right,neutral])for(const [frames,who] of [[0,'a'],[12,'a'],[100,'b']]){
    // With no stick the way he faces counts, and he faces the far goal at kick-off.
    const s=scene(),{m}=s
    hold(m,frames,k)
    assert.equal(m.pending?.a,'lob');assert.equal(m.pending.chosen,s[who],frames+' frames of power reach the '+(who==='a'?'near':'far')+' one')
    advance(m,20);assert.ok(s.seen.includes('lob')&&m.receiver===s[who]&&m.air&&!m.ch[0].on)
    // The ball drops on him.
    for(let i=0;i<260&&m.owner!==s[who];i++)m.update(1/120,neutral)
    assert.equal(m.owner,s[who],'he receives it')
  }
  {
    // The direction comes first: a team-mate to the side is not chosen for his distance, and nobody
    // behind the aim is chosen while there is someone in front of it.
    for(const frames of [0,100]){
      let s=scene({x:.3,z:5},{x:7,z:0});hold(s.m,frames,{x:0,z:1});assert.equal(s.m.pending.chosen,s.a)
      s=scene({x:.3,z:5},{x:7,z:0});hold(s.m,frames,right);assert.equal(s.m.pending.chosen,s.b)
      s=scene({x:-4,z:0},{x:3,z:5.5});hold(s.m,frames,right);assert.equal(s.m.pending.chosen,s.b)
    }
    const s=scene({x:-4,z:0},{x:-9,z:1});hold(s.m,0,right);assert.equal(s.m.pending.chosen,s.a,'with nobody in front the lob still goes')
  }
  {
    // Each button lets go of its own kick only.
    const {m}=scene()
    m.action('lob',right);advance(m,30)
    assert.ok(m.ch[0].on&&m.ch[0].kind==='lob'&&m.charge>.3,'holding Lob charges')
    m.action('release',right);assert.ok(m.ch[0].on&&!m.pending,'the Shoot release does not fire a lob')
    m.action('lobRelease',right);assert.equal(m.pending.a,'lob')
    const s=scene().m
    s.action('shoot',right);advance(s,30)
    s.action('lobRelease',right);assert.ok(s.ch[0].on&&s.ch[0].kind==='shot'&&!s.pending,'the Lob release does not fire a shot')
    s.action('release',right);assert.equal(s.pending.a,'shot')
    // Without the ball the release does nothing, and in the air Lob is still a header.
    const f=scene().m
    f.owner=null;f.action('lobRelease',right);assert.ok(!f.pending)
    const h=scene().m
    h.action('flick',neutral);advance(h,40);h.action('lob',neutral)
    assert.equal(h.volley?.kind,'head');assert.ok(!h.ch[0].on);h.action('lobRelease',neutral);assert.equal(h.volley?.kind,'head')
  }
}
{
  // Shot aim. Where shots cross the goal line, with the keepers and everyone else out of the way.
  const at=(z,power,runs=60)=>{
    const out=[]
    for(let i=0;i<runs;i++){
      const m=new Match(1,60),u=m.user
      m.phase='play'
      for(const p of m.players)if(p!==u)Object.assign(p,{x:-12,z:p.i-3,stun:60})
      Object.assign(u,{x:X-6,z:0});Object.assign(m.b,{x:X-5.6,z:0,y:R,vx:0,vy:0,vz:0})
      m.shoot(u,power,m.aim(u,z,power))
      let z0=0
      for(let j=0;j<200&&m.b.x<X-.25&&m.b.vx>0;j++){m.update(1/120,neutral);z0=m.b.z}
      out.push(z0)
    }
    return out
  }
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
  const m=new Match(1,60),u=m.user
  assert.ok(Math.abs(m.aim(u,1,1)-(MOUTH+.05))<1e-9&&Math.abs(m.aim(u,-1,1)+MOUTH+.05)<1e-9)
  assert.ok(Math.abs(m.aim(u,.5,.4))<Math.abs(m.aim(u,1,.4)),'the aim follows the stick')
  for(const p of [.2,.6,1])assert.ok(Math.abs(m.aim(u,0,p))<=.8+1e-9,'no aim: only a little to one side')
  m.keeper(1).z=.5;assert.ok(m.aim(u,0,.5)<0);m.keeper(1).z=-.5;assert.ok(m.aim(u,0,.5)>0,'to the open side')
  const hard=at(1,1),half=at(.5,.6),up=at(-1,1),none=at(0,.6)
  assert.ok(mean(hard)>mean(half)+.4&&mean(half)>.4&&mean(up)<-1.2,'hard '+mean(hard)+' half '+mean(half)+' up '+mean(up))
  assert.ok(hard.some(z=>z>MOUTH-.2),'hard over at full power reaches the post');assert.ok(hard.some(z=>z<MOUTH-.2),'and still scores')
  assert.ok(Math.abs(mean(none))<1.1,'no aim stays central: '+mean(none))
}
console.log('Lob by power and direction, separate releases and shot aim passed.')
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
      m.restart(0);m.phase='play';m.action('lob',right);copy(m,guest);assert.ok(guest.ch[0].on&&guest.ch[0].kind==='lob'&&guest.players.every(q=>!q.cel&&!q.part))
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
{
  // First-time shots. A pass or a lob reaches the user near goal; what counts is when the button is pressed.
  const {timing,CUE}=await import('./match.mjs'),{encode,decode,hold}=await import('./net.mjs')
  assert.ok(timing(0)[1]-timing(0)[0]>timing(1)[1]-timing(1)[0]&&timing(1)[1]-timing(1)[0]>timing(2)[1]-timing(2)[0],'harder levels need better timing')
  const strike=(high,press,lead,spam=false)=>{
    const seen=[],m=new Match(1,60,e=>seen.push(e)),u=m.user,from=m.players[1],k=m.keeper(1)
    const park=()=>{for(const q of m.players)if(q!==u&&q!==from)Object.assign(q,{x:q===k?X-1:-15,z:q===k?-6:q.i-3,vx:0,vz:0,stun:9})}
    m.phase='play';park();Object.assign(u,{x:X-7.5,z:0});Object.assign(from,{x:X-13,z:5})
    Object.assign(m.b,{x:X-12.6,z:5,y:R,vx:0,vy:0,vz:0});m.owner=from;m.users[0]=from;m.pass(from,0,0,u,high)
    let done=false,speed=0,bar=0
    for(let i=0;i<500&&m.phase==='play';i++){
      park();m.users[0]=u
      const t=m.arrival(u),c=m.cue(u)
      if(c){assert.ok(c.lo<c.hi&&c.hi<1.1&&c.v>=0);bar++}
      if(t!==null&&t<=lead&&(spam||!done)){m.action(press,neutral);done=true}
      m.update(1/120,neutral)
      if(m.b.shot){speed=Math.hypot(m.b.vx,m.b.vz);break}
    }
    assert.ok(done&&bar>20,'the bar fills as the ball comes in')
    return {speed,seen,kind:u.kind,perfect:!!m.b.perfect}
  }
  for(const [high,press,kind] of [[false,'shoot','shot'],[true,'shoot','volley'],[true,'lob','head'],[true,'skill','bicycle']]){
    const good=strike(high,press,.15),early=strike(high,press,.5),wild=strike(high,press,.5,true)
    assert.ok(good.perfect&&good.kind===kind&&good.seen.includes('perfect')&&!good.seen.includes('early'),'well timed '+kind)
    assert.ok(early.speed>5&&!early.perfect&&early.seen.includes('early'),'rushed '+kind)
    assert.ok(good.speed>early.speed*1.2,'good timing hits it harder: '+good.speed+' '+early.speed)
    // Hammering the button is judged by the first press.
    assert.ok(!wild.perfect&&wild.seen.filter(e=>e==='early').length===1)
  }
  // The window is narrow: a press a tenth of a second too early is not a clean one.
  assert.ok(strike(false,'shoot',.185).perfect&&!strike(false,'shoot',.25).perfect)
  const late=strike(true,'shoot',-.06);assert.ok(!late.perfect&&late.seen.includes('late'))
  // Without a press the pass is simply received, and a lost pass takes the first-time shot with it.
  {
    const m=new Match(1,60),u=m.user,mate=m.players[1],foe=m.players[3];m.phase='play'
    Object.assign(u,{x:4,z:0});Object.assign(mate,{x:-3,z:0});Object.assign(m.b,{x:-2.6,z:0,y:R,vx:0,vy:0,vz:0});m.owner=mate;m.users[0]=mate
    m.pass(mate,0,0,u);advance(m,20);m.action('shoot',neutral);assert.ok(m.pending?.first)
    m.gain(foe);assert.ok(!m.pending&&m.owner===foe)
  }
  // Online: the guest sees the same bar, and the time on his own screen counts when it is close to the host's.
  {
    const h=new Match(1,60,()=>{},false,true),g=new Match(1,60,()=>{},false,true);g.side=1;g.mirror=true
    const u=h.users[1],mate=h.players[4];h.phase='play'
    Object.assign(u,{x:-10,z:0});Object.assign(mate,{x:9,z:0});for(const q of h.team(0))Object.assign(q,{x:14,z:q.i-7,stun:9});Object.assign(h.b,{x:8.6,z:0,y:R,vx:0,vy:0,vz:0})
    h.owner=mate;h.users[1]=mate;h.pass(mate,0,0,u);advance(h,5)
    assert.ok(h.arrival(u)>CUE);h.action('shoot',neutral,1);assert.ok(!h.pending&&!u.lunging,'a press far too early does nothing')
    while(h.arrival(u)>.3)advance(h,1)
    decode(g,JSON.parse(JSON.stringify(encode(h,[]))))
    const seen=hold(g,'shoot'),real=h.arrival(u)
    assert.ok(Math.abs(seen-real)<.03,'guest '+seen+' host '+real)
    h.action('shoot',neutral,1,.13);assert.equal(h.pending.clean,1)
    decode(g,JSON.parse(JSON.stringify(encode(h,[]))));assert.ok(g.pending.first&&g.pending.p===g.user)
  }
  assert.ok(CUE>timing(0)[1]+.3)
}
console.log('Timed first-time shots after a pass and a lob, mishits, one press only and their online copy passed.')
console.log('Set step, dive and gather, spread block, beaten goalkeeper, moving team-mates and their online copy passed.')
{
  // The game is 4 v 4: three outfield players and a goalkeeper a side, whatever an older copy asks for.
  const {SIZE,lineup}=await import('./match.mjs'),{Link,VERSION}=await import('./net.mjs')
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
  for(let i=0;i<50;i++)assert.equal(new Set(lineup()).size,12)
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
console.log('4 v 4: squads, names, kick-off, unknown sizes and one player staying back passed.')
{
  // The perfect shot.
  const {sweetSpot,CHARGE,PERFECT_SPEED}=await import('./match.mjs'),{encode,decode,hold,tick}=await import('./net.mjs')
  const width=l=>{const [a,b]=sweetSpot(l,8);return b-a}
  assert.ok(width(0)>width(1)&&width(1)>width(2));assert.deepEqual(sweetSpot(1,8).map(v=>+v.toFixed(2)),[.69,.81])
  for(const l of [0,1,2])for(const d of [0,9,16,40]){const [a,b]=sweetSpot(l,d);assert.ok(a>.6&&b<.96)}
  assert.ok(sweetSpot(1,15)[0]>sweetSpot(1,8)[0]+.05)
  const real=Math.random
  // A shot from "far" metres out and z to the side, let go at the charge "at", with only the goalkeeper in the way.
  const scene=(far,z,{level=1,side=0,venue=0,gk=true}={})=>{
    const seen=[],m=new Match(level,60,(e,p)=>seen.push([e,p]),venue,side===1),u=m.players[side*m.n],k=m.keeper(1-side),s=u.dir
    m.phase='play';m.users[side]=u
    for(const p of m.players)if(p!==u&&(p!==k||!gk))Object.assign(p,{x:-s*(X-1.5),z:p.i-3,stun:99})
    Object.assign(u,{x:s*(X-far-.45),z,fx:s,fz:0,angle:s*Math.PI/2,vx:0,vz:0,safe:99});m.owner=u;m.lock=0
    Object.assign(m.b,{x:s*(X-far),z,y:R,vx:0,vy:0,vz:0,last:u})
    m.step=(n=1,i=neutral)=>{for(;n>0;n--)side?m.update(1/120,neutral,i):m.update(1/120,i)}
    return {m,u,k,seen,s,has:e=>seen.some(x=>x[0]===e)}
  }
  const charge=(o,at)=>{const {m,u}=o,c=m.ch[u.team];m.action('shoot',neutral,u.team);while(c.v<(at??(c.lo+c.hi)/2))m.step();return c}
  const strike=(o,aim)=>{o.m.action('release',aim,o.u.team);for(let i=0;i<60&&!o.m.b.shot;i++)o.m.step();assert.ok(o.m.b.shot)}
  // Only a release inside the band is perfect: before it, after it and a tap are ordinary shots.
  for(const [at,want] of [[0,false],[.5,false],[.66,false],[.7,true],[.8,true],[.85,false],[1,false]]){
    const o=scene(8,0);charge(o,at);strike(o,{x:.7,z:.7});assert.equal(o.has('perfect'),want,'release at '+at);assert.equal(!!o.m.b.perfect,want)
  }
  // Holding Lob through the same charge is still a lob.
  {const o=scene(8,0);o.m.action('lob',neutral);while(o.m.ch[0].v<.75)o.m.step();o.m.action('lobRelease',{x:-1,z:0});o.m.step(40);assert.ok(o.has('lob')&&!o.has('perfect'))}
  // No goalkeeper: from everywhere, for both sides and on every pitch it goes in, beside the post it was aimed at,
  // and never touches the post or the bar. It is 12% faster than the same charge would be.
  for(const side of [0,1])for(const venue of [0,1,2])for(const [far,z] of [[3,0],[6,0],[10,0],[16,0],[24,-2],[5.6,5.6],[5.6,-5.6],[3,3.5],[9,7]])for(const a of [-1,-.7,.7,1]){
    const o=scene(far,z,{side,venue,gk:false}),c=charge(o),v=c.v
    strike(o,{x:o.s*Math.sqrt(1-a*a),z:a})
    const speed=Math.hypot(o.m.b.vx,o.m.b.vz);assert.ok(Math.abs(speed-(13.2+(.24+.76*v)*11.6)*PERFECT_SPEED)<.5,'speed '+speed+' '+[side,venue,far,z,a,v,c.lo,c.hi])
    let top=0;for(let i=0;i<400&&o.m.phase==='play';i++){top=Math.max(top,o.m.b.y);o.m.step()}
    const what=JSON.stringify({side,venue,far,z,a,end:o.m.b.z})
    assert.ok(!o.has('post')&&o.m.phase==='goal','goes in: '+what);assert.ok(o.m.b.z*a>0&&Math.abs(o.m.b.z)<MOUTH-R-POST,'inside the post: '+what)
    if(Math.abs(z)<1&&far<20)assert.ok(Math.abs(o.m.b.z)>1.35,'close to the post: '+what);if(far<=10)assert.ok(top<1.3,'flat: '+top)
  }
  // Against the goalkeeper: well placed it goes in most of the time and clearly more often than an ordinary
  // shot. One straight at him is saved as often as any.
  let seed=9;const roll=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const rate=(level,at,aim,block)=>{
    let goals=0
    for(let i=0;i<150;i++){
      Math.random=roll;const o=scene(block?6:10,0,{level});o.m.step(120);o.u.stun=0
      charge(o,at(i));strike(o,{x:.7,z:i%2?aim:-aim})
      if(block)o.k.z=o.m.b.z+o.m.b.vz*(o.k.x-o.m.b.x)/o.m.b.vx
      for(let n=0;n<260&&o.m.phase==='play'&&!o.m.saves[1];n++)o.m.step()
      if(o.m.phase==='goal')goals++
    }
    Math.random=real;return goals/150
  }
  for(const level of [0,1,2]){
    const good=rate(level,()=>.76,.7),plain=rate(level,i=>i%3?.2+.4*(i%11)/11:.95,.7),middle=rate(level,()=>.76,.7,true)
    console.log('  level '+level+', central 10 m: perfect '+(100*good).toFixed(0)+'%, ordinary '+(100*plain).toFixed(0)+'%; perfect but straight at him from 6 m '+(100*middle).toFixed(0)+'%')
    assert.ok(good>.45&&good>plain*1.5,'perfect '+good+' ordinary '+plain);assert.ok(middle<.45,'straight at him '+middle)
  }
  // Computer players do it too: hardly ever on Easy, more often on Hard.
  const used=[0,1,2].map(level=>{
    let perfect=0,shots=0
    for(let i=0;i<14;i++){
      Math.random=roll;const m=new Match(level,60,e=>{if(e==='perfect')perfect++;if(e==='shot')shots++});m.phase='play'
      while(m.phase!=='end'){m.users[0]=null;m.update(1/120,neutral)}
    }
    Math.random=real;return perfect/shots
  })
  assert.ok(used[0]<.1&&used[1]>used[0]&&used[2]>used[1]&&used[2]<.45,'computer players: '+used)
  // Online. The guest's meter starts at once on his own screen, ignores the host's late reports, and the host
  // counts the charge the guest saw. The host's flag for a perfect shot reaches the guest with the ball.
  for(const [late,at,want] of [[12,.75,true],[24,.75,true],[24,.5,false]]){
    const o=scene(8,0,{side:1}),host=o.m,guest=new Match(0,60,()=>{},false,true);guest.side=1;guest.mirror=true
    const wire=[],copy=()=>JSON.parse(JSON.stringify(encode(host,[])));decode(guest,copy());tick(guest,1/60)
    const say=(a,v)=>wire.push([late,()=>host.action(a,{x:-.7,z:.7},1,v)])
    const both=()=>{host.update(1/120,neutral,neutral);for(const w of wire.splice(0))--w[0]>0?wire.push(w):w[1]();wire.push([late,(s=>()=>decode(guest,s))(copy())]);tick(guest,1/120)}
    for(let i=0;i<40;i++)both()
    assert.equal(hold(guest,'shoot'),null);say('shoot',null)
    assert.ok(guest.ch[1].on,'the meter shows at once');assert.ok(Math.abs(guest.ch[1].hi-guest.ch[1].lo-.12)<1e-9,'both online players get the Normal band')
    let before=0;while(guest.ch[1].v<at){both();assert.ok(guest.ch[1].on&&guest.ch[1].v>=before,'the meter never jumps back');before=guest.ch[1].v}
    assert.ok(Math.abs(before-at)<2/120*CHARGE)
    const v=hold(guest,'release');assert.ok(Math.abs(v-before)<.001);say('release',v)
    let seen=false;for(let i=0;i<110;i++){both();assert.ok(!guest.ch[1].on,'no old meter after the release');seen||=guest.b.perfect}
    assert.equal(o.has('perfect'),want);assert.equal(seen,want)
  }
  // A charge that is far from what the host saw is not believed, and one it never saw starts nothing.
  {const o=scene(8,0,{side:1});charge(o,.2);o.m.action('release',{x:-.7,z:.7},1,.75);o.m.step(30);assert.ok(!o.has('perfect')&&o.has('shot'))}
  {const g=new Match(1,60,()=>{},false,true);g.side=1;assert.equal(hold(g,'shoot'),null);assert.equal(hold(g,'release'),null)}
}
console.log('Perfect shot: sweet spot, speed, placing, goalkeeper, computer players and online passed.')
{
  // A press that comes a moment too early is kept. The man the ball is meant for is player 1, the others are far away.
  const roll=(z=6,v=9)=>{
    const m=isolation(),u=m.players[1];m.phase='play';Object.assign(u,{x:0,z:0,vx:0,vz:0,stun:0});Object.assign(m.players[2],{x:6,z:3,stun:0,vx:0,vz:0});m.users[0]=u;m.owner=null;m.receiver=u
    Object.assign(m.b,{x:0,z,y:R,vx:0,vz:-v,vy:0,last:m.players[2],shot:false,free:.2});return {m,u}
  }
  const until=(m,t)=>{for(let i=0;i<300&&m.arrival(m.players[1])>t;i++)advance(m,1)}
  for(const [t,kept] of [[.3,true],[.08,true],[.5,false]]){
    const {m,u}=roll();until(m,t);m.action('pass',{x:1,z:.4});assert.equal(m.user===u,kept,'he waits for it, '+t);if(!kept)continue
    let had=0;for(let i=0;i<140&&!m.stats[0].passes;i++){advance(m,1);had+=m.owner===u}
    assert.equal(m.stats[0].passes,1);assert.ok(had>2&&had<30&&m.receiver===m.players[2]&&m.b.vx>3,'on with the first touch '+had)
  }
  // Lob: held until he has it, it goes on charging; let go before, it is a short one.
  for(const short of [false,true]){
    const {m,u}=roll();until(m,.25);m.action('lob',right);if(short)m.action('lobRelease',right);for(let i=0;i<60&&m.owner!==u;i++)advance(m,1);advance(m,20)
    if(short)assert.ok(m.events.includes('lob'));else{assert.ok(m.ch[0].on&&m.ch[0].kind==='lob'&&m.ch[0].v>.1);m.action('lobRelease',right);advance(m,20);assert.ok(m.events.includes('lob'))}
  }
  // Somebody else gets to it, or it never comes: nothing is left over.
  {const {m,u}=roll();until(m,.3);m.action('pass',right);const o=m.players[4];Object.assign(o,{x:m.b.x,z:m.b.z,stun:0});m.gain(o);advance(m,2);assert.equal(u.next,null);assert.equal(m.stats[0].passes,0)}
  {const {m,u}=roll();until(m,.3);m.action('pass',right);Object.assign(m.b,{x:9,z:-8,vx:0,vz:0});advance(m,120);assert.equal(u.next,null)}
  // A slide while he is still stumbling, and a tackle just before he has got over the last one.
  for(const [stun,goes] of [[.25,true],[.7,false]]){const {m,u}=roll(8,0);m.receiver=null;u.stun=stun;m.action('slide',right);advance(m,40);assert.equal(u.slide>0,goes,'slides after '+stun)}
  {const {m,u}=roll(3,0);m.receiver=null;u.wait=.3;m.action('shoot',right);assert.ok(!u.lunging);advance(m,45);assert.ok(m.events.includes('lunge'))}
  {const {m,u}=roll(8,0);m.receiver=null;u.skillWait=.2;m.action('skill',right);assert.ok(!u.feint);advance(m,30);assert.ok(u.feint>0&&!m.trick,'without the ball it is a body feint')}
  // A loose ball in front of their goal: he goes for it and shoots in one go. In his own half he only takes it.
  for(const [x,shoots] of [[X-6,true],[-4,false]]){
    const {m,u}=roll(8,0);m.receiver=null;Object.assign(u,{x,z:0});Object.assign(m.b,{x:x+1.3,z:.2,vx:0,vz:0});m.action('shoot',right);advance(m,70);assert.equal(m.stats[0].shots,+shoots,'at '+x);if(!shoots)assert.equal(m.owner,u)
  }
  // The ball comes to his feet before he has it.
  {const {m,u}=roll(7,8);for(let i=0;i<200&&m.owner!==u;i++)advance(m,1);assert.equal(m.owner,u);assert.ok(Math.hypot(m.b.x-u.x,m.b.z-u.z)<.62)}
  console.log('Presses that come too early, loose balls and first touches passed.')
}
{
  // Feint with nobody near: a street move at full speed. None comes again soon. Nothing jumps, he keeps the ball, and what he presses meanwhile is kept.
  const {SKILLS}=await import('./skills.mjs'),dt=1/120,far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),seen=[],names=[]
  const give=(m,x,z,v={x:0,z:0})=>{const u=m.user;Object.assign(u,{x,z,vx:v.x*3,vz:v.z*3,fx:v.x||1,fz:v.z,stun:0,energy:1});Object.assign(m.b,{x:x+u.fx*.45,z:z+u.fz*.45,y:R,vx:v.x*3,vy:0,vz:v.z*3,shot:false,spin:0});m.owner=m.hit=u;m.receiver=m.air=null;m.phase='play';return u}
  for(let i=0;i<48;i++){
    const m=isolation(),turn=i%8*Math.PI/4,k={x:Math.cos(turn),z:Math.sin(turn)},u=give(m,i%5*3-6,i%3*2-2,k);advance(m,40,k);if(m.owner!==u)continue
    const e=u.energy;m.action('skill',k);assert.ok(m.trick&&!m.duel&&m.events.includes('trick')&&!u.feint);assert.ok(u.energy<e);const s=SKILLS.get(m.trick.move);seen.push(s.id);names.push(s.key);let was={x:u.x,z:u.z,bx:m.b.x,by:m.b.y,bz:m.b.z},n=0
    while(m.trick&&n++<600){
      assert.equal(m.speed,1);advance(m,1,k);const v=Math.hypot(u.x-was.x,u.z-was.z)/dt,w=Math.hypot(m.b.x-was.bx,m.b.y-was.by,m.b.z-was.bz)/dt;assert.ok(v<12&&w<26,s.key+' jumps '+v+' '+w);assert.equal(m.owner,u);was={x:u.x,z:u.z,bx:m.b.x,by:m.b.y,bz:m.b.z}
      if(n===20&&i%2)m.action(i%4>1?'pass':'shoot',{x:1,z:0});if(n===50&&i%4===1)m.action('release',{x:1,z:0})
    }
    assert.ok(n*dt<2.9&&Math.abs(n*dt-s.long)<.05,s.key+' lasts '+n*dt);assert.equal(m.stats[0].tricks,1);assert.ok(far(m.b,u)<1.1&&m.b.y<.6,s.key+': the ball is at his feet')
    if(i%2){let c=0;while(!m.stats[0][i%4>1?'passes':'shots']&&c++<90)advance(m,1,k);assert.ok(c<90,s.key+', then a '+(i%4>1?'pass':'shot'))}else{advance(m,60,k);assert.equal(m.owner,u,s.key)}
  }
  const all=new Set(seen);assert.equal(all.size,12,'many different ones: '+[...new Set(names)]);for(let i=0;i+6<=seen.length;i++)assert.equal(new Set(seen.slice(i,i+6)).size,6,'none again so soon: '+names.slice(i,i+6))
  // With room for all of them there are eight others in between.
  {const m=isolation(),l=[],{flaunt}=await import('./duel.mjs');for(const p of m.players.slice(1))p.x=-12.5;for(let i=0;i<200;i++){const u=give(m,2,0);m.trick=null;assert.ok(flaunt(m,u,{x:1,z:0}));l.push(m.trick.move);if(i>7)assert.equal(new Set(l.slice(-9)).size,9,'none again so soon: '+l.slice(-9))}}
  // Nobody goes in on him while he shows it. Out of breath there is none, and next to a wall only one that he has the room for.
  {const m=isolation(),o=m.players[3],u=give(m,0,0);m.duels=true;m.truce=0;m.action('skill',right);assert.ok(m.trick);while(m.trick){Object.assign(o,{x:u.x-1,z:u.z+.3,stun:0,wait:0});assert.ok(!m.engage('tackle',o,u)&&!m.duel);advance(m,1,right)}}
  {const m=isolation(),u=give(m,0,0);u.energy=.05;m.action('skill',right);assert.ok(!m.trick)}
  for(const [x,z,k] of [[0,Z-.5,{x:0,z:1}],[X-.8,Z-.6,{x:.7,z:.7}],[1-X,4,{x:-1,z:0}]]){const m=isolation();give(m,x,z);for(const o of [0,1])Object.assign(m.keeper(o),{x:0,stun:99});m.action('skill',k);for(let i=0;i<360;i++){advance(m,1,k);assert.ok(Math.abs(m.user.x)<X&&Math.abs(m.user.z)<Z&&Math.abs(m.b.x)<=X&&Math.abs(m.b.z)<=Z)}}
  console.log('Street moves on the run: '+all.size+' different ones, what is pressed meanwhile, no tackle, out of breath and beside the walls passed.')
}
