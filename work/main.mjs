import {setupInstall} from './install.mjs'
import {View} from './view.mjs'
import {Match,SIZE,X,REPLAY,clamp} from './match.mjs'
import {lettering,AudioFX} from './menu.mjs'
import {dressUp} from './ink.mjs'
import {Link,encode,decode,tick,press as told,heard,pack,predict,remember,settle} from './net.mjs'
import {line} from './shouts.mjs'
import {venue} from './physics.mjs'
import {CELEBRATIONS,CUES,MUSIC,offer,choosing} from './celebrate.mjs'
import {LiveHud,cross,SIDES} from './live-hud.mjs'
import {taker} from './outs.mjs'
import {MenuScene} from './menu-scene.mjs'
import {darkAt} from './menu-film.mjs'
import {quickButtons} from './press.mjs'
import {C} from './ink.mjs'
import {SKILLS} from './skills.mjs'
import {SHOTS} from './moves-shots.mjs'
import {SHOW} from './strike.mjs'
import {attacker,ring as closing} from './cue.mjs'
import {deal} from './cast.mjs'
import {setAir} from './paint.mjs'
import {t,num,who,lang,setLang,isLang,languages,dress} from './lang.mjs'
const $=id=>document.getElementById(id), all=sel=>document.querySelectorAll(sel)
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
// voice: which shouts the bubbles show, see shouts.mjs.
const fx=new AudioFX(SOUND_CLIPS),prefs={pitch:2,level:1,minutes:3,wide:3,sound:1,server:'',voice:2,lay:0,hand:0,padSize:1,gfx:0,keys:{}}
try{Object.assign(prefs,JSON.parse(localStorage.getItem('goli-prefs-1')||'{}'))}catch{}
// Every match is 4 v 4, there is one look, and everything is played live. Forget what earlier versions saved about that.
for(const old of ['size','look','cast','theme','duels','taught'])delete prefs[old]
// The Live camera came later than the others: a player who chose before it existed starts on it once. A choice made since is kept.
if(!prefs.cam){prefs.cam=1;prefs.wide=3}
// Language: ?lang=bn or ?lang=en in the address comes first, then the player's saved choice, then the browser's own.
const asked=new URLSearchParams(location.search).get('lang')
function useLang(l){
  setLang(l)
  document.documentElement.lang=lang();document.body.classList.toggle('bn',lang()==='bn')
  dress()
  // The button names the other language, in that language.
  const b=$('lang'),other=lang()==='bn'?'en':'bn'
  b.textContent=other==='bn'?'বাং':'EN';b.lang=other
  b.title=other==='bn'?'বাংলায় দেখো':'Switch to English';b.setAttribute('aria-label',b.title)
}
useLang(isLang(asked)?asked:isLang(prefs.lang)?prefs.lang:/^bn\b/i.test(navigator.language||'')?'bn':'en')
let view,game,screen='home',dialog='',fromPause=false,old=0,anim=0,acc=0,slow=0,netClock=0
const net=new Link(onNet)
const keys=new Set(),touchKeys=new Set(),stick={x:0,z:0,id:null,cx:0,cy:0}
// Keyboard. Every action has two key slots, which the player can change in the Controls menu.
// The choice is kept in this browser with the other preferences.
// By default the arrow keys move and the left hand plays the ball: A S D on the home row, Q and W above it, and the thumb dashes.
const actions=[['up','Move up'],['down','Move down'],['left','Move left'],['right','Move right'],['dash','Dash / Run'],['pass','Pass / Switch player'],['shoot','Shoot / Win the ball'],['skill','Skill / Slide tackle'],['lob','Lob'],['through','Through ball'],['camera','Camera']]
const defaultKeys={up:['ArrowUp',''],down:['ArrowDown',''],left:['ArrowLeft',''],right:['ArrowRight',''],dash:['Space','ShiftLeft'],pass:['KeyA','KeyX'],shoot:['KeyS',''],skill:['KeyD','KeyF'],lob:['KeyQ',''],through:['KeyW','KeyE'],camera:['KeyB','']}
// What earlier versions had: a key that was never changed gets what it has now.
const oldKeys={sprint:'ShiftLeft,ShiftRight',shoot:'KeyS,Space',lob:'KeyQ,KeyW'}
const ways=['up','down','left','right'],bound=new Map()
let listen=null
const usable=code=>!!code&&!/^(Escape|Tab|Control|Alt|Meta|OS|ContextMenu|PrintScreen|F\d)/.test(code)
function rebind(){
  if(!prefs.keys||typeof prefs.keys!=='object')prefs.keys={}
  bound.clear()
  // Earlier versions had more actions. What had only its first key then gets the second one that it has now.
  if(prefs.keys.roll)for(const a of ['skill','lob'])if(String(prefs.keys[a])===defaultKeys[a][0]+',')delete prefs.keys[a]
  if(prefs.keys.sprint){const {sprint}=prefs.keys;for(const [a,was] of Object.entries(oldKeys))if(String(prefs.keys[a])===was)delete prefs.keys[a];if(prefs.keys.sprint)prefs.keys.dash=sprint}
  for(const a of Object.keys(prefs.keys))if(!defaultKeys[a])delete prefs.keys[a]
  for(const [a] of actions){
    const mine=prefs.keys[a]
    prefs.keys[a]=Array.isArray(mine)?[0,1].map(i=>typeof mine[i]==='string'&&usable(mine[i])?mine[i]:''):[...defaultKeys[a]]
  }
  // A key does one thing: if two actions claim it, the one that the player has chosen keeps it, otherwise the first in the list.
  const own=a=>String(prefs.keys[a])!==String(defaultKeys[a])
  for(const [a] of [...actions].sort((u,v)=>own(v[0])-own(u[0])))prefs.keys[a]=prefs.keys[a].map(c=>{if(!c||bound.has(c))return '';bound.set(c,a);return c})
}
rebind()
const symbols={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'L Shift',ShiftRight:'R Shift',Space:'Space',Enter:'Enter',Backspace:'Backspace',CapsLock:'Caps',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',NumpadEnter:'Num Enter',NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .'}
const keyName=c=>!c?'':symbols[c]||(c.startsWith('Key')?c.slice(3):c.startsWith('Digit')?c.slice(5):c.startsWith('Numpad')?'Num '+c.slice(6):c)
// The first key of an action, or all of them, as text for the on-screen hints.
function keyOf(a,every=false){
  const k=prefs.keys[a].filter(Boolean)
  if(k.length===2&&k.includes('ShiftLeft')&&k.includes('ShiftRight'))return 'Shift'
  return (every?k:k.slice(0,1)).map(keyName).join(' '+t('or')+' ')||'–'
}
const moveKeys=()=>['up','left','down','right'].map(a=>keyOf(a)).join(' ')
function assign(a,i,code){
  const before=prefs.keys[a][i]
  for(const [b] of actions)prefs.keys[b]=prefs.keys[b].map((c,j)=>c===code&&!(b===a&&j===i)?before:c)
  prefs.keys[a][i]=code
}
const pad={x:0,z:0,buttons:[],active:false}
function padHint(active,force=false){
  if(pad.active===active&&!force)return
  pad.active=active
  const labels=active?[t('Stick'),'RT','A','B','X','Y','RB']:[moveKeys(),...['dash','pass','shoot','skill','lob','through'].map(a=>keyOf(a))]
  all('#help kbd').forEach((el,i)=>el.textContent=labels[i])
}
function readPad(){
  if(!navigator.getGamepads)return
  const controller=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')
  if(!controller){pad.buttons=[];pad.x=pad.z=0;padHint(false);return}
  const before=pad.buttons
  pad.buttons=controller.buttons.map(b=>b.pressed)
  const pressed=n=>pad.buttons[n]&&!before[n]
  if(before[1]&&!pad.buttons[1])release('shoot','pad')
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
    if(pressed(14)||pressed(15))swap(pressed(14)?-1:1)
    if(pressed(3))open('controls')
    return
  }
  if(pressed(9)){open('pause');return}
  if(picking())for(const [i,[n]] of PADS.entries())if(pressed(n)){celebrate(i);return}
  if(pressed(0))action('pass')
  if(pressed(1))action('shoot','pad')
  if(pressed(2))action('skill')
  if(pressed(3))action('lob')
  if(pressed(4)||pressed(5))action('through')
  if(pressed(6)||pressed(7))action('dash')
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
const names=[['Old Dhaka','পুরান ঢাকা'],['Riverbank','নদীর পাড়'],['Para Field','পাড়ার মাঠ'],['Workbench','কাঠের মাঠ']]
// Anything else that was saved, by hand or by another version, starts in Old Dhaka.
prefs.pitch=venue(prefs.pitch)
$('pitches').innerHTML=names.map((_,i)=>'<button class="pitch" data-pitch="'+i+'"><i></i><span></span></button>').join('')
const fonts=Promise.all([document.fonts.load('400 120px Anton'),document.fonts.load('700 42px Hind','বাংলাদেশ'),document.fonts.load('700 20px Condensed')]).catch(()=>{})
// The name of the game is painted when the title page needs another one. In a match nobody sees it.
let named=''
function drawLogo(){
  if(screen!=='home'||named===lang())return
  named=lang();lettering(named==='bn')
}
const pitchName=i=>names[i][lang()==='bn'?1:0]
// Day or night, by the player's choice or by his clock. Only this player sees it, online too.
function isNight(){return darkAt(prefs.time)}
// Puts the choices into effect and saves them.
function sync(){
  for(const el of all('.pitch')){const i=+el.dataset.pitch,on=i===prefs.pitch;el.classList.toggle('on',on);el.setAttribute('aria-pressed',on);el.lastChild.textContent=pitchName(i)}
  $('length').textContent=t('{n} MIN',{n:prefs.minutes})
  // Phone buttons: one of four layouts, on either side, in three sizes.
  const cl=document.body.classList
  prefs.lay=[0,1,2,3].includes(prefs.lay)?prefs.lay:0
  for(let i=0;i<4;i++)cl.toggle('lay-'+i,prefs.lay===i)
  cl.toggle('lefty',prefs.hand===1);cl.toggle('pad-s',prefs.padSize===0);cl.toggle('pad-l',prefs.padSize===2)
  // The picture: 0 as good as this device can keep up with, 1 low, 2 medium, 3 high. Seen at once, also behind the pause menu.
  prefs.gfx=[1,2,3].includes(prefs.gfx)?prefs.gfx:0;if(view&&view.graphics!==prefs.gfx){view.setGraphics(prefs.gfx);repaint()}
  fx.on=!!prefs.sound
  if(fx.master)fx.master.gain.value=fx.on?fx.loud:0
  // Day or night. The button shows what it switches to.
  const dark=isNight();cl.toggle('night',dark);view?.setNight(dark);paintTitle()
  $('time').innerHTML=icon(dark?'sun':'moon');$('time').title=t(dark?'Switch to day':'Switch to night');$('time').setAttribute('aria-label',$('time').title)
  $('sound').innerHTML=icon(fx.on?'vol':'mute')
  $('sound').title=t(fx.on?'Mute sound':'Enable sound')
  try{localStorage.setItem('goli-prefs-1',JSON.stringify(prefs))}catch{}
}
// What moves behind the title: a film that is playing already, then the living picture and the still one in turn (menu-scene.mjs).
const scene=new MenuScene({canvas:$('game'),cover:$('cover'),film:window.openingFilm,view:()=>view||=new View($('game'),prefs.gfx),want:()=>({pitch:prefs.pitch,night:isNight()}),
  free:()=>screen==='home'&&!dialog&&$('loading').hidden,ready:fonts})
