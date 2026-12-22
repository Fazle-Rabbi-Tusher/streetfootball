// Phone: taps never zoom the page, fast taps still press buttons, and the title screen has no overlapping buttons.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
  for(const [w,h] of [[844,390],[740,340],[667,375],[932,430],[568,320],[390,844]]){
    const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true})
    const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message))
    await p.goto(new URL('test.html',import.meta.url).href);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300)
    // No two buttons of the title screen overlap, and all are on screen.
    const boxes=await p.evaluate(()=>[...document.querySelectorAll('#home button,#tools button')].filter(b=>!b.hidden&&b.offsetWidth).map(b=>{const r=b.getBoundingClientRect();return {id:b.id||b.dataset.size,l:r.left,t:r.top,r:r.right,b:r.bottom}}))
    for(const a of boxes){
      assert.ok(a.l>=0&&a.t>=0&&a.r<=w+.5&&a.b<=h+.5,`${w}x${h}: ${a.id} is off screen`)
      for(const b of boxes)if(a!==b&&a.id<b.id)assert.ok(a.r<=b.l+2||b.r<=a.l+2||a.b<=b.t+2||b.b<=a.t+2,`${w}x${h}: ${a.id} and ${b.id} overlap`)
    }
    if(w===740)await p.screenshot({path:'snapshots/home-land.jpg',type:'jpeg',quality:80})
    // Two fast taps on the pitch arrow change the pitch twice, and the second tap's own zoom gesture is stopped.
    await p.evaluate(()=>{window.stopped=0;window.seen=0;window.open=[];addEventListener('touchend',e=>{seen++;setTimeout(()=>{if(e.defaultPrevented)stopped++;else open.push(e.target.id||e.target.dataset?.key||e.target.className||e.target.tagName)},0)},{capture:true})})
    const pitch=()=>p.textContent('#venueTitle')
    const first=await pitch()
    await p.tap('#next');await p.waitForTimeout(600);const second=await pitch()
    assert.notEqual(second,first)
    await p.tap('#next');await p.tap('#next');await p.waitForTimeout(100)
    assert.equal(await pitch(),second,'both fast taps counted')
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
  console.log('Phone: no overlapping title buttons on six screens, double taps stopped, buttons still work.')
}finally{await browser.close()}
