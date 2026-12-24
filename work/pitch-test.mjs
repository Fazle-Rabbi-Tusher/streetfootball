// The four pitches: choosing one from its picture or with the arrow keys, saving it, playing on the neighbourhood field by day and
// by night, moving between pitches, and the choice reaching an online guest.
// Build its page first: node build.mjs --test --out=test-e.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {wet,patches,venue,integrate,setField} from './physics.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// ---- Rules: the field is dry everywhere and the ball rolls and bounces on it as on dry ground in Old Dhaka.
setField(1.4)
for(const [v,want] of [[0,0],[1,1],[2,2],[true,1],[false,0],['2',2],[3,3],[4,0],[-1,0],[undefined,0],[null,0],['x',0],[1.5,0]])assert.equal(venue(v),want,'pitch '+v)
assert.equal(patches(2).length,0)
for(let x=-16;x<=16;x+=.5)for(let z=-8;z<=8;z+=.5)assert.equal(wet(x,z,2),0)
const kick=v=>{const b={x:-3,y:.4,z:-2.4,vx:7,vy:3,vz:1,spin:1.2};let bounces=0;for(let i=0;i<120;i++){assert.equal(wet(b.x,b.z,0),0,'the ball stays on dry ground');integrate(b,1/120,v,()=>bounces++)}return [b,bounces]}
assert.deepEqual(kick(2),kick(0))

const PORT=8791,url=new URL('test-e.html',import.meta.url).href,errors=[]
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT},stdio:'ignore'})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
// The title page shows itself when its letters and papers are there: the ball that bounces until then (#boot) is gone.
const shown=p=>p.waitForSelector('#boot',{state:'detached'})
async function make({query='?lang=en',prefs}={}){
  const ctx=await browser.newContext({viewport:{width:960,height:540}}),p=await ctx.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL_|WebGL/.test(m.text())&&!/ReadPixels/.test(m.text()))errors.push(m.text().slice(0,300))})
  if(prefs)await p.addInitScript(v=>{if(!sessionStorage.seen){sessionStorage.seen=1;localStorage['goli-prefs-1']=JSON.stringify(v)}},prefs)
  await p.goto(url+query);await shown(p);return p
}
const name=p=>p.innerText('.pitch.on'),saved=p=>p.evaluate(()=>JSON.parse(localStorage['goli-prefs-1']).pitch)
const ready=p=>p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
// The picture on the title, once it has covered the one before.
const cover=async p=>{await p.waitForFunction(()=>document.querySelectorAll('#cover .pic').length===1);return p.evaluate(()=>{const el=document.querySelector('#cover .pic');return el.className+' '+/url\(.{8}/.test(getComputedStyle(el).backgroundImage)})}
const card=(p,i)=>p.click('[data-pitch="'+i+'"]')
try{
  // ---- Four picture cards; the arrow keys go round them both ways, and the choice is kept.
  // A new player starts on Para Field.
  let p=await make();const names=['old dhaka','riverbank','para field','workbench'],pictures=[await cover(p)];assert.match(await name(p),/para field/i)
  assert.deepEqual((await p.locator('.pitch').allInnerTexts()).map(s=>s.trim().toLowerCase()),names)
  for(const i of [0,1,3]){await card(p,i);assert.equal((await name(p)).toLowerCase(),names[i]);assert.equal(await saved(p),i);assert.equal(await p.locator('.pitch[aria-pressed=true]').count(),1);pictures.push(await cover(p))}
  assert.equal(new Set(pictures).size,4,'every pitch has its own title picture')
  // Every picture is there, on its card too.
  assert.ok(pictures.every(s=>s.endsWith('true')),pictures.join());assert.equal(new Set(await p.evaluate(()=>[...document.querySelectorAll('.pitch .pic')].map(i=>getComputedStyle(i).backgroundImage))).size,4)
  await p.keyboard.press('ArrowRight');assert.match(await name(p),/old dhaka/i);await p.keyboard.press('ArrowLeft');assert.match(await name(p),/workbench/i);await p.keyboard.press('ArrowLeft');assert.match(await name(p),/para field/i)
  const day=await cover(p);await p.click('#time');assert.notEqual(await cover(p),day,'and another one at night');await p.click('#time')
  await p.reload();await shown(p);assert.match(await name(p),/para field/i,'saved')
  await p.click('#lang');assert.equal((await name(p)).trim(),'পাড়ার মাঠ');await p.context().close()
  // Anything else that was saved falls back to Old Dhaka.
  for(const pitch of [7,-1,'river',null]){p=await make({prefs:{pitch}});assert.match(await name(p),/old dhaka/i,'saved '+pitch);await p.context().close()}
  // ---- A match on the field by day and by night, then on the other two pitches and back.
  for(const time of [0,1]){
    p=await make({prefs:{pitch:2,time,sound:0,theme:0}});await p.click('#play');await ready(p)
    for(let i=0;i<4;i++){await p.keyboard.press('b');await p.waitForTimeout(250)}
    // A pass, a slide and running feet throw up grass, never mud.
    await p.keyboard.down('ArrowRight');await p.waitForTimeout(500);await p.keyboard.up('ArrowRight')
    const r=await p.evaluate(()=>{const {game:g,view:v}=checkGame,d=v.world.dirt;d.reset();d.emit(5,3,3,1,2,true);return {venue:g.venue,rural:g.rural,kinds:[...new Set(d.entries.filter(m=>m.life>0).map(m=>m.type))]}})
    assert.deepEqual(r,{venue:2,rural:false,kinds:[4]})
    await p.click('#time').catch(()=>{});await p.waitForTimeout(1400)
    await p.context().close()
  }
  p=await make({prefs:{pitch:2,sound:0}})
  for(const want of [2,0,1,3,2]){
    await card(p,want);await p.click('#play');await ready(p);assert.equal(await p.evaluate(()=>checkGame.game.venue),want);await p.waitForTimeout(300)
    await p.keyboard.press('Escape');await p.click('#homeBtn')
  }
  await p.context().close()
  console.log('Choosing, saving and playing on every pitch passed.')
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
