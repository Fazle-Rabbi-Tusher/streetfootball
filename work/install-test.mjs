// Phone helpers: the rotate hint and the Install button, on a small copy of the page served over HTTP.
// In the Chuti look, which a new player gets. LOOK=painted node install-test.mjs: in the painted one.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8')
const [part1,part2]=read('install.html').split(/<!-- PART 2.*?-->/)
assert.ok(part2,'install.html has two parts')
assert.ok(!/@[a-z]/.test(part1+part2),'no icon tokens in the fragment')
const CHUTI=process.env.LOOK!=='painted'
const fonts=[['Anton','anton',400],['Condensed','barlow-condensed',700],['Barlow','barlow',600],...CHUTI?[['Alkatra','alkatra',700],['Baloo Da 2','baloo-da-2',500],['Kalam','kalam',700]]:[]]
const files={
  '/install.mjs':['text/javascript',()=>read('install.mjs')],
  '/style.css':['text/css',()=>fonts.map(([n,p,w])=>`@font-face{font-family:"${n}";src:url(/font/${p}-${w})}`).join('')+read('ui.css')+read('install.css')+read('chuti/skin.css')]
}
for(const f of ['ink','pieces','chuti/skin','chuti/gg','chuti/util','chuti/paint'])files[`/${f}.mjs`]=['text/javascript',()=>read(f+'.mjs')]
for(const [,p,w] of fonts)files[`/font/${p}-${w}`]=['font/woff2',()=>fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`)]
files['/']=['text/html;charset=utf-8',()=>`<!DOCTYPE html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="/style.css"><body${CHUTI?' class="chuti"':''}>
<main id="home"><div id="cover"></div><div class="country">Bangladesh</div><div class="front"><h1><canvas id="logo" width="1260" height="885"></canvas></h1>
<div class="meta"><span>3 MIN</span><i></i><span>4 v 4</span></div>
<div class="row"><button id="play" class="big primary">Kick off</button><button id="online" class="outline">Online</button><button id="how" class="outline">Controls</button>${part1}</div><div id="pitches">${[0,1,2,3].map(i=>`<button class="pitch${i?'':' on'}"><i></i><span>Old Dhaka</span></button>`).join('')}</div></div></main>
<header id="tools"><button class="round">1</button><button class="round">2</button><button class="round">3</button></header>
<div id="hud" class="lay-0" hidden><div id="score"><span class="green">Shobuj</span><b>0</b><time>3:00</time><b>0</b><span class="red">Lal</span></div>
<div id="mobile"><div id="zone"></div><div id="stick"><div></div></div>${['sprint','skill','flick','roll','lob','pass','shoot'].map(k=>`<button data-key="${k}">${k}</button>`).join('')}</div></div>
<div id="overlay" hidden></div><div id="loading" hidden></div>${part2}
<script type="module">
import {setupInstall} from '/install.mjs'
${CHUTI?"import {dressChuti} from '/chuti/skin.mjs'\nawait dressChuti()":''}
if(matchMedia('(pointer: coarse)').matches)document.body.classList.add('touch')
const c=logo.getContext('2d');c.font='400 330px Anton';c.fillStyle='#fff4d9';document.fonts.load(c.font).then(()=>{c.fillText('GOLI',60,400);c.fillStyle='#ffce32';c.fillText('FOOTBALL',20,760)})
// Where the picture ends and the page of buttons begins, as main.mjs measures it.
const page=()=>{if(!home.hidden)document.documentElement.style.setProperty('--page',document.querySelector('.meta').getBoundingClientRect().top-10+'px')}
document.fonts.ready.then(page);addEventListener('resize',page)
let live=false
window.match=on=>{live=on;document.body.classList.toggle('live',on);home.hidden=on;hud.hidden=!on}
window.gameKeys=0;addEventListener('keydown',()=>gameKeys++)
// The same rule as the game: a drag outside its own menu never scrolls.
addEventListener('touchmove',e=>{if(e.cancelable&&(e.touches.length>1||!e.target.closest?.('#dialog')))e.preventDefault()},{passive:false})
setupInstall({isLive:()=>live});window.ready=true
</script></body></html>`]
const server=http.createServer((q,r)=>{
  const f=files[q.url.split('?')[0]]
  if(!f){r.writeHead(404);r.end();return}
  r.writeHead(200,{'content-type':f[0]});r.end(f[1]())
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const url=`http://127.0.0.1:${server.address().port}/`
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-first-run']})
const errors=[]
const UA={
  iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  mac:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  facebook:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/465.0.0.38.103;FBDV/iPhone14,5]',
  firefox:'Mozilla/5.0 (Android 14; Mobile; rv:126.0) Gecko/126.0 Firefox/126.0'
}
async function page(w,h,{touch=true,ua,init,motion}={}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,userAgent:ua,reducedMotion:motion})
  if(init)await ctx.addInitScript(init)
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url);await p.waitForFunction(()=>window.ready);await p.evaluate(()=>document.fonts.ready)
  return p
}
const shot=(p,name)=>p.screenshot({path:`snapshots/install-${name}.jpg`,type:'jpeg',quality:88})
const sees=(p,s)=>p.locator(s).isVisible()
const box=(p,s)=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},s)
const apart=(a,b)=>a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t
const inside=(b,w,h,what)=>assert.ok(b.l>=0&&b.t>=0&&b.r<=w+.5&&b.b<=h+.5,`${what} on ${w}x${h}: ${JSON.stringify(b)}`)
// A made-up browser offer to install the game.
const offer=(p,outcome)=>p.evaluate(outcome=>{
  const e=new Event('beforeinstallprompt',{cancelable:true});window.prompts=0
  e.prompt=async()=>{window.prompts++};e.userChoice=Promise.resolve({outcome});dispatchEvent(e)
},outcome)
try{
  // Computer: nothing shows until the browser offers to install.
  let p=await page(1280,720,{touch:false})
  assert.equal(await sees(p,'#install'),false,'hidden on a computer');assert.equal(await sees(p,'#turn'),false)
  await offer(p,'dismissed');assert.equal(await sees(p,'#install'),true,'shown on an offer')
  await p.click('#install');await p.waitForFunction(()=>prompts===1&&document.querySelector('#install').hidden)
  await offer(p,'accepted');await p.click('#install');await p.waitForFunction(()=>prompts===1&&document.querySelector('#install').hidden)
  assert.equal(await sees(p,'#installSheet'),false)
  await p.setViewportSize({width:600,height:900});assert.equal(await sees(p,'#turn'),false,'no hint in a tall window on a computer')
  await p.context().close()
  p=await page(1280,720,{touch:false})
  await offer(p,'accepted');await p.evaluate(()=>dispatchEvent(new Event('appinstalled')));assert.equal(await sees(p,'#install'),false,'hidden once installed')
  await p.context().close()
  // Android with an offer uses it, not the sheet.
  p=await page(390,844);await offer(p,'accepted');await p.tap('#install');await p.waitForFunction(()=>prompts===1&&document.querySelector('#install').hidden);assert.equal(await sees(p,'#installSheet'),false)
  await p.context().close()

  // iPhone: three steps, closed in three ways, on every screen size.
  for(const [w,h] of [[390,844],[360,640],[320,568],[667,375],[568,320]]){
    p=await page(w,h,{ua:UA.iphone})
    assert.equal(await sees(p,'#install'),true,'shown on an iPhone');inside(await box(p,'#install'),w,h,'button')
    const b=await box(p,'#install');assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[(b.l+b.r)/2,(b.t+b.b)/2-19]),'install','the button is at least 40px tall to a finger')
    await p.tap('#install');assert.equal(await p.locator('#installPanel li:visible').count(),3)
    assert.match(await p.innerText('#installPanel'),/Share at the bottom of Safari[^]*Add to Home Screen[^]*Tap Add/)
    const panel=await box(p,'#installPanel');inside(panel,w,h,'sheet')
    const over=await p.evaluate(()=>{const e=document.querySelector('#installPanel');return [e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]})
    assert.ok(over[0]<=0,'nothing is cut off sideways');console.log(`iPhone sheet ${w}x${h}: ${Math.round(panel.w)}x${Math.round(panel.h)}, ${over[1]}px to scroll`)
    const x=await box(p,'#installClose');assert.ok(x.w>=40&&x.h>=40,'close button size')
    if(w===390)await shot(p,'ios');if(w===667)await shot(p,'ios-land');if(w===320)await shot(p,'ios-320')
    await p.tap('#installClose');assert.equal(await sees(p,'#installSheet'),false,'close button')
    await p.tap('#install');await p.touchscreen.tap(w/2,4);await p.waitForTimeout(60);assert.equal(await sees(p,'#installSheet'),false,'tap outside')
    await p.tap('#install');await p.tap('#installTitle');assert.equal(await sees(p,'#installSheet'),true,'a tap inside keeps it')
    await p.keyboard.press('ArrowLeft');await p.keyboard.press('Escape');assert.equal(await sees(p,'#installSheet'),false,'Escape');assert.equal(await p.evaluate(()=>gameKeys),0,'the game did not read the keys')
    await p.context().close()
  }
  // A short screen scrolls inside the sheet with a finger, in spite of the game's own rule.
  p=await page(480,220,{ua:UA.iphone});await p.evaluate(()=>document.querySelector('#install').click())
  const cdp=await p.context().newCDPSession(p);await p.waitForTimeout(50)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:240,y:150}]})
  for(let y=145;y>40;y-=10){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:240,y}]});await p.waitForTimeout(16)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(150)
  assert.ok(await p.evaluate(()=>document.querySelector('#installPanel').scrollTop)>20,'the sheet scrolls')
  await p.context().close()
  // An iPad that says it is a Mac.
  p=await page(820,1180,{ua:UA.mac,init:()=>{Object.defineProperty(navigator,'platform',{get:()=>'MacIntel'});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5})}})
  await p.tap('#install');assert.match(await p.innerText('#installPanel'),/Share at the top of Safari/);await p.context().close()
  // Already on the home screen.
  p=await page(390,844,{ua:UA.iphone,init:()=>Object.defineProperty(navigator,'standalone',{get:()=>true})})
  assert.equal(await sees(p,'#install'),false,'hidden when already installed');await p.context().close()
  // Installed on Android the manifest's "fullscreen" display mode is what the page sees.
  p=await page(390,844,{init:()=>{const real=matchMedia;window.matchMedia=q=>q==='(display-mode: fullscreen)'?{matches:true}:real.call(window,q)}})
  assert.equal(await sees(p,'#install'),false,'hidden in the installed Android app');await p.context().close()

  // Facebook: open in a browser first, and copy the link.
  for(const [w,h] of [[390,844],[320,568],[667,375]]){
    p=await page(w,h,{ua:UA.facebook,init:()=>Object.defineProperty(navigator,'clipboard',{get:()=>({writeText:async t=>{window.copied=t}})})})
    await p.tap('#install');assert.match(await p.innerText('#installPanel'),/Open in browser/);inside(await box(p,'#installPanel'),w,h,'in-app sheet')
    if(w===390)await shot(p,'inapp');if(w===667)await shot(p,'inapp-land')
    await p.tap('#installCopy');await p.waitForFunction(()=>/Link copied/.test(document.querySelector('#installCopied').textContent))
    assert.equal(await p.evaluate(()=>copied),url);if(w===390)await shot(p,'inapp-copied');await p.context().close()
  }
  // Without the Clipboard API, and with every way of copying refused, the link is there to press and hold.
  p=await page(390,844,{ua:UA.facebook,init:()=>{Object.defineProperty(navigator,'clipboard',{get:()=>undefined});document.execCommand=()=>false}})
  await p.tap('#install');await p.tap('#installCopy');assert.match(await p.textContent('#installCopied'),/Press and hold/);await p.context().close()
  // Firefox on Android: the general steps.
  p=await page(390,844,{ua:UA.firefox});await p.tap('#install');assert.match(await p.innerText('#installPanel'),/browser menu[^]*Add to Home screen/);await shot(p,'other');await p.context().close()

  // Rotate hint on the title screen: clear of everything, gone when the phone is turned.
  for(const [w,h] of [[390,844],[360,640],[320,568]]){
    p=await page(w,h);assert.equal(await sees(p,'#turn'),true);await p.waitForTimeout(100)
    const chip=await box(p,'#turn');inside(chip,w,h,'chip')
    const others=await p.evaluate(()=>[...document.querySelectorAll('#home button,#tools button,.country,#logo')].filter(e=>e.offsetWidth).map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.className||e.textContent,l:r.left,t:r.top,r:r.right,b:r.bottom}}))
    assert.ok(others.length>=9)
    for(const o of others)assert.ok(apart(chip,o),`${w}x${h}: the chip covers ${o.id}`)
    await p.waitForTimeout(1300);if(w!==320)await shot(p,'chip-'+w)
    await p.setViewportSize({width:h,height:w});assert.equal(await sees(p,'#turn'),false,'gone sideways');await p.context().close()
  }
  // It is gone after four seconds there. In a match it is a card, for a second and a half. The page itself takes the time: a test on a busy computer looks late.
  const watch=()=>p.evaluate(()=>{const from=performance.now(),el=document.querySelector('#turn');window.after=0;new MutationObserver(()=>{if(!after&&el.classList.contains('gone'))after=performance.now()-from}).observe(el,{attributes:true})}),gone=()=>p.evaluate(()=>document.querySelector('#turn').classList.contains('gone')),left=async()=>{await p.waitForFunction(()=>after);return p.evaluate(()=>after)}
  p=await page(390,844,{init:()=>{window.born=0;addEventListener('DOMContentLoaded',()=>{born=performance.now()})}});await p.waitForFunction(()=>document.querySelector('#turn').classList.contains('gone'),null,{polling:50});const title=await p.evaluate(()=>performance.now()-born);assert.ok(title>3700&&title<6500,'the chip goes after four seconds: '+title);await p.waitForTimeout(350);assert.equal(await sees(p,'#turn span'),false)
  await p.evaluate(()=>{loading.hidden=false;match(true)});await p.waitForTimeout(1900);assert.equal(await gone(),false,'the time does not run while loading')
  await watch();await p.evaluate(()=>{loading.hidden=true});await p.waitForTimeout(500);assert.ok((await box(p,'#turn')).w>200,'card');assert.equal(await sees(p,'#turn span'),true);await shot(p,'card')
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#turn')).pointerEvents),'none')
  const c=await box(p,'#turn');assert.equal(await p.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('#turn'),[(c.l+c.r)/2,(c.t+c.b)/2]),false,'touches go through')
  const ms=await left();assert.ok(ms>1200&&ms<3000,'gone after a second and a half: '+ms);await p.waitForTimeout(350);assert.equal(await sees(p,'#turn span'),false)
  // Nobody has to read it twice: not after a turn, not on the title screen and not in the next match.
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(100);assert.equal(await sees(p,'#turn'),false);await p.setViewportSize({width:390,height:844});await p.waitForTimeout(600);assert.equal(await gone(),true,'not again after a turn')
  await p.evaluate(()=>match(false));await p.waitForTimeout(50);assert.equal(await gone(),true);await p.evaluate(()=>match(true));await p.waitForTimeout(50);assert.equal(await gone(),true,'nor in the next match');await p.context().close()
  // A touch takes it away at once.
  p=await page(390,844);await watch();await p.evaluate(()=>{match(true)});await p.waitForTimeout(300);assert.equal(await gone(),false);await p.touchscreen.tap(190,700);assert.equal(await gone(),true);await p.context().close()
  // Reduced motion: a still picture.
  p=await page(390,844,{motion:'reduce'});assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.turnPhone')).animationName),'none');await p.context().close()
  // Missing elements do no harm.
  p=await page(390,844,{init:()=>{}});await p.evaluate(async()=>{for(const i of ['turn','install','installSheet'])document.getElementById(i).remove();(await import('/install.mjs')).setupInstall({isLive:()=>false})})
  assert.deepEqual(errors,[])
  console.log('Rotate hint and Install button passed.')
}finally{await browser.close();server.close()}
