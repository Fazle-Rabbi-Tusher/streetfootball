// The three pitches: choosing one with the arrows, saving it, playing on the neighbourhood field by day and
// by night, moving between pitches, and the choice reaching an online guest. Also the two looks, Real and Painted.
// Build its page first: node build.mjs --test --out=test-e.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {wet,patches,venue,integrate,setField} from './physics.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// ---- Rules: the field is dry everywhere and the ball rolls and bounces on it as on dry ground in Old Dhaka.
setField(1.4)
for(const [v,want] of [[0,0],[1,1],[2,2],[true,1],[false,0],['2',2],[3,0],[-1,0],[undefined,0],[null,0],['x',0],[1.5,0]])assert.equal(venue(v),want,'pitch '+v)
assert.equal(patches(2).length,0)
for(let x=-16;x<=16;x+=.5)for(let z=-8;z<=8;z+=.5)assert.equal(wet(x,z,2),0)
const kick=v=>{const b={x:-3,y:.4,z:-2.4,vx:7,vy:3,vz:1,spin:1.2};let bounces=0;for(let i=0;i<120;i++){assert.equal(wet(b.x,b.z,0),0,'the ball stays on dry ground');integrate(b,1/120,v,()=>bounces++)}return [b,bounces]}
assert.deepEqual(kick(2),kick(0))

