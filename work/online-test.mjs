// Two browsers play each other through the room server. The test starts its own servers:
// a normal one, and one that delays every message to stand in for a distant server.
// Set SERVER=default to use the address built into the game for the first match instead.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const LAG=150
const LONG={timeout:40000} // what has to come may take this long on a busy computer
const servers=[[8797,0],[8798,LAG]].map(([port,lag])=>spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:port,LAG_MS:lag},stdio:'ignore'}))
await new Promise(r=>setTimeout(r,1200))
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function make(query,phone=false,before=null){
  const context=await browser.newContext(phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:960,height:540}})
  const page=await context.newPage()
  page.on('pageerror',e=>console.error('PAGE ERROR',e.message))
  await page.goto(new URL('test.html'+query,import.meta.url).href)
  if(before)await before(page)
  await page.click('#online')
  assert.equal(await page.locator('#server').count(),0,'no server address field')
  return page
}
// One player makes a room, the other joins it, and both wait for the match to load.
async function meet(maker,joiner){
  await maker.click('#makeRoom')
  await maker.waitForFunction(()=>/Room code: [A-Z]{4}/.test(document.querySelector('#netStatus').textContent))
  const code=(await maker.textContent('#netStatus')).match(/Room code: ([A-Z]{4})/)[1]
  await joiner.fill('#code',code.toLowerCase());await joiner.click('#join')
  for(const p of [maker,joiner])await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,LONG)
}
try{
  // ---- 1. A match on a nearby server: roles, direct link, sync, shared pause, disconnect.
  const near=process.env.SERVER==='default'?'':'?server='+(process.env.SERVER||'localhost:8797')
  const host=await make(near),guest=await make(near)
  await meet(host,guest)
  assert.equal(await guest.evaluate(()=>checkGame.game.mirror&&checkGame.game.side),1)
  // The names are dealt at random by the host, and the guest shows the same ones.
  const called=p=>p.evaluate(()=>checkGame.game.players.map(q=>q.name).join())
  assert.equal(await called(guest),await called(host),'both screens show the same names')
  // Duels are on. The steps up to the duel below look at everything else, without scenes in between.
  assert.equal(await host.evaluate(()=>checkGame.game.duels),true);await host.evaluate(()=>{checkGame.game.duels=false})
  // Equal devices: the player who made the room hosts. The two browsers then connect to each other.
  for(const p of [host,guest])await p.waitForFunction(()=>checkGame.net.direct,null,LONG)
  // The guest (red, attacking left) kicks off second, so the host starts. Host passes, guest runs.
  await host.bringToFront()
  await host.keyboard.down('ArrowRight');await host.waitForTimeout(900);await host.keyboard.up('ArrowRight')
  await guest.bringToFront()
  // Control may pass to a nearer man meanwhile, so the one he starts with is followed.
  const before=await guest.evaluate(()=>({i:checkGame.game.user.i,x:checkGame.game.user.x,ball:checkGame.game.b.x,time:checkGame.game.time}))
  await guest.keyboard.down('ArrowLeft');await guest.waitForFunction(t=>checkGame.game.time<t-1.2,before.time,LONG);await guest.keyboard.up('ArrowLeft')
  await guest.waitForTimeout(300)
  const after=await guest.evaluate(i=>({x:checkGame.game.players[i].x,ball:checkGame.game.b.x,time:checkGame.game.time,phase:checkGame.game.phase,ping:document.querySelector('#ping').textContent}),before.i),ran=after.x
  const look=()=>host.evaluate(i=>({x:checkGame.game.players[i].x,k2:checkGame.net.k2,time:checkGame.game.time}),before.i)
  // He stands still by now. On a busy computer the news that he has stopped takes longer.
  let onHost=await look();for(let i=0;i<40&&Math.abs(onHost.x-after.x)>=1.5;i++){await guest.waitForTimeout(250);after.x=await guest.evaluate(i=>checkGame.game.players[i].x,before.i);onHost=await look()}
  console.log({before,after,onHost})
  assert.ok(after.time<before.time,'guest clock follows the host')
  assert.ok(ran<before.x-1,'guest player moved left on the guest screen')
  assert.ok(Math.abs(onHost.x-after.x)<1.5,'host and guest agree on the position')
  assert.match(after.ping,/^Direct/)
  await guest.keyboard.press('s')
  // The guest sees the pitch the same way round as the host:
  // the guest's own player and the ball are in the picture, and left on the pitch is left on the screen.
  const picture=await guest.evaluate(()=>{const {view:v,game:g}=checkGame,u=g.user,at=(x,y,z)=>v.project(x,y,z).map((n,i)=>n/(i?innerHeight:innerWidth));return {ball:at(g.b.x,g.b.y,g.b.z),me:at(u.x,1,u.z),left:at(u.x-1,1,u.z)}})
  for(const k of ['ball','me'])assert.ok(picture[k].every(n=>n>.03&&n<.97),'the guest sees the '+k+' '+picture[k])
  assert.ok(picture.left[0]<picture.me[0]-.02)
  await guest.screenshot({path:'snapshots/online-guest.jpg',type:'jpeg',quality:80})
  await host.bringToFront();await host.screenshot({path:'snapshots/online-host.jpg',type:'jpeg',quality:80})
  // The guest's slide tackle happens on the host and shows on both screens. The others stand still and he is three metres from the ball, so it cannot be his before he slides.
  await host.evaluate(()=>{const g=checkGame.game,u=g.users[0];g.owner=null;g.pending=null;g.air=null;g.phase='play';const o=g.users[1];for(const q of g.players)if(q!==u&&q!==o)q.stun=9;Object.assign(u,{x:0,z:0,stun:0});Object.assign(o,{x:3,z:0,slideWait:0,stun:0,kick:0});Object.assign(g.b,{x:u.x,z:u.z,y:.137,vx:0,vy:0,vz:0})})
  // The page in the background draws few pictures and could finish the slide between two looks, so each page notes it as it draws.
  for(const p of [host,guest])await p.evaluate(()=>{const v=checkGame.view,draw=v.draw;v.draw=function(...a){if(checkGame.game?.users[1]?.slide>0)window.slid=true;return draw.apply(this,a)}})
  await guest.bringToFront();await guest.waitForTimeout(250)
  await guest.keyboard.press('f')
  for(const p of [host,guest])await p.waitForFunction(()=>window.slid,null,LONG)
  await guest.waitForFunction(()=>checkGame.game.user.slide===0,null,LONG)
  // The guest scores and picks a celebration: both screens show it, and only the guest is offered the buttons. The five are the same ones on both sides.
  const party=(p,kind)=>p.waitForFunction(kind=>checkGame.game.players[checkGame.game.n].cel===kind,kind,LONG)
  await host.evaluate(()=>{const g=checkGame.game,p=g.players[g.n],goal=Math.abs(g.keeper(0).x)+.75;g.restart(0);g.phase='play';g.owner=null;Object.assign(g.keeper(0),{z:4,stun:9});Object.assign(p,{x:-8,z:2});g.hit=p;Object.assign(g.b,{x:1-goal,z:0,y:.137,vx:-16,vy:0,vz:0,last:p,shot:true})
    // The match waits while he chooses, however busy the computer is: a quarter of a second after the goal, when the guest has heard of it.
    const look=()=>{if(g.phase==='goal'&&g.since>.25)checkGame.manual=true;else requestAnimationFrame(look)};look()})
  await guest.waitForSelector('#celebrate',{state:'visible',...LONG});await host.waitForFunction(()=>checkGame.manual,null,LONG)
  assert.ok(await host.isHidden('#celebrate'),'the other side has no buttons')
  const [five,same]=await Promise.all([host,guest].map(p=>p.evaluate(()=>checkGame.party.keys)));assert.equal(five.length,5);assert.deepEqual(same,five)
  await guest.keyboard.press('2');await host.waitForFunction(k=>checkGame.game.party===k,five[1],LONG);await host.evaluate(()=>{checkGame.manual=false})
  await Promise.all([party(host,five[1]),party(guest,five[1])])
  // He may still change to another one. What an older or newer page asks for that this one does not know is passed over.
  await guest.evaluate(()=>{for(const c of ['twerk','siu','moonwalk'])checkGame.net.send({t:'a',a:'celebrate',c})})
  await guest.keyboard.press('4');await Promise.all([party(host,five[3]),party(guest,five[3])])
  await guest.waitForTimeout(500);await guest.screenshot({path:'snapshots/online-celebrate.jpg',type:'jpeg',quality:80})
  await host.waitForFunction(()=>checkGame.game.phase!=='goal',null,LONG)
  await guest.waitForFunction(()=>checkGame.game.phase!=='goal'&&checkGame.game.players.every(p=>!p.cel),null,LONG)
  // The guest's held lob: the charge shows on the guest and the release reaches the host.
  await host.evaluate(()=>{const g=checkGame.game;g.restart(1);for(const p of g.team(0))p.stun=20})
  await guest.waitForFunction(()=>checkGame.game.owner===checkGame.game.user,null,LONG)
  await guest.keyboard.down('q');await guest.waitForFunction(()=>checkGame.game.charging&&checkGame.game.ch[1].kind==='lob'&&checkGame.game.charge>.2,null,LONG);await guest.keyboard.up('q')
  await host.waitForFunction(()=>checkGame.game.lobs[1]===1,null,LONG)
  // The guest's perfect shot: his own meter runs at once on his own screen, the host counts the charge he saw, and "Perfect!" shows on both.
  // The word stays for a second only, so each page notes it when it appears.
  for(const p of [host,guest])await p.evaluate(()=>{const e=document.querySelector('#perfect');new MutationObserver(()=>{if(!e.hidden)window.flashed=e.textContent}).observe(e,{attributes:true,childList:true})})
  let perfect=false
  for(let i=0;i<8&&!perfect;i++){
    await host.evaluate(()=>{const g=checkGame.game,u=g.players[g.n],x=5.45-Math.abs(g.keeper(0).x);g.restart(1);g.phase='play';g.users[1]=u;for(const q of g.players)if(q!==u)q.stun=9;Object.assign(u,{x:x+.45,z:0});Object.assign(g.b,{x,z:0,vx:0,vy:0,vz:0});g.owner=u;window.perfects=0;g.eventWas??=g.event;g.event=(e,p)=>{if(e==='perfect')perfects++;g.eventWas(e,p)}})
    await guest.waitForFunction(()=>checkGame.game.owner===checkGame.game.user&&checkGame.game.phase==='play'&&Math.abs(checkGame.game.user.z)<.3,null,LONG);await guest.waitForTimeout(300)
    const r=await guest.evaluate(()=>new Promise(done=>{
      const c=checkGame.game.ch[1],key=t=>dispatchEvent(new KeyboardEvent(t,{code:'KeyS'}));key('keydown')
      const first=c.on,look=()=>{if(!c.on||c.v>c.hi){key('keyup');return done({first,ok:false})}if(c.v>=c.lo){key('keyup');return done({first,ok:true})}requestAnimationFrame(look)};look()
    }))
    assert.ok(r.first,'the meter starts with the press')
    if(r.ok){
      await guest.waitForFunction(()=>window.flashed==='Perfect!',null,LONG);await host.waitForFunction(()=>perfects===1,null,LONG)
      await host.waitForTimeout(300);assert.equal(await host.evaluate(()=>window.flashed??null),null,'the word over it is only for the one who hit it');perfect=true;await guest.screenshot({path:'snapshots/perfect-online-guest.jpg',type:'jpeg',quality:82})
    }else await guest.waitForTimeout(900)
  }
  assert.ok(perfect,'the guest hit a perfect shot')
  await host.evaluate(()=>checkGame.game.restart(1));await guest.waitForTimeout(300)
  // A duel: the host goes in on the guest. Each presses on his own screen, and both see the same verdict.
  await host.evaluate(()=>{
    const g=checkGame.game,u=g.players[0],p=g.players[g.n];g.restart(1);g.phase='play';g.truce=0;g.duels=true;g.users=[u,p];for(const q of g.players)if(q!==u&&q!==p)q.stun=9
    Object.assign(p,{x:0,z:0,vx:-3,vz:0,safe:0});Object.assign(g.b,{x:-.5,z:0,y:.137,vx:-3,vy:0,vz:0});g.owner=p;Object.assign(u,{x:-2,z:.3,vx:3,vz:0});g.engage('tackle',u,p)
  })
  // i: his part in the duel, late: how long after the perfect moment he presses.
  const fight=(p,i,late)=>p.evaluate(([i,late])=>new Promise((done,no)=>{
    let u=null,shown=null;const from=performance.now(),look=()=>{
      const d=checkGame.game.duel;u??=d
      if(u&&d===u&&u.err[i]===null&&u.t>=u.beat[i]+late)dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
      if(u&&u.done>=0)shown??={win:u.win,out:u.out,grade:u.grade.join(),err:u.err.map(v=>v===null?null:+v.toFixed(3)),flip:u.flip}
      if(shown&&d!==u)return done({...shown,speed:checkGame.game.speed});if(performance.now()-from>15000)return no(Error('no duel: '+JSON.stringify(u)))
      requestAnimationFrame(look)
    };look()
  }),[i,late])
  const [mine,his]=await Promise.all([fight(host,1,.12),fight(guest,0,0)]);console.log({mine,his})
  for(const k of ['win','out','grade','flip','speed'])assert.deepEqual(his[k],mine[k],'both see the same '+k)
  assert.ok(mine.err.every((v,i)=>v!==null&&Math.abs(v-his.err[i])<.02),'the host counts what the guest saw')
  assert.equal(mine.win,+(Math.abs(mine.err[0])>Math.abs(mine.err[1])));await host.evaluate(()=>{checkGame.game.duels=false;checkGame.game.restart(1)});await guest.waitForTimeout(300)
  // A pause by one player stops the match for both; only that player can resume early, and only twice.
  const state=p=>p.evaluate(()=>({dialog:checkGame.dialog,time:checkGame.game.time,left:checkGame.halt.left,note:document.querySelector('#haltNote')?.textContent||''}))
  for(const round of [1,2]){
    await host.keyboard.press('Escape')
    await guest.waitForFunction(()=>checkGame.dialog==='pause')
    const [h0,g0]=[await state(host),await state(guest)]
    await host.waitForTimeout(700)
    const [h1,g1]=[await state(host),await state(guest)]
    assert.equal(h1.time,h0.time,'host clock stopped');assert.equal(g1.time,g0.time,'guest clock stopped')
    assert.equal(h1.left,2-round);assert.match(h1.note,/You paused/);assert.match(g1.note,/opponent paused/)
    await guest.bringToFront();await guest.keyboard.press('Escape');await guest.waitForTimeout(150)
    assert.equal((await state(guest)).dialog,'pause','the other player cannot resume')
    if(round===1)await guest.screenshot({path:'snapshots/online-paused.jpg',type:'jpeg',quality:80})
    await host.bringToFront();await host.click('#okay')
    await guest.waitForFunction(()=>checkGame.dialog==='')
    // The clock itself can be stopped by a goal restart, so check the pause has lifted on both sides.
    for(const p of [host,guest])assert.equal(await p.evaluate(()=>checkGame.halt.until),0,'match running again')
  }
  await host.keyboard.press('Escape');await host.waitForTimeout(500)
  const third=await state(host)
  assert.match(third.note,/used both/);assert.equal((await state(guest)).dialog,'','a third pause does not stop the match')
  await host.keyboard.press('Escape')
  // Leaving ends the match for the other player too.
  await guest.context().close()
  await host.waitForFunction(()=>checkGame.dialog==='gone',null,LONG)
  await host.context().close()
  console.log('Online room, direct link, sync, guest control, shared pause and disconnect passed.')

  // ---- 2. A distant server and no direct link: the guest's own player still answers at once.
  const far='?server=localhost:8798&direct=0'
  const h2=await make(far),g2=await make(far)
  await meet(h2,g2)
  await h2.bringToFront()
  await h2.keyboard.down('ArrowRight');await h2.waitForTimeout(700);await h2.keyboard.up('ArrowRight')
  await g2.bringToFront();await g2.waitForFunction(()=>checkGame.game.net,null,LONG);await g2.waitForTimeout(600)
  const where=()=>g2.evaluate(()=>({x:checkGame.game.user.x,i:checkGame.game.user.i,free:checkGame.game.net.free,phase:checkGame.game.phase}))
  const start=await where()
  await g2.keyboard.down('ArrowLeft');await g2.waitForTimeout(130)
  const quick=await where()
  await g2.waitForTimeout(1000);await g2.keyboard.up('ArrowLeft');await g2.waitForTimeout(900)
  // He stands still now. On a busy computer the news of where takes longer.
  let rest,seen,looks=0;do{if(looks)await g2.waitForTimeout(250);rest=await where();seen=await h2.evaluate(i=>checkGame.game.players[i].x,rest.i)}while(Math.abs(seen-rest.x)>=.6&&++looks<40)
  const link=await g2.evaluate(()=>({direct:checkGame.net.direct,rtt:checkGame.net.rtt,ping:document.querySelector('#ping').textContent}))
  console.log({start,quick,rest,seen,looks,link})
  assert.equal(link.direct,false);assert.match(link.ping,/^Via server/)
  assert.ok(link.rtt>2*LAG-40,'the delay is measured: '+link.rtt)
  // The round trip is 300 ms, so without prediction he could not have moved within 130 ms.
  if(start.i===quick.i&&quick.free)assert.ok(quick.x<start.x-.12,'guest player answers at once: '+(start.x-quick.x))
  assert.ok(Math.abs(seen-rest.x)<.6,'the estimate settles on the host position: '+(seen-rest.x))
  await h2.context().close();await g2.context().close()
  console.log('Guest prediction on a slow link passed.')

  // ---- 3. A phone makes the room and a computer joins: the computer hosts, with the phone's settings.
  const phone=await make('?server=localhost:8797',true,async p=>{await p.tap('#settings');await p.tap('[data-opt="minutes"][data-val="5"]');await p.tap('#okay')}),pc=await make('?server=localhost:8797')
  await meet(phone,pc)
  const role=p=>p.evaluate(()=>({role:checkGame.net.role,mirror:!!checkGame.game.mirror,players:checkGame.game.players.length,minutes:Math.ceil(checkGame.game.time/60)}))
  const roles=[await role(phone),await role(pc)]
  console.log(roles)
  assert.deepEqual(roles,[{role:'guest',mirror:true,players:8,minutes:5},{role:'host',mirror:false,players:8,minutes:5}])
  await phone.screenshot({path:'snapshots/online-phone.jpg',type:'jpeg',quality:80})
  console.log('Faster device hosts with the room maker\'s settings passed.')
  await phone.context().close();await pc.context().close()

  // ---- 4. Two different versions of the game do not play each other: both are told to reload the page.
  const newer=await make('?server=localhost:8797'),older=await make('?server=localhost:8797',false,p=>p.evaluate(()=>{const send=WebSocket.prototype.send;WebSocket.prototype.send=function(d){return send.call(this,typeof d==='string'?d.replace(/"moves":\d+/,'"moves":1'):d)}}))
  await newer.click('#makeRoom');await newer.waitForFunction(()=>/Room code: [A-Z]{4}/.test(document.querySelector('#netStatus').textContent));await older.fill('#code',(await newer.textContent('#netStatus')).match(/Room code: ([A-Z]{4})/)[1]);await older.click('#join')
  await newer.waitForFunction(()=>/different versions/.test(document.querySelector('#netStatus').textContent),null,LONG);assert.equal(await newer.evaluate(()=>checkGame.game??null),null)
  console.log('Different versions passed.')
}finally{
  await browser.close()
  for(const s of servers)s.kill()
}
