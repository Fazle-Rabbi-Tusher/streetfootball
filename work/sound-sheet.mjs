// Every sound of the match, rendered without speakers: snapshots/sounds.wav plays them one after another, and the
// numbers show the loudest moment, the average and the length. Build its page first: node build.mjs --test --out=test-c.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)));fs.mkdirSync('snapshots',{recursive:true})
// --synth plays the spare, synthesized versions instead of the recordings.
const synth=process.argv.includes('--synth')
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--no-first-run']})
const p=await browser.newPage(),faults=[];p.on('pageerror',e=>faults.push(e.message))
await p.goto(new URL('test-c.html',import.meta.url).href);await p.waitForFunction(()=>window.checkGame?.fx)
// Two of them are a kick like any other, played in another way.
const how={hard:['shot',{speed:27,hot:true}],bicycle:['shot',{speed:22,air:'bicycle'}],shot:['shot',{speed:22}]}
const list=['touch','tap','take','pass','shot','hard','lob','volley','head','bicycle','bounce','post','wall','net','block','slide','fall','save','dive','drop','miss','over','trick','dash','poke','golden','beaten','throwin','corner','goalkick','throw','catch','ready','goal','end','tick','crowd','cheer','ooh','shout','clap','swing','whoosh','foot','bat','oar','bell','snap','dance','been']
const out=await p.evaluate(async ({list,synth,how})=>{
  let takes=0
  const Kind=checkGame.fx.constructor,rate=32000,res=[]
  for(const e of list){
    const ctx=new OfflineAudioContext(1,rate*5.5,rate),fx=new Kind(synth?{}:checkGame.fx.clips);fx.init(ctx);await fx.ready;takes=Object.values(fx.takes).flat().length
    if(e==='crowd')fx.crowd(1);else if(e==='dance'||e==='been')fx.tune(e,0,4.4);else fx.play(...how[e]||[e,{speed:10}])
    const d=(await ctx.startRendering()).getChannelData(0);let peak=0,sum=0,end=0
    for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);peak=Math.max(peak,v);sum+=v*v;if(v>.002)end=i}
    const bytes=new Uint8Array(Int16Array.from(d.subarray(0,Math.min(d.length,end+rate*.3|0)),v=>Math.max(-1,Math.min(1,v))*32767).buffer);let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
    res.push({e,peak,rms:Math.sqrt(sum/Math.max(1,end)),end:end/rate,pcm:btoa(s)})
  }
  // Muted, nothing is made at all.
  const ctx=new OfflineAudioContext(1,rate,rate),fx=new Kind(checkGame.fx.clips);fx.init(ctx);await fx.ready;fx.on=false;for(const e of list)fx.play(e);fx.crowd(1);fx.tune('been');fx.tune('dance')
  const quiet=(await ctx.startRendering()).getChannelData(0).every(v=>v===0)
  return {res,quiet,rate,takes,clips:Object.keys(checkGame.fx.clips).length}
},{list,synth,how})
await browser.close()
for(const r of out.res)console.log(r.e.padEnd(10),'peak',r.peak.toFixed(2),'average',r.rms.toFixed(3),'length',r.end.toFixed(2)+' s')
const body=Buffer.concat(out.res.map(r=>Buffer.from(r.pcm,'base64'))),h=Buffer.alloc(44)
h.write('RIFF',0);h.writeUInt32LE(36+body.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(out.rate,24);h.writeUInt32LE(out.rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(body.length,40)
fs.writeFileSync('snapshots/sounds'+(synth?'-synth':'')+'.wav',Buffer.concat([h,body]))
assert.deepEqual(faults,[]);assert.ok(out.quiet,'muted is silent');assert.equal(out.takes,synth?0:out.clips,'every recording can be read')
for(const r of out.res){assert.ok(r.peak>.02,r.e+' is silent');assert.ok(r.peak<.95,r.e+' is too loud');assert.ok(r.end<5.2,r.e+' does not stop')}
console.log('Every sound plays, stops by itself, and is silent when muted.')
