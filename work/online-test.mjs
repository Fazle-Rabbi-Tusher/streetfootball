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
  // The one he steers is measured, so nobody else goes in on him, and control does not pass by itself to a man who is nearer to the ball.
  await host.evaluate(()=>{Object.assign(checkGame.game,{nerve:[99,99],switchWait:[99,99]})})
  // Equal devices: the player who made the room hosts. The two browsers then connect to each other.
  for(const p of [host,guest])await p.waitForFunction(()=>checkGame.net.direct,null,LONG)
  // The guest (red, attacking left) kicks off second, so the host starts. Host passes, guest runs.
  await host.bringToFront()
  await host.keyboard.down('ArrowRight');await host.waitForTimeout(900);await host.keyboard.up('ArrowRight')
  await guest.bringToFront()
  const before=await guest.evaluate(()=>({i:checkGame.game.user.i,x:checkGame.game.user.x,ball:checkGame.game.b.x,time:checkGame.game.time}))
  await guest.keyboard.down('ArrowLeft');await guest.waitForFunction(t=>checkGame.game.time<t-1.2,before.time,LONG);await guest.keyboard.up('ArrowLeft')
  await guest.waitForTimeout(300)
  const after=await guest.evaluate(i=>({x:checkGame.game.players[i].x,ball:checkGame.game.b.x,time:checkGame.game.time,phase:checkGame.game.phase,ping:document.querySelector('#ping').textContent}),before.i),ran=after.x
  const look=()=>host.evaluate(i=>({x:checkGame.game.players[i].x,k2:checkGame.net.k2,time:checkGame.game.time}),before.i)
  // He stands still by now. On a busy computer the news that he has stopped takes longer.
  let onHost=await look();for(let i=0;i<40&&Math.abs(onHost.x-after.x)>=1.5;i++){await guest.waitForTimeout(250);after.x=await guest.evaluate(i=>checkGame.game.players[i].x,before.i);onHost=await look()}
  console.log({before,after,onHost})
  assert.ok(after.time<before.time,'guest clock follows the host')
  assert.ok(ran<before.x-1,'guest player moved left on the guest screen');await host.evaluate(()=>{checkGame.game.switchWait=[1,1]})
  assert.ok(Math.abs(onHost.x-after.x)<1.5,'host and guest agree on the position')
  assert.match(after.ping,/^Direct/)
  // The guest sees the pitch the same way round as the host:
  // the guest's own player and the ball are in the picture, and left on the pitch is left on the screen.
  const picture=await guest.evaluate(()=>{const {view:v,game:g}=checkGame,u=g.user,at=(x,y,z)=>v.project(x,y,z).map((n,i)=>n/(i?innerHeight:innerWidth));return {ball:at(g.b.x,g.b.y,g.b.z),me:at(u.x,1,u.z),left:at(u.x-1,1,u.z)}})
  for(const k of ['ball','me'])assert.ok(picture[k].every(n=>n>.03&&n<.97),'the guest sees the '+k+' '+picture[k])
  assert.ok(picture.left[0]<picture.me[0]-.02)
  await guest.screenshot({path:'snapshots/online-guest.jpg',type:'jpeg',quality:80})
  await host.bringToFront();await host.screenshot({path:'snapshots/online-host.jpg',type:'jpeg',quality:80})
  // Only the two of them, and the ball at the feet of one. who: 0 the host's man, 1 the guest's. gap: how far the other one is from him, on the side of the goal
  // he attacks; below zero: behind him.
  const pair=(who,x,gap)=>host.evaluate(([who,x,gap])=>{
    const g=checkGame.game,u=g.players[0],p=g.players[g.n],w=who?p:u,o=who?u:p;g.restart(who);Object.assign(g,{phase:'play',nerve:[99,99],opening:false,steady:true,switchWait:[99,99]});g.users=[u,p];for(const q of g.players)if(!q.gk&&q!==u&&q!==p)Object.assign(q,{x:q.dir*-14,stun:60});for(const k of [0,1])Object.assign(g.keeper(k),{z:4,stun:60})
    Object.assign(w,{x,z:1,vx:0,vz:0,fx:w.dir,fz:0,angle:w.dir*Math.PI/2,safe:0,stun:0,held:9});Object.assign(o,{x:x+w.dir*gap,z:1,vx:0,vz:0,stun:0,safe:0});Object.assign(g.b,{x:x+w.dir*.45,z:1,y:.137,vx:0,vy:0,vz:0,shot:false,last:w});g.owner=g.hit=w
  },[who,x,gap])
  // The guest has heard of it: he has the ball, or he has not.
  const heard=mine=>guest.waitForFunction(mine=>{const g=checkGame.game;return g.phase==='play'&&g.owner&&g.user===g.players[g.n]&&(g.owner===g.user)===mine&&!g.trick&&!g.strike},mine,LONG)
  // What both of them see from now on: slides, street moves and shots, and everything that is said about them. Painted: whether the bar was on the screen, the ring round
  // the ball, and a "!" over a head.
  for(const p of [host,guest])await p.evaluate(()=>{window.seen={slid:false,moves:[],shots:[],grade:'',bar:false,ring:false,sign:false,words:[]};const v=checkGame.view,draw=v.draw;v.draw=function(...a){const g=checkGame.game;if(g&&window.seen){if(g.players[g.n].slide>0)seen.slid=true;const t=g.trick,k=g.strike;if(t&&!seen.moves.some(m=>m[0]===t.id))seen.moves.push([t.id,t.move,t.a,t.d,t.win,t.tier,!!t.prime]);if(v.hoop.mesh.visible)seen.ring=true;if(checkGame.liveHud.bang)seen.sign=true;if(k&&!seen.shots.some(m=>m[0]===k.id))seen.shots.push([k.id,k.style,k.p,k.foot]);if(g.b.shot)seen.grade=g.b.grade;if(checkGame.liveHud.shot)seen.bar=true;for(const w of checkGame.liveHud.words)if(!seen.words.includes(w.text))seen.words.push(w.text)}return draw.apply(this,a)}})
  const fresh=()=>Promise.all([host,guest].map(p=>p.evaluate(()=>{window.seen={slid:false,moves:[],shots:[],grade:'',bar:false,ring:false,sign:false,words:[]}}))),told=()=>Promise.all([host,guest].map(p=>p.evaluate(()=>window.seen))),his=side=>guest.waitForFunction(side=>checkGame.game.owner?.team===side,side,LONG)
  // Somebody presses the key of Skill in the very picture in which it says that it is time. Then both have the same move.
  const press=(p,key,what)=>p.waitForFunction(([code,what])=>{const g=checkGame.game;if(g.chance(g.user)!==what)return false;for(const e of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(e,{code}));return true},[key,what],{...LONG,polling:'raf'})
  const perfect=async win=>{for(const p of [host,guest])await p.waitForFunction(()=>seen.moves.length,null,LONG);const both=await told();assert.deepEqual(both[1].moves,both[0].moves,'both see the same move');const [,,,,won,tier,prime]=both[0].moves[0];assert.ok(won===win&&tier===3&&prime,'a perfect one: '+both[0].moves[0]);for(const p of [host,guest])await p.waitForFunction(()=>!checkGame.game.trick,null,LONG);assert.ok(await host.evaluate(()=>checkGame.game.owner===checkGame.game.players[checkGame.game.n]),'and he has the ball');return both}
  // The guest slides in with F, from too far away for the ring, and has the ball, and both screens show him go down.
  await pair(0,0,3.4);await heard(false);await fresh();await guest.bringToFront();await guest.keyboard.press('f');await host.waitForFunction(()=>checkGame.game.owner===checkGame.game.players[checkGame.game.n],null,LONG);await his(1);let both=await told();assert.ok(both[0].slid&&both[1].slid,'both see the slide')
  // Near the ball the ring closes, on his screen alone. Skill in the gold is a perfect tackle, though the host hears of it a little later.
  await pair(0,0,1.9);await heard(false);await fresh();await press(guest,'KeyF','steal');both=await perfect(1);assert.ok(both[1].ring&&!both[0].ring&&!both[0].sign&&!both[1].sign,'only he sees his ring')
  // The host holds S and runs at him: a "!" over his head, on the guest's screen alone. Skill in the gold gets the guest past him.
  await pair(1,4,3.4);await heard(true);await fresh();await host.keyboard.down('s');await press(guest,'KeyD','skill');both=await perfect(0);await host.keyboard.up('s');assert.ok(both[1].sign&&!both[0].sign,'only he sees the sign');assert.ok(!both[1].ring,'the ring of the host is not his')
  // He holds S and runs at the ball by himself until he has it. No bar for that.
  await pair(0,-3,3);await heard(false);await fresh();await guest.keyboard.down('s');await his(1);await guest.waitForTimeout(300);await guest.keyboard.up('s');both=await told();assert.ok(!both[0].bar&&!both[1].bar,'winning the ball is not a shot')
  // His shot: he holds S and lets go in the gold of his own bar. It is perfect for the host as well, it goes in, and the host has seen neither his bar nor a word about it.
  await pair(1,-9.5,-9);await heard(true);await guest.waitForFunction(()=>!checkGame.liveHud.words.length,null,LONG);await fresh();await guest.keyboard.down('s');await guest.evaluate(()=>new Promise(done=>{const look=()=>{const g=checkGame.game,w=g.down[g.side];if(!w||w.c>=(w.gold[0]+w.gold[1])/2-.02){dispatchEvent(new KeyboardEvent('keyup',{code:'KeyS'}));done()}else requestAnimationFrame(look)};look()}));await guest.keyboard.up('s')
  await Promise.all([host,guest].map(p=>p.waitForFunction(()=>checkGame.game.phase==='goal',null,LONG)));both=await told();assert.equal(both[0].grade,'perfect','what his bar said counts');assert.equal(both[1].grade,'perfect');assert.deepEqual(both[1].shots,both[0].shots,'both see the same shot');assert.equal(both[0].shots.length,1)
  assert.ok(both[1].bar&&both[1].words.length===1,'he sees his bar and a word: '+both[1].words);assert.ok(!both[0].bar&&!both[0].words.length,'the host sees nothing of it: '+both[0].words)
  // Somebody stands in his way: a street move, the same one on both screens, and only he reads its name.
  await pair(1,4,1.6);await heard(true);await fresh();for(const p of [host,guest])await p.evaluate(()=>{window.name='';const pop=document.querySelector('#pop');new MutationObserver(()=>{if(!pop.hidden)window.name=pop.textContent}).observe(pop,{attributes:true,childList:true,characterData:true,subtree:true})})
  await guest.keyboard.press('d');for(const p of [host,guest])await p.waitForFunction(()=>seen.moves.length,null,LONG);await guest.waitForFunction(()=>window.name,null,LONG);both=await told();assert.deepEqual(both[1].moves,both[0].moves,'both see the same move');assert.ok(!both[0].sign&&!both[1].sign,'nobody goes in')
  assert.equal(await guest.evaluate(()=>window.name),await guest.evaluate(()=>checkGame.skills.SKILLS.get(seen.moves[0][1]).name[0]+'!'));assert.equal(await host.evaluate(()=>window.name),'');for(const p of [host,guest])await p.waitForFunction(()=>!checkGame.game.trick,null,LONG);assert.ok(await host.evaluate(()=>checkGame.game.owner===checkGame.game.players[checkGame.game.n]),'and he keeps the ball')
  // A draw goes on until the next goal, and both read it.
  await pair(1,4,-9);await host.evaluate(()=>{const g=checkGame.game;g.points=[2,2];g.time=.3});for(const p of [host,guest])await p.waitForFunction(()=>checkGame.game.golden&&!document.querySelector('#announce').hidden&&/next goal/i.test(document.querySelector('#announce').textContent),null,LONG)
  await host.evaluate(()=>{const g=checkGame.game;g.golden=false;g.time=150;g.points=[0,0]})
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
  await guest.waitForFunction(()=>checkGame.game.since>.7&&!document.querySelector('#celebrate').hidden,null,LONG);await guest.keyboard.press('4');await Promise.all([party(host,five[3]),party(guest,five[3])])
  await guest.waitForTimeout(500);await guest.screenshot({path:'snapshots/online-celebrate.jpg',type:'jpeg',quality:80})
  await host.waitForFunction(()=>checkGame.game.phase!=='goal',null,LONG)
  await guest.waitForFunction(()=>checkGame.game.phase!=='goal'&&checkGame.game.players.every(p=>!p.cel),null,LONG)
  // The guest's lob: one press, and it is on its way on the host.
  await host.evaluate(()=>{const g=checkGame.game;g.restart(1);for(const p of g.team(0))p.stun=20})
  await guest.waitForFunction(()=>checkGame.game.owner===checkGame.game.user,null,LONG);const lobs=await host.evaluate(()=>checkGame.game.lobs[1])
  await guest.keyboard.press('q');await host.waitForFunction(n=>checkGame.game.lobs[1]===n+1,lobs,LONG);await guest.waitForFunction(()=>checkGame.game.b.y>1,null,LONG)
  await host.evaluate(()=>checkGame.game.restart(1));await guest.waitForTimeout(300)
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
  // The page itself presses the key and looks after five pictures. Before a quarter of a second is over the host cannot have answered;
  // a computer too busy to draw five pictures in that time gets another try.
  let start,quick;for(let t=0;t<8;t++){
    start=await where()
    quick=await g2.evaluate(()=>new Promise(done=>{const t=performance.now();let n=0;dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowLeft'}));const look=()=>{const g=checkGame.game,ms=performance.now()-t;if(++n<5||ms<130)requestAnimationFrame(look);else done({x:g.user.x,i:g.user.i,free:g.net.free,ms})};requestAnimationFrame(look)}))
    if(quick.ms<250&&quick.i===start.i&&quick.free)break
    await g2.evaluate(()=>dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowLeft'})));await g2.waitForTimeout(700)
  }
  await g2.keyboard.down('ArrowLeft');await g2.waitForTimeout(1000);await g2.keyboard.up('ArrowLeft');await g2.waitForTimeout(900)
  // He stands still now. On a busy computer the news of where takes longer.
  let rest,seen,looks=0;do{if(looks)await g2.waitForTimeout(250);rest=await where();seen=await h2.evaluate(i=>checkGame.game.players[i].x,rest.i)}while(Math.abs(seen-rest.x)>=.6&&++looks<40)
  const link=await g2.evaluate(()=>({direct:checkGame.net.direct,rtt:checkGame.net.rtt,ping:document.querySelector('#ping').textContent}))
  console.log({start,quick,rest,seen,looks,link})
  assert.equal(link.direct,false);assert.match(link.ping,/^Via server/)
  assert.ok(link.rtt>2*LAG-40,'the delay is measured: '+link.rtt)
  // The round trip is 300 ms, so without prediction he could not have moved yet.
  if(start.i===quick.i&&quick.free&&quick.ms<250)assert.ok(quick.x<start.x-.12,'guest player answers at once: '+(start.x-quick.x))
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