// The title picture: the chosen pitch at the chosen hour, laid over the one before, which goes when it is covered.
// The style sheet knows the pictures by these two classes. Upright, the picture ends where the page of buttons begins.
function paintTitle(){
  if(screen!=='home')return
  const time=isNight()?'dark':'light',cover=$('cover'),want='pic p'+prefs.pitch+' '+time,last=cover.lastElementChild
  document.documentElement.style.setProperty('--page',$('home').querySelector('.meta').getBoundingClientRect().top-10+'px');scene.changed()
  for(const el of all('.pitch i'))el.className='pic p'+el.parentElement.dataset.pitch+' '+time
  if(last?.className===want)return
  const el=document.createElement('div');el.className=want;cover.append(el)
  setTimeout(()=>{while(cover.firstChild!==el&&el.parentNode)cover.firstChild.remove()},last?700:0)
}
// The lines above the page's edge grow and shrink with the language, the letters and the Install button.
const grown=new ResizeObserver(paintTitle);for(const el of all('.meta,.row,#pitches'))grown.observe(el)
// The page shows itself when its letters and papers are ready and the film can be seen, and in any case soon.
sync();fonts.then(drawLogo)
Promise.race([Promise.all([dressUp(),fonts,scene.film?.ready]),new Promise(r=>setTimeout(r,2500))]).then(()=>{$('boot').remove();document.body.classList.remove('wait')})
padHint(false,true)
function press(){fx.wake();fx.play('tick')}
// Phones allow sound only after a touch. The match buttons do not go through press(), so every
// touch and key press also gives the sound effects their chance to start.
for(const type of ['touchend','click','keydown'])addEventListener(type,()=>{if(prefs.sound)fx.wake(type==='touchend')},{capture:true,passive:true})
fx.prepare()
// Online pause: either player can stop the match for both, for up to 30 seconds, twice a game.
const PAUSE=30,halt={until:0,mine:false,left:2,theirs:2}
const halted=()=>halt.until>performance.now()
function haltNote(){
  const secs=Math.max(0,Math.ceil((halt.until-performance.now())/1000))
  if(!halted())return t(halt.left?'The match keeps running while this menu is open.':'You have used both of your pauses. The match keeps running while this menu is open.')
  return t(halt.mine?'You paused the match for both players.':'Your opponent paused the match.')+' '+t('It resumes in <b>{n}</b> s.',{n:secs})+(halt.mine?' '+t('Pauses you have left: <b>{n}</b>.',{n:halt.left}):'')
}
function resume(tell){
  if(!halt.until)return
  halt.until=0
  if(tell)net.send({t:'resume'})
  if(dialog==='pause'){fromPause=false;close()}
}
function swap(step=1){press();prefs.pitch=(prefs.pitch+step+names.length)%names.length;sync()}
for(const el of all('.pitch'))el.onclick=()=>swap(el.dataset.pitch-prefs.pitch)
$('time').onclick=()=>{prefs.time=isNight()?0:1;sync();press()}
$('sound').onclick=()=>{prefs.sound=1-prefs.sound;sync();press()}
// Full screen. iPhones and in-app browsers cannot do it from a page, so there the button explains how.
const root=document.documentElement,canFull=!!(root.requestFullscreen||root.webkitRequestFullscreen)
const isTouch=()=>document.body.classList.contains('touch')
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
const installed=()=>!!navigator.standalone||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches
const noFull=()=>installed()||!canFull&&!isTouch()
async function fullscreen(on){
  try{
    if(!on)await (document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen())
    else{
      await (root.requestFullscreen?root.requestFullscreen({navigationUI:'hide'}):root.webkitRequestFullscreen())
      // Phones play best sideways. Browsers that refuse simply stay as they are.
      if(isTouch())await screen.orientation?.lock?.('landscape')
    }
  }catch{}
}
$('full').hidden=noFull()
$('full').onclick=()=>{
  press()
  if(canFull)fullscreen(!isFull());else open('fullscreen')
}
document.onfullscreenchange=document.onwebkitfullscreenchange=()=>$('full').innerHTML=icon(isFull()?'shrink':'expand')
$('lang').onclick=()=>{press();switchLang()}
$('settings').onclick=()=>{press();open('settings')}
$('how').onclick=()=>{press();open('controls')}
$('play').onclick=()=>start()
$('online').onclick=()=>{press();open('online')}
$('pause').onclick=()=>{press();open('pause')}
function setScreen(s){
  screen=s;const match=s==='game'
  document.body.classList.toggle('live',match);if(match)liveHud.prepare();else liveHud.stop()
  // Whoever leaves in the middle of a film takes nothing of it along.
  document.body.classList.remove('film','reel');fx.slow(0)
  $('home').hidden=match;$('game').hidden=$('hud').hidden=!match
  // In a match the language is changed from the pause menu.
  $('settings').hidden=$('lang').hidden=match;$('pause').hidden=!match
  $('full').hidden=noFull();if(!match){paintTitle();drawLogo()}
}
function close(){
  listen=null;dialog='';$('overlay').hidden=true;$('dialog').replaceChildren()
  old=performance.now();acc=0;fromPause=false
}
const layoutBtn=()=>document.body.classList.contains('touch')?btn('layout',t('Button layout')):''
const layNotes=['Shoot in the corner, Pass beside it, the others above them.','The buttons fan out around your thumb, with Dash at the top of the arc.','Four buttons in a cross like a gamepad: Pass below, Shoot right, Skill left, Lob above. Dash and Through above them.','Only the four you need most: Pass, Shoot, Skill and Dash.']
function btn(id,text,primary=false){return '<button id="'+id+'" class="dialogBtn '+(primary?'primary':'')+'">'+text+'</button>'}
function choice(name,key,opts,now=prefs[key]){
  return '<label>'+t(name)+'</label><div class="choice">'+opts.map(([v,l])=>'<button data-opt="'+key+'" data-val="'+v+'" class="'+(now===v?'on':'')+'">'+t(l,{n:v})+'</button>').join('')+'</div>'
}
const langChoice=()=>'<label>'+t('Language')+'</label><div class="choice">'+languages.map(([v,l])=>'<button data-lang="'+v+'" lang="'+v+'" class="'+(lang()===v?'on':'')+'">'+l+'</button>').join('')+'</div>'
// Changes the language of everything on screen at once: the page, the logo, an open menu and a running match.
function switchLang(l=lang()==='bn'?'en':'bn'){
  if(l===lang())return
  prefs.lang=l
  // The choice now counts for more than a ?lang= in the address, so that goes.
  if(asked)try{const u=new URL(location.href);u.searchParams.delete('lang');history.replaceState(history.state,'',u)}catch{}
  useLang(l);sync();showLive();partyLabels();padHint(pad.active,true);relabelInstall()
  // The words come first, the big lettering a moment after them.
  setTimeout(()=>fonts.then(drawLogo),40)
  if(game){promptText();announceText();hud()}
  if(!dialog)return
  const code=$('code')?.value,typed=$('server')?.value,pause=fromPause
  open(dialog);fromPause=pause
  if(code)$('code').value=code
  if(typed!==undefined)$('server').value=typed
  if(said)status(said)
  ;(document.querySelector('#dialog [data-lang].on')||$('langHere'))?.focus({preventScroll:true})
}
function back(){
  // While the match is paused for both players, only the one who paused it can resume early.
  if(dialog==='pause'&&halted()){if(halt.mine){press();resume(true)}return}
  press();listen=null
  if(dialog==='online')net.close()
  if(dialog==='end')goHome()
  else if(fromPause&&dialog!=='pause')open('pause')
  else close()
}
// 3 is the default for new players. A saved choice keeps its number, so nobody's camera changes by itself.
const cameraChoice=()=>choice('Camera','wide',[[3,'Live'],[2,'Street'],[0,'Follow'],[1,'Wide']])
const graphicsChoice=()=>choice('Graphics','gfx',[[0,'Auto'],[1,'Low'],[2,'Medium'],[3,'High']])
function open(id){
  if(id==='pause'&&(game?.phase==='end'||screen!=='game'))return
  if(id!=='online'&&dialog==='online'&&!game)net.close()
  if(game)hushJoy()
  if(id==='pause'&&net.role&&game&&!dialog&&!halted()&&halt.left>0){
    halt.left--;halt.mine=true;halt.until=performance.now()+PAUSE*1000;net.still();net.send({t:'pause'})
  }
  if(id==='pause')fromPause=true
  clearKeys();if(id==='online'&&dialog!==id)said=null
  dialog=$('dialog').dataset.page=id
  if(id!=='controls')listen=null
  $('overlay').hidden=false
  const titles={controls:'Controls',settings:'Match settings',pause:net.role&&!halted()?'Match menu':'Paused',end:'Full time',oops:'3D unavailable',online:'Play online',gone:'Match ended',fullscreen:'Full screen',touch:'Touch controls'}
  let content=''
  if(id==='controls'){
    const touch=document.body.classList.contains('touch')
    content='<p>'+t('You play in <strong>green</strong>. Attack the goal on the right. The yellow marker shows who you control.')+'</p>'
    const typing=!touch&&!pad.active
    if(typing){
      // Keyboard: every key is a button. Click it, then press the key to use instead.
      content+='<p class="note">'+t(listen?'Press the new key now. <kbd>Backspace</kbd> clears it, <kbd>Esc</kbd> cancels.':'Click a key to change it. Your keys are saved in this browser. <kbd>Esc</kbd> pauses.')+'</p><div class="keys">'
      for(const [a,title] of actions)content+='<div class="control">'+t(title)+'<div>'+[0,1].map(i=>{
        const on=listen&&listen.a===a&&listen.i===i
        return '<button class="key'+(on?' wait':'')+(prefs.keys[a][i]||on?'':' none')+'" data-act="'+a+'" data-slot="'+i+'" aria-label="'+t('{title}, key {n}',{title:t(title),n:i+1})+'">'+(on?t('Press a key'):keyName(prefs.keys[a][i])||'+')+'</button>'
      }).join('')+'</div></div>'
      content+='</div>'
    }else{
      const list=[['Move & aim','Left thumb','Left stick'],['Dash / Run','Dash','RT'],['Pass / Switch player','Pass','A'],['Shoot / Win the ball','Shoot','B'],['Skill / Slide tackle','Skill','X'],['Lob','Lob','Y'],['Through ball','Through','RB'],['Camera','Pause menu','Pause menu'],['Pause','Ⅱ','Start']]
      for(const [a,d,p] of list){
        content+='<div class="control">'+t(a)+'<div><kbd>'+t(touch?d:p)+'</kbd></div></div>'
      }
    }
    const buttons=['pass','shoot','skill','lob','through','dash'],shown=touch?['Pass','Shoot','Skill','Lob','Through','Dash'].map(a=>t(a)):pad.active?['A','B','X','Y','RB','RT']:buttons.map(a=>keyOf(a))
    const names={...Object.fromEntries(buttons.map((a,i)=>[a,shown[i]])),up:touch||pad.active?'↑':keyOf('up'),down:touch||pad.active?'↓':keyOf('down'),keys:t(pad.active?'X, Y, B, LB or RB':'1 to 5')}
    // On a phone some buttons have other names while the others have the ball.
    const off=touch?{...names,shoot:t('Press'),skill:t('Tackle'),pass:t('Switch')}:names
    // What the keys are good for: short, each under a title of its own.
    content+='<div class="tips">'+[
      ['Shoot','Hold <strong>{shoot}</strong>: a football rolls along the bar under your player. Let go when it is in the <strong>gold</strong>, and the shot is perfect: it even bends round a defender. Hold on too long, and it goes over the goal. A quick tap is a low shot.'],
      ['Aim','While you hold <strong>{shoot}</strong>, <strong>{up}</strong> and <strong>{down}</strong> move the mark on the goal from post to post. After the shot they bend the ball in the air.'],
      ['Out of the air','Hold <strong>{shoot}</strong> while a pass or a lob is on its way, and your player strikes it without taking it down first: a volley, a header, or a bicycle kick when you steer away from the goal. Let go in the <strong>gold</strong>, and you see the bicycle kick in slow motion.'],
      ['Skill','A <strong>!</strong> over an opponent means that a tackle is coming. When it turns <strong>gold</strong>, press <strong>{skill}</strong>: your player gets past with a perfect street move, a different one every time, and you see it in slow motion. With nobody near you show a trick.'],
      ['Pass','<strong>{pass}</strong> goes to the friend with the white ring. Steer to choose another one. <strong>{through}</strong> plays the ball ahead of a runner, <strong>{lob}</strong> sends it through the air.'],
      ['Throw-ins and corners','Over the side line it is a <strong>throw-in</strong>. Off an opponent and over the goal line behind him it is a <strong>corner</strong>. Press <strong>{pass}</strong>: the ball goes to the friend with the white ring, from a corner high in front of the goal. Hold <strong>{shoot}</strong> while it comes, for a header or a volley.'],
      ['Win the ball','Hold <strong>{shoot}</strong>: your player runs after the ball and takes it. Near the ball a ring closes in on it. When the ring is <strong>gold</strong>, press <strong>{skill}</strong> for a perfect tackle in slow motion. At any other time it is only a slide. <strong>{pass}</strong> takes another player.'],
      ['Dash','Tap <strong>{dash}</strong> for a quick dash, hold it to run faster. Both cost breath: that is the bar over your player.'],
      ['Even at the end?','Then the next goal wins.'],
      ['Goalkeeper','With the ball in the goalkeeper’s hands <strong>{pass}</strong> throws it, <strong>{shoot}</strong> puts it down and <strong>{lob}</strong> kicks it long.'],
      ['After a goal',touch?'Choose one of five celebrations, or go on to another one. There are fourteen: every goal brings other ones.':'Choose one of five celebrations with <strong>{keys}</strong>, or go on to another one. There are fourteen: every goal brings other ones.']
    ].map(([title,text])=>'<section><h3>'+t(title)+'</h3><p>'+t(text,title==='Win the ball'?off:names)+'</p></section>').join('')+'</div>'+
      btn('okay',t('Got it'),true)+(typing?btn('resetKeys',t('Default keys')):'')+(touch?btn('layout',t('Button layout')):'')
  }
  if(id==='touch'){
    // A small picture of the screen shows where the buttons of the chosen layout sit.
    content='<div class="touchGrid"><div><div class="pads" aria-hidden="true"><i></i>'+[['dash','Dash'],['skill','Skill'],['lob','Lob'],['through','Through'],['pass','Pass'],['shoot','Shoot']].map(([k,text])=>'<span data-pad="'+k+'">'+t(text)+'</span>').join('')+'</div><p id="layNote" class="note"></p></div><div>'+
      choice('Layout','lay',[[0,'Classic'],[1,'Arc'],[2,'Diamond'],[3,'Simple']])+
      choice('Button size','padSize',[[0,'Small'],[1,'Normal'],[2,'Large']])+choice('Buttons on the','hand',[[0,'Right'],[1,'Left']])+'</div></div>'+btn('okay',t('Done'),true)
  }
  if(id==='settings'){
    content='<div class="sheetGrid"><div>'+choice('Match length','minutes',[1,3,5].map(n=>[n,'{n} min']))+choice('Difficulty','level',[[0,'Easy'],[1,'Normal'],[2,'Hard']])+graphicsChoice()+'</div><div>'+cameraChoice()+choice('Time','time',[[0,'Day'],[1,'Night']],isNight()?1:0)+choice('Shouts','voice',[[0,'Off'],[1,'Clean'],[2,'Street#shout']])+langChoice()+'</div></div><div class="buttons">'+btn('okay',t('Done'),true)+layoutBtn()+'</div>'
  }
  if(id==='online'){
    content='<p id="netStatus">'+t('Play a friend, each on your own device. One of you creates a room and shares the four-letter code.')+'</p>'+
      '<p id="liveNote"'+(live?'':' hidden')+'><em></em><span id="liveLine">'+liveText()+'</span></p>'+
      (askServer?'<label for="server">'+t('Server address')+'</label><input id="server" class="field" spellcheck="false" autocomplete="off" placeholder="'+wsUrl('')+'" value="'+(prefs.server||'').replace(/"/g,'')+'">':'')+
      btn('quick',t('Quick match'),true)+btn('makeRoom',t('Create room'))+
      '<div class="join"><input id="code" class="field" maxlength="4" autocomplete="off" spellcheck="false" placeholder="'+t('CODE')+'" aria-label="'+t('Room code')+'"><button id="join" class="dialogBtn">'+t('Join room')+'</button></div>'
  }
  if(id==='gone')content='<p>'+(fromPause?'':t('Your opponent left or the connection dropped.'))+'</p>'+btn('okay',t('Main menu'),true)
  if(id==='pause'&&net.role){
    content='<div class="pauseGrid"><div><div class="eyebrow">'+t('Online match')+' &nbsp;·&nbsp; '+$('clock').textContent+'</div><p id="haltNote">'+haltNote()+'</p>'+cameraChoice()+graphicsChoice()+'</div><div>'+(halted()&&!halt.mine?'':btn('okay',icon('play')+' '+t(halted()?'Resume now':'Back to match'),true))+btn('instructions',icon('pad')+' '+t('Controls'))+layoutBtn()+btn('homeBtn',t('Leave match'))+'</div></div>'
  }else if(id==='pause'){
    content='<div class="pauseGrid"><div><div class="eyebrow">'+pitchName(prefs.pitch)+' &nbsp;·&nbsp; '+$('clock').textContent+'</div>'+cameraChoice()+graphicsChoice()+'</div><div>'+btn('okay',icon('play')+' '+t('Resume'),true)+btn('instructions',icon('pad')+' '+t('Controls'))+layoutBtn()+btn('again',t('Restart match'))+btn('homeBtn',t('Main menu'))+'</div></div>'
  }
  if(id==='end'){
    const me=game.side,[a,b]=[game.points[me],game.points[1-me]],[m,n]=[game.stats[me],game.stats[1-me]]
    const mine=x=>x[me],theirs=x=>x[1-me],sides=[t('Shobuj'),t('Lal')]
    const pct=Math.round(100*m.hold/(m.hold+n.hold||1))
    const row=(v,title,r,head=false)=>'<div class="stat'+(head?' head'+(me?' theirs':''):'')+'"><b>'+num(v)+'</b><span>'+t(title)+'</span><b>'+num(r)+'</b></div>'
    content='<div class="eyebrow">'+pitchName(game.venue)+'</div><div class="stamp '+(a===b?'even':a>b?'won':'')+'">'+(a===b?t('Draw'):a>b?t('You win!'):t('{team} wins',{team:sides[1-me]}))+'</div>'+row(sides[me],'vs',sides[1-me],true)+row(a,'Goals',b,true)+row(m.shots,'Shots',n.shots)+row(m.perfect,'Perfect shots',n.perfect)+row(mine(game.saves),'Saves',theirs(game.saves))+row(m.won,'Balls won',n.won)+[['Shots out of the air',[0,1].map(i=>game.volleys[i]+game.headers[i]+game.bikes[i])],['Street tricks',game.stats.map(s=>s.tricks)]].map(([title,v])=>v[0]||v[1]?row(mine(v),title,theirs(v)):'').join('')+row(m.passes,'Passes',n.passes)+row(pct+'%','Possession',100-pct+'%')+skillNote()+'<div class="buttons">'+(game.mirror?'<p>'+t('Waiting for the host to start a rematch.')+'</p>':btn('again',t(net.role?'Rematch':'Play again'),true))+btn('homeBtn',t('Main menu'))+'</div>'
  }
  if(id==='fullscreen')content='<p>'+['This browser cannot switch a page to full screen.','<strong>iPhone:</strong> in Safari, tap Share, choose <strong>Add to Home Screen</strong>, then open Goli Football from its icon. It starts full screen.','<strong>Inside another app</strong> such as Messenger or Facebook: open the link in Chrome or Safari first.'].map(s=>t(s)).join('</p><p>')+'</p>'+btn('okay',t('OK'),true)
  if(id==='oops')content='<p>'+t('This game needs WebGL 2. Enable graphics acceleration in Chrome or Edge, then reopen the game.')+'</p>'+btn('okay',t('Back'),true)
  $('dialog').innerHTML='<button id="close" class="round" aria-label="'+t('Close')+'">'+icon('close')+'</button>'+(id==='pause'?'<button id="langHere" class="round" lang="'+$('lang').lang+'" title="'+$('lang').title+'" aria-label="'+$('lang').title+'">'+$('lang').textContent+'</button>':'')+'<h2 id="heading">'+t(titles[id])+'</h2>'+content
  $('close').onclick=back
  if($('langHere'))$('langHere').onclick=()=>{press();switchLang()}
  for(const el of all('#dialog [data-lang]'))el.onclick=()=>{press();switchLang(el.dataset.lang)}
  if($('layNote'))$('layNote').textContent=t(layNotes[prefs.lay])
  for(const el of all('#dialog .key'))el.onclick=()=>{press();listen={a:el.dataset.act,i:+el.dataset.slot};open('controls')}
  const hooks={okay:id==='gone'?goHome:back,instructions:()=>open('controls'),layout:()=>{const pause=fromPause;open('touch');fromPause=pause},resetKeys:()=>{press();prefs.keys={};rebind();sync();padHint(pad.active,true);open('controls')},again:()=>net.role==='host'?start('host',net.agreed):start(),homeBtn:goHome,quick:()=>seek({t:'quick'}),makeRoom:()=>seek({t:'host'}),join:()=>seek({t:'join',code:$('code').value})}
  for(const [name,fn] of Object.entries(hooks))if($(name))$(name).onclick=fn
  for(const el of all('[data-opt]'))el.onclick=()=>{
    const key=el.dataset.opt;press();prefs[key]=+el.dataset.val;sync()
    for(const b of el.parentElement.children)b.classList.toggle('on',b===el)
    if($('layNote'))$('layNote').textContent=t(layNotes[prefs.lay])
  }
  ;(listen&&document.querySelector('#dialog .key.wait')||$('okay')||$('again')||$('quick')||$('instructions')||$('close')).focus({preventScroll:true})
}
$('overlay').onclick=e=>{if(e.target===$('overlay'))back()}
function goHome(){cancelAnimationFrame(anim);net.close();halt.until=0;close();clearKeys();setScreen('home');game=null}
// ---- Online play
// The room server comes from a ?server= link, or is the one built into this copy. Only a copy built
// without one asks for an address.
const query=new URLSearchParams(location.search)
const linked=(query.get('server')||'').trim(),askServer=!linked&&!DEFAULT_SERVER
// A link ending in ?direct=0 keeps all traffic on the room server, for networks where the direct link misbehaves.
net.useDirect=query.get('direct')!=='0'
// The match runs on the host's device, so a computer outranks a phone, and more processor cores win a tie.
const power=()=>(matchMedia('(pointer: coarse)').matches?0:10)+Math.min(9,(navigator.hardwareConcurrency||4)/2)
function wsUrl(typed=prefs.server){
  const v=linked||DEFAULT_SERVER||(typed||'').trim()
  if(v)return /^wss?:\/\//.test(v)?v:(/^https:/.test(v)?'wss://':'ws://')+v.replace(/^https?:\/\//,'')
  return location.protocol==='https:'?'wss://'+location.host:location.protocol==='http:'?'ws://'+location.host:'ws://localhost:8787'
}
// The line at the top of the Online menu. The last one is kept so that it can be said again in the other language.
let said=null
function status(text,values){
  said=Array.isArray(text)?text:[text,values]
  const [s,v]=said
  if($('netStatus'))$('netStatus').textContent=t(s,v?.error?{...v,error:t(v.error)}:v)
}
// ---- Live player count
// While the game is open it tells the room server "here" every 15 seconds, with an id made up for
// this visit only, and the server answers with how many games are open. Copies run by a test do not count.
const liveBase=linked||(!DIAGNOSTIC&&!navigator.webdriver&&(DEFAULT_SERVER||location.protocol!=='file:'))?wsUrl().replace(/^ws/,'http'):''
const visit=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('')
let live=null,liveFails=0,liveTimer=0,liveBusy=false
const liveText=()=>!live?'':t(live.online<2?'You are the only player online right now.':live.playing?'{n} players online now, {m} in a match.':'{n} players online now.',{n:live.online,m:live.playing})
function showLive(){
  $('live').hidden=$('liveGap').hidden=!live
  if(live)set('liveCount',t(live.online===1?'{n} player online':'{n} players online',{n:live.online}))
  if($('liveNote')){$('liveNote').hidden=!live;set('liveLine',liveText())}
}
async function pingLive(){
  if(!liveBase||liveBusy||document.hidden)return
  clearTimeout(liveTimer);liveBusy=true
  const stop=new AbortController(),limit=setTimeout(()=>stop.abort(),8000)
  try{
    const r=await fetch(liveBase+'/here?id='+visit+'&s='+(game?1:0),{signal:stop.signal,cache:'no-store'})
    const d=await r.json()
    if(!r.ok||!(d.online>=1))throw Error('no count')
    live=d;liveFails=0
  }catch{
    // A sleeping server takes a while to answer the first time. Two misses in a row hide the number.
    if(++liveFails>1)live=null
  }
  clearTimeout(limit);liveBusy=false;showLive()
  liveTimer=setTimeout(pingLive,liveFails?5000:15000)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)pingLive()})
