// Goal celebrations and the held lob in the browser, on a computer, with a gamepad and on phones.
// Build the page first: node build.mjs --test --out=test-b.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const url=new URL('test-b.html',import.meta.url).href,errors=[]
const watch=page=>page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)})
// On a busy computer the match runs slower than the clock on the wall. So the test waits for the thing itself, for LONG at the most.
const LONG={timeout:40000}
const ready=page=>page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,LONG)
const kickoff=page=>page.waitForFunction(()=>checkGame.game.phase==='ready',null,LONG)
const cheering=(page,seconds)=>page.waitForFunction(s=>checkGame.game.players[0].celT>s,seconds,LONG)
const charged=(page,much)=>page.waitForFunction(v=>checkGame.game.ch[0].on&&checkGame.game.charge>=v,much,LONG)
const lobbed=(page,n)=>page.waitForFunction(n=>checkGame.game.lobs[0]>=n,n,LONG)
const shot=(page,name)=>page.screenshot({path:'snapshots/'+name+'.jpg',type:'jpeg',quality:85})
// Roll the ball into a goal: side 0 scores in the far one, side 1 in the other. The buttons are offered for less than two seconds,
// so the match stands still as soon as they show, and go() lets it run again.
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
const state=page=>page.evaluate(()=>({cel:checkGame.game.players.filter(p=>p.cel).map(p=>[p.i,p.cel]),hidden:document.querySelector('#celebrate').hidden,phase:checkGame.game.phase}))
// The buttons must be on screen, apart from each other and clear of the score and the top buttons.
async function layout(page,name,size){
  const boxes=await page.evaluate(()=>['#score','#tools','#announce',...[1,2,3].map(n=>'#celebrate button:nth-child('+n+')')].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {s,l:r.left,t:r.top,r:r.right,b:r.bottom}}))
  for(const a of boxes.slice(3)){
    assert.ok(a.l>=0&&a.t>=0&&a.r<=size.width&&a.b<=size.height,name+': '+a.s+' is off screen '+JSON.stringify(a))
    for(const b of boxes)if(a!==b)assert.ok(a.r<=b.l||a.l>=b.r||a.b<=b.t||a.t>=b.b,name+': '+a.s+' overlaps '+b.s)
  }
}
try{
  // ---- Computer
  const size={width:1280,height:720},page=await browser.newPage({viewport:size});watch(page)
  await page.goto(url);await page.click('#play');await ready(page)
  await page.waitForTimeout(400);await shot(page,'kick-3')
  assert.ok(await page.isHidden('#celebrate'))
  for(const [key,kind] of [['1','twerk'],['2','knee'],['3','siu']]){
    await score(page);await inGoal(page);await open(page)
    if(key==='1'){
      assert.deepEqual(await page.$$eval('#celebrate button',l=>l.map(b=>b.textContent)),['1Twerk','2Knee slide','3Siuu'])
      await layout(page,'computer',size);await shot(page,'celebrate-choose')
    }
    await page.keyboard.press(key)
    let s=await state(page)
    assert.deepEqual(s,{cel:[[0,kind]],hidden:true,phase:'goal'})
    await page.keyboard.press(key==='1'?'2':'1');assert.deepEqual((await state(page)).cel,[[0,kind]],'only one a goal');await go(page)
    // He stays in the middle of the picture.
    await cheering(page,kind==='siu'?1.1:.9);await shot(page,'celebrate-'+kind)
    const [x,y]=await page.evaluate(()=>{const p=checkGame.game.players[0];return checkGame.view.project(p.x,.8,p.z)})
    assert.ok(Math.abs(x-640)<170&&Math.abs(y-360)<170,kind+' in frame: '+x+','+y)
    await kickoff(page)
    s=await state(page);assert.deepEqual(s.cel,[]);assert.ok(s.hidden)
  }
  // With the mouse. Then a goal against us, which offers nothing, and one we let pass.
  await score(page);await inGoal(page);await open(page);await page.click('#celebrate button:nth-child(2)')
  assert.deepEqual(await state(page),{cel:[[0,'knee']],hidden:true,phase:'goal'});await go(page)
  await score(page,1);await inGoal(page);await page.waitForTimeout(500)
  assert.ok((await state(page)).hidden,'no buttons for the other side');await page.keyboard.press('3')
  assert.ok(!(await state(page)).cel.some(([i])=>i<3))
  await score(page);await inGoal(page);await open(page);await go(page)
  await kickoff(page);await page.waitForTimeout(60)
  assert.ok((await state(page)).hidden,'gone at the kick-off')
  // ---- Holding Lob on the keyboard
  const lobbing=p=>p.evaluate(()=>{
    const g=checkGame.game,[u,a,b]=g.team(0);g.restart(0);g.phase='play'
    for(const q of g.team(1))Object.assign(q,{x:-12,z:q.role*2-2,stun:60})
    Object.assign(a,{x:4,z:.5});Object.assign(b,{x:11,z:-.5})
  })
  const after=p=>p.evaluate(()=>({i:checkGame.game.receiver?.i,lobs:checkGame.game.lobs[0],shots:checkGame.game.stats[0].shots,on:checkGame.game.ch[0].on}))
  await lobbing(page);await page.keyboard.down('q');await charged(page,.45)
  assert.ok(await page.isVisible('#power'),'the power bar shows');assert.ok(await page.evaluate(()=>checkGame.game.ch[0].kind==='lob'&&checkGame.game.charge>.4&&!checkGame.game.pending))
  await shot(page,'lob-power');await charged(page,.8);await page.keyboard.up('q');await lobbed(page,1)
  let l=await after(page);assert.equal(l.lobs,1);assert.equal(l.i,2,'a long hold finds the far one')
  await lobbing(page);await page.keyboard.press('q');await lobbed(page,2)
  l=await after(page);assert.equal(l.lobs,2);assert.equal(l.i,1,'a tap finds the near one');assert.equal(l.shots,0)
  // ---- Gamepad
  await page.evaluate(()=>{
    const pad=window.pad={connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});dispatchEvent(new Event('gamepadconnected'))
  })
  const hold=(n,on)=>page.evaluate(([n,on])=>{pad.buttons[n].pressed=on},[n,on])
  await lobbing(page);await hold(3,true);await charged(page,.1);await hold(3,false);await lobbed(page,3)
  assert.equal((await after(page)).lobs,3,'the gamepad lobs on release')
  await score(page);await inGoal(page);await open(page);await hold(3,true);await page.waitForFunction(()=>checkGame.game.party,null,LONG);await hold(3,false)
  assert.deepEqual((await state(page)).cel,[[0,'knee']],'Y on a gamepad');await go(page)
  await page.close()
  console.log('Celebration buttons, keys, mouse and gamepad, and the held lob on a computer passed.')
  // ---- The 4 v 4 kick-off, for looking at. A team size saved by an earlier version changes nothing and is forgotten.
  const four=await browser.newPage({viewport:size});watch(four)
  await four.addInitScript(()=>{if(!localStorage['goli-prefs-1'])localStorage['goli-prefs-1']='{"size":5,"minutes":5}'})
  await four.goto(url);await four.click('#play');await ready(four);await four.waitForTimeout(400);await shot(four,'kick-4')
  assert.deepEqual(await four.evaluate(()=>[checkGame.game.players.length,Math.ceil(checkGame.game.time/60),JSON.parse(localStorage['goli-prefs-1']).size??null]),[8,5,null]);await four.close()
  // ---- Phones
  for(const [name,size] of [['land',{width:844,height:390}],['small',{width:667,height:375}],['port',{width:390,height:844}]]){
    const ctx=await browser.newContext({viewport:size,hasTouch:true,isMobile:true}),p=await ctx.newPage();watch(p)
    await p.goto(url);await p.tap('#play');await ready(p);await p.waitForTimeout(400)
    if(name==='land')await shot(p,'kick-4-phone')
    for(const hand of [0,1]){
      await p.evaluate(h=>document.body.classList.toggle('lefty',h===1),hand)
      await score(p);await inGoal(p);await open(p);await layout(p,name+' hand '+hand,size)
      if(!hand)await shot(p,'celebrate-phone-'+name)
      await p.tap('#celebrate button:nth-child('+(hand?1:3)+')')
      assert.deepEqual(await state(p),{cel:[[0,hand?'twerk':'siu']],hidden:true,phase:'goal'});await go(p)
      await cheering(p,.7)
      if(!hand)await shot(p,'celebrate-phone-'+name+'-siu')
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
  console.log('Celebration buttons on three phone screens and the held lob on a phone passed.')
}finally{await browser.close()}
