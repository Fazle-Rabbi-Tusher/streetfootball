// The film of the best goals. The replays (replay.mjs) of the finest goals a person has scored in a match are kept, and when it is over they are played one after the other,
// the best one last: each from two sides, the strike (the views of the part 'take' in montage.mjs) and then the way into the net ('land').
import {shot as shotOf} from './moves-shots.mjs'
import {mark} from './duel.mjs'
import {Replay} from './replay.mjs'
/** So many goals at the most, and how many seconds each of them takes. */
export const BEST=3,CLIP=2.6
// What makes a goal worth seeing again: the kind of shot, how well it was timed, and everything special about it. Of two equal ones the later one.
const worth=(u,n)=>shotOf(u).stars+({perfect:2,good:1}[mark(u,0)]||0)+(u.hot?2:0)+(u.leap?1:0)+(u.blast?1.5:0)+(u.rebound?1:0)+(u.pre?1:0)+n*.01
export class Reel{
  constructor(){this.goals=[];this.spare=[];this.count=0;this.at=-1}
  get on(){return this.at>=0}
  /** The goal that is played now: {replay, u: the scene it was, name: who scored it}. */
  get now(){return this.goals[this.at]||null}
  /** A new match. */
  clear(){this.spare.push(...this.goals.splice(0).map(g=>g.replay));this.spare.length=Math.min(this.spare.length,BEST);this.count=0;this.at=-1}
  /** Somebody has scored. */
  add(replay,u,name){
    const l=this.goals;l.push({replay,u,name,worth:worth(u,this.count++)});l.sort((a,b)=>a.worth-b.worth);if(l.length>BEST)this.spare.push(l.shift().replay)
  }
  /** Where the next scene can be kept: not in a replay that is still needed. */
  fresh(replay){return this.goals.some(g=>g.replay===replay)?this.spare.pop()||new Replay():replay}
  /** Begins. Returns whether there is anything to see. */
  start(){this.at=this.goals.length?0:-1;return this.on}
  /** On to the next one, or to the end. */
  next(){this.at=this.at+1<this.goals.length?this.at+1:-1;return this.now}
}
