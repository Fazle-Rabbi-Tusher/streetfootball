// Shouts: the words show in a bubble over the player, as the setting says, and nothing is ever spoken. And the names of the players.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {CAST} from './cast.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  // A speech engine that writes down what it is asked to say.
  await page.addInitScript(()=>{
    const spoken=window.spoken=[];window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'bn-BD',name:'Bangla'}],addEventListener(){},resume(){},cancel(){},speak(u){spoken.push(u.text)}},configurable:true})
  })
  const url=new URL('test.html',import.meta.url).href,ready=()=>page.waitForFunction(()=>window.checkGame?.game&&document.querySelector('#loading').hidden,null,{timeout:40000})
  // Starts a match with the setting chosen in the menu: 0 off, 1 clean, 2 street.
  const match=async mode=>{await page.goto(url);await page.tap('#settings');await page.tap('[data-opt=voice][data-val="'+mode+'"]');await page.tap('#close');await page.tap('#play');await ready()}
  // Raises an event of the match for player i and reads the bubble. It waits for a word like "Saved!" that is over the same head first.
  const says=(event,i)=>page.evaluate(([event,i])=>{
    const C=checkGame,g=C.game,e=document.querySelector('#shout');C.manual=true;g.phase='play'
    // One friend is in the picture, whatever the camera looks at.
    if(!event.startsWith('call')){Object.assign(g.players[1],{x:g.b.x-2.5,z:-1,vx:0,vz:0});C.step(1)}
    g.event(event,g.players[i]);C.step(1);for(let k=0;k<70&&e.hidden&&C.liveHud.words.length;k++)C.step(1);const r=e.getBoundingClientRect()
    // Over whose head it is: the point of the bubble is just above it, or above the name tag when that is in the way.
    const x=r.left+r.width/2,far=p=>{const q=C.view.project(p.x,2.12+C.view.tall,p.z);return Math.abs(q[0]-x)+Math.max(0,r.bottom-q[1],q[1]-r.bottom-64)},who=[...g.players].sort((a,b)=>far(a)-far(b))[0]
    return e.hidden?null:{text:e.textContent,jeer:e.classList.contains('jeer'),seen:r.width>20&&r.height>10,who:who.i,off:far(who)}
  },[event,i])
  // 0 to 2 and 6 are ours, 3 to 5 and 7 are theirs.
  await match(2)
  for(const [event,i] of [['callPass',1],['callHere',2],['callShoot',1],['miss',0],['save',6],['save',7]]){
    const b=await says(event,i);assert.ok(b,event+' shows a bubble');assert.match(b.text,/[\u0980-\u09FF]/,'in Bangla');assert.ok(b.seen);assert.equal(b.jeer,event==='miss')
    // He calls for the ball himself. What there is to say about a miss or a save a friend says, never the goalkeeper or one of the others.
    assert.ok(b.off<12,event+' over a head: '+b.off);if(event.startsWith('call'))assert.equal(b.who,i);else assert.ok(b.who<3&&b.who!==i,event+' is said by a friend: '+b.who)
  }
  assert.match((await says('save',7)).text,/ধরে ফেলল/,'he has it');assert.match(await page.evaluate(()=>{const C=checkGame,g=C.game;g.b.last=g.players[7];g.owner=null;g.event('save',g.players[7]);return document.querySelector('#shout').textContent}),/ঠেকিয়ে/,'he has only stopped it')
  // Two friends side by side: of two words over their heads the newer one stays; far apart both do.
  const words=await page.evaluate(()=>{const C=checkGame,g=C.game,[a,b]=g.players,out=[];g.phase='play';for(const gap of [.7,9]){C.liveHud.words=[];Object.assign(a,{x:g.b.x,z:0});Object.assign(b,{x:g.b.x-gap,z:0});C.step(2);C.liveHud.say('Perfect!','#ffd23c',a,1,2);C.step(1);C.liveHud.say('Too early!','#ff8a2a',b,1,2);C.step(1);out.push(C.liveHud.words.map(w=>w.text))}C.liveHud.words=[];return out})
  assert.deepEqual(words[0],['Too early!']);assert.equal(words[1].length,2)
  const jeer=(await says('miss',0)).text;await page.waitForTimeout(1600);assert.equal(await page.evaluate(()=>{checkGame.step(1);return document.querySelector('#shout').hidden}),true,'the bubble goes away')
  for(const event of ['callPass','miss'])assert.equal(await says(event,4),null,'what the others shout is not shown')
  assert.deepEqual(await page.evaluate(()=>window.spoken),[],'nothing is spoken')
  await match(1);for(let i=0;i<8;i++)assert.notEqual((await says('miss',0)).text,jeer,'clean words for a miss')
  await match(0);for(const event of ['callPass','miss','save'])assert.equal(await says(event,event==='save'?6:0),null,'off shows none')
  assert.deepEqual(await page.evaluate(()=>window.spoken),[],'nothing is spoken');await page.evaluate(()=>{checkGame.manual=false})
  // Names: every match deals out other kids, and the shirts follow.
  const names=await page.evaluate(()=>checkGame.game.players.map(p=>p.name))
  assert.equal(new Set(names).size,8);for(const n of names)assert.ok(CAST[n],n)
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
  console.log('Shouts in bubbles only, and random names passed.')
}finally{await browser.close()}
