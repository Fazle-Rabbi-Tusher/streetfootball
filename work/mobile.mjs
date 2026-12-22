import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 page.on('pageerror',e=>console.error(e))
 await page.goto(new URL('test.html',import.meta.url).href)
 await page.evaluate(()=>document.fonts.ready)
 const shot=name=>page.screenshot({path:'work/'+name+'.jpg',quality:95})
 await shot('land')
 await page.tap('#play');await page.waitForSelector('#stick')
 await shot('mobile')
 const c=await page.context().newCDPSession(page)
 const pos=async(s,x=.5,y=.5)=>{const r=await page.locator(s).boundingBox();return{x:r.x+r.width*x,y:r.y+r.height*y}}
 const finger=async(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 const move=await pos('#stick',.5,.94)
 await finger('touchStart',[move]);await page.waitForTimeout(152)
 await finger('touchStart',[move,await pos('[data-key="shoot"]')])
 await page.waitForTimeout(238)
 console.log(await page.evaluate(()=>[checkGame.input,checkGame.game.charge,checkGame.game.user.x]))
 await finger('touchEnd',[]);await page.waitForTimeout(350)
 const shots=await page.evaluate(()=>checkGame.game.stats[0].shots)
 console.log({shots},await page.evaluate(()=>[checkGame.game.owner?.name,checkGame.input,checkGame.game.charging]))
 await page.tap('#pause');await page.tap('#again')
 await page.waitForSelector('#stick')
 await page.setViewportSize({width:390,height:844})
 await page.waitForTimeout(410);await shot('tall')
 assert.equal(shots,1)
}finally{await browser.close()}
