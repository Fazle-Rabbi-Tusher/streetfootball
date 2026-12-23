import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const prod=process.argv.includes('--prod')
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  page.on('pageerror',e=>console.error('PAGE ERROR',e))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,450))})
  await page.goto(new URL(prod?'dist/Goli Football.html':'test.html',import.meta.url).href)
  await page.evaluate(()=>document.fonts.ready)
  if(!await page.evaluate(()=>document.body.classList.contains('field')&&getComputedStyle(document.getElementById('cover')).backgroundImage.includes('data:image/webp')))throw Error('Field cover art missing')
  const shot=async name=>await page.screenshot({path:'snapshots/'+name+'.jpg',type:'jpeg',quality:95})
  const status=async()=>console.log(await page.evaluate(()=>{const g=window.checkGame?.game;return {status:document.querySelector('#dialog').innerText.slice(0,220),clock:document.querySelector('time').innerText,phase:g?.phase,pos:g?.user.x,owner:g?.owner?.name,draw:window.checkGame?.view?.renderer.info.render}}))
  await shot('title')
  await page.click('#how');await shot('controls');await page.keyboard.press('Escape')
  await page.click('#settings');await page.click('[data-val="1"][data-opt="minutes"]');await page.click('#okay')
  await page.click('#play')
  await page.waitForSelector('#loading',{state:'hidden',timeout:30000})
  await status();await shot('field')
  if(!await page.isVisible('#game'))throw Error('Unable to start')
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(777);await page.keyboard.up('ArrowRight')
  await page.keyboard.press('a');await page.waitForTimeout(619);await status()
  await page.keyboard.down('s');await page.waitForTimeout(330);await page.keyboard.up('s')
  await shot('match')
  // B goes from Live to Street, Follow and Wide.
  await page.keyboard.press('b');await page.waitForTimeout(980);await shot('street')
  await page.keyboard.press('b');await page.waitForTimeout(580);await shot('follow')
  await page.keyboard.press('b');await page.waitForTimeout(580);await shot('wide')
  await page.keyboard.press('Escape');await shot('pause')
  await page.click('[data-opt="wide"][data-val="3"]')
  await page.click('#again');await page.waitForSelector('#loading',{state:'hidden'})
  await page.keyboard.press('Escape');await page.click('#homeBtn')
  await page.click('#next');await page.click('#play');await page.waitForSelector('#loading',{state:'hidden'})
  await shot('city');await status()
  if(!prod){
    await page.evaluate(()=>{window.checkGame.game.time=.08;window.checkGame.game.phase='play'})
    await page.waitForSelector('#again',{timeout:5000})
    await shot('result');await page.click('#homeBtn')
    await page.setViewportSize({width:390,height:844});await shot('portrait')
  }
}finally{await browser.close()}
