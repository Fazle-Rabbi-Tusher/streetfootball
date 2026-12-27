// The player's goalkeeper in the browser: the hint, the button labels and the three choices.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const errors=[]
// Give the ball to the player's goalkeeper, with the opponents far away.
const hold=page=>page.evaluate(()=>{
  const g=checkGame.game,k=g.players[2*g.n]
  g.phase='play';g.pending=null;g.air=null
  for(const p of g.team(1))Object.assign(p,{x:10,z:p.role*2-2,stun:60})
  g.gain(k)
})
const state=page=>page.evaluate(()=>{const g=checkGame.game,k=g.players[2*g.n];return {own:g.owner===k,hands:k.hands,hint:document.querySelector('#keeperHint').hidden?'':document.querySelector('#keeperHint').textContent,rec:g.receiver?.team,by:+g.b.y.toFixed(2)}})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('test.html',import.meta.url).href)
  await page.click('#play');await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  await hold(page);await page.waitForFunction(()=>!document.querySelector('#keeperHint').hidden,null,{timeout:4000})
  let s=await state(page)
  assert.ok(s.own&&s.hands,'in his hands: '+JSON.stringify(s));assert.match(s.hint,/Goalkeeper:  A  Throw  •  S  Put it down  •  Q  Long kick/)
  assert.equal(await page.textContent('#passLabel'),'Throw');assert.equal(await page.textContent('#kickLabel'),'Drop')
  // The picture can take a while, and he only waits four seconds: so he is given the ball afresh.
  await page.screenshot({path:'snapshots/keeper-hold.jpg',type:'jpeg',quality:82});await hold(page);await page.waitForTimeout(300)
  // S puts the ball down, once, however long the key is held. On a busy computer the game runs slowly, and the ball falls slowly too.
  await page.keyboard.down('s');await page.waitForTimeout(500);await page.waitForFunction(()=>checkGame.game.b.y<.3,null,{timeout:3000});await page.keyboard.up('s')
  s=await state(page)
  assert.ok(s.own&&!s.hands&&s.by<.4,'put down: '+JSON.stringify(s));assert.match(s.hint,/A  Pass  •  S  Long kick/)
  await page.screenshot({path:'snapshots/keeper-down.jpg',type:'jpeg',quality:82})
  // A passes it to a team-mate.
  await page.keyboard.press('a');await page.waitForTimeout(400)
  s=await state(page)
  assert.ok(!s.own&&s.hint==='','passed: '+JSON.stringify(s))
  // From the hands: A throws at once, Q kicks long.
  await hold(page);await page.waitForTimeout(300);await page.keyboard.press('a');await page.waitForTimeout(80)
  s=await state(page);assert.ok(!s.own&&s.rec===0,'thrown: '+JSON.stringify(s))
  await page.waitForTimeout(1500);await hold(page);await page.waitForTimeout(300);await page.keyboard.press('q');await page.waitForTimeout(700)
  s=await state(page);assert.ok(!s.own,'kicked: '+JSON.stringify(s))
  await page.close()
  // Phone: the buttons carry the words.
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const phone=await ctx.newPage();phone.on('pageerror',e=>errors.push(e.message))
  await phone.goto(new URL('test.html',import.meta.url).href)
  await phone.tap('#play');await phone.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  await hold(phone);await phone.waitForTimeout(500)
  const text=k=>phone.textContent(`[data-key=${k}]`)
  assert.deepEqual([await text('pass'),await text('shoot'),await text('lob')],['Throw','Drop','Kick'])
  await phone.screenshot({path:'snapshots/keeper-phone.jpg',type:'jpeg',quality:82});await hold(phone);await phone.waitForTimeout(300)
  await phone.tap('[data-key=shoot]');await phone.waitForTimeout(400)
  s=await state(phone);assert.ok(s.own&&!s.hands,'dropped on a phone')
  assert.deepEqual([await text('pass'),await text('shoot')],['Pass','Kick'])
  await phone.tap('[data-key=pass]');await phone.waitForTimeout(400)
  s=await state(phone);assert.ok(!s.own,'passed on a phone')
  assert.deepEqual(errors,[])
  console.log('Goalkeeper choices on a computer and a phone passed.')
}finally{await browser.close()}
