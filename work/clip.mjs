import {chromium} from 'playwright-core'
import {saveVideo} from './mp4.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 page.on('pageerror',e=>console.error(e))
 await page.goto(new URL('test.html',import.meta.url).href)
 await page.click('#play');await page.waitForSelector('#game');await page.keyboard.press('Escape')
 const {desc,samples,stills,points,volley}=await page.evaluate(async()=>{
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
   for(const river of [false,true]){
     g.restart(0);g.rural=river;g.venue=+river;v.load(g,+river)
     const p=g.user,b=g.b
     p.z=b.z=river?.63:1.12
     for(const [i,q] of g.team(1).entries()){
       q.x=river?[7.45,9.4,5.1][i]:[-2.17,.4,-4.5][i]
       q.z=river?[-1.6,4.7,-3.1][i]:[1.2,-2.03,3.5][i]
     }
     v.draw(0,0,2)
     for(let n=0;n<(river?93:174);n++){
       if(river){
         if(!n){g.action('flick',still);g.action('shoot',still)}
       }else{
         if(n===72)g.action('shoot',move)
         if(n===90)g.action('release',move)
       }
       const k=river?still:move
       g.update(1/120,k);g.update(1/120,k)
       v.draw(1/60,n/60,2)
       c.drawImage(v.renderer.domElement,0,0,1280,720)
       if([23,50,84,114,124,158,211,229,230,232,237,254].includes(index))stills[index]=canvas.toDataURL('image/jpeg',.958).split(',')[1]
       const frame=new VideoFrame(canvas,{timestamp:Math.round(index*1e6/30),duration:33333})
       enc.encode(frame,{keyFrame:n%60===0})
       frame.close();index++
       if(enc.encodeQueueSize>5)await new Promise(resolve=>enc.addEventListener('dequeue',resolve,{once:true}))
       if(err)throw new Error(err)
     }
   }
   await enc.flush();enc.close()
   return {desc,samples,stills,points:g.points,volley:g.volleys[0]}
 })
 console.log({frames:samples.length,points,volley})
 for(const [key,val] of Object.entries(stills))fs.writeFileSync(new URL('frame'+key+'.jpg',import.meta.url),Buffer.from(val,'base64'))
 assert.equal(samples.length,267)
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
   video.currentTime=7.6
   await new Promise(r=>video.onseeked=r)
   return [video.duration,video.videoWidth,video.videoHeight,video.error?.message||'ok']
 })
 console.log(info)
 assert.deepEqual(info,[8.9,1280,720,'ok'])
}finally{await browser.close()}
