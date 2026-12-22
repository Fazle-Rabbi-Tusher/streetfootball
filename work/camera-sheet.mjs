// The Live camera in pictures and numbers. Saves contact sheets to snapshots/camera-*.jpg and measures
// about 40 seconds of play against the other views: is the ball and the player always in the clear part
// of the screen, how smoothly does the camera move, and does it ever see past the scenery.
// Build its page first: node build.mjs --test --out=test-a.html
//   node camera-sheet.mjs                 sheets and numbers
//   node camera-sheet.mjs numbers         numbers only (a word picks parts: move, corners, lob, goal, tall, numbers)
//   node camera-sheet.mjs numbers live    the same for the Live view alone
//   node camera-sheet.mjs same=old.html   checks that Street, Follow and Wide draw the same pixels as another build
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const words=process.argv.slice(2),same=words.find(w=>w.startsWith('same='))?.slice(5),parts=words.filter(w=>!w.includes('=')&&w!=='live')
const modes=words.includes('live')?[3]:[3,2,1],doing=p=>!same&&(!parts.length||parts.includes(p))
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const errors=[]
// The page's clock only moves when the script says so, and chance is seeded, so every run is the same.
function clockwork(){
  let seed=7,queue=[],id=0,hold=false
  window.reseed=n=>{seed=n}
  Math.random=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  let now=0;performance.now=()=>now
  const real=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>{queue.push([++id,f]);return id}
  window.cancelAnimationFrame=n=>{queue=queue.filter(q=>q[0]!==n)}
  const run=()=>{now+=1000/60;const q=queue;queue=[];for(const [,f] of q)f(now)}
  // Stops by itself on the first frame of the match, always at the same moment on the clock.
  const pump=()=>{
    if(window.checkGame?.game&&document.getElementById('loading').hidden){hold=true;now=1e5}
    if(hold)return
    run();real(pump)
  };real(pump)
  window.held=()=>hold
  window.step=n=>{for(let i=0;i<n;i++)run()}
}
// A simple stand-in for the person: runs, passes, lobs and shoots, so the ball goes everywhere.
function driver(){
  const g=checkGame.game,update=g.update.bind(g),X=Math.abs(g.keeper(0).x)+.75
  let n=0,k={x:0,z:0}
  window.X=X;window.Z=6.7*X/13;window.K=X/13;window.auto=true
  g.update=(dt,...rest)=>{
    if(!window.auto)return update(dt,window.keys||{x:0,z:0})
    const p=g.user,b=g.b
    if(n++%14===0&&g.phase==='play'){
      const has=g.owner===p
      if(has){
        const foe=g.team(1).some(q=>Math.hypot(q.x-p.x,q.z-p.z)<2.1)
        k={x:1,z:Math.sin(n*.004)*.8,sprint:!foe}
        if(p.x>X-3)k.x=-.2
        if(g.charging){if(g.charge>.5)g.action('release',{x:1,z:p.z>0?-.6:.6})}
        else if(X-p.x<8)g.action('shoot',k)
        else if(foe&&Math.random()<.3)g.action('pass',k)
        else if(Math.random()<.035){g.action('lob',k);g.action('unlob',k)}
      }else{
        const m=Math.hypot(b.x-p.x,b.z-p.z)||1;k={x:(b.x-p.x)/m,z:(b.z-p.z)/m,sprint:m>3}
        if(m<1.2&&g.owner&&g.owner.team)g.action('shoot',k)
        if(g.owner===g.keeper(0)&&Math.random()<.2)g.action('pass',{x:.5,z:1})
      }
    }
    update(dt,k)
  }
}
async function match({w,h,touch=false,size=3,pitch=0,mode=3,file='test-a.html'}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch})
  const page=await ctx.newPage();page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)})
  await page.addInitScript(clockwork)
  await page.addInitScript(p=>localStorage.setItem('goli-prefs-1',JSON.stringify(p)),{size,pitch,wide:mode,level:1,minutes:5,sound:0,voice:0,lang:'en'})
  await page.goto(new URL(file,import.meta.url).href);await page.evaluate(()=>document.fonts.ready)
  await page.evaluate(()=>reseed(5))
  if(touch)await page.tap('#play');else await page.click('#play')
  await page.waitForFunction(()=>window.held(),null,{timeout:60000,polling:50})
  await page.evaluate(driver);await page.evaluate(()=>reseed(11))
  return page
}
const pics=[]
const snap=async(page,label)=>pics.push([label,(await page.screenshot({type:'jpeg',quality:88})).toString('base64')])
async function sheet(name,cols,wide){
  const page=await browser.newPage()
  const data=await page.evaluate(async([pics,cols,wide])=>{
    const list=await Promise.all(pics.map(async([label,d])=>{const i=new Image();i.src='data:image/jpeg;base64,'+d;await i.decode();return [label,i]}))
    const high=Math.round(wide*list[0][1].height/list[0][1].width),c=document.createElement('canvas')
    c.width=cols*wide;c.height=Math.ceil(list.length/cols)*high;const g=c.getContext('2d')
    list.forEach(([label,i],n)=>{const x=n%cols*wide,y=Math.floor(n/cols)*high;g.drawImage(i,x,y,wide-2,high-2);g.font='bold 14px sans-serif';g.fillStyle='#000a';g.fillRect(x,y,g.measureText(label).width+10,19);g.fillStyle='#fff';g.fillText(label,x+5,y+14)})
    return c.toDataURL('image/jpeg',.88).split(',')[1]
  },[pics,cols,wide])
  fs.writeFileSync('snapshots/camera-'+name+'.jpg',Buffer.from(data,'base64'));await page.close();pics.length=0
}
// Puts the ball at somebody's feet, everyone else in a likely shape around it, and lets the camera settle.
const place=(page,x,z,extra={})=>page.evaluate(([x,z,extra])=>{
  const g=checkGame.game;auto=false;keys={x:0,z:0};g.restart(0);g.phase='play'
  const p=g.users[0];x*=X;z*=Z
  const inside=(v,m)=>Math.max(-m,Math.min(m,v))
  g.players.forEach((q,i)=>{if(!q.gk&&q!==p)Object.assign(q,{x:inside(x*.6+(i*37%11-5)*1.5,X-1),z:inside((i*53%9-4)*1.5,Z-1),stun:99})})
  for(const s of [0,1])Object.assign(g.keeper(s),{stun:99})
  Object.assign(p,{x:inside(x,X-.5),z:inside(z,Z-.4)});g.owner=null;g.lock=99
  Object.assign(g.b,{x:inside(x+.35,X-.2),z:inside(z,Z-.2),y:.137,vx:0,vz:0,vy:0,free:0},extra)
  checkGame.view.reset();step(110)
},[x,z,extra])
// From one end to the other: a run, a pass, another run and a shot.
async function move(page,name,cols,wide){
  await page.evaluate(()=>{
    const g=checkGame.game;g.restart(0);g.phase='play';auto=false;keys={x:1,z:.15,sprint:true}
    const [p,m]=g.team(0);Object.assign(p,{x:-X+2.5,z:-1});Object.assign(m,{x:-X+9,z:3.6})
    for(const q of g.team(1))Object.assign(q,{x:q.x*.4+3,stun:4})
    Object.assign(g.b,{x:p.x+.4,z:p.z});g.owner=p;checkGame.view.reset()
  })
  for(let i=0;i<12;i++){
    await page.evaluate(i=>{
      const g=checkGame.game
      for(let n=0;n<(i?24:2);n++){
        const p=g.user
        if(i===4&&n===0)g.action('pass',{x:.7,z:.7})
        if(g.owner===p&&X-p.x<8.5&&!g.charging&&!g.pending)g.action('shoot',{x:1,z:-.3})
        if(g.charging&&g.charge>.5)g.action('release',{x:1,z:-.6})
        keys={x:1,z:g.owner===p?-.12*Math.sign(p.z):0,sprint:true};step(1)
      }
    },i)
    await snap(page,(i*.4).toFixed(1)+' s')
  }
  await sheet(name,cols,wide)
}
// Plays on without drawing and looks at every frame: 40 seconds at 60 a second.
const measure=page=>page.evaluate(()=>{
  const v=checkGame.view,g=checkGame.game,cam=v.camera,W=innerWidth,H=innerHeight;v.renderer.render=()=>{}
  auto=true;g.restart(0);g.phase='play';step(1)
  const seen=[...document.querySelectorAll('#mobile button,#stick,#score,#tools button')].filter(e=>e.offsetWidth&&getComputedStyle(e).display!=='none').map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.dataset.key,x:(r.left+r.right)/2,y:(r.top+r.bottom)/2,w:r.width/2,h:r.height/2,round:!!e.closest('#mobile')}})
  const bad=(x,y,m)=>x<W*m||x>W*(1-m)||y<H*m||y>H*(1-m)?'edge':seen.find(s=>s.round?Math.hypot(x-s.x,y-s.y)<s.w:Math.abs(x-s.x)<s.w&&Math.abs(y-s.y)<s.h)?.id
  const P=cam.position.constructor,ray=new P(),out={frames:0,ball:0,player:0,where:{},goal:0,shots:0,step:0,turn:0,spin:0,low:99,high:0,near:99,far:0,past:0,roof:0,yaw:0,tall:[],jerk:0,lean:[],after:0}
  let last=null,vel=null,lastUser=g.user,since=0,held=999
  for(let i=0;out.frames<2400&&i<9000;i++){
    step(1)
    if(g.phase!=='play'){last=vel=null;since=0;if(g.phase==='end')break;continue}
    since++;if(since<2)continue
    out.frames++
    const b=g.b,p=g.user,e=cam.matrixWorld.elements,yaw=Math.atan2(-e[8],e[10])
    let [x,y]=v.project(b.x,b.y,b.z),w=bad(x,y,.03);if(w){out.ball++;out.where['ball '+w]=(out.where['ball '+w]||0)+1}
    ;[x,y]=v.project(p.x,1,p.z);if(p!==lastUser){lastUser=p;held=0}held++;w=bad(x,y,.03);if(w){out.player++;out.after=Math.max(out.after,held);out.where['player '+w]=(out.where['player '+w]||0)+1}
    const c=cam.position,feet=v.project(p.x,0,p.z),up=v.project(p.x,0,p.z-.3),head=v.project(p.x,1.75,p.z)
    out.tall.push((feet[1]-head[1])/H);out.lean.push(Math.abs(Math.atan2(up[0]-feet[0],feet[1]-up[1])))
    if(b.x>X-9&&g.owner===p){out.shots++;const a=v.project(X,.95,-1.9),d=v.project(X,.95,1.9);if([a,d].some(q=>q[0]<0||q[0]>W||q[1]<0||q[1]>H)){out.goal++;}}
    if(last){
      const s=Math.hypot(c.x-last[0],c.y-last[1],c.z-last[2]);out.step=Math.max(out.step,s);out.turn=Math.max(out.turn,Math.abs(yaw-last[3]))
      const now=[c.x-last[0],c.y-last[1],c.z-last[2]];if(vel)out.jerk=Math.max(out.jerk,Math.hypot(now[0]-vel[0],now[1]-vel[1],now[2]-vel[2]));vel=now
    }
    last=[c.x,c.y,c.z,yaw];out.yaw=Math.max(out.yaw,Math.abs(yaw));out.low=Math.min(out.low,c.y);out.high=Math.max(out.high,c.y)
    // Past the end of a side wall, or over the far roofs.
    let past=false,roof=false
    for(const sx of [-1,1])for(let sy=-1;sy<=1;sy+=.25){
      ray.set(sx,sy,.5).unproject(cam).sub(c)
      const t=(sx*15.4*K-c.x)/ray.x;if(t>0){const Y=c.y+ray.y*t;if(Y>0&&Y<6*K&&c.z+ray.z*t>8.7*K)past=true}
    }
    ray.set(0,1,.5).unproject(cam).sub(c);const t=(-8.3*K-c.z)/ray.z;if(c.y+ray.y*t>(g.rural?6.6:10.6)*K)roof=true
    out.past+=past;out.roof+=roof
  }
  out.tall.sort((a,b)=>a-b);out.lean.sort((a,b)=>a-b);const pc=q=>+(100*out.tall[Math.floor(q*(out.tall.length-1))]).toFixed(0)
  const f=n=>+(100*n/out.frames).toFixed(2),deg=180/Math.PI
  return {frames:out.frames,'ball covered %':f(out.ball),'player covered %':f(out.player),where:out.where,'goal cut off %':+(100*out.goal/(out.shots||1)).toFixed(1),
    'biggest step cm':+(out.step*100).toFixed(1),'biggest speed change cm/frame':+(out.jerk*100).toFixed(1),'biggest turn deg':+(out.turn*deg).toFixed(3),'most turned deg':+(out.yaw*deg).toFixed(1),'height m':out.low.toFixed(2)+' to '+out.high.toFixed(2),
    'player height % (small, usual, large)':[pc(.05),pc(.5),pc(.95)].join(' '),'stick up leans deg (usual, most)':[.5,1].map(q=>(out.lean[Math.floor(q*(out.lean.length-1))]*deg).toFixed(0)).join(' '),'past the wall %':f(out.past),'over the roofs %':f(out.roof),'longest after a switch, frames':out.after,score:g.points.join('-')}
})
const names={0:'Follow',1:'Wide',2:'Street',3:'Live'}
const desktop={w:1280,h:720},phone={w:844,h:390,touch:true},tall={w:390,h:844,touch:true}
try{
  if(same){
    for(const [n,o] of [[0,desktop],[1,desktop],[2,desktop],[1,phone],[1,tall]]){
      // Chrome's software renderer now and then rounds a few pixels differently, even for one and the same
      // page, so a picture that differs gets two more tries. The camera's numbers must match every time.
      const good=new Set()
      for(let tries=0;tries<3&&good.size<8;tries++){
        const shots=[]
        for(const file of [same,'test-a.html']){
          const page=await match({...o,mode:n,file,size:n===1?5:3}),list=[]
          await page.evaluate(()=>{const r=checkGame.view.renderer,draw=r.render.bind(r);window.paint=draw;r.render=()=>{};auto=true})
          for(let i=0;i<8;i++)list.push(await page.evaluate(i=>{
            const g=checkGame.game,v=checkGame.view,r=v.renderer;if(i===5){g.restart(1);g.phase='play';Object.assign(g.b,{x:X-1,z:0,vx:17,vz:0,vy:0,y:.2});g.owner=null;Object.assign(g.keeper(1),{z:5})}
            const f=r.render;step(i===6?20:75);r.render=paint;step(1);const data=r.domElement.toDataURL('image/png');r.render=f
            return {data,camera:[...v.camera.matrixWorld.elements,...v.camera.projectionMatrix.elements].join()}
          },i))
          shots.push(list);await page.context().close()
        }
        const [a,b]=shots
        assert.deepEqual(a.map(d=>d.camera),b.map(d=>d.camera));assert.ok(new Set(a.map(d=>d.data)).size>5)
        a.forEach((d,i)=>{if(d.data===b[i].data)good.add(i)})
      }
      console.log(names[n],o.w+'x'+o.h,'same camera, and '+good.size+' of 8 pictures are the same to the last pixel')
      assert.equal(good.size,8)
    }
  }
  if(doing('move')){
    for(const [name,o] of [['move',desktop],['phone',phone],['move-river',{...desktop,pitch:1,size:5}],['wide',{...desktop,mode:1}],['street',{...desktop,mode:2}]]){
      const page=await match(o);await move(page,name,o===phone?3:4,o===phone?640:480);await page.context().close()
    }
  }
  if(doing('corners'))for(const [name,o] of [['corners-3',{...desktop,size:3}],['corners-5',{...desktop,size:5,pitch:1}],['corners-phone',{...phone,size:3}],['corners-phone-5',{...phone,size:5,pitch:1}]]){
    const page=await match(o)
    for(const [x,z,label] of [[-1,-1,'far left'],[0,-1,'far middle'],[1,-1,'far right'],[-.93,0,'left goal'],[0,0,'middle'],[.93,0,'right goal'],[-1,1,'near left'],[0,1,'near middle'],[1,1,'near right']]){
      await place(page,x,z);await snap(page,label)
    }
    await sheet(name,3,o.touch?640:560);await page.context().close()
  }
  if(doing('lob'))for(const [name,o] of [['lob',{...desktop,size:5}],['lob-phone',{...phone,size:3,pitch:1}]]){
    const page=await match(o);await place(page,-.55,.3)
    await page.evaluate(()=>{const g=checkGame.game,[p,m]=g.team(0);Object.assign(m,{x:p.x+13,z:-3,stun:0});g.owner=p;g.lock=0;g.pass(p,1,-.4,m,true)})
    for(let i=0;i<9;i++){await page.evaluate(i=>step(i?13:1),i);await snap(page,(i*.22).toFixed(2)+' s')}
    await sheet(name,3,o.touch?640:560);await page.context().close()
  }
  if(doing('goal'))for(const [name,o] of [['goal',desktop],['goal-phone',phone]]){
    const page=await match(o);await place(page,.55,.35)
    await page.evaluate(()=>{const g=checkGame.game;Object.assign(g.keeper(1),{z:4});g.hit=g.user;Object.assign(g.b,{vx:15,vz:-5.2,vy:2,shot:true,last:g.user})})
    for(let i=0;i<16;i++){
      await page.evaluate(i=>{if(i===5)checkGame.game.celebrate('knee',0);step(i?i<6?10:22:1)},i)
      await snap(page,await page.evaluate(()=>checkGame.game.phase))
    }
    await sheet(name,4,480);await page.context().close()
  }
  if(doing('tall')){
    const page=await match(tall);await page.waitForTimeout(6000) // the turn-your-phone card gets out of the way
    await move(page,'tall-move',6,260)
    for(const [x,z,label] of [[-1,-1,'far left'],[1,-1,'far right'],[.93,0,'right goal'],[0,0,'middle'],[-1,1,'near left'],[1,1,'near right']]){await place(page,x,z);await snap(page,label)}
    await sheet('tall',6,260);await page.context().close()
  }
  if(doing('numbers')){
    const rows={}
    for(const [label,o] of [['computer 3v3',desktop],['computer 5v5 river',{...desktop,size:5,pitch:1}],['phone 3v3',phone],['phone 3v3 river',{...phone,pitch:1}],['phone 5v5',{...phone,size:5}],['upright 3v3',tall],['upright 5v5',{...tall,size:5}]])
      for(const mode of modes){
        const page=await match({...o,mode});const r=rows[label+' '+names[mode]]=await measure(page);await page.context().close()
        console.log(label.padEnd(20),names[mode].padEnd(7),JSON.stringify(r))
      }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
