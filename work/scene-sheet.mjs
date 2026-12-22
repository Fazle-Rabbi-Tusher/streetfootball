// Pictures and measurements of day and night, shadows and background life, saved in snapshots/scene-*.jpg.
// Build its page first: node build.mjs --test --out=test-e.html
// node scene-sheet.mjs [view fade shadow life goal title big perf bench cams corners strip] [--venue=2] [--time=0,1] [--page=test-e.html] [--tag=before-]
// cams: the four cameras. corners: the ball in every corner and at both goals, from each camera. strip: 6 s of background life.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const args=process.argv.slice(2),flag=(n,d)=>args.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)??d
const file=flag('page','test-e.html'),tag=flag('tag',''),only=args.filter(a=>!a.startsWith('--'))
const parts=only.length?only:['view','fade','shadow','life','goal','title','big','perf']
const venues=flag('venue','0,1,2').split(',').map(Number),times=flag('time','0,1').split(',').map(Number)
const place=['dhaka','river','field'],when=['day','night']
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const jpg=(name,data)=>{fs.writeFileSync('snapshots/scene-'+tag+name+'.jpg',data);console.log('snapshots/scene-'+tag+name+'.jpg')}
async function make({page=file,w=1280,h=720,touch=false,scale=1,play=true,...prefs}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:touch,isMobile:touch}),p=await ctx.newPage()
  p.on('pageerror',e=>console.error('PAGE ERROR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL/.test(m.text()))console.error(m.text().slice(0,900))})
  await p.addInitScript(prefs=>{
    localStorage['goli-prefs-1']=JSON.stringify(prefs)
    // The same match every time.
    let s=77;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  },{sound:0,lang:'en',size:4,...prefs})
  await p.goto(new URL(page,import.meta.url).href);await p.evaluate(()=>document.fonts.ready)
  if(play){
    await p.evaluate(()=>document.querySelector('#play').click())
    await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
  }
  return p
}
const shot=async(p,name)=>jpg(name,await p.screenshot({type:'jpeg',quality:86}))
// Stops the game's own loop and gives the page a few helpers to pose, step and photograph the scene.
const hold=p=>p.evaluate(()=>{
  const g=checkGame.game,v=checkGame.view
  const real=g.update.bind(g),draw=v.draw.bind(v),r=v.renderer
  g.update=()=>{};v.draw=()=>{}
  let clock=5
  window.lab={g,v,draw,real,
    // Moves the match and the picture on by some seconds, at 60 frames a second.
    run(secs,play=true,wide=3){for(let i=0;i<secs*60;i++){if(play){real(1/120,{x:0,z:0});real(1/120,{x:0,z:0})}clock+=1/60;draw(1/60,clock,wide)}},
    sheet(cols,rows,w,h){const c=document.createElement('canvas');c.width=cols*w;c.height=rows*h;return {c,x:c.getContext('2d'),cols,w,h,n:0}},
    add(s,text,crop=null){
      const src=r.domElement,X=s.n%s.cols*s.w,Y=Math.floor(s.n/s.cols)*s.h,k=Math.min(src.width/s.w,src.height/s.h),sw=s.w*k,sh=s.h*k
      s.x.drawImage(src,(src.width-sw)/2,(src.height-sh)/2,sw,sh,X,Y,s.w,s.h)
      s.x.fillStyle='#000a';s.x.fillRect(X,Y,s.w,24);s.x.fillStyle='#fff';s.x.font='16px sans-serif';s.x.fillText(text,X+8,Y+17);s.n++
    },
    look(from,at){v.camera.position.set(...from);v.camera.lookAt(...at);v.camera.updateMatrixWorld();r.render(v.scene,v.camera)},
    out:s=>s.c.toDataURL('image/jpeg',.88).split(',')[1]}
})
const save=(name,data)=>jpg(name,Buffer.from(data,'base64'))
try{
  for(const pitch of venues)for(const time of times){
    const name=place[pitch]+'-'+when[time]
    if(tag&&time)continue
    if(parts.includes('view')){
      for(const [size,w,h,touch,scale] of [['pc',1280,720,false,1],['phone',844,390,true,2]])for(const wide of size==='pc'?[3,1]:[3]){
        const p=await make({w,h,touch,scale,pitch,time,wide})
        await p.evaluate(()=>{checkGame.game.restart(0)});await p.waitForTimeout(4200)
        await shot(p,name+'-'+size+(wide===1?'-wide':''));await p.context().close()
      }
    }
    for(const wide of parts.includes('corners')?flag('cam','3,2,0,1').split(',').map(Number):[]){
      const [w,h,touch]=flag('phone','')?[844,390,true]:[1280,720,false],p=await make({w,h,touch,pitch,time,wide});await hold(p)
      save(name+'-corners-'+['follow','wide','street','live'][wide]+(touch?'-phone':''),await p.evaluate(wide=>{
        const {g,v}=lab,s=lab.sheet(3,2,innerWidth>innerHeight*2?844:800,innerWidth>innerHeight*2?390:450),X=Math.abs(g.keeper(0).x)+.75,Z=6.7*X/13
        for(const [x,z,text] of [[-1,-1,'far left'],[1,-1,'far right'],[-.96,0,'left goal'],[-1,1,'near left'],[1,1,'near right'],[.96,0,'right goal']]){
          g.restart(0);g.phase='play';const u=g.user;for(const q of g.players)if(q!==u)q.stun=99;g.owner=null
          Object.assign(u,{x:x*(X-1.4),z:z*(Z-.6)});Object.assign(g.b,{x:x*(X-1),z:z*(Z-.5),y:.137,vx:0,vy:0,vz:0});v.reset();lab.run(2.2,false,wide);lab.add(s,text)
        }
        return lab.out(s)
      },wide));await p.context().close()
    }
    if(parts.includes('cams')){
      const p=await make({pitch,time});await hold(p)
      save(name+'-cams',await p.evaluate(()=>{const s=lab.sheet(2,2,960,540);lab.g.restart(0);for(const [m,t] of [[3,'Live'],[2,'Street'],[0,'Follow'],[1,'Wide']]){lab.v.reset();lab.run(2,false,m);lab.add(s,t)}return lab.out(s)}));await p.context().close()
    }
    // The title picture of the field, rendered from the pitch itself into assets/ (the build puts it in the page).
    if(parts.includes('cover')){
      const p=await make({w:1440,h:810,pitch,time,scale:1});await hold(p)
      const data=await p.evaluate(()=>{
        const {g,v}=lab,r=v.renderer;g.restart(0);g.phase='play'
        const u=g.user,[a,b]=g.team(1),far=g.players.filter(q=>q!==u&&q!==a&&q!==b)
        far.forEach((q,i)=>Object.assign(q,{x:-9+i*4.5,z:-5+i%2*1.4,stun:99}))
        Object.assign(u,{x:-1.2,z:-3.4});g.owner=u;Object.assign(g.b,{x:u.x+.3,z:u.z+.3})
        const k={x:.62,z:.78,sprint:true};for(let i=0;i<67;i++){Object.assign(a,{x:u.x-1.75,z:u.z-1.7,stun:0,vx:u.vx,vz:u.vz,angle:u.angle,fx:u.fx,fz:u.fz});Object.assign(b,{x:u.x-3.5,z:u.z-2.5,vx:u.vx,vz:u.vz,angle:u.angle,fx:u.fx,fz:u.fz});g.lock=99;lab.real(1/120,k);if(i%2)v.draw=()=>{},lab.draw(1/60,40+i/120,3)}
        Object.assign(g.b,{x:u.x+.62,y:.137,z:u.z+.5});for(const q of far)q.x=60;lab.draw(.0001,41,3)
        v.sky.spots.visible=true;v.sel.visible=false;v.target.visible=false;v.camera.fov=38;v.camera.updateProjectionMatrix()
        lab.look([u.x-.5,1.15,u.z+5.1],[u.x-1.75,1.36,u.z-2])
        const s=document.createElement('canvas');s.width=1152;s.height=648;const c=s.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(r.domElement,0,0,1152,648)
        return s.toDataURL('image/webp',.52).split(',')[1]
      })
      fs.writeFileSync('assets/'+place[pitch]+'-'+when[time]+'.webp',Buffer.from(data,'base64'));console.log('assets/'+place[pitch]+'-'+when[time]+'.webp',data.length);await p.context().close()
    }
    if(parts.includes('strip')){
      const p=await make({pitch,time});await hold(p)
      save(name+'-strip',await p.evaluate(()=>{const s=lab.sheet(3,2,800,450);lab.g.restart(0);lab.run(13.5,false);for(let i=0;i<6;i++){lab.run(1,false);lab.look([-1,3.4,9],[.5,2.3,-9]);lab.add(s,(i+1)+' s')}return lab.out(s)}));await p.context().close()
    }
    if(parts.includes('big')){
      const p=await make({pitch,time,size:5,wide:1});await p.waitForTimeout(3500);await shot(p,name+'-5v5')
      await hold(p)
      save(name+'-5v5-corner',await p.evaluate(()=>{const s=lab.sheet(2,1,960,540),v=lab.v;for(const x of [-1,1]){lab.look([x*12,3.4,12],[x*19,.5,-6]);lab.add(s,x<0?'left end':'right end')}return lab.out(s)}))
      await p.context().close()
    }
    if(parts.includes('shadow')){
      const p=await make({pitch,time});await hold(p)
      save(name+'-shadow',await p.evaluate(()=>{
        const {g,v,draw}=lab,s=lab.sheet(3,2,640,400);g.restart(0);g.phase='play';lab.run(1.2)
        const u=g.user,b=g.b;g.owner=null
        for(const y of [.2,1,3]){v.dirt.reset();Object.assign(b,{x:u.x+1.5,z:u.z+.2,y,vx:0,vy:0,vz:0});draw(.0001,6,3);lab.look([u.x+.8,3.2,u.z+7.4],[u.x+.8,1.45,u.z]);lab.add(s,'ball at '+y+' m')}
        lab.look([u.x-1.4,.8,u.z+2],[u.x,.25,u.z]);lab.add(s,'feet')
        const k=g.players[2*g.n],o=g.players[g.n]
        g.restart(0);g.phase='play';for(const q of g.players)if(q!==k){q.x=6+q.i;q.z=5;q.stun=9}
        g.owner=null;Object.assign(b,{x:k.x+9,z:0,y:.3,vx:-19,vz:-1.5*19/9,vy:4.6,shot:true,last:o,free:.3,spin:0})
        let at=0;for(let i=0;i<70&&s.n<6;i++){lab.run(1/60);if(k.dive)at++;if(at===10||at===24){lab.look([k.x+5.6,2.1,k.z+1.6],[k.x,.7,k.z]);lab.add(s,'dive '+at)}}
        return lab.out(s)
      }));await p.context().close()
    }
    if(parts.includes('life')){
      const p=await make({pitch,time});await hold(p)
      save(name+'-life',await p.evaluate(()=>{
        const s=lab.sheet(3,2,640,360);lab.run(3,false)
        for(let i=0;i<6;i++){lab.run(1,false,1);lab.look([0,4.6,9.5],[-1,2.9,-9]);lab.add(s,i+' s')}
        return lab.out(s)
      }))
      save(name+'-around',await p.evaluate(()=>{
        const s=lab.sheet(3,2,640,400),k=checkGame.view.sun.shadow.camera.right/20
        for(const [t,a,b] of [['tea stall side',[-7*k,2.2,-1.5],[-9*k,1.7,-8.2*k]],['middle',[1,2.2,-1],[0,2.4,-8.2*k]],['right side',[7*k,2.2,-1.5],[9*k,1.7,-8.2*k]],['left end',[-6,2.4,3],[-15*k,1.9,-1]],['right end',[6,2.4,3],[15*k,1.9,-1]],['sky',[0,1.7,9],[0,7,-9]]]){lab.look(a,b);lab.add(s,t)}
        return lab.out(s)
      }));await p.context().close()
    }
    if(parts.includes('goal')){
      const p=await make({pitch,time});await hold(p)
      save(name+'-goal',await p.evaluate(()=>{
        const {g}=lab,s=lab.sheet(3,2,640,360),q=g.players[0],goal=Math.abs(g.keeper(1).x)+.75
        g.restart(1);g.phase='play';g.owner=null
        for(const o of g.players)if(o!==q)Object.assign(o,{x:o.x*.5,stun:9})
        Object.assign(g.keeper(1),{x:goal-.5,z:4});Object.assign(q,{x:9,z:2});g.hit=q
        Object.assign(g.b,{x:goal-1,z:0,y:.137,vx:16,vy:0,vz:0,last:q,shot:true})
        for(let i=0;i<200&&g.phase!=='goal';i++)lab.run(1/60)
        for(const t of [.15,.3,.4,.5,.6,.8]){lab.run(t);lab.add(s,'+'+t+' s, '+g.phase)}
        return lab.out(s)
      }));await p.context().close()
    }
    if(parts.includes('perf')){
      for(const [w,h,scale,touch] of [[844,390,3,true],[1280,720,1,false]])for(const size of flag('sizes','4').split(',').map(Number)){
        const p=await make({w,h,scale,touch,pitch,time,size,quality:1})
        await p.waitForTimeout(1500)
        const m=await p.evaluate(async()=>{
          const v=checkGame.view,r=v.renderer,gl=r.getContext(),draw=v.draw.bind(v),px=new Uint8Array(4),list=[];let calls=0,tris=0
          r.info.autoReset=false
          v.draw=(...a)=>{
            // Reading one pixel waits for the graphics card, so this is the whole cost of the frame.
            r.info.reset();const t=performance.now();draw(...a);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);list.push(performance.now()-t)
            calls+=r.info.render.calls;tris+=r.info.render.triangles
          }
          await new Promise(f=>setTimeout(f,20000))
          let lights=0;v.scene.traverse(o=>{if(o.isLight&&o.visible)lights++})
          const n=list.length;list.sort((a,b)=>a-b)
          const e=gl.getExtension('WEBGL_debug_renderer_info')
          return {n,avg:list.reduce((a,b)=>a+b)/n,mid:list[n>>1],p99:list[Math.floor(n*.99)],max:list[n-1],calls:calls/n,tris:tris/n,lights,quality:v.quality,programs:r.info.programs.length,gpu:gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}
        })
        console.log([name,size+'v'+size,w+'x'+h+'@'+scale,'avg '+m.avg.toFixed(2),'median '+m.mid.toFixed(2),'p99 '+m.p99.toFixed(2),'worst '+m.max.toFixed(1)+' ms','frames '+m.n,'calls '+m.calls.toFixed(0),'tris '+(m.tris/1000).toFixed(0)+'k','lights '+m.lights,'quality '+m.quality,m.gpu.slice(0,60)].join(' | '))
        await p.context().close()
      }
    }
  }
  // node scene-sheet.mjs bench --against=older-page.html compares two builds on a busy computer: the older
  // page, day and night take turns every second, so whatever else is running slows all three alike.
  if(parts.includes('bench'))for(const pitch of venues)for(const [w,h,scale,touch] of [[844,390,3,true],[1280,720,1,false]]){
    const old=flag('against',file),pages=[]
    for(const [name,page,time] of [['before',old,0],['day',file,0],['night',file,1]]){
      const p=await make({page,w,h,scale,touch,pitch,time,size:+flag('size','4')});await hold(p)
      await p.evaluate(()=>{const {v}=lab,r=v.renderer,gl=r.getContext(),px=new Uint8Array(4);lab.list=[]
        const draw=lab.draw;lab.timed=()=>{let t=lab.t||9;for(let i=0;i<40;i++){lab.real(1/120,{x:0,z:0});lab.real(1/120,{x:0,z:0});t+=1/60;const a=performance.now();draw(1/60,t,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);lab.list.push(performance.now()-a)}lab.t=t}})
      pages.push([name,p])
    }
    for(let i=0;i<31;i++)for(const [,p] of pages){await p.bringToFront();await p.evaluate(first=>{lab.timed();if(first)lab.list=[]},!i)}
    let base
    for(const [name,p] of pages){
      const m=await p.evaluate(()=>{const l=lab.list.sort((a,b)=>a-b),n=l.length;return {n,q:l[n>>2],mid:l[n>>1],avg:l.reduce((a,b)=>a+b)/n,p99:l[Math.floor(n*.99)]}})
      base||=m;console.log([place[pitch],w+'x'+h+'@'+scale,name,'quartile '+m.q.toFixed(2),'median '+m.mid.toFixed(2)+' ('+(100*m.mid/base.mid-100).toFixed(0)+'%)','average '+m.avg.toFixed(2),'p99 '+m.p99.toFixed(1)+' ms',m.n+' frames'].join(' | '))
      await p.context().close()
    }
  }
  if(parts.includes('fade')&&!tag)for(const pitch of venues){
    const p=await make({pitch,time:0});await hold(p);await p.evaluate(()=>lab.run(2.5))
    await p.evaluate(()=>document.querySelector('#time').click())
    save(place[pitch]+'-fade',await p.evaluate(()=>{const s=lab.sheet(3,2,640,360);lab.v.setNight(false);lab.run(1.5,false);lab.add(s,'0 s');lab.v.setNight(true);for(let i=1;i<6;i++){lab.run(.22,false);lab.add(s,(i*.22).toFixed(2)+' s')}return lab.out(s)}))
    await p.context().close()
  }
  if(parts.includes('title'))for(const pitch of venues)for(const lang of flag('lang','en').split(','))for(const time of times)for(const [size,w,h,touch] of [['pc',1280,720,false],['phone',844,390,true],['small',568,320,true],['port',390,844,true]]){
    if(tag&&time)continue
    const p=await make({w,h,touch,time,pitch,lang,play:false});await p.waitForTimeout(1300);await shot(p,'title-'+place[pitch]+(lang==='en'?'':'-'+lang)+'-'+when[time]+'-'+size);await p.context().close()
  }
}finally{await browser.close()}
