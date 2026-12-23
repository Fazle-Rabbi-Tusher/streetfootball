// Pictures and measurements of the players, saved in snapshots/body-*.jpg.
// Build its page first: node build.mjs --test --out=test-d.html
//   node body-sheet.mjs [squad close moves gait keeper celebrate play phone] [--look=0,1] [--pitch=2] [--time=0,1]
//   node body-sheet.mjs compare --against=older.html   the squad and the game before and after
//   node body-sheet.mjs perf --against=older.html      frame times, triangles, draw calls, time to build a squad
//   node body-sheet.mjs same --against=older.html      joints, feet and ball over a fixed run, in numbers
//   node body-sheet.mjs soak                           20 s of play on each pitch, and memory while look and pitch change
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const args=process.argv.slice(2),flag=(n,d)=>args.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)??d
const parts=args.filter(a=>!a.startsWith('--')),file=flag('page','test-d.html'),old=flag('against','')
const doing=p=>parts.length?parts.includes(p):['squad','close','moves','gait','keeper','celebrate','play','phone'].includes(p)
const looks=flag('look','0,1').split(',').map(Number),pitches=flag('pitch','2').split(',').map(Number),times=flag('time','0,1').split(',').map(Number)
const place=['dhaka','river','field'],when=['day','night'],style=['real','painted']
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-first-run','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
let faults=0
async function make({page=file,w=1280,h=720,touch=false,scale=1,...prefs}={}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:touch,isMobile:touch}),p=await ctx.newPage()
  p.on('pageerror',e=>{faults++;console.error('PAGE ERROR',e.stack||e.message)});p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL/.test(m.text())&&!/ReadPixels/.test(m.text())){faults++;console.error(m.text().slice(0,3000))}})
  await p.addInitScript(prefs=>{localStorage['goli-prefs-1']=JSON.stringify(prefs);let s=77;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)},{sound:0,lang:'en',cam:1,wide:3,pitch:2,look:0,time:0,...prefs})
  await p.goto(pathToFileURL(page).href);await p.evaluate(()=>document.fonts.ready)
  await p.evaluate(()=>document.querySelector('#play').click())
  await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:90000});return p
}
// Stops the game's own loop and gives the page helpers to pose, step and photograph the scene.
const hold=p=>p.evaluate(()=>{
  const g=checkGame.game,v=checkGame.view,real=g.update.bind(g),draw=v.draw.bind(v),r=v.renderer,V=v.camera.position.constructor;g.update=()=>{};v.draw=()=>{};let clock=5
  window.lab={g,v,draw,real,shots:[],
    run(secs,play=true,wide=3,key={x:0,z:0}){for(let i=0;i<Math.round(secs*60);i++){if(play){real(1/120,key);real(1/120,key)}clock+=1/60;draw(1/60,clock,wide)}},
    look(from,at,fov=41){v.camera.position.set(...from);v.camera.fov=fov;v.camera.updateProjectionMatrix();v.camera.lookAt(new V(...at));v.camera.updateMatrixWorld();r.render(v.scene,v.camera)},
    snap(text,w=640,h=400){
      const c=document.createElement('canvas');c.width=w;c.height=h;const s=r.domElement,k=Math.min(s.width/w,s.height/h);c.getContext('2d').drawImage(s,(s.width-w*k)/2,(s.height-h*k)/2,w*k,h*k,0,0,w,h);this.shots.push([text,c.toDataURL('image/jpeg',.92).split(',')[1]])},
    pose(n=1,dt=1/60){for(let i=0;i<n;i++){clock+=dt;for(const [i,q] of v.poses.entries())q(g,clock,g.players[i],dt)}v.ball.position.set(g.b.x,g.b.y,g.b.z);v.shade.position.set(g.b.x,.018,g.b.z)},
    stage(){g.restart(0);g.phase='play';g.owner=null;Object.assign(g.b,{x:0,z:9,y:.137,vx:0,vy:0,vz:0});v.sel.visible=v.target.visible=false;return g},
    // Everyone but these goes out of the picture.
    only(...who){for(const q of g.players)if(!who.includes(q)){q.x=-30;q.z=20+q.i;q.stun=9}},
    // A picture of one player from "turn" beside the way he faces, aimed between his hips and his chest.
    close(p,t,turn=.75,dist=3.7,fov=34){
      const m=v.poses[p.i].group.children.find(m=>m.isSkinnedMesh),b=m.skeleton.bones;v.scene.updateMatrixWorld();const o=new V().setFromMatrixPosition(b[0].matrixWorld).lerp(new V().setFromMatrixPosition(b[2].matrixWorld),.3),a=p.angle+turn
      lab.look([o.x+Math.sin(a)*dist,o.y+.35,o.z+Math.cos(a)*dist],o.toArray(),fov);lab.snap(t,480,480)}}
})
const shots=p=>p.evaluate(()=>lab.shots.splice(0))
async function sheet(name,list,width,cols){
  const p=await browser.newPage(),data=await p.evaluate(async({all,width,cols})=>{
    const ims=await Promise.all(all.map(async([t,b])=>{const i=new Image();i.src='data:image/jpeg;base64,'+b;await i.decode();return [t,i]}))
    const h=Math.round(Math.max(...ims.map(([,i])=>i.height/i.width))*width),c=document.createElement('canvas');c.width=cols*width;c.height=Math.ceil(ims.length/cols)*h;const g=c.getContext('2d');g.imageSmoothingQuality='high'
    ims.forEach(([t,i],n)=>{const x=n%cols*width,y=Math.floor(n/cols)*h;g.drawImage(i,x,y,width,i.height*width/i.width);g.font='bold 15px Arial';g.fillStyle='#000b';g.fillRect(x,y,g.measureText(t).width+12,21);g.fillStyle='#fff';g.fillText(t,x+6,y+15)});return c.toDataURL('image/jpeg',.9).split(',')[1]},{all:list,width,cols})
  await p.close();fs.writeFileSync('snapshots/body-'+name+'.jpg',Buffer.from(data,'base64'));console.log('snapshots/body-'+name+'.jpg')
}
async function job(name,opts,width,cols,fn,arg){const p=await make(opts);await hold(p);await p.evaluate(fn,arg);const s=await shots(p);await p.context().close();if(name)await sheet(name,s,width,cols);return s}
const row=()=>{
  const {v}=lab,g=lab.stage(),line=[0,1,2,2*g.n,2*g.n+1,g.n,g.n+1,g.n+2];g.phase='ready'
  line.forEach((i,k)=>Object.assign(g.players[i],{x:(k-3.5)*.98,z:1,vx:0,vz:0,angle:0,fx:0,fz:1,stun:0}));v.live.reset()
  for(const [t,a] of [['front',0],['three-quarter',.8],['side',Math.PI/2],['back',Math.PI]]){for(const p of g.players)p.angle=a;lab.pose(90);lab.look([0,1.3,9.2],[0,.95,1],31);lab.snap(t,1280,440)}
}
try{
  for(const look of looks){
    const L=style[look]
    if(doing('squad'))for(const time of times)await job('squad-'+L+'-'+when[time],{look,time,pitch:pitches[0],w:1600,h:900},1600,1,row)
    if(doing('close')){
      const line=()=>{
        const {v}=lab,g=lab.stage();g.phase='ready';const line=lab.line=[0,1,2,2*g.n,g.n,g.n+1,g.n+2,2*g.n+1]
        line.forEach((i,k)=>Object.assign(g.players[i],{x:(k-3.5)*2,z:1,vx:0,vz:0,angle:0,fx:0,fz:1,stun:0}));lab.pose(70)
        const V=v.camera.position.constructor,at=(i,b)=>new V().setFromMatrixPosition(v.poses[i].group.children.find(m=>m.isSkinnedMesh).skeleton.bones[b].matrixWorld)
        lab.look([0,1,9],[0,1,1],30)
        lab.near=(i,b,dy,from,fov,t,w=600,h=450)=>{const o=at(i,b);lab.look([o.x+from[0],o.y+dy+from[1],o.z+from[2]],[o.x,o.y+dy,o.z],fov);lab.snap(t,w,h)}
      }
      const p=await make({look,time:times[0],pitch:pitches[0],w:1200,h:900});await hold(p);await p.evaluate(line)
      await p.evaluate(()=>{const {near,line,g}=lab;for(const i of line)near(i,2,.1,[.45,.05,1.45],17,'face '+g.players[i].name,560,560);for(const i of line)near(i,2,.1,[1.5,.1,.1],17,'side',560,560)});await sheet('faces-'+L,await shots(p),480,4)
      await p.evaluate(()=>{const {near,line}=lab;for(const i of line.slice(0,4))near(i,1,.2,[-.9,.35,1.8],32,'chest and shoulder',560,560);for(const i of line.slice(4))near(i,1,.2,[.9,.4,-1.8],32,'back',560,560)
        for(const i of [0,3,6,7])near(i,14,-.08,[.7,.1,.45],20,'hand',560,560);for(const i of [1,2,4,5])near(i,4,-.1,[.6,.15,1.6],32,'knees and feet',560,560)});await sheet('parts-'+L,await shots(p),480,4);await p.context().close()
    }
    // Single moments of every action, close up.
    if(doing('moves'))await job('moves-'+L,{look,time:times[0],pitch:pitches[0],w:960,h:720},440,6,()=>{
      const {v}=lab,g=lab.stage(),b=g.b,near=lab.close
      const p=g.players[0],keep=()=>{for(const q of g.players)if(q!==p&&!q.on){q.x=q.gk?q.x:-15;q.z=-6+q.i*.8;q.stun=9}}
      const go=(n,k={x:0,z:0})=>{for(let i=0;i<n;i++){keep();g.users=[p,null];g.lock=0;lab.real(1/120,k);lab.real(1/120,k);lab.pose(1)}}
      const at=(who,ball=true)=>{g.restart(0);g.phase='play';g.elapsed=1;for(const q of g.players)q.on=0;Object.assign(p,{x:-3,z:2,angle:Math.PI/2,fx:1,fz:0,vx:0,vz:0,stun:0,energy:1});g.owner=ball?p:null;Object.assign(b,{x:ball?-2.5:9,z:ball?2:-5,y:.137,vx:0,vy:0,vz:0});p.look=who;go(1)}
      at();go(50);near(p,'standing');near(p,'standing, side',1.57);
      at();go(24,{x:.35,z:0});near(p,'walking',1.4);go(9,{x:.35,z:0});near(p,'walking, a step later',.6)
      at();go(44,{x:1,z:0});near(p,'jogging',1.4);go(6,{x:1,z:0});near(p,'jogging, front',.5)
      const s={x:1,z:0,sprint:true};at();go(60,s);near(p,'sprinting',1.4);go(4,s);near(p,'sprinting, front',.5);go(4,s);near(p,'sprinting, back',2.6);go(8,{x:-.3,z:-1,sprint:true});near(p,'sharp turn',.9);go(5,{x:-.3,z:-1,sprint:true});near(p,'sharp turn, later',.9)
      for(const [kind,hold,list] of [['pass',1,[4,6,8]],['shoot',40,[2,6,6,8]]]){at();go(20,{x:.6,z:0});g.action(kind,{x:1,z:0});go(hold,{x:.6,z:0});if(kind==='shoot')g.action('release',{x:1,z:0});for(const n of list){go(n,{x:.3,z:0});near(p,kind,1.2)}}
      // The rest are set straight on the clocks that the match runs.
      const act=(name,set,times,turn=1.1)=>{at(undefined,false);go(10);for(const t of times){set(p,t);Object.assign(b,{x:p.x+.4,z:p.z,y:1.3});lab.pose(1,1/60);for(let i=0;i<14;i++){set(p,t);lab.pose(1,1/60)}near(p,name+' '+t.toFixed(2),turn)}}
      act('volley',(p,t)=>{p.volley=.49-t},[.06,.16]);act('header',(p,t)=>{p.head=.62-t},[.05,.16]);act('bicycle kick',(p,t)=>{p.bike=1.25-t},[.1,.16,.3],1.57)
      act('slide',(p,t)=>{p.slide=1.3-t},[.1,.3,.6,.85,1.05],1.2);act('staggered',(p,t)=>{p.stun=.85-t},[.12])
    },0)
    if(doing('gait'))await job('gait-'+L,{look,time:times[0],pitch:pitches[0],w:960,h:720},300,8,()=>{
      const g=lab.stage(),b=g.b,p=g.players[4]
      for(const [name,k,warm,step,turn] of [['walk',{x:.35,z:0},40,8,1.57],['jog',{x:1,z:0},50,5,1.57],['sprint',{x:1,z:0,sprint:true},60,4,1.57],['sprint',{x:1,z:0,sprint:true},60,4,.4]]){
        g.restart(0);g.phase='play';g.elapsed=1;Object.assign(p,{x:-13,z:2,angle:Math.PI/2,fx:1,fz:0,vx:0,vz:0,stun:0,energy:1});lab.only(p)
        for(let i=0;i<warm+step*8;i++){lab.only(p);g.owner=null;g.lock=9;Object.assign(b,{x:14,z:-6,y:.137,vx:0,vz:0});g.versus=true;g.side=1;g.users=[null,p];g.inputs=[k,k];lab.real(1/120,k,k);lab.real(1/120,k,k);lab.pose(1);if(i>=warm&&(i-warm)%step===0)lab.close(p,name+' '+Math.hypot(p.vx,p.vz).toFixed(1),turn,3.6)}
      }
      // The page goes on reading the player in hand after this.
      g.versus=false;g.side=0;g.users=[g.players[0],null]
    },0)
    if(doing('keeper'))await job('keeper-'+L,{look,time:times[0],pitch:pitches[0],w:960,h:720},400,6,()=>{
      const {v}=lab,g=lab.stage(),b=g.b
      for(const [side,vz,vy,when] of [[1,3.4,2.2,[.3,.1,.1,.12,.2,.35]],[0,-3.2,5,[.3,.1,.1,.12,.2,.35]]]){
        g.restart(0);g.phase='play';g.elapsed=1;const k=g.keeper(side),s=side?1:-1;lab.only(k);g.owner=null;Object.assign(b,{x:k.x-s*9,z:0,y:.3,vx:17*s,vz,vy,shot:true,last:g.players[side?0:3]})
        for(const w of when){lab.run(w);lab.close(k,'dive',.6,4,36)}
      }
      const k=g.keeper(0);g.restart(0);g.phase='play';g.elapsed=1;lab.only(k);Object.assign(b,{x:k.x+7,z:0,y:.137,vx:0,vz:0});g.owner=null;g.lock=9;for(let i=0;i<50;i++){g.lock=9;Object.assign(b,{x:k.x+7,z:0,vx:0,vz:0});lab.run(1/60)}lab.close(k,'ready',.6);lab.close(k,'ready, side',1.57)
      g.gain(k);lab.run(.35);lab.close(k,'holding the ball',.6);lab.close(k,'holding the ball, side',1.57);g.pass?.(k,1,.2);lab.run(.12);lab.close(k,'throwing',.9);lab.run(.12);lab.close(k,'throwing, later',.9)
    },0)
    if(doing('celebrate'))await job('celebrate-'+L,{look,time:times[0],pitch:pitches[0],w:960,h:720},400,5,()=>{
      const {g}=lab
      for(const [kind,who,list] of [['knee',0,[.2,.35,.9,1.35,.7]],['siu',4,[.3,.35,.35,.6,.3]],['twerk',2,[.5,.32,.5,.8,.7]]]){
        const p=g.players[who];lab.stage();lab.only(p);Object.assign(p,{x:2,z:1,vx:0,vz:0,angle:.4});g.phase='goal';g.goalTeam=p.team;g.scorer=p;g.party='';g.delay=9;g.since=0;if(!g.celebrate(kind,p.team))throw Error('no '+kind)
        for(const s of list){lab.run(s);lab.v.sel.visible=false;lab.close(p,kind,kind==='siu'?3.6:.6,4,38)}
      }
    },0)
  }
  // The game as it is played, from its own cameras.
  for(const phone of [false,true])if(doing(phone?'phone':'play'))for(const pitch of pitches){
    const list=[]
    for(const look of looks)for(const time of times)for(const wide of [3,2]){
      const p=await make({look,time,pitch,wide,...(phone?{w:844,h:390,touch:true,scale:3}:{})})
      await p.evaluate(()=>{const g=checkGame.game,real=g.update.bind(g);let n=0;g.update=(...a)=>{if(n++<300)real(...a)}});await p.waitForTimeout(3300)
      list.push([style[look]+' '+when[time]+(wide===3?' Live':' Wide'),(await p.screenshot({type:'jpeg',quality:92})).toString('base64')]);await p.context().close()
    }
    await sheet((phone?'phone-':'play-')+place[pitch],list,phone?1100:1280,2)
  }
  const median=l=>l.sort((a,b)=>a-b)[l.length>>1]
  // Before and after, from the same places.
  if(parts.includes('compare'))for(const look of looks){
    const both=[],game=[]
    for(const [page,t] of [[old,'before'],[file,'after']]){
      const a=await job('',{page,look,time:0,pitch:pitches[0],w:1600,h:900},0,0,row);both.push(a.filter(([n])=>n!=='side').map(([n,i])=>[t+', '+n,i]))
      for(const pitch of pitches)for(const time of times){
        const p=await make({page,look,time,pitch,w:1280,h:720});await hold(p)
        await p.evaluate(()=>{const {g,v}=lab;lab.stage();[[-1.2,.6],[-3.4,-2],[-5,2.6],[1.6,1.6],[2.9,-1.5],[4.6,2.2]].forEach(([x,z],i)=>Object.assign(g.players[i],{x,z,vx:0,vz:0,angle:i<3?1.2:-1.2,fx:i<3?1:-1,fz:0,stun:0}));Object.assign(g.b,{x:-.5,z:.8});v.live.reset();lab.run(1.2,false);v.sel.visible=true;v.renderer.render(v.scene,v.camera);lab.snap('',1280,720)})
        game.push([t+', '+place[pitch]+' '+when[time],(await shots(p))[0][1]]);await p.context().close()
      }
    }
    await sheet('compare-'+style[look],both[0].flatMap((a,i)=>[a,both[1][i]]),1600,1);const n=game.length/2;await sheet('compare-play-'+style[look],game.slice(0,n).flatMap((a,i)=>[a,game[n+i]]),1100,2)
  }
  // Frame times with all eight in the picture. The pages take turns, the old one twice over to show how far chance goes, and each frame waits for the graphics card.
  if(parts.includes('perf'))for(const [w,h,scale] of [[1280,720,1],[844,390,3]])for(const look of looks){
    const list=[]
    for(const page of [old,file,old].filter(Boolean)){
      const p=await make({page,look,time:times[0],pitch:pitches[0],w,h,scale,touch:scale>1});await hold(p)
      const info=await p.evaluate(()=>{
        const {v,g}=lab;lab.stage();g.phase='ready';for(const [i,q] of g.players.entries())Object.assign(q,{x:(i-3.5)*1.1,z:i%2*1.5,vx:0,vz:0});lab.run(1,false)
        const r=v.renderer,gl=r.getContext(),px=new Uint8Array(4),mesh=v.poses.map(q=>q.group.children.find(m=>m.isSkinnedMesh)),n=mesh.map(m=>(m.geometry.index?.count??m.geometry.attributes.position.count)/3)
        r.info.autoReset=false;r.info.reset();lab.run(1/60,false);const calls=r.info.render.calls,all=r.info.render.triangles;for(const m of mesh)m.visible=false;r.info.reset();lab.run(1/60,false);const without=r.info.render.calls;for(const m of mesh)m.visible=true
        let t=9;lab.frame=()=>{t+=1/60;const a=performance.now();lab.draw(1/60,t,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-a}
        lab.think=()=>{const a=performance.now();for(let i=0;i<60;i++)lab.pose(1);return (performance.now()-a)/60}
        return {'triangles per player':n.join(' '),'draw calls':calls,'of them players':calls-without,'triangles in all':all,gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}
      })
      list.push({page,p,info,ms:[],think:[],build:[]})
    }
    for(let round=0;round<30;round++)for(const o of round%2?[...list].reverse():list){await o.p.bringToFront();o.ms.push(...await o.p.evaluate(()=>{const l=[];for(let i=0;i<24;i++){const m=lab.frame();if(i>3)l.push(m)}return l}));o.think.push(await o.p.evaluate(()=>lab.think()))}
    for(const o of list)console.log(o.page,style[look],w+'x'+h+'@'+scale,'median',median(o.ms).toFixed(2)+' ms, posing all',median(o.think).toFixed(3)+' ms',JSON.stringify(o.info))
    if(old){const [a,b,c]=list.map(o=>median(o.ms)),by=(x,y)=>((x/y-1)*100).toFixed(1)+'%';console.log('  change',by(b,(a+c)/2)+', the old page against itself',by(c,a))}
    // A new name on a shirt builds the squad again; a new page builds the shapes as well.
    for(const o of list){const t=await o.p.evaluate(()=>{const {g,v}=lab,l=[];for(let i=0;i<5;i++){g.players[0].name='A'+i;const a=performance.now();v.load(g,v.venue);l.push(performance.now()-a)}return l});console.log('  '+o.page,'squad built again in',median(t).toFixed(0)+' ms');await o.p.context().close()}
  }
  // Joints, feet and ball over a fixed run, before and after.
  if(parts.includes('same'))for(const look of looks){
    const runs=[]
    for(const page of [old,file]){
      const p=await make({page,look,time:0,pitch:pitches[0],w:640,h:360});await hold(p)
      runs.push(await p.evaluate(()=>{
        let s=4242;const dice=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);Math.random=dice
        // Fresh players: the clocks inside them have run for as many frames as the page took to load. Building them uses up random numbers.
        lab.g.players[0].name='New';lab.v.load(lab.g,lab.v.venue);s=4242
        const {g,v}=lab,out=[],V=v.camera.position.constructor,q=new V();g.restart(0);g.phase='play';g.elapsed=0;const seen={}
        let k={x:0,z:0};for(let i=0;i<5400;i++){
          if(i%40===0){const a=dice()*6.28,r=dice();k={x:r<.12?0:Math.cos(a),z:r<.12?0:Math.sin(a),sprint:dice()<.4}}
          if(i%55===20)g.action(['pass','shoot','slide','lob','roll','feint'][i/55%6|0],k);if(i%55===45)g.action('release',k)
          if(i%900===600&&g.phase==='play'){const w=g.players[i/900%6|0],o=['volley','head','bike'][i/900%3|0];w[o]={volley:.49,head:.62,bike:1.25}[o]}
          lab.real(1/120,k);lab.real(1/120,k);lab.pose(1)
          for(const w of g.players)for(const c of ['slide','dive','block','volley','head','bike','kick','stun','cel','tap','call'])if(w[c])seen[c]=(seen[c]||0)+1
          if(i%3===0){v.scene.updateMatrixWorld();const f=[g.b.x,g.b.y,g.b.z];for(const o of v.poses){const b=o.group.children.find(m=>m.isSkinnedMesh).skeleton.bones;for(let j=0;j<15;j++){q.setFromMatrixPosition(b[j].matrixWorld);f.push(q.x,q.y,q.z)}}out.push(f)}
        }
        return {out,seen,score:g.score?.join?.()}
      }));await p.context().close()
    }
    const [a,b]=runs,names=['root','spine','head','r hip','r knee','r foot','r shoulder','r elbow','r hand','l hip','l knee','l foot','l shoulder','l elbow','l hand'],worst={},sum={};let ball=0
    a.out.forEach((f,i)=>{const h=b.out[i];ball=Math.max(ball,Math.hypot(f[0]-h[0],f[1]-h[1],f[2]-h[2]));for(let c=0;c<8;c++)for(let j=0;j<15;j++){const o=3+(c*15+j)*3,d=Math.hypot(f[o]-h[o],f[o+1]-h[o+1],f[o+2]-h[o+2]),n=names[j].replace(/^[rl] /,'');worst[n]=Math.max(worst[n]||0,d);sum[n]=(sum[n]||0)+d/a.out.length/8/(j>2?2:1)}})
    console.log(style[look],a.out.length+' moments of 90 s, player-frames in each action',JSON.stringify(a.seen),'same actions:',JSON.stringify(a.seen)===JSON.stringify(b.seen));console.log('  ball differs by at most',ball.toExponential(1),'m; joints, most and mean in mm',Object.keys(worst).map(n=>n+' '+(worst[n]*1000).toFixed(2)+'/'+(sum[n]*1000).toFixed(2)).join(', '))
  }
  if(parts.includes('soak')){
    for(const pitch of [0,1,2])for(const look of [0,1])for(const time of [0,1]){
      const before=faults,p=await make({pitch,look,time});await p.keyboard.down('ArrowRight');for(let i=0;i<10;i++){await p.waitForTimeout(1600);await p.keyboard.press(['a','d','s','q'][i%4]);await p.waitForTimeout(400)}
      console.log(place[pitch],style[look],when[time],'20 s,',faults-before,'faults, clock',await p.evaluate(()=>checkGame.game.elapsed?.toFixed(1)));await p.context().close()
    }
    const p=await make({});await hold(p)
    console.log('memory while look and pitch change:',(await p.evaluate(async()=>{
      const {v,g}=lab,l=[];for(let round=0;round<5;round++){for(const pitch of [0,1,2]){for(const look of [true,false]){v.painted=look;v.load(g,pitch,true);lab.run(.1,false);lab.run(.1)}}
        const m=v.renderer.info;l.push([m.memory.geometries,m.memory.textures,m.programs.length].join('/'))}return l})).join('  ')+' (geometries/textures/programs)')
  }
}finally{await browser.close()}
if(faults){console.error(faults+' faults');process.exitCode=1}
