// Pictures of the two looks, Real on the left and Painted on the right, saved in snapshots/look-*.jpg.
// Build its page first: node build.mjs --test --out=test-e.html
//   node look-sheet.mjs [squad moves keeper view phone crowd ball goal perfect title fade around celebrate menu] [--venue=0,1,2] [--time=0,1]
//   node look-sheet.mjs perf      frame times, draw calls and triangles of both looks
//   node look-sheet.mjs switch    how long a change of look takes, and graphics memory after ten changes
//   node look-sheet.mjs same --against=older-page.html    Real against an older build, dot by dot
//   node look-sheet.mjs cover     draws the Painted title pictures into assets/
// --only=painted leaves the Real half out.
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const args=process.argv.slice(2),flag=(n,d)=>args.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3)??d
const parts=args.filter(a=>!a.startsWith('--')),file=flag('page','test-e.html'),looks=flag('only','')==='painted'?[1]:[0,1]
const doing=p=>parts.length?parts.includes(p):['squad','moves','keeper','view','phone','crowd','ball','goal','perfect','title','fade','around','celebrate','menu'].includes(p)
const venues=flag('venue','0,1,2').split(',').map(Number),times=flag('time','0,1').split(',').map(Number)
const place=['dhaka','river','field'],when=['day','night'],label=['Real','Painted']
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
async function make({page=file,w=1280,h=720,touch=false,scale=1,play=true,wait=0,...prefs}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:touch,isMobile:touch}),p=await ctx.newPage()
  p.on('pageerror',e=>console.error('PAGE ERROR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL/.test(m.text())&&!/ReadPixels/.test(m.text()))console.error(m.text().slice(0,1500))})
  await p.addInitScript(prefs=>{
    localStorage['goli-prefs-1']=JSON.stringify(prefs)
    let s=77;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  },{sound:0,lang:'en',cam:1,wide:3,...prefs})
  await p.goto(/^\w:|^\//.test(page)?pathToFileURL(page).href:new URL(page,import.meta.url).href);await p.evaluate(()=>document.fonts.ready)
  if(play){
    await p.evaluate(()=>document.querySelector('#play').click())
    await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
  }
  if(wait)await p.waitForTimeout(wait)
  return p
}
const take=async p=>(await p.screenshot({type:'jpeg',quality:90})).toString('base64')
// Stops the game's own loop and gives the page helpers to pose, step and photograph the scene.
const hold=p=>p.evaluate(()=>{
  const g=checkGame.game,v=checkGame.view,real=g.update.bind(g),draw=v.draw.bind(v),r=v.renderer
  g.update=()=>{};v.draw=()=>{}
  let clock=5
  const V=v.camera.position.constructor
  window.lab={g,v,draw,real,shots:[],
    run(secs,play=true,wide=3,key={x:0,z:0}){for(let i=0;i<Math.round(secs*60);i++){if(play){real(1/120,key);real(1/120,key)}clock+=1/60;draw(1/60,clock,wide)}},
    snap(text,w=640,h=400){
      const c=document.createElement('canvas');c.width=w;c.height=h
      const s=r.domElement,k=Math.min(s.width/w,s.height/h);c.getContext('2d').drawImage(s,(s.width-w*k)/2,(s.height-h*k)/2,w*k,h*k,0,0,w,h)
      this.shots.push([text,c.toDataURL('image/jpeg',.92).split(',')[1]])
    },
    look(from,at,fov=41){v.camera.position.set(...from);v.camera.fov=fov;v.camera.updateProjectionMatrix();v.camera.lookAt(new V(...at));v.camera.updateMatrixWorld();r.render(v.scene,v.camera)},
    pose(n=1){for(let i=0;i<n;i++){clock+=1/60;for(const [i,q] of v.poses.entries())q(g,clock,g.players[i],1/60)}v.ball.position.set(g.b.x,g.b.y,g.b.z);v.shade.position.set(g.b.x,.018,g.b.z)}}
})
const shots=p=>p.evaluate(()=>lab.shots.splice(0))
// Pairs the pictures of the two looks, with a name on each.
async function sheet(name,lists,width=640,pairs=1){
  const p=await browser.newPage(),n=lists[0].length,all=[]
  for(let i=0;i<n;i++)lists.forEach((l,k)=>all.push([(lists.length>1?label[k]:'Painted')+' · '+l[i][0],l[i][1]]))
  const data=await p.evaluate(async({all,width,cols})=>{
    const ims=await Promise.all(all.map(async([t,b])=>{const i=new Image();i.src='data:image/jpeg;base64,'+b;await i.decode();return [t,i]}))
    const h=Math.round(Math.max(...ims.map(([,i])=>i.height/i.width))*width),c=document.createElement('canvas');c.width=cols*width;c.height=Math.ceil(ims.length/cols)*h
    const g=c.getContext('2d');g.imageSmoothingQuality='high'
    ims.forEach(([t,i],n)=>{const s=Math.min(width/i.width,h/i.height),x=n%cols*width,y=Math.floor(n/cols)*h;g.drawImage(i,x,y,i.width*s,i.height*s);g.font='bold 15px Arial';g.fillStyle='#000b';g.fillRect(x,y,g.measureText(t).width+12,21);g.fillStyle='#fff';g.fillText(t,x+6,y+15)})
    return c.toDataURL('image/jpeg',.9).split(',')[1]
  },{all,width,cols:lists.length*pairs})
  await p.close();fs.writeFileSync('snapshots/look-'+name+'.jpg',Buffer.from(data,'base64'));console.log('snapshots/look-'+name+'.jpg')
}
// Runs one job on a page of each look and makes a sheet of what it photographed.
async function both(name,opts,job,width,pairs,arg){
  const lists=[]
  for(const look of looks){const p=await make({look,...opts});await hold(p);await p.evaluate(job,arg);lists.push(await shots(p));await p.context().close()}
  await sheet(name,lists,width,pairs)
}
try{
  if(doing('squad'))for(const time of times)await both('squad-'+when[time],{pitch:2,time},()=>{
    const {g,v}=lab;g.restart(0);g.phase='play';g.owner=null;Object.assign(g.b,{x:0,z:9,y:.137});v.sel.visible=false
    const row=[0,1,2,2*g.n,2*g.n+1,g.n,g.n+1,g.n+2]
    row.forEach((i,k)=>Object.assign(g.players[i],{x:(k-3.5)*1.02,z:1,vx:0,vz:0,angle:0,fx:0,fz:1,stun:0}))
    v.live.reset();lab.pose(80);for(const p of g.players)p.gk&&0
    v.spots;lab.look([0,1.35,8.1],[0,1.05,1],33);lab.snap('front',1280,560)
    for(const p of g.players)p.angle=.75;lab.pose(60);lab.look([0,1.35,8.1],[0,1.05,1],33);lab.snap('three-quarter',1280,560)
    for(const p of g.players)p.angle=Math.PI;lab.pose(90);lab.look([0,1.35,8.1],[0,1.05,1],33);lab.snap('back',1280,560)
    for(const p of g.players)p.angle=0;lab.pose(90);lab.look([-1.5,1.6,4.2],[-1.5,1.3,1],36);lab.snap('close, left',1280,560);lab.look([2.2,1.6,4.2],[2.2,1.3,1],36);lab.snap('close, right',1280,560)
  },looks.length>1?900:1280)
  if(doing('moves'))await both('moves',{pitch:0,time:times[0]},()=>{
    const {g,v}=lab,b=g.b
    const near=(p,text,back=0)=>{lab.pose(0);const a=p.angle+back;lab.look([p.x+Math.sin(a+.75)*4.3,1.55,p.z+Math.cos(a+.75)*4.3],[p.x,.92,p.z],36);lab.snap(text)}
    g.restart(0);g.phase='play'
    for(const [i,q] of g.players.entries())if(i>1)Object.assign(q,{x:-9+i*2.2,z:-5.6,vx:0,vz:0})
    const p=g.players[0];Object.assign(p,{x:-3,z:1.5});g.owner=p;Object.assign(b,{x:-2.5,z:1.5})
    lab.run(.8,true,3,{x:1,z:0});near(p,'running with the ball');lab.run(.12,true,3,{x:1,z:0});near(p,'the next step')
    g.request(p,'shot',{x:1,z:0},.8);for(const [s,t] of [[.07,'shooting'],[.12,'the strike'],[.12,'following through']]){lab.run(s,true);near(p,t)}
  },640)
  if(doing('celebrate'))await both('celebrate',{pitch:0,time:times[0]},()=>{
    const {g}=lab
    for(const [kind,list] of [['twerk',[.8,.3]],['knee',[.8,.5]],['siu',[.75,.5]]]){
      const p=g.players[0];g.restart(0);for(const [i,q] of g.players.entries())Object.assign(q,{x:i?-9+i*1.7:4,z:i?-5:1,vx:0,vz:0});g.phase='goal';g.goalTeam=0;g.scorer=p;g.party='';g.delay=9;g.since=0
      if(!g.celebrate(kind,0))throw Error('no '+kind)
      for(const s of list){lab.run(s);lab.look([p.x+Math.sin(p.angle+.5)*4,1.5,p.z+Math.cos(p.angle+.5)*4],[p.x,.95,p.z],38);lab.snap(kind)}
    }
  },640)
  if(doing('menu'))for(const lang of ['en','bn']){
    const lists=[];for(const look of looks){
      const out=[],p=await make({look,pitch:0,time:times[0],lang,w:844,h:390,touch:true,scale:2,play:false});out.push(['title, phone',await take(p)])
      await p.evaluate(()=>document.querySelector('#settings').click());await p.waitForTimeout(100);await p.evaluate(()=>document.querySelector('[data-opt=look]').scrollIntoView({block:'center'}));out.push(['settings',await take(p)])
      await p.evaluate(()=>document.querySelector('#close').click());await p.evaluate(()=>document.querySelector('#play').click());await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden);await p.waitForTimeout(500)
      await p.evaluate(()=>document.querySelector('#pause').click());await p.waitForTimeout(100);await p.evaluate(()=>document.querySelector('[data-opt=look]').scrollIntoView({block:'center'}));out.push(['pause',await take(p)]);await p.context().close();lists.push(out)
    }
    await sheet('menu-'+lang,lists,844)
    const tall=[];for(const look of looks){const p=await make({look,pitch:venues[0],time:times[0],lang,w:390,h:844,touch:true,scale:2,play:false});tall.push([['portrait',await take(p)]]);await p.context().close()}
    await sheet('portrait-'+lang,tall,390)
  }
  if(doing('keeper'))await both('keeper',{pitch:2,time:times[0]},()=>{
    const {g,v}=lab,b=g.b;g.restart(0);g.phase='play'
    const k=g.keeper(1),p=g.players[0];Object.assign(p,{x:k.x-7,z:0});Object.assign(b,{x:k.x-9,z:0,y:.3,vx:17,vz:3.2,vy:3.4,shot:true,last:p});g.owner=null
    for(const s of [.32,.12,.12,.16]){lab.run(s);const c=[k.x-4.3,1.7,k.z+3.1];lab.look(c,[k.x,1,k.z],44);lab.snap('dive '+s)}
  },640)
  for(const phone of [false,true])if(doing(phone?'phone':'view'))for(const pitch of venues)for(const time of times){
    const lists=[]
    for(const look of looks){
      const out=[]
      for(const wide of [3,1]){
        const p=await make({look,pitch,time,wide,...(phone?{w:844,h:390,touch:true,scale:2}:{})})
        await p.evaluate(()=>{const g=checkGame.game,real=g.update.bind(g);let n=0;g.update=(...a)=>{if(n++<360)real(...a)}})
        await p.waitForTimeout(3600);out.push([place[pitch]+' '+when[time]+(wide===3?' Live':' Wide'),await take(p)]);await p.context().close()
      }
      lists.push(out)
    }
    await sheet((phone?'phone-':'view-')+place[pitch]+'-'+when[time],lists,phone?844:looks.length>1?800:1280)
  }
  if(doing('crowd'))for(const pitch of venues)await both('crowd-'+place[pitch],{pitch,time:times[0]},()=>{
    const {v}=lab,z=v.scene.children.length&&-9.2;lab.run(.4)
    lab.look([-4,1.75,-4.2],[-4.4,1.05,-11],38);lab.snap('far touchline',960,540);lab.look([5,1.75,-4.2],[5.6,1.05,-11],38);lab.snap('far touchline, right',960,540);lab.look([12.2,1.8,1],[19.5,1,-.5],40);lab.snap('behind the goal',960,540)
  },800)
  if(doing('ball'))await both('ball',{pitch:venues[0],time:times[0]},()=>{
    const {g,v}=lab;g.phase='play';g.owner=null;Object.assign(g.b,{x:1,z:3,y:.6,vx:0,vz:0});lab.pose(2);v.sel.visible=false
    for(const d of [1.6,7,17]){lab.look([1,1+d*.42,3+d],[1,.5,3],30);lab.snap(d+' away')}
    lab.look([12.6,1.9,5.2],[16.9,1,0],44);lab.snap('the goal and its net')
  },640)
  if(doing('goal')||doing('perfect'))for(const pitch of venues.slice(0,doing('goal')&&!parts.length?1:9))for(const time of times){
    const lists=[]
    for(const look of looks){
      const p=await make({look,pitch,time}),out=[]
      if(doing('perfect')){
        await p.evaluate(()=>{const g=checkGame.game;g.phase='play';const q=g.user;Object.assign(q,{x:5,z:.6,angle:Math.PI/2,fx:1,fz:0});g.owner=q;Object.assign(g.b,{x:5.5,z:.6,y:.14,vx:0,vz:0});for(const o of g.players)if(!o.gk&&o!==q)o.x=-6-o.i;
          g.users[0]=q;setTimeout(()=>g.request(q,'shot',{x:1,z:-.5},.8,true),60)})
        await p.waitForFunction(()=>checkGame.game.b.perfect,null,{timeout:4000});await p.waitForTimeout(40);out.push(['perfect shot',await take(p)]);await p.waitForTimeout(110);out.push(['a moment later',await take(p)])
      }
      if(doing('goal')){
        await p.evaluate(()=>{const g=checkGame.game;g.phase='play';g.owner=null;for(const o of g.players)o.x=o.gk?o.x:0;const k=g.keeper(1),X=Math.abs(k.x)+.75;Object.assign(k,{x:X-.5,z:4});const q=g.players[0];Object.assign(q,{x:9,z:2});g.hit=q;Object.assign(g.b,{x:X-1,z:-.6,y:.6,vx:16,vz:0,vy:0,last:q,shot:true})})
        for(const s of [500,900,1500]){await p.waitForTimeout(s);out.push(['goal +'+s,await take(p)])}
      }
      lists.push(out);await p.context().close()
    }
    await sheet((doing('goal')?'goal-':'perfect-')+place[pitch]+'-'+when[time],lists,looks.length>1?800:1000)
  }
  if(doing('title'))for(const lang of ['en','bn'])for(const time of times){
    const lists=[];for(const look of looks){const out=[];for(const pitch of venues){const p=await make({look,pitch,time,lang,play:false});await p.waitForTimeout(400);out.push([place[pitch],await take(p)]);await p.context().close()}lists.push(out)}
    await sheet('title-'+lang+'-'+when[time],lists,looks.length>1?720:1100)
  }
  if(doing('fade'))for(const pitch of venues){
    const p=await make({look:1,pitch,time:0});await hold(p)
    await p.evaluate(()=>{lab.run(.6);lab.v.setNight(true);for(let i=0;i<6;i++){lab.snap(Math.round(i*20)+' %',960,540);lab.run(.22,false)}})
    await sheet('fade-'+place[pitch],[await shots(p)],640,3);await p.context().close()
  }
  if(doing('around'))for(const pitch of venues)await both('around-'+place[pitch],{pitch,time:times[0]},()=>{
    lab.run(.3);lab.look([0,3,9],[0,3.4,-14],60);lab.snap('ahead',1280,720);lab.look([5,2.4,4],[-16,2.6,-6],55);lab.snap('left',1280,720);lab.look([-5,2.4,4],[18,2.6,-6],55);lab.snap('right',1280,720)
  },800)
  // Both looks and, with --against, an older page take turns every 40 frames, so whatever else the computer
  // does slows them alike. Reading one pixel waits for the graphics card: this is the whole cost of a frame.
  if(parts.includes('perf'))for(const pitch of venues)for(const time of times)for(const [w,h,scale,touch] of [[844,390,3,true],[1280,720,1,false]]){
    const pages=[],old=flag('against','')
    for(const [name,opts] of [...(old?[['Before',{page:old,look:0}]]:[]),['Real',{look:0}],['Painted',{look:1}]]){
      const p=await make({...opts,w,h,scale,touch,pitch,time});await hold(p);pages.push([name,p])
      await p.evaluate(()=>{const {v}=lab,r=v.renderer,gl=r.getContext(),px=new Uint8Array(4);lab.list=[];lab.calls=lab.tris=0;r.info.autoReset=false
        lab.timed=()=>{let t=lab.t||9;for(let i=0;i<40;i++){lab.real(1/120,{x:0,z:0});lab.real(1/120,{x:0,z:0});t+=1/60;r.info.reset();const a=performance.now();lab.draw(1/60,t,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);lab.list.push(performance.now()-a);lab.calls=r.info.render.calls;lab.tris=r.info.render.triangles}lab.t=t}})
    }
    for(let i=0;i<21;i++)for(const [,p] of pages){await p.bringToFront();await p.evaluate(first=>{lab.timed();if(first)lab.list=[]},!i)}
    let base;for(const [name,p] of pages){
      const m=await p.evaluate(()=>{const l=lab.list.sort((a,b)=>a-b),n=l.length;return {mid:l[n>>1],p99:l[Math.floor(n*.99)],calls:lab.calls,tris:lab.tris}});if(name==='Real')base=m
      console.log([place[pitch]+' '+when[time],w+'x'+h+'@'+scale,name,'median '+m.mid.toFixed(2)+(name==='Painted'?' ('+(100*m.mid/base.mid-100).toFixed(0)+'%)':''),'p99 '+m.p99.toFixed(1)+' ms','calls '+m.calls,(m.tris/1000).toFixed(0)+'k triangles'].join(' | '));await p.context().close()
    }
  }
  if(parts.includes('switch'))for(const pitch of venues){
    const p=await make({look:0,pitch,time:0});await p.waitForTimeout(500)
    const change=to=>p.evaluate(async to=>{const v=checkGame.view,t=performance.now();v.painted=!!to;await v.repaint(t/1000,3);const gl=v.renderer.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));const s=performance.now()-t;await new Promise(r=>setTimeout(r,250));return [Math.round(s),v.renderer.info.memory.geometries,v.renderer.info.memory.textures,v.renderer.info.programs.length]},to)
    const list=[];for(let i=0;i<12;i++)list.push(await change(1-i%2))
    console.log(place[pitch],'[ms, geometries, textures, programs]');console.log(' to Painted',list.filter((_,i)=>i%2===0).map(v=>v.join('/')).join('  '));console.log(' to Real   ',list.filter((_,i)=>i%2).map(v=>v.join('/')).join('  '));await p.context().close()
  }
  if(parts.includes('same'))for(const pitch of venues)for(const time of times){
    const got=[]
    for(const page of [flag('against',file),file,file]){
      const p=await make({page,pitch,time,look:0});await hold(p)
      got.push(await p.evaluate(()=>{const {v}=lab,r=v.renderer,s=r.domElement,out=[],g=lab.g
        g.restart(0);v.reset();v.poses.forEach(q=>0);const keep=()=>{const c=document.createElement('canvas');c.width=s.width;c.height=s.height;const x=c.getContext('2d');x.drawImage(s,0,0);out.push(c.toDataURL('image/png'))}
        lab.run(1,false,1);keep();lab.run(.6,false,3);keep();lab.look([0,1.6,6],[0,1.2,0],50);keep();lab.look([6,3,6],[16,2,-4],55);keep();return out}));await p.context().close()
    }
    const p=await browser.newPage();const diff=(a,b)=>p.evaluate(async([a,b])=>{const px=await Promise.all([a,b].map(async s=>{const i=new Image();i.src=s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data}));let n=0,m=0;for(let i=0;i<px[0].length;i+=4){const d=Math.max(Math.abs(px[0][i]-px[1][i]),Math.abs(px[0][i+1]-px[1][i+1]),Math.abs(px[0][i+2]-px[1][i+2]));if(d)n++;m=Math.max(m,d)}return n+' dots differ, by at most '+m},[a,b])
    for(let i=0;i<4;i++)console.log(place[pitch],when[time],'picture '+(i+1),'| older page:',await diff(got[0][i],got[1][i]),'| same page twice:',await diff(got[1][i],got[2][i]));await p.close()
  }
  if(parts.includes('cover'))for(const pitch of venues){
    const p=await make({look:1,pitch,time:0,w:1440,h:810});await hold(p)
    const data=await p.evaluate(([x,z,side])=>{
      const {g,v}=lab;g.restart(0);g.phase='play';lab.run(.2,false)
      const u=g.players[0],[a,b]=g.team(1),mate=g.players[2],far=g.players.filter(q=>![u,a,b,mate].includes(q))
      const k={x:.62*side,z:.78,sprint:true};g.users[0]=u;g.owner=u;Object.assign(u,{x,z});Object.assign(g.b,{x:x+.3*side,z:z+.3})
      for(let i=0;i<67;i++){for(const [q,dx,dz] of [[a,-1.75,-1.7],[b,-3.6,-2.6],[mate,1.9,-3.4]])Object.assign(q,{x:u.x+dx*side,z:u.z+dz,vx:u.vx,vz:u.vz,angle:u.angle,fx:u.fx,fz:u.fz,stun:0});for(const q of far)Object.assign(q,{x:60,z:9,stun:99});g.lock=99;lab.real(1/120,k);if(i%2)lab.draw(1/60,40+i/120,3)}
      u.call=1;Object.assign(g.b,{x:u.x+.62*side,y:.137,z:u.z+.5});for(const q of far)q.x=60;lab.draw(.0001,41,3);u.call=0
      v.sel.visible=false;v.target.visible=false;v.shade.position.set(g.b.x,.018,g.b.z)
      lab.look([u.x-.5,1.2,u.z+5.1],[u.x-1.75,1.5,u.z-2],38)
      // The players are one sharp picture with a clear background, shared by all three pitches. The pitch behind
      // them is a smaller, softer one, as if out of focus.
      const r=v.renderer,sc=v.scene,skins=[u,a,b,mate].map(q=>v.poses[g.players.indexOf(q)].group),keep=[...skins,v.ball],out=[]
      const shot=(w,h,blur)=>{r.render(sc,v.camera);const s=document.createElement('canvas');s.width=w;s.height=h;const c=s.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';if(blur)c.filter='blur('+blur+'px)';c.drawImage(r.domElement,0,0,w,h);return s}
      const parts=[];for(const k of keep)k.traverse(m=>m.material&&parts.push(m.material))
      for(const m of parts){m.colorWrite=false;m.depthWrite=false}
      // What lies behind the menu is darkened here already, so it needs fewer bytes.
      const back=shot(704,396,.4),q=back.getContext('2d'),dim=q.createLinearGradient(0,0,704,0);for(const [at,k] of [[0,.8],[.27,.62],[.48,.2],[.62,0]])dim.addColorStop(at,'rgba(28,10,36,'+k+')')
      q.fillStyle=dim;q.fillRect(0,0,704,396);out.push(back.toDataURL('image/webp',.12).split(',')[1])
      for(const m of parts){m.colorWrite=true;m.depthWrite=true}
      const others=sc.children.filter(k=>!keep.includes(k)&&!k.isLight&&k.visible);for(const k of others)k.visible=false
      const V=v.sel.children[0].material.color.constructor;sc.fog=null;sc.background=new V(0,0,0);const dark=shot(1024,576);sc.background=new V(1,1,1);const light=shot(1024,576)
      const c=dark.getContext('2d'),A=c.getImageData(0,0,1024,576),B=light.getContext('2d').getImageData(0,0,1024,576).data,D=A.data
      for(let i=0;i<D.length;i+=4){const t=Math.max(0,Math.min(1,1-(B[i]+B[i+1]+B[i+2]-D[i]-D[i+1]-D[i+2])/765));D[i+3]=t<.04?0:255*t;for(let k=0;k<3;k++)D[i+k]=t<.04?0:Math.min(255,D[i+k]/t)}
      c.putImageData(A,0,0);out.push(dark.toDataURL('image/webp',.22).split(',')[1]);return out
    },[[1.4,-3.4,1],[-1.2,-3.4,1],[-1.2,-3.4,1]][pitch])
    for(const [name,d] of [[['street','river','field'][pitch],data[0]],...(pitch?[]:[['team',data[1]]])]){const to='assets/painted-'+name+'.webp';fs.writeFileSync(to,Buffer.from(d,'base64'));console.log(to,d.length)}
    await p.context().close()
  }
}finally{await browser.close()}
