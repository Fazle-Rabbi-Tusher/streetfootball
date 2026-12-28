// Buttons answer at once and once only (press.mjs): the mouse, one finger, a second finger while the first one steers, a finger that scrolls,
// keys and scripts; the pressed look; the light that changes without delay; the sound, which starts without holding up the first press.
// Build its page first: node build.mjs --test --out=test-p.html.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const url=new URL('test-p.html',import.meta.url).href+'?scene=0'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--no-first-run']})
const base={pitch:2,level:1,minutes:3,wide:3,sound:0,learnt:{shoot:9,press:9,beat:9,tackle:9,pass:9},time:0,lang:'en'}
async function make(prefs={},phone=false,before){
  const ctx=await browser.newContext(phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1100,height:620}}),p=await ctx.newPage();p.setDefaultTimeout(30000);p.errors=[]
  p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/ReadPixels/.test(m.text()))p.errors.push(m.text().slice(0,300))})
  await p.addInitScript(v=>{localStorage['goli-prefs-1']??=JSON.stringify(v)},{...base,...prefs})
  if(before)await p.addInitScript(before);await p.goto(url);await p.waitForFunction(()=>window.checkGame&&!document.body.classList.contains('wait'));await p.waitForTimeout(400)
  const cdp=phone&&await ctx.newCDPSession(p)
  p.touch=(type,...at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at.map(([x,y,id],i)=>({x,y,id:id??i}))})
  return p
}
const done=async(p,text)=>{assert.deepEqual(p.errors,[]);await p.context().close();console.log(text)}
// The middle of a button, brought into view. The button there must be the one that was meant, and never its icon.
const middle=async(p,sel)=>{
  const r=await p.evaluate(s=>{const e=document.querySelector(s);if(e.closest('#dialog'))e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return {at:[x,y],hit:document.elementFromPoint(x,y)===e}},sel)
  assert.ok(r.hit,sel+' lies free');return r.at
}
const pref=(p,k)=>p.evaluate(k=>JSON.parse(localStorage['goli-prefs-1'])[k],k),page=p=>p.evaluate(()=>checkGame.dialog),look=(p,sel)=>p.evaluate(s=>{const c=getComputedStyle(document.querySelector(s));return c.transform+c.filter},sel)
const opt=(k,v)=>`[data-opt="${k}"][data-val="${v}"]`
const jobs={
  async mouse(){
    const p=await make(),down=async sel=>{const at=await middle(p,sel);await p.mouse.move(...at);await p.waitForTimeout(200);await p.mouse.down()}
    await down('#settings');assert.equal(await page(p),'settings','the menu opens while the button is still held')
    const focus=await p.evaluate(()=>document.activeElement.id),was=await p.evaluate(()=>localStorage['goli-prefs-1']);assert.equal(focus,'okay')
    await p.mouse.up();await p.waitForTimeout(80);assert.deepEqual([await page(p),await p.evaluate(()=>document.activeElement.id),await p.evaluate(()=>localStorage['goli-prefs-1'])],['settings',focus,was],'letting go presses nothing in the new menu and leaves the focus there')
    await down(opt('minutes',5));assert.equal(await pref(p,'minutes'),5);await p.mouse.up();await down(opt('minutes',1));assert.equal(await pref(p,'minutes'),1);await p.mouse.up()
    await down('#okay');assert.equal(await page(p),'');await p.mouse.up()
    // Switches: once for each press, wherever the button comes up again.
    for(const [sel,k] of [['#time','time'],['#sound','sound']])for(const n of [1,0,1,0]){
      await down(sel);assert.equal(await pref(p,k),n,sel+' while held');if(n)await p.mouse.move(500,300);await p.mouse.up();await p.waitForTimeout(40);assert.equal(await pref(p,k),n,sel+' after it')
    }
    const lang=()=>p.evaluate(()=>document.documentElement.lang);await down('#lang');assert.equal(await lang(),'bn');await p.mouse.up();assert.equal(await lang(),'bn');await down('#lang');await p.mouse.up();assert.equal(await lang(),'en')
    // The other mouse buttons press nothing. Keys and scripts press once.
    const at=await middle(p,'#time');await p.mouse.click(...at,{button:'right'});await p.mouse.click(...at,{button:'middle'});assert.equal(await pref(p,'time'),0,'the right button')
    await p.focus('#time');await p.keyboard.press('Enter');assert.equal(await pref(p,'time'),1,'Enter');await p.keyboard.press('Space');assert.equal(await pref(p,'time'),0,'Space');await p.evaluate(()=>document.querySelector('#time').click());assert.equal(await pref(p,'time'),1,'a script');await p.evaluate(()=>document.querySelector('#time').click())
    // Full screen waits for the browser's own click.
    await p.evaluate(()=>{const f=document.querySelector('#full');f.hidden=false;window.full=0;f.onclick=()=>window.full++});await down('#full');assert.equal(await p.evaluate(()=>window.full),0);await p.mouse.up();await p.waitForFunction(()=>window.full===1)
    // A pressed button gives way without a transition, also under the mouse.
    const free=await look(p,'#how');await p.evaluate(()=>{document.querySelector('#how').onclick=()=>{}});await p.mouse.move(...await middle(p,'#how'));await p.waitForTimeout(250);const over=await look(p,'#how');await p.mouse.down();const held=await look(p,'#how');assert.ok(held!==over&&held!==free,'the pressed look: '+[free,over,held]);await p.mouse.up()
    await done(p,'The mouse passed.')
  },
  async finger(){
    const p=await make({},true),state=()=>p.evaluate(()=>[document.querySelectorAll('.press').length,visualViewport.scale])
    // A round button opens its menu as soon as it is touched. Lifting the finger touches nothing there.
    let at=await middle(p,'#settings');await p.touch('touchStart',at);assert.equal(await page(p),'settings');await p.touch('touchEnd');await p.waitForTimeout(350);assert.equal(await page(p),'settings');assert.deepEqual(await state(),[0,1])
    // In a menu a button looks pressed at once and answers when the finger leaves it.
    at=await middle(p,opt('minutes',5));await p.touch('touchStart',at);assert.equal(await p.evaluate(()=>document.querySelector('.press')?.dataset.val),'5');assert.equal(await pref(p,'minutes'),3);await p.touch('touchEnd');assert.equal(await pref(p,'minutes'),5);assert.deepEqual(await state(),[0,1])
    // Two fast taps count twice and never zoom.
    for(const v of [1,5]){at=await middle(p,opt('minutes',v));await p.touch('touchStart',at);await p.touch('touchEnd');assert.equal(await pref(p,'minutes'),v)}
    for(let i=0;i<2;i++){await p.touch('touchStart',at);await p.touch('touchEnd')}await p.waitForTimeout(400);assert.deepEqual([await pref(p,'minutes'),...await state()],[5,0,1])
    // A finger that scrolls or slides away presses nothing.
    const top=()=>p.evaluate(()=>document.querySelector('#dialog').scrollTop);at=await middle(p,opt('level',2));const from=await top();await p.touch('touchStart',at)
    for(let i=1;i<=10;i++){await p.touch('touchMove',[at[0],at[1]-i*9]);await p.waitForTimeout(16)}
    await p.touch('touchEnd');await p.waitForTimeout(350);assert.ok(await top()>from+30,'the menu has been scrolled: '+[from,await top()]);assert.equal(await pref(p,'level'),1);assert.deepEqual(await state(),[0,1])
    at=await middle(p,opt('level',2));await p.touch('touchStart',at);for(let i=1;i<=6;i++){await p.touch('touchMove',[at[0]-i*8,at[1]]);await p.waitForTimeout(16)}await p.touch('touchEnd');await p.waitForTimeout(350);assert.equal(await pref(p,'level'),1,'slid away');assert.deepEqual(await state(),[0,1])
    at=await middle(p,'#okay');await p.touch('touchStart',at);await p.touch('touchEnd');assert.equal(await page(p),'')
    // The switches change their icon while the finger is on it. Once for each touch all the same.
    for(const [sel,k] of [['#time','time'],['#sound','sound']])for(const n of [1,0,1,0]){at=await middle(p,sel);await p.touch('touchStart',at);assert.equal(await pref(p,k),n,sel+' as soon as it is touched');await p.waitForTimeout(60);await p.touch('touchEnd');await p.waitForTimeout(n?380:20);assert.equal(await pref(p,k),n,sel+' after it')}
    // The menu that was open is gone before the finger leaves: a button that nobody sees is not pressed.
    at=await middle(p,'#how');await p.touch('touchStart',at);await p.touch('touchEnd');assert.equal(await page(p),'controls');at=await middle(p,'#close');await p.touch('touchStart',at);await p.evaluate(()=>{document.querySelector('#close').onclick=()=>{window.ghost=true};document.querySelector('#overlay').hidden=true});await p.touch('touchEnd');assert.equal(await p.evaluate(()=>window.ghost),undefined)
    await done(p,'One finger passed.')
  },
  // The left thumb steers and stays where it is while the right one uses the round buttons.
  async thumbs(){
    const p=await make({},true);await p.touch('touchStart',await middle(p,'#play'));assert.equal(await p.evaluate(()=>!!checkGame.game),false);await p.touch('touchEnd')
    await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden&&document.body.classList.contains('live'));await p.waitForTimeout(400)
    // Nobody takes the ball off him meanwhile.
    await p.evaluate(()=>{checkGame.game.nerve=[99,99]})
    const thumb=[150,260],pushed=[195,260],steers=()=>p.evaluate(()=>checkGame.input.x),time=await middle(p,'#time'),pause=await middle(p,'#pause')
    await p.touch('touchStart',thumb);await p.touch('touchMove',pushed);assert.ok(await steers()>.5,'steers: '+await steers())
    for(const n of [1,0,1]){
      await p.touch('touchStart',pushed,time);assert.equal(await pref(p,'time'),n,'the night button beside the thumb');assert.ok(await steers()>.5);await p.touch('touchEnd',[...time,1]);await p.waitForTimeout(40);assert.equal(await pref(p,'time'),n);assert.ok(await steers()>.5,'and the thumb goes on steering')
    }
    await p.touch('touchStart',pushed,pause);assert.equal(await page(p),'pause');await p.touch('touchEnd',[...pause,1]);await p.touch('touchEnd');await p.waitForTimeout(100);assert.equal(await page(p),'pause')
    await done(p,'Two thumbs passed.')
  },
  // Half of the night is there within a sixth of a second, all of it soon after. The same for the day, on every kind of pitch.
  async light(){
    const p=await make({pitch:0})
    for(const other of [null,3]){
      if(other!==null){await p.keyboard.press('Escape');await p.click('#homeBtn');await p.click(`[data-pitch="${other}"]`)}
      await p.click('#play');await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden);await p.evaluate(()=>{checkGame.manual=true;checkGame.step(1)})
      for(const night of [1,0]){
        const r=await p.evaluate(()=>{document.querySelector('#time').click();const v=checkGame.view,out=[];for(const n of [10,35]){checkGame.step(n);out.push(v.hour)}return out})
        assert.ok(Math.abs(r[0]-(1-night))>.5&&r[1]===night,`pitch ${other??'first'}, night ${night}: ${r}`)
      }
      await p.evaluate(()=>{checkGame.manual=false})
    }
    await done(p,'The light passed.')
  },
  // Starting the sound takes the browser a tenth of a second. That comes after the button has answered, and on a phone only once the finger has left.
  async sound(){
    // The test tool counts as a hand on the page. So the page is told by the events themselves whether somebody has touched it.
    const hands=()=>{let been=false;for(const type of ['mousedown','keydown','touchend'])addEventListener(type,e=>{been||=e.isTrusted},{capture:true});Object.defineProperty(navigator,'userActivation',{value:{get hasBeenActive(){return been}}})}
    const watch=()=>{for(const type of ['mousedown','touchstart'])addEventListener(type,()=>{window.t=[];for(const ms of [0,50,100])setTimeout(()=>t.push(!!checkGame.fx.ctx),ms)},{once:true})}
    const ready=async p=>{
      await p.waitForFunction(()=>checkGame.fx.ctx?.state==='running');await p.evaluate(()=>checkGame.fx.ready)
      assert.deepEqual(await p.evaluate(()=>{const f=checkGame.fx,d=f.applause.getChannelData(0);return [t,Object.values(f.takes).flat().length===Object.keys(f.clips).length,Object.keys(f.raw).length,f.noise.duration,d.some(v=>v)]}),[[false,false,false],true,0,3*48000/await p.evaluate(()=>checkGame.fx.ctx.sampleRate),true].map((v,i)=>i===3?+v.toFixed(4):v))
    }
    const q=await make({sound:1},false,hands);assert.equal(await q.evaluate(()=>!!checkGame.fx.ctx),false);await q.evaluate(watch);await q.click('#settings');assert.equal(await page(q),'settings');await ready(q);await done(q,'Sound with the mouse passed.')
    const p=await make({sound:1},true,hands);await p.evaluate(watch);const at=await middle(p,'#settings');await p.touch('touchStart',at);assert.equal(await page(p),'settings');await p.waitForTimeout(450);assert.equal(await p.evaluate(()=>!!checkGame.fx.ctx),false,'nothing while the first finger is still there');await p.touch('touchEnd');await ready(p);await done(p,'Sound with a finger passed.')
    // Switched on by the first touch of all.
    const o=await make({sound:0},true,hands),b=await middle(o,'#sound');await o.touch('touchStart',b);await o.waitForTimeout(80);await o.touch('touchEnd');await o.waitForFunction(()=>checkGame.fx.ctx?.state==='running');await done(o,'Sound switched on by the first touch passed.')
  }
}
const only=process.argv[2]
try{if(only)await jobs[only]();else{await Promise.all([jobs.mouse(),jobs.finger(),jobs.sound()]);await Promise.all([jobs.thumbs(),jobs.light()])}}finally{await browser.close()}
