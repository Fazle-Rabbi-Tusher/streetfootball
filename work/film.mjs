// Pictures, film strips and videos of the running match, to look at moves, cameras and pitches.
// Build the page first: node build.mjs --test
//   node film.mjs still picture.jpg [option=value ...]
//   node film.mjs strip strip.jpg   [option=value ...]    many moments on one sheet
//   node film.mjs video clip.mp4    [option=value ...]    30 pictures a second
//   node film.mjs menu              [name ...]            the four films that open the title page (menu-film.mjs), assets/app/menu-*.mp4, and
//                                                         the places of the words on them, menu-words.mjs. With names, such as
//                                                         menu-day-wide, only these. Make them anew when the kids or Para Field change.
// Options: pitch=0..3  night=1  lang=bn  size=1280x720  touch=1 (a phone)  play=0 (nobody plays for the person at the keyboard)
//   frames=24  every=4 (steps of 1/60 s from one picture to the next)  cols=6  seed=1 (another number, another match)
//   rate=4 (size of a video, in megabits a second)  q=30 (in its place: every picture equally good; 24 very good and large, 36 small)
//   menu=1 (the scene behind the menu in place of a match)
//   do='...'  JavaScript that sets the scene before the first picture, with g (the match), v (the view) and step(n). For example
//             do='g.style=71;g.wish=5' (the next shot and the next street move, by their numbers) or, to park the camera,
//             do='v.director.hold={at:[2,1.2,4],look:[0,.9,0],fov:34}'
// A lone + begins another scene of the same video or strip. It has the options of the first one, but for those given after the +:
//   node film.mjs video clip.mp4 pitch=0 frames=90 + pitch=1 night=1 + pitch=3 do='...'
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {saveVideo} from './mp4.mjs'
const [mode,out,...rest]=process.argv.slice(2),video=mode==='video'
const o={pitch:2,night:0,lang:'en',size:'1280x720',touch:0,play:1,frames:mode==='still'?1:video?300:24,every:video?2:4,cols:6,seed:1,rate:4,q:0,menu:0,do:''},scenes=[o]
if(mode!=='menu')for(const a of rest){
  if(a==='+'){scenes.push({...o});continue}
  const i=a.indexOf('=');if(!(a.slice(0,i) in o))throw Error('Unknown option: '+a);scenes.at(-1)[a.slice(0,i)]=a.slice(i+1)
}
if(!['still','strip','video','menu'].includes(mode)||mode!=='menu'&&!out)throw Error('node film.mjs still|strip|video file [option=value ...]   or   node film.mjs menu [name ...]')
const [w,h]=o.size.split('x').map(Number),fps=30

