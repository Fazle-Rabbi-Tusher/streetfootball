// Whole online matches without a browser: two people, one of them on a copy that hears everything late and in uneven steps (see net.mjs). Nothing may jump on
// his screen, his shots are as good as his own bar says, every street move and every shot are the same on both, and so is the slow motion of a perfect one.
// node lag-test.mjs [one way in ms] [matches]    without anything: three connections at the same time, from a very good one to a poor one
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {Match} from './match.mjs'
import {encode,decode,tick,press,heard,predict,remember,settle,stick} from './net.mjs'
import {Person} from './simulate.mjs'
import {reel} from './slowmo.mjs'
const [way,count=1]=process.argv.slice(2).map(Number),wire=o=>JSON.parse(JSON.stringify(o)),dt=1/60
// How far something may get in one picture before it counts as a jump: a man, and the ball. On a poor connection his own man may catch up a little.
const MAN=.35,BALL=.8
function play(late){
  const make=on=>new Match(1,120,on,false,true),guest=make(()=>{}),one=new Person(0,.07),two=new Person(1,.07),moves=new Map(),shots=new Map(),jumps=[],bars={same:0,all:0,gone:0,wrong:[]},c={moves:0,shots:0,differ:0,shown:0,fired:0,dashes:0},films=[new Map(),new Map()],film=(n,r)=>{if(!r)return;const m=films[n].get(r.id);if(m)m.to=t;else films[n].set(r.id,{from:t,to:t})}
  // What the host makes of a shot of the guest, and what the guest's own bar said when he let go.
  let said=null;const host=make((e,p)=>{if(!['perfect','struck','late'].includes(e)||p.team!==1)return;c.fired++;if(said&&t-said.t<.7){bars.all++;if(said.g===host.b.grade)bars.same++;else bars.wrong.push(said.g+' became '+host.b.grade+' at '+t.toFixed(1))}said=null})
  guest.side=1;guest.mirror=true
  // Messages under way. Each takes a little longer or shorter than the one before; those that come out of order are sorted out as net.mjs does it. The buttons
  // travel on a line that keeps them in order.
  const down=[],up=[],trip=()=>late*(1+.25*Math.random()),send=(list,t,m)=>{list.push({at:t+trip(),...m});list.sort((a,b)=>a.at-b.at)};let sure=0
  let t=0,seq=0,ack=0,held=stick(0,0),latest=-1,last=null,phase='',gone=null,v=0,u=0
  host.action('pass',{x:0,z:1})
  // A button of the guest: what he sees of it at once, and what the host is told.
  const button=(a,v)=>{
    const w=guest.down[1],shoots=a==='strike'&&w&&w.c&&!w.used&&guest.owner===guest.user&&!guest.strike&&!guest.trick,m=press(guest,a,{x:v?.x||0,z:v?.z||0},late*2),g=shoots?w.said:''
    if(a==='dash')c.dashes++;sure=Math.max(sure,t+trip());send(up,t,{m:wire(m),g});up.at(-1).at=Math.max(up.at(-1).at,sure);up.sort((a,b)=>a.at-b.at)
  }
  for(let i=0;t<600&&host.phase!=='end';i++){
    t+=dt
    while(up[0]?.at<=t){const m=up.shift();if(m.k){if(m.q>ack){held=Object.assign(m.k,{rtt:late*2000});ack=m.q}}else{const k=heard(m.m);assert.ok(k);if(m.g){if(host.owner===host.users[1]&&host.owner&&!host.trick)said={g:m.g,t};else bars.gone++}host.action(m.m.a,k,1)}}
    // The host: two steps for a picture, and one of his in two goes out.
    const k=one.think(host,dt,(a,v)=>host.action(a,{x:v?.x||0,z:v?.z||0},0));host.update(dt/2,k,held);host.update(dt/2,k,held)
    film(0,reel(host));if(host.trick)moves.set(host.trick.id,[host.trick.move,host.trick.a,host.trick.d,host.trick.win].join());if(host.strike)shots.set(host.strike.id,[host.strike.style,host.strike.p].join())
    if(i%2===0)send(down,t,{s:wire(encode(host,[])),ack,n:i})
    // The guest.
    while(down[0]?.at<=t){const m=down.shift();if(m.n>latest){latest=m.n;decode(guest,m.s);settle(guest,m.ack)}}
    if(!guest.net)continue
    tick(guest,dt);predict(guest,dt*guest.speed,two.k,late*2);guest.inputs[1]=two.k;if(guest.phase==='play')guest.winding(dt*guest.speed)
    if(i%2===0){remember(guest,++seq);send(up,t,{k:{...two.k},q:seq})}
    two.think(guest,dt,button)
    film(1,reel(guest));if(guest.trick&&guest.trick.id!==v){c.moves++;const x=guest.trick;v=x.id;if(moves.get(x.id)!==[x.move,x.a,x.d,x.win].join())c.differ++}
    if(guest.strike&&guest.strike.id!==u){c.shots++;const x=guest.strike;u=x.id;if(shots.get(x.id)!==[x.style,x.p].join())c.differ++}
    const now=[guest.b,...guest.players].map(p=>[p.x,p.z]);assert.ok(now.flat().every(Number.isFinite))
    if(last&&guest.phase==='play'&&phase==='play')now.forEach(([x,z],n)=>{
      // A ball that has flown over the goal is suddenly in the goalkeeper's hands, and for a throw-in somebody may throw in another one. That is meant to be so.
      if(!n&&gone&&(!guest.gone||!gone.from&&guest.gone.from))return
      const d=Math.hypot(x-last[n][0],z-last[n][1]);if(d>(n?MAN:BALL))jumps.push([n?'player '+(n-1):'ball',d.toFixed(2),t.toFixed(2),guest.strike?'strike '+guest.strike.style:guest.trick?'move '+guest.trick.move:'',guest.user?.i].join(' '))})
    last=now;phase=guest.phase;gone=guest.gone
  }
  // How much later and how much longer or shorter a slow motion is for the guest. One that the end of the match cuts off does not count.
  const slow=[];for(const [id,h] of films[0]){const m=films[1].get(id);if(h.to<t-2)slow.push(m?[id,m.from-h.from,m.to-m.from-(h.to-h.from)]:[id,9,9])}
  assert.equal(host.phase,'end','the match ends');return {...c,bars,jumps,slow,points:host.points,seconds:t}
}
if(way){
  const sum={moves:0,shots:0,fired:0,dashes:0,same:0,all:0,gone:0,seconds:0,jumps:[],wrong:[],slow:[]}
  // A match in which the guest hardly gets to shoot says little: then there is another one.
  let n=0;for(;n<count||n<6*count&&(sum.all<2*count||sum.moves<8*count||sum.shots<4*count);n++){
    const r=play(way/1000);assert.equal(r.differ,0,'every move and every shot are the same on both screens')
    for(const k of ['moves','shots','fired','dashes','seconds'])sum[k]+=r[k];sum.same+=r.bars.same;sum.all+=r.bars.all;sum.gone+=r.bars.gone;sum.wrong.push(...r.bars.wrong);sum.jumps.push(...r.jumps);sum.slow.push(...r.slow)
  }
  assert.equal(sum.same,sum.all,'his shots are as good as his own bar said: '+sum.wrong.join(', '));assert.ok(sum.all>=2*count,sum.all+' shots');assert.ok(sum.moves>=8*count&&sum.shots>=4*count,[sum.moves,sum.shots].join())
  const odd=sum.slow.filter(([,later,longer])=>later<0||later>way*1.4/1000+.1||Math.abs(longer)>way*.4/1000+.12);assert.ok(sum.slow.length>=2*count,sum.slow.length+' in slow motion');assert.equal(odd.length,0,'the same slow motion on both screens: '+odd.map(([id,a,b])=>[id,a.toFixed(2),b.toFixed(2)].join(' ')).join(', '))
  // A few pictures of a hundred thousand, and only on the poor one.
  assert.ok(sum.jumps.length<=(way>100?6*n:way>40?2*n:0),'jumps: '+sum.jumps.slice(0,8).join(', '))
  console.log('Online with '+way+' ms each way: '+sum.moves+' street moves and '+sum.shots+' shots the same on both screens, '+sum.slow.length+' times slow motion together, '+sum.same+' of '+sum.all+' shots of the guest as good as his bar said, '+sum.jumps.length+' jumps passed.')
}else{
  const codes=await Promise.all([20,60,130].map(w=>new Promise(done=>spawn(process.execPath,[fileURLToPath(import.meta.url),w,2],{stdio:'inherit'}).on('close',done))))
  process.exitCode=codes.some(Boolean)?1:0
}