addEventListener('pagehide',()=>{if(liveBase)navigator.sendBeacon?.(liveBase+'/bye?id='+visit)})
addEventListener('pageshow',e=>{if(e.persisted)pingLive()})
pingLive()
async function seek(request){
  press()
  if($('server')){prefs.server=$('server').value.trim();sync()}
  if(request.t==='join'&&request.code.trim().length<4){status('Enter the four-letter room code.');return}
  status('Connecting…')
  net.score=power();net.cfg={pitch:prefs.pitch,minutes:prefs.minutes}
  try{
    if(!net.live)await net.open(wsUrl())
    net.send(request)
  }catch{status(askServer?'Could not reach the server at {url}. Check the address and that the server is running.':'Could not reach the game server. It may be waking up: wait a minute and try again.',{url:wsUrl()})}
}
function onNet(t,m){
  if(t==='room')status('Room code: {code}. Share it with your friend. Waiting for them to join…',{code:m.code})
  if(t==='wait')status('Looking for an opponent…')
  if(t==='error')status('{error}. Check the code and try again.',{error:String(m.msg)})
  if(t==='start'){
    if(m.role==='host')start('host',m.cfg)
    else status('Connected. Waiting for kick-off…')
  }
  if(t==='cfg'&&net.role==='guest')start('guest',m)
  if(t==='s'&&game?.mirror){decode(game,m);settle(game,m.a)}
  // Match events arrive inside a snapshot through the server, or on their own over the direct link.
  if((t==='s'||t==='e')&&game?.mirror)for(const [e,kind,v] of m.ev||[])events(e,kind==='b'?game.b:kind==='p'?game.players[v]:v)
  if(t==='pause'&&game&&halt.theirs>0){
    halt.theirs--
    net.still()
    if(!halted()){halt.mine=false;halt.until=performance.now()+PAUSE*1000;fromPause=false;dialog='';open('pause')}
  }
  if(t==='resume'&&game)resume(false)
  if(t==='a'&&net.role==='host'&&game&&!halted()){const k=heard(m);if(k)game.action(m.a,k,1)}
  if(t==='a'&&m.a==='celebrate'&&net.role==='host'&&game&&!halted())game.celebrate(String(m.c),1)
  if(t==='old'){net.close();status('You and your friend have different versions of the game. Both of you: reload the page, then try again.')}
  if(t==='left'||t==='closed'&&m){
    if(game){fromPause=false;halt.until=0;cancelAnimationFrame(anim);net.close();clearKeys();setScreen('home');game=null;open('gone')}
    else if(dialog==='online')status(t==='left'?'Your opponent left. Try again.':'Connection closed.')
  }
}
const joystick=$('stick')
function clearKeys(){
  keys.clear();touchKeys.clear();stick.x=stick.z=0;stick.id=null
  // Whoever is interrupted while he holds Shoot does not shoot.
  held.clear();if(game?.down[game.side]){game.down[game.side]=null;if(game.mirror)net.send({t:'a',a:'cancel'})}
  $('stick').firstElementChild.style.transform=''
  joystick.classList.remove('on');joystick.style.left=joystick.style.top=joystick.style.bottom=''
  for(const b of all('[data-key]'))b.classList.remove('down')
}
function input(){
  const down=a=>+prefs.keys[a].some(k=>k&&keys.has(k))
  let x=down('right')-down('left')+stick.x+pad.x,z=down('down')-down('up')+stick.z+pad.z
  const d=Math.max(1,Math.hypot(x,z))
  return {x:x/d,z:z/d,sprint:!!down('dash')||touchKeys.has('dash')||!!pad.buttons[7]||!!pad.buttons[6]}
}
// What a press would be good for right now (see chance in match.mjs).
const ripe={what:'',until:0,rung:'',foe:null}
// Shoot is held: by which key, finger or gamepad.
const held=new Set()
/** A button goes down. by: what holds it, for the one that counts how long. */
function action(a,by=''){
  if(dialog||!game||!$('loading').hidden)return
  // Somebody in a hurry: on with the replay, the celebration or the kick-off of the others.
  if(game.hurry())return
  if(a==='shoot'){held.add(by);if(held.size>1)return}
  tell(a)
}
/** And comes up again. */
function release(a,by=''){if(a==='shoot'&&held.delete(by)&&!held.size&&game&&!dialog)tell('strike')}
function tell(a){
  const k=input()
  if(!game.mirror)game.action(a,k,game.side)
  else net.send(told(game,a,k,net.rtt/1000))
}
// ---- Goal celebrations. The side that scored is offered five of the fourteen, other ones after every goal, and that a moment after it, so
// a thumb still tapping Shoot does not pick one by accident. They stay while one is on: he may go on to another one.
const party={keys:[],want:'',until:0,told:0},PADS=[[2,'X'],[3,'Y'],[1,'B'],[4,'LB'],[5,'RB']]
$('celebrate').innerHTML=PADS.map((_,i)=>'<button data-party="'+i+'"><kbd></kbd><span></span></button>').join('')
const partyButtons=[...all('[data-party]')]
// On the round buttons of a phone the letters are as large as the longest word allows.
function partyLabels(){for(const [i,el] of partyButtons.entries()){const text=party.keys[i]?t(CELEBRATIONS[party.keys[i]].label):'';el.lastChild.textContent=text;if(!text)el.removeAttribute('style');else el.style.setProperty('--f',clamp(1.58/Math.max(...text.split(' ').map(w=>w.length)),.17,.29).toFixed(3))}}
function picking(){return !!game&&game.phase==='goal'&&game.goalTeam===game.side&&party.keys.length>0&&choosing(game)}
function celebrate(i){
  const kind=party.keys[i]
  if(dialog||!kind||!picking()||halted())return
  if(game.mirror)net.send({t:'a',a:'celebrate',c:kind})
  else if(!game.celebrate(kind,game.side))return
  // The button lights up at once, not only when he begins.
  party.want=kind;party.until=performance.now()+900
  hud()
}
// What a celebration sounds like, and what he shouts, worked out from how long it has been going on. So both sides of an online match have it.
const joy={p:null,kind:'',at:0,music:''}
function hearJoy(){
  const p=game.phase==='goal'&&game.players.find(p=>p.cel)||null
  if(p!==joy.p||(p?.cel||'')!==joy.kind||p&&p.celT<joy.at-.6){
    if(joy.music)hushJoy()
    // What he shouted for the one before does not belong to the next.
    if(p&&joy.kind&&bubble.p===joy.p)bubble.until=0
    Object.assign(joy,{p,kind:p?.cel||'',at:-1})
  }
  if(!p)return
  const tune=MUSIC[p.cel];if(tune&&!joy.music&&!dialog){joy.music=tune;fx.tune(tune,Math.max(0,p.celT-.05),8)}
  for(const [at,what] of CUES[p.cel])if(at>joy.at&&at<=p.celT){
    if(what[0]==='+')shout(what.slice(1),p);else fx.play(what)
    if(what==='snap'){$('snap').hidden=true;$('snap').offsetWidth;$('snap').hidden=false}
  }
  joy.at=Math.max(joy.at,p.celT)
}
function hushJoy(){joy.music='';fx.quiet()}
for(const [i,el] of partyButtons.entries()){
  el.onpointerdown=e=>{e.preventDefault();celebrate(i)}
  el.onclick=()=>celebrate(i)
  el.oncontextmenu=e=>e.preventDefault()
}
// ---- Over the running match: the bar of a shot, the mark on the goal, short words (live-hud.mjs).
const liveHud=new LiveHud($('over')),buzz=v=>{try{navigator.vibrate?.(v)}catch{}}
// The skill moves and shots he has done in this match: how many stars they had, and the best one of them. Every one he has ever done is kept in prefs.moves.
const tricks={game:null,stars:0,best:null},knack=id=>SKILLS.get(id)||SHOTS.get(id),KNACKS=SKILLS.size+SHOTS.size
const skillName=s=>s.name[+(lang()==='bn')]
const skillNote=()=>tricks.game===game&&tricks.best?'<p class="best"><span>'+t('Your best move:')+' <strong>'+skillName(tricks.best)+'</strong> <i aria-label="'+num(tricks.best.stars)+'">'+'★'.repeat(tricks.best.stars)+'</i></span><span>'+t('Stars in this match: {n}',{n:'<strong>'+num(tricks.stars)+'</strong>'})+'</span><span>'+t('Moves found: {n}',{n:'<strong>'+num(prefs.moves.length+'/'+KNACKS)+'</strong>'})+'</span></p>':''
// One of them is done: its name comes up over the player's head, or in a montage under the picture.
function shown(id,p){
  const s=knack(id);if(!s)return
  if(view.director.near)caption(skillName(s)+'!','★'.repeat(s.stars));else popUp(p,skillName(s)+'!',1150)
  if(p.team!==game.side)return
  fx.stars(s.stars);const have=prefs.moves=(Array.isArray(prefs.moves)?prefs.moves:[]).filter(knack);if(!have.includes(id)){have.push(id);sync()}
  if(tricks.game!==game)Object.assign(tricks,{game,stars:0,best:null})
  tricks.stars+=s.stars;if(!(tricks.best?.stars>s.stars))tricks.best=s
}
// The first matches: a line under the score says what to press, when there is occasion for it, until he has done it a few times. How often is kept in his browser under
// these names: when a rule has changed its line gets a new one, and everybody sees it again.
const LESSONS={
  shoot:['Hold {shoot} to shoot. Let go in the gold!',g=>g.owner===g.user&&X-g.b.x*g.user.dir<13],
  press:['Hold {shoot} to win the ball',g=>g.owner&&g.owner.team!==g.side&&!g.owner.hands],
  beat:['A golden ! means: press {skill} now!',g=>!!attacker(g,g.user)],
  tackle:['When the ring is gold: {skill}!',g=>!!g.ring[g.side]],
  pass:['{pass} passes to the white ring',g=>g.owner===g.user&&g.user.held>.5]}
