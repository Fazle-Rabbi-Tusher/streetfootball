// Changing keys on a computer, what they do then, holding Shoot and winning the ball with the keyboard and with a thumb, slides, and the phone button layouts.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const url=new URL('test.html',import.meta.url).href
const errors=[]
const watch=page=>page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)})
// The person at the controls and an opponent, with nobody else near them: the ball is at the feet of one of the two. near: so far apart are they.
const scene=(page,{x=-4.4,mine=false,near=2.6}={})=>page.evaluate(([x,mine,near])=>{
  const g=checkGame.game,u=g.players[0],o=g.players[g.n],w=mine?u:o;Object.assign(g,{phase:'play',trick:null,strike:null,pending:null,air:null,receiver:null,lead:null,gone:null,opening:false,nerve:[99,99],steady:true,down:[null,null],switchWait:[99,99]});g.users[0]=u;g.owner=g.hit=g.b.last=w
  for(const p of g.players)if(p!==u&&p!==o&&!p.gk)Object.assign(p,{x:p.dir*-11,z:5,stun:30})
  Object.assign(u,{x,z:1,vx:0,vz:0,fx:1,fz:0,angle:Math.PI/2,slide:0,poke:0,wait:0,stun:0,bike:0,rue:0,next:null});Object.assign(o,{x:x+near,z:1,vx:0,vz:0,stun:0,safe:0,held:9,rethink:30});if(mine)Object.assign(o,{x:-12,stun:30})
  Object.assign(g.b,{x:mine?x+.45:o.x-.45,z:1,y:.137,vx:0,vy:0,vz:0,shot:false,free:0})
},[x,mine,near])
const LONG={timeout:20000}
try{
  // ---- Computer: change keys
  const ctx=await browser.newContext({viewport:{width:1280,height:720}})
  const page=await ctx.newPage();watch(page)
  await page.goto(url)
  const keyOf=(a,i=0)=>page.textContent(`#dialog .key[data-act="${a}"][data-slot="${i}"]`)
  await page.click('#how')
  assert.equal(await keyOf('pass'),'A');assert.equal(await keyOf('dash'),'Space');assert.equal(await keyOf('skill'),'D');assert.equal(await keyOf('skill',1),'F');assert.equal(await keyOf('through'),'W');assert.equal(await page.locator('#dialog .key').count(),22)
  await page.screenshot({path:'snapshots/keys.jpg',type:'jpeg',quality:80})
  // Pass moves to J. Esc while waiting cancels without closing the menu.
  await page.click('#dialog .key[data-act="pass"][data-slot="0"]')
  assert.equal(await keyOf('pass'),'Press a key')
  await page.screenshot({path:'snapshots/keys-wait.jpg',type:'jpeg',quality:80})
  await page.keyboard.press('Escape')
  assert.equal(await keyOf('pass'),'A');assert.equal(await page.evaluate(()=>checkGame.dialog),'controls')
  await page.click('#dialog .key[data-act="pass"][data-slot="0"]');await page.keyboard.press('j')
  assert.equal(await keyOf('pass'),'J')
  // A key that is already in use swaps with the one it replaces.
  await page.click('#dialog .key[data-act="shoot"][data-slot="0"]');await page.keyboard.press('j')
  assert.equal(await keyOf('shoot'),'J');assert.equal(await keyOf('pass'),'S')
  // WASD to move, and clear a second key.
  for(const [a,k] of [['up','w'],['left','a'],['down','s'],['right','d']]){await page.click(`#dialog .key[data-act="${a}"][data-slot="0"]`);await page.keyboard.press(k)}
  await page.click('#dialog .key[data-act="pass"][data-slot="1"]');await page.keyboard.press('Backspace')
  assert.equal(await keyOf('pass',1),'+')
  assert.equal(await keyOf('pass'),'↓','S went to moving down, so Pass took the down arrow')
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('goli-prefs-1')).keys)
  assert.deepEqual(saved.shoot,['KeyJ','']);assert.deepEqual(saved.right,['KeyD',''])
  // The keys survive a reload and drive the game.
  await page.reload()
  await page.click('#play');await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#help kbd')].map(k=>k.textContent).join('|')),'W A S D|Space|↓|J|→|Q|↑')
  await page.screenshot({path:'snapshots/keys-game.jpg',type:'jpeg',quality:80})
  // A shot with the real key: he holds J and lets go in the gold. Meanwhile the arrows move the mark, here with the keys chosen above.
  await scene(page,{x:7,mine:true});await page.evaluate(()=>{const g=checkGame.game;Object.assign(g.keeper(1),{z:6,stun:30});window.said=[];const say=g.event.bind(g);g.event=(e,p)=>{said.push(e);return say(e,p)}})
  // The match waits until both keys are down, and the page itself lets them go: on a busy computer that would come too late from here.
  await page.evaluate(()=>{checkGame.manual=true});await page.keyboard.down('j');await page.keyboard.down('s')
  const gold=await page.evaluate(()=>new Promise(done=>{
    const up=code=>dispatchEvent(new KeyboardEvent('keyup',{code}));let aimed=false,bar=false;checkGame.manual=false
    const look=()=>{const w=checkGame.game.down[0];if(!w)return done(null);if(!aimed&&w.z>.5){aimed=true;up('KeyS')}bar||=!!checkGame.liveHud.shot;if(w.c>=w.gold[0]+.02){up('KeyJ');done({at:w.c,gold:w.gold,aimed,bar})}else requestAnimationFrame(look)};look()
  }))
  await page.keyboard.up('s');await page.keyboard.up('j');assert.ok(gold,'the bar fills as long as the key is down');assert.ok(gold.bar,'the bar shows');assert.ok(gold.aimed,'the arrow moves the mark');await page.waitForFunction(()=>checkGame.game.phase==='goal',null,LONG);assert.ok(await page.evaluate(()=>said.includes('perfect')&&said.includes('shot')),'letting go in the gold is a perfect shot '+JSON.stringify(gold))
  await page.evaluate(()=>checkGame.game.restart(0))
  await scene(page,{x:-9,mine:true})
  const x0=await page.evaluate(()=>checkGame.game.user.x)
  await page.keyboard.down('d');await page.waitForTimeout(500);await page.keyboard.up('d')
  assert.ok(await page.evaluate(()=>checkGame.game.user.x)>x0+1,'D moves right')
  // ---- The camera: Live for a new player and, once, for a player from before Live existed. B goes through all four, and a choice made since is left alone.
  const camera=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('goli-prefs-1')).wide)
  assert.equal(await camera(),3,'a new player starts with Live')
  for(const want of [2,0,1,3]){await page.keyboard.press('b');assert.equal(await camera(),want)}
  for(const old of [0,1,2])for(const since of [0,1]){
    const c=await browser.newContext(),p=await c.newPage();watch(p)
    await p.addInitScript(v=>localStorage.setItem('goli-prefs-1',JSON.stringify(v)),since?{wide:old,cam:1,lang:'en'}:{wide:old,lang:'en'})
    await p.goto(url);await p.click('#settings')
    assert.equal(await p.textContent('[data-opt="wide"].on'),since?['Follow','Wide','Street'][old]:'Live',since?'a camera chosen since Live exists is kept':'a camera saved before Live existed moves to Live once')
    assert.deepEqual(await p.$$eval('[data-opt="wide"]',l=>l.map(b=>b.textContent)),['Live','Street','Follow','Wide'])
    await c.close()
  }
  // ---- Winning the ball: he holds the key of the shot and runs at it by himself. A slide is on the key of the skill, whose second key is still F. Watch the whole
  // slide: he stays on the pitch and on the screen, and does not jump.
  await scene(page,{near:3});await page.keyboard.down('j');await page.waitForFunction(()=>checkGame.game.owner===checkGame.game.user,null,LONG);await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>!!checkGame.liveHud.shot),false,'no shot by accident with the same press');await page.keyboard.up('j');assert.equal(await page.evaluate(()=>checkGame.game.stats[0].shots),1)
  await scene(page,{near:2.2});await page.evaluate(()=>{checkGame.manual=true});await page.keyboard.press('f');assert.ok(await page.evaluate(()=>{checkGame.manual=false;return checkGame.game.user.slide>0}),'F slides')
  const track=await page.evaluate(async()=>{
    const g=checkGame.game,v=checkGame.view,p=g.user,out={far:0,off:0,bad:0,frames:0};let px=p.x,pz=p.z,won=false
    while(p.slide>0){
      await new Promise(r=>requestAnimationFrame(r))
      const [sx,sy]=v.project(p.x,.5,p.z);out.frames++;out.far=Math.max(out.far,Math.hypot(p.x-px,p.z-pz));px=p.x;pz=p.z;won||=g.owner===p
      if(sx<0||sx>innerWidth||sy<0||sy>innerHeight)out.off++;if(!Number.isFinite(p.x+p.z))out.bad++
    }
    return {...out,won}
  })
  console.log('slide',track)
  assert.equal(track.off,0,'never off screen');assert.equal(track.bad,0);assert.ok(track.far<.7,'no jump between frames: '+track.far);assert.ok(track.won,'won the ball')
  await page.screenshot({path:'snapshots/slide-up.jpg',type:'jpeg',quality:85})
  // A dash with its key takes the ball along.
  await scene(page,{x:-9,mine:true});await page.keyboard.down('d');await page.keyboard.press(' ');assert.ok(await page.evaluate(()=>checkGame.game.user.burst>0),'Space dashes');await page.keyboard.up('d')
  // Default keys.
  await page.keyboard.press('Escape');await page.click('#instructions');await page.click('#resetKeys')
  assert.equal(await keyOf('pass'),'A');assert.equal(await keyOf('up'),'↑');assert.equal(await keyOf('dash'),'Space')
  await ctx.close()
  // Somebody who played before the dash came: keys that he never changed get what they have now, and the ones he chose stay his.
  {
    const c=await browser.newContext(),p=await c.newPage();watch(p);await p.addInitScript(()=>localStorage.setItem('goli-prefs-1',JSON.stringify({lang:'en',cam:1,keys:{up:['ArrowUp',''],down:['ArrowDown',''],left:['ArrowLeft',''],right:['ArrowRight',''],sprint:['ShiftLeft','ShiftRight'],pass:['KeyP',''],shoot:['KeyS','Space'],skill:['KeyD','KeyF'],lob:['KeyQ','KeyW'],camera:['KeyB','']}})))
    await p.goto(url);await p.click('#how');const key=(a,i=0)=>p.textContent(`#dialog .key[data-act="${a}"][data-slot="${i}"]`)
    assert.deepEqual([await key('dash'),await key('dash',1),await key('shoot'),await key('lob'),await key('through'),await key('pass')],['Space','L Shift','S','Q','W','P']);await c.close()
  }
  console.log('Changing keys, saving them, a perfect shot, winning the ball, a slide and a dash with them, default keys and the keys of an earlier version passed.')

  // ---- Phone: layouts
  for(const [name,size] of [['land',{width:844,height:390}],['small',{width:667,height:330}],['port',{width:390,height:844}]]){
    const c=await browser.newContext({viewport:size,hasTouch:true,isMobile:true})
    const p=await c.newPage();watch(p)
    await p.goto(url)
    await p.tap('#play');await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
    for(const lay of [0,1,2,3])for(const hand of [0,1])for(const pad of name==='land'?[1,0,2]:[1,2]){
      // Set the choice through the menu so the real code path runs.
      await p.tap('#pause');await p.tap('#layout')
      await p.tap(`[data-opt="lay"][data-val="${lay}"]`);await p.tap(`[data-opt="padSize"][data-val="${pad}"]`);await p.tap(`[data-opt="hand"][data-val="${hand}"]`)
      if(name!=='small'&&pad===1&&hand===0){await p.waitForTimeout(350);await p.screenshot({path:`snapshots/layout-menu-${name}-${lay}.jpg`,type:'jpeg',quality:80})}
      await p.tap('#okay');await p.tap('#okay')
      const boxes=await p.evaluate(()=>[...document.querySelectorAll('#mobile button')].filter(b=>getComputedStyle(b).display!=='none').map(b=>{const r=b.getBoundingClientRect();return {k:b.dataset.key,x:r.x+r.width/2,y:r.y+r.height/2,r:r.width/2,l:r.left,t:r.top,rt:r.right,b:r.bottom}}))
      assert.equal(boxes.length,lay===3?4:6)
      const tools=await p.evaluate(()=>{const r=document.querySelector('#tools').getBoundingClientRect();return {l:r.left,b:r.bottom}})
      for(const a of boxes){
        assert.ok(a.l>=0&&a.t>=0&&a.rt<=size.width&&a.b<=size.height,`${name} layout ${lay} hand ${hand} size ${pad}: ${a.k} is off screen`)
        assert.ok(hand===0?a.x>size.width/2:a.x<size.width/2,`${a.k} is on the wrong side`)
        assert.ok(a.t>tools.b||a.rt<tools.l,`${name} layout ${lay} hand ${hand} size ${pad}: ${a.k} is under the top buttons`)
        for(const b of boxes)if(a.k<b.k)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.r,`${name} layout ${lay} size ${pad}: ${a.k} and ${b.k} overlap`)
      }
      if(pad===1&&(hand===0||lay===1))await p.screenshot({path:`snapshots/layout-${name}-${lay}${hand?'-left':''}.jpg`,type:'jpeg',quality:80})
    }
    if(name==='land'){
      // Arc layout, left-handed: the stick area is on the right and steers the player.
      const before=await p.evaluate(()=>checkGame.game.user.x)
      await p.touchscreen.tap(700,300)
      const cdp=await c.newCDPSession(p)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:650,y:280}]})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:720,y:280}]})
      await p.waitForTimeout(500)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      assert.ok(await p.evaluate(()=>checkGame.game.user.x)>before+.8,'left-handed stick steers')
      // Back to the classic layout on the right. The words on the buttons say what they do now: without the ball Shoot is Press, and Skill is Tackle.
      await p.tap('#pause');await p.tap('#layout');await p.tap('[data-opt="lay"][data-val="0"]');await p.tap('[data-opt="hand"][data-val="0"]');await p.tap('#okay');await p.tap('#okay')
      const text=k=>p.textContent('[data-key='+k+']'),words=async l=>Object.fromEntries(await Promise.all(l.map(async k=>[k,await text(k)])))
      await scene(p,{x:-9,mine:true});await p.waitForTimeout(150);assert.deepEqual(await words(['pass','shoot','skill','lob','through','dash']),{pass:'Pass',shoot:'Shoot',skill:'Skill',lob:'Lob',through:'Through',dash:'Dash'})
      await scene(p);await p.waitForTimeout(150);assert.deepEqual(await words(['pass','shoot','skill','dash']),{pass:'Switch',shoot:'Press',skill:'Tackle',dash:'Dash'})
      // The match stands still until his thumb is there: the man with the ball comes nearer, and from near he would pick the ball off him instead.
      await scene(p,{near:2.2});await p.evaluate(()=>{checkGame.manual=true;window.said=[];const g=checkGame.game,say=g.event.bind(g);g.event=(e,q)=>{said.push(e);return say(e,q)}});await p.tap('[data-key=skill]');await p.waitForFunction(()=>said.includes('slide'),null,LONG);await p.evaluate(()=>{checkGame.manual=false})
      await p.waitForTimeout(300);await p.screenshot({path:'snapshots/slide-phone.jpg',type:'jpeg',quality:85})
      // A thumb on Shoot fills the bar, and letting go in the gold is a perfect shot.
      const at=await p.evaluate(()=>{const r=document.querySelector('[data-key=shoot]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})
      await scene(p,{x:7,mine:true});await p.evaluate(()=>{Object.assign(checkGame.game.keeper(1),{z:6,stun:30});said.length=0})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]});await p.waitForFunction(()=>{const w=checkGame.game.down[0];return w&&w.c>w.gold[0]},null,{...LONG,polling:'raf'});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await p.waitForFunction(()=>said.includes('shot'),null,LONG);assert.ok(await p.evaluate(()=>said.some(e=>e==='perfect'||e==='struck')),'the thumb shoots')
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('goli-prefs-1')).lay),0)
    }
    await c.close()
  }
  assert.deepEqual(errors,[])
  console.log('Phone layouts: four layouts, both hands and three sizes fit every screen, and the words on them, a slide and a shot with the thumb passed.')
}finally{await browser.close()}
