import {chromium} from 'playwright-core'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
page.on('pageerror',e=>console.error(e))
await page.goto(new URL('test.html',import.meta.url).href)
await page.click('#play');await page.waitForSelector('#game')
await page.keyboard.press('Escape')
const result=await page.evaluate(()=>{
 const g=checkGame.game,v=checkGame.view
 const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=1040
 const c=sheet.getContext('2d'),cam=v.camera,r=v.renderer
 const set=()=>{
   g.restart(0)
   for(const [i,q] of g.team(1).entries()){q.x=12-i;q.z=-3-i;q.stun=4}
   v.draw(0,0,false);v.land.mirror.visible=false
 }
 function draw(n,front=false){
   const p=g.user
   cam.position.set(p.x+(front?2.1:0),1.23,p.z+(front?.14:2.93))
   cam.lookAt(p.x+(front?0:.11),.866,p.z);cam.updateMatrixWorld()
   r.render(v.scene,cam)
   const canvas=r.domElement,h=canvas.height,w=canvas.width
   c.drawImage(canvas,w/2-h*120/260,0,h*240/260,h,n%6*240,Math.floor(n/6)*260,240,260)
 }
 const move={x:1,z:0,sprint:true},still={x:0,z:0}
 function tick(k,t){
   g.update(1/120,k);g.update(1/120,k)
   for(const [i,pose] of v.poses.entries())pose(g,t/60,g.players[i],1/60)
   v.ball.position.set(g.b.x,g.b.y,g.b.z)
   v.shade.position.set(g.b.x,.018,g.b.z);v.sel.position.set(g.user.x,0,g.user.z)
 }
 set();draw(0);draw(1,true)
 let n=2
 for(let i=0;i<55;i++){
   tick(move,i)
   if(i>=13&&i%3===1&&n<12)draw(n++)
 }
 set()
 for(let i=0;i<49;i++){
   if(i===0)g.action('shoot',still)
   if(i===24)g.action('release',still)
   tick(still,i)
   if([6,17,23,25,27,28,29,30,31,34,39,46].includes(i))draw(n++)
 }
 return sheet.toDataURL('image/jpeg',.93).split(',')[1]
})
fs.writeFileSync(new URL('sequence.jpg',import.meta.url),Buffer.from(result,'base64'))
}finally{await browser.close()}
