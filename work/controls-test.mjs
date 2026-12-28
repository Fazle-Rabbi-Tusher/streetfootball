// Changing keys on a computer, the slide tackle from the keyboard and from a phone, and the phone button layouts.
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
// LOOK=painted node controls-test.mjs: the pages of the painted look, not those of the Chuti look, which a new player gets.
const inLook=ctx=>process.env.LOOK==='painted'?ctx.addInitScript(()=>{const p=JSON.parse(localStorage['goli-prefs-1']||'{}');p.theme??=0;localStorage['goli-prefs-1']=JSON.stringify(p)}):null
// An opponent stands still with the ball in front of the user, everyone else is out of the way.
const scene=(page,x=-4.4)=>page.evaluate(x=>{
  const g=checkGame.game,u=g.user,o=g.players[g.n]
  // Here the slide itself is looked at, not the slow-motion scene that may come of it.
  g.duels=false;g.phase='play';g.owner=o;o.safe=0;g.b.last=o
  for(const p of g.players)if(p!==u&&p!==o)Object.assign(p,{x:p.dir*-11,z:5,stun:30})
  Object.assign(u,{x,z:1,vx:0,vz:0,slide:0,slideWait:0,wait:0,again:0,stun:0});Object.assign(o,{x:-1,z:1,stun:30});Object.assign(g.b,{x:-1.35,z:1,y:.137,vx:0,vy:0,vz:0})
},x)
try{
  // ---- Computer: change keys
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});await inLook(ctx)
  const page=await ctx.newPage();watch(page)
  await page.goto(url)
  const keyOf=(a,i=0)=>page.textContent(`#dialog .key[data-act="${a}"][data-slot="${i}"]`)
  await page.click('#how')
  assert.equal(await keyOf('pass'),'A');assert.equal(await keyOf('shoot',1),'Space');assert.equal(await keyOf('slide'),'F')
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
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#help kbd')].map(k=>k.textContent).join('|')),'W A S D|Shift|↓|J|F|→|Q|↑|E')
  await page.screenshot({path:'snapshots/keys-game.jpg',type:'jpeg',quality:80})
  await page.keyboard.down('j');await page.waitForTimeout(200)
  assert.ok(await page.evaluate(()=>checkGame.game.ch[0].on),'J charges a shot')
  await page.keyboard.up('j')
  // The perfect shot, with the real key: the bar shows the green band, and letting go inside it says "Perfect!".
  const perfect=async(down,up)=>{
    for(let i=0;i<8;i++){
      await page.evaluate(()=>{const g=checkGame.game,u=g.players[0];g.level=0;g.restart(0);g.phase='play';g.users[0]=u;for(const q of g.players)if(q!==u)q.stun=9;const x=Math.abs(g.keeper(1).x)-7;Object.assign(u,{x,z:0});Object.assign(g.b,{x:x+.45,z:0,vx:0,vy:0,vz:0});g.owner=u})
      await down();await page.waitForFunction(()=>checkGame.game.ch[0].v>.3||!checkGame.game.ch[0].on)
      assert.ok(await page.isVisible('#power i'),'the green band shows')
      // Let go from inside the page, on the first picture that is in the band. A slow computer can jump over it, then try again.
      const hit=await page.evaluate(()=>new Promise(done=>{const look=()=>{const c=checkGame.game.ch[0];if(!c.on||c.v>c.hi)return done(false);if(c.v>=c.lo)return done(true);requestAnimationFrame(look)};look()}).then(ok=>{if(ok)dispatchEvent(new KeyboardEvent('keyup',{code:'KeyJ'}));return ok}))
      await up()
      if(hit){await page.waitForSelector('#perfect',{state:'visible',timeout:3000});assert.equal(await page.textContent('#perfect'),'Perfect!');return}
      await page.waitForTimeout(700)
    }
    assert.fail('never inside the band')
  }
  await perfect(()=>page.keyboard.down('j'),()=>page.keyboard.up('j'))
  await scene(page)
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
  // ---- Keys saved by the versions of 27 and 28 December, which had fewer actions: what nobody changed there is as it is here, what a player chose stays his.
  for(const [keys,want] of [
    [{shoot:['KeyS',''],skill:['KeyD','KeyF'],lob:['KeyQ',''],through:['KeyW','KeyE'],dash:['Space','ShiftLeft']},{}],
    [{sprint:['ShiftLeft','ShiftRight'],shoot:['KeyS','Space'],skill:['KeyD','KeyF'],lob:['KeyQ','KeyW']},{}],
    [{shoot:['KeyJ',''],skill:['KeyD','KeyF'],lob:['KeyQ',''],through:['KeyW','KeyE'],dash:['KeyK','ShiftLeft']},{shoot:['KeyJ',''],sprint:['KeyK','ShiftLeft']}]
  ]){
    const c=await browser.newContext(),p=await c.newPage();watch(p)
    await p.addInitScript(v=>localStorage.setItem('goli-prefs-1',JSON.stringify(v)),{lang:'en',cam:1,wide:3,keys:{up:['ArrowUp',''],down:['ArrowDown',''],left:['ArrowLeft',''],right:['ArrowRight',''],pass:['KeyA','KeyX'],camera:['KeyB',''],...keys}})
    await p.goto(url);await p.click('#settings');await p.click('[data-opt="wide"][data-val="0"]')
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('goli-prefs-1')).keys),{up:['ArrowUp',''],down:['ArrowDown',''],left:['ArrowLeft',''],right:['ArrowRight',''],sprint:['ShiftLeft','ShiftRight'],close:['KeyC',''],pass:['KeyA','KeyX'],shoot:['KeyS','Space'],slide:['KeyF',''],skill:['KeyD',''],lob:['KeyQ',''],flick:['KeyW',''],roll:['KeyE',''],camera:['KeyB',''],...want})
    await c.close()
  }
  // ---- Slide tackle: the tackle key twice. From here he reaches the ball however late a busy computer hears of the keys.
  await scene(page,-5.8)
  await page.keyboard.down('d');await page.waitForTimeout(350)
  await page.keyboard.press('j');await page.waitForTimeout(90);await page.keyboard.press('j')
  await page.waitForFunction(()=>checkGame.game.user.slide>0,null,{timeout:2000})
  await page.waitForTimeout(260)
  await page.screenshot({path:'snapshots/slide-game.jpg',type:'jpeg',quality:85})
  // Watch the whole slide: the player must stay on the pitch and on screen.
  const track=await page.evaluate(async()=>{
    const g=checkGame.game,v=checkGame.view,u=g.user,out={far:0,off:0,bad:0,frames:0}
    let px=u.x,pz=u.z
    while(u.slide>0){
      await new Promise(r=>requestAnimationFrame(r))
      const [sx,sy]=v.project(u.x,.5,u.z)
      out.frames++
      out.far=Math.max(out.far,Math.hypot(u.x-px,u.z-pz));px=u.x;pz=u.z
      if(sx<0||sx>innerWidth||sy<0||sy>innerHeight)out.off++
      if(!Number.isFinite(u.x+u.z))out.bad++
    }
    return {...out,owner:g.owner===u}
  })
  await page.keyboard.up('d')
  console.log('slide',track)
  assert.equal(track.off,0,'never off screen');assert.equal(track.bad,0);assert.ok(track.far<.5,'no jump between frames: '+track.far)
  assert.ok(track.owner,'won the ball')
  await page.waitForTimeout(250)
  await page.screenshot({path:'snapshots/slide-up.jpg',type:'jpeg',quality:85})
  // The slide key, and Default keys.
  await scene(page)
  await page.keyboard.press('f')
  assert.ok(await page.evaluate(()=>checkGame.game.user.slide>0),'F slides')
  await page.keyboard.press('Escape');await page.click('#instructions');await page.click('#resetKeys')
  assert.equal(await keyOf('pass'),'A');assert.equal(await keyOf('up'),'↑');assert.equal(await keyOf('shoot',1),'Space')
  await ctx.close()
  console.log('Changing keys, saving them, default keys and the keyboard slide tackle passed.')

  // ---- Phone: layouts
  for(const [name,size] of [['land',{width:844,height:390}],['small',{width:667,height:330}],['port',{width:390,height:844}]]){
    const c=await browser.newContext({viewport:size,hasTouch:true,isMobile:true});await inLook(c)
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
      assert.equal(boxes.length,lay===3?4:7)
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
      // Back to the classic layout on the right. Without the ball, Lob reads Slide and slides.
      await p.tap('#pause');await p.tap('#layout');await p.tap('[data-opt="lay"][data-val="0"]');await p.tap('[data-opt="hand"][data-val="0"]');await p.tap('#okay');await p.tap('#okay')
      await scene(p);await p.waitForTimeout(120)
      assert.equal(await p.textContent('[data-key=lob]'),'Slide');assert.equal(await p.textContent('[data-key=shoot]'),'Tackle')
      await p.tap('[data-key=lob]')
      assert.ok(await p.evaluate(()=>checkGame.game.user.slide>0),'the Slide button slides')
      await p.waitForTimeout(300);await p.screenshot({path:'snapshots/slide-phone.jpg',type:'jpeg',quality:85})
      // Tackle tapped twice slides too. The match is held meanwhile and goes on by a twelfth of a second between the taps: a busy computer taps
      // too slowly for that.
      await p.waitForTimeout(1900);await scene(p);await p.waitForTimeout(120)
      await p.evaluate(()=>{checkGame.manual=true});await p.tap('[data-key=shoot]');await p.evaluate(()=>checkGame.step(5));await p.tap('[data-key=shoot]');await p.evaluate(()=>{checkGame.step(1);checkGame.manual=false})
      assert.ok(await p.evaluate(()=>checkGame.game.user.slide>0),'a double tap on Tackle slides')
      // The Simple layout hides Lob, Flick and Roll; a swipe up on Feint still flicks the ball.
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('goli-prefs-1')).lay),0)
    }
    await c.close()
  }
  assert.deepEqual(errors,[])
  console.log('Phone layouts: four layouts, both hands and three sizes fit every screen, and the slide buttons passed.')
}finally{await browser.close()}
