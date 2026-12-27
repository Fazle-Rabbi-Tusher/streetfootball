// The big moments with real keys, for looking at: a perfect shot, a pass struck first time, a cross that ends in the air, a street move and a sprint. The pictures
// are in snapshots. Build the page first: node build.mjs --test
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)));fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']}),LONG={timeout:40000}
try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto(new URL('test.html',import.meta.url).href+'?lang=en');await page.click('#play');await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,LONG)
  // The match stands still for a picture: that takes longer than a cross is in the air.
  const shot=async name=>{await page.evaluate(()=>{checkGame.manual=true});await page.screenshot({path:'snapshots/action-'+name+'.jpg',type:'jpeg',quality:88});await page.evaluate(()=>{checkGame.manual=false})},wait=f=>page.waitForFunction(f,null,{...LONG,polling:'raf'})
  await page.evaluate(()=>{window.said=[];const g=checkGame.game,say=g.event.bind(g);g.event=(e,p)=>{said.push(e);return say(e,p)}})
  // The person, 0, has the ball at x, z and a friend, 1, waits at fx, fz. Nobody of the others can reach them, and the goalkeeper stands at the wrong post.
  const setup=(x,z,fx,fz,foe=null)=>page.evaluate(([x,z,fx,fz,foe])=>{
    const g=checkGame.game;g.restart(0);const [u,a,b]=g.players,o=g.players[g.n];Object.assign(g,{phase:'play',opening:false,nerve:[99,99],steady:true});g.users[0]=u;for(const q of [...g.team(1),b])Object.assign(q,{x:-14,z:q.i-3,stun:60})
    Object.assign(u,{x,z,vx:0,vz:0,fx:1,fz:0,angle:Math.PI/2,energy:1});Object.assign(a,{x:fx,z:fz,vx:0,vz:0,stun:0});Object.assign(g.b,{x:x+.45,z,y:.137,vx:0,vy:0,vz:0,shot:false});g.owner=g.hit=g.b.last=u;Object.assign(g.keeper(1),{z:4,stun:30})
    if(foe)Object.assign(o,{x:x+foe,z,vx:0,vz:0,stun:0,rethink:30});said.length=0
  },[x,z,fx,fz,foe])
  // S goes up when the bar is golden. The page does that itself: on a busy computer the news would come too late.
  const release=async()=>{await page.evaluate(()=>new Promise(done=>{const look=()=>{const w=checkGame.game.down[0];if(!w||w.c>=w.gold[0]+.01){dispatchEvent(new KeyboardEvent('keyup',{code:'KeyS'}));done()}else requestAnimationFrame(look)};look()}));await page.keyboard.up('s')}
  // He holds S, and lets go in the gold.
  await setup(8,2,-13,4);await page.keyboard.down('s');await wait(()=>checkGame.game.down[0]?.c>.3);await shot('bar');await release();await wait(()=>said.includes('shot')||checkGame.game.phase==='goal');await shot('perfect');await wait(()=>checkGame.game.phase==='goal');await shot('goal');assert.ok(await page.evaluate(()=>said.includes('perfect')),'perfect')
  // A pass to a friend near the goal, and S while it is on its way: he shoots first time.
  await setup(6,3,12.5,-1);await page.keyboard.down('ArrowRight');await page.keyboard.press('a');await page.keyboard.up('ArrowRight');await wait(()=>checkGame.game.receiver&&!checkGame.game.pending);await page.keyboard.down('s');await wait(()=>checkGame.game.strike);assert.ok(await page.evaluate(()=>checkGame.game.strike.first));await wait(()=>said.includes('shot')||checkGame.game.phase==='goal');await shot('first-time');await page.keyboard.up('s');await wait(()=>said.includes('shot'))
  // From the wing, high: he strikes it out of the air, with whatever suits the ball.
  await setup(8,6.5,13.6,-.5);await page.keyboard.down('ArrowRight');await page.keyboard.press('q');await page.keyboard.up('ArrowRight');await wait(()=>checkGame.game.b.y>1);await shot('lob');await page.keyboard.down('s');await wait(()=>checkGame.game.strike?.leap);const style=await page.evaluate(()=>checkGame.game.strike.style);await wait(()=>!checkGame.game.strike||checkGame.game.strike.t>checkGame.game.strike.T-.03);await shot('air');await page.keyboard.up('s');await wait(()=>said.includes('shot'));assert.ok([71,72,73,75,76,77].includes(style),'struck in the air: '+style)
  // Somebody comes at him: a street move. Then away with a dash and a sprint.
  await setup(-8,0,-13,4,1.7);await page.keyboard.down('ArrowRight');await page.keyboard.press('d');await wait(()=>checkGame.game.trick);assert.equal(await page.evaluate(()=>checkGame.game.trick.kind),'tackle');await wait(()=>!checkGame.game.trick||checkGame.game.trick.t>.8);await shot('move');await wait(()=>!checkGame.game.trick);assert.ok(await page.evaluate(()=>said.includes('beaten')&&checkGame.game.owner===checkGame.game.user))
  await page.keyboard.down('Shift');const from=await page.evaluate(()=>checkGame.game.user.x);await page.waitForFunction(x=>checkGame.game.user.x>x+3,from,LONG);await shot('sprint');await page.keyboard.up('Shift');await page.keyboard.up('ArrowRight')
  assert.deepEqual(errors,[]);console.log('A perfect shot, a first-time shot, a cross struck in the air ('+style+'), a street move and a sprint passed.')
}finally{await browser.close()}
