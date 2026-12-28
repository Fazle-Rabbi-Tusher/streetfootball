// The ring of a duel. It closes round a circle, and the perfect moment is when the two meet. How large it is and how wide the bands of the
// circle are both follow from the windows of the rules (duel.mjs), so what he sees is what counts. duel-hud.mjs draws it.
import {PERFECT,GOOD} from './duel.mjs'
/** The ring closes at an even pace: so many sizes of the circle in a second. When it sets off is never the same (duel.mjs). */
export const PACE=3.1
/** How large the ring is, in sizes of the circle, e seconds after the perfect moment; before it e is below 0. */
export const size=e=>Math.max(0,1-PACE*e)
/** How wide the bands on either side of the circle are, in the same measure: [good, perfect]. gate: how many times as wide as usual the one for
 *  a perfect press is. */
export const bands=(gate=1)=>[GOOD*PACE,PERFECT*gate*PACE]
