// Pictures and measurements of Old Dhaka in the Real look, saved in snapshots/lane-*.jpg.
// Build its page first: node build.mjs --test --out=test-a.html
//   node lane-sheet.mjs [cams phone upright goals ground houses crowd fade wind versus] [--time=0,1] [--page=test-a.html] [--old=older-page.html] [--tag=x-]
//   node lane-sheet.mjs perf load  frame times and draw calls; how long building takes: Old Dhaka, Para Field, and --old
//   node lane-sheet.mjs switch    graphics memory after changes of look and of pitch
//   node lane-sheet.mjs play      20 seconds of play on each pitch in both looks, looking for errors
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const args=process.argv.slice(2),flag=(n,d)=>args.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)??d
const parts=args.filter(a=>!a.startsWith('--')),file=flag('page','test-a.html'),old=flag('old',''),tag=flag('tag','')
const doing=p=>parts.length?parts.includes(p):['cams','phone','upright','goals','ground','houses','crowd','fade','wind'].includes(p)
const times=flag('time','0,1').split(',').map(Number),pitch=+flag('venue','0'),when=['day','night']
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--no-first-run']})
let faults=0
const wrong=(...a)=>{faults++;console.error(...a)}
async function make({page=file,w=1280,h=720,touch=false,scale=1,play=true,...prefs}={}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:touch,isMobile:touch}),p=await ctx.newPage()
  p.on('pageerror',e=>wrong('PAGE ERROR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL/.test(m.text())&&!/ReadPixels/.test(m.text()))wrong(m.text().slice(0,1500))})
  await p.addInitScript(prefs=>{
    localStorage['goli-prefs-1']=JSON.stringify(prefs)
    let s=77;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  },{sound:0,lang:'en',cam:1,wide:3,pitch,look:0,...prefs})
  await p.goto(/^\w:|^\//.test(page)?pathToFileURL(page).href:new URL(page,import.meta.url).href);await p.evaluate(()=>document.fonts.ready)
  if(play){
    await p.evaluate(()=>document.querySelector('#play').click())
    await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
  }
  return p
}
// Stops the game's own loop and gives the page helpers to pose, step and photograph the scene.
const hold=p=>p.evaluate(()=>{
  const g=checkGame.game,v=checkGame.view,real=g.update.bind(g),draw=v.draw.bind(v),r=v.renderer;let clock=5
  g.update=()=>{};v.draw=()=>{}
  window.lab={g,v,draw,real,
    run(secs,play=true,wide=3,key={x:0,z:0}){for(let i=0;i<Math.round(secs*60);i++){if(play){real(1/120,key);real(1/120,key)}clock+=1/60;draw(1/60,clock,wide)}},
    sheet(cols,rows,w,h){const c=document.createElement('canvas');c.width=cols*w;c.height=rows*h;return {c,x:c.getContext('2d'),cols,w,h,n:0}},
    add(s,text){
      const src=r.domElement,X=s.n%s.cols*s.w,Y=Math.floor(s.n/s.cols)*s.h,k=Math.min(src.width/s.w,src.height/s.h),sw=s.w*k,sh=s.h*k
      s.x.imageSmoothingQuality='high';s.x.drawImage(src,(src.width-sw)/2,(src.height-sh)/2,sw,sh,X,Y,s.w,s.h)
      s.x.fillStyle='#000a';s.x.fillRect(X,Y,s.x.measureText(text).width+34,22);s.x.fillStyle='#fff';s.x.font='15px sans-serif';s.x.fillText(text,X+8,Y+16);s.n++
    },
    look(from,at,fov=41){v.camera.position.set(...from);v.camera.fov=fov;v.camera.updateProjectionMatrix();v.camera.lookAt(...at);v.camera.updateMatrixWorld();r.render(v.scene,v.camera)},
    out:s=>s.c.toDataURL('image/jpeg',.9).split(',')[1]}
})
const save=(name,data)=>{const f='snapshots/lane-'+tag+name+'.jpg';fs.writeFileSync(f,typeof data==='string'?Buffer.from(data,'base64'):data);console.log(f)}
const shot=async(p,name)=>save(name,await p.screenshot({type:'jpeg',quality:90}))
try{
  for(const time of times){
    const n=when[time]
    if(doing('cams')){
      const p=await make({time});await hold(p)
      for(const [m,t] of [[3,'live'],[2,'street'],[0,'follow'],[1,'wide']]){
        await p.evaluate(m=>{lab.g.restart(0);lab.v.reset();lab.run(2,false,m);lab.g.phase='play';lab.run(1.1,true,m,{x:.8,z:-.5})},m);await shot(p,t+'-'+n)
      }
      await p.context().close()
    }
    if(doing('phone')||doing('upright'))for(const [t,w,h] of [['phone',844,390],['upright',390,844]])if(doing(t)){
      const p=await make({w,h,touch:true,scale:2,time});await hold(p)
      await p.evaluate(()=>{lab.g.restart(0);lab.v.reset();lab.run(2,false);lab.g.phase='play';lab.run(1.1,true,3,{x:.8,z:-.5})});await shot(p,t+'-'+n);await p.context().close()
    }
    if(doing('goals')){
      const p=await make({time});await hold(p)
      save('goals-'+n,await p.evaluate(()=>{
        const {g,v}=lab,s=lab.sheet(3,2,853,480)
        for(const side of [1,-1]){
          const q=g.players[0],K=g.keeper(side>0?1:0),X=Math.max(...[0,1].map(i=>Math.abs(g.keeper(i).x)))+.75
          g.restart(0);v.reset();lab.run(1,false);g.phase='play';g.owner=null
          for(const o of g.players)if(o!==q)Object.assign(o,{x:o.x*.5,stun:9})
          Object.assign(K,{x:side*(X-.5),z:4});Object.assign(q,{x:side*9,z:2});g.hit=q
          Object.assign(g.b,{x:side*(X-1),z:0,y:.137,vx:side*16,vy:0,vz:0,last:q,shot:true})
          lab.run(.02,false);for(let i=0;i<200&&g.phase!=='goal';i++)lab.run(1/60)
          for(const t of [.2,.8,1.4]){lab.run(t);lab.add(s,(side>0?'right ':'left ')+g.phase)}
        }
        return lab.out(s)
      }));await p.context().close()
    }
    if(doing('corners')){
      const p=await make({time});await hold(p)
      for(const m of flag('cam','3,2').split(',').map(Number))save('corners-'+m+'-'+n,await p.evaluate(m=>{
        const {g,v}=lab,s=lab.sheet(3,2,853,480),X=Math.abs(g.keeper(0).x)+.75,Z=6.7*X/13
        for(const [x,z,t] of [[-1,-1,'far left'],[1,-1,'far right'],[-.96,0,'left goal'],[-1,1,'near left'],[1,1,'near right'],[.96,0,'right goal']]){
          g.restart(0);g.phase='play';const u=g.user;for(const q of g.players)if(q!==u)q.stun=99;g.owner=null
          Object.assign(u,{x:x*(X-1.4),z:z*(Z-.6)});Object.assign(g.b,{x:x*(X-1),z:z*(Z-.5),y:.137,vx:0,vy:0,vz:0});v.reset();lab.run(2.2,false,m);lab.add(s,t)
        }
        return lab.out(s)
      },m));await p.context().close()
    }
    const views={
      ground:[['puddle by the middle',[4.6,1.5,4.4],[4.6,.1,.4]],['far drain',[-2,1.5,-6],[-3.4,.2,-10]],['near edge',[2,1.7,5.6],[3.4,0,9.6]],['left corner',[-14,1.6,-5],[-17,.1,-9.4]],['ball',[1.3,.75,2],[0,.12,0]],['from above',[0,17,6],[0,0,-1]]],
      houses:[['left of the far side',[-11,2.6,1],[-13.5,3.4,-12]],['tea stall and alley',[-6.5,2.4,-1.5],[-8.4,2.7,-12]],['old house',[-1,2.6,1.5],[-1,3.8,-12]],['courtyard',[5.4,2.4,-.5],[5.6,3.4,-12]],['store and side street',[12.6,2.4,-1.5],[13,2.8,-12]],['roofs and sky',[0,7,14],[0,7.4,-12]],['left end',[-6,2.6,3],[-22,2,-3]],['right end',[6,2.6,3],[22,2.6,-1]],['whole',[0,15,26],[0,1.5,-6]]],
      crowd:[['far line',[-3.6,1.7,-5],[-4.4,1.1,-9.4]],['steps',[1.4,1.8,-5.2],[-1,1.3,-11.5]],['stall',[-9,1.7,-6],[-11,1.2,-10]],['behind the left goal',[-14.4,1.9,3],[-19.5,1,-1]],['behind the right goal',[14.4,1.9,3],[19.5,1,-1]],['balcony',[-6,3.6,-4],[-9.6,4.6,-12]]]
    }
    for(const part of Object.keys(views))if(doing(part)){
      const p=await make({time});await hold(p)
      save(part+'-'+n,await p.evaluate(list=>{
        const s=lab.sheet(3,Math.ceil(list.length/3),853,480);lab.g.restart(0);lab.run(3,false)
        for(const [t,a,b] of list){lab.look(a,b);lab.add(s,t)}
        return lab.out(s)
      },views[part]));await p.context().close()
    }
  }
  if(doing('fade')){
    const p=await make({time:0});await hold(p)
    save('fade',await p.evaluate(()=>{const s=lab.sheet(3,2,853,480);lab.run(2,false);lab.add(s,'0 s');lab.v.setNight(true);for(let i=1;i<6;i++){lab.run(.22,false);lab.add(s,(i*.22).toFixed(2)+' s')}return lab.out(s)}));await p.context().close()
  }
  // One gust from start to end, a third of a second between pictures, by day and by night.
  if(doing('wind'))for(const time of times){
    const p=await make({time});await hold(p)
    save('wind-'+when[time],await p.evaluate(()=>{const s=lab.sheet(3,2,853,480);lab.g.restart(0);lab.run(2,false);for(let i=0;i<6;i++){for(let j=0;j<20;j++){lab.g.elapsed+=1/60;lab.run(1/60,false)}lab.look([-4.5,2.2,-2.5],[-6.6,2.6,-12]);lab.add(s,(i/3).toFixed(2)+' s')}return lab.out(s)}));await p.context().close()
  }
  if(parts.includes('versus')&&old){
    const all=[]
    for(const time of times)for(const page of [old,file]){
      const p=await make({page,time});await hold(p);await p.evaluate(()=>{lab.g.restart(0);lab.v.reset();lab.run(2,false);lab.g.phase='play';lab.run(1.1,true,3,{x:.8,z:-.5})})
      all.push((await p.screenshot({type:'jpeg',quality:92})).toString('base64'));await p.context().close()
    }
    const p=await browser.newPage()
    save('versus',await p.evaluate(async all=>{const c=document.createElement('canvas');c.width=1920;c.height=540*all.length/2;const g=c.getContext('2d');for(const [i,b] of all.entries()){const im=new Image();im.src='data:image/jpeg;base64,'+b;await im.decode();g.drawImage(im,i%2*960,(i>>1)*540,960,540)}return c.toDataURL('image/jpeg',.9).split(',')[1]},all));await p.close()
  }
  if(parts.includes('perf'))for(const [w,h,scale,touch] of [[1280,720,1,false],[844,390,3,true]])for(const time of times){
    const pages=[]
    for(const [name,page,venue] of [...(old?[['old Dhaka',old,0]]:[]),['Old Dhaka',file,0],['Para Field',file,2]]){
      const p=await make({page,w,h,scale,touch,pitch:venue,time});await hold(p)
      await p.evaluate(()=>{const {v}=lab,r=v.renderer,gl=r.getContext(),px=new Uint8Array(4);lab.list=[];lab.calls=lab.tris=lab.n=0;r.info.autoReset=false;let t=9
        lab.timed=()=>{for(let i=0;i<40;i++){lab.real(1/120,{x:0,z:0});lab.real(1/120,{x:0,z:0});t+=1/60;r.info.reset();const a=performance.now();lab.draw(1/60,t,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);lab.list.push(performance.now()-a);lab.calls+=r.info.render.calls;lab.tris+=r.info.render.triangles;lab.n++}}})
      pages.push([name,p])
    }
    // The pages take turns, so whatever else the computer does slows all of them alike.
    for(let i=0;i<16;i++)for(const [,p] of pages){await p.bringToFront();await p.evaluate(first=>{lab.timed();if(first)lab.list=[]},!i)}
    for(const [name,p] of pages){
      const m=await p.evaluate(()=>{const l=lab.list.sort((a,b)=>a-b),n=l.length;return {q:l[n>>2],mid:l[n>>1],p95:l[Math.floor(n*.95)],calls:lab.calls/lab.n,tris:lab.tris/lab.n}})
      console.log([name,w+'x'+h+'@'+scale,when[time],'quartile '+m.q.toFixed(2),'median '+m.mid.toFixed(2),'p95 '+m.p95.toFixed(2)+' ms','calls '+m.calls.toFixed(0),'tris '+(m.tris/1000).toFixed(0)+'k'].join(' | '));await p.context().close()
    }
  }
  if(parts.includes('load')){
    // Building a pitch: switched to and fro in one page, the middle one of several times.
    for(const [name,page,venue] of [...(old?[['old Dhaka',old,0]]:[]),['Old Dhaka',file,0],['Para Field',file,2]]){
      const p=await make({page,pitch:1});await hold(p)
      const list=await p.evaluate(async venue=>{
        const {v,g}=lab,list=[]
        for(let i=0;i<6;i++){v.load(g,1);await new Promise(f=>setTimeout(f,120));const t=performance.now();v.load(g,venue);const a=performance.now()-t;v.scene&&v.renderer.render(v.scene,v.camera);list.push([a,performance.now()-t]);await new Promise(f=>setTimeout(f,120))}
        return list
      },venue)
      const mid=k=>list.map(l=>l[k]).sort((a,b)=>a-b)[3].toFixed(0)
      console.log(name,'builds in',mid(0),'ms, with first picture',mid(1),'ms');await p.context().close()
    }
  }
  if(parts.includes('switch')){
    const p=await make({});await hold(p)
    console.log(await p.evaluate(()=>{
      const {v,g}=lab,out=[]
      const go=(look,venue,dark)=>{v.painted=look;v.load(g,venue);v.setNight(dark);lab.run(.1,false)}
      for(let i=0;i<4;i++){go(0,0,0);go(1,0,1);go(0,2,0);go(0,0,1);go(1,1,1);go(0,0,0);const m=v.renderer.info.memory;out.push(m.geometries+' geometries '+m.textures+' textures')}
      return out.join('\n')
    }));await p.context().close()
  }
  if(parts.includes('play'))for(const venue of [0,1,2])for(const look of [0,1]){
    const p=await make({pitch:venue,look,time:look});await p.bringToFront()
    // The kick-off waits for the player, so the keys are used all the time.
    for(let i=0;i<20;i++){if(i===10)await p.evaluate(()=>document.querySelector('#time').click());const k=['ArrowRight','ArrowUp','ArrowDown'][i%3];await p.keyboard.down(k);await p.waitForTimeout(700);await p.keyboard.up(k);await p.keyboard.press(i%2?'a':'s');await p.waitForTimeout(200)}
    const played=await p.evaluate(()=>checkGame.game.elapsed);if(!(played>4))wrong('hardly any play on pitch',venue)
    console.log('pitch',venue,look?'Painted':'Real',played.toFixed(1)+' s of match time',await p.evaluate(()=>checkGame.game.points.join(' : ')));await p.context().close()
  }
  console.log(faults?faults+' faults':'no errors')
}finally{await browser.close()}