const PORT=8791,url=new URL('test-e.html',import.meta.url).href,errors=[]
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT},stdio:'ignore'})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
async function make({query='?lang=en',prefs}={}){
  const ctx=await browser.newContext({viewport:{width:960,height:540}}),p=await ctx.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL_|WebGL/.test(m.text())&&!/ReadPixels/.test(m.text()))errors.push(m.text().slice(0,300))})
  if(prefs)await p.addInitScript(v=>{if(!sessionStorage.seen){sessionStorage.seen=1;localStorage['goli-prefs-1']=JSON.stringify(v)}},prefs)
  await p.goto(url+query);await p.evaluate(()=>document.fonts.ready);return p
}
const name=p=>p.innerText('#venueTitle'),saved=p=>p.evaluate(()=>JSON.parse(localStorage['goli-prefs-1']).pitch)
const ready=p=>p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
const cover=p=>p.evaluate(()=>getComputedStyle(document.querySelector('#cover')).backgroundImage.slice(0,120))
try{
  // ---- The arrows go round all three pitches both ways, and the choice is kept.
  // A new player starts on Para Field.
  let p=await make();const first=await cover(p),seen=[await name(p)]
  for(let i=0;i<3;i++){await p.click('#next');seen.push(await name(p));if(!i)assert.notEqual(await cover(p),first,'the field has its own title picture')}
  assert.deepEqual(seen.map(s=>s.toLowerCase()),['para field','old dhaka','riverbank','para field'])
  await p.click('#prev');assert.match(await name(p),/riverbank/i);assert.equal(await saved(p),1)
  await p.click('#next');assert.match(await name(p),/para field/i);assert.equal(await p.innerText('#bn'),'পাড়ার মাঠ');assert.equal(await saved(p),2)
  await p.keyboard.press('ArrowLeft');assert.match(await name(p),/riverbank/i);await p.keyboard.press('ArrowRight');assert.match(await name(p),/para field/i)
  await p.reload();assert.match(await name(p),/para field/i,'saved')
  await p.click('#lang');assert.equal(await name(p),'পাড়ার মাঠ');assert.ok(await p.isHidden('#bn'),'only the Bangla name in Bangla');await p.context().close()
  // Anything else that was saved falls back to Old Dhaka.
  for(const pitch of [7,-1,'river',null]){p=await make({prefs:{pitch}});assert.match(await name(p),/old dhaka/i,'saved '+pitch);await p.context().close()}
  // ---- A match on the field by day and by night, then on the other two pitches and back.
  for(const time of [0,1]){
    p=await make({prefs:{pitch:2,time,sound:0}});await p.click('#play');await ready(p)
    for(let i=0;i<4;i++){await p.keyboard.press('b');await p.waitForTimeout(250)}
    // A pass, a slide and running feet throw up grass, never mud.
    await p.keyboard.down('ArrowRight');await p.waitForTimeout(500);await p.keyboard.up('ArrowRight')
    const r=await p.evaluate(()=>{const {game:g,view:v}=checkGame;v.dirt.reset();v.dirt.emit(5,3,3,1,2,true);return {venue:g.venue,rural:g.rural,mirror:v.land.mirror,kinds:[...new Set(v.dirt.entries.filter(m=>m.life>0).map(m=>m.type))]}})
    assert.deepEqual(r,{venue:2,rural:false,mirror:null,kinds:[4]})
    await p.click('#time').catch(()=>{});await p.waitForTimeout(1400)
    await p.context().close()
  }
  p=await make({prefs:{pitch:2,sound:0}})
  for(const want of [2,0,1,2]){
    await p.click('#play');await ready(p);assert.equal(await p.evaluate(()=>checkGame.game.venue),want);await p.waitForTimeout(300)
    await p.keyboard.press('Escape');await p.click('#homeBtn');await p.click('#next')
  }
  await p.context().close()
  console.log('Choosing, saving and playing on every pitch passed.')
  // ---- The look: Real unless chosen, changed at once from the pause menu on every pitch by day and by night,
  // without a new match, a jump of the camera or graphics memory that keeps growing. The choice is kept.
  // Start on Old Dhaka, so that the three pitches come in order.
  p=await make({prefs:{sound:0,pitch:0}})
  const painted=()=>p.evaluate(()=>[document.body.classList.contains('painted'),!!checkGame.view?.painted,JSON.parse(localStorage['goli-prefs-1']).look])
  const settled=want=>p.waitForFunction(want=>document.querySelector('#loading').hidden&&checkGame.view.poses.every(q=>{let n=0;q.group.traverse(m=>{if(m.isSkinnedMesh&&m.material.isMeshToonMaterial)n++});return !!n===want}),want,{timeout:60000})
  assert.deepEqual(await painted(),[false,false,undefined],'Real is the default')
  const real=await cover(p)
  await p.click('#settings');await p.click('[data-opt=look][data-val="1"]');assert.match(await p.getAttribute('[data-opt=look][data-val="1"]','class'),/on/);await p.click('#close')
  assert.notEqual(await cover(p),real,'the title picture is painted too');assert.equal((await painted())[2],1)
  await p.reload();assert.equal((await painted())[0],true,'the look is saved')
  await p.click('#settings');await p.click('[data-opt=look][data-val="0"]');await p.click('#close');assert.equal(await cover(p),real)
  for(const want of [0,1,2]){
    await p.click('#play');await ready(p);assert.equal(await p.evaluate(()=>checkGame.game.venue),want);await settled(false);await p.waitForTimeout(400)
    const sizes=[]
    for(const time of [0,1])for(const look of [1,0]){
      await p.evaluate(()=>{checkGame.kept=checkGame.game});await p.keyboard.press('Escape')
      const eye=await p.evaluate(()=>checkGame.view.camera.position.toArray())
      await p.click('[data-opt=look][data-val="'+look+'"]');await settled(!!look)
      const now=await p.evaluate(()=>checkGame.view.camera.position.toArray());assert.ok(eye.every((v,i)=>Math.abs(v-now[i])<.3),'the camera stays: '+eye+' / '+now)
      assert.ok(await p.evaluate(()=>checkGame.kept===checkGame.game&&!document.querySelector('#overlay').hidden),'the same match, still paused')
      if(!look)sizes.push(await p.evaluate(()=>checkGame.view.renderer.info.memory.textures))
      await p.keyboard.press('Escape');await p.waitForTimeout(500);await p.keyboard.press('b');await p.waitForTimeout(200)
      if(!look){await p.click('#time');await p.waitForTimeout(1300)}
    }
    assert.ok(sizes[1]<=sizes[0]+2,'textures after each change: '+sizes)
    await p.keyboard.press('Escape');await p.click('#homeBtn');await p.click('#next')
  }
  assert.equal((await painted())[2],0);await p.context().close();assert.deepEqual(errors,[])
  console.log('Real and Painted on every pitch, by day and by night, passed.')
  // ---- Online: the guest plays on the pitch of the player who made the room.
  const query='?lang=en&server=localhost:'+PORT,host=await make({query,prefs:{pitch:2,sound:0}}),guest=await make({query,prefs:{pitch:1,sound:0}})
  for(const q of [host,guest])await q.click('#online')
  await host.click('#makeRoom');await host.waitForFunction(()=>/Room code: [A-Z]{4}/.test(document.querySelector('#netStatus').textContent))
  await guest.fill('#code',(await host.textContent('#netStatus')).match(/Room code: ([A-Z]{4})/)[1]);await guest.click('#join')
  for(const q of [host,guest])await ready(q)
  for(const q of [host,guest])assert.deepEqual(await q.evaluate(()=>[checkGame.game.venue,checkGame.view.venue]),[2,2])
  assert.equal(await saved(guest),1,'the guest keeps his own choice for later')
  assert.deepEqual(errors,[])
  console.log('The field reaches an online guest passed.')
}finally{await browser.close();server.kill()}
