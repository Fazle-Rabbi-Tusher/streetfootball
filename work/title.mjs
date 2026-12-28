// Draws the title pictures from the game itself, 1600 x 900: assets/chuti-<pitch>-day.webp and -night.webp for the street pitches
// in the Chuti look, assets/title-<pitch>-day.webp and -night.webp for all four in the painted one.
// Build the page first: node build.mjs --test
//   node title.mjs                      all fourteen
//   node title.mjs chuti                the six of one look (or: painted, its eight)
//   node title.mjs chuti 2              one pitch
//   node title.mjs chuti 2 look.jpg     many moments of its scene on one sheet, to choose "at" below (add 1 for the night)
// The lettering stands on the left, an upright phone shows only the part from 53 to 91 % of the width: the player and the ball belong there.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
const args=process.argv.slice(2),looks=['chuti','painted'].includes(args[0])?[args.shift()]:['chuti','painted'],[only,look,dark]=args,W=1600,H=900
// at: how many steps of 1/60 s into the scene. from, to: where he starts and which way he runs. yaw: from which side the camera sees
// him, 0 is from the front. size: his part of the height. foe: where the other one starts, seen from him. shot: he shoots, in slow motion.
// bike: a bicycle kick. fov, low, high: the lens, how high the camera stands and how much further up it looks. soft: how much is out of focus behind him.
const SCENES={chuti:[
  {at:36,from:[-3,-3.6],to:[.35,1],yaw:-.4,size:.66,soft:.62,foe:[-1.1,-1.5]},
  {at:64,from:[4,1],to:[1,0],yaw:-.95,size:.66,soft:.4,foe:[-3.4,-1.5],shot:true},
  {at:50,from:[-3,-1],to:[-1,0],yaw:1.3,size:.64,fov:50,low:1,high:-.24,soft:.11,foe:[-2,-4.6],bike:true}
],painted:[
  {at:32,from:[-3,1],to:[.35,1],yaw:-.4,size:.66,foe:[-1.1,-1.5]},
  {at:62,from:[4,1],to:[1,0],yaw:-.95,size:.66,foe:[-3.4,-1.5],shot:true},
  {at:56,from:[-3,0],to:[.35,1],yaw:-.4,size:.66,foe:[-1.1,-1.5]},
  {at:62,from:[4,1],to:[1,0],yaw:-.95,size:.66,foe:[-3.4,-1.5],shot:true}
]}
// Runs in the page: a boy of the home team runs with the ball, somebody of the other team is after him, the camera goes with him.
function stage(s){
  const C=checkGame,g=C.game,v=C.view,p=g.user,foe=g.players[4],old=g.update.bind(g),l=Math.hypot(...s.to),tx=s.to[0]/l,tz=s.to[1]/l
  C.manual=true;C.step(20);g.phase='play';g.t=60
  for(const [i,q] of g.players.entries())if(q!==p&&q!==foe)Object.assign(q,{x:-16+i,z:-7,vx:0,vz:0})
  Object.assign(p,{x:s.from[0],z:s.from[1],vx:tx*4,vz:tz*4,fx:tx,fz:tz,angle:Math.atan2(tx,tz)})
  Object.assign(foe,{x:p.x+s.foe[0],z:p.z+s.foe[1],vx:tx*4.5,vz:tz*4.5,fx:tx,fz:tz,angle:p.angle})
  g.owner=p;Object.assign(g.b,{x:p.x+tx*.5,z:p.z+tz*.5,y:.137,vx:tx*4,vy:0,vz:tz*4,last:p});g.lock=0;g.duelRest=99
  v.director.blocks=q=>q!==p&&q!==foe
  if(s.bike){
    // He flicks the ball up and meets it over his head.
    let up=0;g.startDuel=()=>false;g.action('flick',{x:0,z:0});g.update=dt=>{g.phase='play';for(const q of g.players)if(q!==p)q.stun=9;if(++up===8)g.action('skill',{x:1,z:0});return old(dt,{x:0,z:0})}
  }else if(s.shot){Object.assign(g.players[7],{x:17.6,z:0});g.startDuel('shot',p.i,7);g.duel.err=[.02,.2]}
  else{g.update=dt=>{g.phase='play';return old(dt,{x:s.to[0]/l,z:s.to[1]/l,sprint:true})};g.startDuel=()=>false}
  const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}canvas#game{visibility:visible!important}';document.head.append(st)
  const w=v.world,draw=w.update.bind(w),fov=s.fov||30,tall=1.72/s.size,far=tall/2/Math.tan(fov*Math.PI/360),side=.22*2*tall/2*16/9
  Object.defineProperty(v.director,'hold',{get(){
    const a=Math.atan2(tx,tz)+s.yaw,sx=Math.sin(a),sz=Math.cos(a),rx=sz,rz=-sx,x=(p.x*2+g.b.x)/3,z=(p.z*2+g.b.z)/3
    return {at:[x+sx*far-rx*side*.6,s.low||.7,z+sz*far-rz*side*.6],look:[x-rx*side,tall*.43+(s.high||0),z-rz*side],fov}
  }})
  // Without the ring under him, and at the best quality however slow this computer is.
  v.sel?.traverse(o=>{o.visible=false});v.stage.auto=false;v.director.lensed=t=>{t.open=1;if(s.soft)t.aperture=s.soft}
  w.update=(dt,t,game,camera)=>draw(dt,t,w.kind==='chuti'?Object.create(game,{user:{value:null}}):game,camera)
}
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
try{
  for(const name of looks)for(const [pitch,s] of SCENES[name].entries())if(!only||+only===pitch)for(const night of look?[+dark||0]:[0,1]){
    const page=await browser.newPage({viewport:{width:W,height:H}}),errors=[];page.on('pageerror',e=>errors.push(String(e.stack||e)))
    await page.addInitScript(p=>{localStorage.setItem('goli-prefs-1',p);let k=77;Math.random=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296)},JSON.stringify({pitch,time:night,lang:'en',level:1,minutes:3,wide:3,cam:1,sound:0,taught:1,theme:+(name==='chuti')}))
    await page.goto(new URL('test.html',import.meta.url).href);await page.click('#play')
    await page.waitForFunction(()=>window.checkGame?.game&&document.getElementById('loading').hidden,null,{polling:50,timeout:90000})
    await page.evaluate(stage,s)
    if(look){
      const shots=[];for(let i=0;i<20;i++){await page.evaluate(()=>checkGame.step(4));shots.push((await page.screenshot({type:'jpeg',quality:80})).toString('base64'))}
      await page.setViewportSize({width:1800,height:300})
      await page.setContent('<body style="margin:0;background:#111;color:#fff;font:14px sans-serif;display:grid;gap:2px;grid-template-columns:repeat(4,1fr)">'+shots.map((b,i)=>'<div style="position:relative"><img style="display:block;width:100%" src="data:image/jpeg;base64,'+b+'"><b style="position:absolute;left:5px;top:4px">'+(i+1)*4+'</b></div>').join(''))
      await page.screenshot({path:look,type:'jpeg',quality:85,fullPage:true})
    }else{
      await page.evaluate(n=>checkGame.step(n),s.at)
      const png=(await page.screenshot()).toString('base64')
      const webp=await page.evaluate(async([b,w,h,most])=>{
        const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,0,0)
        let q=.86,u;do{u=c.toDataURL('image/webp',q);q-=.05}while(u.length>most&&q>.3);return u.split(',')[1]
      },[png,W,H,name==='chuti'?148000:165000])
      const file='assets/'+(name==='chuti'?name:'title')+'-'+pitch+'-'+(night?'night':'day')+'.webp';fs.writeFileSync(new URL(file,import.meta.url),Buffer.from(webp,'base64'));console.log(file,(webp.length*.75/1024|0)+' KB')
    }
    if(errors.length)throw Error(errors.join('\n'));await page.close()
  }
}finally{await browser.close()}
