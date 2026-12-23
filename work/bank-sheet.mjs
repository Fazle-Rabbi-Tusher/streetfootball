// Pictures and measurements of the modelled riverbank (bank.mjs), saved in snapshots/bank-*.jpg.
// Build its page first: node build.mjs --test --out=test-b.html
// node bank-sheet.mjs [cams phone tall goals close around fade compare cover perf switch play grass] [--time=0,1] [--page=test-b.html] [--old=older.html] [--before=today.jpg] [--venue=1]
//   compare: the Live camera, old and new side by side (--before is a picture of the old one)
//   perf:    frame time and draw calls of the old riverbank (--old), the new one and Para Field, and loading times
//   shade:   a player and the ball in the four main patches of shade
//   wind:    one gust in four steps, from three places
//   switch:  looks and pitches back and forth, with the memory the graphics card holds; play: 20 s on every pitch
//   grass:   Para Field drawn by two builds (--old), dot by dot
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const args=process.argv.slice(2),flag=(n,d)=>args.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)??d
const file=flag('page','test-b.html'),old=flag('old',''),only=args.filter(a=>!a.startsWith('--')),has=p=>only.length?only.includes(p):['cams','phone','tall','goals','close','around','fade'].includes(p)
const times=flag('time','0,1').split(',').map(Number),pitch=+flag('venue','1'),when=['day','night']
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--no-first-run']})
const jpg=(name,data)=>{fs.writeFileSync('snapshots/bank-'+name+'.jpg',data);console.log('snapshots/bank-'+name+'.jpg')}
const save=(name,data)=>jpg(name,Buffer.from(data,'base64'));let errors=0
const complain=m=>{errors++;console.error(m)}
async function make({page=file,w=1280,h=720,touch=false,scale=1,play=true,...prefs}={}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:touch,isMobile:touch}),p=await ctx.newPage()
  p.on('pageerror',e=>complain('PAGE ERROR '+e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL/.test(m.text())&&!/ReadPixels/.test(m.text()))complain(m.text().slice(0,1500))})
  await p.addInitScript(prefs=>{localStorage['goli-prefs-1']=JSON.stringify(prefs);let s=77;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)},{sound:0,voice:0,lang:'en',size:4,pitch,look:0,cam:1,wide:3,time:0,...prefs})
  await p.goto(pathToFileURL(path.resolve(page)).href);await p.evaluate(()=>document.fonts.ready)
  if(play){await p.evaluate(()=>document.querySelector('#play').click());await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:90000})}
  return p
}
// Stops the game's own loop and gives the page helpers to pose, step and photograph the scene.
const hold=p=>p.evaluate(()=>{
  const g=checkGame.game,v=checkGame.view,real=g.update.bind(g),draw=v.draw.bind(v),r=v.renderer;g.update=()=>{};v.draw=()=>{};let clock=5
  window.lab={g,v,draw,real,K:Math.abs(g.keeper(0).x+(g.keeper(0).x<0?-.75:.75))/13,
    run(secs,play=true,wide=3){for(let i=0;i<secs*60;i++){if(play){real(1/120,{x:0,z:0});real(1/120,{x:0,z:0})}clock+=1/60;draw(1/60,clock,wide)}},
    sheet(cols,rows,w,h){const c=document.createElement('canvas');c.width=cols*w;c.height=rows*h;return {c,x:c.getContext('2d'),cols,w,h,n:0}},
    add(s,text){const src=r.domElement,X=s.n%s.cols*s.w,Y=Math.floor(s.n/s.cols)*s.h,k=Math.min(src.width/s.w,src.height/s.h),sw=s.w*k,sh=s.h*k
      s.x.drawImage(src,(src.width-sw)/2,(src.height-sh)/2,sw,sh,X,Y,s.w,s.h);s.x.fillStyle='#000a';s.x.fillRect(X,Y,text.length*8+16,22);s.x.fillStyle='#fff';s.x.font='15px sans-serif';s.x.fillText(text,X+8,Y+16);s.n++},
    look(from,at,fov=41){v.camera.fov=fov;v.camera.updateProjectionMatrix();v.camera.position.set(...from);v.camera.lookAt(...at);v.camera.updateMatrixWorld();r.render(v.scene,v.camera)},
    out:s=>s.c.toDataURL('image/jpeg',.88).split(',')[1]}
})
const shot=async(p,name)=>jpg(name,await p.screenshot({type:'jpeg',quality:88}))
const wides=[[3,'live'],[2,'street'],[0,'follow'],[1,'wide']]
try{
  for(const time of times){
    const name=when[time]
    if(has('cams'))for(const [wide,label] of wides){const p=await make({time,wide});await p.waitForTimeout(3300);await shot(p,label+'-'+name);await p.context().close()}
    if(has('phone')){const p=await make({w:844,h:390,touch:true,scale:2,time});await p.waitForTimeout(3300);await shot(p,'phone-'+name);await p.context().close()}
    if(has('tall')){const p=await make({w:390,h:844,touch:true,scale:2,time});await p.waitForTimeout(3300);await shot(p,'tall-'+name);await p.context().close()}
    if(has('goals')){
      const p=await make({time});await hold(p)
      save('goals-'+name,await p.evaluate(()=>{
        const {g}=lab,s=lab.sheet(3,2,640,360)
        for(const side of [1,-1]){
          const q=g.players[side>0?0:g.n],goal=13*lab.K;g.restart(0);g.phase='play';g.owner=null
          for(const o of g.players)if(o!==q)Object.assign(o,{x:o.x*.5,stun:9})
          Object.assign(g.keeper(side>0?1:0),{x:side*(goal-.5),z:4});Object.assign(q,{x:side*9,z:2});g.hit=q
          Object.assign(g.b,{x:side*(goal-1),z:0,y:.137,vx:side*16,vy:0,vz:0,last:q,shot:true})
          for(let i=0;i<200&&g.phase!=='goal';i++)lab.run(1/60)
          for(const t of [.2,.7,.9]){lab.run(t);lab.add(s,(side>0?'right':'left')+' +'+t+' s '+g.phase)}
          for(let i=0;i<900&&g.phase==='goal';i++)lab.run(1/60)
        }
        return lab.out(s)
      }));await p.context().close()
    }
    if(has('shade')){
      const p=await make({time});await hold(p)
      save('shade-'+name,await p.evaluate(()=>{const {g,v,K}=lab,s=lab.sheet(2,2,960,540);g.restart(0);g.phase='play';lab.run(1,false)
        for(const [x,z] of [[-6,-3.9],[-6,5.2],[4.1,-3.6],[8.3,2.5]]){g.owner=null;Object.assign(g.user,{x:x*K-.5,z:z*K-.1,vx:0,vz:0});Object.assign(g.b,{x:x*K,z:z*K,y:.137,vx:0,vy:0,vz:0});v.reset();lab.run(.3,false);lab.look([x*K+.6,2.3,z*K+5],[x*K,.5,z*K]);lab.add(s,'in the shade')}
        return lab.out(s)}));await p.context().close()
    }
    if(has('close')){
      const p=await make({time});await hold(p)
      save('close-'+name,await p.evaluate(()=>{
        const {g,v,K}=lab,s=lab.sheet(3,3,800,450);g.restart(0);g.phase='play';lab.run(1,false)
        const put=(x,z,dx=.5)=>{g.owner=null;const u=g.user;Object.assign(u,{x:x*K-dx,z:z*K-.1,vx:0,vz:0});Object.assign(g.b,{x:x*K,z:z*K,y:.137,vx:0,vy:0,vz:0});v.reset();lab.run(.5,false)}
        put(4.85,-3.7);lab.look([4.85*K-.6,1.3,-3.7*K+3.6],[4.85*K,.2,-3.7*K]);lab.add(s,'mud patch')
        put(-6.31,2.5);lab.look([-6.31*K+.4,3,2.5*K+4.2],[-6.31*K,0,2.5*K]);lab.add(s,'mud patch from above')
        put(-3.5,-7,.45);lab.look([-3.5*K+.5,.75,-7*K+2.2],[-3.5*K,.25,-7*K]);lab.add(s,'grass round the ball')
        lab.look([-3.6*K,1.7,-8.4*K],[-4.6*K,.8,-12*K]);lab.add(s,'kash and water')
        lab.look([2.4*K,2.7,-7.4*K],[1.2*K,-.2,-14.5*K]);lab.add(s,'jetty and boats')
        lab.look([8*K,2.2,-5.6*K],[10*K,1.5,-10*K]);lab.add(s,'huts')
        lab.look([-6.6*K,1.9,-5.2*K],[-6.6*K,1.2,-9*K]);lab.add(s,'tea stall and crowd')
        lab.look([-13.6*K,1.7,-3.5*K],[-16*K,.8,-10*K]);lab.add(s,'left corner')
        lab.look([.6,.55,2.4],[.2,.2,0]);put(0,.2);lab.look([.6,.9,2.9],[0,.15,.2]);lab.add(s,'ball on the spot')
        return lab.out(s)
      }));await p.context().close()
    }
    if(has('around')){
      const p=await make({time});await hold(p)
      save('around-'+name,await p.evaluate(()=>{
        const s=lab.sheet(3,3,800,450),k=lab.K;lab.run(2,false)
        for(const [t,a,b] of [['from above',[0,17,17],[0,0,-6]],['left of the middle',[-6,3,4],[-9*k,1.6,-9*k]],['right of the middle',[6,3,4],[9*k,1.6,-9*k]],['left end',[-6,2.6,3],[-17*k,1.2,-1]],['right end',[6,2.6,3],[17*k,1.6,-1]],['near side from the far side',[0,3,-6],[0,.8,12*k]],['near left',[-6,2.6,-2],[-17*k,1.6,11*k]],['near right',[6,2.6,-2],[17*k,1.6,11*k]],['sky and water',[0,2.6,-8.6*k],[-3,3.6,-40*k]]]){lab.look(a,b,t[0]==='s'?50:41);lab.add(s,t)}
        return lab.out(s)
      }));await p.context().close()
    }
    if(has('corners')){
      const p=await make({time});await hold(p)
      save('corners-'+name,await p.evaluate(()=>{
        const {g,v,K}=lab,s=lab.sheet(4,4,640,360),X=13*K,Z=6.7*K
        for(const wide of [3,2,0,1])for(const [x,z,text] of [[-1,-1,'far left'],[1,-1,'far right'],[-1,1,'near left'],[1,1,'near right']]){
          g.restart(0);g.phase='play';const u=g.user;for(const q of g.players)if(q!==u)q.stun=99;g.owner=null
          Object.assign(u,{x:x*(X-1.4),z:z*(Z-.6)});Object.assign(g.b,{x:x*(X-1),z:z*(Z-.5),y:.137,vx:0,vy:0,vz:0});v.reset();lab.run(2.2,false,wide);lab.add(s,['Follow','Wide','Street','Live'][wide]+' '+text)
        }
        return lab.out(s)
      }));await p.context().close()
    }
    if(has('cover')){
      // The title picture, taken like those of the field in scene-sheet.mjs: three players on the run, seen from low.
      const p=await make({w:1440,h:810,time});await hold(p)
      const data=await p.evaluate(()=>{
        const {g,v}=lab,r=v.renderer;g.restart(0);g.phase='play'
        const u=g.user,[a,b]=g.team(1),far=g.players.filter(q=>q!==u&&q!==a&&q!==b)
        far.forEach((q,i)=>Object.assign(q,{x:-9+i*4.5,z:-5+i%2*1.4,stun:99}));Object.assign(u,{x:2.3,z:-3.4});g.owner=u;Object.assign(g.b,{x:u.x+.3,z:u.z+.3})
        const k={x:.62,z:.78,sprint:true};for(let i=0;i<67;i++){Object.assign(a,{x:u.x-1.75,z:u.z-1.7,stun:0,vx:u.vx,vz:u.vz,angle:u.angle,fx:u.fx,fz:u.fz});Object.assign(b,{x:u.x-3.5,z:u.z-2.5,vx:u.vx,vz:u.vz,angle:u.angle,fx:u.fx,fz:u.fz});g.lock=99;lab.real(1/120,k);if(i%2)lab.draw(1/60,40+i/120,3)}
        Object.assign(g.b,{x:u.x+.62,y:.137,z:u.z+.5});for(const q of far)q.x=60;lab.draw(.0001,41,3)
        v.sky.spots.visible=true;v.sel.visible=false;v.target.visible=false;lab.look([u.x-.6,1.45,u.z+5.5],[u.x-1.84,1.42,u.z-2],38)
        const s=document.createElement('canvas');s.width=1152;s.height=648;const c=s.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(r.domElement,0,0,1152,648)
        let q=.83,d;do{d=s.toDataURL('image/webp',q).split(',')[1];q-=.03}while(d.length*.75>146e3);return d
      })
      fs.writeFileSync('assets/river-'+name+'.webp',Buffer.from(data,'base64'));console.log('assets/river-'+name+'.webp',Math.round(data.length*.75));await p.context().close()
    }
  }
  // One gust from its start to its end, from the same spot: shade, grass, kash, palms, bunting, nets and water.
  if(has('wind'))for(const time of times){
    const p=await make({time});await hold(p)
    save('wind-'+when[time],await p.evaluate(()=>{const {g,v}=lab,s=lab.sheet(4,3,640,360);g.restart(0);g.phase='play';for(const [i,[a,b]] of [[[-3,3.6,5],[-5,.6,-8]],[[5,3,3],[8,1.3,-9]],[[-4,1.5,-4.5],[-1.5,.6,-11]]].entries())for(let n=0;n<4;n++){g.elapsed=20+n*.5;lab.draw(0,20+n*.5,3);lab.look(a,b);lab.add(s,(n*.5).toFixed(1)+' s')}return lab.out(s)}));await p.context().close()
  }
  if(has('fade')){
    const p=await make({time:0});await hold(p)
    save('fade',await p.evaluate(()=>{const s=lab.sheet(3,2,640,360);lab.v.setNight(false);lab.run(2.5,false);lab.add(s,'0 s');lab.v.setNight(true);for(let i=1;i<6;i++){lab.run(.22,false);lab.add(s,(i*.22).toFixed(2)+' s')}return lab.out(s)}));await p.context().close()
  }
  if(has('compare')){
    const p=await browser.newPage(),b64=f=>fs.readFileSync(f).toString('base64')
    save('compare',await p.evaluate(async list=>{const c=document.createElement('canvas');c.width=1920;c.height=540;const g=c.getContext('2d');for(const [i,d] of list.entries()){const m=new Image();m.src='data:image/jpeg;base64,'+d;await m.decode();g.drawImage(m,i*960,0,958,540)}return c.toDataURL('image/jpeg',.9).split(',')[1]},[b64(flag('before','snapshots/bank-before.jpg')),b64('snapshots/bank-live-day.jpg')]))
  }
  if(has('perf')){
    const list=[['new river',file,1],['Para Field',file,2]];if(old)list.unshift(['old river',old,1])
    for(const [w,h,scale,touch] of [[1280,720,1,false],[844,390,3,true]])for(const time of times){
      const pages=[]
      for(const [name,page,pitch] of list){
        const p=await make({page,w,h,scale,touch,time,pitch,quality:1});await hold(p)
        await p.evaluate(()=>{const r=lab.v.renderer,gl=r.getContext(),px=new Uint8Array(4);r.info.autoReset=false;lab.list=[];lab.t=9
          lab.timed=()=>{for(let i=0;i<60;i++){lab.real(1/120,{x:0,z:0});lab.real(1/120,{x:0,z:0});lab.t+=1/60;r.info.reset();const a=performance.now();lab.draw(1/60,lab.t,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);lab.list.push(performance.now()-a);lab.calls=r.info.render.calls;lab.tris=r.info.render.triangles}}})
        pages.push([name,p])
      }
      // They take turns, so that whatever else runs on this computer slows all of them alike.
      for(let i=0;i<14;i++)for(const [,p] of pages){await p.bringToFront();await p.evaluate(first=>{lab.timed();if(first)lab.list=[]},!i)}
      for(const [name,p] of pages){const m=await p.evaluate(()=>{const l=lab.list.sort((a,b)=>a-b),n=l.length;return [l[n>>1],l[n>>2],l[Math.floor(n*.95)],lab.calls,lab.tris,lab.v.quality]});console.log(w+'x'+h+'@'+scale,when[time],name.padEnd(10),'median',m[0].toFixed(2),'quartile',m[1].toFixed(2),'p95',m[2].toFixed(2),'ms | calls',m[3],'| tris',Math.round(m[4]/1000)+'k | quality',m[5]);await p.context().close()}
    }
  }
  if(has('load')){
    const list=[['new river',file,1],['Para Field',file,2]];if(old)list.unshift(['old river',old,1])
    for(const [name,page,pitch] of list){
      const p=await make({page,pitch:0});await hold(p)
      const m=await p.evaluate(async pitch=>{const {v,g}=lab,a=[],b=[];for(let i=0;i<5;i++){v.load(g,0);let t=performance.now();v.load(g,pitch);a.push(performance.now()-t);t=performance.now();lab.draw(.001,5,3);const q=new Uint8Array(4),gl=v.renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,q);b.push(performance.now()-t)}return [a,b].map(l=>l.map(x=>Math.round(x)))},pitch)
      console.log(name.padEnd(10),'build ms',m[0].join(' '),'| first frame ms',m[1].join(' '));await p.context().close()
    }
  }
  if(has('switch')){
    const p=await make();await hold(p)
    console.log(await p.evaluate(async()=>{const {v,g}=lab,out=[],mem=()=>{const m=v.renderer.info.memory;return m.geometries+' geometries '+m.textures+' textures '+v.renderer.info.programs.length+' programs'}
      for(let i=0;i<6;i++){for(const [pitch,look] of [[1,0],[1,1],[2,0],[0,0],[1,0],[0,1],[2,1],[1,0]]){v.painted=!!look;v.load(g,pitch);for(const n of [0,1]){v.setNight(n);lab.draw(0,5,3)}if(pitch===1&&!look){lab.last=mem()}}v.setNight(0);out.push(lab.last)}return out.join('\n')}));await p.context().close()
  }
  if(has('play'))for(const look of [0,1])for(const pitch of [0,1,2])for(const time of times){
    const p=await make({look,pitch,time});const until=Date.now()+20000;let i=0
    while(Date.now()<until){for(const k of [['ArrowRight','KeyD'],['ArrowUp','KeyS'],['ArrowLeft','KeyA'],['ArrowDown','KeyQ']][i++%4]){await p.keyboard.down(k);await p.waitForTimeout(220);await p.keyboard.up(k)}await p.waitForTimeout(150)}
    const m=await p.evaluate(()=>({clock:checkGame.game.time,phase:checkGame.game.phase,b:[checkGame.game.b.x,checkGame.game.b.z].map(v=>+v.toFixed(1))}));console.log('played look',look,'pitch',pitch,when[time],JSON.stringify(m),'errors',errors);await p.context().close()
  }
  // Pictures that must not have changed: Para Field, and the other two pitches in the looks this scene does not touch.
  if(has('grass')&&old)for(const [title,pitch,look] of [['Para Field',2,0],['Painted riverbank',1,1],['Painted Para Field',2,1],['Painted Old Dhaka',0,1]]){
    const pics=[]
    for(const page of [old,file]){const p=await make({page,pitch,look});await hold(p);pics.push(await p.evaluate(()=>{const s=[],{g,v}=lab;g.restart(0);for(const q of [...g.players,g.keeper(0),g.keeper(1)])q.x=70;for(const n of [0,1]){v.setNight(n);for(const [a,b] of [[[0,3,9],[0,.4,0]],[[-10,2.4,3],[-16,.5,-4]],[[3,1.2,-5],[4,.4,-9]]]){v.reset();lab.draw(0,7.5,3);lab.look(a,b);s.push(v.renderer.domElement.toDataURL('image/png'))}}return s}));await p.context().close()}
    const p=await browser.newPage();console.log(title+', old against new:',await p.evaluate(async([a,b])=>{const read=async d=>{const m=new Image();m.src=d;await m.decode();const c=document.createElement('canvas');c.width=m.width;c.height=m.height;const g=c.getContext('2d');g.drawImage(m,0,0);return g.getImageData(0,0,m.width,m.height).data};const out=[];for(let i=0;i<a.length;i++){const x=await read(a[i]),y=await read(b[i]);let n=0,top=0,l=9e9,t=9e9,r=0,low=0;for(let k=0;k<x.length;k++){const d=Math.abs(x[k]-y[k]);if(d>2){n++;const X=(k>>2)%1280,Y=Math.floor(k/5120);l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);low=Math.max(low,Y)}top=Math.max(top,d)}out.push(n+' of '+x.length+' values differ, most '+top+(n?', inside x '+l+'-'+r+' y '+t+'-'+low:''))}return out.join('; ')},pics))
  }
}finally{await browser.close()}
if(errors)console.log('ERRORS',errors)
