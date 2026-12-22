// Renders each goal celebration frame by frame, from the front and from the side, into
// snapshots/cel-knee.jpg, cel-siu.jpg and cel-twerk.jpg, and logs what touches the ground.
// Build its page first with: node build.mjs --test --out=test-a.html
// "node cel-sheet.mjs twerk 1 1.4" draws only one celebration, between two times.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {CELEBRATIONS} from './celebrate.mjs'
const [only,from,to]=process.argv.slice(2)
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
page.on('pageerror',e=>console.error(e))
await page.goto(new URL('test-a.html',import.meta.url).href)
await page.$eval('#play',b=>b.click());await page.waitForSelector('#game')
await page.keyboard.press('Escape')
fs.mkdirSync('snapshots',{recursive:true})
for(const [name,{time}] of Object.entries(CELEBRATIONS))if(!only||only===name){
 const result=await page.evaluate(({name,time,from,to})=>{
 const g=checkGame.game,v=checkGame.view,p=g.user,pose=v.poses[p.i]
 const sheet=document.createElement('canvas');sheet.width=2560;sheet.height=920
 const c=sheet.getContext('2d'),cam=v.camera,r=v.renderer,log=[]
 // The travel that match.mjs gives him along the direction he faces.
 const travel=t=>name==='knee'?3.2*(1-(1-Math.min(1,t/1.6))**2):name==='siu'?Math.min(1,t/.45):0
 function draw(n,front,t){
   const x=p.x,z=p.z
   // The jump ends with his back to where he was heading, so it is seen from that side.
   if(front)cam.position.set(x+(name==='siu'?-2.7:2.7),1.35,z+2.4);else cam.position.set(x,1.05,z+3.6)
   cam.lookAt(x,.92,z);cam.updateMatrixWorld()
   r.render(v.scene,cam)
   const canvas=r.domElement,h=canvas.height,w=canvas.width,cw=h*320/460
   c.drawImage(canvas,w/2-cw/2,0,cw,h,n%8*320,Math.floor(n/8)*460,320,460)
   c.fillStyle='#fff';c.font='20px sans-serif';c.fillText(t.toFixed(2)+'s',n%8*320+8,Math.floor(n/8)*460+22)
 }
 // Lowest skinned point of the figure above the pitch.
 function lowest(){
   const mesh=pose.group.children.find(m=>m.isSkinnedMesh),a=mesh.geometry.attributes.position
   pose.group.updateMatrixWorld(true);mesh.skeleton.update()
   const q=p0.clone();let low=9
   for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i);mesh.applyBoneTransform(i,q);mesh.localToWorld(q);low=Math.min(low,q.y)}
   return low
 }
 const p0=pose.group.position
 for(const front of [true,false]){
   g.restart(0);v.draw(0,0,false);v.land.mirror.visible=false
   g.phase='goal';g.goalTeam=p.team;g.owner=null
   for(const q of g.players)if(q!==p){q.x=-14;q.z=5+q.i*.3}
   Object.assign(p,{x:-2,z:0,angle:Math.PI/2,vx:0,vz:0,cel:'',celT:0})
   g.b.x=8;g.b.z=-3;v.ball.position.set(8,.2,-3);v.sel.visible=v.target.visible=v.shade.visible=false
   const step=1/60,total=Math.round(time*60),a=Math.round((from??0)*60),b=Math.round((to??time)*60)
   // Twerk frames are half a beat apart, so that they show the hips at the top and at the bottom.
   const frames=Array.from({length:8},(_,i)=>Math.round(a+(b-a)*(from===undefined?(i+.5):i)/(from===undefined?8:7)+(name==='twerk'?i%2?9:3:0)))
   for(let i=0;i<20;i++)for(const [j,f] of v.poses.entries())f(g,i/60,g.players[j],step)
   let n=front?0:8,last=null,jump=0,when=0,low=9,lowAt=0,lows=[]
   const bones=pose.group.children.find(m=>m.isSkinnedMesh).skeleton.bones
   for(let i=0;i<=total+12;i++){
     const t=Math.min(i/60,time)
     p.cel=i<total?name:'';p.celT=i<total?t:0;p.x=-2+travel(t)
     for(const [j,f] of v.poses.entries())f(g,i/60,g.players[j],step)
     while(n<(front?8:16)&&frames[n%8]===i)draw(n++,front,t)
     if(!front){
       const now=bones.map(b=>b.quaternion.clone())
       if(last)for(const [k,q] of now.entries()){const d=q.angleTo(last[k]);if(d>jump){jump=d;when=i+' bone '+k}}
       last=now
       const y=lowest();if(y<low){low=y;lowAt=t}
       if(i%6===0)lows.push(t.toFixed(1)+':'+(y*100).toFixed(1))
     }
   }
   if(!front)log.push(name+': fastest joint '+jump.toFixed(2)+' rad in a frame, at frame '+when,' lowest point '+(low*100).toFixed(1)+' cm at '+lowAt.toFixed(2)+'s',' lowest point by time (cm) '+lows.join(' '))
 }
 return {img:sheet.toDataURL('image/jpeg',.9).split(',')[1],log}
 },{name,time,from:from&&+from,to:to&&+to})
 fs.writeFileSync('snapshots/cel-'+name+(from?'-part':'')+'.jpg',Buffer.from(result.img,'base64'))
 console.log(result.log.join('\n'))
}
}finally{await browser.close()}
