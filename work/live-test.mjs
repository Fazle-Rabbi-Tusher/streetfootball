// Live player count: the server's tally, and the number shown on the title screen and in the Online menu.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const PORT=8796,base='http://localhost:'+PORT
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT,STALE_MS:4000},stdio:'ignore'})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const get=async path=>(await fetch(base+path)).json()
let browser
try{
  for(let i=0;;i++){try{await get('/health');break}catch(e){if(i>40)throw e;await wait(150)}}
  // The server alone.
  assert.equal((await get('/health')).online,0)
  assert.equal((await get('/here?id=aaaaaaaa1')).online,1)
  assert.equal((await get('/here?id=aaaaaaaa1')).online,1,'the same visit counts once')
  let d=await get('/here?id=bbbbbbbb2&s=1')
  assert.deepEqual([d.online,d.playing],[2,1])
  for(const bad of ['','short','UPPERCASE1','has space1','x'.repeat(40),'<script>aa'])assert.equal((await get('/here?id='+encodeURIComponent(bad))).online,2,'a bad id is not counted: '+bad)
  assert.equal((await get('/bye?id=bbbbbbbb2')).online,1)
  assert.equal((await fetch(base+'/here?id=aaaaaaaa1')).headers.get('access-control-allow-origin'),'*')
  await wait(5200)
  assert.equal((await get('/health')).online,0,'a visit that stops answering is dropped')
  // Two phones and a computer with the game open.
  browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
  const errors=[]
  const make=async(w,h,touch)=>{
    const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch})
    const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message))
    await p.goto(new URL('test.html',import.meta.url).href+'?server=localhost:'+PORT)
    await p.waitForFunction(()=>checkGame.live,null,{timeout:15000})
    return p
  }
  const shown=p=>p.evaluate(()=>document.querySelector('#live').hidden?'':document.querySelector('#live').textContent.trim())
  const again=p=>p.evaluate(()=>checkGame.pingLive())
  const a=await make(1280,720,false)
  assert.equal(await shown(a),'1 player online')
  await a.click('#online')
  assert.equal(await a.textContent('#liveLine'),'You are the only player online right now.')
  await a.click('#close')
  const b=await make(844,390,true),c=await make(390,844,true)
  for(const p of [a,b,c,a,b,c])await again(p)
  for(const p of [a,b,c])assert.equal(await shown(p),'3 players online')
  await a.screenshot({path:'snapshots/live-pc.jpg',type:'jpeg',quality:82})
  await b.screenshot({path:'snapshots/live-land.jpg',type:'jpeg',quality:82})
  await c.screenshot({path:'snapshots/live-port.jpg',type:'jpeg',quality:82})
  // The count does not overlap or push anything off a small screen.
  for(const [p,w] of [[b,844],[c,390]]){
    const r=await p.evaluate(()=>{const m=document.querySelector('#live').getBoundingClientRect(),s=document.querySelector('.sizes').getBoundingClientRect();return {right:m.right,bottom:m.bottom,next:s.top}})
    assert.ok(r.right<=w&&r.bottom<=r.next+1,'the count fits: '+JSON.stringify(r))
  }
  // One starts a match against the computer: the Online menu of another says so.
  await b.tap('#play');await b.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  for(const p of [b,c,a])await again(p)
  await a.click('#online')
  assert.equal(await a.textContent('#liveLine'),'3 players online now, 1 in a match.')
  await a.screenshot({path:'snapshots/live-menu.jpg',type:'jpeg',quality:82})
  // One leaves: the others see it on their next check.
  await c.close()
  for(let i=0;i<11;i++){await again(a);await again(b);await wait(500)}
  assert.equal(await a.textContent('#liveLine'),'2 players online now, 1 in a match.')
  // The server stops: the number goes away instead of staying wrong.
  server.kill();await wait(300)
  await again(a);await again(a)
  assert.equal(await shown(a),'');assert.equal(await a.evaluate(()=>document.querySelector('#liveNote').hidden),true)
  assert.deepEqual(errors,[])
  console.log('Live player count: server tally, title screen, Online menu, leaving and a stopped server passed.')
}finally{await browser?.close();server.kill()}
