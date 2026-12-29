// A goal that is shown once more, and the film of the best goals when the match is over: what stands there in both languages, a press that goes on, Escape, and then the
// page with the result. Build the page first: node build.mjs --test
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)));fs.mkdirSync('snapshots',{recursive:true})
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']}),errors=[],LONG={timeout:60000}
const ready=p=>p.waitForFunction(()=>checkGame.game&&checkGame.dialog===''&&document.querySelector('#loading').hidden,null,LONG)
async function make(lang,options={}){
  const ctx=await browser.newContext({viewport:{width:640,height:360},...options}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(lang+': '+e.message))
  await p.goto(new URL('test.html',import.meta.url).href+'?lang='+lang);await p.click('#play');await ready(p)
  // The clock stands still between the steps of the test, and every word that the display writes is noted, but not those that it only draws beforehand.
  await p.evaluate(()=>{checkGame.manual=true;checkGame.step(2);const H=checkGame.duelHud;while(H.todo?.length)H.warm();window.said=new Set();H.word=function(t,...a){said.add(t);return Object.getPrototypeOf(H).word.call(H,t,...a)}});return p
}
// With every picture: a replay goes on with the pictures, not with the match.
const step=(p,n)=>p.evaluate(n=>{checkGame.step(n)},n)
// A goal of his, from eight metres and struck in the green, up to the moment when the scene is over.
const goal=p=>p.evaluate(()=>{
  const g=checkGame.game,w=g.players[0];Object.assign(g,{phase:'play',duel:null,trick:null,pending:null,air:null,opening:false,truce:0,chain:0,rebounds:0});g.users[0]=w;said.clear()
  for(const q of g.players)if(!q.gk&&q!==w)Object.assign(q,{x:-12,z:q.i-3,stun:9});for(const k of [g.keeper(0),g.keeper(1)])Object.assign(k,{x:k.dir*-17.6,z:0,vx:0,vz:0,stun:0,dive:0,grab:0,bike:0,block:0,beaten:0})
  Object.assign(w,{x:10,z:1,vx:0,vz:0,fx:1,fz:0,angle:Math.PI/2,stun:0,wait:0,slide:0});Object.assign(g.b,{x:10.45,z:1,y:.137,vx:0,vy:0,vz:0,shot:false,last:w});g.owner=g.hit=w
  g.startDuel('shot',0,7);const u=g.duel
  for(let i=0;i<900&&g.duel===u;i++){if(u.err[0]===null&&u.t>=u.beat[0]-.004)g.press(0);checkGame.step(u.t>.9&&!u.sure?1:3,undefined,false)}
  return [u.out,g.phase,checkGame.view.reel.goals.length]
})
const state=p=>p.evaluate(()=>({phase:checkGame.game.phase,replay:checkGame.view.replay.on,film:checkGame.view.reel.on,at:checkGame.view.reel.at,n:checkGame.view.reel.goals.length,dialog:checkGame.dialog,said:[...said]}))
// The time is up, with the ball in the middle.
const over=(p,...points)=>p.evaluate(points=>{const g=checkGame.game;said.clear();Object.assign(g,{phase:'play',duel:null,owner:null,points,time:.02});Object.assign(g.b,{x:0,z:3,y:.137,vx:0,vy:0,vz:0,shot:false});checkGame.step(4,undefined,false)},points)
const wait=async(p,what,most=400)=>{for(let i=0;i<most/10;i++){const s=await state(p);if(what(s))return s;await step(p,10)}assert.fail('it never came: '+what+' '+JSON.stringify(await state(p)))}
async function computer(){
  const p=await make('en')
  // Nobody has scored: the page with the result comes at once.
  await over(p,0,1);let s=await wait(p,s=>s.dialog==='end',60);assert.ok(!s.film&&!s.said.includes('Best goals'));await p.click('#again');await ready(p)
  // A perfect goal is shown once more. A press ends that, and another one the celebration.
  assert.deepEqual(await goal(p),['goal','goal',1]);s=await wait(p,s=>s.replay);await step(p,30);assert.ok((await state(p)).said.includes('Replay'));await p.screenshot({path:'snapshots/replay.jpg',type:'jpeg',quality:86})
  await p.keyboard.press('a');await step(p,3);s=await state(p);assert.ok(!s.replay&&s.phase==='goal','a press ends the replay');await step(p,30);await p.keyboard.press('1');await step(p,60);assert.equal((await state(p)).phase,'goal');await p.keyboard.press('a');await step(p,20);assert.equal((await state(p)).phase,'ready','a press ends the celebration')
  // Four goals, and the film shows three. The finest is the last of them.
  for(const n of [2,3,3])assert.deepEqual(await goal(p),['goal','goal',n]);const worth=await p.evaluate(()=>checkGame.view.reel.goals.map(g=>g.worth));assert.deepEqual(worth,[...worth].sort((a,b)=>a-b))
  await over(p,4,1);s=await state(p);assert.ok(s.film&&s.at===0&&s.dialog==='');await step(p,40);s=await state(p);assert.ok(s.said.includes('Best goals')&&s.said.some(t=>/^1\/3  \S/.test(t)),'its first words: '+s.said);await p.screenshot({path:'snapshots/best-goals.jpg',type:'jpeg',quality:86})
  await p.keyboard.press('a');await step(p,2);assert.equal((await state(p)).at,1,'a key goes on');await step(p,40);await p.mouse.click(300,200);await step(p,2);assert.equal((await state(p)).at,2,'a click goes on')
  s=await wait(p,s=>!s.film,300);assert.ok(s.said.some(t=>/^3\/3  \S/.test(t)));await wait(p,s=>s.dialog==='end',60);assert.ok(await p.isVisible('#again'))
  // Escape ends the film, and does not pause anything.
  await p.click('#again');await ready(p);assert.equal((await state(p)).n,0,'a new match has no goals');await goal(p);await over(p,1,0);await step(p,20);assert.ok((await state(p)).film);await p.keyboard.press('Escape');s=await state(p);assert.ok(!s.film&&s.dialog==='');await wait(p,s=>s.dialog==='end',60)
}
async function phone(){
  const p=await make('bn',{viewport:{width:740,height:340},hasTouch:true,isMobile:true});await goal(p);await wait(p,s=>s.replay);await step(p,30);assert.ok((await state(p)).said.includes('রিপ্লে'));await p.touchscreen.tap(400,120);await step(p,3);assert.ok(!(await state(p)).replay,'a tap ends the replay')
  await goal(p);await over(p,2,0);await step(p,40);let s=await state(p);assert.ok(s.film&&s.said.includes('সেরা গোল')&&s.said.some(t=>/^১\/২  \S/.test(t)),'in Bangla: '+s.said);await p.screenshot({path:'snapshots/best-goals-bn.jpg',type:'jpeg',quality:86})
  await p.touchscreen.tap(400,120);await step(p,40);assert.equal((await state(p)).at,1,'a tap goes on');await p.touchscreen.tap(400,120);await wait(p,s=>s.dialog==='end',90)
}
// Whoever has asked for less motion gets neither.
async function calm(){const p=await make('en',{reducedMotion:'reduce'});assert.equal((await goal(p))[0],'goal');await step(p,60);assert.ok(!(await state(p)).replay);await over(p,1,0);const s=await wait(p,s=>s.dialog==='end',60);assert.ok(!s.said.includes('Best goals')&&!s.said.includes('Replay'))}
try{
  await Promise.all([computer(),phone(),calm()])
  assert.deepEqual(errors,[]);console.log('A goal once more and the film of the best goals: words in both languages, keys, clicks, taps, Escape and the result passed.')
}finally{await browser.close()}
