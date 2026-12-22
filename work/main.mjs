import {photosReady} from './photos.mjs'
import {View} from './view.mjs'
import {Match,clamp} from './match.mjs'
import {lettering,AudioFX} from './menu.mjs'
const $=id=>document.getElementById(id), all=sel=>document.querySelectorAll(sel)
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
const fx=new AudioFX(),prefs={pitch:0,level:1,minutes:3,wide:2,sound:1}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('goli-prefs-1')||'{}'))}catch{}
let view,game,screen='home',dialog='',fromPause=false,old=0,anim=0,acc=0,slow=0
const keys=new Set(),touchKeys=new Set(),stick={x:0,z:0,id:null}
const binding={KeyJ:'pass',KeyK:'shoot',KeyL:'skill',Space:'shoot',KeyX:'pass',KeyU:'lob',KeyI:'flick',KeyV:'volley',KeyO:'roll'}
const arrows=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyC']
const pad={x:0,z:0,buttons:[],active:false}
function padHint(active){
  if(pad.active===active)return
  pad.active=active
  const labels=active?['Stick','RT','A','B','X','Y','RB','LB']:['WASD','Shift','J','K','L','U','I','O']
  all('#help kbd').forEach((el,i)=>el.textContent=labels[i])
}
function readPad(){
  if(!navigator.getGamepads)return
  const controller=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')
  if(!controller){pad.buttons=[];pad.x=pad.z=0;padHint(false);return}
  const before=pad.buttons
  pad.buttons=controller.buttons.map(b=>b.pressed)
  const pressed=n=>pad.buttons[n]&&!before[n]
  const [x,z]=controller.axes,amp=Math.hypot(x,z)
  const amount=clamp((amp-.16)/.84,0,1)/(amp||1)
  pad.x=x*amount;pad.z=z*amount
  if(amount||pad.buttons.some(Boolean))padHint(true)
  if(document.hidden||!$('loading').hidden)return
  if(dialog){
    if(pressed(9)||pressed(1))back()
    else if(pressed(0))document.activeElement?.click()
    else if(pressed(12)||pressed(13)){
      const buttons=[...all('#dialog button')]
      buttons[(buttons.indexOf(document.activeElement)+(pressed(12)?-1:1)+buttons.length)%buttons.length].focus()
    }
    return
  }
  if(!game){
    if(pressed(0)||pressed(9))start()
    if(pressed(14)||pressed(15))swap()
    if(pressed(3))open('controls')
    return
  }
  if(pressed(9)){open('pause');return}
  if(pressed(0))action('pass')
  if(pressed(1))action('shoot')
  if(!pad.buttons[1]&&before[1])action('release')
  if(pressed(2))action('skill')
  if(pressed(3))action('lob')
  if(pressed(5))action('flick')
  if(pressed(4))action('roll')
}
let polling=false
function poll(){
  if(!polling)return
  readPad();requestAnimationFrame(poll)
}
addEventListener('gamepadconnected',()=>{if(!polling){polling=true;poll()}})
addEventListener('gamepaddisconnected',()=>{
  if(!Array.from(navigator.getGamepads()).some(Boolean)){polling=false;readPad();autoPause()}
})
const names=[['Old Dhaka','পুরান ঢাকা'],['Riverbank','নদীর পাড়']]
const fonts=Promise.all([document.fonts.load('400 120px Anton'),document.fonts.load('700 42px Hind','বাংলাদেশ'),document.fonts.load('700 20px Condensed')]).then(lettering).catch(lettering)
function sync(){
  $('venueTitle').textContent=names[prefs.pitch][0];$('bn').textContent=names[prefs.pitch][1]
  $('length').textContent=prefs.minutes+' MIN'
  fx.on=!!prefs.sound
  if(fx.master)fx.master.gain.value=fx.on?.21:0
  $('sound').innerHTML=icon(fx.on?'vol':'mute')
  $('sound').title=fx.on?'Mute sound':'Enable sound'
  try{localStorage.setItem('goli-prefs-1',JSON.stringify(prefs))}catch{}
}
sync()
function press(){fx.init();fx.play('tick')}
function swap(){press();prefs.pitch=1-prefs.pitch;sync()}
for(const id of ['pitch','prev','next'])$(id).onclick=swap
$('sound').onclick=()=>{prefs.sound=1-prefs.sound;sync();press()}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{
  press()
  try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{}
}
document.onfullscreenchange=()=>$('full').innerHTML=icon(document.fullscreenElement?'shrink':'expand')
$('settings').onclick=()=>{press();open('settings')}
$('how').onclick=()=>{press();open('controls')}
$('play').onclick=start
$('pause').onclick=()=>{press();open('pause')}
function setScreen(s){
  screen=s;const match=s==='game'
  document.body.classList.toggle('live',match)
  $('home').hidden=match;$('game').hidden=$('hud').hidden=!match
  $('settings').hidden=match;$('pause').hidden=!match
  if(match)$('full').hidden=innerWidth<745||!document.fullscreenEnabled
  else $('full').hidden=!document.fullscreenEnabled
}
function close(){
  dialog='';$('overlay').hidden=true;$('dialog').replaceChildren()
  old=performance.now();acc=0;fromPause=false
}
function btn(id,text,primary=false){return '<button id="'+id+'" class="dialogBtn '+(primary?'primary':'')+'">'+text+'</button>'}
function choice(name,key,opts){
  return '<label>'+name+'</label><div class="choice">'+opts.map(([v,l])=>'<button data-opt="'+key+'" data-val="'+v+'" class="'+(prefs[key]===v?'on':'')+'">'+l+'</button>').join('')+'</div>'
}
function back(){
  press()
  if(dialog==='end')goHome()
  else if(fromPause&&dialog!=='pause')open('pause')
  else close()
}
const cameraChoice=()=>choice('Camera','wide',[[2,'Street'],[0,'Follow'],[1,'Wide']])
function open(id){
  if(id==='pause'&&(game?.phase==='end'||screen!=='game'))return
  if(id==='pause')fromPause=true
  clearKeys();dialog=id
  $('overlay').hidden=false
  const titles={controls:'Controls',settings:'Match settings',pause:'Paused',end:'Full time',oops:'3D unavailable'}
  let content=''
  if(id==='controls'){
    const touch=document.body.classList.contains('touch')
    content='<p>You play in <strong>green</strong>. Attack the goal on the right. The yellow marker shows who you control.</p>'
    const list=[['Move & aim','WASD','Stick','Left stick'],['Sprint','Shift','Run','RT'],['Close control','C','','LT'],['Pass / Switch player','J','Pass','A'],['Shoot / Tackle','K','Shoot','B'],['Body feint','L','Feint','X'],['Lob pass','U','Lob','Y'],['Flick up','I','Flick','RB'],['Volley','K or V','Shoot','B'],['Ball roll','O','Roll','LB'],['Camera','B','Pause menu','Pause menu'],['Pause','Esc','Ⅱ','Start']]
    for(const [a,b,d,p] of list){
      if(touch&&!d)continue
      content+='<div class="control">'+a+'<div>'+(b==='WASD'&&!touch&&!pad.active?'<kbd>↑ ← ↓ →</kbd> or ':'')+'<kbd>'+(touch?d:pad.active?p:b)+'</kbd></div></div>'
    }
    content+='<p>Hold <strong>'+(touch?'Shoot':pad.active?'B':'K or Space')+'</strong> to build power. Aim up or down and release to shoot. <strong>For a volley</strong>, flick up or lob to a teammate, then tap Shoot while the ball is in the air. The yellow circle marks the landing spot.</p>'+btn('okay','Got it',true)
  }
  if(id==='settings'){
    content=choice('Match length','minutes',[[1,'1 min'],[3,'3 min'],[5,'5 min']])+choice('Difficulty','level',[[0,'Easy'],[1,'Normal'],[2,'Hard']])+cameraChoice()+btn('okay','Done',true)
  }
  if(id==='pause'){
    content='<div class="eyebrow">'+names[prefs.pitch][0]+' &nbsp; / &nbsp; '+$('clock').textContent+'</div>'+cameraChoice()+btn('okay',icon('play')+' Resume',true)+btn('instructions',icon('pad')+' Controls')+btn('again','Restart match')+btn('homeBtn','Main menu')
  }
  if(id==='end'){
    const [a,b]=game.points,[m,n]=game.stats
    const pct=Math.round(100*m.hold/(m.hold+n.hold||1))
    const row=(v,title,r,head=false)=>'<div class="stat '+(head?'head':'')+'"><b>'+v+'</b><span>'+title+'</span><b>'+r+'</b></div>'
    content='<div class="eyebrow">'+(a===b?'Draw':a>b?'You win!':'Lal wins')+' &nbsp; / &nbsp; '+names[prefs.pitch][0]+'</div>'+row('Shobuj','vs','Lal',true)+row(a,'Goals',b,true)+row(m.shots,'Shots',n.shots)+row(game.volleys[0],'Volleys',game.volleys[1])+row(m.passes,'Pass attempts',n.passes)+row(game.lobs[0],'Lob passes',game.lobs[1])+row(pct+'%','Possession',100-pct+'%')+btn('again','Play again',true)+btn('homeBtn','Main menu')
  }
  if(id==='oops')content='<p>This game needs WebGL 2. Enable graphics acceleration in Chrome or Edge, then reopen the game.</p>'+btn('okay','Back',true)
  $('dialog').innerHTML='<button id="close" class="round" aria-label="Close">'+icon('close')+'</button><h2 id="heading">'+titles[id]+'</h2>'+content
  $('close').onclick=back
  const hooks={okay:back,instructions:()=>open('controls'),again:start,homeBtn:goHome}
  for(const [name,fn] of Object.entries(hooks))if($(name))$(name).onclick=fn
  for(const el of all('[data-opt]'))el.onclick=()=>{
    prefs[el.dataset.opt]=+el.dataset.val;sync();press()
    for(const b of el.parentElement.children)b.classList.toggle('on',b===el)
  }
  ;($('okay')||$('again')||$('close')).focus({preventScroll:true})
}
$('overlay').onclick=e=>{if(e.target===$('overlay'))back()}
function goHome(){cancelAnimationFrame(anim);close();clearKeys();setScreen('home');game=null}
function clearKeys(){
  keys.clear();touchKeys.clear();stick.x=stick.z=0;stick.id=null
  $('stick').firstElementChild.style.transform=''
  if(game){game.charging=false;game.charge=0;game.pending=null;game.volley=null}
  for(const b of all('[data-key]'))b.classList.remove('down')
}
function input(){
  const down=(...m)=>+m.some(k=>keys.has(k))
  let x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stick.x+pad.x,z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+stick.z+pad.z
  const d=Math.max(1,Math.hypot(x,z))
  return {x:x/d,z:z/d,sprint:down('ShiftLeft','ShiftRight')||touchKeys.has('sprint')||pad.buttons[7],close:keys.has('KeyC')||pad.buttons[6]}
}
function action(a){if(!dialog&&game&&$('loading').hidden)game.action(a,input())}
function handleKey(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return
  padHint(false)
  if(!$('loading').hidden)return
  const k=e.code
  if(dialog&&k==='Tab'){
    e.preventDefault()
    const buttons=[...all('#dialog button')],i=buttons.indexOf(document.activeElement)
    buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()
    return
  }
  if(k==='Escape'||k==='KeyP'&&game){
    if(e.repeat)return
    e.preventDefault()
    if(dialog)back();else if(game)open('pause')
    return
  }
  if(dialog)return
  if(!game){
    if(k==='ArrowLeft'||k==='ArrowRight')swap()
    if(k==='Enter'&&document.activeElement===document.body)start()
    return
  }
  if(k==='KeyB'&&!e.repeat){
    prefs.wide=(prefs.wide+1)%3;sync();return
  }
  if(!arrows.includes(k)&&!binding[k])return
  e.preventDefault();if(e.repeat)return
  keys.add(k)
  if(binding[k])action(binding[k])
}
addEventListener('keydown',handleKey)
addEventListener('keyup',e=>{
  keys.delete(e.code)
  if(binding[e.code]==='shoot')action('release')
})
function autoPause(){if(game&&!dialog&&$('loading').hidden)open('pause');clearKeys()}
addEventListener('blur',autoPause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()})
addEventListener('resize',()=>{view?.resize();if(screen==='game')$('full').hidden=innerWidth<745||!document.fullscreenEnabled})
if(matchMedia('(pointer: coarse)').matches)document.body.classList.add('touch')
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('touch')},{capture:true})
const joystick=$('stick')
function steer(e){
  if(e.pointerId!==stick.id)return
  const r=joystick.getBoundingClientRect(),x=e.clientX-r.left-r.width*.5,z=e.clientY-r.top-r.height*.5
  const d=Math.hypot(x,z),m=Math.max(r.width*.32,d)
  stick.x=d<6?0:x/m;stick.z=d<6?0:z/m
  joystick.firstElementChild.style.transform='translate('+stick.x*71+'%,'+stick.z*71+'%)'
}
joystick.onpointerdown=e=>{stick.id=e.pointerId;joystick.setPointerCapture(e.pointerId);steer(e)}
joystick.onpointermove=steer
joystick.onlostpointercapture=e=>{
  if(stick.id===e.pointerId){stick.x=stick.z=0;stick.id=null;joystick.firstElementChild.style.transform=''}
}
for(const el of all('[data-key]')){
  const a=el.dataset.key
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);touchKeys.add(a);el.classList.add('down');action(a)}
  el.onpointerup=el.onlostpointercapture=()=>{
    if(!touchKeys.delete(a))return
    el.classList.remove('down')
    if(a==='shoot')action('release')
  }
  el.oncontextmenu=e=>e.preventDefault()
}
function events(e,p){
  fx.play(e)
  view?.flash(e,p)
  if(e==='end')open('end')
  if(e==='goal')$('announce').textContent=p===0?'Goal!':'Lal scores!'
  if(e==='ready'&&view?.scene)view.reset()
}
async function start(){
  if(!$('loading').hidden)return
  cancelAnimationFrame(anim);close();clearKeys();fx.init()
  $('loading').hidden=false
  document.activeElement?.blur()
  await fonts;await photosReady;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  try{
    if(!view)view=new View($('game'))
    game=new Match(prefs.level,prefs.minutes*60,events,prefs.pitch)
    view.load(game,prefs.pitch);setScreen('game')
    view.draw(0,0,prefs.wide);hud()
    old=performance.now();slow=0;acc=0
    anim=requestAnimationFrame(frame)
  }catch(e){
    console.error(e);game=null;setScreen('home');open('oops')
  }finally{$('loading').hidden=true}
}
const set=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v}
function place(id,x,y){$(id).style.left=x+'px';$(id).style.top=y+'px'}
function hud(){
  const {user,b,time,phase,owner,points,kickoff}=game
  const secs=Math.ceil(time)
  set('clock',Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'));set('our',points[0]);set('their',points[1])
  $('marker').hidden=phase==='goal'
  const [x,y]=view.project(user.x,1.84,user.z)
  place('marker',x,y);set('name',user.name);$('energy').style.width=(100*user.energy)+'%'
  $('power').hidden=!game.charging
  if(game.charging){
    place('power',x,y-$('marker').offsetHeight-5)
    $('power').firstElementChild.style.width=(100*game.charge)+'%'
  }
  $('announce').hidden=phase!=='goal'
  $('help').hidden=phase==='goal'
  $('mobile').hidden=phase==='goal'
  $('prompt').hidden=phase!=='ready'||!!kickoff
  const chance=game.air&&game.receiver===user
  const pass=owner===user?'Pass':'Switch',shot=owner===user?'Shoot':chance?'Volley':'Tackle'
  const assist=$('airHint')
  assist.hidden=!chance&&user.volley<=.05
  if(!assist.hidden){
    const cmd=document.body.classList.contains('touch')?'Shoot':pad.active?'B':'K'
    set('airHint',user.volley>.05?'Volley!':game.volley?'Volley ready':cmd+'  •  Volley')
  }
  set('passLabel',pass);set('kickLabel',shot)
  const mb=all('[data-key]')
  if(mb[2].textContent!==pass)mb[2].textContent=pass
  if(mb[3].textContent!==shot)mb[3].textContent=shot
}
function frame(ts){
  if(!game)return
  const delta=(ts-old)/1000,dt=clamp(delta,0,.1);old=ts
  if(!dialog){
    if(delta>.037)slow++;else slow=Math.max(0,slow-1)
    if(slow>30&&view.quality>.7){view.quality=view.quality>.87?.84:.69;view.resize();slow=0}
    // Fixed simulation interval keeps touches and shot power independent of refresh rate.
    acc+=dt
    const k=input()
    while(acc>=1/120&&!dialog){game.update(1/120,k);acc-=1/120}
    view.draw(dt,ts/1000,prefs.wide);hud()
  }
  anim=requestAnimationFrame(frame)
}
if(DIAGNOSTIC)window.checkGame={get game(){return game},get view(){return view},get input(){return input()},get dialog(){return dialog}}
