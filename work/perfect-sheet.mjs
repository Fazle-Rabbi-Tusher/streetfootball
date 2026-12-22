// Pictures of the 4 v 4 format and of the perfect shot, as contact sheets in snapshots/four-*.jpg and snapshots/perfect-*.jpg.
// Build its page first: node build.mjs --test --out=test-d.html
//   node perfect-sheet.mjs [title play meter shot]    only these parts
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const parts=process.argv.slice(2),doing=p=>!parts.length||parts.includes(p)
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const PC=[1280,720],LAND=[844,390],TALL=[390,844]
async function make([w,h],prefs={},play=true){
  const touch=w<1000,c=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await c.newPage()
  p.on('pageerror',e=>console.error('PAGE ERROR',e.message))
  await p.addInitScript(v=>localStorage.setItem('goli-prefs-1',JSON.stringify(v)),{cam:1,wide:3,level:1,minutes:3,sound:0,voice:0,time:0,pitch:0,lang:'en',...prefs})
  await p.goto(new URL('test-d.html',import.meta.url).href);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(350)
  if(play){
    await p.$eval('#play',b=>b.click());await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
    await p.waitForTimeout(1500)
  }
  return p
}
const take=async p=>(await p.screenshot({type:'jpeg',quality:90})).toString('base64')
// Puts pictures side by side, each with its name on it.
async function sheet(name,cols,list,width){
  const p=await browser.newPage()
  const data=await p.evaluate(async({cols,list,width})=>{
    const ims=await Promise.all(list.map(async([label,b])=>{const i=new Image();i.src='data:image/jpeg;base64,'+b;await i.decode();return [label,i]}))
    const h=Math.round(Math.max(...ims.map(([,i])=>i.height/i.width))*width),c=document.createElement('canvas')
    c.width=cols*width;c.height=Math.ceil(ims.length/cols)*h
    const g=c.getContext('2d')
    ims.forEach(([label,i],n)=>{
      const s=Math.min(width/i.width,h/i.height),x=n%cols*width,y=Math.floor(n/cols)*h
      g.drawImage(i,x,y,i.width*s,i.height*s);g.font='bold 15px Arial';g.fillStyle='#000b';g.fillRect(x,y+i.height*s-20,g.measureText(label).width+10,20);g.fillStyle='#fff';g.fillText(label,x+5,y+i.height*s-5)
    })
    return c.toDataURL('image/jpeg',.88).split(',')[1]
  },{cols,list,width})
  await p.close();fs.writeFileSync('snapshots/'+name+'.jpg',Buffer.from(data,'base64'));console.log('snapshots/'+name+'.jpg')
}
// Runs the match by hand from here on, so every picture is of an exact moment.
const hold=p=>p.evaluate(()=>{const g=checkGame.game;g.real??=g.update.bind(g);g.update=()=>{}})
const spot=(p,far,z)=>p.evaluate(([far,z])=>{
  const g=checkGame.game,u=g.players[0],X=Math.abs(g.keeper(1).x)+.75,k=g.keeper(1)
  g.restart(0);g.phase='play';g.users[0]=u
  const at=[[X-far-3.4,z+3.2],[X-far-9,-1],[X-far+1.9,z-1.6],[X-far-1.6,z-2.6],[X-far+2.6,z+2.9]]
  g.players.filter(q=>!q.gk&&q!==u).forEach((q,i)=>Object.assign(q,{x:at[i][0],z:at[i][1]}))
  Object.assign(u,{x:X-far-.45,z,fx:1,fz:0,angle:Math.PI/2,safe:9});Object.assign(g.b,{x:X-far,z,y:.137,vx:0,vy:0,vz:0});g.owner=u
  for(let i=0;i<50;i++){for(const q of g.players)if(!q.gk&&q!==u)q.stun=.5;g.real(1/120,{x:0,z:0})}
},[far,z])
try{
  if(doing('title')){
    const phones=[[844,390],[740,340],[667,375],[932,430],[568,320]]
    for(const lang of ['en','bn']){
      const list=[]
      for(const s of [PC,...phones]){const p=await make(s,{lang},false);list.push([s.join('x'),await take(p)]);await p.context().close()}
      await sheet('four-title-'+lang,2,list,760)
    }
    const list=[];for(const lang of ['en','bn']){const p=await make(TALL,{lang},false);list.push([lang,await take(p)]);await p.context().close()}
    await sheet('four-title-upright',2,list,390)
  }
  if(doing('play'))for(const pitch of [0,1,2]){
    const list=[]
    for(const [time,wide] of [[0,3],[0,1],[1,3],[1,1]]){
      const p=await make(PC,{pitch,time,wide}),label=['day','night'][time]+' '+(wide===3?'Live':'Wide')
      list.push([label+' kick-off',await take(p)])
      await p.evaluate(()=>{const g=checkGame.game;g.phase='play';g.users[0]=null;g.restart=()=>{};Object.defineProperty(g,'user',{get(){return g.owner&&g.owner.team===0&&!g.owner.gk?g.owner:g.players[0]}});g.assist=()=>{};g.control=()=>{}})
      await p.waitForTimeout(3200);list.push([label+' open play',await take(p)]);await p.context().close()
    }
    await sheet('four-play-'+['dhaka','river','field'][pitch],2,list,760)
  }
  if(doing('meter'))for(const [name,size,cols,width] of [['pc',PC,2,760],['land',LAND,2,844],['tall',TALL,4,390]]){
    const list=[]
    for(const [pitch,time,v,lang] of [[0,0,.35,'en'],[0,1,.75,'en'],[1,0,.75,'bn'],[1,1,1,'en'],[2,0,.75,'en'],[2,1,.35,'bn'],[2,1,.8,'en'],[0,0,.97,'en']]){
      const p=await make(size,{pitch,time,lang});if(name==='tall')await p.waitForTimeout(4500) // the turn-your-phone card gets out of the way
      await hold(p);await spot(p,9,1.2)
      await p.evaluate(v=>{const g=checkGame.game;g.action('shoot',{x:0,z:0});g.ch[0].v=v},v);await p.waitForTimeout(1900)
      list.push([['Dhaka','River','Field'][pitch]+' '+['day','night'][time]+' charge '+v,await take(p)]);await p.context().close()
    }
    await sheet('perfect-meter-'+name,cols,list,width)
  }
  if(doing('shot'))for(const [name,size,pitch,time,lang] of [['shot',PC,0,0,'en'],['shot-night',PC,1,1,'bn'],['shot-phone',LAND,2,0,'en'],['shot-foe',LAND,0,1,'en']]){
    const p=await make(size,{pitch,time,lang}),foe=name==='shot-foe';await hold(p);await spot(p,10,.6)
    if(foe)await p.evaluate(()=>{const g=checkGame.game,o=g.players[g.n],X=Math.abs(g.keeper(1).x)+.75;g.users[0]=g.players[1];Object.assign(g.players[0],{x:2,z:5});Object.assign(o,{x:10.45-X,z:.6,fx:-1,fz:0,angle:-Math.PI/2,stun:0});Object.assign(g.b,{x:10-X,z:.6,vx:0,vz:0});g.owner=o;o.safe=9;for(let i=0;i<30;i++){for(const q of g.players)if(!q.gk)q.stun=.5;g.real(1/120,{x:0,z:0})}o.stun=0})
    await p.waitForTimeout(1500)
    // The page's own loop is stopped and each picture is drawn after an exact amount of play.
    const list=[]
    await p.evaluate(foe=>{
      const g=checkGame.game,v=checkGame.view;Math.random=()=>.93
      if(foe)g.request(g.owner,'shot',{x:-1,z:-.8},.81,true)
      else{g.action('shoot',{x:0,z:0});while(g.ch[0].v<.75)g.real(1/120,{x:0,z:0});g.action('release',{x:.7,z:-.7})}
      const draw=v.draw.bind(v);let owed=0
      v.draw=(dt,t,wide)=>{draw(owed,t,wide);owed=0};window.go=s=>{for(let i=0;i<Math.round(s*120);i++)g.real(1/120,{x:0,z:0});for(let i=0;i<Math.round(s*60)-1;i++)draw(1/60,performance.now()/1000,3);owed=1/60}
    },foe)
    for(let i=0;i<12;i++){await p.evaluate(s=>new Promise(r=>{go(s);requestAnimationFrame(()=>requestAnimationFrame(r))}),.05);list.push([(i+1)*50+' ms',await take(p)])}
    console.log(name,await p.evaluate(()=>{const g=checkGame.game;return {phase:g.phase,z:g.b.z,events:g.stats[0].shots}}))
    await sheet('perfect-'+name,3,list,size===PC?640:633);await p.context().close()
  }
}finally{await browser.close()}
