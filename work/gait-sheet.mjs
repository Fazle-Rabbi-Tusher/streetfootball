// Renders one full stride of the walk, the jog and the sprint from the side (snapshots/gait-walk.jpg,
// gait-jog.jpg, gait-sprint.jpg), all three from the front (gait-front.jpg), a run from a stand to a
// sprint and back (gait-blend.jpg) and a second of dribbling (gait-dribble.jpg), and prints measurements.
// Build its page first with: node build.mjs --test --out=test-a.html
// "node gait-sheet.mjs before-" saves gait-before-walk.jpg and so on instead.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const tag=process.argv[2]||''
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
page.on('pageerror',e=>console.error(e))
await page.goto(new URL('test-a.html',import.meta.url).href)
await page.$eval('#play',b=>b.click());await page.waitForSelector('#game')
await page.keyboard.press('Escape')
const {images,log}=await page.evaluate(()=>{
 const g=checkGame.game,v=checkGame.view,p=g.players[0],pose=v.poses[0]
 const cam=v.camera,r=v.renderer,tau=Math.PI*2,step=1/60,log=[],images={}
 const mesh=pose.group.children.find(m=>m.isSkinnedMesh),bones=mesh.skeleton.bones
 const names=['pelvis','spine','head','hip R','knee R','foot R','shoulder R','elbow R','hand R','hip L','knee L','foot L','shoulder L','elbow L','hand L']
 const feet=[bones[5],bones[11]],V=pose.group.position.constructor
 let t=0,ball=false,canvas,c,W,H
 function sheet(cols,rows,w=340,h=440){
   canvas=document.createElement('canvas');W=w;H=h;canvas.width=cols*w;canvas.height=rows*h;c=canvas.getContext('2d')
 }
 const save=name=>images[name]=canvas.toDataURL('image/jpeg',.9).split(',')[1]
 function setup(withBall){
   g.restart(0);g.phase='play';ball=withBall;p.energy=1;p.tired=false;p.phase=0
   p.x=-9;p.z=3;v.draw(0,0,false);v.land.mirror.visible=false
   v.sel.visible=v.target.visible=false;for(const f of v.poses)f.group.visible=f===pose;v.shade.visible=v.ball.visible=ball
   if(!ball)g.owner=null
 }
 function tick(k){
   // Everyone else is stunned in a far corner, and without a ball to dribble it lies out of reach.
   for(const q of g.players)if(q!==p){q.x=13;q.z=-6+q.i;q.stun=9}
   g.switchWait=[9,9];g.callWait=[9,9]
   if(!ball){g.owner=null;g.lock=9;Object.assign(g.b,{x:p.x+4*(p.x<0?1:-1),z:-5,y:.1,vx:0,vy:0,vz:0})}
   g.update(1/120,k);g.update(1/120,k);t++
   pose(g,t/60,p,step)
   v.ball.position.set(g.b.x,g.b.y,g.b.z);v.shade.position.set(g.b.x,.018,g.b.z)
 }
 function draw(n,cols,front,text){
   const x=pose.group.position.x,z=pose.group.position.z
   if(front)cam.position.set(x+3.05,1.0,z);else cam.position.set(x,1.0,z+3.05)
   cam.lookAt(x,.93,z);cam.updateMatrixWorld();r.render(v.scene,cam)
   const s=r.domElement,h=s.height,cw=h*W/H,X=n%cols*W,Y=Math.floor(n/cols)*H
   c.drawImage(s,s.width/2-cw/2,0,cw,h,X,Y,W,H)
   c.fillStyle='#000a';c.fillRect(X,Y,W,28);c.fillStyle='#fff';c.font='19px sans-serif';c.fillText(text,X+8,Y+20)
 }
 // Heel and toe of the sole, which is flat on the pitch when both are about 5 mm up.
 function sole(foot){
   return [[0,-.068,-.055],[0,-.066,.192]].map(a=>foot.localToWorld(new V(...a)))
 }
 function lowest(){
   mesh.skeleton.update();const a=mesh.geometry.attributes.position,q=new V();let low=9
   for(let i=0;i<a.count;i+=2){q.fromBufferAttribute(a,i);mesh.applyBoneTransform(i,q);mesh.localToWorld(q);low=Math.min(low,q.y)}
   return low
 }
 const cm=x=>(x*100).toFixed(1)
 function meter(){
   let last=null,old=[null,null],n=0,air=0,both=0,peak=0,lo=9,hi=0,low=9,jump=0,where='',speed=0,maxLift=0
   const slides=[[],[]],run=[0,0],knee=[0,9],per={}
   return {
     add(skin=true){
       pose.group.updateMatrixWorld(true);n++;speed+=Math.hypot(p.vx,p.vz)
       const s=feet.map(sole),h=s.map(q=>Math.min(q[0].y,q[1].y)),down=h.map(y=>y<.013)
       peak=Math.max(peak,Math.min(...h));if(!down[0]&&!down[1])air++;if(down[0]&&down[1])both++
       for(const i of [0,1]){
         const k=s[i][0].y<s[i][1].y?0:1
         if(down[i]&&old[i]?.down)run[i]+=Math.hypot(s[i][k].x-old[i].s[k].x,s[i][k].z-old[i].s[k].z)
         if(!down[i]&&old[i]?.down){slides[i].push(run[i]);run[i]=0}
         old[i]={down:down[i],s:s[i]};maxLift=Math.max(maxLift,feet[i].getWorldPosition(new V()).y)
       }
       const y=bones[0].getWorldPosition(new V()).y;lo=Math.min(lo,y);hi=Math.max(hi,y)
       const bend=2*Math.atan2(bones[4].quaternion.x,bones[4].quaternion.w)
       knee[0]=Math.max(knee[0],bend);knee[1]=Math.min(knee[1],bend)
       if(skin)low=Math.min(low,lowest())
       const now=bones.map(b=>b.quaternion.clone())
       if(last)now.forEach((q,i)=>{const d=q.angleTo(last[i]);per[names[i]]=Math.max(per[names[i]]||0,d);if(d>jump){jump=d;where=names[i]+' at frame '+n}})
       last=now
     },
     report(name){
       const all=[...slides[0].slice(1),...slides[1].slice(1)],mean=all.reduce((a,b)=>a+b,0)/(all.length||1)
       log.push(name+': speed '+(speed/n).toFixed(2)+' m/s, foot slide '+cm(mean)+' cm a step (worst '+cm(Math.max(0,...all))+
         '), both feet off '+(100*air/n).toFixed(0)+'% of the time (lower one up to '+cm(peak)+' cm), both down '+(100*both/n).toFixed(0)+
         '%, pelvis travel '+cm(hi-lo)+' cm, ankle up to '+cm(maxLift)+' cm, knee '+(knee[1]*57.3).toFixed(0)+'-'+(knee[0]*57.3).toFixed(0)+
         ' deg, fastest joint '+(jump*57.3).toFixed(1)+' deg a frame ('+where+'), lowest point '+cm(low)+' cm')
     }
   }
 }
 const gaits={walk:{x:.33,z:0},jog:{x:1,z:0},sprint:{x:1,z:0,sprint:true},'phone half stick':{x:.5,z:0},'close control':{x:1,z:0,close:true}}
 const front=[]
 for(const [name,k] of Object.entries(gaits)){
   setup(false);for(let i=0;i<60;i++)tick(k)
   const m=meter();for(let i=0;i<420;i++){if(p.x>10)break;tick(k);m.add(i%2===0)}
   m.report(name)
   if(front.length>=18)continue
   for(const view of [false,true]){
     if(!view)sheet(6,2)
     setup(false);for(let i=0;i<45;i++)tick(k)
     const start=(Math.floor(p.phase/tau)+1)*tau,count=view?6:12
     let n=0
     while(n<count){
       tick(k)
       const u=(p.phase-start)/tau
       if(u+.5*p.vx*step/(.93+.345*p.vx)<n/count)continue
       if(view){draw(0,1,true,name+' '+Math.abs(u*100).toFixed(0)+'%');front.push(c.getImageData(0,0,W,H))}
       else draw(n,6,false,name+' '+Math.abs(u*100).toFixed(0)+'% of the stride');n++
     }
     if(!view){save(name);sheet(1,1)}
   }
 }
 sheet(6,3);front.forEach((f,i)=>c.putImageData(f,i%6*W,Math.floor(i/6)*H));save('front')
 // From a stand to a sprint and back to a stand.
 setup(false);sheet(8,2);for(let i=0;i<30;i++)tick({x:0,z:0})
 const m=meter();let n=0
 for(let i=0;i<=192;i++){
   const s=i/60,x=s<1.4?s/1.4:s<1.9?1:Math.max(0,1-(s-1.9)/1.1)
   tick({x,z:0,sprint:x>0});m.add(i%2===0)
   if(i%12===6&&n<16)draw(n++,8,false,s.toFixed(1)+'s  '+Math.hypot(p.vx,p.vz).toFixed(1)+' m/s')
 }
 m.report('stand to sprint to stand');save('blend')
 // A sudden start, a sudden stop and a turn, as a keyboard gives them.
 setup(false);p.x=-6;const q=meter();for(let i=0;i<30;i++)tick({x:0,z:0})
 for(let i=0;i<150;i++){tick(i<50?{x:1,z:0}:i<80?{x:0,z:0}:i<110?{x:0,z:-1}:{x:.7,z:-.7});q.add(false)}
 q.report('sudden start, stop and turn')
 // Dribbling: a jog with the ball, and how near the foot comes to it at each touch.
 setup(true);p.x=-7;Object.assign(g.b,{x:p.x+.5,z:p.z});g.owner=p;sheet(8,1);n=0
 let near=9,since=0,last=0;const touches=[]
 for(let i=0;i<100;i++){
   tick({x:1,z:0});pose.group.updateMatrixWorld(true)
   if(p.tap>last){if(since)touches.push(near);near=9;since=1}
   last=p.tap
   if(p.tap>.02){
     const f=feet[p.foot===1?1:0],b=new V(g.b.x,g.b.y,g.b.z)
     for(const z of [0,.05,.1,.15,.19])near=Math.min(near,f.localToWorld(new V(0,-.03,z)).distanceTo(b))
   }
   if(i>=40&&(i-40)%7===0&&n<8)draw(n++,8,false,((i-40)/60).toFixed(2)+'s'+(p.tap>.04?'  touch '+(p.foot>0?'L':'R'):''))
 }
 save('dribble');log.push('dribble at '+p.vx.toFixed(2)+' m/s: nearest foot to ball centre at each touch (cm) '+touches.map(cm).join(' ')+', owner '+g.owner?.i)
 return {images,log}
})
fs.mkdirSync('snapshots',{recursive:true})
for(const [name,data] of Object.entries(images))fs.writeFileSync('snapshots/gait-'+tag+name+'.jpg',Buffer.from(data,'base64'))
console.log(log.join('\n'))
}finally{await browser.close()}
