// Renders how the goalkeeper and the outfield players move, close up (snapshots/move-*.jpg), and prints
// measurements. Build its page first with: node build.mjs --test --out=test-d.html
//   node move-sheet.mjs [before-]      sheets and numbers ("before-" goes in front of the file names)
//   node move-sheet.mjs --only=shot    one sheet, no numbers        node move-sheet.mjs --stats   numbers only
// MATCH=path/to/match.mjs measures another copy of the rules.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const args=process.argv.slice(2),tag=args.find(a=>!a.startsWith('--'))||'',only=args.find(a=>a.startsWith('--only='))?.slice(7)||''
// ---- Computer against computer, on both pitch sizes, with the same random numbers every time.
if(!only){
  const {Match,DIVE,MOUTH}=await import(process.env.MATCH?pathToFileURL(process.env.MATCH).href:'./match.mjs')
  const real=Math.random
  class Auto extends Match{restart(s){super.restart(s);this.users=[null,null];if(this.delay===Infinity)this.delay=1}}
  const RUNS=+process.env.RUNS||60
  for(const size of process.env.SIZE?[+process.env.SIZE]:[3,5]){
    let slow=0,all=0,gslow=0,gall=0,far=0,dives=0,blocks=0,sum=0
    const goals=[0,0],shots=[0,0],saves=[0,0],passes=[0,0],hold=[0,0]
    for(let run=0;run<RUNS;run++){
      let seed=run*7919+size;Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      const m=new Auto(1,60,e=>{if(e==='dive')dives++;if(e==='spread')blocks++},false,false,size)
      while(m.phase!=='end'){
        m.update(1/120,{x:0,z:0})
        if(m.phase!=='play')continue
        for(const p of m.players){
          const v=Math.hypot(p.vx,p.vz)
          if(p.gk){gall++;if(v<.3)gslow++;if(p.dive)far=Math.max(far,Math.abs(p.z))}
          else{all++;sum+=v;if(v<.3)slow++}
        }
      }
      for(const t of [0,1]){goals[t]+=m.points[t];shots[t]+=m.stats[t].shots;saves[t]+=m.saves[t];passes[t]+=m.stats[t].passes;hold[t]+=m.stats[t].hold}
    }
    Math.random=real
    const per=a=>a.map(v=>(v/RUNS).toFixed(2)).join(' : ')
    console.log(size+' v '+size+', '+RUNS+' x 60 s: outfield players slower than 0.3 m/s '+(100*slow/all).toFixed(1)+'% of the time, mean speed '+(sum/all).toFixed(2)+' m/s, goalkeepers '+(100*gslow/gall).toFixed(1)+'%')
    console.log('  a match: goals '+per(goals)+', shots '+per(shots)+', saves '+per(saves)+', passes '+per(passes)+', seconds on the ball '+per(hold)+
      ', dives '+(dives/RUNS).toFixed(2)+', spread blocks '+(blocks/RUNS).toFixed(2)+', keeper at most '+far.toFixed(2)+' m from the middle in a dive (post '+MOUTH+')')
  }
}
if(args.includes('--stats'))process.exit()
const {chromium}=await import('playwright-core')
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({offline:true,viewport:{width:960,height:540}})
page.on('pageerror',e=>console.error(e))
await page.goto(new URL('test-d.html',import.meta.url).href)
await page.$eval('#play',b=>b.click());await page.waitForSelector('#game')
await page.keyboard.press('Escape')
const {images,log}=await page.evaluate(only=>{
 const g=checkGame.game,v=checkGame.view,cam=v.camera,r=v.renderer,step=1/60,log=[],images={},idle={x:0,z:0}
 let seed=5;Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const names=['pelvis','spine','head','hip R','knee R','foot R','shoulder R','elbow R','hand R','hip L','knee L','foot L','shoulder L','elbow L','hand L']
 const mesh=p=>v.poses[p.i].group.children.find(m=>m.isSkinnedMesh),bones=p=>mesh(p).skeleton.bones
 const V=v.poses[0].group.position.constructor
 const k=g.players[2*g.n],foe=g.players[g.n],user=g.players[0],goalX=k.x-.75
 let t=0,canvas,c,W,H,cols,n
 const want=name=>!only||only.split(',').includes(name)
 function sheet(cc,rows,w=320,h=300){cols=cc;W=w;H=h;n=0;canvas=document.createElement('canvas');canvas.width=cc*w;canvas.height=rows*h;c=canvas.getContext('2d')}
 const save=name=>images[name]=canvas.toDataURL('image/jpeg',.9).split(',')[1]
 function draw(at,from,text,fov=41){
   cam.position.set(at[0]+from[0],at[1]+from[1],at[2]+from[2]);cam.lookAt(...at);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();r.render(v.scene,cam)
   const s=r.domElement,h=s.height,cw=Math.min(s.width,h*W/H),ch=cw*H/W,X=n%cols*W,Y=Math.floor(n/cols)*H;n++
   c.drawImage(s,s.width/2-cw/2,h/2-ch/2,cw,ch,X,Y,W,H)
   c.fillStyle='#000a';c.fillRect(X,Y,W,24);c.fillStyle='#fff';c.font='16px sans-serif';c.fillText(text,X+6,Y+17)
 }
 // Everyone but the players named goes to a far corner and stays there.
 let cast=[],home=()=>{}
 function scene(...who){
   g.restart(0);g.phase='play';g.elapsed=1;cast=who;g.owner=null;v.draw(0,0,false);v.land.mirror.visible=false;v.sel.visible=v.target.visible=false
   for(const q of g.players)v.poses[q.i].group.visible=who.includes(q)
   park()
 }
 function park(){for(const q of g.players)if(!cast.includes(q)){q.x=q.gk?-goalX-.8:-goalX-2;q.z=q.gk?0:-5+q.i*.8;q.stun=9}}
 function tick(key=idle){
   park();g.switchWait=[9,9];g.callWait=[9,9]
   g.update(1/120,key);g.update(1/120,key);t++
   for(const q of g.players)v.poses[q.i](g,t/60,q,step)
   v.ball.position.set(g.b.x,g.b.y,g.b.z);v.shade.position.set(g.b.x,.018,g.b.z)
 }
 // The lowest point of a body and the fastest joint.
 let part=''
 function lowest(p){
   const m=mesh(p);m.updateMatrixWorld(true);m.skeleton.update();const a=m.geometry.attributes.position,q=new V();let low=9
   for(let i=0;i<a.count;i+=2){q.fromBufferAttribute(a,i);m.applyBoneTransform(i,q);m.localToWorld(q);if(q.y<low){low=q.y;part=names[m.geometry.attributes.skinIndex.getX(i)]}}
   return low
 }
 function watch(p){
   let last=null,low=9,lowAt=0,lowPart='',worst=0,where='',far=0,k=0
   return {add(skin=true){
     k++;if(skin){const l=lowest(p);if(l<low){low=l;lowAt=k/60;lowPart=part}}if(p.dive)far=Math.max(far,Math.abs(p.z))
     const now=bones(p).map(b=>b.quaternion.clone());now.push(v.poses[p.i].group.quaternion.clone())
     if(last)now.forEach((q,i)=>{const d=q.angleTo(last[i]);if(d>worst){worst=d;where=(names[i]||'whole body')+' at '+(k/60).toFixed(2)+' s'}})
     last=now
   },end(name){log.push(name+': lowest point '+(low*100).toFixed(1)+' cm ('+lowPart+' at '+lowAt.toFixed(2)+' s), fastest joint '+(worst*57.3).toFixed(0)+' deg a frame ('+where+')'+(far?', |z| up to '+far.toFixed(2):''))}}
 }
 // ---- Goalkeeper
 const near=[4.3,.55,1.9]
 if(want('keeper-ready')){
   scene(k);sheet(6,2)
   const w=watch(k)
   for(let i=0;i<270;i++){
     const s=i/60
     Object.assign(g.b,{x:goalX+8,z:4.2*Math.sin(s*1.5),y:.137,vx:0,vz:6.3*Math.cos(s*1.5),vy:0,free:.1,shot:false});g.lock=9;tick();w.add(i%3===0)
     if(i>=90&&(i-90)%15===0&&n<12)draw([goalX+1,.75,0],[4.6,.7,0],((i-90)/60).toFixed(2)+' s  z '+k.z.toFixed(2)+'  '+Math.hypot(k.vx,k.vz).toFixed(1)+' m/s')
   }
   w.end('keeper ready');save('keeper-ready')
 }
 // One shot from "far" metres out, at z and height, drawn at the times listed after the strike.
 function strike(name,label,far,z,y,speed,times,view=near,hands=0){
   scene(k,foe);for(let i=0;i<40;i++){Object.assign(g.b,{x:k.x+far,z:0,y:.137,vx:0,vz:0,vy:0,free:.1});g.lock=9;Object.assign(foe,{x:k.x+far+.5,z:.05,stun:9});tick()}
   const flight=far/speed;foe.stun=0;foe.wait=9
   const real=Math.random;Math.random=()=>hands?hands:.99
   g.launch(foe,-far,z-g.b.z,speed/Math.cos(Math.atan2(z,far)),(y-.137)/flight+4.905*flight,'shot')
   const w=watch(k);let m=0
   for(let i=0;m<times.length&&i<400;i++){
     if(i/60>=times[m]-1e-6){draw([k.x+.1,.7,k.z*.75],view,label+(i/60).toFixed(2)+' s'+(g.phase==='goal'?'  GOAL':g.owner===k?'  held':''));m++}
     if(i>14){foe.stun=9;foe.x=k.x+far;foe.z=5}
     tick();w.add(i%2===0)
   }
   Math.random=real
   w.end(name);log.push('   after it: '+(g.phase==='goal'?'goal':g.owner===k?'held by the keeper':'loose')+', keeper z '+k.z.toFixed(2)+', saves '+g.saves[0])
 }
 const full=[0,.08,.16,.24,.32,.4,.48,.56,.68,.8,.95,1.1,1.25,1.4,1.6,1.9]
 if(want('keeper-low')){sheet(8,2);strike('low dive','',8.5,1.35,.25,14.5,full,near,.6);save('keeper-low')}
 if(want('keeper-high')){sheet(8,2);strike('high dive','',8.5,-1.4,1.55,14.5,full,[4.3,.55,-1.9],.1);save('keeper-high')}
 if(want('keeper-block')){sheet(6,2);strike('close shot','',3,.55,.3,17,[0,.06,.12,.18,.25,.33,.42,.55,.7,.85,1,1.2],near,.1);save('keeper-block')}
 if(want('keeper-beaten')){sheet(8,2);strike('beaten','',7,1.42,.45,23,[0,.1,.18,.26,.34,.42,.52,.65,.8,1,1.2,1.4,1.6,1.8,2,2.2]);save('keeper-beaten')}
 // ---- Outfield. The camera travels with him, side-on.
 const side=p=>{const o=v.poses[p.i].group.position;return [o.x,.92,o.z]}
 function carry(p,x,z,key,frames){
   scene(p);g.users=[p,null];Object.assign(p,{x,z,vx:0,vz:0,angle:Math.PI/2,fx:1,fz:0,energy:1});Object.assign(g.b,{x:x+.45,z,y:.137,vx:0,vy:0,vz:0});g.owner=p
   for(let i=0;i<frames;i++)tick(key)
 }
 function kick(label,action,release,hold,key,w){
   carry(user,-4,3,key,50)
   g.action(action,key);for(let i=0;i<hold;i++){tick(key);w.add(false)}
   if(release)g.action(release,key)
   // Twelve frames: from just before the strike to running on.
   const shots=[];let struck=-1,i=0
   const times=[-.12,-.07,-.03,0,.05,.1,.16,.22,.3,.4,.52,.68]
   // The strike comes a moment after the button, so the frames before it are taken from a first pass.
   const lead=(()=>{return g.pending?Math.round(g.pending.span*60):5})()
   for(let m=0;m<12&&i<120;i++){
     if((i-lead)/60>=times[m]-1e-6){draw(side(user),[0,.15,3.6],label+'  '+((i-lead)/60).toFixed(2)+' s'+(g.owner===user?'':'  struck'),38);m++;if(m<12&&(i-lead)/60>=times[m]-1e-6)m++}
     tick(key);w.add(i%2===0)
   }
 }
 if(want('shot')){
   sheet(6,4);let w=watch(user);kick('soft','shoot','release',4,{x:.75,z:0},w);w.end('soft shot');n=12
   w=watch(user);kick('full','shoot','release',42,{x:.75,z:0},w);w.end('full shot');save('shot')
 }
 if(want('pass')){
   sheet(6,2);const w=watch(user);const mate=g.players[1]
   const old=scene;scene=(...who)=>{old(...who,mate)};carry(user,-4,3,{x:.75,z:0},1);Object.assign(mate,{x:5,z:2,stun:9})
   kick('pass','pass','',0,{x:.75,z:0},w);scene=old;w.end('pass');save('pass')
 }
 if(want('run')){
   sheet(8,3)
   for(const [name,key] of [['jog',{x:1,z:0}],['sprint',{x:1,z:0,sprint:true}]]){
     carry(user,-9,3,key,0);g.owner=null;g.b.x=12;g.b.z=-6;g.lock=9;g.receiver=null
     for(let i=0;i<40;i++){g.lock=9;tick(key)}
     const from=user.phase,w=watch(user)
     for(let i=0;i<90;i++){g.lock=9;tick(key);w.add();if((user.phase-from)/(2*Math.PI)>=(n%8)/8&&n<(name==='jog'?8:16))draw(side(user),[0,.1,3.5],name+' '+Math.hypot(user.vx,user.vz).toFixed(1)+' m/s',38)}
     w.end(name)
   }
   carry(user,-9,3,idle,0);g.owner=null;g.b.x=-4;g.b.z=3;for(let i=0;i<40;i++){g.lock=9;tick()}
   const w=watch(user);for(let i=0;i<60;i++){g.lock=9;if(i%5===0&&n<24)draw(side(user),[0,.1,3.5],'start '+(i/60).toFixed(2)+' s '+Math.hypot(user.vx,user.vz).toFixed(1),38);tick({x:1,z:0,sprint:true});w.add()}
   w.end('start');save('run')
 }
 if(want('turn')){
   sheet(6,2);carry(user,-8,3,{x:1,z:0,sprint:true},45);g.owner=null;g.b.x=12;const w=watch(user)
   for(let i=0;i<40;i++){g.lock=9;g.b.x=12;g.b.z=-6;if(i%3===0&&n<12)draw(side(user),[3.2,.35,1.7],((i-6)/60).toFixed(2)+' s  '+Math.hypot(user.vx,user.vz).toFixed(1)+' m/s',38);tick(i<6?{x:1,z:0,sprint:true}:{x:-.5,z:-.85,sprint:true});w.add()}
   w.end('cut');save('turn')
 }
 if(want('receive')){
   const mate=g.players[1];scene(user,mate);sheet(6,2);g.users=[user,null]
   Object.assign(user,{x:0,z:2,angle:Math.PI/2,fx:1,fz:0});Object.assign(mate,{x:-7,z:-1.5});Object.assign(g.b,{x:-6.6,z:-1.3,y:.137,vx:0,vy:0,vz:0});g.owner=mate
   for(let i=0;i<30;i++){mate.stun=9;tick()}
   g.pass(mate,0,0,user);const w=watch(user);let got=-1,i=0,m=0
   const hist=[]
   for(;i<130&&n<12;i++){
     if(g.owner===user&&got<0)got=i
     const d=Math.hypot(g.b.x-user.x,g.b.z-user.z)
     if(got<0?i%9===0&&n<6||d<1.6&&n<9&&i%3===0:(i-got)%5===0&&n<12){draw(side(user),[1.6,.4,3.2],(i/60).toFixed(2)+' s  ball '+d.toFixed(1)+' m'+(got>=0?'  taken':''),38)}
     mate.stun=9;tick();w.add()
   }
   w.end('receive');save('receive')
 }
 if(want('call')){
   // Waiting: he shifts his weight and watches the ball. Then he calls for it.
   const mate=g.players[1];scene(user,mate);sheet(6,2)
   Object.assign(user,{x:0,z:2,angle:Math.PI/2,fx:1,fz:0});const w=watch(user)
   for(let i=0;i<180;i++){
     g.users=[user,null];Object.assign(mate,{x:-1,z:-3,stun:9});Object.assign(g.b,{x:5*Math.cos(i/60+1),z:6,y:.137,vx:0,vy:0,vz:0,free:.1});g.lock=9
     if(i===90)user.call=1
     if(i%15===5)draw(side(user),[1.2,.4,3.6],(i/60).toFixed(2)+' s'+(user.call?'  calling':'  waiting'),40)
     tick();w.add(i%3===0)
   }
   w.end('waiting and calling');save('call')
 }
 if(want('team')){
   const real=g.restart.bind(g);g.restart=s=>{real(s);g.users=[null,null];g.delay=.5};g.restart(0);cast=[...g.players]
   v.draw=()=>{};for(const f of v.poses)f.group.visible=true;v.sel.visible=v.target.visible=false
   sheet(4,3,480,270)
   const top={},where={};let slides=0
   const last=new Map();let gone=0
   for(let i=0;i<3600;i++){
     const was=g.phase;g.callWait=[Math.min(g.callWait[0],3),Math.min(g.callWait[1],3)]
     g.update(1/120,idle);g.update(1/120,idle);t++
     for(const q of g.players)v.poses[q.i](g,t/60,q,step)
     v.ball.position.set(g.b.x,g.b.y,g.b.z);v.shade.position.set(g.b.x,.018,g.b.z)
     if(g.phase==='play'&&i>=90&&(gone++)%30===0&&n<12)draw([g.b.x*.55,0,0],[0,9,12.5],'open play '+(i/60).toFixed(1)+' s',50)
     for(const q of g.players){
       const now=bones(q).map(b=>b.quaternion.clone()),old=last.get(q)
       if(old&&g.phase===was&&g.phase!=='ready')now.forEach((a,j)=>{const d=a.angleTo(old[j])*57.3;if(d>(top[names[j]]||0)){top[names[j]]=d
         where[names[j]]=(q.gk?'keeper ':'')+['dive','block','beaten','slide','kick','volley','head','bike','stun','tap','grab','lunging','feint','cel'].filter(f=>q[f]).join('+')}})
       last.set(q,now)
     }
   }
   log.push('60 s of play, fastest change of each joint between two frames (degrees): '+names.map(a=>a+' '+(top[a]||0).toFixed(0)+(where[a]?' ('+where[a]+')':'')).join(', '))
   save('team');g.restart=real;g.restart(0)
 }
 return {images,log}
},only)
fs.mkdirSync('snapshots',{recursive:true})
for(const [name,data] of Object.entries(images))fs.writeFileSync('snapshots/'+tag+'move-'+name+'.jpg',Buffer.from(data,'base64'))
console.log(log.join('\n'))
}finally{await browser.close()}
