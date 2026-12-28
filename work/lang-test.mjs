// The language switch, and every screen in Bangla: no English left, Bengali digits, nothing cut off.
// Build the page first: node build.mjs --test --out=test-c.html
// It is long. In parts: node lang-test.mjs switch|pc|land|small|port|narrow|rest
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {CAST} from './cast.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('snapshots',{recursive:true})
const runs=part=>!process.argv[2]||process.argv[2]===part
const PORT=8793,url=new URL('test-c.html',import.meta.url).href,errors=[]
// Only for the part that needs it, so that the parts can run side by side.
const server=runs('rest')?spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT},stdio:'ignore'}):null
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const FACEBOOK=IPHONE.replace(/Version.*/,'Mobile/15E148 [FBAN/FBIOS;FBAV/465.0.0.38.103]')
const shown=p=>p.waitForSelector('#boot',{state:'detached'})
async function make(w,h,{touch=false,query='?lang=bn',...more}={}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,...more}),p=await ctx.newPage()
  p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)})
  await p.goto(url+query);await shown(p);await p.waitForTimeout(150)
  return p
}
const shot=(p,name)=>p.screenshot({path:'snapshots/lang-'+name+'.jpg',type:'jpeg',quality:88})
const ready=p=>p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000})
const press=(p,sel)=>p.evaluate(s=>document.querySelector(s).click(),sel)
const checked=[]
// Reads every visible text and looks at the box around it.
async function check(p,name){
  // A page that is still being laid down and a word that is still flying in are not measured yet.
  await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.target.closest('#overlay,#announce,#feat')&&!a.effect.pseudoElement&&a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))))
  const bad=await p.evaluate(()=>{
    const out=[],seen=new Set(),W=innerWidth,H=innerHeight
    // Allowed in Latin: key names, the button that names the other language, the link to copy, a room code.
    const free='kbd,.key,#lang,#langHere,[data-lang=en],#installUrl,script,style'
    const keys=/(?<![A-Za-z0-9])(?:[A-Z]|[1-5]|RT|LT|RB|LB|Esc|Space|Shift|Start)(?![A-Za-z0-9])/g
    const read=(text,where)=>{
      const hint=where.closest('#chance,#keeperHint,strong')||where.closest('.control')
      let s=text;if(hint)s=s.replace(keys,'')
      if(where.closest('#netStatus'))s=s.replace(/(কোড: )[A-Z]{4}/,'$1')
      if(/[A-Za-z]/.test(s))out.push('Latin: '+text.trim())
      if(/[0-9]/.test(s))out.push('digits: '+text.trim())
    }
    const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
    while(walk.nextNode()){
      const n=walk.currentNode,el=n.parentElement
      if(!n.data.trim()||el.closest('script,style,canvas')||!el.checkVisibility({visibilityProperty:true}))continue
      const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect()
      if(!b.width)continue
      if(!el.closest(free))read(n.data,el)
      // Under an open menu the page behind it is not looked at.
      const menu=[...document.querySelectorAll('#overlay,#installSheet')].find(o=>!o.hidden)
      if(menu&&!menu.contains(el))continue
      let box=el;while(getComputedStyle(box).display.startsWith('inline')&&!/flex|grid|block/.test(getComputedStyle(box).display))box=box.parentElement
      if(!seen.has(box)&&!(el.id==='installUrl')){
        seen.add(box)
        // A ring or a stroke of the brush round the box may stick out, so what is in the box is measured too.
        const all=document.createRange();all.selectNodeContents(box);const c=all.getBoundingClientRect(),f=box.getBoundingClientRect()
        if(box.clientWidth&&box.scrollWidth>box.clientWidth+1&&(c.left<f.left-1||c.right>f.right+1))out.push('wider than its box: '+n.data.trim()+' '+Math.round(c.width)+'>'+Math.round(f.width))
      }
      const button=el.closest('button,kbd,#score>*,.pads span')
      if(button){
        const q=button.getBoundingClientRect()
        // Text boxes include empty room above and below the letters, so only the sides are compared here.
        if(b.left<q.left-1||b.right>q.right+1)out.push('sticks out of its button: '+n.data.trim()+' '+Math.round(b.width)+' in '+Math.round(q.width))
        // The name of a pitch stands below its picture.
        if(!button.matches('.pitch'))if((b.top+b.bottom)/2<q.top+q.height*.3||(b.top+b.bottom)/2>q.bottom-q.height*.3)out.push('not in the middle of its button: '+n.data.trim())
      }
      const scrolls=el.closest('#dialog,#installPanel'),moves=el.closest('#marker,#shout')
      if(!moves&&el.id!=='installUrl'&&(b.left<-1||b.right>W+1||!scrolls&&(b.top<-1||b.bottom>H+1)))out.push('off screen: '+n.data.trim())
    }
    for(const el of document.querySelectorAll('[title],[aria-label],[placeholder]')){
      if(!el.checkVisibility()||el.closest('#lang,#langHere'))continue
      for(const a of ['title','aria-label','placeholder'])if(el.hasAttribute(a)){
        const v=el.getAttribute(a).replace('(Esc)','')
        if(/[A-Za-z0-9]/.test(v))out.push(a+': '+v)
      }
    }
    // (In a match the marker over a player who is out of the picture counts as width, so not there.)
    if(!checkGame.game&&document.documentElement.scrollWidth>W||document.body.scrollWidth>W)out.push('the page is wider than the screen')
    return out
  })
  checked.push(name)
  if(bad.length){await shot(p,'failed').catch(()=>{});console.log('IN '+name+'\n  '+bad.join('\n  '));problems.push(name)}
}
const problems=[]
async function apart(p,sel,name){
  const list=await p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(b=>b.checkVisibility()&&b.offsetWidth).map(b=>{const r=b.getBoundingClientRect();return {id:b.id||b.dataset.key||b.dataset.party||b.dataset.pitch||b.className,round:getComputedStyle(b).borderRadius==='50%',l:r.left,t:r.top,r:r.right,b:r.bottom}}),sel)
  const {width:w,height:h}=p.viewportSize()
  for(const [i,a] of list.entries()){
    if(!(a.l>=0&&a.t>=0&&a.r<=w+.5&&a.b<=h+.5))problems.push(name+': '+a.id+' is off screen')
    for(const b of list.slice(i+1))if(!(a.r<=b.l+2||b.r<=a.l+2||a.b<=b.t+2||b.b<=a.t+2||
      // Two round buttons may share a corner of their boxes.
      a.round&&b.round&&Math.hypot((a.l+a.r-b.l-b.r)/2,(a.t+a.b-b.t-b.b)/2)>=(a.r-a.l+b.r-b.l)/2-2))problems.push(name+': '+a.id+' and '+b.id+' overlap')
  }
}
const freeze=(p,on=true)=>p.evaluate(on=>{if(on)checkGame.game.update=()=>{};else delete checkGame.game.update},on)
const score=(p,side=0)=>p.evaluate(side=>{
  const g=checkGame.game,s=side?-1:1,q=g.players[side*g.n],goal=Math.abs(g.keeper(1).x)+.75
  g.restart(1-side);g.phase='play';g.owner=null
  for(const o of g.players)if(o!==q)Object.assign(o,{x:o.x*.5,stun:9})
  Object.assign(g.keeper(1-side),{x:s*(goal-.5),z:4});Object.assign(q,{x:9*s,z:2});g.hit=q
  Object.assign(g.b,{x:s*(goal-1),z:0,y:.137,vx:16*s,vy:0,vz:0,last:q,shot:true})
},side)
const keeperBall=p=>p.evaluate(()=>{const g=checkGame.game,k=g.players[2*g.n];g.restart(0);g.phase='play';for(const q of g.team(1))Object.assign(q,{x:10,z:q.role*2-2,stun:60});g.gain(k)})
const HUD='#mobile button,#tools button,#score,#prompt,#keeperHint'
const TITLE='#home button,#tools button'
// All the text of the title screen, to compare before and after.
const words=p=>p.evaluate(()=>[document.querySelector('#home').innerText,document.querySelector('#tools').innerText,...[...document.querySelectorAll('[title],[aria-label]')].map(e=>e.title+'|'+e.getAttribute('aria-label')),document.querySelector('#installSheet').innerHTML,document.querySelector('#hud').innerHTML,document.documentElement.lang].join('\n'))
// The logo as a small grid of pixels.
const logo=p=>p.evaluate(()=>{const c=document.createElement('canvas');c.width=63;c.height=44;const g=c.getContext('2d');g.drawImage(document.querySelector('#logo'),0,0,63,44);return [...g.getImageData(0,0,63,44).data]})
const differ=(a,b)=>a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length
try{
  // ---- The switch
  let p;if(runs('switch')){
  p=await make(1280,720,{query:''})
  assert.equal(await p.evaluate(()=>document.documentElement.lang+document.body.className.includes('bn')),'enfalse','English is the default here')
  assert.match(await p.innerText('#play'),/^\s*kick off\s*$/i);assert.equal(await p.innerText('#lang'),'বাং')
  const english=await words(p),drawn=await logo(p)
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage['goli-prefs-1']).lang),undefined,'nothing is saved before a choice')
  await p.click('#lang')
  assert.equal((await p.innerText('#play')).trim(),'খেলা শুরু');assert.equal(await p.innerText('#lang'),'EN');assert.equal(await p.innerText('.pitch.on'),'পাড়ার মাঠ')
  assert.equal(await p.evaluate(()=>document.documentElement.lang+document.body.classList.contains('bn')),'bntrue')
  await p.waitForTimeout(100);assert.ok(differ(await logo(p),drawn)>10,'the logo changes too')
  await p.reload();await shown(p);await p.waitForTimeout(400);assert.equal((await p.innerText('#play')).trim(),'খেলা শুরু','the choice survives a reload')
  await p.click('#lang');await p.waitForTimeout(100);assert.ok(await words(p)===english,'English comes back exactly');assert.ok(differ(await logo(p),drawn)<1,'and the English logo')
  // In the settings menu, while it is open.
  await p.click('#settings');await p.click('[data-lang=bn]');assert.equal(await p.innerText('#heading'),'ম্যাচ সেটিংস')
  await p.click('[data-lang=en]');assert.match(await p.innerText('#heading'),/match settings/i);await p.click('#close')
  // In a running match, from the pause menu.
  await p.click('#play');await ready(p);await p.keyboard.press('Escape');await p.click('#langHere')
  assert.equal(await p.innerText('#heading'),'বিরতি');assert.match(await p.innerText('#score'),/সবুজ[^]*৩:০০/);await check(p,'pause after a switch')
  await p.click('#langHere');assert.match(await p.innerText('#score'),/shobuj[^]*3:00/i);await p.context().close()
  // The address: ?lang= comes first and is not saved; a choice made on that page replaces it.
  p=await make(1280,720);assert.equal((await p.innerText('#play')).trim(),'খেলা শুরু','?lang=bn')
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage['goli-prefs-1']).lang),undefined)
  await p.click('#lang');assert.ok(!p.url().includes('lang='));await p.reload();await shown(p);assert.match(await p.innerText('#play'),/^\s*kick off\s*$/i);await p.context().close()
  for(const [locale,query,want] of [['bn-BD','','bn'],['bn-BD','?lang=en','en'],['en-US','?lang=xx','en']]){
    p=await make(1280,720,{locale,query});assert.equal(await p.evaluate(()=>document.documentElement.lang),want,locale+query);await p.context().close()
  }
  console.log('Default, switch button, settings, pause menu, ?lang= and reload passed.')
  }
  // ---- Every screen, on five sizes
  for(const [name,w,h,touch] of [['pc',1280,720,false],['land',844,390,true],['small',667,375,true],['port',390,844,true],['narrow',360,640,true]])if(runs(name)){
    p=await make(w,h,{touch});const at=s=>name+' '+s
    await p.evaluate(()=>{document.querySelector('#loading').hidden=false});await p.waitForTimeout(60);await check(p,at('loading'));await shot(p,name+'-loading');await p.evaluate(()=>{document.querySelector('#loading').hidden=true})
    await check(p,at('title'));await apart(p,TITLE,at('title'));await shot(p,name+'-title')
    for(const [id,open] of [['settings','#settings'],['controls','#how'],['online','#online']]){
      await press(p,open);await p.waitForTimeout(60);await check(p,at(id));await shot(p,name+'-'+id)
      if(id==='controls'&&!touch){await p.click('.key[data-act=pass]');await check(p,at('press a key'));await shot(p,name+'-key');await p.keyboard.press('Escape')}
      if(id==='settings'&&touch){
        await press(p,'#layout')
        for(const l of [0,1,2,3]){await press(p,'[data-opt=lay][data-val="'+l+'"]');await check(p,at('layout '+l));if(!l)await shot(p,name+'-layout')}
        await press(p,'[data-opt=lay][data-val="0"]')
      }
      await press(p,'#close')
    }
    await press(p,'#play');await ready(p);await p.waitForTimeout(500);await freeze(p);await p.waitForTimeout(80)
    await check(p,at('kick-off'));await apart(p,HUD,at('match'));await shot(p,name+'-match')
    // Every player's name.
    const names=Object.keys(CAST),old=await p.evaluate(()=>checkGame.game.user.name)
    if(name==='pc')for(const n of names){
      await p.evaluate(n=>{checkGame.game.user.name=n},n)
      await p.waitForFunction(()=>/^[\u0980-\u09ff]+$/.test(document.querySelector('#name').textContent))
    }
    await p.evaluate(n=>{checkGame.game.user.name=n},old)
    // Without the ball, in all four phone layouts and three sizes.
    await p.evaluate(()=>{const g=checkGame.game;g.phase='play';g.owner=g.team(1)[0];Object.assign(g.b,{x:g.user.x+6,y:.13})})
    for(const l of touch?[0,1,2,3]:[0])for(const s of [0,1,2]){
      await p.evaluate(([l,s])=>{const c=document.body.classList;for(let i=0;i<4;i++)c.toggle('lay-'+i,i===l);c.toggle('pad-s',s===0);c.toggle('pad-l',s===2)},[l,s])
      await p.waitForTimeout(60);await check(p,at('defending, layout '+l+' size '+s))
    }
    await p.evaluate(()=>{const c=document.body.classList;for(let i=0;i<4;i++)c.toggle('lay-'+i,!i);c.remove('pad-s','pad-l')});await shot(p,name+'-defend')
    // The ball is out and it is his: a throw-in and a corner, with the button for it, in every layout.
    for(const kind of ['throw','corner']){
      await freeze(p,false);await p.evaluate(kind=>{
        const g=checkGame.game,goal=Math.abs(g.keeper(1).x)+.75;g.restart(0);g.phase='play';g.opening=false;g.owner=null;for(const q of g.players)if(!q.gk){q.x=(kind==='throw'?0:goal-8)+(q.i%3)*2;q.z=(q.i%3-1)*3+(q.team?1:0)}
        Object.assign(g.b,kind==='throw'?{x:1,z:8.9,vx:0,vz:7}:{x:goal-.4,z:5,vx:8,vz:0},{y:.137,vy:0,spin:0,shot:false,last:g.players[3]})
      },kind)
      await p.waitForFunction(kind=>checkGame.game.gone?.kind===kind&&checkGame.game.gone.on>.1&&!document.querySelector('#keeperHint').hidden,kind,{timeout:8000});await freeze(p)
      for(const l of touch?[0,1,2,3]:[0]){await p.evaluate(l=>{const c=document.body.classList;for(let i=0;i<4;i++)c.toggle('lay-'+i,i===l)},l);await p.waitForTimeout(60);await check(p,at(kind+', layout '+l));await apart(p,HUD,at(kind+', layout '+l))}
      await p.evaluate(()=>{const c=document.body.classList;for(let i=0;i<4;i++)c.toggle('lay-'+i,!i)});await shot(p,name+'-'+kind)
    }
    // The signs over the player's head and the hints, one after the other: when to press Skill with the ball and without it, that this was perfect, what his move was
    // called, a goal of the others, and that the next goal wins. comes: somebody goes in on him. gold: the ring round the ball is.
    await freeze(p,false)
    const sign=o=>p.evaluate(({mine,x,foe,slide,comes,gold})=>{
      const g=checkGame.game,u=g.players[0],q=g.players[g.n];if(g.phase!=='play')g.restart(0);Object.assign(g,{phase:'play',trick:null,strike:null,pending:null,air:null,receiver:null,lead:null,gone:null,down:[null,null],nerve:[99,99],opening:false});g.users[0]=u
      for(const o of g.team(0).concat(g.team(1)))if(o!==u&&o!==q)Object.assign(o,{x:-12,z:o.i-3,stun:60});Object.assign(u,{x,z:1,vx:0,vz:0,stun:0,bike:0,slide:0,poke:0,energy:1,next:null,safe:0,wait:0});Object.assign(q,{rethink:9,x:foe?x+foe:-12,z:1,vx:0,vz:0,fx:-1,fz:0,angle:-Math.PI/2,stun:foe?0:60,slide:0,poke:0,safe:0,wait:0,low:false,lunge:comes?1.15:0});const w=mine?u:q
      g.lull=[0,0];g.ring=[gold?{o:q.i,k:1,s:1,t:0,T:1,now:true,firm:true}:null,null]
      g.owner=g.hit=w;Object.assign(g.b,{x:w.x+(mine?.45:-.45),z:1,y:.137,vx:0,vy:0,vz:0,shot:false});if(slide)Object.assign(q,{slide:1.2,sx:-1,sz:0})
    },{mine:true,x:0,foe:0,slide:false,comes:false,gold:false,...o})
    // The word is there for a moment only, or the match goes on: so it stands still as soon as the word shows.
    const size=name,still=async(sel,name)=>{await p.waitForFunction(s=>{const e=document.querySelector(s);if(e.hidden)return false;checkGame.game.update=()=>{};return true},sel,{timeout:6000,polling:'raf'});await check(p,at(name));await apart(p,HUD,at(name));await shot(p,size+'-'+name);await freeze(p,false)}
    // What was timed perfectly is a film of its own. In its corner stands that it was perfect, and then what it is called.
    const film=async name=>{for(const [i,sel] of [[0,'#feat b'],[1,'#feat i']]){await p.waitForFunction(s=>{const e=document.querySelector(s);if(!e.checkVisibility()||!e.textContent)return false;checkGame.game.update=()=>{};return true},sel,{timeout:6000,polling:'raf'});await check(p,at(name));await apart(p,'#feat,#mobile button',at(name));await shot(p,size+'-'+name+i);await freeze(p,false)}}
    const comes={foe:1.5,comes:true},gold={mine:false,foe:1.3,gold:true},rest=()=>p.waitForFunction(()=>document.querySelector('#pop').hidden&&!document.body.classList.contains('reel'))
    for(const [name,o] of [['skill',comes],['tackle',gold]]){
      await sign(o);await still('#chance','sign-'+name);await sign({});await rest();await sign(o);await p.evaluate(()=>checkGame.game.action('skill',{x:1,z:0}));assert.ok(await p.evaluate(()=>checkGame.game.trick?.prime),at('a perfect '+name));await film('perfect-'+name);await sign({})
    }
    for(const id of [0,1,2,5]){await rest();await sign({foe:id===1?1.5:0});await p.evaluate(()=>checkGame.game.action('skill',{x:1,z:0}));await still('#pop','move-'+id)}
    await sign({});await p.evaluate(()=>checkGame.game.event('golden'));await still('#announce','next-goal')
    // Every hint of the coach, as the page shows it to somebody who has never played.
    for(const l of await p.evaluate(()=>checkGame.lessons)){await sign({});await p.evaluate(l=>checkGame.teach(l),l);await p.waitForTimeout(80);await still('#coach','hint-'+l)}
    await p.evaluate(()=>checkGame.teach(''))
    // The bar of a shot: the page around it, and once every word that is painted on the picture.
    await sign({x:7});await p.evaluate(()=>checkGame.game.action('shoot',{x:0,z:0}));await p.waitForFunction(()=>!checkGame.liveHud.blank);await freeze(p);await check(p,at('the bar'));await apart(p,HUD,at('the bar'));await shot(p,name+'-bar');await freeze(p,false);await p.evaluate(()=>checkGame.game.action('cancel',{x:0,z:0}))
    if(name==='pc'){
      const said=await p.evaluate(()=>{
        const H=checkGame.liveHud,g=checkGame.game,out=new Set();let now=1e6;checkGame.manual=true;H.word=function(t,...a){out.add(String(t));return Object.getPrototypeOf(H).word.call(H,t,...a)};H.lesson=true
        for(const want of ['early','perfect','good','late'])for(let n=0;n<2;n++){
          g.restart(0);g.phase='play';H.stop();const u=g.user;for(const q of g.players)if(q!==u&&!q.gk)q.stun=9;Object.assign(u,{x:2,z:0});Object.assign(g.b,{x:2.45,z:0});g.steady=true;g.action('shoot',{x:0,z:0})
          const [a,b]=g.down[0].gold,at={early:a-.1,perfect:(a+b)/2,good:b+.04,late:b+.2}[want];for(let i=0;i<200;i++){if(g.down[0]?.c>=at)g.action('strike',{x:0,z:0});g.update(1/120,{x:0,z:0});H.draw(g,checkGame.view,now+=1/120)}
        }
        for(const e of ['throwin','corner','goalkick']){H.stop();checkGame.events(e,g.players[3]);for(let i=0;i<20;i++)H.draw(g,checkGame.view,now+=1/120)}
        H.stop();delete H.word;checkGame.manual=false;return [...out]
      })
      assert.ok(said.length>=9,said.length+' words: '+said);assert.deepEqual(said.filter(t=>/[A-Za-z0-9]/.test(t)),[],'painted words');checked.push('the words on the picture')
    }
    // Our goalkeeper has the ball, first in his hands and then at his feet.
    await freeze(p,false);await keeperBall(p);await p.waitForFunction(()=>checkGame.game.players[2*checkGame.game.n].hands);await freeze(p);await p.waitForTimeout(80);await check(p,at('keeper'));await apart(p,HUD,at('keeper'));await shot(p,name+'-keeper')
    await p.evaluate(()=>{checkGame.game.players[2*checkGame.game.n].hands=0});await p.waitForTimeout(60);await check(p,at('keeper, ball down'))
    // A goal for us, with the celebrations, and one against us.
    await freeze(p,false);await score(p);await p.waitForFunction(()=>checkGame.game.phase==='goal');await p.waitForSelector('#celebrate',{state:'visible',timeout:4000});await freeze(p)
    assert.equal(await p.$$eval('#celebrate button',l=>l.filter(b=>/[\u0980-\u09ff]/.test(b.textContent)).length),5);await check(p,at('goal'));await apart(p,'#celebrate button,#tools button,#announce',at('goal'));await shot(p,name+'-goal')
    await freeze(p,false);await score(p,1);await p.waitForFunction(()=>checkGame.game.phase==='goal'&&checkGame.game.goalTeam===1);await p.waitForTimeout(60);await check(p,at('goal against us'))
    await p.waitForFunction(()=>checkGame.game.phase==='ready',null,{timeout:8000});await freeze(p)
    // Pause, and full time with a long score.
    await press(p,'#pause');await check(p,at('pause'));await shot(p,name+'-pause');await press(p,'#close');await freeze(p,false)
    await p.evaluate(()=>{const g=checkGame.game;g.phase='play';g.points=[12,10];g.time=.01})
    await p.waitForFunction(()=>checkGame.dialog==='end',null,{timeout:5000});await check(p,at('full time'));await shot(p,name+'-end')
    if(name==='pc'){await press(p,'#lang');assert.match(await p.innerText('#dialog'),/full time[^]*you win/i);await press(p,'#lang');assert.match(await p.innerText('#dialog'),/খেলা শেষ[^]*তুমি জিতেছ/)}
    await press(p,'#homeBtn');await p.context().close()
    console.log('Bangla on '+w+'x'+h+' looked at.')
  }
  if(runs('rest')){
  // The gamepad's own hints.
  p=await make(1280,720);await p.evaluate(()=>{const pad={connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===12}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});dispatchEvent(new Event('gamepadconnected'));setTimeout(()=>{pad.buttons[12].pressed=false},200)})
  await p.waitForTimeout(350);await p.click('#how');await check(p,'gamepad controls');await p.context().close()
  // ---- Install
  for(const [w,h,agent,tag] of [[390,844,IPHONE,'ios'],[360,640,IPHONE,'ios-narrow'],[667,375,IPHONE,'ios-land'],[390,844,FACEBOOK,'inapp'],[667,375,FACEBOOK,'inapp-land'],[390,844,undefined,'other']]){
    p=await make(w,h,{touch:true,userAgent:agent});await p.tap('#install');await p.waitForTimeout(80);await check(p,'install '+tag);await shot(p,'install-'+tag)
    if(tag==='inapp'){await p.tap('#installCopy');await p.waitForTimeout(200);await check(p,'link copied')}
    await p.context().close()
  }
  // The rotate card at the start of a match, and the full-screen help on a phone that cannot do it.
  p=await make(390,844,{touch:true});await p.addInitScript(()=>{delete Element.prototype.requestFullscreen;delete Element.prototype.webkitRequestFullscreen});await p.reload();await shown(p);await p.waitForTimeout(300)
  await p.tap('#full');await check(p,'full-screen help');await shot(p,'fullscreen');await p.tap('#close')
  await p.waitForTimeout(500);await p.tap('#play');await ready(p);await p.waitForTimeout(400);await p.evaluate(()=>document.querySelector('#turn').classList.remove('gone'));await p.waitForTimeout(300);assert.ok(await p.isVisible('#turn span'));await check(p,'rotate card');await shot(p,'rotate');await p.context().close()
  // ---- Online: two players, both in Bangla, on a computer and a phone
  const query='?lang=bn&server=localhost:'+PORT
  const a=await make(1280,720,{query}),b=await make(667,375,{touch:true,query})
  for(const q of [a,b])await q.waitForFunction(()=>checkGame.live,null,{timeout:60000})
  await a.evaluate(()=>checkGame.pingLive());await a.waitForFunction(()=>checkGame.live.online===2)
  await check(a,'title with the player count');await apart(a,TITLE,'player count');await shot(a,'live')
  for(const [w,h] of [[390,844],[360,640],[844,390]]){const c=await make(w,h,{touch:true,query});await c.waitForFunction(()=>checkGame.live);await check(c,'player count '+w);await apart(c,TITLE,'player count '+w);await shot(c,'live-'+w);await c.context().close()}
  await press(a,'#online');await press(b,'#online')
  await b.fill('#code','AB');await press(b,'#join');assert.match(await b.innerText('#netStatus'),/চার অক্ষরের/);await check(b,'short code')
  await b.fill('#code','ZZZZ');await press(b,'#join');await b.waitForFunction(()=>/পাওয়া যায়নি/.test(document.querySelector('#netStatus').textContent));await check(b,'no such room')
  await press(a,'#makeRoom');await a.waitForFunction(()=>/রুম কোড: [A-Z]{4}/.test(document.querySelector('#netStatus').textContent));await check(a,'room code');await shot(a,'room')
  const code=(await a.textContent('#netStatus')).match(/[A-Z]{4}/)[0]
  // A change of language in the middle keeps the code on the screen.
  await press(a,'#lang');assert.match(await a.textContent('#netStatus'),new RegExp('Room code: '+code));await press(a,'#lang')
  await b.fill('#code',code);await press(b,'#join');for(const q of [a,b])await ready(q)
  await a.waitForTimeout(1800);await check(a,'online host');await check(b,'online guest');await shot(b,'guest')
  const isHost=q=>q.evaluate(()=>checkGame.net.role==='host'),[host,guest]=await isHost(a)?[a,b]:[b,a]
  assert.ok(/^[A-Z][a-z]+$/.test(await guest.evaluate(()=>checkGame.game.players[0].name)),'names travel in Latin letters')
  await guest.bringToFront();await press(host,'#pause');await guest.waitForFunction(()=>checkGame.dialog==='pause');await check(host,'online pause');await check(guest,'paused by the other');await shot(guest,'online-pause');await press(host,'#okay')
  await guest.waitForFunction(()=>checkGame.dialog==='')
  await host.bringToFront();await host.evaluate(()=>{const g=checkGame.game;g.phase='play';g.points=[2,1];g.time=.01})
  for(const q of [host,guest])await q.waitForFunction(()=>checkGame.dialog==='end',null,{timeout:15000})
  await check(host,'online full time');await check(guest,'guest full time')
  await host.context().close();await guest.waitForFunction(()=>checkGame.dialog==='gone',null,{timeout:9000});await check(guest,'match ended');await shot(guest,'gone');await guest.context().close()
  }
  assert.deepEqual(errors,[]);assert.deepEqual(problems,[])
  console.log('Bangla: '+checked.length+' screens without English text, English digits or cut-off words.')
}finally{await browser.close();server?.kill()}
