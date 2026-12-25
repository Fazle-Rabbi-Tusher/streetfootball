// The two looks of the game: which pitch shows which, the switch between them in Settings, going from pitch to pitch without filling
// the memory, what happens on a device that cannot draw the Chuti look, and the graphics setting.
// Build its page first: node build.mjs --test --out=test-e.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=new URL('test-e.html',import.meta.url).href
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const base={pitch:2,level:1,minutes:3,wide:3,cam:1,sound:0,taught:2}
async function make(prefs,before){
  const ctx=await browser.newContext({viewport:{width:960,height:540}}),p=await ctx.newPage();p.setDefaultTimeout(60000);p.errors=[]
  p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&/THREE|shader|GL_|WebGL/.test(m.text())&&!/ReadPixels/.test(m.text()))p.errors.push(m.text().slice(0,300))})
  await p.addInitScript(v=>{localStorage['goli-prefs-1']??=JSON.stringify(v)},{...base,...prefs});if(before)await p.addInitScript(before)
  await p.goto(url+'?lang=en');return p
}
const ready=p=>p.waitForFunction(()=>window.checkGame?.game&&document.querySelector('#loading').hidden,null,{polling:50})
const play=async(p,pitch)=>{if(pitch!==undefined)await p.click('[data-pitch="'+pitch+'"]');await p.click('#play');await ready(p);return p.evaluate(()=>checkGame.view.shows)}
const home=async p=>{await p.keyboard.press('Escape');await p.click('#homeBtn')},pick=async(p,v)=>{await p.click('#settings');await p.click('[data-opt="theme"][data-val="'+v+'"]');await p.click('#okay')}
// Every shader is built before the match begins, also those of the shadows, the footprints and the mirror in the river. One that comes later makes
// the picture stand still. And no shader is given whole numbers where it reads decimal ones: Windows would build it anew at its first use.
const early=async(p,where)=>assert.deepEqual(await p.evaluate(()=>{
  const {view:v,game:g}=checkGame,list=v.renderer.info.programs,old=new Set(list),whole=new Set();checkGame.manual=true;g.action('pass',{x:0,z:1});checkGame.step(200);v.setNight(!v.dark);checkGame.step(20);v.setNight(!v.dark);checkGame.manual=false
  v.stage.scene.traverse(o=>{for(const [k,a] of Object.entries(o.geometry?.attributes||{})){const l=a.array||a.data.array;if(!(l instanceof Float32Array)&&!a.normalized)whole.add(k)}})
  return {late:list.filter(q=>!old.has(q)).map(q=>q.type+' '+q.name),whole:[...whole]}
}),{late:[],whole:[]},where)
const jobs={
  // The street pitches start in the Chuti look, the Workbench has only the painted one. Twice round, by day and by night.
  async round(){
    const p=await make({pitch:0});let full=null
    for(const [i,pitch] of [0,1,2,3,0,1,2,3,0].entries()){
      assert.equal(await play(p,pitch),pitch===3?'painted':'chuti','pitch '+pitch);if(i<4)await early(p,'pitch '+pitch)
      await p.keyboard.press('a');await p.waitForTimeout(150);await p.click('#time');await p.waitForTimeout(250);await p.click('#time')
      const r=await p.evaluate(()=>{const v=checkGame.view,i=v.renderer.info;return {bodies:v.bodies.length,tris:i.render.triangles,textures:i.memory.textures,geometries:i.memory.geometries}})
      assert.equal(r.bodies,8);assert.ok(r.tris>5e4,'something is drawn: '+r.tris)
      // Every pitch stays in the memory once it is built. From then on nothing piles up.
      if(i===4)full=r;if(i===8)assert.ok(r.textures<=full.textures+4&&r.geometries<=full.geometries+12,JSON.stringify([full,r]))
      await home(p)
    }
    assert.deepEqual(p.errors,[]);await p.context().close();console.log('Every pitch in its look, twice round, passed.')
  },
  async painted(){
    const p=await make({theme:0});for(const pitch of [0,1,2]){assert.equal(await play(p,pitch),'painted');await early(p,'painted '+pitch);await home(p)}
    assert.deepEqual(p.errors,[]);await p.context().close();console.log('The street pitches in the painted look passed.')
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
  // Graphics: what the player chooses is drawn at once and stays, however slow the device is. Auto goes down by itself.
  async graphics(){
    for(const theme of [1,0]){
      const p=await make({theme}),least=theme?'mini':'low',choose=async n=>{await p.keyboard.press('Escape');await p.click('[data-opt="gfx"][data-val="'+n+'"]');await p.click('#okay')}
      const now=()=>p.evaluate(()=>{const v=checkGame.view;return [['high','mid','low','mini'][v.level],v.stage.grade.shadow,JSON.parse(localStorage['goli-prefs-1']).gfx]}),level=async()=>(await now())[0]
      // A graphics chip that is slower the more points it has to draw, and always too slow.
      const slow=()=>p.evaluate(()=>{const v=checkGame.view;for(let i=0;i<900;i++)v.adapt(.06+.16*v.stage.pace.scale**2)})
      await play(p);assert.equal(await p.evaluate(()=>{checkGame.manual=true;return JSON.parse(localStorage['goli-prefs-1']).gfx}),0,'Auto to begin with')
      for(const [n,...want] of [[1,'low',1024],[2,'mid',2048],[3,'high',3072],[2,'mid',2048]]){await choose(n);assert.deepEqual(await now(),[...want,n]);await p.evaluate(()=>checkGame.step(2))}
      await slow();assert.equal(await level(),'mid','a chosen picture stays');await choose(3);await slow();assert.equal(await level(),'high')
      await choose(1);await slow();assert.equal(await level(),least,'only Low gives way');await choose(0);await slow();assert.equal(await level(),least,'Auto gives way')
      await choose(3);assert.equal(await level(),'high');await choose(0);assert.equal(await level(),least,'and remembers how far it had to go');await p.evaluate(()=>checkGame.step(2))
      // Behind the pause menu nothing moves, but there is a picture: after another level, and when the phone has been turned.
      const drawn=()=>p.evaluate(()=>checkGame.view.renderer.info.render.frame),more=async(f,what)=>{const a=await drawn();await f();await p.waitForFunction(n=>checkGame.view.renderer.info.render.frame>n,a,{timeout:5000,polling:20}).catch(()=>assert.fail(what))}
      await p.keyboard.press('Escape');await more(()=>p.click('[data-opt="gfx"][data-val="1"]'),'another level');await more(()=>p.setViewportSize({width:540,height:900}),'turned');await p.setViewportSize({width:960,height:540});await p.click('#okay')
      // It is there from the first picture of the next visit.
      await choose(2);await p.reload();await p.click('#settings');assert.match(await p.getAttribute('[data-opt=gfx][data-val="2"]','class'),/on/);await p.click('#okay');await play(p);assert.equal(await level(),'mid')
      assert.deepEqual(p.errors,[]);await p.context().close()
    }
    const q=await make({gfx:'x'});await q.click('#settings');assert.match(await q.getAttribute('[data-opt=gfx][data-val="0"]','class'),/on/);await q.context().close();console.log('The graphics setting passed.')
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
  },
  // Another window is in front while a match loads, and the shaders take their time. The page goes on answering until they are there.
  async hidden(){
    const p=await make({},()=>{
      window.from=window.turns=0;Object.defineProperty(document,'hidden',{get:()=>true});setInterval(()=>{if(from&&performance.now()<from+1200)turns++},20)
      const G=WebGL2RenderingContext.prototype,old=G.getProgramParameter,DONE=0x91B1;G.getProgramParameter=function(q,n){if(n!==DONE)return old.call(this,q,n);window.from||=performance.now();return performance.now()>from+1200&&old.call(this,q,n)}
    })
    await play(p);const [asked,turns]=await p.evaluate(()=>[from>0,turns]);assert.ok(!asked||turns>5,turns+' turns');assert.deepEqual(p.errors,[]);await p.context().close();console.log('A window that nobody sees passed'+(asked?'.':', but this graphics driver never says when a shader is ready.'))
  },
  // The painted look has no other to go to. Without one shader the rest is drawn all the same.
  async missing(){
    const p=await make({theme:0},()=>{const G=WebGL2RenderingContext.prototype,old=G.shaderSource;G.shaderSource=function(s,t){window.broken||=t.includes('uniform float turn;void main()');return old.call(this,s,t.replace('uniform float turn;void main()','uniform float turn;oops main()'))}})
    assert.equal(await play(p),'painted');assert.deepEqual(await p.evaluate(()=>[broken,checkGame.game.phase]),[true,'ready']);await early(p,'one shader is missing');await p.context().close();console.log('A painted look without one shader passed.')
  }
}
try{await Promise.all([jobs.round(),jobs.change().then(jobs.shader).then(jobs.black).then(jobs.hidden).then(jobs.missing),jobs.painted().then(jobs.graphics)])}finally{await browser.close()}
