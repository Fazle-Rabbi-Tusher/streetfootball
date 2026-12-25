// The living picture behind the menu (menu-scene.mjs, moves-menu.mjs): the shoes touch heel to toe and never slide, nobody reaches into a
// post, the words are right, and the scene gives way to everything else: a match, a menu, another pitch, an error.
// Build its page first: node build.mjs --test --out=test-m.html
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {SHOE,script} from './moves-menu.mjs'
const url=new URL('test-m.html',import.meta.url).href
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--no-first-run']})
const base={pitch:2,level:1,minutes:3,wide:3,cam:1,sound:0,taught:2,time:0,theme:1,lang:'en'}
async function make(prefs={},{ask='?scene=1',phone=false,before}={}){
  const ctx=await browser.newContext(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1100,height:620}}),p=await ctx.newPage();p.setDefaultTimeout(45000);p.errors=[]
  p.on('pageerror',e=>p.errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/ReadPixels/.test(m.text()))p.errors.push(m.text().slice(0,300))})
  await p.addInitScript(v=>{localStorage['goli-prefs-1']??=JSON.stringify(v)},{...base,...prefs});if(before)await p.addInitScript(before)
  await p.goto(url+ask);return p
}
const live=(p,pitch)=>p.waitForFunction(n=>document.body.classList.contains('alive')&&(n===null||checkGame.scene.want().pitch===n&&checkGame.view.venue===n),pitch??null,{polling:30})
const done=async(p,text)=>{assert.deepEqual(p.errors,[]);await p.context().close();console.log(text)}
// In a match nothing of the scene is left, and the match goes on by itself.
async function clean(p,where){
  await p.waitForFunction(()=>window.checkGame?.game&&document.querySelector('#loading').hidden,null,{polling:30})
  const look=()=>p.evaluate(()=>{const {view:v,game:g,scene:s}=checkGame,c=v.renderer.domElement;return {
    alive:document.body.classList.contains('alive'),words:document.querySelector('#tale')?.childElementCount||0,hold:!!v.director.hold,k:v.director.k,menu:!!g.menu,away:g.players.filter(q=>q.away).length,eyes:v.actors.filter(a=>a.eyes).length,
    masks:(()=>{let n=0,top=v.bodies[0].mesh;while(top.parent)top=top.parent;top.traverse(o=>{if(o.layers.mask!==1)n++});return n})(),state:s.state,full:[c.clientWidth===innerWidth,c.clientHeight===innerHeight,Math.abs(v.camera.aspect-innerWidth/innerHeight)<.01],
    seen:v.bodies.filter(b=>b.mesh.visible).length,far:g.players.filter(q=>Math.abs(q.x)>20).length,time:v.renderer.info.render.frame}})
  const a=await look();await p.waitForTimeout(500);const b=await look()
  assert.ok(b.time>a.time,where+': the match is drawn');delete b.time;assert.deepEqual(b,{alive:false,words:0,hold:false,k:0,menu:false,away:0,eyes:0,masks:0,state:'still',full:[true,true,true],seen:8,far:0},where)
}
// A busy computer can have built everything before a test comes to look. A window that nobody sees waits with it: this one does until seen(true).
// Whoever kicks off is looking.
const UNSEEN=()=>{let on=false;Object.defineProperty(document,'hidden',{get:()=>!on});window.seen=v=>{on=v};addEventListener('pointerdown',e=>{if(e.target.closest('#play'))on=true},{capture:true})}
const home=async p=>{await p.keyboard.press('Escape');await p.click('#homeBtn')}
const jobs={
  // One round in small steps, measured on the skeleton that is drawn, in both looks.
  async feet(theme){
    const look=theme?'chuti':'painted',p=await make({theme});await live(p)
    const r=await p.evaluate(()=>{
      const S=checkGame.scene,v=checkGame.view,m=S.m,[w,f]=[v.actors[0].rig,v.actors[4].rig];S.hand=true
      // A place on a bone, in metres on the pitch. The sole lies .0784 under the ankle.
      const at=(rig,i,x,y,z)=>{const q=rig.q,X=q[i*4],Y=q[i*4+1],Z=q[i*4+2],W=q[i*4+3],a=2*(Y*z-Z*y),b=2*(Z*x-X*z),c=2*(X*y-Y*x);return [rig.p[i*3]+x+W*a+Y*c-Z*b-18.2,rig.p[i*3+1]+y+W*b+Z*a-X*c,rig.p[i*3+2]+z+W*c+X*b-Y*a]}
      const rows=[];m.t=0;S.step(1/60)
      for(let last=-1;m.t>last;S.step(1/60)){
        last=m.t;const row={t:m.t}
        for(const [n,i] of [['L',11],['R',14]]){row[n]={heel:at(w,i,0,-.0784,-m.heel),toe:at(w,i,0,-.0784,m.toe)};row['f'+n]=at(f,i,0,0,0)}
        row.hands=[w,f].flatMap(rig=>[5,8].map(i=>at(rig,i,0,0,0)));rows.push(row)
      }
      // The shoe as it is drawn: every corner that hangs on the left foot, along the foot and seen from the ankle.
      m.t=m.land[1]+.2;S.step(1/60);const b=v.bodies[0],q=w.q,X=q[44],Y=q[45],Z=q[46],W=q[47],dir=[2*(X*Z+W*Y),2*(Y*Z-W*X),1-2*(X*X+Y*Y)],an=[w.p[33],w.p[34],w.p[35]];let lo=9,hi=-9
      const add=(x,y,z)=>{const d=(x-an[0])*dir[0]+(y-an[1])*dir[1]+(z-an[2])*dir[2];lo=Math.min(lo,d);hi=Math.max(hi,d)}
      if(v.shows==='chuti'){
        const o=b.mesh,g=o.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,pos=g.attributes.position,V=o.position.clone();let best=9,bone=-1
        b.bone.forEach((k,i)=>{const e=k.matrixWorld.elements,d=Math.hypot(e[12]-an[0],e[13]-an[1],e[14]-an[2]);if(d<best){best=d;bone=i}})
        for(let k=0;k<pos.count;k++){let s=0;for(let j=0;j<4;j++)if(si.getComponent(k,j)===bone)s+=sw.getComponent(k,j);if(s<.98)continue;V.fromBufferAttribute(pos,k);o.applyBoneTransform(k,V);add(V.x,V.y,V.z)}
      }else{const g=b.mesh.children[0].geometry,I=g.attributes.boneI,bw=g.attributes.boneW,pos=g.attributes.position;for(let k=0;k<pos.count;k++)if(I.array[k*4]===11&&bw.getX(k)>=.98){const z=pos.getZ(k)*1.12;lo=Math.min(lo,z);hi=Math.max(hi,z)}}
      return {rows,shoe:{heel:-lo,toe:hi},land:m.land,n:m.n,rest:m.rest,taps:m.taps,clap:m.clap}
    })
    const m=script(look),{rows}=r,off=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),row=t=>rows.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a),foot=k=>k%2?'L':'R'
    assert.deepEqual(r.land,m.land);assert.equal(r.n,theme?11:13)
    for(const k of ['heel','toe'])assert.ok(Math.abs(r.shoe[k]-SHOE[look][k])<.004,look+': the '+k+' of the shoe '+r.shoe[k])
    let gap=0,line=0,slip=0,low=0,post=9,lean=0
    for(let k=2;k<=r.n;k++){
      const s=row(r.land[k]+.13),a=s[foot(k)],b=s[foot(k-1)];gap=Math.max(gap,Math.abs(a.heel[2]-b.toe[2]));line=Math.max(line,...[a,b].map(o=>Math.abs(o.toe[0])))
    }
    // From the moment a shoe lies on the ground until it leaves it again. While the heel rises the tip stays, on the way down it is the heel.
    for(let k=1;k<=r.n;k++){
      const lift=(r.land[k+2]??1e9)-.4,set=rows.filter(q=>q.t>r.land[k]+.02&&q.t<Math.min(lift,k===r.n?r.taps[0]-.4:k===r.n-1?r.taps[1]:1e9)&&!(k+2===Math.round(r.n*.7)&&q.t>r.land[k+1]+.15)).map(q=>[q.t,q[foot(k)]])
      const flat=set.filter(([t])=>t>r.land[k]+.12);for(const [,o] of flat)slip=Math.max(slip,off(o.toe,flat[0][1].toe));for(const [t,o] of set)if(t<r.land[k]+.12)slip=Math.max(slip,off(o.heel,set[0][1].heel))
    }
    for(const q of rows){for(const n of ['L','R'])low=Math.min(low,q[n].heel[1],q[n].toe[1]);for(const h of q.hands)for(const s of [-1,1])post=Math.min(post,Math.hypot(h[0],h[2]-1.9*s))}
    const stand=rows.filter(q=>q.t<r.land[r.n]);for(const q of stand)lean=Math.max(lean,off(q.fL,stand[0].fL),off(q.fR,stand[0].fR))
    // At the end the tip of the shoe is at the post.
    const tip=Math.max(...rows.filter(q=>Math.abs(q.t-r.taps[0])<.05).map(q=>q[foot(r.n)].toe[2])),touch=1.9-SHOE[look].post-tip
    const mm=v=>+(v*1000).toFixed(1);console.log(look+': '+r.n+' feet, gap '+mm(gap)+' mm, off the line '+mm(line)+', slip '+mm(slip)+', under the ground '+mm(-low)+', friend moves '+mm(lean)+', tip to post '+mm(touch)+', hand to the middle of a post '+mm(post))
    assert.ok(gap<.004&&line<.002&&slip<.002&&low>-.004&&lean<.002&&Math.abs(touch)<.02&&post>.066,'the numbers above')
    await done(p,'Heel to toe in the '+look+' look passed.')
  },
  async words(){
    const p=await make({lang:'bn',pitch:0,time:1});await live(p)
    const read=t=>p.evaluate(t=>{const S=checkGame.scene;S.hand=true;S.m.t=eval(t.replace(/\b(land|tell|test)\b/g,'S.m.$1'))-1/30;S.step(1/30);return [...document.querySelectorAll('#tale b')].map(e=>e.textContent).join('|')},t)
    assert.deepEqual([await read('land[3]+.1'),await read('land[11]+.1'),await read('tell+.3'),await read('test+1.3')],['৩','১১','১১ পা!','একদম ঠিক!'])
    // English at once, with the scene going on. The words stay on the page and off the round buttons.
    await p.click('#lang');assert.deepEqual([await read('land[3]+.1'),await read('tell+.3'),await read('test+1.3')],['3','11 feet!','Just right!']);assert.equal(await p.evaluate(()=>document.body.classList.contains('alive')),true)
    const out=await p.evaluate(()=>{const S=checkGame.scene,top=document.querySelector('#tools').getBoundingClientRect().bottom,bad=[];for(S.m.t=0;S.m.t<S.m.end-.06;)for(S.step(.05);;){for(const e of document.querySelectorAll('#tale b')){e.getAnimations().forEach(a=>a.finish());const r=e.getBoundingClientRect();if(r.left<0||r.right>innerWidth||r.top<top)bad.push([S.m.t.toFixed(2),e.textContent])}break}return bad})
    assert.deepEqual(out,[]);await done(p,'Numbers and bubbles in both languages passed.')
  },
  // Kick off while the pitch is being built, while the scene runs, and home again.
  async away(){
    const p=await make({pitch:0},{before:UNSEEN})
    // It begins now, and it is held up in the middle.
    await p.evaluate(()=>new Promise(go=>{seen(true);const t=setInterval(()=>{if(checkGame.scene?.state==='build'){clearInterval(t);setTimeout(()=>{seen(false);go()},350)}},5)}))
    await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>checkGame.scene.state),'build');await p.click('#play');await clean(p,'Kick off during the building')
    await p.evaluate(()=>seen(false));await home(p);assert.equal(await p.evaluate(()=>document.body.classList.contains('alive')),false,'first the still picture');await p.evaluate(()=>seen(true));await live(p,0);await p.click('#play');await clean(p,'Kick off during the scene')
    await home(p);await live(p,0);await done(p,'A match started at any moment, and home again, passed.')
  },
  async changes(){
    const p=await make({pitch:1},{before:UNSEEN}),t=()=>p.evaluate(()=>checkGame.scene.m.t),alive=()=>p.evaluate(()=>document.body.classList.contains('alive'));await p.evaluate(()=>seen(true));await live(p,1)
    // It stands still while a menu is open.
    await p.click('#settings');await p.waitForTimeout(120);const a=await t();await p.waitForTimeout(400);assert.equal(await t(),a,'stands still')
    // Another graphics level empties the canvas. The picture of this moment is there again at once, behind the menu.
    const drawn=()=>p.evaluate(()=>[checkGame.view.renderer.info.render.frame,checkGame.view.level,checkGame.scene.state]),f=await drawn();await p.click('[data-opt="gfx"][data-val="1"]');const g=await drawn();assert.ok(g[0]>f[0]);assert.deepEqual(g.slice(1),[2,'live']);await p.click('[data-opt="gfx"][data-val="0"]');await p.click('#okay');await p.waitForTimeout(400);assert.notEqual(await t(),a,'goes on')
    // Night falls over the living picture, another pitch or look brings the still one back at once.
    await p.click('#time');assert.equal(await alive(),true);await p.waitForTimeout(1700);assert.ok(await p.evaluate(()=>checkGame.view.hour)>.95,'night');await p.click('#time')
    await p.evaluate(()=>seen(false));await p.click('[data-pitch="3"]');assert.equal(await alive(),false,'another pitch');assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('#cover .pic:last-child')).visibility),'visible');await p.evaluate(()=>seen(true));await live(p,3);assert.equal(await p.evaluate(()=>checkGame.scene.m.n),13)
    await p.click('[data-pitch="1"]');await live(p,1);await p.click('#settings');await p.click('[data-opt="theme"][data-val="0"]');await p.click('#okay');await p.waitForFunction(()=>checkGame.view.shows==='painted'&&document.body.classList.contains('alive'),null,{polling:30})
    // Something goes wrong: the still picture, for good, and the game can be played.
    const said=p.errors.length;await p.evaluate(()=>{checkGame.scene.m=null});await p.waitForFunction(()=>checkGame.scene.state==='off');assert.equal(await alive(),false);assert.match(p.errors.splice(said).join(),/still picture/)
    await p.click('#play');await p.waitForFunction(()=>checkGame.game&&document.querySelector('#loading').hidden);assert.equal(await p.evaluate(()=>!!checkGame.view.director.hold),false);await done(p,'Menu, hour, pitch, look and an error passed.')
  },
  async phone(){
    const p=await make({pitch:1},{phone:true});await live(p,1)
    const [c,page]=await p.evaluate(()=>[checkGame.view.renderer.domElement.clientHeight,parseFloat(document.documentElement.style.getPropertyValue('--page'))]);assert.ok(Math.abs(c-page-20)<2,'only as high as the picture: '+[c,page])
    await p.click('#play');await clean(p,'On an upright phone')
    // The painted pitches would stop a phone for too long.
    await home(p);await p.click('[data-pitch="3"]');await p.waitForTimeout(2200);assert.deepEqual(await p.evaluate(()=>[checkGame.scene.state,document.body.classList.contains('alive'),document.querySelector('#game').hidden]),['still',false,true]);await done(p,'An upright phone passed.')
  },
  // Who asked for less motion, automatic tests and browsers without WebGL 2 keep the still picture.
  async never(){
    for(const [name,how] of [['a test',{ask:''}],['?scene=0',{ask:'?scene=0'}],['no WebGL 2',{before:()=>{const G=HTMLCanvasElement.prototype,old=G.getContext;G.getContext=function(k,...a){return k==='webgl2'?null:old.call(this,k,...a)}}}]]){
      const p=await make({},how);await p.waitForFunction(()=>!document.body.classList.contains('wait'));await p.waitForTimeout(name==='no WebGL 2'?2500:1300)
      assert.deepEqual(await p.evaluate(()=>[document.body.classList.contains('alive'),document.querySelector('#game').hidden,getComputedStyle(document.querySelector('#cover .pic')).visibility,!!document.querySelector('#tale b')]),[false,true,'visible',false],name);await p.context().close()
    }
    console.log('The still picture where it belongs passed.')
  }
}
const only=process.argv[2],run={feet:()=>jobs.feet(1),painted:()=>jobs.feet(0),words:jobs.words,away:jobs.away,changes:jobs.changes,phone:jobs.phone,never:jobs.never}
try{if(only)await run[only]();else{await Promise.all([run.feet().then(run.painted),run.away(),run.changes()]);await Promise.all([run.words(),run.phone(),run.never()])}}finally{await browser.close()}
