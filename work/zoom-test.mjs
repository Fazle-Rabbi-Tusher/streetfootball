// Phone: taps never zoom the page, fast taps still press buttons, and the title screen has no overlapping buttons.
// One size alone: node zoom-test.mjs 844x390
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const sizes=list=>list.filter(([w,h])=>!process.argv[2]||process.argv[2]===w+'x'+h)
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
  for(const [w,h] of sizes([[844,390],[740,340],[667,375],[932,430],[568,320],[390,844]])){
    const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true})
    const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message))
    await p.goto(new URL('test.html',import.meta.url).href);await p.waitForSelector('#boot',{state:'detached'});await p.waitForTimeout(300)
    // No two buttons of the title screen overlap, and all are on screen.
    const boxes=await p.evaluate(()=>[...document.querySelectorAll('#home button,#tools button')].filter(b=>!b.hidden&&b.offsetWidth).map(b=>{const r=b.getBoundingClientRect();return {id:b.id||'pitch '+b.dataset.pitch,l:r.left,t:r.top,r:r.right,b:r.bottom}}))
    for(const a of boxes){
      assert.ok(a.l>=0&&a.t>=0&&a.r<=w+.5&&a.b<=h+.5,`${w}x${h}: ${a.id} is off screen`)
      for(const b of boxes)if(a!==b&&a.id<b.id)assert.ok(a.r<=b.l+2||b.r<=a.l+2||a.b<=b.t+2||b.b<=a.t+2,`${w}x${h}: ${a.id} and ${b.id} overlap`)
    }
    // One format, 4 v 4, stated once: nothing to choose, and no note about goalkeepers.
    assert.equal((await p.innerText('#format')).trim().toLowerCase(),'4 v 4');assert.equal(await p.locator('[data-size]').count(),0)
    assert.doesNotMatch(await p.innerText('#home'),/3 v 3|5 v 5|goalkeeper/i)
    const meta=await p.evaluate(()=>{const r=document.querySelector('.meta').getBoundingClientRect(),q=document.querySelector('.row').getBoundingClientRect();return {l:r.left,r:r.right,b:r.bottom,next:q.top}})
    assert.ok(meta.l>=0&&meta.r<=w&&meta.b<=meta.next+1,`${w}x${h}: the line above Kick off does not fit ${JSON.stringify(meta)}`)
    await p.screenshot({path:`snapshots/four-title-en-${w}x${h}.jpg`,type:'jpeg',quality:80})
    if(w===740)await p.screenshot({path:'snapshots/home-land.jpg',type:'jpeg',quality:80})
    assert.equal(boxes.filter(b=>/pitch \d/.test(b.id)).length,4,'four pitches to choose from')
    // Two fast taps on two of the pitch cards both count, and the second tap's own zoom gesture is stopped.
    await p.evaluate(()=>{window.stopped=0;window.seen=0;window.open=[];addEventListener('touchend',e=>{seen++;setTimeout(()=>{if(e.defaultPrevented)stopped++;else open.push(e.target.id||e.target.dataset?.key||e.target.className||e.target.tagName)},0)},{capture:true})})
    const pitch=()=>p.getAttribute('.pitch.on','data-pitch')
    assert.equal(await pitch(),'2');await p.tap('[data-pitch="0"]');await p.waitForTimeout(600);assert.equal(await pitch(),'0')
    // (On a busy computer the two can come too slowly to be a double tap: then once more.)
    const cards=await p.evaluate(()=>[1,2].map(i=>{const r=document.querySelector('[data-pitch="'+i+'"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}))
    for(let i=0;i<6&&!(i&&await p.evaluate(()=>stopped));i++){
      await p.waitForTimeout(600);await p.evaluate(()=>{window.stopped=0});for(const [x,y] of cards)await p.touchscreen.tap(x,y);await p.waitForTimeout(100)
      assert.equal(await pitch(),'2','both fast taps counted')
    }
    assert.ok(await p.evaluate(()=>stopped)>=1,'the double tap was stopped')
    // In a match, every touch on the controls is stopped from reaching the browser, and still plays.
    await p.waitForTimeout(600);await p.tap('#play')
    await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
    await p.evaluate(()=>{window.stopped=0;window.seen=0;window.open=[]})
    for(let i=0;i<6;i++)await p.tap('[data-key=pass]')
    await p.touchscreen.tap(w*.2,h*.7);await p.touchscreen.tap(w*.2,h*.7)
    await p.waitForTimeout(80)
    const r=await p.evaluate(()=>({seen,stopped,open,scale:visualViewport.scale,passes:checkGame.game.stats[0].passes,phase:checkGame.game.phase}))
    assert.equal(r.stopped,r.seen,'every touch in the match is stopped: '+JSON.stringify(r));assert.equal(r.scale,1);assert.ok(r.passes>=1)
    // The pause button still works after fast taps.
    await p.tap('#pause');assert.equal(await p.evaluate(()=>checkGame.dialog),'pause')
    await p.evaluate(()=>checkGame.dialog==='pause'&&document.querySelector('#close').click())
    await p.waitForTimeout(100)
    if(h<400){
      await p.evaluate(()=>document.querySelector('#pause').click());await p.waitForTimeout(100)
      const how=await p.evaluate(()=>[...document.querySelectorAll('#dialog button')].map(b=>b.textContent.trim()))
      const kinds=await p.evaluate(()=>[...new Set([document.querySelector('#dialog'),...document.querySelectorAll('#dialog button')].map(el=>getComputedStyle(el).touchAction))])
      assert.deepEqual(kinds,['pan-y'],'menus scroll: '+how.join('|'))
    }
    assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-key=pass]')).touchAction),'none')
    assert.deepEqual(errors,[])
    await ctx.close()
  }
  // An iPhone that runs the game from the home screen: nothing sits under the status bar (59px here)
  // in portrait, or under the notch and home bar in landscape.
  for(const [w,h,st,side,sb] of sizes([[390,844,59,0,34],[844,390,0,59,21],[667,375,0,0,0]])){
    const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true})
    const p=await ctx.newPage()
    await p.goto(new URL('test.html',import.meta.url).href);await p.waitForSelector('#boot',{state:'detached'})
    await p.evaluate(([st,side,sb])=>{const r=document.documentElement.style;r.setProperty('--st',st+'px');r.setProperty('--sl',side+'px');r.setProperty('--sr',side+'px');r.setProperty('--sb',sb+'px')},[st,side,sb])
    await p.waitForTimeout(200)
    const box=sel=>p.evaluate(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}},sel)
    const clear=async(sel,where)=>{
      const r=await box(sel)
      assert.ok(r.t>=st*1.39&&r.l>=side&&r.r<=w-side+.5&&r.b<=h-sb+.5,`${w}x${h} ${where}: ${sel} is in the way of the phone's own bars ${JSON.stringify(r)}`)
      return r
    }
    const apart=(a,b,what)=>assert.ok(a.r<=b.l+2||b.r<=a.l+2||a.b<=b.t+2||b.b<=a.t+2,`${w}x${h}: ${what} overlap`)
    for(const sel of ['#sound','#settings',...h>w?['.country']:[],'[data-pitch="0"]','[data-pitch="3"]','#play','#how'])await clear(sel,'title')
    if(h>w)apart(await box('.country'),await box('#tools'),'the flag and the round buttons')
    apart(await box('#logo'),await box('#tools'),'the logo and the round buttons')
    if(st)await p.screenshot({path:'snapshots/safe-port.jpg',type:'jpeg',quality:80})
    await p.tap('#settings');await p.waitForTimeout(300);await clear('#dialog','settings');await p.tap('#close')
    await p.waitForTimeout(500);await p.tap('#play')
    await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
    const score=await clear('#score','match'),pause=await clear('#pause','match')
    if(h>w)apart(score,await box('#turn'),'the score and the turn-your-phone note')
    apart(score,pause,'the score and the pause button');apart(score,await box('#sound'),'the score and the sound button')
    if(st)await p.screenshot({path:'snapshots/safe-match.jpg',type:'jpeg',quality:80})
    await ctx.close()
  }
  console.log('Phone: no overlapping title buttons on six screens, double taps stopped, buttons still work, nothing under the status bar.')
}finally{await browser.close()}
