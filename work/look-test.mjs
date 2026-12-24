// The two looks of the game: which pitch shows which, the switch between them in Settings, going from pitch to pitch without filling
// the memory, and what happens on a device that cannot draw the Chuti look.
// Build its page first: node build.mjs --test --out=test-e.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=new URL('test-e.html',import.meta.url).href
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const base={pitch:2,level:1,minutes:3,wide:3,cam:1,sound:0,taught:1}
async function make(prefs,before){
  const ctx=await browser.newContext({viewport:{width:960,height:540}}),p=await ctx.newPage();p.setDefaultTimeout(60000);p.errors=[]
  p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL_|WebGL/.test(m.text())&&!/ReadPixels/.test(m.text()))p.errors.push(m.text().slice(0,300))})
  await p.addInitScript(v=>{localStorage['goli-prefs-1']??=JSON.stringify(v)},{...base,...prefs});if(before)await p.addInitScript(before)
  await p.goto(url+'?lang=en');return p
}
const ready=p=>p.waitForFunction(()=>window.checkGame?.game&&document.querySelector('#loading').hidden,null,{polling:50})
const play=async(p,pitch)=>{if(pitch!==undefined)await p.click('[data-pitch="'+pitch+'"]');await p.click('#play');await ready(p);return p.evaluate(()=>checkGame.view.shows)}
const home=async p=>{await p.keyboard.press('Escape');await p.click('#homeBtn')},pick=async(p,v)=>{await p.click('#settings');await p.click('[data-opt="theme"][data-val="'+v+'"]');await p.click('#okay')}
const jobs={
  // The street pitches start in the Chuti look, the Workbench has only the painted one. Twice round, by day and by night.
  async round(){
    const p=await make({pitch:0});let full=null
    for(const [i,pitch] of [0,1,2,3,0,1,2,3,0].entries()){
      assert.equal(await play(p,pitch),pitch===3?'painted':'chuti','pitch '+pitch)
      await p.keyboard.press('a');await p.waitForTimeout(150);await p.click('#time');await p.waitForTimeout(250);await p.click('#time')
      const r=await p.evaluate(()=>{const v=checkGame.view,i=v.renderer.info;return {bodies:v.bodies.length,tris:i.render.triangles,textures:i.memory.textures,geometries:i.memory.geometries}})
      assert.equal(r.bodies,8);assert.ok(r.tris>5e4,'something is drawn: '+r.tris)
      // Every pitch stays in the memory once it is built. From then on nothing piles up.
      if(i===4)full=r;if(i===8)assert.ok(r.textures<=full.textures+4&&r.geometries<=full.geometries+12,JSON.stringify([full,r]))
      await home(p)
    }
    assert.deepEqual(p.errors,[]);await p.context().close();console.log('Every pitch in its look, twice round, passed.')
  },
  async change(){
    const p=await make({}),on=()=>p.evaluate(()=>document.body.classList.contains('chuti'));assert.equal(await on(),true)
    // The page changes as soon as the papers of the other look are painted, but a match that is started before that waits for them.
    const turned=look=>p.waitForFunction(v=>document.body.classList.contains('chuti')===v,look),papers=()=>p.evaluate(()=>/^url/.test(getComputedStyle(document.body).getPropertyValue('--c-slate').trim()))
    await pick(p,0);await turned(false);assert.equal(await play(p),'painted');await home(p)
    await p.reload();assert.equal(await on(),false,'the look is saved')
    // A slow phone: the papers come when this test lets them. Play is pressed before that.
    await p.evaluate(()=>{const G=HTMLCanvasElement.prototype,old=G.toBlob,held=new Promise(r=>{window.release=r});G.toBlob=function(f,...a){old.call(this,b=>held.then(()=>f(b)),...a)}})
    await pick(p,1);assert.equal(await on(),false);await p.click('#play');await p.waitForTimeout(500)
    assert.deepEqual([await on(),await p.evaluate(()=>[document.querySelector('#loading').hidden,!!window.checkGame?.game])],[false,[false,false]],'the match waits')
    await p.evaluate(()=>release());await ready(p);assert.equal(await p.evaluate(()=>checkGame.view.shows),'chuti','Play pressed at once');assert.equal(await on(),true);assert.equal(await papers(),true);await home(p);assert.deepEqual(p.errors,[]);await p.context().close()
    // Saved by hand or by another version.
    for(const theme of ['x',null,7]){const q=await make({theme});assert.equal(await q.evaluate(()=>JSON.parse(localStorage['goli-prefs-1']).theme),1);await q.context().close()}
    console.log('The switch in Settings passed.')
  },
  // A shader this device cannot build, or a picture that stays black: the match goes on in the painted look.
  async shader(){
    const p=await make({},()=>{const G=WebGL2RenderingContext.prototype,old=G.shaderSource;G.shaderSource=function(s,t){return old.call(this,s,t.includes('uMud, uFire')?t.replace('void main()','oops main()'):t)}})
    assert.equal(await play(p),'painted');assert.equal(await p.evaluate(()=>checkGame.game.phase),'ready');await p.context().close();console.log('A device that cannot build a shader passed.')
  },
  async black(){
    const p=await make({},()=>{if(localStorage.seen)return;const G=WebGL2RenderingContext.prototype,old=G.readPixels;G.readPixels=function(x,y,w,h,f,t,a){if(h!==1||w<5)return old.apply(this,arguments);localStorage.seen=1;a.fill(0)}})
    await p.click('#play');await p.waitForFunction(()=>localStorage['goli-painted']==='1');await p.waitForLoadState('load');assert.equal(await play(p),'painted');assert.equal(await p.evaluate(()=>localStorage['goli-plain']),undefined)
    assert.deepEqual(p.errors,[]);await p.context().close();console.log('A device with a black picture passed.')
  }
}
try{await Promise.all([jobs.round(),jobs.change(),jobs.shader().then(jobs.black)])}finally{await browser.close()}
