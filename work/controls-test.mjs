// Changing keys on a computer, what they do then, the slide tackle from the keyboard and from a phone, and the phone button layouts.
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
// The person at the controls and an opponent, with nobody else near them: the ball is at the feet of one of the two.
// key: pressed in the same moment, before anybody can take a step. near: so far apart are they in place of 2.6 m.
const scene=(page,{x=-4.4,mine=false,key='',near=2.6}={})=>page.evaluate(([x,mine,key,near])=>{
  const g=checkGame.game,u=g.players[0],o=g.players[g.n],w=mine?u:o;Object.assign(g,{phase:'play',duel:null,trick:null,pending:null,air:null,receiver:null,truce:0,nerve:99,opening:false,josh:[0,0]});g.users[0]=u;g.owner=g.hit=g.b.last=w
  for(const p of g.players)if(p!==u&&p!==o&&!p.gk)Object.assign(p,{x:p.dir*-11,z:5,stun:30})
  Object.assign(u,{x,z:1,vx:0,vz:0,slide:0,wait:0,stun:0,bike:0,next:null});Object.assign(o,{x:x+near,z:1,vx:0,vz:0,stun:0,safe:0,rethink:30});if(mine)Object.assign(o,{x:-12,stun:30})
  Object.assign(g.b,{x:mine?x+.45:o.x-.45,z:1,y:.137,vx:0,vy:0,vz:0,shot:false});if(key)for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code:key}))
},[x,mine,key,near])
// Which scene runs, and whether this side has pressed already.
const running=page=>page.evaluate(()=>{const g=checkGame.game,u=g.duel;return u&&{kind:u.kind,mine:g.players[u.a].team===0,err:u.err[g.players[u.a].team===0?0:1]}})
try{
  // ---- Computer: change keys
  const ctx=await browser.newContext({viewport:{width:1280,height:720}})
  const page=await ctx.newPage();watch(page)
  await page.goto(url)
  const keyOf=(a,i=0)=>page.textContent(`#dialog .key[data-act="${a}"][data-slot="${i}"]`)
  await page.click('#how')
  assert.equal(await keyOf('pass'),'A');assert.equal(await keyOf('shoot',1),'Space');assert.equal(await keyOf('skill'),'D');assert.equal(await keyOf('skill',1),'F');assert.equal(await page.locator('#dialog .key').count(),20)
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
  await page.click('#dialog .key[data-act="shoot"][data-slot="1"]');await page.keyboard.press('Backspace')
  assert.equal(await keyOf('shoot',1),'+')
  assert.equal(await keyOf('pass'),'↓','S went to moving down, so Pass took the down arrow')
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('goli-prefs-1')).keys)
  assert.deepEqual(saved.shoot,['KeyJ','']);assert.deepEqual(saved.right,['KeyD',''])
  // The keys survive a reload and drive the game.
  await page.reload()
  await page.click('#play');await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#help kbd')].map(k=>k.textContent).join('|')),'W A S D|Shift|↓|J|→|Q')
  await page.screenshot({path:'snapshots/keys-game.jpg',type:'jpeg',quality:80})
  // A shot with the real key: J starts the scene, J again when the ball is in the gold, and it is in.
  await scene(page,{x:9,mine:true,key:'KeyJ'});let u=await running(page);assert.deepEqual([u?.kind,u?.mine,u?.err],['shot',true,null],'J shoots')
  const off=await page.evaluate(()=>new Promise(done=>{const g=checkGame.game,u=g.duel,look=()=>{if(u.t>=u.beat[0]-.012){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}));done(u.err[0])}else requestAnimationFrame(look)};look()}))
  assert.ok(typeof off==='number'&&Math.abs(off)<.13,'the same key is the press in it: '+off);await page.waitForFunction(()=>checkGame.game.phase==='goal',null,{timeout:20000})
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
  // ---- The tackle, and the slide with the key of the skill, whose second key is still F. Watch the whole slide: he stays on the pitch and on the screen, and does not jump.
  await scene(page,{key:'KeyJ'});assert.equal((await running(page))?.kind,'slide','a slide when he is too far away to stand')
  await scene(page,{x:-4,near:1.3,key:'KeyJ'});assert.equal((await running(page))?.kind,'tackle')
  await scene(page,{key:'KeyF'});assert.equal((await running(page))?.kind,'slide','F slides');assert.ok(await page.evaluate(()=>checkGame.game.user.slide>0))
  const track=await page.evaluate(async()=>{
    const g=checkGame.game,v=checkGame.view,p=g.user,u=g.duel,out={far:0,off:0,bad:0,frames:0};let px=p.x,pz=p.z
    while(g.duel===u){
      if(u.err[1]===null&&u.t>=u.beat[1]-.012)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}))
      await new Promise(r=>requestAnimationFrame(r))
      const [sx,sy]=v.project(p.x,.5,p.z);out.frames++;out.far=Math.max(out.far,Math.hypot(p.x-px,p.z-pz));px=p.x;pz=p.z
      if(sx<0||sx>innerWidth||sy<0||sy>innerHeight)out.off++;if(!Number.isFinite(p.x+p.z))out.bad++
    }
    return {...out,win:u.win,owner:g.owner===p}
  })
  console.log('slide',track)
  assert.equal(track.off,0,'never off screen');assert.equal(track.bad,0);assert.ok(track.far<.5,'no jump between frames: '+track.far);assert.ok(track.win===1&&track.owner,'won the ball')
  await page.screenshot({path:'snapshots/slide-up.jpg',type:'jpeg',quality:85})
  // Default keys.
  await page.keyboard.press('Escape');await page.click('#instructions');await page.click('#resetKeys')
  assert.equal(await keyOf('pass'),'A');assert.equal(await keyOf('up'),'↑');assert.equal(await keyOf('shoot',1),'Space')
  await ctx.close()
  console.log('Changing keys, saving them, a shot and a slide with them, and default keys passed.')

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
      assert.equal(boxes.length,lay===3?4:5)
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
      // Back to the classic layout on the right. The words on the buttons say what they do now: Shoot is Tackle without the ball, and Skill slides.
      await p.tap('#pause');await p.tap('#layout');await p.tap('[data-opt="lay"][data-val="0"]');await p.tap('[data-opt="hand"][data-val="0"]');await p.tap('#okay');await p.tap('#okay')
      const text=k=>p.textContent('[data-key='+k+']')
      await scene(p,{x:-9,mine:true});await p.waitForTimeout(120);assert.deepEqual(await Promise.all(['pass','shoot','skill','lob'].map(text)),['Pass','Shoot','Skill','Lob'])
      await scene(p);await p.waitForTimeout(120);assert.deepEqual(await Promise.all(['pass','shoot','skill'].map(text)),['Switch','Tackle','Slide'])
      await scene(p);await p.tap('[data-key=skill]');assert.equal((await running(p))?.kind,'slide','the Slide button slides')
      await p.waitForTimeout(300);await p.screenshot({path:'snapshots/slide-phone.jpg',type:'jpeg',quality:85})
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('goli-prefs-1')).lay),0)
    }
    await c.close()
  }
  assert.deepEqual(errors,[])
  console.log('Phone layouts: four layouts, both hands and three sizes fit every screen, and the words and the slide on them passed.')
}finally{await browser.close()}
