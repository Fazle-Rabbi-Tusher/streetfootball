// A match on a phone without a network, played with real touches: the stick and a button at the same time, a shot, a trick, a lob, and the phone turned upright.
// Build the page first: node build.mjs --test
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)));fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']}),LONG={timeout:40000}
try{
  const page=await browser.newPage({offline:true,viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('test.html',import.meta.url).href+'?lang=en');await page.evaluate(()=>document.fonts.ready)
  const shot=name=>page.screenshot({path:'snapshots/phone-'+name+'.jpg',type:'jpeg',quality:85})
  await shot('title');await page.tap('#play');await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,LONG);await page.waitForSelector('#stick');await shot('kick-off')
  // The five buttons of a new player, and the one for the full screen.
  for(const key of ['sprint','pass','shoot','skill','lob'])assert.ok(await page.locator('[data-key="'+key+'"]').isVisible(),key+' button')
  assert.equal(await page.locator('#mobile button').count(),5);assert.ok(await page.locator('#full').isVisible(),'full screen button')
  const cdp=await page.context().newCDPSession(page),finger=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const at=async key=>{const r=await page.locator('[data-key="'+key+'"]').boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2,id:2}}
  // The ball at his feet at x, and nobody who could go in on him.
  const free=x=>page.evaluate(x=>{const g=checkGame.game,u=g.players[0];Object.assign(g,{phase:'play',duel:null,trick:null,pending:null,air:null,receiver:null,opening:false,josh:[0,0]});g.users[0]=u;g.owner=g.hit=u;for(const p of g.team(1))Object.assign(p,{x:-14,stun:9});Object.assign(u,{x,z:1,vx:0,vz:0,stun:0,bike:0,energy:1,next:null});Object.assign(g.b,{x:x+.45,z:1,y:.137,vx:0,vy:0,vz:0,shot:false})},x)
  // One thumb steers, the other one shoots: the scene begins at once, and a tap anywhere when the ball is in the gold scores.
  await free(4);await finger('touchStart',{x:150,y:280,id:1});await finger('touchMove',{x:200,y:280,id:1});await page.waitForFunction(()=>checkGame.game.user.x>4.4,null,LONG)
  await finger('touchStart',{x:200,y:280,id:1},await at('shoot'));assert.deepEqual(await page.evaluate(()=>{const {input:k,game:g}=checkGame;return [k.x>.8,g.duel?.kind,g.duel?.human[0]]}),[true,'shot',true]);await finger('touchEnd')
  await page.evaluate(()=>new Promise(done=>{const u=checkGame.game.duel,look=()=>{if(u.t>=u.beat[0]-.012){dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true,cancelable:true}));done()}else requestAnimationFrame(look)};look()}))
  await page.waitForFunction(()=>checkGame.game.phase==='goal',null,LONG);await shot('goal');assert.deepEqual(await page.evaluate(()=>[checkGame.game.stats[0].shots,checkGame.game.points[0]]),[1,1])
  // Alone, Skill is a street trick, and Lob plays the ball high to a friend.
  await free(-6);await page.tap('[data-key="skill"]');assert.ok(await page.evaluate(()=>!!checkGame.game.trick),'a trick');await page.waitForTimeout(250);await shot('trick');await page.waitForFunction(()=>!checkGame.game.trick,null,LONG)
  await free(-6);await page.tap('[data-key="lob"]');await page.waitForFunction(()=>checkGame.game.lobs[0]===1&&checkGame.game.b.y>1,null,LONG);await shot('lob')
  // Turned upright, after a new start from the pause menu.
  await page.tap('#pause');await page.tap('#again');await page.waitForFunction(()=>document.querySelector('#loading').hidden&&checkGame.game.points[0]===0,null,LONG)
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(400);await shot('upright')
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#mobile button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})),'every button is on the upright screen')
  assert.deepEqual(errors,[]);console.log('A match on a phone: stick and buttons together, a shot, a trick, a lob and the upright screen passed.')
}finally{await browser.close()}
