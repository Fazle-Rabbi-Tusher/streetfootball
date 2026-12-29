// Goal celebrations and the held lob in the browser, on a computer, with a gamepad and on phones.
// Build the page first: node build.mjs --test --out=test-b.html
// It is long. In parts: node celebrate-test.mjs all14|pc|phones
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const url=new URL('test-b.html',import.meta.url).href,errors=[],runs=part=>!process.argv[2]||process.argv[2]===part
const watch=page=>page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)})
// On a busy computer the match runs slower than the clock on the wall. So the test waits for the thing itself, for LONG at the most.
const LONG={timeout:40000}
const ready=page=>page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,LONG)
// How long a celebration lasts is a matter of verify.mjs: here the rest of it is left out.
const kickoff=async page=>{await page.evaluate(()=>{const g=checkGame.game;if(g.phase==='goal')g.delay=Math.min(g.delay,.1)});await page.waitForFunction(()=>checkGame.game.phase==='ready',null,LONG)}
const cheering=(page,seconds)=>page.waitForFunction(s=>checkGame.game.players[0].celT>s,seconds,LONG)
const charged=(page,much)=>page.waitForFunction(v=>checkGame.game.ch[0].on&&checkGame.game.charge>=v,much,LONG)
// Who it is meant for is noted in the same picture: on a slow computer the ball would be with him before the test has asked.
const lobbed=(page,n)=>page.waitForFunction(n=>{const g=checkGame.game;if(g.lobs[0]<n)return false;window.meant=g.receiver?.i;return true},n,LONG)
const shot=(page,name)=>page.screenshot({path:'snapshots/'+name+'.jpg',type:'jpeg',quality:85})
// Roll the ball into a goal: side 0 scores in the far one, side 1 in the other. One begins by itself after two seconds,
// so the match stands still as soon as the buttons show, and go() lets it run again.
const score=(page,side=0,at={x:9,z:2})=>page.evaluate(([side,at])=>{
  const g=checkGame.game,s=side?-1:1,p=g.players[side*g.n],goal=Math.abs(g.keeper(1).x)+.75
  g.restart(1-side);g.phase='play';g.owner=null
  for(const q of g.players)if(q!==p)Object.assign(q,{x:q.x*.5,stun:9})
  Object.assign(g.keeper(1-side),{x:s*(goal-.5),z:4})
  Object.assign(p,{x:at.x*s,z:at.z});g.hit=p
  Object.assign(g.b,{x:s*(goal-1),z:0,y:.137,vx:16*s,vy:0,vz:0,last:p,shot:true})
  const look=()=>{if(!document.querySelector('#celebrate').hidden)checkGame.manual=true;else if(g.phase!=='ready')requestAnimationFrame(look)};look()
},[side,at])
const inGoal=page=>page.waitForFunction(()=>checkGame.game.phase==='goal',null,LONG)
const open=page=>page.waitForSelector('#celebrate',{state:'visible',...LONG})
const go=page=>page.evaluate(()=>{checkGame.manual=false})
const state=page=>page.evaluate(()=>({cel:checkGame.game.players.filter(p=>p.cel).map(p=>[p.i,p.cel]),hidden:document.querySelector('#celebrate').hidden,phase:checkGame.game.phase,lit:[...document.querySelectorAll('#celebrate button')].findIndex(b=>b.classList.contains('on'))}))
const step=(page,n)=>page.evaluate(n=>checkGame.step(n),n)
// The words over his head within the next n pictures. A word stays for a second and a half by the clock on the wall, so every picture is looked at.
const says=(page,n)=>page.evaluate(n=>{const e=document.querySelector('#shout');for(let i=0;i<n;i++){checkGame.step(1);if(!e.hidden)return e.textContent}return ''},n)
// The five buttons must be on screen, apart from each other, clear of the score, the top buttons and the sign, big enough for a finger, and their names must fit on them.
async function layout(page,name,size,touch){
  // They grow into their places; the ones that move are not measured.
  await page.evaluate(()=>{for(const a of document.getAnimations())try{a.finish()}catch{}})
  const boxes=await page.evaluate(()=>['#score','#tools','#announce',...[1,2,3,4,5].map(n=>'#celebrate button:nth-child('+n+')')].map(s=>{
    const e=document.querySelector(s),r=e.getBoundingClientRect(),q=document.createRange();q.selectNodeContents(e.lastChild);const t=q.getBoundingClientRect()
    return {s,l:r.left,t:r.top,r:r.right,b:r.bottom,text:e.textContent,in:t.left>=r.left&&t.right<=r.right&&t.top>=r.top&&t.bottom<=r.bottom}
  })),round=(a,b)=>Math.hypot((a.l+a.r-b.l-b.r)/2,(a.t+a.b-b.t-b.b)/2)>=(a.r-a.l+b.r-b.l)/2-1
  for(const a of boxes.slice(3)){
    assert.ok(a.l>=0&&a.t>=0&&a.r<=size.width&&a.b<=size.height,name+': '+a.s+' is off screen '+JSON.stringify(a))
    assert.ok(a.in,name+': "'+a.text+'" does not fit on its button');if(touch)assert.ok(a.r-a.l>=60&&a.b-a.t>=60,name+': '+a.s+' is too small for a thumb')
    for(const b of boxes)if(a!==b)assert.ok(a.r<=b.l+.5||a.l>=b.r-.5||a.b<=b.t+.5||a.t>=b.b-.5||touch&&b.s[1]==='c'&&round(a,b),name+': '+a.s+' overlaps '+b.s)
  }
}
// Where the scorer is in the picture, in parts of its width and height, and how high he is; whether a button lies over his head or chest.
const seen=page=>page.evaluate(()=>{
  const v=checkGame.view,p=checkGame.game.scorer,r=v.actors[p.i].rig.p,at=(j,up=0)=>v.project(r[j*3],r[j*3+1]+up,r[j*3+2]),head=at(2,.2),chest=at(1),feet=[at(11),at(14)],low=Math.max(...feet.map(f=>f[1])),top=Math.min(head[1],...feet.map(f=>f[1]))
  const over=[...document.querySelectorAll('#celebrate button')].some(b=>{const q=b.getBoundingClientRect();return [head,chest].some(([x,y])=>x>q.left&&x<q.right&&y>q.top&&y<q.bottom)})
  return {x:chest[0]/innerWidth,y:chest[1]/innerHeight,high:(low-top)/innerHeight,over}
})
// Holding Lob: one near and one far team-mate in front of the player with the ball.
const lobbing=p=>p.evaluate(()=>{
  const g=checkGame.game,[u,a,b]=g.team(0);g.restart(0);g.phase='play'
  for(const q of g.team(1))Object.assign(q,{x:-12,z:q.role*2-2,stun:60})
  Object.assign(a,{x:4,z:.5});Object.assign(b,{x:11,z:-.5})
})
const after=p=>p.evaluate(()=>({i:window.meant,lobs:checkGame.game.lobs[0],shots:checkGame.game.stats[0].shots,on:checkGame.game.ch[0].on}))
try{
  // ---- Computer
  const size={width:1280,height:720},page=await browser.newPage({viewport:size});watch(page)
  await page.goto(url);await page.click('#play');await ready(page)
  await page.waitForTimeout(400);await shot(page,'kick-3')
  assert.ok(await page.isHidden('#celebrate'))
  if(runs('all14')){
  // Every one of the fourteen, with the keys: after each goal five others, and after three goals all of them.
  const had=new Set();let last=[]
  for(let goal=1;goal<=3;goal++){
    await score(page);await inGoal(page);await open(page);await page.evaluate(n=>{checkGame.game.points=[n,0];checkGame.party.keys=[];checkGame.step(1)},goal)
    const five=await page.evaluate(()=>checkGame.party.keys);assert.equal(five.length,5);assert.ok(!five.some(k=>last.includes(k)),'others than last time: '+five);last=five
    assert.deepEqual(await page.$$eval('#celebrate button kbd',l=>l.map(b=>b.textContent)),['1','2','3','4','5']);await layout(page,'computer',size);if(goal===1)await shot(page,'celebrate-choose')
    for(const [i,kind] of five.entries()){
      // One after the other in one goal: another one takes the place of the first, and its button is lit.
      await page.evaluate(()=>{checkGame.game.since=.6});await page.keyboard.press(String(i+1));await step(page,80)
      const s=await state(page);assert.deepEqual(s.cel,[[0,kind]]);assert.ok(!s.hidden&&s.phase==='goal');assert.equal(s.lit,i,'button '+(i+1)+' is lit')
      if(!had.has(kind)){had.add(kind);await shot(page,'celebrate-'+kind)}
      const p=await seen(page);assert.ok(p.x>.25&&p.x<.75&&p.y>.25&&p.y<.8&&!p.over,kind+' in the middle of the picture '+JSON.stringify(p));if(kind!=='boat'&&kind!=='flip')assert.ok(p.high>.25,kind+' is big enough '+p.high)
    }
    await go(page);await kickoff(page);const s=await state(page);assert.deepEqual(s.cel,[]);assert.ok(s.hidden)
  }
  assert.equal(had.size,14)
  console.log('All fourteen celebrations with the keys passed.')
  }
  if(!runs('pc'))await page.close();else{
  // The music of the snake dance while it lasts, and the words over his head.
  await score(page);await inGoal(page);await open(page)
  const snake=await page.evaluate(()=>{
    const g=checkGame.game,fx=checkGame.fx,l=[],tune=fx.tune,quiet=fx.quiet;fx.tune=function(k,...a){const n=l.push(k);tune.call(this,k,...a);l.length=n};fx.quiet=function(...a){l.push('quiet');return quiet.apply(this,a)}
    g.celebrate('snake',0);let word='';for(let i=0;i<50;i++){checkGame.step(1);const e=document.querySelector('#shout');if(!e.hidden)word=e.textContent}const on=l.join();g.since=.6;g.celebrate('heart',0);checkGame.step(20);fx.tune=tune;fx.quiet=quiet;return {word,on,off:l.join()}
  })
  assert.ok(snake.on.includes('been')&&!snake.on.endsWith('quiet'),'the pipe plays: '+snake.on);assert.ok(snake.off.endsWith('quiet'),'and stops with the dance: '+snake.off);assert.match(snake.word,/নাগিন|ফোঁস/)
  await go(page);await kickoff(page)
  // With the mouse. Then a goal against us, which offers nothing, and one after which nobody presses: one of the five begins by itself.
  await score(page);await inGoal(page);await open(page);let five=await page.evaluate(()=>checkGame.party.keys);await page.click('#celebrate button:nth-child(4)');await step(page,60)
  assert.deepEqual((await state(page)).cel,[[0,five[3]]]);await go(page);await kickoff(page)
  await score(page,1);await inGoal(page);await page.waitForTimeout(500)
  assert.ok((await state(page)).hidden,'no buttons for the other side');await page.keyboard.press('3')
  assert.ok(!(await state(page)).cel.some(([i])=>i<3))
  await score(page);await inGoal(page);await open(page);five=await page.evaluate(()=>checkGame.party.keys);await go(page)
  await page.waitForFunction(()=>checkGame.game.players[0].cel,null,LONG);assert.ok(five.includes((await state(page)).cel[0][1]),'by itself')
  await kickoff(page);await page.waitForTimeout(60)
  assert.ok((await state(page)).hidden,'gone at the kick-off')
  // ---- Holding Lob on the keyboard
  await lobbing(page);await page.keyboard.down('q');await charged(page,.45)
  assert.ok(await page.isVisible('#power'),'the power bar shows');assert.ok(await page.evaluate(()=>checkGame.game.ch[0].kind==='lob'&&checkGame.game.charge>.4&&!checkGame.game.pending))
  await shot(page,'lob-power');await charged(page,.8);await page.keyboard.up('q');await lobbed(page,1)
  let l=await after(page);assert.equal(l.lobs,1);assert.equal(l.i,2,'a long hold finds the far one')
  await lobbing(page);await page.evaluate(()=>{for(const t of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{code:'KeyQ'}))});await lobbed(page,2)
  l=await after(page);assert.equal(l.lobs,2);assert.equal(l.i,1,'a tap finds the near one');assert.equal(l.shots,0)
  // ---- Gamepad
  await page.evaluate(()=>{
    const pad=window.pad={connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});dispatchEvent(new Event('gamepadconnected'))
  })
  const hold=(n,on)=>page.evaluate(([n,on])=>{pad.buttons[n].pressed=on},[n,on])
  await lobbing(page);await hold(3,true);await charged(page,.1);await hold(3,false);await lobbed(page,3)
  assert.equal((await after(page)).lobs,3,'the gamepad lobs on release')
  // X, Y, B, LB and RB choose, and stand on the buttons.
  await score(page);await inGoal(page);await open(page);five=await page.evaluate(()=>{checkGame.step(1);return checkGame.party.keys})
  assert.deepEqual(await page.$$eval('#celebrate button kbd',l=>l.map(b=>b.textContent)),['X','Y','B','LB','RB'])
  for(const [i,n] of [[1,3],[4,5]]){await hold(n,true);await page.waitForFunction(k=>checkGame.game.party===k,five[i],LONG);await hold(n,false);await step(page,60);assert.deepEqual((await state(page)).cel,[[0,five[i]]],'button '+n+' on a gamepad')}
  await go(page)
  await page.close()
  console.log('Mouse, gamepad and music of the celebrations, and the held lob on a computer passed.')
  }
  if(runs('pc')){
  // ---- The 4 v 4 kick-off, for looking at. A team size saved by an earlier version changes nothing and is forgotten.
  const four=await browser.newPage({viewport:size});watch(four)
  await four.addInitScript(()=>{if(!localStorage['goli-prefs-1'])localStorage['goli-prefs-1']='{"size":5,"minutes":5}'})
  await four.goto(url);await four.click('#play');await ready(four);await four.waitForTimeout(400);await shot(four,'kick-4')
  assert.deepEqual(await four.evaluate(()=>[checkGame.game.players.length,Math.ceil(checkGame.game.time/60),JSON.parse(localStorage['goli-prefs-1']).size??null]),[8,5,null]);await four.close()
  }
  // ---- Phones
  if(runs('phones'))for(const [name,size] of [['land',{width:844,height:390}],['small',{width:667,height:375}],['port',{width:390,height:844}]]){
    const ctx=await browser.newContext({viewport:size,hasTouch:true,isMobile:true}),p=await ctx.newPage();watch(p)
    // The words can be turned off.
    if(name==='small')await p.addInitScript(()=>{localStorage['goli-prefs-1']='{"voice":0}'})
    await p.goto(url);await p.tap('#play');await ready(p);await p.waitForTimeout(400)
    if(name==='land')await shot(p,'kick-4-phone')
    for(const hand of [0,1]){
      await p.evaluate(h=>document.body.classList.toggle('lefty',h===1),hand)
      await score(p);await inGoal(p);await open(p);await layout(p,name+' hand '+hand,size,true)
      if(!hand)await shot(p,'celebrate-phone-'+name)
      const five=await p.evaluate(()=>checkGame.party.keys),n=hand?0:2;await p.tap('#celebrate button:nth-child('+(n+1)+')');await step(p,75)
      const s=await state(p);assert.deepEqual(s.cel,[[0,five[n]]]);assert.ok(!s.hidden&&s.lit===n)
      const at=await seen(p);assert.ok(!at.over&&at.x>.2&&at.x<.8,name+': he is not behind the buttons '+JSON.stringify(at));
      // On an upright phone the whole group has to fit into the narrow width, so each of them is smaller there. Who sits in a boat or is head over heels is not measured.
      if(five[n]!=='boat'&&five[n]!=='flip')assert.ok(at.high>(name==='port'?.18:.25),name+': '+five[n]+' is big enough '+at.high)
      if(!hand)await shot(p,'celebrate-phone-'+name+'-on')
      // Some of them are over sooner than others: the match must not go on yet.
      await p.evaluate(()=>{for(let i=0;i<100&&checkGame.game.delay>.3;i++)checkGame.step(1)});await p.waitForTimeout(1600);await p.evaluate(()=>{const g=checkGame.game;g.since=.6;if(!g.celebrate('six',0)){g.celebrate('heart',0);checkGame.step(40);g.since=.6;g.celebrate('six',0)}});const word=await says(p,150);assert.equal(!!word,name!=='small',name+': a word over him unless they are off "'+word+'"');await go(p)
      await kickoff(p)
    }
    if(name==='land'){
      await p.evaluate(()=>document.body.classList.remove('lefty'))
      // The Lob button fills while it is held, and lobs when it is let go.
      await lobbing(p);await p.waitForTimeout(80)
      const box=await p.locator('[data-key=lob]').boundingBox(),cdp=await ctx.newCDPSession(p)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]})
      await charged(p,.4)
      const fill=await p.evaluate(()=>['lob','shoot'].map(k=>+document.querySelector('[data-key='+k+']').style.getPropertyValue('--p')))
      assert.ok(fill[0]>.3&&fill[1]===0,'only the Lob button fills: '+fill);await shot(p,'lob-power-phone')
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await lobbed(p,1)
      assert.equal((await after(p)).lobs,1)
    }
    await ctx.close()
  }
  assert.deepEqual(errors,[])
  if(runs('phones'))console.log('Celebration buttons on three phone screens and the held lob on a phone passed.')
}finally{await browser.close()}
