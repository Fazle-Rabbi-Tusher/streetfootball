// Voices on a phone. The page is given a stand-in speech engine that behaves like an iPhone:
// it drops everything until a line has been spoken during a touch.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
  // A stricter phone: a silent, empty line does not unlock speech; only a real line spoken during a touch does.
  {
    const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
    await ctx.addInitScript(()=>{
      let touching=false,unlocked=false
      for(const t of ['touchend','click'])addEventListener(t,()=>{touching=true;setTimeout(()=>{touching=false},0)},{capture:true})
      const spoken=window.spoken=[],dropped=window.dropped=[]
      class Utter{constructor(text){this.text=text;this.volume=1;this.rate=1;this.pitch=1;this.lang='';this.voice=null}}
      window.SpeechSynthesisUtterance=Utter
      const engine={speaking:false,pending:false,paused:false,getVoices:()=>[],addEventListener(){},resume(){},cancel(){},
        speak(u){
          if(!unlocked&&(!touching||!u.text)){dropped.push(u.text);return}
          unlocked=true;spoken.push(u.text)
          setTimeout(()=>{u.onstart?.();setTimeout(()=>u.onend?.(),300)},10)
        }}
      Object.defineProperty(window,'speechSynthesis',{value:engine,configurable:true})
    })
    const page=await ctx.newPage()
    await page.goto(new URL('test.html',import.meta.url).href)
    await page.tap('#play')
    await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
    await page.waitForTimeout(600)
    // The first shout comes from the match and is refused. The next touch on a button says it.
    await page.evaluate(()=>{checkGame.voice.say('pass',false,1)})
    assert.equal(await page.evaluate(()=>spoken.length),0)
    await page.waitForTimeout(300)
    await page.tap('[data-key=sprint]')
    await page.waitForTimeout(500)
    assert.deepEqual(await page.evaluate(()=>spoken.length),1,'the refused shout is spoken on the next touch')
    // From then on shouts from the match are heard without a touch.
    await page.evaluate(()=>{checkGame.voice.say('goal',true,0)})
    await page.waitForTimeout(300)
    const heard=await page.evaluate(()=>spoken)
    console.log({heard})
    assert.equal(heard.length,2);assert.match(heard[1],/goo+al/i)
    await ctx.close()
  }
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  await ctx.addInitScript(()=>{
    let touching=false,unlocked=false,late=[]
    for(const t of ['touchend','click'])addEventListener(t,()=>{touching=true;setTimeout(()=>{touching=false},0)},{capture:true})
    const spoken=window.spoken=[],dropped=window.dropped=[]
    const hindi={lang:'hi_IN',name:'Hindi',default:false,localService:true,voiceURI:'hi'}
    class Utter{constructor(text){this.text=text;this.volume=1;this.rate=1;this.pitch=1;this.lang='';this.voice=null}}
    window.SpeechSynthesisUtterance=Utter
    const engine={speaking:true,pending:false,paused:false,   // "speaking" stuck on, as phones do after being in the background
      getVoices:()=>late,addEventListener:(t,f)=>{engine.changed=f},resume(){},cancel(){},
      speak(u){
        if(!unlocked&&!touching){dropped.push(u.text);return}
        unlocked=true;spoken.push({text:u.text,lang:u.lang,volume:u.volume})
        setTimeout(()=>{u.onstart?.();setTimeout(()=>u.onend?.(),300)},10)
      }}
    Object.defineProperty(window,'speechSynthesis',{value:engine,configurable:true})
    // The list of voices arrives late, as on Android.
    setTimeout(()=>{late=[hindi];engine.changed?.()},1500)
  })
  const page=await ctx.newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('test.html',import.meta.url).href)
  await page.tap('#play')
  await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  await page.waitForTimeout(1700)
  // The first touch spoke a silent line, which is what lets later shouts through.
  const first=await page.evaluate(()=>spoken[0])
  assert.deepEqual(first,{text:'',lang:'',volume:0},'the first touch unlocks speech')
  // Shouts come from the match, not from a touch. They must be heard, in Hindi script for a Hindi voice.
  const said=await page.evaluate(async()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms))
    const out=[]
    out.push(checkGame.voice.say('pass',false,1));await wait(500)
    out.push(checkGame.voice.say('goal',true,0));await wait(500)
    out.push(checkGame.voice.say('shoot',false,2));await wait(200)
    return {out,spoken:spoken.slice(1),dropped}
  })
  console.log(said)
  assert.equal(said.dropped.length,0,'nothing dropped')
  assert.equal(said.spoken.length,3,'all three lines spoken although the engine says it is always speaking')
  for(const s of said.spoken){assert.equal(s.lang,'hi-IN');assert.match(s.text,/[\u0900-\u097F]/);assert.equal(s.volume,1)}
  for(const t of said.out)assert.match(t,/[\u0980-\u09FF]/,'the bubble is in Bangla')
  // Names: every match deals the twelve names out again, and the shirts follow.
  const names=await page.evaluate(()=>checkGame.game.players.map(p=>p.name))
  assert.equal(new Set(names).size,8);for(const n of names)assert.ok(['Tusher','Tazbi','Papon','Dip','Abdur','Omar','Rizvy','Farhan','Adnan','Ayon','Anik','Humayun'].includes(n))
  let changed=false
  for(let i=0;i<4&&!changed;i++){
    await page.tap('#pause');await page.tap('#again')
    await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden&&checkGame.game.elapsed<.5,null,{timeout:40000})
    const next=await page.evaluate(()=>({names:checkGame.game.players.map(p=>p.name),shirts:checkGame.view.names,marker:document.querySelector('#name').textContent,user:checkGame.game.user.name}))
    assert.equal(next.shirts,next.names.join(),'shirts carry the new names');assert.equal(next.marker.toLowerCase(),next.user.toLowerCase())
    changed=next.names.join()!==names.join()
  }
  assert.ok(changed,'names change between matches')
  await page.screenshot({path:'snapshots/names.jpg',type:'jpeg',quality:80})
  assert.deepEqual(errors,[])
  console.log('Voices on a phone (unlock on touch, late voice list, stuck engine) and random names passed.')
}finally{await browser.close()}
