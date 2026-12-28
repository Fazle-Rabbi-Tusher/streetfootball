// Two helpers for phones: the "rotate your phone" hint, and the Install button that puts the game on the home screen.
// So many milliseconds the hint can be read: on the title screen, and in a match. Once is enough: after that it does not come back.
const SLIP=4000,CARD=1500
const id=i=>document.getElementById(i)

// `t` gives a text in the language of the game. Returns a function that writes the texts again after the language changes.
export function setupInstall({isLive=()=>document.body.classList.contains('live'),t=text=>text}={}){
  rotateHint(isLive);return installButton(isLive,t)||(()=>{})
}

// CSS decides where the hint shows: only on a phone that is held upright. This takes it away as soon as it has been read.
function rotateHint(isLive){
  const hint=id('turn'),loading=id('loading'),upright=matchMedia('(orientation:portrait)')
  if(!hint)return
  let timer=0,where='';const read=new Set(),gone=()=>{clearTimeout(timer);hint.classList.add('gone')}
  const check=()=>{
    // The time starts when the pitch is visible, not while it is still loading.
    const now=!upright.matches||!document.body.classList.contains('touch')?'':!isLive()?'title':!loading||loading.hidden?'match':''
    if(now===where)return
    where=now;clearTimeout(timer);hint.classList.toggle('gone',read.has(now))
    if(now&&!read.has(now)){read.add(now);timer=setTimeout(gone,now==='match'?CARD:SLIP)}
  }
  // Whoever begins to play has read it.
  addEventListener('pointerdown',()=>{if(where==='match')gone()},{capture:true,passive:true})
  const watch=new MutationObserver(check)
  watch.observe(document.body,{attributes:true,attributeFilter:['class']})
  if(loading)watch.observe(loading,{attributes:true,attributeFilter:['hidden']})
  upright.addEventListener?.('change',check)
  check()
}

const agent=navigator.userAgent
const inApp=/FBAN|FBAV|FB_IAB|Instagram|Messenger|TikTok|musical_ly|BytedanceWebview|\bLine\//i.test(agent)
// An iPad says it is a Mac, but no Mac has a touch screen.
const iPad=/iPad/.test(agent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1&&!/iPhone|iPod/.test(agent)
const iOS=iPad||/iPhone|iPod/.test(agent)
const phone=()=>matchMedia('(pointer: coarse)').matches
// The installed game opens in "fullscreen" (see the manifest). The Fullscreen button gives the same answer, so
// that only counts on a phone where no element was made full screen.
const installed=()=>navigator.standalone===true||matchMedia('(display-mode: standalone),(display-mode: minimal-ui)').matches||
  phone()&&matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement&&!document.webkitFullscreenElement

function installButton(isLive,t){
  const button=id('install'),sheet=id('installSheet'),panel=id('installPanel')
  if(!button||!sheet||!panel)return
  const home=installed()
  let offer=null,done=false,note=['Copy link','Or paste the link into your browser.']
  // Which steps suit this browser, or none when the page can say nothing useful.
  const steps=inApp?'app':iOS?'ios':phone()?'other':''
  const refresh=()=>{button.hidden=home||done||!offer&&!steps}

  function label(){
    id('installTitle').textContent=t(steps==='app'?'Open in your browser':'Add to home screen')
    const where=id('installWhere')
    if(where)where.textContent=t(/CriOS|FxiOS|EdgiOS/.test(agent)?'in the browser bar':iPad?'at the top of Safari':'at the bottom of Safari')
    id('installCopy').textContent=t(note[0]);id('installCopied').textContent=t(note[1])
  }
  function open(){
    for(const el of sheet.querySelectorAll('[data-install]'))el.hidden=el.dataset.install!==steps
    label()
    id('installUrl').textContent=location.href
    sheet.hidden=false;panel.scrollTop=0;id('installClose').focus({preventScroll:true})
  }
  function close(){if(!sheet.hidden){sheet.hidden=true;button.focus({preventScroll:true})}}

  addEventListener('beforeinstallprompt',e=>{e.preventDefault();offer=e;refresh()})
  addEventListener('appinstalled',()=>{offer=null;done=true;close();refresh()})
  button.addEventListener('click',async()=>{
    if(!offer){if(steps)open();return}
    // The browser lets each offer be used once.
    const e=offer;offer=null
    try{
      await e.prompt()
      if((await e.userChoice)?.outcome==='accepted')done=true
    }catch{if(steps)open()}
    refresh()
  })

  id('installClose').addEventListener('click',close)
  sheet.addEventListener('click',e=>{if(e.target===sheet)close()})
  // The game stops every one-finger drag outside its own menu, so drags that scroll this panel are kept from it.
  panel.addEventListener('touchmove',e=>{if(e.touches.length===1)e.stopPropagation()},{passive:true})
  addEventListener('keydown',e=>{
    if(sheet.hidden)return
    // The game must not read these keys while the sheet is open.
    e.stopImmediatePropagation()
    if(e.code==='Escape'){e.preventDefault();close()}
    else if(e.code==='Tab'){
      e.preventDefault()
      const all=[...panel.querySelectorAll('button')].filter(b=>b.offsetWidth),i=all.indexOf(document.activeElement)
      all[(i+(e.shiftKey?-1:1)+all.length)%all.length]?.focus()
    }
  },{capture:true})
  new MutationObserver(()=>{if(isLive())sheet.hidden=true}).observe(document.body,{attributes:true,attributeFilter:['class']})

  id('installCopy').addEventListener('click',async()=>{
    const url=id('installUrl'),ok=await copy(location.href)
    url.classList.toggle('whole',!ok)
    note=[ok?'Link copied':note[0],ok?'Link copied. Paste it into Safari or Chrome.':'Press and hold the link to copy it.']
    label()
  })
  refresh()
  return label
}

async function copy(text){
  try{await navigator.clipboard.writeText(text);return true}catch{}
  // Many in-app browsers have no Clipboard API, but still allow the older way.
  const box=document.createElement('textarea')
  box.value=text;box.readOnly=true;box.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text'
  document.body.append(box);box.select();box.setSelectionRange(0,text.length)
  let ok=false
  try{ok=document.execCommand('copy')}catch{}
  box.remove();return ok
}
