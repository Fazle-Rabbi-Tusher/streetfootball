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