const coach={id:'',until:0,rest:0}
function learnt(id){const have=prefs.learnt=prefs.learnt&&typeof prefs.learnt==='object'?prefs.learnt:{};have[id]=(have[id]|0)+1;if(coach.id===id)coach.until=0;if(have[id]<5)sync()}
function teach(ms){
  const on=game.phase==='play'&&!dialog;if(coach.id&&(!on||ms>coach.until||!LESSONS[coach.id][1](game)&&ms>coach.until-3600)){coach.id='';coach.rest=ms+1500}
  // What has to be pressed at the right moment comes before anything else.
  if(on)for(const id of ['beat','tackle'])if(coach.id!==id&&(prefs.learnt?.[id]|0)<3&&LESSONS[id][1](game)){coach.id=id;coach.until=ms+4500}
  if(!coach.id&&on&&ms>coach.rest)for(const [id,[,when]] of Object.entries(LESSONS))if((prefs.learnt?.[id]|0)<3&&when(game)){coach.id=id;coach.until=ms+4500;break}
  hide('coach',!coach.id);if(!coach.id)return
  const touch=isTouch(),off=coach.id==='press'||coach.id==='tackle',names=touch?{pass:t('Pass'),shoot:t(off?'Press':'Shoot'),skill:t(off?'Tackle':'Skill')}:pad.active?{pass:'A',shoot:'B',skill:'X'}:{pass:keyOf('pass'),shoot:keyOf('shoot'),skill:keyOf('skill')},text=t(LESSONS[coach.id][0],Object.fromEntries(Object.entries(names).map(([k,v])=>[k,'<kbd>'+v+'</kbd>'])))
  if(coach.text!==text){coach.text=text;$('coach').innerHTML=text}
}
function handleKey(e){
  const k=e.code
  if(listen&&dialog==='controls'){
    // Changing a key: the next key pressed takes the place of the old one.
    e.preventDefault()
    if(e.repeat)return
    const {a,i}=listen
    if(k==='Escape'){}
    else if(k==='Backspace'||k==='Delete')prefs.keys[a][i]=''
    else if(usable(k))assign(a,i,k)
    else return
    listen=null;rebind();sync();padHint(false,true);open('controls')
    return
  }
  if(e.ctrlKey||e.altKey||e.metaKey)return
  padHint(false)
  if(!$('loading').hidden)return
  if(dialog&&k==='Tab'){
    e.preventDefault()
    const buttons=[...all('#dialog button')],i=buttons.indexOf(document.activeElement)
    buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus()
    return
  }
  if(k==='Escape'||k==='KeyP'&&game&&!bound.has(k)){
    if(e.repeat)return
    e.preventDefault()
    if(dialog)back();else if(game)open('pause')
    return
  }
  if(dialog)return
  if(!game){
    if(k==='ArrowLeft'||k==='ArrowRight')swap(k==='ArrowLeft'?-1:1)
    if(k==='Enter'&&document.activeElement===document.body)start()
    return
  }
  // While the celebrations are on offer, 1 to 5 choose one whatever else they are set to.
  const pick=/^(?:Digit|Numpad)([1-9])$/.exec(k)
  if(pick&&picking()&&party.keys[pick[1]-1]){e.preventDefault();if(!e.repeat)celebrate(pick[1]-1);return}
  const a=bound.get(k)
  if(!a)return
  e.preventDefault();if(e.repeat)return
  if(a==='camera'){prefs.wide=({3:2,2:0,0:1})[prefs.wide]??3;sync();return}
  keys.add(k)
  if(!ways.includes(a))action(a,k)
}
addEventListener('keydown',handleKey)
addEventListener('keyup',e=>{keys.delete(e.code);release(bound.get(e.code),e.code)})
function autoPause(){if(game&&!dialog&&!net.role&&$('loading').hidden)open('pause');clearKeys()}
addEventListener('blur',autoPause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()})
addEventListener('resize',()=>{paintTitle();view?.resize();liveHud.resize();$('full').hidden=noFull();repaint()})
// Another size or another picture setting empties the canvas. Behind a menu nothing is drawn, so the picture of this moment is drawn again.
function repaint(){if(game&&dialog&&!net.role&&view?.scene&&$('loading').hidden){view.draw(0,performance.now()/1000,prefs.wide);hud()}else if(!game)scene.repaint()}
// Phones must never zoom the page: fast taps on the match buttons read as a double tap, and two
// thumbs on the screen read as a pinch. iPhones ignore the page's request not to zoom, so every
// gesture that could start one is stopped here.
let lastTap=0
const answered=quickButtons()
addEventListener('touchend',e=>{
  const el=e.target,quick=e.timeStamp-lastTap<450
  lastTap=e.timeStamp
  if(!el?.closest||el.closest('input,textarea,select'))return
  // In a match every touch belongs to the game, which reads it through pointer events.
  if(el.closest('#hud')||el.id==='game'){if(e.cancelable)e.preventDefault();return}
  if(answered(e)||!quick||!e.cancelable)return
  // The second of two fast taps anywhere else would zoom. Stop it, and press the button it was on.
  e.preventDefault()
  el.closest('button')?.click()
},{passive:false})
addEventListener('touchmove',e=>{
  // One finger may scroll a menu. Nothing else moves the page, and two fingers never pinch it.
  if(e.cancelable&&(e.touches.length>1||!e.target.closest?.('#dialog')))e.preventDefault()
},{passive:false})
for(const type of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(type,e=>e.preventDefault(),{passive:false})
// If the page is zoomed all the same, put it back: rewriting the viewport setting resets the zoom.
window.visualViewport?.addEventListener('resize',()=>{
  if(visualViewport.scale<1.01)return
  const meta=document.querySelector('meta[name=viewport]'),content=meta.content
  meta.content=content+',maximum-scale=1.0001'
  requestAnimationFrame(()=>{meta.content=content})
})
if(matchMedia('(pointer: coarse)').matches)document.body.classList.add('touch')
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){document.body.classList.add('touch');$('full').hidden=noFull()}},{capture:true})
$('full').hidden=noFull()
// A tap anywhere is enough to get on with the replay of a goal: its buttons are away then.
$('game').addEventListener('pointerdown',()=>{if(game&&!dialog&&view?.replay.on)game.hurry()})
// The left thumb can land anywhere on its half of the screen. The stick appears under it and
// follows if the thumb drags past the rim, so it never has to be found by feel.
const zone=$('zone')
function placeStick(){
  joystick.style.left=stick.cx-joystick.offsetWidth/2+'px';joystick.style.top=stick.cy-joystick.offsetHeight/2+'px';joystick.style.bottom='auto'
}
function steer(e){
  if(e.pointerId!==stick.id)return
  const r=joystick.offsetWidth*.5,x=e.clientX-stick.cx,z=e.clientY-stick.cy
  const d=Math.hypot(x,z),m=Math.max(r*.6,d)
  stick.x=d<5?0:x/m;stick.z=d<5?0:z/m
  if(d>r){stick.cx+=x*(1-r/d);stick.cy+=z*(1-r/d);placeStick()}
  joystick.firstElementChild.style.transform='translate('+stick.x*71+'%,'+stick.z*71+'%)'
}
zone.onpointerdown=e=>{
  stick.id=e.pointerId;zone.setPointerCapture(e.pointerId)
  stick.cx=e.clientX;stick.cy=e.clientY;placeStick();joystick.classList.add('on');steer(e)
}
zone.onpointermove=steer
zone.onpointerup=zone.onlostpointercapture=e=>{
  if(stick.id!==e.pointerId)return
  stick.x=stick.z=0;stick.id=null;joystick.firstElementChild.style.transform=''
  joystick.classList.remove('on');joystick.style.left=joystick.style.top=joystick.style.bottom=''
}
for(const el of all('[data-key]')){
  const a=el.dataset.key
  el.onpointerdown=e=>{
    el.setPointerCapture(e.pointerId);touchKeys.add(a);el.classList.add('down');action(a,'finger')
  }
  el.onpointerup=el.onlostpointercapture=e=>{
    if(touchKeys.delete(a)){el.classList.remove('down');release(a,'finger')}
  }
  el.oncontextmenu=e=>e.preventDefault()
}
// Bangla shouts of the side this player is on, in a bubble over whoever says it.
const calls={callPass:'pass',callHere:'here',callShoot:'shoot'},bubble={p:null,from:0,until:0,w:0,h:0,on:false}
function shout(key,p){
  const text=p&&line(key,prefs.voice);if(!text)return
  const e=$('shout'),ms=performance.now();e.textContent=text;e.classList.toggle('jeer',key==='miss')
  // It is measured once, and shown when there is room for it.
  e.hidden=false;Object.assign(bubble,{p,from:ms,until:ms+1500,w:e.offsetWidth,h:e.offsetHeight,on:false});e.hidden=true
}
// What there is to say about a miss or a save a friend says: the nearest one who is in the picture and has no word over the head.
function friend(p){
  const seen=q=>{const y=2.12+view.tall,[sx,sy]=view.project(q.x,y,q.z);return view.ahead(q.x,y,q.z)&&sx>70&&sx<innerWidth-70&&sy>innerHeight*.16&&sy<innerHeight*.85},far=q=>Math.hypot(q.x-p.x,q.z-p.z)
  return game.players.filter(q=>q!==p&&q.team===game.side&&!q.gk&&!liveHud.words.some(w=>w.p===q)&&seen(q)).sort((a,b)=>far(a)-far(b))[0]
}
// Lettering over one of ours: what the move is called that he shows.
const pop={p:null,text:'',until:0,old:[],trick:null,strike:null,next:null}
// Hiding it first starts its animation again.
// It takes the place of any other word over his head.
function popUp(p,text,long=1100){const old=liveHud.words=liveHud.words.filter(w=>w.p!==p);Object.assign(pop,{p,text,old,until:performance.now()+long});$('pop').hidden=true;$('pop').offsetWidth}
// The plate in the middle: who has scored, or that the next goal decides the match.
let scorer=0,plate=0,seen=false
// What is written under a montage: first that it was the right moment, and after the first cut what it is called that he does.
const feat={id:0,named:false}
function caption(text,stars=''){const e=$('feat');e.hidden=true;e.offsetWidth;e.firstChild.textContent=text;e.lastChild.textContent=stars;e.hidden=false}
function subtitle(){
  const {cuts,near}=view.director,p=game.players[cuts.w];if(!near||p?.team!==game.side||game.phase!=='play'){hide('feat',true);return}
  if(feat.id!==cuts.id){Object.assign(feat,{id:cuts.id,named:false});caption(t('Perfect!'))}
  if(!feat.named&&cuts.n>0){feat.named=true;shown(cuts.kind==='kick'?cuts.u.style:cuts.u.move,p)}
}
function announceText(){
  const mine=scorer===(game?.side||0),note=game?.phase==='play'
  $('announce').classList.toggle('foe',!note&&!mine);$('announce').textContent=note?t('Next goal wins!'):mine?t('Goal!'):t('{team} scores!',{team:t(scorer?'Lal':'Shobuj')})
}
// The guest of an online match attacks the other way.
function promptText(){$('prompt').innerHTML=game.mirror?icon('arrow')+' '+t('Attack left'):t('Attack right')+' '+icon('arrow')}
// What is said when one of ours has done something: [text, colour, size].
const SAID={take:['Won the ball!',C.sun,.72],save:['Saved!#mine',C.sun,.9],block:['Blocked!',C.sun,.72]}
// The ball is out: that is said to both, in the colour of the side whose ball it is.
const OUT={throwin:'Throw-in!',corner:'Corner!',goalkick:'Goal kick!'}
function events(e,p){
  if(net.role==='host'&&game)net.ev.push([e,...pack(game,p)])
  const me=game?.side||0,b=game?.b,mine=p?.team===me
  // A shot sounds as good as it is. The first of its two events is that of every ball that is kicked.
  if(e!=='shot')fx.play(e,{speed:b?Math.hypot(b.vx,b.vy,b.vz):10,air:SHOTS.get(game?.strike?.style)?.air,hot:b?.hot,bike:SHOTS.get(game?.strike?.style)?.air==='bicycle'})
  if(game&&calls[e]){if(mine)shout(calls[e],p)}
  else if(game&&e==='miss'){if(mine)shout('miss',friend(p)||p)}
  else if(game&&e==='save')shout(mine?'keeper':game.owner===p||!game.mirror&&b.last!==p?'saved':'parried',friend(p))
  view?.flash(e,p)
  if(!game)return
  if(mine&&e==='prime'){buzz([25,25,60]);learnt(game.trick?.win?'tackle':'beat')}
  if(mine&&SAID[e]&&(e!=='take'||p===game.user&&!game.trick?.prime)){const [text,color,size]=SAID[e];liveHud.say(t(text),color,p,size,.9)}
  // On a phone the line with the button for it says so already.
  if(OUT[e]&&p&&!(isTouch()&&p===game.user))liveHud.say(t(OUT[e]),SIDES[p.team],p,.85,1.5)
  if(mine&&p===game.user&&(e==='perfect'||e==='struck'||e==='late')){buzz(e==='perfect'?[25,25,60]:25);learnt('shoot')}
  if(mine&&e==='take'){buzz(35);learnt('press')}
  if(mine&&e==='pass')learnt('pass')
  if(mine&&e==='beaten'&&!game.trick?.prime)buzz([20,30,40])
  if(e==='golden'){plate=performance.now()+2400;announceText()}
  if(e==='end')open('end')
  if(e==='goal'){scorer=p;seen=false;bubble.until=0;announceText();buzz(p===me?[60,50,60,50,140]:90)}
  if(e==='ready'){liveHud.stop();fx.fill(0);if(view?.scene)view.reset()}
}
// Whoever waits for a match looks at a bar that grows. Bigger pieces are done sooner.
const LOADING={slice:45}
async function start(mode='',cfg=null){
  if(!$('loading').hidden)return
  if(!mode)net.close()
  cancelAnimationFrame(anim);close();clearKeys();fx.wake()
  // Phones go full screen and sideways when a match starts.
  if(isTouch()&&canFull&&!isFull()&&!installed()&&Math.min(innerWidth,innerHeight)<700)fullscreen(true)
  $('loading').hidden=false
  document.activeElement?.blur()
  await fonts;await scene.stop(k=>$('loading').style.setProperty('--k',k*.66));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  try{
    if(!view){view=new View($('game'),prefs.gfx);view.director.tell=what=>fx.again(what==='hit'?'hit':what?'on':'off');view.director.slowed=n=>fx.slow(n)}
    view.setNight(isNight())
    const pitch=venue(cfg?cfg.pitch:prefs.pitch),minutes=cfg?cfg.minutes:prefs.minutes
    Object.assign(halt,{until:0,mine:false,left:2,theirs:2});bubble.until=pop.until=ripe.until=plate=0;pop.trick=pop.strike=pop.next=null;feat.id=0;held.clear();Object.assign(coach,{id:'',until:0,rest:0})
    game=null
    // Everybody gets a turn. turns: who has had it already, see deal().
    let kids=cfg?.names;if(!kids&&mode!=='guest'){if(!prefs.turns||typeof prefs.turns!=='object')prefs.turns={};kids=deal(prefs.turns);sync()}
    const match=new Match(prefs.level,minutes*60,mode==='guest'?()=>{}:events,pitch,!!mode,SIZE,kids)
    if(mode==='guest'){match.side=1;match.mirror=true;match.letGo=()=>{held.clear();if(game===match)tell('strike')}}
    // Against the computer a goal of the player is shown once more.
    match.replays=!mode
    game=match;net.ev=[];net.steps=0
    if(mode==='host')net.send({t:'cfg',pitch,minutes,names:match.names})
    // Building the pitch is two thirds of the way.
    const road=n=>$('loading').style.setProperty('--k',n);let from=0;road(0)
    await view.prepare(match,pitch,{...LOADING,say:n=>road(from=n*.66)})
    if(game!==match)return
    view.load(game,pitch);await view.warm({say:n=>road(from+(1-from)*n)})
    // An online opponent can leave while the pitch is being prepared.
    if(game!==match)return
    setScreen('game')
    promptText()
    $('prompt').classList.toggle('left',mode==='guest')
    view.draw(0,0,prefs.wide);hud()
    old=performance.now();slow=0;acc=0
    anim=requestAnimationFrame(frame)
  }catch(e){
    console.error(e);game=null;setScreen('home');open('oops')
  }finally{$('loading').hidden=true}
}
const set=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v},body=document.body,buttons=[...all('[data-key]')]
// Only what has changed is touched: every change makes the browser work out the styles anew.
const hide=(id,off)=>{const e=$(id);if(e.hidden!==!!off)e.hidden=!!off}
const vary=(e,name,v)=>{v=String(v);if(e.style.getPropertyValue(name)!==v)e.style.setProperty(name,v)}
// The tag with the name over the player: how large it is, measured only when there is another name in it.
const tag={name:'',wide:0,w:0,h:0}
function place(id,x,y){$(id).style.translate=x.toFixed(1)+'px '+y.toFixed(1)+'px'}
function hud(now=performance.now()/1000){
  hearBar()
  const {user,time,phase,owner,points,kickoff}=game
  const secs=Math.ceil(time)
  set('clock',num(Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')));set('our',num(points[0]));set('their',num(points[1]))
  if(net.role)set('ping',t(net.direct?'Direct':'Via server')+(net.rtt?' · '+num(Math.round(net.rtt))+' '+t('ms'):''))
  hide('ping',!net.role)
  // After a goal and after the match there is nobody to control.
  const idle=phase==='goal'||phase==='end',film=view.replay.on,reel=view.director.near
  body.classList.toggle('film',film);body.classList.toggle('reel',reel);subtitle()
  hide('marker',idle)
  const ms=performance.now(),said=p=>liveHud.words.some(w=>w.p===p)
  const [x,y]=view.project(user.x,1.84+view.tall,user.z)
  place('marker',x,y);set('name',who(user.name))
  if(!idle&&(tag.name!==who(user.name)||tag.wide!==innerWidth||!tag.h))Object.assign(tag,{name:who(user.name),wide:innerWidth,w:$('marker').offsetWidth,h:$('marker').offsetHeight})
  // Other writing that would lie on it goes over it.
  const top=y-tag.h,own=liveHud.tag=idle?null:[x-tag.w/2,top,x+tag.w/2,y],meets=(l,t,r,b)=>own&&cross(own,[l,t,r,b])
  vary($('energy'),'width',Math.round(100*user.energy)+'%')
  // Faster for a while: his bar runs with gold. Out of breath: it is red until he has got it back.
  $('marker').classList.toggle('fast',user.burst>0);$('marker').classList.toggle('spent',!!user.tired)
  // A street move of ours, or a shot out of the ordinary, gets its name as soon as it is seen here.
  const show=game.trick,kick=game.strike;if(show&&show.id!==pop.trick){pop.trick=show.id;const p=game.players[show.win?show.d:show.a];if(p.team===game.side&&!reel)shown(show.move,p)}
  if(kick&&kick.id!==pop.strike&&kick.hit){pop.strike=kick.id;const p=game.players[kick.p];if(p.team===game.side&&kick.grade==='perfect'&&!reel)pop.next={style:kick.style,p,at:ms+780}}
  // The name of it waits until "Perfect!" has been read, also that of the next one.
  if(pop.next?.at<=ms&&!said(pop.next.p)){const {style,p}=pop.next;pop.next=null;if(phase!=='ready')shown(style,p)}
  // It is the moment for Skill: a bell, the word over his head and the button say so. What else a press is good for only the button says, a little longer so that it does
  // not flicker.
  const can=game.chance(user),call=can==='skill'||can==='steal'
  if(can)Object.assign(ripe,{what:can,until:call?0:ms+240});else if(ms>ripe.until||game.trick||game.pending||phase!=='play')ripe.what=''
  if(call&&ripe.rung!==can){fx.ding();buzz(12)}ripe.rung=call?can:''
  // He takes a throw-in or a corner: until he has pressed something the button for it is gold.
  const out=phase==='play'&&taker(game,user)&&game.gone.to<0?game.gone.kind:'',what=out?'out':ripe.what,flash=pop.until>ms&&!film&&!reel&&!call;hide('chance',!call);hide('pop',!flash)
  if(what!==body.dataset.ripe)body.dataset.ripe=what
  // lies: where the name of a move, or this word, is on the screen.
  let lies=null
  if(call){
    // It takes the place of any other word over his head.
    if(said(user))liveHud.words=liveHud.words.filter(w=>w.p!==user)
    set('chanceKey',pad.active?'X':keyOf('skill'));set('chanceWord',t(what==='steal'?'Tackle!':'Skill!'))
    // It stays on the screen even when the player is at the edge of the picture.
    const e=$('chance'),half=e.offsetWidth/2+6,cx=clamp(x,half,innerWidth-half),cy=Math.max(e.offsetHeight+4,top-5);place('chance',cx,cy);lies=[cx-half,cy-e.offsetHeight,cx+half,cy]
  }
  if(flash){
    set('pop',pop.text)
    // Room for the word at its largest, as it pops up.
    const p=pop.p||user,[px,py]=view.project(p.x,2.1+view.tall,p.z),word=$('pop'),half=word.offsetWidth*.6+8
    const wx=clamp(px,half,innerWidth-half),h=word.offsetHeight,wy=clamp((meets(wx-half,py-h,wx+half,py+6)?top-Math.max(0,wx-x)*.105:py)-6,innerHeight*.22,innerHeight-20-h*.35);place('pop',wx,wy)
    // It stands aslant, and is taller for that. Over two heads that are close together the newer word stays.
    lies=[wx-half,wy-h-half*.12,wx+half,wy+half*.12];liveHud.words=liveHud.words.filter(w=>{const b=liveHud.box(view,w);if(!b||!cross(b,lies))return true;if(pop.old.includes(w))return false;pop.until=0;return true})
    if(!pop.until){lies=null;hide('pop',true)}
  }
  // A bubble comes when no word and no "!" lies in its place, over the same head or one beside it. If that takes too long there is no point in it any more.
  let talking=bubble.until>ms&&(phase==='play'||phase==='goal')
  if(talking){
    // Whoever celebrates is seen from near, sits, lies or stands on his hands: there the bubble keeps to his head, and on the screen.
    const {p,w,h,on}=bubble,near=phase==='goal'&&view.crown(p),[sx,sy]=near?view.project(near.x,near.y,near.z):view.project(p.x,2.12+view.tall,p.z),half=w/2+8,bx=near?clamp(sx,half,innerWidth-half):sx,by=near?Math.max(h+12,sy):meets(sx-w/2,sy-h,sx+w/2,sy+12)?top-12:sy
    const box=[bx-w/2,by-h-10,bx+w/2,by],full=said(p)||[lies,liveHud.bang?.box].some(b=>b&&cross(b,box))||liveHud.words.some(q=>{const b=liveHud.box(view,q);return b&&cross(b,box)})
    // It does not come back when a word has taken its place.
    if(full){talking=false;bubble.until=on||ms-bubble.from>1900?0:Math.max(bubble.until,ms+1100)}else{bubble.on=true;place('shout',bx,by)}
  }
  hide('shout',!talking);liveHud.call=call?lies:null
  // The canvas comes last: by now it is known where the tag is, and which words had to go.
  liveHud.lesson=(prefs.learnt?.shoot|0)<6;liveHud.draw(game,view,now);if(liveHud.blank)liveHud.warm()
  // An opponent makes up his mind to go in: that can be heard as well.
  const foe=liveHud.bang;if(foe&&foe!==ripe.foe&&foe.gold===null)fx.play('warn');ripe.foe=foe
  teach(ms)
  // It is gone before the replay shows the shooter's face, and does not come back after it.
  if(phase==='goal'&&(film||game.replay>0&&view.replay.ready&&game.since>game.replay-REPLAY-.22))seen=true
  hide('announce',phase==='goal'?seen:!(plate>ms&&phase==='play'))
  hide('help',idle)
  hide('mobile',idle)
  // Celebrations: five new ones after every goal, while there is time for one.
  if(phase!=='goal'){if(party.keys.length)party.keys=[]}
  else if(!party.keys.length){party.keys=offer(game);party.want='';party.told=ms;partyLabels()}
  hearJoy()
  // The plate makes room for whoever celebrates, and goes when everybody has read it.
  $('announce').classList.toggle('small',!!joy.p);$('announce').classList.toggle('read',!!joy.p&&(party.told+1600<ms||talking))
  const choose=picking(),on=party.until>ms&&party.want||joy.kind
  hide('celebrate',!choose);$('celebrate').classList.toggle('chosen',!!on)
  // On a phone held across they take one side of the picture, so he has the other one.
  view.director.free=choose&&document.body.classList.contains('touch')&&innerWidth>innerHeight?document.body.classList.contains('lefty')?1:-1:0
  if(choose)for(const [i,el] of partyButtons.entries()){
    const text=pad.active?PADS[i][1]:String(i+1),lit=party.keys[i]===on
    if(el.firstChild.textContent!==text)el.firstChild.textContent=text
    if(el.classList.contains('on')!==lit)el.classList.toggle('on',lit)
  }
  hide('prompt',phase!=='ready'||kickoff!==game.side)
  // While your goalkeeper has the ball the three main buttons are his: throw it, put it down, or kick it long.
  const touch=body.classList.contains('touch'),mine=game.players[2*game.n+game.side],keeper=owner===mine&&phase==='play'?mine.hands?2:1:0
  // A ball on its way to him is as good as his: what he presses he does with his first touch.
  const has=owner===user||game.receiver===user||!!out,defending=!has&&!keeper
  const labels=keeper?{pass:keeper===2?'Throw':'Pass',shoot:keeper===2?'Drop':'Kick',lob:'Kick',skill:'Skill',through:'Through',dash:'Dash'}:{pass:out==='throw'?'Throw':out?'Cross':has?'Pass':'Switch',shoot:has?'Shoot':'Press',lob:'Lob',skill:has?'Skill':'Tackle',through:'Through',dash:'Dash'}
  for(const k in labels)labels[k]=t(labels[k])
  hide('keeperHint',!keeper&&!out)
  if(out)set('keeperHint',t(out==='throw'?'Throw-in!':'Corner!')+'  '+t(touch?'Tap {key}':'Press {key}',{key:touch?labels.pass:pad.active?'A':keyOf('pass')}))
  else if(keeper){
    const [a,b2,c]=touch?[]:pad.active?['A','B','Y']:[keyOf('pass'),keyOf('shoot'),keyOf('lob')]
    set('keeperHint',touch?t('Your goalkeeper has the ball'):t('Goalkeeper:')+'  '+a+'  '+t(keeper===2?'Throw':'Pass')+'  •  '+b2+'  '+t(keeper===2?'Put it down':'Long kick')+'  •  '+c+'  '+t('Long kick'))
  }
  set('passLabel',labels.pass);set('kickLabel',labels.shoot);set('lobLabel',labels.lob);set('skillLabel',labels.skill)
  hide('skillHint',!!keeper);hide('lobHint',defending);hide('throughHint',defending||!!keeper)
  for(const el of buttons){
    const k=el.dataset.key,text=labels[k]
    if(text&&el.textContent!==text)el.textContent=text
    if(k==='lob'||k==='through')el.classList.toggle('dim',defending)
    if(k==='skill')el.classList.toggle('dim',!!keeper)
  }
}
// The bar of his shot can be heard: a note climbs to the gold, and a bell rings there.
const ring={w:null,gold:false}
function hearBar(){
  const w=game.phase==='play'&&game.down[game.side]
  if(!w||w.used||w.p<0||w.c<SHOW){if(ring.w){ring.w=null;fx.fill(0)}return}
  if(ring.w!==w){Object.assign(ring,{w,gold:false});fx.fill(w.gold[0]-w.c)}
  if(!ring.gold&&w.c>=w.gold[0]){ring.gold=true;fx.ding();buzz(12)}
}
const idleKeys={x:0,z:0}
// The crowd murmurs, and gets louder as the ball nears a goal.
let murmur=0
function crowd(ts){
  if(ts<murmur&&murmur-ts<400)return
  murmur=ts+250
  const near=clamp((Math.abs(game.b.x)/X-.4)/.5,0,1)
  fx.crowd(game.phase==='goal'?1:game.phase==='play'?.25+.45*near+(game.b.shot?.3:0):.2)
}
function frame(ts){
  if(!game)return
  if(DIAGNOSTIC&&window.checkGame.manual){old=ts;anim=requestAnimationFrame(frame);return}
  const delta=(ts-old)/1000,dt=clamp(delta,0,.1);old=ts
  // Online both clocks go on through a slow picture, or the two screens would no longer agree.
  const run=net.role?clamp(delta,0,.5):dt
  // A shared online pause ends by itself; the host tells the guest so both restart together.
  const stop=halted()
  if(halt.until&&!stop)resume(net.role==='host')
  if(stop&&$('haltNote')&&$('haltNote').innerHTML!==haltNote())$('haltNote').innerHTML=haltNote()
  if(!dialog||net.role){
    view.adapt(delta)
    // Steps of a fixed length, so that a match is the same at every refresh rate.
    acc+=run
    const k=input()
    if(game.mirror){
      // Guest: follow the host's match and send this player's controls 30 times a second.
      if(!stop){tick(game,run);const slow=run*game.speed;predict(game,slow,dialog?idleKeys:k,net.rtt/1000);game.inputs[1]=dialog?idleKeys:k;if(game.phase==='play'){closing(game,1,slow);game.winding(slow);game.look()}}
      acc=0;netClock+=dt
      if(netClock>=1/30&&!stop){netClock=0;remember(game,net.input(k))}
    }else if(stop)acc=0
    else while(acc>=1/120&&game&&(!dialog||net.role)){
      game.update(1/120,k,net.k2);acc-=1/120
      if(net.role==='host'&&++net.steps%4===0){net.state(encode(game,[]),net.ev);net.ev=[]}
    }
    if(!game)return
    view.draw(dt,ts/1000,prefs.wide);hud(ts/1000)
    if(!stop&&!dialog)crowd(ts)
  }
  anim=requestAnimationFrame(frame)
}
const relabelInstall=setupInstall({isLive:()=>screen==='game',t})
// step(n): n frames of a sixtieth of a second, with the picture. See window.checkGame.manual in frame().
function step(n=1,k=idleKeys,shown=true){for(let i=0;i<n&&game;i++){game.update(1/120,k,net.k2);game.update(1/120,k,net.k2);if(shown||i===n-1){stepped+=1/60;view.draw(1/60,stepped,prefs.wide);hud(stepped)}}}
let stepped=0
if(DIAGNOSTIC)window.checkGame={manual:false,step,pingLive,get live(){return live},liveHud,get game(){return game},get view(){return view},get input(){return input()},get dialog(){return dialog},party,net,halt,fx,scene,setAir,events,tell,skills:{SKILLS,SHOTS},lessons:Object.keys(LESSONS),teach(id){Object.assign(coach,{id,until:performance.now()+9e4})}}
