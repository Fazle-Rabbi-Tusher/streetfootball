// The bar of a duel: a football rolls along it, over the chalk marks 3, 2 and 1 and into a green field, and the player presses once to stop it
// there. It always runs the same way at one speed, so that anybody understands it at the first look. Every duel still has another one: when
// the ball sets off, how fast it rolls and where the green lies follow from one number, so both screens of an online match show the same.
// Pure numbers, no drawing: that is in duel-hud.mjs. Times are seconds to the perfect moment, below 0 before it. Places run from 0, the left
// end of the bar, to 1, the right one.
import {GOOD,PERFECT} from './duel.mjs'
const clamp=(v,a,b)=>v<a?a:v>b?b:v
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
// Where the ball waits, and how many gaps between two marks its way to the green is long: a little run-up, then three beats.
const FROM=.04,WAY=3.4
/** Seconds between two marks, at least and at most: by difficulty, and for two people online (the last). */
export const GAPS=[[.34,.42],[.29,.38],[.25,.33],[.29,.38]]
/** A bar. seed: its number. room: the seconds there are for it, in which the ball also has to lie still for a moment. level: see GAPS. */
export function bar(seed,room=1.6,level=1){
  const r=dice(seed+1);for(let i=0;i<3;i++)r()
  const [a,b]=GAPS[level]||GAPS[1],gap=clamp(a+(b-a)*r(),.2,Math.max(.2,(room-.22)/WAY)),run=gap*WAY,at=.6+.16*r(),speed=(at-FROM)/run
  return {gap,run,at,speed,marks:[3,2,1].map(n=>-n*gap),place:t=>clamp(at+speed*Math.max(t,-run),0,1)}
}
/** The green field and the gold in the middle of it, as places on the bar: [from, gold from, gold to, to]. gate: how many times as wide the gold
 * is as usual. size: how many times as long everything is. */
export const field=(w,gate=1,size=1)=>[-GOOD*size,-PERFECT*gate*size,PERFECT*gate*size,GOOD*size].map(t=>w.at+w.speed*t)
