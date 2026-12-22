// Renders the goalkeeper dive frame by frame, from in front and from the side, into snapshots/dive.jpg.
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
 const k=g.players[2*g.n],idle={x:0,z:0}
 // A shot from the edge of the area toward one side of the goal, at a chosen height.
 function setup(z,up){
   g.restart(0);g.phase='play'
   const o=g.players[g.n]
   for(const q of g.players)if(q!==k){q.x=6+q.i;q.z=5;q.stun=9}
   g.owner=null
   Object.assign(g.b,{x:k.x+9,z:0,y:.3,vx:-19,vz:z*19/9,vy:up,shot:true,last:o,free:.3,spin:0})
   v.draw(0,0,false);v.land.mirror.visible=false
 }
 function draw(n,side){
   cam.position.set(k.x+(side?.4:6.2),1.25,side?6.4:.0)
   cam.lookAt(k.x,.95,0);cam.updateMatrixWorld()
   r.render(v.scene,cam)
   const canvas=r.domElement,h=canvas.height,w=canvas.width
   c.drawImage(canvas,w/2-h*120/260,0,h*240/260,h,n%8*240,Math.floor(n/8)*260,240,260)
   c.fillStyle='#fff';c.font='16px sans-serif';c.fillText((1.3-k.dive).toFixed(2)+'s  z '+k.z.toFixed(2),n%8*240+6,Math.floor(n/8)*260+18)
 }
 let t=0
 function tick(){
   g.update(1/120,idle);g.update(1/120,idle);t++
   for(const [i,pose] of v.poses.entries())pose(g,t/60,g.players[i],1/60)
   v.ball.position.set(g.b.x,g.b.y,g.b.z)
   v.shade.position.set(g.b.x,.018,g.b.z)
 }
 // Row 1: low to his left. Row 2: high to his right. Rows 3 and 4: the same two from the side.
 let n=0
 for(const [z,up,side] of [[1.55,.6,0],[-1.5,4.6,0],[1.55,.6,1],[-1.5,4.6,1]]){
   setup(z,up)
   let started=-1
   for(let i=0;i<150&&n%8<8;i++){
     tick()
     if(started<0&&k.dive){started=i;log.push('dive: side '+k.diveZ+' height '+k.diveY.toFixed(2)+' travel '+k.diveLeft.toFixed(2)+' speed '+k.diveV.toFixed(1))}
     if(started>=0&&(i-started)%9===1){draw(n++,side);if(n%8===0)break}
   }
   log.push('ended at z '+k.z.toFixed(2)+', owner '+(g.owner?.i??'-')+', phase '+g.phase+', saves '+g.saves[0])
   n=Math.ceil(n/8)*8
 }
 return {img:sheet.toDataURL('image/jpeg',.9).split(',')[1],log}
})
fs.mkdirSync('snapshots',{recursive:true})
fs.writeFileSync('snapshots/dive.jpg',Buffer.from(result.img,'base64'))
console.log(result.log.join('\n'))
}finally{await browser.close()}
