// The big moments with real keys, for looking at: a pass struck first time, a lob that ends in the air, the super shot, a trick and a sprint. The pictures are in snapshots.
// Build the page first: node build.mjs --test
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)));fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']}),LONG={timeout:40000}
try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto(new URL('test.html',import.meta.url).href+'?lang=en');await page.click('#play');await page.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,LONG)
  const shot=name=>page.screenshot({path:'snapshots/action-'+name+'.jpg',type:'jpeg',quality:88})
  // The person, 0, has the ball at x, z and a friend, 1, waits at fx, fz. Nobody of the others can reach them.
  const setup=(x,z,fx,fz,josh=0)=>page.evaluate(([x,z,fx,fz,josh])=>{
    const g=checkGame.game;g.restart(0);const [u,a,b]=g.players;Object.assign(g,{phase:'play',opening:false,truce:0,josh:[josh,0]});g.users[0]=u;for(const q of [...g.team(1),b])Object.assign(q,{x:-14,z:q.i-3,stun:60})
    Object.assign(u,{x,z,vx:0,vz:0,fx:1,fz:0,angle:Math.PI/2});Object.assign(a,{x:fx,z:fz,vx:0,vz:0,stun:0});Object.assign(g.b,{x:x+.45,z,y:.137,vx:0,vy:0,vz:0,shot:false});g.owner=g.hit=g.b.last=u;window.seen=null
  },[x,z,fx,fz,josh])
  // He presses S in the gold, and what the shot was like is noted before it is over.
  const strike=async(name,what)=>{
    await page.waitForFunction(()=>checkGame.game.duel?.kind==='shot',null,LONG)
    await page.evaluate(()=>new Promise(done=>{const u=checkGame.game.duel;window.seen={style:u.style,leap:u.leap,hot:u.hot};const look=()=>{if(u.t>=u.beat[0]-.012){dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS'}));done()}else requestAnimationFrame(look)};look()}))
    await shot(name);await page.waitForFunction(()=>checkGame.game.phase==='goal',null,LONG);await shot(name+'-goal');const s=await page.evaluate(()=>seen);assert.ok(what(s),name+' '+JSON.stringify(s));return s
  }
  // A pass to a friend near the goal, and S while it is on its way: he shoots first time.
  await setup(6,3,12.5,-1);await page.keyboard.down('ArrowRight');await page.keyboard.press('a');await page.waitForFunction(()=>checkGame.game.receiver&&!checkGame.game.pending,null,LONG);await page.keyboard.press('s');await page.keyboard.up('ArrowRight');await strike('first-time',s=>s.leap&&s.style===74)
  // From the wing, high: he strikes it out of the air, with whatever suits the ball.
  await setup(8,6.5,13.6,-.5);await page.keyboard.down('ArrowRight');await page.keyboard.press('q');await page.waitForFunction(()=>checkGame.game.b.y>1,null,LONG);await shot('lob');await page.keyboard.up('ArrowRight');await strike('air',s=>s.leap&&[71,72,73,75,76,77,88,89].includes(s.style))
  // Fired up: from his own half.
  await setup(-3,1,-13,4,1);assert.equal(await page.evaluate(()=>{checkGame.game.update(1/120,{x:0,z:0});return checkGame.game.chance(checkGame.game.user)}),'super');await page.keyboard.press('s');await strike('super',s=>s.hot)
  // Nobody near: a trick. Then away with it.
  await setup(-8,0,-13,4);await page.keyboard.press('d');assert.ok(await page.evaluate(()=>!!checkGame.game.trick));await page.waitForTimeout(500);await shot('trick');await page.waitForFunction(()=>!checkGame.game.trick,null,LONG)
  await page.keyboard.down('ArrowRight');await page.keyboard.down('Shift');const from=await page.evaluate(()=>checkGame.game.user.x);await page.waitForFunction(x=>checkGame.game.user.x>x+3,from,LONG);await shot('sprint');await page.keyboard.up('Shift');await page.keyboard.up('ArrowRight')
  assert.deepEqual(errors,[]);console.log('A first-time shot, a lob struck in the air, a super shot, a trick and a sprint passed.')
}finally{await browser.close()}
