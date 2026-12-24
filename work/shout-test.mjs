// Shouts: the words show in a bubble over the player, as the setting says, and nothing is ever spoken. And the names of the players.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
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
  // Raises an event of the match for player i and reads the bubble.
  const says=(event,i)=>page.evaluate(([event,i])=>{
    const C=checkGame,g=C.game,e=document.querySelector('#shout');C.manual=true;g.phase='play';g.duel=null;g.event(event,g.players[i]);C.step(1);const r=e.getBoundingClientRect()
    return e.hidden?null:{text:e.textContent,jeer:e.classList.contains('jeer'),seen:r.width>20&&r.height>10}
  },[event,i])
  // 0 to 2 and 6 are ours, 3 to 5 and 7 are theirs.
  await match(2)
  for(const [event,i] of [['callPass',1],['callHere',2],['callShoot',1],['miss',0],['save',6],['save',7]]){
    const b=await says(event,i);assert.ok(b,event+' shows a bubble');assert.match(b.text,/[\u0980-\u09FF]/,'in Bangla');assert.ok(b.seen);assert.equal(b.jeer,event==='miss')
  }
  const jeer=(await says('miss',0)).text;await page.waitForTimeout(1600);assert.equal(await page.evaluate(()=>{checkGame.step(1);return document.querySelector('#shout').hidden}),true,'the bubble goes away')
  for(const event of ['callPass','miss'])assert.equal(await says(event,4),null,'what the others shout is not shown')
  assert.deepEqual(await page.evaluate(()=>window.spoken),[],'nothing is spoken')
  await match(1);for(let i=0;i<8;i++)assert.notEqual((await says('miss',0)).text,jeer,'clean words for a miss')
  await match(0);for(const event of ['callPass','miss','save'])assert.equal(await says(event,event==='save'?6:0),null,'off shows none')
  assert.deepEqual(await page.evaluate(()=>window.spoken),[],'nothing is spoken');await page.evaluate(()=>{checkGame.manual=false})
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
  console.log('Shouts in bubbles only, and random names passed.')
}finally{await browser.close()}
