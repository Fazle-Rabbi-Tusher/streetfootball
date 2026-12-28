import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
 page.on('pageerror',e=>console.error(e))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,620))})
 await page.goto(new URL('test.html',import.meta.url).href)
 await page.click('#play');await page.waitForSelector('#game')
 const shot=async n=>await page.screenshot({path:'work/'+n+'.jpg',quality:96})
 await page.keyboard.press('w');await page.keyboard.press('s')
 await page.waitForFunction(()=>checkGame.game.b.y>1.2,null,{timeout:4000})
 await shot('flick')
 await page.waitForFunction(()=>checkGame.game.volleys[0],null,{timeout:4000})
 await shot('strike')
 const setup=async(kind)=>{
   await page.evaluate(kind=>{
     const g=checkGame.game;g.restart(0);g.phase='ready';g.delay=66
     const p=g.user,b=g.b
     if(kind==='goal'){
       p.x=7.9;p.z=1.23;b.x=8.47;b.z=1.23
       for(const [i,q] of g.team(1).entries()){q.x=5.6-i;q.z=i-1.3}
       Object.assign(g.keeper(1),{x:9,z:-5,stun:9})
     }
     if(kind==='mud'){
       p.x=1.33;p.z=.42;b.x=1.89;b.z=.43
       for(const [i,q] of g.team(1).entries()){q.x=11.8-i;q.z=1.2-i}
     }
   },kind)
   await page.waitForTimeout(580)
 }
 await setup('goal')
 await page.keyboard.down('s');await page.waitForTimeout(312);await page.keyboard.up('s')
 await page.waitForFunction(()=>checkGame.game.phase==='goal',null,{timeout:5000})
 await page.waitForTimeout(383);await shot('goalmouth');await page.waitForTimeout(690);await shot('net')
 console.log(await page.evaluate(()=>({net:checkGame.game.ripple,x:checkGame.game.b.x,goals:checkGame.game.points})))
 await setup('mud')
 await page.keyboard.down('ArrowRight');await page.keyboard.down('Shift')
 await page.waitForTimeout(456);await shot('mud');await page.waitForTimeout(156);await shot('sprint')
 await page.keyboard.up('Shift');await page.keyboard.up('ArrowRight')
 await setup('clear')
 await page.keyboard.press('q');await page.keyboard.press('s');await page.waitForTimeout(454);await shot('lob')
 await page.waitForTimeout(970)
 const skill=await page.evaluate(()=>({volleys:checkGame.game.volleys,lobs:checkGame.game.lobs}))
 console.log(skill)
 assert.equal(skill.volleys[0],2);assert.equal(skill.lobs[0],1)
}finally{await browser.close()}