// Plays for the person at the keyboard: runs at the goal, passes and lobs, and holds Shoot until it is in the gold, not always exactly. Without the ball he goes after it
// with Shoot held down. He presses Skill a moment after he has seen that it is time for it.
function autopilot(g){
  // While the match runs Math.random is its own (see play), so it is asked for anew every time.
  const old=g.update.bind(g),X=18.2,{hypot,abs,sign}=Math,random=()=>Math.random(),off=()=>(random()+random()+random()-1.5)*.1
  const to=(x,z,sprint)=>{const m=hypot(x,z)||1;return {x:x/m,z:z/m,sprint}}
  let k={x:0,z:0},held=0,late=0,aim=0,i=0,gold=0,wait=0,back=false
  if(g.phase==='ready')g.action('pass',{x:0,z:1})
  const shoot=()=>{held=1;late=off();back=!!g.air&&random()<.6;aim=(g.keeper(1).z>0?-1:1)*1.4;g.action('shoot',k)},go=()=>{held=0;g.action('strike',k)}
  g.update=dt=>{
    const p=g.user,b=g.b,w=g.down[0],fast=i%600<360
    if(!['skill','steal'].includes(g.chance(p)))gold=0
    else{if(!gold)wait=22+random()*20|0;if(++gold===wait)g.action('skill',k)}
    // A throw-in or a corner of his own.
    const out=g.gone;if(out&&out.p===p.i&&out.kind!=='goal'){if(out.on>.35&&!out.ask&&out.to<0)g.action('pass',{x:0,z:0});held=0;k={x:0,z:0}}
    else if(g.phase!=='play')held=0
    else if(held){
      if(w?.c>0&&!w.used){
        // The bar runs. Up and down move the mark on the goal.
        k={x:k.x,z:w.z!==null&&abs(aim-w.z)>.12?sign(aim-w.z):0};if(w.c>=(w.gold[0]+w.gold[1])/2+late)go()
      }else if(!w||w.used||++held>200)go()
      // With his back to the goal it is a bicycle kick.
      else k=back?{x:-1,z:0}:to(b.x+b.vx*.1-p.x,b.z+b.vz*.1-p.z)
    }else if(i%18===0){
      const r=random()
      if(g.owner===p){
        const foe=g.closest(g.team(1),p),near=hypot(foe.x-p.x,foe.z-p.z),ahead=foe.x>p.x-.4
        k=to(X-p.x,-p.z*.5+(near<2.6&&ahead?(p.z>foe.z?1:-1)*6:0),fast)
        if(X-b.x<10&&abs(p.z)<6&&(near>1.5||!ahead)&&r<.4)shoot()
        else if(near<2.1&&ahead&&r<.05)g.action('skill',k)
        else if(p.x>0&&abs(p.z)>3.5&&r<.2)g.action('lob',{x:1,z:-sign(p.z)})
        else if(near<2.6&&r<.3||p.held>2.5&&r<.14)g.action('pass',{x:1,z:random()*2-1})
        else if(near>2&&r>.97)g.action('dash',k)
      }else if(g.receiver===p){k=to(1,0);if(X-b.x<9&&r<(g.air?.6:.25))shoot()}
      else{
        k=to(b.x+b.vx*.2-p.x,b.z+b.vz*.2-p.z,fast)
        if(g.owner?.team===1&&!g.owner.gk&&hypot(b.x-p.x,b.z-p.z)<7){if(r<.25)shoot();else if(r>.97)g.action('skill',k)}
      }
      if(g.owner===g.keeper(0)&&r<.1)g.action('pass',{x:1,z:0})
    }
    i++;return old(dt,k)
  }
}
// Collects pictures and packs them as H.264 in the browser, which has the encoder.
async function recorder([w,h,fps,rate,q]){
  const text=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
  const S=window.film={n:0,list:[]},c=document.createElement('canvas');c.width=w;c.height=h;const d=c.getContext('2d',{alpha:false})
  const enc=new VideoEncoder({error:e=>{S.error=e.message},output(ch,m){
    if(m?.decoderConfig?.description)S.setup=text(new Uint8Array(m.decoderConfig.description))
    const a=new Uint8Array(ch.byteLength);ch.copyTo(a);S.list.push({key:ch.type==='key',time:ch.timestamp,data:text(a)})
  }})
  // The high profile looks better at the same size. Where the encoder does not have it, the plainest does.
  const how=codec=>({codec,width:w,height:h,framerate:fps,...q?{bitrateMode:'quantizer'}:{bitrate:rate*1e6},avc:{format:'avc'}}),high=how('avc1.640028')
  enc.configure((await VideoEncoder.isConfigSupported(high)).supported?high:how('avc1.42001f'))
  S.add=async list=>{for(const jpg of list){
    d.drawImage(await createImageBitmap(await (await fetch('data:image/jpeg;base64,'+jpg)).blob()),0,0,w,h)
    const f=new VideoFrame(c,{timestamp:Math.round(S.n*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(f,{keyFrame:S.n++%60===0,...q?{avc:{quantizer:q}}:{}});f.close()
    if(enc.encodeQueueSize>6)await new Promise(r=>enc.addEventListener('dequeue',r,{once:true}))
  }}
  S.end=async()=>{await enc.flush();if(S.error)throw Error(S.error);return {setup:S.setup,list:S.list}}
}

const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
const errors=[],shots=[]
// Plays one scene and hands on its pictures. take() is called now and then, to empty the list of them.
async function play(o,take){
  const context=await browser.newContext({viewport:{width:w,height:h},...(+o.touch?{hasTouch:true,isMobile:true}:{})}),page=await context.newPage()
  page.on('pageerror',e=>errors.push(String(e.stack||e)))
  await page.addInitScript(([p,seed])=>{
    localStorage.setItem('goli-prefs-1',p);let s=seed*7919;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  },[JSON.stringify({pitch:+o.pitch,time:+o.night,lang:o.lang,level:1,minutes:3,wide:3,cam:1,sound:0,learnt:{shoot:9,press:9,beat:9,tackle:9,pass:9}}),+o.seed])
  await page.goto(new URL('test.html',import.meta.url).href+(+o.menu?'?scene=1':''))
  if(+o.menu){
    await page.waitForFunction(()=>document.body.classList.contains('alive'),null,{timeout:120000});await page.waitForTimeout(1000)
    await page.evaluate(()=>{const s=checkGame.scene;s.hand=true;s.m.t=0;checkGame.step=n=>s.step(n/60)})
  // Stopped before it begins, so that it goes the same way every time, however fast this computer is.
  }else{await page.evaluate(()=>{checkGame.manual=true});await page.click('#play')}
  if(!+o.menu)await page.waitForFunction(()=>window.checkGame?.game&&document.getElementById('loading').hidden,null,{timeout:120000})
  if(!+o.menu)await page.evaluate(async([script,pilot,seed])=>{
    // From here on the page's clock is that of the film, or words that stay for a second would be gone too early or too late.
    const C=checkGame,one=C.step,go=n=>C.step(n);let now=performance.now();performance.now=()=>now;C.step=(n,...a)=>{for(let i=0;i<n;i++){now+=1000/60;one(1,...a)}}
    C.manual=true;go(20);if(pilot)(0,eval)('('+pilot+')')(C.game)
    // The match has random numbers of its own, and what the page makes of its events, such as a shout, takes none of them. So it goes the same way whether many pictures are
    // taken of it or few.
    const {game:g}=C,next=g.update,say=g.event,all=Math.random;let s=seed*7919,own=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
    g.update=(...a)=>{Math.random=own;try{return next.apply(g,a)}finally{Math.random=all}}
    g.event=(...a)=>{const was=Math.random;Math.random=all;try{return say.apply(g,a)}finally{Math.random=was}}
    if(script)await new (Object.getPrototypeOf(async()=>{}).constructor)('g','v','step',script)(C.game,C.view,go)
  },[o.do,+o.play?autopilot.toString():'',+o.seed])
  const camera=await context.newCDPSession(page)
  for(let i=0;i<+o.frames;i++){
    // The words and papers over the match move at the speed of the film too, not at that of this computer.
    await page.evaluate(n=>{
      checkGame.step(n)
      for(const a of document.getAnimations())if(a.playState!=='finished'){const t=(a.film??=+a.currentTime||0);a.pause();a.currentTime=a.film=t+n*1000/60}
    },+o.every)
    shots.push((await camera.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true})).data)
    if(shots.length>=12||i===+o.frames-1)await take()
  }
  await context.close()
}
// One round of the scene behind the menu, without the page around it. It is drawn larger than it is kept, which makes the lines clean.
// Runs in the page. rate: megabits a second. Every change of the camera begins with a whole picture.
async function round([rate,W]){
  const S=checkGame.scene,{m}=S,from=checkGame.view.renderer.domElement;S.hand=true
  const [w,h]=[W,W*from.clientHeight/from.clientWidth].map(v=>Math.round(v/2)*2),c=new OffscreenCanvas(w,h),d=c.getContext('2d',{alpha:false});d.imageSmoothingQuality='high'
  const text=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)},list=[],xy=[];let setup,colour,error
  const enc=new VideoEncoder({error:e=>{error=e.message},output(ch,o){
    if(o?.decoderConfig?.description){setup=text(new Uint8Array(o.decoderConfig.description));colour=o.decoderConfig.colorSpace;colour=colour&&{primaries:colour.primaries,transfer:colour.transfer,matrix:colour.matrix,fullRange:colour.fullRange}}
    const a=new Uint8Array(ch.byteLength);ch.copyTo(a);list.push({key:ch.type==='key',data:text(a)})
  }})
  enc.configure({codec:'avc1.640028',width:w,height:h,bitrate:rate*1e6,framerate:30,bitrateMode:'variable',latencyMode:'quality',avc:{format:'avc'}})
  // The clothes hang still before it begins
  m.t=0;for(let i=0;i<40;i++)S.draw(1/60)
  const n=Math.floor(m.end*30),keys=[...m.cuts,(m.cuts[2]+m.end)/2].map(t=>Math.ceil(t*30))
  for(let i=0;i<n;i++){
    m.t=i/30;if(i)S.draw(1/30);else S.draw(1/60)
    d.drawImage(from,0,0,w,h);const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/30),duration:33333});enc.encode(f,{keyFrame:keys.includes(i)});f.close()
    const word=['count','call','nod'].find(k=>S[k]);xy.push(...word?S.spot(word).map((v,j)=>Math.round(v/S.size[j]*1000)):[0,0])
    while(enc.encodeQueueSize>4)await new Promise(r=>enc.addEventListener('dequeue',r,{once:true}))
  }
  await enc.flush();if(error)throw Error(error);return {setup,colour,list,w,h,xy,room:S.room.map((v,i)=>+(v/S.size[i%2]).toFixed(3))}
}
async function menu(names){
  const all=['day','night'].flatMap(hour=>['wide','tall'].map(shape=>['menu',hour,shape].join('-'))),want=names.length?names:all,dir=new URL('assets/app/',import.meta.url),store=new URL('menu-words.mjs',import.meta.url)
  const {places}=await import(store.href);for(const name of want)if(!all.includes(name))throw Error('No such film: '+name)
  const one=async name=>{
    const [,hour,shape]=name.split('-'),wide=shape==='wide',context=await browser.newContext({viewport:wide?{width:1440,height:720}:{width:390,height:844},deviceScaleFactor:wide?2:3}),page=await context.newPage();page.on('pageerror',e=>errors.push(name+': '+e.message))
    await page.addInitScript(p=>localStorage.setItem('goli-prefs-1',p),JSON.stringify({pitch:2,time:+(hour==='night'),lang:'en',cam:1,sound:0,gfx:3}))
    await page.goto(new URL('test.html',import.meta.url).href+'?scene=1');await page.waitForFunction(()=>document.body.classList.contains('alive'),null,{timeout:120000})
    const r=await page.evaluate(round,[wide?.95:.8,wide?1440:780]);await context.close()
    const file=new URL(name+'.mp4',dir);saveVideo(file,Buffer.from(r.setup,'base64'),r.list.map(f=>({...f,data:Buffer.from(f.data,'base64')})),30,r.w,r.h,r.colour)
    // By day and by night the words are in the same places.
    places[shape]={room:r.room,xy:r.xy};console.log(name,r.w+'x'+r.h,(r.list.length/30).toFixed(1)+' s',(fs.statSync(file).size/1024|0)+' KB',JSON.stringify(r.colour))
  }
  // Two at a time
  const todo=[...want];await Promise.all([0,1].map(async()=>{while(todo.length)await one(todo.shift())}))
  fs.writeFileSync(store,'// Made by "node film.mjs menu", with the films that open the title page (menu-film.mjs). room: the free part of the page they were recorded\n// for, [left, top, right, bottom] in parts of the picture. xy: where the word of every picture belongs, thirty of them a second, in\n// thousandths of the width and the height.\nexport const places={\n'+Object.keys(places).sort().map(k=>'  '+k+':'+JSON.stringify(places[k]).replaceAll('"','')).join(',\n')+'\n}\n')
}
try{
  if(mode==='menu')await menu([out,...rest].filter(Boolean))
  else{
    const sheet=await browser.newPage();await sheet.goto(new URL('index.html',import.meta.url).href)
    if(video)await sheet.evaluate(recorder,[w&~1,h&~1,fps,+o.rate,+o.q])
    const take=async()=>{if(video)await sheet.evaluate(l=>film.add(l),shots.splice(0))}
    for(const scene of scenes)await play(scene,take)
    if(video){
      const {setup,list}=await sheet.evaluate(()=>film.end())
      saveVideo(out,Buffer.from(setup,'base64'),list.map(f=>({...f,data:Buffer.from(f.data,'base64')})),fps,w&~1,h&~1)
    }else if(mode==='still')fs.writeFileSync(out,Buffer.from(shots[0],'base64'))
    else{
      const cell=Math.min(w,Math.floor(1800/o.cols));await sheet.setViewportSize({width:cell*o.cols,height:300})
      await sheet.setContent('<body style="margin:0;background:#111;color:#fff;font:12px sans-serif;display:grid;gap:2px;grid-template-columns:repeat('+o.cols+',1fr)">'+
        shots.map((s,i)=>'<div style="position:relative"><img style="display:block;width:100%" src="data:image/jpeg;base64,'+s+'"><b style="position:absolute;left:4px;top:3px">'+(i%o.frames*o.every/60).toFixed(2)+' s</b></div>').join(''))
      await sheet.screenshot({path:out,type:'jpeg',quality:86,fullPage:true})
    }
  }
  if(errors.length)throw Error(errors.join('\n'))
  if(mode!=='menu')console.log(out,(fs.statSync(out).size/1024|0)+' KB')
}finally{await browser.close()}
