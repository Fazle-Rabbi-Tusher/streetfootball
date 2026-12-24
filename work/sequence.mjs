import {chromium} from 'playwright-core'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
page.on('pageerror',e=>console.error(e))
await page.goto(new URL('test.html',import.meta.url).href)
await page.click('#play');await page.waitForSelector('#game')
await page.keyboard.press('Escape')
// Twelve moments of a run and twelve of a held shot, close up from the side. Duels are off, so the match runs at full speed.
const result=await page.evaluate(()=>{
 const g=checkGame.game,v=checkGame.view,step=checkGame.step,sheet=document.createElement('canvas');sheet.width=1440;sheet.height=1040
 const c=sheet.getContext('2d'),move={x:1,z:0,sprint:true},still={x:0,z:0}
 checkGame.manual=true;g.duels=false
 const set=()=>{g.restart(0);g.phase='play';for(const q of g.players)if(q!==g.user)Object.assign(q,{z:-6-q.i*.3,stun:9})}
 function draw(n,front=false){
   const p=g.user,canvas=v.renderer.domElement;v.director.hold={at:[p.x+(front?3.2:0),1.1,p.z+(front?.14:3.3)],look:[p.x+(front?0:.2),.8,p.z],fov:36}
   v.draw(0,0,3);const w=canvas.width,h=canvas.height;c.drawImage(canvas,w/2-h*120/260,0,h*240/260,h,n%6*240,Math.floor(n/6)*260,240,260)
 }
 set();step(1,still);draw(0);draw(1,true)
 let n=2
 for(let i=0;i<55;i++){step(1,move);if(i>=13&&i%3===1&&n<12)draw(n++)}
 set()
 for(let i=0;i<49;i++){
   if(i===0)g.action('shoot',still)
   if(i===24)g.action('release',still)
   step(1,still);if([6,17,23,25,27,28,29,30,31,34,39,46].includes(i))draw(n++)
 }
 return sheet.toDataURL('image/jpeg',.93).split(',')[1]
})
fs.writeFileSync(new URL('sequence.jpg',import.meta.url),Buffer.from(result,'base64'))
}finally{await browser.close()}
