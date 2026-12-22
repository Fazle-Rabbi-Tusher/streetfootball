import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1152,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e))
 await page.goto(new URL('test.html',import.meta.url).href)
 await page.click('#settings');await page.click('[data-val="1"][data-opt="minutes"]');await page.click('#okay')
 await page.evaluate(()=>{
   const pad={connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
   dispatchEvent(new Event('gamepadconnected'))
   pad.buttons[0].pressed=true
   window.pad=pad
 })
 await page.waitForSelector('#game',{timeout:10000})
 await page.evaluate(()=>{
   const pad=window.pad
   pad.buttons[0].pressed=false
   window.firstPass=true
   window.count=0
   setInterval(()=>{
     const g=window.checkGame.game
     if(!g||g.phase==='end')return
     const b=g.b,p=g.user
     pad.buttons[0].pressed=false;pad.buttons[2].pressed=false;pad.buttons[7].pressed=true
     if(g.owner===p){
       const close=g.team(1).some(r=>Math.hypot(p.x-r.x,p.z-r.z)<2.15)
       pad.axes=[1,p.z>2?-.5:.16]
       if(g.charging)pad.axes=[.17,p.z>0?-1:1]
       pad.buttons[1].pressed=p.x>2&&g.charge<.61
       if(window.firstPass){pad.axes=[-.5,1];pad.buttons[0].pressed=true;window.firstPass=false}
       else if(close&&p.x<2)pad.buttons[2].pressed=true
     }else{
       let x=b.x-p.x,z=b.z-p.z,m=Math.hypot(x,z)||1
       pad.axes=[x/m,z/m];pad.buttons[1].pressed=m<1.27&&g.owner!==null
     }
     window.count++
   },75)
 })
 await page.waitForFunction(()=>window.checkGame.game.points[0]+window.checkGame.game.points[1]>0,null,{timeout:50000})
 await page.screenshot({path:'work/goal.jpg',quality:93})
 await page.waitForSelector('#again',{timeout:150000})
 await page.screenshot({path:'work/played.jpg',quality:93})
 const results=await page.evaluate(()=>({time:checkGame.game.time,score:checkGame.game.points,stats:checkGame.game.stats,frames:checkGame.view.renderer.info.render.frame,steps:window.count}))
 console.log('Simulated controller, real-time match',results,errors)
 assert.equal(results.time,0);assert.ok(results.stats[0].passes>0);assert.ok(results.stats[0].shots>0);assert.deepEqual(errors,[])
}finally{await browser.close()}
