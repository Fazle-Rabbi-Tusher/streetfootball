import {chromium} from 'playwright-core'
import {saveVideo} from './mp4.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 page.on('pageerror',e=>console.error(e))
 await page.addInitScript(()=>{let seed=77; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);localStorage['goli-prefs-1']=JSON.stringify({pitch:2,look:0,cam:1,wide:3,sound:0,time:0})})
 await page.goto(new URL('test.html',import.meta.url).href)
 await page.click('#play');await page.waitForSelector('#game');await page.waitForSelector('#loading',{state:'hidden'}); await page.keyboard.press('Escape')
 const {desc,samples,stills,points,bicycles}=await page.evaluate(async()=>{
   const g=checkGame.game,v=checkGame.view
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720
   const c=canvas.getContext('2d',{alpha:false})
   const b64=data=>{let out='';for(let i=0;i<data.length;i+=8192)out+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(out)}
   let desc,samples=[],stills={},err=null
   const enc=new VideoEncoder({
     error:e=>{err=e.message},
     output(ch,meta){
       if(meta?.decoderConfig?.description)desc=b64(new Uint8Array(meta.decoderConfig.description))
       const data=new Uint8Array(ch.byteLength)
       ch.copyTo(data)
       samples.push({key:ch.type==='key',time:ch.timestamp,data:b64(data)})
     }
   })
   enc.configure({codec:'avc1.42001f',width:1280,height:720,bitrate:7500000,framerate:30,latencyMode:'realtime',avc:{format:'avc'}})
   let index=0
   const move={x:1,z:0,sprint:true},still={x:0,z:0}
   v.quality=1;v.resize()
   const capture=async n=>{
       c.drawImage(v.renderer.domElement,0,0,1280,720)
       if([6,22,34,54,68,89,108,136,154,168,190,215,255,270].includes(index))stills[index]=canvas.toDataURL('image/jpeg',.958).split(',')[1]
       const frame=new VideoFrame(canvas,{timestamp:Math.round(index*1e6/30),duration:33333})
       enc.encode(frame,{keyFrame:n%60===0})
       frame.close();index++
       if(enc.encodeQueueSize>5)await new Promise(resolve=>enc.addEventListener('dequeue',resolve,{once:true}))
       if(err)throw new Error(err)
   }
   // Close sideline replay driven by two sets of match controls.
   {
     const guest=g.users[1]
     g.restart(0)
     const p=g.user,b=g.b,o=g.team(1)[0]
     g.phase='play';g.users[1]=o;g.gain(o);o.safe=0
     Object.assign(p,{x:-5.65,z:1,vx:4,vz:0,angle:Math.PI/2,fx:1,fz:0})
     Object.assign(o,{x:0,z:1,vx:-3.2,vz:0,angle:-Math.PI/2,fx:-1,fz:0})
     Object.assign(b,{x:-.54,z:1,y:.137,vx:-3.2,vz:0,vy:0})
     for(const q of g.players)if(q!==p&&q!==o)Object.assign(q,{x:-q.dir*10,z:-6+q.i*.7})
     const left={x:-1,z:0}
     v.reset();v.draw(0,0,3)
     const draw=v.renderer.render.bind(v.renderer)
     v.renderer.render=(scene,camera)=>{
      const x=(p.x+b.x)*.5
      v.sel.visible=false
      camera.fov=36;camera.updateProjectionMatrix()
      camera.position.set(x+1.42,1.13,5.56+Math.max(0,Math.abs(p.x-b.x)-2.2)*.53)
      camera.lookAt(x+.18,.82,.98)
      camera.updateMatrixWorld()
      draw(scene,camera)
    }
     let won=false
     for(let n=0;n<96;n++){
       if(n===9)g.action('slide',move)
       g.update(1/120,move,left);g.update(1/120,move,left)
       won||=g.owner===p
       v.draw(1/60,n/60,3)
       await capture(n)
     }
     if(!won)throw Error('The sliding player did not recover the ball')
     v.renderer.render=draw;g.users[1]=guest
   }
   for(const dusk of [false,true]){
     g.restart(0);v.setNight(+dusk);v.reset()
     const p=g.user,b=g.b
     p.z=b.z=dusk?.15:.53
     for(const [i,q] of g.team(1).entries()){
       q.x=dusk?[6.6,8.9,4.4][i]:[-2.17,.4,-4.5][i]
       q.z=dusk?[-2.2,4.7,-3.5][i]:[1.2,-2.03,3.5][i]
     }
     v.draw(0,dusk?8:0,3)
     for(let n=0;n<(dusk?84:108);n++){
       if(dusk){
         if(n===8){g.action('flick',still);g.action('skill',still)}
       }else{
         if(n===51)g.action('shoot',move)
         if(n===63)g.action('release',move)
       }
       const k=dusk?still:move
       for(let step=0;step<(dusk?2:3);step++)g.update(1/120,k)
       v.draw(dusk?1/60:1/40,(dusk?8:0)+n/(dusk?60:40),3)
       await capture(n)
     }
   }
   await enc.flush();enc.close()
   return {desc,samples,stills,points:g.points,bicycles:g.bikes[0]}
 })
 console.log({frames:samples.length,points,bicycles})
 for(const [key,val] of Object.entries(stills))fs.writeFileSync(new URL('frame'+key+'.jpg',import.meta.url),Buffer.from(val,'base64'))
 assert.equal(samples.length,288)
 assert.equal(bicycles,1)
 for(const [i,f] of samples.entries()){
   assert.equal(f.time,Math.round(i*1e6/30))
   f.data=Buffer.from(f.data,'base64')
 }
 const url=new URL('Footwork.mp4',import.meta.url)
 saveVideo(url,Buffer.from(desc,'base64'),samples,30,1280,720)
 await page.goto(url.href)
 const info=await page.evaluate(async()=>{
   const video=document.querySelector('video')
   if(video.readyState<1)await new Promise(r=>video.onloadedmetadata=r)
   video.currentTime=5.1
   await new Promise(r=>video.onseeked=r)
   return [video.duration,video.videoWidth,video.videoHeight,video.error?.message||'ok']
 })
 console.log(info)
 assert.deepEqual(info,[9.6,1280,720,'ok'])
}finally{await browser.close()}
