// Film strips of the special moves, played by the real match rules: bicycle kick, header, volley, first-time shot,
// ball roll and body feint. Saved in snapshots/finish-*.jpg. Build its page first: node build.mjs --test --out=test-c.html
//   node finish-sheet.mjs [bike head volley first roll feint] [--look=0] [--page=test-c.html] [--tag=before-] [--view=side|front|game]
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const args=process.argv.slice(2),flag=(n,d)=>args.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)??d
const parts=args.filter(a=>!a.startsWith('--')),list=parts.length?parts:['bike','head','volley','first','roll','feint']
const look=+flag('look',0),tag=flag('tag',''),seen=flag('view','side')
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-first-run','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
const p=await browser.newPage({viewport:{width:960,height:720}});let faults=0
p.on('pageerror',e=>{faults++;console.error(e.message)});p.on('console',m=>{if(m.type()==='error'){faults++;console.error(m.text().slice(0,600))}})
await p.addInitScript(look=>{localStorage['goli-prefs-1']=JSON.stringify({sound:0,lang:'en',wide:3,pitch:2,look,time:0});let s=77;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)},look)
await p.goto(new URL(flag('page','test-c.html'),import.meta.url).href);await p.evaluate(()=>document.querySelector('#play').click())
await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:25000})
for(const kind of list){
  const data=await p.evaluate(([kind,seen])=>{
    const g=checkGame.game,v=checkGame.view,r=v.renderer
    window.real??=g.update.bind(g);window.draw??=v.draw.bind(v);g.update=()=>{};v.draw=()=>{}
    const N={x:0,z:0},X=Math.abs(g.keeper(1).x)+.5,air={bike:'skill',head:'lob',volley:'shoot'}[kind]
    let clock=5
    g.restart(0);g.phase='play';g.time=170;g.air=g.volley=g.pending=null
    const u=g.team(0)[0],m=g.team(0)[1]
    const park=()=>{for(const q of g.players)if(q!==u&&(q!==m||kind==='roll'||kind==='feint'))Object.assign(q,{x:-12+q.i*.6,z:-7,vx:0,vz:0,stun:0,wait:9,rethink:9})}
    const facing=()=>{g.users[0]=u}
    const cells=[],cols=8,W=300,H=300
    const c=document.createElement('canvas'),x=c.getContext('2d')
    const step=(key=N)=>{park();facing();real(1/120,key);real(1/120,key);clock+=1/60;draw(1/60,clock,3)}
    const snap=text=>{
      if(seen==='front'){const cam=v.camera;cam.position.set(u.x+5.2,1.35,u.z);cam.fov=36;cam.updateProjectionMatrix();cam.lookAt(u.x,.9,u.z);cam.updateMatrixWorld();r.render(v.scene,cam)}
      if(seen==='side'){const cam=v.camera;cam.position.set(u.x+.2,1.25,u.z+5.4);cam.fov=34;cam.updateProjectionMatrix();cam.lookAt(u.x+.2,.98,u.z);cam.updateMatrixWorld();r.render(v.scene,cam)}
      const s=r.domElement,k=Math.min(s.width,s.height),one=document.createElement('canvas');one.width=W;one.height=H
      const o=one.getContext('2d');o.imageSmoothingQuality='high'
      if(seen!=='game')o.drawImage(s,(s.width-k)/2,(s.height-k)/2,k,k,0,0,W,H)
      else{const [px,py]=v.project(u.x,.9,u.z),f=s.width/s.clientWidth,q=230*f;o.drawImage(s,px*f-q/2,py*f-q/2,q,q,0,0,W,H)}
      o.fillStyle='#000a';o.fillRect(0,0,150,19);o.fillStyle='#fff';o.font='13px sans-serif';o.fillText(text,5,14);cells.push(one)
    }
    if(kind==='roll'||kind==='feint'){
      Object.assign(u,{x:-4,z:0,energy:1});Object.assign(g.b,{x:-3.5,z:0,y:.137,vx:0,vy:0,vz:0});g.gain(u)
      const run={x:1,z:0};for(let i=0;i<60;i++)step(run)
      const f=kind==='roll'?'roll':'skill';g.action(f,kind==='roll'?{x:1,z:1}:run)
      for(let i=0;i<48;i++){step(run);if(i%3===0)snap(((i+1)/60).toFixed(2)+' s')}
    }else{
      Object.assign(u,{x:X-8,z:.6,vx:0,vz:0,angle:Math.PI/2});Object.assign(m,{x:X-13.5,z:kind==='first'?3.6:4.6,vx:0,vz:0});Object.assign(g.b,{x:m.x+.4,z:m.z,y:.137,vx:0,vy:0,vz:0});g.owner=m;g.lock=0
      for(let i=0;i<20;i++){park();draw(1/60,clock+=1/60,3)}
      g.pass(m,0,0,u,!!air)
      let done=false,hit=-1;const pics=[]
      for(let i=0;i<170;i++){
        step();const t=g.arrival(u)
        if(!done&&t!==null&&t<.1){g.action(air||'shoot',N);done=true}
        if(done){pics.push(1);if(hit<0&&g.b.shot)hit=pics.length;if((pics.length-1)%3===0&&cells.length<24)snap((pics.length/60).toFixed(2)+' s'+(hit===pics.length||hit>0&&hit>pics.length-3?' HIT':''))}
        if(cells.length>=24)break
      }
    }
    c.width=cols*W;c.height=Math.ceil(cells.length/cols)*H
    cells.forEach((e,i)=>x.drawImage(e,i%cols*W,Math.floor(i/cols)*H))
    return c.toDataURL('image/jpeg',.88).split(',')[1]
  },[kind,seen])
  const f='snapshots/finish-'+tag+kind+(look?'-painted':'')+(seen==='side'?'':'-'+seen)+'.jpg'
  fs.writeFileSync(f,Buffer.from(data,'base64'));console.log(f)
}
await browser.close();process.exitCode=faults?1:0
