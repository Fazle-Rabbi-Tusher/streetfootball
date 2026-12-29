// Whole online matches without a browser: two people, one of them on a copy that hears everything late and in uneven steps (see net.mjs). Nothing may jump on
// his screen, every press of his that is not much too late counts, and every scene ends the same way on both.
// node lag-test.mjs [one way in ms] [matches]    without anything: three connections at the same time, from a very good one to a poor one
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {Match} from './match.mjs'
import {encode,decode,tick,tap,hold,predict,remember,settle,stick} from './net.mjs'
import {POOR} from './duel.mjs'
import {Person} from './simulate.mjs'
const [way,count=1]=process.argv.slice(2).map(Number),wire=o=>JSON.parse(JSON.stringify(o)),dt=1/60
// How far something may get in one picture before it counts as a jump: a man, and the ball. On a poor connection his own man may catch up a little.
const MAN=.35,BALL=.8
function play(late){
  const make=()=>new Match(1,120,()=>{},false,true),host=make(),guest=make(),one=new Person(0,.07),two=new Person(1,.07),ends=new Map(),jumps=[]
  host.duels=true;guest.side=1;guest.mirror=true
  // Messages under way. Each takes a little longer or shorter than the one before; those that come out of order are sorted out as net.mjs does it.
  const down=[],up=[],trip=()=>late*(1+.25*Math.random()),send=(list,t,m)=>{list.push({at:t+trip(),...m});list.sort((a,b)=>a.at-b.at)}
  let t=0,seq=0,ack=0,held=stick(0,0),latest=-1,last=null,phase='',seen=null,scenes=0,differ=0,presses=0,lost=0
  host.action('pass',{x:0,z:1})
  for(let i=0;t<600&&host.phase!=='end';i++){
    t+=dt
    while(up[0]?.at<=t){const m=up.shift();if(m.k){held=Object.assign(m.k,{rtt:late*2000});ack=Math.max(ack,m.q)}else if(m.a)host.action(m.a,m.v,1,m.h);else host.press(1,m.e,m.d)}
    // The host: two steps for a picture, and one of his in two goes out.
    const k=one.think(host,dt,(a,v)=>host.action(a,v,0),()=>host.press(0));host.update(dt/2,k,held);host.update(dt/2,k,held)
    if(host.duel?.done>=0)ends.set(host.duel.id,[host.duel.win,host.duel.move,host.duel.out].join())
    if(i%2===0)send(down,t,{s:wire(encode(host,[])),ack,n:i})
    // The guest.
    while(down[0]?.at<=t){const m=down.shift();if(m.n>latest){latest=m.n;decode(guest,m.s);settle(guest,m.ack)}}
    if(!guest.net)continue
    tick(guest,dt);predict(guest,dt,two.k,late*2)
    if(i%2===0){remember(guest,++seq);send(up,t,{k:{...two.k},q:seq})}
    two.think(guest,dt,(a,v)=>send(up,t,{a,v,h:hold(guest,a)}),()=>{const m=tap(guest);presses++;if(m)send(up,t,{e:m.v,d:m.d})
      // Not needed: somebody else has blocked the shot for him already.
      else if(Math.abs(two.plan)<POOR*.8&&!guest.duel.block)lost++})
    if(guest.duel?.done>=0&&guest.duel!==seen){seen=guest.duel;scenes++;if(ends.get(seen.id)!==[seen.win,seen.move,seen.out].join())differ++}
    const now=[guest.b,...guest.players].map(p=>[p.x,p.z]);assert.ok(now.flat().every(Number.isFinite))
    // In the first moments of a scene everybody hurries to his place in it.
    if(last&&guest.phase==='play'&&phase==='play'&&!(guest.duel?.t<.45))now.forEach(([x,z],n)=>{const d=Math.hypot(x-last[n][0],z-last[n][1]);if(d>(n?MAN:BALL))jumps.push([n?'player '+(n-1):'ball',d.toFixed(2),t.toFixed(2)].join(' '))})
    last=now;phase=guest.phase
  }
  assert.equal(host.phase,'end','the match ends');return {scenes,differ,presses,lost,jumps,points:host.points}
}
if(way){
  const sum={scenes:0,presses:0,jumps:[]}
  for(let n=0;n<count;n++){
    const r=play(way/1000);assert.equal(r.differ,0,'every scene ends the same way on both screens');assert.equal(r.lost,0,'every press of his counts')
    assert.ok(r.scenes>12,r.scenes+' scenes');sum.scenes+=r.scenes;sum.presses+=r.presses;sum.jumps.push(...r.jumps)
  }
  // A few pictures of hundreds of thousands, and only on the poor one.
  assert.ok(sum.jumps.length<=(way>100?6*count:0),'jumps: '+sum.jumps.slice(0,8).join(', '))
  console.log('Online with '+way+' ms each way: '+sum.scenes+' scenes the same on both screens, '+sum.presses+' presses, '+sum.jumps.length+' jumps passed.')
}else{
  const codes=await Promise.all([20,60,130].map(w=>new Promise(done=>spawn(process.execPath,[fileURLToPath(import.meta.url),w,2],{stdio:'inherit'}).on('close',done))))
  process.exitCode=codes.some(Boolean)?1:0
}
