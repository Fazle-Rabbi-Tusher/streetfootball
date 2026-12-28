// Nothing written on the screen sticks out of its paper, in English or in Bangla: every menu and the whole display of a match,
// on five sizes. Every button of a touch screen is at least 44 points high and wide.
// Build its page first: node build.mjs --test --out=test-ui.html. In parts: node overflow-test.mjs bn 844x390
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
const problems=[],[tongue,only]=process.argv.slice(2)
async function check(p,name,touch){
  // Nothing that is still flying in is measured.
  await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.target.closest('#overlay,#announce')&&a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))))
  problems.push(...(await p.evaluate(touch=>{
    const out=[],W=innerWidth,H=innerHeight,menu=['installSheet','overlay'].map(id=>document.getElementById(id)).find(o=>o&&!o.hidden),walk=document.createTreeWalker(menu||document.body,NodeFilter.SHOW_TEXT)
    while(walk.nextNode()){
      const n=walk.currentNode,el=n.parentElement;if(!n.data.trim()||el.closest('script,style,canvas,#marker,#shout')||!el.checkVisibility({visibilityProperty:true}))continue
      const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect(),q=el.closest('button,kbd,#score>*,.pads span,#prompt,#announce,.meta,h2,.stat')?.getBoundingClientRect();if(!b.width)continue
      if(q&&(b.left<q.left-1||b.right>q.right+1))out.push('"'+n.data.trim()+'" sticks out by '+Math.round(Math.max(q.left-b.left,b.right-q.right)))
      if(!el.closest('#installUrl')&&(b.left<0||b.right>W||!el.closest('#dialog,#installPanel')&&(b.top<-2||b.bottom>H+2)))out.push('"'+n.data.trim()+'" leaves the screen')
    }
    if(touch)for(const b of (menu||document).querySelectorAll('button:not(.key)')){const w=b.offsetWidth,h=b.offsetHeight;if(b.checkVisibility()&&(w<44||h<44))out.push((b.id||b.dataset.key||b.textContent)+' is only '+w+' x '+h)}
    const d=menu?.firstElementChild;if(d&&d.scrollWidth>d.clientWidth+1)out.push('the page scrolls sideways')
    return out
  },touch)).map(s=>name+': '+s))
}
try{
  for(const lang of ['en','bn'])for(const [w,h,touch] of [[640,360,true],[844,390,true],[390,844,true],[1024,768,false],[1280,720,false]])if((tongue||lang)===lang&&(only||w+'x'+h)===w+'x'+h){
    const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await ctx.newPage(),at=s=>[lang,w+'x'+h,s].join(' '),press=sel=>p.evaluate(s=>document.querySelector(s).click(),sel);p.on('pageerror',e=>problems.push(at(e.message)))
    await p.addInitScript(()=>{localStorage['goli-prefs-1']=JSON.stringify({sound:0,learnt:{shoot:9,press:9,beat:9,tackle:9,pass:9}})});await p.goto(new URL('test-ui.html',import.meta.url).href+'?lang='+lang);await p.waitForSelector('#boot',{state:'detached'});await p.waitForTimeout(150);await check(p,at('title'),touch)
    for(const id of ['settings','how','online']){await press('#'+id);await p.waitForTimeout(260);await check(p,at(id),touch);if(id==='settings'&&touch){await press('#layout');await p.waitForTimeout(60);await check(p,at('touch controls'),touch)}await press('#close')}
    await press('#play');await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden,null,{timeout:60000});await p.evaluate(()=>{checkGame.manual=true;checkGame.step(4)});await check(p,at('match'),touch)
    // The score is never under the round buttons.
    const [s,t]=await p.evaluate(()=>['#score','#tools'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}));if(!(s[2]<=t[0]||s[1]>=t[3]-1))problems.push(at('the round buttons cover the score'))
    await press('#pause');await p.waitForTimeout(260);await check(p,at('pause'),touch);await press('#close')
    await p.evaluate(()=>{const g=checkGame.game;g.phase='goal';g.delay=2;g.goalTeam=0;g.points=[12,10];checkGame.step(2)});await p.waitForTimeout(500);await check(p,at('goal'),touch)
    await p.evaluate(()=>{const g=checkGame.game;g.restart(0);g.phase='play';g.time=.001;checkGame.step(3)});await p.waitForFunction(()=>checkGame.dialog==='end');await p.waitForTimeout(260);await check(p,at('full time'),touch);await ctx.close()
  }
  assert.deepEqual(problems,[]);console.log('Texts: nothing sticks out in two languages on five sizes, and every touch button is large enough.')
}finally{await browser.close()}
