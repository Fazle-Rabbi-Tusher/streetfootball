// The controls of a duel: keys, mouse, taps, a gamepad, buttons that were already held, an online guest and the setting.
// Build the page first: node build.mjs --test --out=test-ui.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const url=new URL('test-ui.html',import.meta.url).href+'?lang=en',errors=[]
async function make(options={}){
  const ctx=await browser.newContext({viewport:{width:960,height:540},...options}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url);await p.click('#play');await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
  // The clock stands still between the steps of the test.
  await p.evaluate(()=>{checkGame.manual=true;checkGame.step(4);checkGame.game.phase='play'});return p
}
// A duel just begun, run up to second `to` on its own clock. The computer does not press.
const duel=(p,to=1.05,kind='tackle',a=0,d=4)=>p.evaluate(([to,kind,a,d])=>{
  const g=checkGame.game;g.phase='play';g.duel=null;g.startDuel(kind,a,d);while(g.duel.t<to-.004)checkGame.step(1,undefined,false);window.before=[g.stats[0].passes,g.stats[0].shots,g.ch[0].on]
},[to,kind,a,d])
const err=(p,i=0)=>p.evaluate(i=>checkGame.game.duel.err[i],i)
const hit=async(p,what,i=0)=>{const e=await err(p,i);assert.ok(e!==null&&Math.abs(e)<.03,what+' counts as the press: '+e);assert.deepEqual(await p.evaluate(()=>[checkGame.game.stats[0].passes,checkGame.game.stats[0].shots,checkGame.game.ch[0].on]),await p.evaluate(()=>before),what+' does nothing else')}
// The person at the keyboard, 0, and an opponent, 3: one of them has the ball at x, the others are out of the game. One picture of it.
const put=(p,mine,x=0)=>p.evaluate(([mine,x])=>{
  const g=checkGame.game,a=g.players[0],o=g.players[3],w=mine?a:o;Object.assign(g,{phase:'play',duel:null,pending:null,duelled:-99,truce:0,user:a});g.ch[0].on=false
  for(const q of g.players)if(!q.gk&&q!==a)Object.assign(q,{x:-12,z:q.i-3,stun:99});Object.assign(a,{x,z:1,vx:0,vz:0,fx:1,fz:0,stun:0,wait:0,slide:0,safe:0,burst:0});if(!mine)Object.assign(o,{x:x+1.3,z:1,vx:0,vz:0,stun:0,safe:0})
  g.owner=g.hit=w;Object.assign(g.b,{x:w.x+(mine?.45:-.45),z:1,y:.137,vx:0,vy:0,vz:0,shot:false});checkGame.step(1)
},[mine,x])
const shown=(p,id)=>p.evaluate(id=>{const e=document.querySelector(id),s=getComputedStyle(e);return !e.hidden&&s.display!=='none'?e.textContent:null},id)
try{
  let p=await make()
  assert.equal(await p.evaluate(()=>checkGame.game.duels),true,'duels are on')
  for(const key of ['a','s','d','q','w','e','f','Space','Enter']){await duel(p);await p.keyboard.press(key);await hit(p,key)}
  assert.ok(await p.evaluate(()=>document.body.classList.contains('dueling')&&!document.querySelector('#duel').hidden));await p.screenshot({path:'snapshots/duel-key.jpg',type:'jpeg',quality:82})
  // Running on, and the camera key, are not presses.
  for(const key of ['ArrowRight','Shift','c','b']){await duel(p);await p.keyboard.press(key);assert.equal(await err(p),null,key+' is no press')}
  // One press only: the second changes nothing.
  await duel(p,.95);await p.keyboard.press('a');const once=await err(p);await p.evaluate(()=>checkGame.step(6));await p.keyboard.press('a');assert.equal(await err(p),once)
  // Long before the ball gets to the green nothing counts, and it costs nothing.
  await duel(p,.2);await p.keyboard.press('a');assert.equal(await err(p),null)
  // A key that was down before the duel does not press, and letting it go does not kick.
  await p.evaluate(()=>{const g=checkGame.game;g.duel=null;g.phase='play';checkGame.step(60)})
  await p.keyboard.down('s');await duel(p);await p.keyboard.down('s');assert.equal(await err(p),null,'a held key');const shots=await p.evaluate(()=>checkGame.game.stats[0].shots)
  await p.keyboard.up('s');assert.equal(await err(p),null);assert.equal(await p.evaluate(()=>checkGame.game.stats[0].shots),shots);await p.keyboard.press('s');await hit(p,'the same key pressed again')
  // The mouse, anywhere, also where the pause button is.
  for(const [x,y] of [[480,270],[20,20],[930,30],[700,520]]){await duel(p);await p.mouse.click(x,y);await hit(p,'a click at '+x+','+y);assert.equal(await p.evaluate(()=>checkGame.dialog),'')}
  await duel(p);await p.mouse.click(400,200,{button:'right'});assert.equal(await err(p),null)
  // As the goalkeeper: his bar lies still until the shot is on its way. Then it is his turn.
  await duel(p,1,'shot',3,6);await p.keyboard.press('a');assert.equal(await err(p,1),null,'not his turn yet');assert.deepEqual(await p.evaluate(()=>{const H=checkGame.duelHud;return [!!H.line,H.heard]}),[true,false],'his bar waits');await p.evaluate(()=>{const u=checkGame.game.duel;while(u.t<u.beat[1]-.004)checkGame.step(1,undefined,false)});await p.keyboard.press('a');await hit(p,'the save',1)
  // He is told how his own press was, what came of it, and which move of his it was. Nothing at all of the other one's timing.
  const said=(p,mine,luck,kind='tackle',a=0,d=4)=>p.evaluate(([mine,luck,kind,a,d])=>{
    const H=checkGame.duelHud,g=checkGame.game,said=new Set(),real=Math.random,me=a?1:0,before=JSON.parse(localStorage['goli-prefs-1']||'{}').moves||[];g.phase='play';g.duel=null;checkGame.step(80);g.form=[0,0]
    H.word=function(t,...a){said.add(t);return Object.getPrototypeOf(H).word.call(H,t,...a)};g.phase='play';Math.random=()=>.5;g.startDuel(kind,a,d);const u=g.duel;Math.random=()=>luck?0:.999;let bars=0
    for(let i=0;i<900&&g.duel===u;i++){if(mine!==null&&u.err[me]===null&&u.t>=u.beat[me]+mine*u.size[me]-.004&&(!me||kind!=='shot'||u.struck))g.press(0);checkGame.step(1);bars=Math.max(bars,+!!H.line)}
    delete H.word;Math.random=real;const {SKILLS,SHOTS,SAVES}=checkGame.skills,s=kind!=='shot'?SKILLS.get(u.move):me?SAVES.get(u.save):SHOTS.get(u.style);return {said:[...said].filter(t=>!/^[\d/]+$/.test(t)&&t!=='New!').sort(),fresh:said.has('New!'),bars,move:s&&s.name[0],stars:s&&s.stars,id:s&&s.id,before,after:JSON.parse(localStorage['goli-prefs-1']).moves||[],size:u.size[me]}
  },[mine,luck,kind,a,d])
  for(const [mine,luck,want,named] of [[.1,false,['Good!','Skipped past!'],true],[0,false,['Full energy and a speed boost!','Perfect!','Skipped past!'],true],[-.19,false,['Too early!','Lost the ball!'],false],[.19,false,['Too late!','Lost the ball!'],false],[.19,true,['Too late!','Skipped past!','Lucky!'],true],[null,false,['Lost the ball!','Missed!'],false]]){
    const r=await said(p,mine,luck);assert.deepEqual(r.said,[...want,...named?[r.move]:[]].sort(),'his own timing only: '+mine);assert.equal(r.bars,1)
    if(named){assert.ok(r.after.includes(r.id)&&r.fresh===!r.before.includes(r.id),'the move is kept');assert.ok(mine===0?r.stars>3:mine===.1?r.stars>1:r.stars===1,r.move+' '+r.stars)}else assert.deepEqual(r.after,r.before)
  }
  for(const [mine,want,who] of [[0,['Perfect!','Won the ball!','Full energy and a speed boost!'],[4,0]],[null,['Missed!','Got past you!'],[4,0]]]){const r=await said(p,mine,false,'tackle',...who);assert.deepEqual(r.said,[...want,...mine===0?[r.move]:[]].sort(),'as the one who goes in: '+mine)}
  // A shot and a save of his have names too, when they were worth one.
  for(const [who,mine,luck,want,named] of [[[0,7],0,false,['Full energy for your team!','Goal!','Perfect!'],true],[[0,7],.19,false,['Saved!','Too late!'],false],[[0,7],.19,true,['Goal!','Lucky!','Too late!'],true],[[3,6],0,false,['Full energy for your team!','Perfect!','Saved!'],true],[[3,6],null,false,['Goal!','Missed!'],false]]){
    const r=await said(p,mine,luck,'shot',...who);assert.deepEqual(r.said,[...want,...named?[r.move]:[]].sort(),'a shot: '+[who,mine,luck]);assert.equal(r.bars,1)
    if(named)assert.ok(r.after.includes(r.id)&&r.fresh===!r.before.includes(r.id),'it is kept: '+r.move);else assert.deepEqual(r.after,r.before)
  }
  // ---- Signs in play. When a press would start a scene his display says so; soon after it is over the sign goes.
  await p.evaluate(()=>{checkGame.game.duel=null;checkGame.step(60)});await put(p,false);assert.equal(await shown(p,'#chanceWord'),'Tackle!');assert.equal(await shown(p,'#chanceKey'),'S')
  await put(p,true,10.2);await p.waitForTimeout(300);await put(p,true,10.2);assert.equal(await shown(p,'#chanceWord'),'Shoot!');await put(p,true,-3);await p.waitForTimeout(300);await put(p,true,-3);assert.equal(await shown(p,'#chance'),null,'too far away')
  // A held shot let go too soon stays on the bar for a moment, with the word for it; one in the green does not.
  const let0=async(p,at)=>{await put(p,true,-3);await p.keyboard.down('s');await p.evaluate(at=>{const c=checkGame.game.ch[0];while(c.v<(at||c.lo+.02))checkGame.step(1)},at);await p.keyboard.up('s');await p.evaluate(()=>checkGame.step(1));return p.evaluate(()=>{const e=document.querySelector('#power');return [!e.hidden,e.classList.contains('kept'),document.querySelector('#powerWord').textContent]})}
  assert.deepEqual(await let0(p,.3),[true,true,'Early!']);assert.deepEqual(await let0(p,.95),[true,true,'Late!']);await p.waitForTimeout(800);assert.equal((await let0(p,0))[0],false,'a perfect one')
  // Faster for a while: his bar shows it.
  await put(p,true,-3);assert.equal(await p.evaluate(()=>{checkGame.game.players[0].burst=2;checkGame.step(1);return document.querySelector('#marker').className}),'fast');await put(p,true,-3);assert.equal(await p.evaluate(()=>document.querySelector('#marker').className),'')
  // Escape still pauses; the duel waits.
  await duel(p,.8);await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>checkGame.dialog),'pause');await p.keyboard.press('Enter');assert.equal(await err(p),null,'a key in the menu is no press')
  if(await p.evaluate(()=>checkGame.dialog))await p.keyboard.press('Escape')
  // Afterwards everything is as before: the buttons at once, the bars go a moment later.
  assert.equal(await p.evaluate(()=>{const g=checkGame.game;for(let i=0;i<400&&g.duel;i++)checkGame.step(1);return document.body.classList.contains('dueling')}),false)
  assert.ok(await p.evaluate(()=>{checkGame.step(60);return document.querySelector('#duel').hidden}))
  // ---- Gamepad
  await p.evaluate(()=>{const pad=window.pad={connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});dispatchEvent(new Event('gamepadconnected'))})
  const button=async(n,on)=>{await p.evaluate(([n,on])=>{pad.buttons[n].pressed=on},[n,on]);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
  for(const n of [0,1,2,3]){await duel(p);await button(n,true);await hit(p,'gamepad button '+n);await button(n,false)}
  await p.evaluate(()=>{checkGame.game.duel=null});await button(1,true);await duel(p);await button(2,false);assert.equal(await err(p),null,'a held gamepad button');await button(1,false);assert.equal(await err(p),null)
  // ---- An online guest: his error is measured here and sent once. The host takes it.
  const sent=await p.evaluate(()=>{const g=checkGame.game,out=[];checkGame.net.send=m=>out.push(m);window.sent=out;g.mirror=true;g.side=1;g.users=[g.players[0],g.players[4]];g.duel=null;g.startDuel('tackle',0,4);g.duel.t=1.12;return g.duel.human});assert.deepEqual(sent,[true,true])
  await p.keyboard.press('a');await p.keyboard.press('a');const list=await p.evaluate(()=>window.sent.filter(m=>m.a==='press'));assert.equal(list.length,1,'sent once');assert.ok(list[0].t==='a'&&Math.abs(list[0].v-.07)<.002,JSON.stringify(list));assert.ok(Math.abs(await err(p,1)-.07)<.002,'marked on his own screen');assert.equal(await err(p,0),null)
  assert.equal((await p.evaluate(()=>window.sent.length)),1,'and nothing else')
  await p.evaluate(()=>{const g=checkGame.game;g.mirror=false;g.versus=true;g.side=0;checkGame.net.role='host';g.duel=null;g.startDuel('tackle',0,4);g.duel.t=1.2;checkGame.net.on('a',{t:'a',a:'press',v:-.02,d:g.duel.id+1})})
  assert.equal(await err(p,1),null,'a press for another duel does not count');await p.evaluate(()=>checkGame.net.on('a',{t:'a',a:'press',v:-.04,d:checkGame.game.duel.id}))
  assert.ok(Math.abs(await err(p,1)+.04)<.001,'the host takes the number of the guest');await p.evaluate(()=>checkGame.net.on('a',{t:'a',a:'press',v:'x'}));await p.context().close()
  // ---- A phone: a tap anywhere, also on top of a button or on the side of the stick.
  p=await make({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  const places=await p.evaluate(()=>['[data-key=shoot]','[data-key=pass]','#pause','#zone'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [s,r.x+r.width/2,r.y+r.height/2]}))
  for(const [s,x,y] of [...places,['the middle',422,195],['a corner',3,386]]){await duel(p);await p.touchscreen.tap(x,y);await hit(p,'a tap on '+s);assert.equal(await p.evaluate(()=>checkGame.dialog),'')}
  await p.screenshot({path:'snapshots/duel-tap.jpg',type:'jpeg',quality:82})
  await p.evaluate(()=>{checkGame.game.duel=null;checkGame.step(60)});await put(p,false);assert.equal(await shown(p,'#chanceWord'),'Tackle!');assert.equal(await shown(p,'#chanceKey'),null,'no key on a phone');await p.screenshot({path:'snapshots/chance-tap.jpg',type:'jpeg',quality:82})
  // A finger that already holds a button does not press.
  await p.evaluate(()=>{for(let i=0;i<400&&(checkGame.game.duel||document.body.classList.contains('dueling'));i++)checkGame.step(1)});await p.waitForTimeout(250)
  const cdp=await p.context().newCDPSession(p),[,x,y]=places[0];await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await duel(p);assert.equal(await err(p),null,'a held button')
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await err(p),null);await p.touchscreen.tap(x,y);await hit(p,'a new tap');await p.context().close()
  // ---- The setting: off, and kept.
  const ctx=await browser.newContext(),q=await ctx.newPage();q.on('pageerror',e=>errors.push(e.message));await q.goto(url);await q.click('#settings');assert.match(await q.getAttribute('[data-opt=duels][data-val="1"]','class'),/on/);await q.click('[data-opt=duels][data-val="0"]');await q.click('#close')
  await q.click('#play');await q.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000});assert.equal(await q.evaluate(()=>checkGame.game.duels),false)
  // The lesson: with his first four bars, which are easy ones, also for those who know an older display.
  await q.goto(url);await q.evaluate(()=>{localStorage['goli-prefs-1']=JSON.stringify({sound:0,taught:1})});await q.reload();await q.click('#play');await q.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
  for(const want of [[true,true,6,2],[true,true,7,1.6],[true,true,8,1.6],[true,true,9,1.6],[false,false,9,0],[false,false,9,0]]){
    const [lesson,easy,taught,size]=await q.evaluate(()=>{checkGame.manual=true;const g=checkGame.game,H=checkGame.duelHud;g.phase='play';g.duel=null;g.form=[0,0];g.startDuel('tackle',0,4);checkGame.step(4);return [H.lesson,H.easy,JSON.parse(localStorage['goli-prefs-1']).taught,g.duel.size[0]]})
    assert.deepEqual([lesson,easy,taught],want.slice(0,3));assert.ok(want[3]?size>=want[3]:size<1.4,'a long green at first '+size)
  }
  // The very first ball of all waits in the middle of the green for as long as he likes. A press before that does not count, so nobody fails the first one.
  const fresh=await browser.newContext(),f=await fresh.newPage();f.on('pageerror',e=>errors.push(e.message));await f.addInitScript(()=>{Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false});localStorage['goli-prefs-1']=JSON.stringify({sound:0})})
  await f.goto(url);await f.click('#play');await f.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
  await f.evaluate(()=>{const g=checkGame.game;g.phase='play';g.startDuel('tackle',0,4)});await f.waitForFunction(()=>checkGame.duelHud.line,null,{timeout:20000});await f.keyboard.press('a');assert.equal(await err(f),null,'too soon does not count')
  const at=()=>f.evaluate(()=>checkGame.game.duel?.t);await f.waitForFunction(()=>checkGame.game.duel.t>checkGame.game.duel.beat[0]-.02,null,{timeout:20000});await f.waitForTimeout(150);const stood=await at();await f.waitForTimeout(700);assert.equal(await at(),stood,'it waits');assert.equal(await err(f),null)
  await f.keyboard.press('a');assert.ok(Math.abs(await err(f))<.03,'and there it counts');await f.waitForFunction(()=>checkGame.game.duel?.done>=0,null,{timeout:9000});assert.deepEqual(await f.evaluate(()=>[checkGame.game.duel.win,checkGame.game.duel.grade[0]]),[0,'perfect']);await fresh.close()
  assert.deepEqual(errors,[])
  console.log('Duels: keys, mouse, taps, gamepad, held buttons, the guest\'s message, the signs in play, the lesson and the setting passed.')
}finally{await browser.close()}
