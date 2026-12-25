// The wheel of a duel: a hand runs round it into a green field, and the player presses once. Every duel has another one. Where the green lies,
// which way round and how fast the hand goes, when it sets off, and what it or the green is up to on the way: all that follows from one
// number, so both screens of an online match show the same. Pure numbers, no drawing: that is in duel-hud.mjs.
// Times are seconds to the perfect moment, below 0 before it. Ways are radians along the hand's way, 0 where the green lies at that moment.
import {GOOD,PERFECT} from './duel.mjs'
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=k=>(k=clamp(k,0,1),k*k*(3-2*k))
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
// The hand never comes nearer to the green than this before its time, and never runs further than this.
const FAR=5.1,OFF=.32
// name: [how often, shortest and longest run in seconds, slowest and fastest at the green in radians a second]
export const TRICKS={
  steady:[2,.85,1.35,2.5,3.7],  // at the same speed all the way
  rush:[2,.85,1.25,4.4,5.8],    // slow at first, then faster and faster
  brake:[2,.85,1.2,1.7,2.3],    // fast at first, then slower and slower
  swing:[2,1.38,1.6,4.3,5.2],   // a little way back first, like a swing
  meet:[2,.9,1.15,2,2.6],       // the green comes to meet the hand
  hop:[2,1,1.35,2.6,3.6]        // the green jumps to another place on the way
}
/** A wheel. seed: its number. room: the seconds there are for it. plain: only the simplest one, for beginners. */
export function wheel(seed,room=1.6,plain=false){
  const r=dice(seed+1);for(let i=0;i<3;i++)r()
  const fits=Object.entries(TRICKS).filter(([k,t])=>k==='steady'||!plain&&t[1]<=room-.12);let q=r()*fits.reduce((s,[,t])=>s+t[0],0)
  const [trick,[,short,long,slow,fast]]=fits.find(([,t])=>(q-=t[0])<0)||fits[0]
  const way=r()<.5?-1:1,at=r()*TAU,run=Math.min(short+(long-short)*r(),Math.max(.6,room-.1)),v=(slow+(fast-slow)*r())*(plain?.85:1)
  // The way of a hand that has the speed v0 when it sets off and v at the green, and goes on like that.
  const line=(v0,T)=>t=>{if(t>=0)return v*t;t=Math.max(t,-T);return v*t+(v-v0)/(2*T)*t*t}
  let hand,green=()=>0
  if(trick==='rush')hand=line(v*.15,run)
  else if(trick==='brake')hand=line(Math.min(v*3.2,2*FAR/run-v),run)
  else if(trick==='swing'){
    const back=.44,go=line(0,run-back),turn=go(back-run),from=-Math.max(v*GOOD+OFF+.12,-turn*.42)
    hand=t=>t<back-run?from+(turn-from)*ease((t+run)/back):go(t)
  }else if(trick==='meet'){const u=Math.min(v*.7,FAR/run-v);hand=line(v,run);green=t=>-u*Math.max(t,-run)}
  else{
    hand=line(v,run)
    if(trick==='hop'){
      // From further on, or from nearer to the hand, but never so near that he could think it is time already.
      const when=.68+r()*.12,half=v*GOOD,near=v*when-half-OFF,jump=near>.75&&r()<.5?-Math.min(near,1.3):Math.min(2*half+.35+r()*.6,TAU-v*run-half-OFF)
      green=t=>jump*(1-ease((t+when)/.1))
    }
  }
  return {trick,way,at,run,hand,green,edge:e=>hand(e)-green(e)}
}
/** The green field and the gold in the middle of it, as ways from the middle of the green: [from, gold from, gold to, to]. gate: how many times as wide the gold is. */
export const field=(w,gate=1)=>[-GOOD,-PERFECT*gate,PERFECT*gate,GOOD].map(w.edge)
/** The moments at which the hand passes a spoke, for the ear. */
export function clicks(w,spokes=16){
  const list=[],step=TAU/spokes;let last=null
  for(let t=-w.run;t<=0;t+=.004){const n=Math.floor((w.at+w.way*w.hand(t))/step);if(last!==null&&n!==last)list.push(t);last=n}
  return list
}
