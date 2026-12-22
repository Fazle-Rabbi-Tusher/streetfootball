// Two browsers play each other through the room server (start it first: node server.mjs).
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
  const make=async()=>{
    const page=await browser.newPage({viewport:{width:960,height:540}})
    page.on('pageerror',e=>console.error('PAGE ERROR',e.message))
    // A ?server= link picks the room server. Set SERVER=default to test the address built into the game.
    const server=process.env.SERVER==='default'?'':'?server='+(process.env.SERVER||'localhost:8787')
    await page.goto(new URL('test.html'+server,import.meta.url).href)
    await page.click('#online')
    assert.equal(await page.locator('#server').count(),0,'no server address field')
    return page
  }
  const host=await make(),guest=await make()
  await host.click('#makeRoom')
  await host.waitForFunction(()=>/Room code: [A-Z]{4}/.test(document.querySelector('#netStatus').textContent))
  const code=(await host.textContent('#netStatus')).match(/Room code: ([A-Z]{4})/)[1]
  await guest.fill('#code',code.toLowerCase());await guest.click('#join')
  for(const p of [host,guest])await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  assert.equal(await guest.evaluate(()=>checkGame.game.mirror&&checkGame.game.side),1)
  // The guest (red, attacking left) kicks off second, so the host starts. Host passes, guest runs.
  await host.bringToFront()
  await host.keyboard.down('ArrowRight');await host.waitForTimeout(900);await host.keyboard.up('ArrowRight')
  await guest.bringToFront()
  const before=await guest.evaluate(()=>({x:checkGame.game.user.x,ball:checkGame.game.b.x,time:checkGame.game.time}))
  await guest.keyboard.down('ArrowLeft');await guest.waitForTimeout(1200);await guest.keyboard.up('ArrowLeft')
  const after=await guest.evaluate(()=>({x:checkGame.game.user.x,ball:checkGame.game.b.x,time:checkGame.game.time,phase:checkGame.game.phase}))
  const onHost=await host.evaluate(()=>({x:checkGame.game.users[1].x,k2:checkGame.net.k2,time:checkGame.game.time}))
  console.log({before,after,onHost})
  assert.ok(after.time<before.time,'guest clock follows the host')
  assert.ok(after.x<before.x-1,'guest player moved left on the guest screen')
  assert.ok(Math.abs(onHost.x-after.x)<1.5,'host and guest agree on the position')
  await guest.keyboard.press('s')
  await guest.screenshot({path:'snapshots/online-guest.jpg',type:'jpeg',quality:80})
  await host.bringToFront();await host.screenshot({path:'snapshots/online-host.jpg',type:'jpeg',quality:80})
  // A pause by one player stops the match for both; only that player can resume early, and only twice.
  const state=p=>p.evaluate(()=>({dialog:checkGame.dialog,time:checkGame.game.time,left:checkGame.halt.left,note:document.querySelector('#haltNote')?.textContent||''}))
  for(const round of [1,2]){
    await host.keyboard.press('Escape')
    await guest.waitForFunction(()=>checkGame.dialog==='pause')
    const [h0,g0]=[await state(host),await state(guest)]
    await host.waitForTimeout(700)
    const [h1,g1]=[await state(host),await state(guest)]
    assert.equal(h1.time,h0.time,'host clock stopped');assert.equal(g1.time,g0.time,'guest clock stopped')
    assert.equal(h1.left,2-round);assert.match(h1.note,/You paused/);assert.match(g1.note,/opponent paused/)
    await guest.bringToFront();await guest.keyboard.press('Escape');await guest.waitForTimeout(150)
    assert.equal((await state(guest)).dialog,'pause','the other player cannot resume')
    if(round===1)await guest.screenshot({path:'snapshots/online-paused.jpg',type:'jpeg',quality:80})
    await host.bringToFront();await host.click('#okay')
    await guest.waitForFunction(()=>checkGame.dialog==='')
    // The clock itself can be stopped by a goal restart, so check the pause has lifted on both sides.
    for(const p of [host,guest])assert.equal(await p.evaluate(()=>checkGame.halt.until),0,'match running again')
  }
  await host.keyboard.press('Escape');await host.waitForTimeout(500)
  const third=await state(host)
  assert.match(third.note,/used both/);assert.equal((await state(guest)).dialog,'','a third pause does not stop the match')
  await host.keyboard.press('Escape')
  // Leaving ends the match for the other player too.
  await guest.close()
  await host.waitForFunction(()=>checkGame.dialog==='gone',null,{timeout:8000})
  console.log('Online room, sync, guest control, shared pause and disconnect passed.')
}finally{await browser.close()}
