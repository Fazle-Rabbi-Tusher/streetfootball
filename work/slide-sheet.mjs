// Renders the slide tackle frame by frame, from the side and from the front, into snapshots/slide.jpg.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
page.on('pageerror',e=>console.error(e))
await page.goto(new URL('test.html',import.meta.url).href)
await page.$eval('#play',b=>b.click());await page.waitForSelector('#game')
await page.keyboard.press('Escape')
const result=await page.evaluate(()=>{
 const g=checkGame.game,v=checkGame.view
 const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=1040
 const c=sheet.getContext('2d'),cam=v.camera,r=v.renderer
 const log=[]
 function setup(){
   g.restart(0)
   const p=g.user,o=g.players[g.n]
   g.owner=o;g.b.last=o
   p.x=-5.2;p.z=1;o.x=1.6;o.z=1;g.b.x=1.3;g.b.z=1;o.safe=0
   for(const q of g.players)if(q!==p&&q!==o){q.x=10*q.dir*-1;q.z=4;q.stun=9}
   o.stun=0
   v.draw(0,0,false);v.land.mirror.visible=false
 }
 function draw(n,front){
   const p=g.user
   cam.position.set(p.x+(front?2.6:.3),1.05,p.z+(front?.5:3.3))
   cam.lookAt(p.x+(front?0:.3),.55,p.z);cam.updateMatrixWorld()
   r.render(v.scene,cam)
   const canvas=r.domElement,h=canvas.height,w=canvas.width
   c.drawImage(canvas,w/2-h*120/260,0,h*240/260,h,n%8*240,Math.floor(n/8)*260,240,260)
   c.fillStyle='#fff';c.font='16px sans-serif';c.fillText((1.3-p.slide).toFixed(2)+'s',n%8*240+6,Math.floor(n/8)*260+18)
 }
 const move={x:1,z:0,sprint:true}
 let t=0
 function tick(k){
   g.update(1/120,k);g.update(1/120,k);t++
   for(const [i,pose] of v.poses.entries())pose(g,t/60,g.players[i],1/60)
   v.ball.position.set(g.b.x,g.b.y,g.b.z)
   v.shade.position.set(g.b.x,.018,g.b.z);v.sel.position.set(g.user.x,0,g.user.z)
 }
 for(const front of [false,true]){
   setup();g.phase='play'
   for(let i=0;i<30;i++)tick(move)
   log.push("gap "+(g.b.x-g.user.x).toFixed(2)+" owner "+g.owner?.i);g.action("slide",move)
   let n=front?16:0
   for(let i=0;i<96;i++){
     tick(i<40?move:{x:0,z:0})
     const p=g.user
     if(!front&&i%6===0)log.push([i,p.slide.toFixed(2),p.x.toFixed(2),Math.hypot(p.vx,p.vz).toFixed(1),g.owner?.i??'-',g.b.x.toFixed(2)].join(' '))
     if(i%6===2&&n<(front?32:16))draw(n++,front)
   }
 }
 return {img:sheet.toDataURL('image/jpeg',.9).split(',')[1],log}
})
fs.mkdirSync('snapshots',{recursive:true})
fs.writeFileSync('snapshots/slide.jpg',Buffer.from(result.img,'base64'))
console.log(result.log.join('\n'))
}finally{await browser.close()}
