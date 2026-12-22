import {Match,X,Z,R} from './match.mjs'
import assert from 'node:assert/strict'
import {BAR,MOUTH,POST,integrate} from './physics.mjs'
const neutral={x:0,z:0},right={x:1,z:0}
function advance(g,n,k=neutral){for(let i=0;i<n;i++)g.update(1/120,k)}
const g=new Match(1,60)
assert.equal(g.phase,'ready');assert.equal(g.owner,g.user)
g.action('pass',{x:0,z:1})
advance(g,100,right)
assert.equal(g.user.i,1);assert.equal(g.owner,g.user)
assert.equal(g.stats[0].passes,1)
g.action('skill',right)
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
  advance(g,260);assert.equal(g.owner.team,1-t);assert.equal(g.phase,'ready')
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
const sprint=isolation(),close=isolation()
advance(sprint,136,{x:1,z:0,sprint:true})
advance(close,136,{x:1,z:0,close:true})
assert.ok(sprint.b.x-sprint.user.x>close.b.x-close.user.x+.4)
// Stopping, cutting back and turning must never shake the ball loose.
for(const k of [neutral,{x:-1,z:0,sprint:true},{x:0,z:1},neutral,{x:.7,z:-.7,sprint:true}]){
  for(let i=0;i<70;i++){
    sprint.update(1/120,k)
    assert.equal(sprint.owner,sprint.user);assert.ok(Math.hypot(sprint.b.x-sprint.user.x,sprint.b.z-sprint.user.z)<1.25)
  }
}
advance(sprint,90)
assert.ok(Math.hypot(sprint.b.x-sprint.user.x,sprint.b.z-sprint.user.z)<.8&&Math.hypot(sprint.b.vx,sprint.b.vz)<.3)
const roll=isolation()
roll.action('roll',neutral)
advance(roll,23)
assert.ok(Math.abs(roll.b.z)>.55)
for(const aerial of ['lob','flick']){
  const m=new Match(1,60)
  m.action(aerial,neutral);m.action('shoot',neutral)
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
console.log('Post and bar on both ends, net, misses, mud drag, carried turns, ball roll, lob, flick and volleys passed.')
// Aerial finishes: after a lob, Shoot volleys, Lob heads and Feint tries a bicycle kick.
for(const [press,stat] of [['lob','headers'],['skill','bikes']]){
  const m=new Match(1,60)
  m.action('lob',neutral);m.action(press,neutral)
  for(let i=0;i<260&&!m[stat][0];i++)m.update(1/120,neutral)
  assert.equal(m[stat][0],1);assert.ok(m.b.shot&&m.b.vx>0)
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
// 5 v 5: five outfield players and a goalkeeper each, through a full match with both humans.
{
  const m=new Match(2,60,()=>{},true,true,5)
  assert.equal(m.players.length,12);assert.equal(m.team(1).length,5);assert.equal(m.users[1],m.players[5])
  // The 5 v 5 pitch is 30% longer and wider, and the keepers stand on its goal lines.
  assert.ok(Math.abs(X-16.9)<1e-9&&Math.abs(Z-8.71)<1e-9);assert.ok(Math.abs(m.keeper(1).x)>15.5)
  assert.ok(m.keeper(0).gk&&m.keeper(1).gk&&m.keeper(1).team===1)
  for(let i=0;i<20000&&m.phase!=='end';i++){
    const k={x:Math.cos(i*.013),z:Math.sin(i*.013),sprint:i%400<150},k2={x:-Math.cos(i*.009),z:Math.sin(i*.011)}
    if(i%151===0)m.action('pass',k)
    if(i%173===0)m.action('shoot',k2,1)
    if(i%173===60)m.action('release',k2,1)
    if(i%211===0)m.action('lob',k)
    m.update(1/120,k,k2)
    for(const p of m.players)assert.ok(Math.abs(p.x)<X&&Math.abs(p.z)<Z)
    assert.ok(Number.isFinite(m.b.x+m.b.z+m.b.y))
  }
  assert.equal(m.phase,'end')
  // A 3 v 3 match afterwards is back on the small pitch, with a goalkeeper each.
  const small=new Match(1,60)
  assert.equal(X,13);assert.equal(Z,6.7);assert.equal(small.players.filter(p=>p.gk).length,2)
}
console.log('5 v 5 squads, bigger pitch and a full two-player match passed.')
{
  // Team-mates tell a carrier in range to shoot, and a shot against the end wall is reported as a miss.
  const seen=[],m=new Match(1,60,e=>seen.push(e)),u=m.user,k=m.keeper(1)
  m.phase='play';m.owner=u;m.callWait=[0,0];u.held=1
  Object.assign(u,{x:8,z:0});Object.assign(m.b,{x:8.4,z:0,y:R,vx:0,vy:0,vz:0})
  advance(m,20)
  assert.ok(seen.includes('callShoot'))
  m.owner=null
  Object.assign(m.b,{x:10,z:4.5,y:.3,vx:14,vz:0,vy:0,shot:true,last:u,free:.3})
  advance(m,60)
  assert.ok(seen.includes('miss'))
  // A goalkeeper holds the ball at the chest, then puts it down before playing it out.
  m.gain(k);advance(m,40)
  assert.ok(k.hands&&m.b.y>.8&&m.owner===k)
  advance(m,260)
  assert.ok(!k.hands)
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
  const {SLIDE}=await import('./match.mjs')
  const scene=(size=3)=>{
    const seen=[],m=new Match(1,60,e=>seen.push(e),false,false,size),u=m.user,o=m.players[m.n]
    m.phase='play';m.owner=o;o.safe=0;m.b.last=o
    for(const p of m.players)if(p!==u&&p!==o)Object.assign(p,{x:p.dir*-(X-1),z:Z-1,stun:9})
    Object.assign(u,{x:-3,z:1,vx:0,vz:0});Object.assign(o,{x:-1,z:1,stun:9});Object.assign(m.b,{x:-1.35,z:1,y:R,vx:0,vy:0,vz:0})
    return {seen,m,u,o}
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
    for(const size of [3,5]){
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
      const m=new Match(run%3,40,()=>{},run%2===1,false,run<3?3:5)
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
