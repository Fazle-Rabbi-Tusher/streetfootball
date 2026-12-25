// Buttons that answer at once. A browser speaks of a click only when the finger or the mouse button has come up again, and on a phone it
// first makes sure that nobody meant to scroll or to zoom. For a game that is several pictures too late. So:
//   mouse and pen: a button answers when it is pressed down;
//   finger: the round buttons and the cards of the pitches answer when they are touched, in a match also while the other thumb is
//   steering (no browser makes a click of a second finger). In a menu, which can be scrolled, a button answers when the finger leaves it.
// The browser's own click, which comes later, is swallowed. Keys, screen readers and whoever calls click() go the usual way.

// Full screen, installing and copying a link are left to the browser's own click: some devices allow them to nothing else.
const OWN='#full,#install,#installSheet button',AT_ONCE='#tools button,.pitch'
// A finger that has moved further than this, in pixels, was not pressing.
const FAR=12
/** Makes all buttons of the page quick, also those that come later. Returns what the page's touchend listener has to ask first: it takes the
 *  event and says true when the touch belonged to a button and has been dealt with. */
export function quickButtons(){
  // down: the button under each finger or mouse. It looks pressed as long as that is there.
  // touched: the buttons under a finger, where it came down and whether they have answered. finger: the last press was one.
  // spent: the click that the browser makes of this press has been answered already.
  const down=new Map(),touched=new Map();let finger=false,spent=false
  // The buttons with a pointerdown of their own, on the pitch, are quick already.
  const button=e=>{const b=e.target.closest?.('button');return b&&!b.disabled&&!b.onpointerdown&&!b.matches(OWN)?b:null}
  addEventListener('pointerdown',e=>{
    spent=false;finger=e.pointerType==='touch';const b=e.button?null:button(e);if(!b)return
    down.set(e.pointerId,b);b.classList.add('press');if(finger)touched.set(b,{x:e.clientX,y:e.clientY,done:false})
  },{capture:true})
  // It comes right after the pointerdown. That one may have gone to somebody else, as during a duel; then the button does nothing.
  addEventListener('touchstart',e=>{
    for(const q of e.changedTouches){const b=q.target.closest?.('button'),at=touched.get(b);if(at&&!at.done&&b.matches(AT_ONCE)){at.done=spent=true;b.click()}}
  },{capture:true,passive:true})
  addEventListener('mousedown',e=>{
    // After a finger the browser makes up a mouse. Its click is enough.
    const b=e.button||finger?null:button(e);if(!b)return
    // Without this the browser would now give the button the focus, although the menu that opens has given it to one of its own.
    e.preventDefault();spent=true;b.click()
  },{capture:true})
  addEventListener('click',e=>{if(spent&&e.isTrusted&&e.detail){spent=false;e.preventDefault();e.stopImmediatePropagation()}},{capture:true})
  for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>{
    const b=down.get(e.pointerId),at=touched.get(b);down.delete(e.pointerId);b?.classList.remove('press')
    // The browser takes a finger away from the page when it begins to scroll with it.
    if(at&&type==='pointercancel')at.done=true
  },{capture:true})
  addEventListener('touchcancel',e=>{for(const q of e.changedTouches)touched.delete(q.target.closest?.('button'))},{capture:true})
  return e=>{
    let mine=false
    for(const q of e.changedTouches){
      const b=q.target.closest?.('button'),at=touched.get(b);if(!at)continue
      touched.delete(b)
      // The browser has been scrolling with it.
      if(!e.cancelable)continue
      e.preventDefault();mine=true
      // Or the finger has slid away, or what it touched has gone from the screen meanwhile.
      if(at.done||Math.hypot(q.clientX-at.x,q.clientY-at.y)>FAR||!b.getClientRects().length)continue
      // The keyboard of the phone goes when something other than the text field is touched.
      if(document.activeElement?.matches('input,textarea'))document.activeElement.blur()
      b.click()
    }
    return mine
  }
}
