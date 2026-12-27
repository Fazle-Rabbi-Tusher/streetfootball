// The street moves: which ones there are, which one comes next, and where the two players and the ball are at every moment of it. The better the
// moment for it was, the better the move, and it is another one every time. When somebody does one is decided in tricks.mjs.
// The moves are data, in the files imported here. How the two are posed is in moves-live.mjs. The rules ask this file as well, so nothing is drawn here.
//
// A move has a clock of its own: seconds since it began.
//   id         its number, which an online guest is told. Never changed, and never given to another move
//   key, name, stars   stars: 1 to 5, as a player sees them
//   tier       3 for the best moment, 2 for a good one, 1 for a poor one
//   kind, win  'tackle' or 'slide'; 0: the carrier wins it, 1: the tackler does
//   long       how many seconds it lasts
//   a, d, b    the ways of the carrier, the tackler and the ball: [second, f, s], for the ball [second, f, s, h, how]
//              metres from where the ball was when it began: f along the way the carrier looked then, s to his left, h how high the ball is above
//              the ground it rolls on. They begin at START. how: 'fly' until the next place it falls freely; 'hit' somebody touches it here, so it
//              turns sharply; left out: it goes on smoothly
//   bend       from this second on the winner's way turns to where he wants to go
//   need       [[f, s], ...]: places that have to be on the pitch. A move without it fits everywhere
//   go         how fast the winner goes on after it: 1 (left out) in a run, less when he has only just got up
//   won, lost  what the winner and the loser do, see PART in moves-live.mjs. lost may be the name of one of FALLS: it brings the way of the loser along
import {clamp} from './engine/core/math.mjs'
import * as falls from './moves-falls.mjs'
import * as basic from './moves-basic.mjs'
import * as flair from './moves-flair.mjs'
import * as air from './moves-air.mjs'
import * as ground from './moves-ground.mjs'
import * as quick from './moves-quick.mjs'
import * as slide from './moves-slide.mjs'
import * as floor from './moves-floor.mjs'
import * as steal from './moves-steal.mjs'
import * as grab from './moves-grab.mjs'
/** Where the carrier, the tackler and a slider stand when it begins: metres from the ball along the way the carrier looks. */
export const START={a:-.42,d:.8,slide:1.35}
const FILES=[falls,basic,flair,air,ground,quick,slide,steal,grab,floor]
/** All their clips, and what losers do. */
export const MOVES=Object.assign({},...FILES.map(f=>f.MOVES)),FALLS=Object.assign({},...FILES.map(f=>f.FALLS))
const G=9.81
const between=(keys,t)=>{const n=keys.length-1;if(t<=keys[0][0])return keys[0][1];if(t>=keys[n][0])return keys[n][1];let i=0;while(keys[i+1][0]<t)i++;const a=keys[i],b=keys[i+1];return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}
/** Every move, by its number. */
export const SKILLS=new Map()
for(const s of FILES.flatMap(f=>f.SKILLS||[])){
  if(SKILLS.has(s.id))throw Error('Two moves with the number '+s.id);SKILLS.set(s.id,s)
  if(typeof s.lost==='string'){if(!FALLS[s.lost])throw Error(s.key+': no such fall: '+s.lost);s.lost=FALLS[s.lost]}
  s[s.win?'a':'d']||=s.lost.way
  // How long he is on the ground.
  s.down=s.lost.down??MOVES[s.lost.clip].dur
}
/** The move of a trick. An older page may send a number that is not known here: then any good one. */
export function skill(u){
  const s=SKILLS.get(u.move);if(s)return s
  const l=[...SKILLS.values()].filter(s=>s.kind===u.kind&&s.win===u.win&&s.tier<3);return l[u.id%l.length]
}
const shuffle=list=>list.map(s=>[Math.random(),s]).sort((a,b)=>a[0]-b[0]).map(v=>v[1])
// ---- Which one comes next: as from a pack of cards. Nobody sees a move twice before he has seen all the others of its kind, whatever match it is,
// and never the same one twice running, be it past a man or alone.
const packs=new Map(),shown=new Set();let latest=0
// It has been seen now, and goes out of every pack that still holds it.
function seen(id){latest=id;shown.add(id);for(const p of packs.values())p.left=p.left.filter(k=>k!==id);return id}
/** The number of the next move that somebody shows alone. list: those for which there is room. */
export function solo(list){
  let left=list.filter(k=>!shown.has(k))
  if(!left.length){for(const k of list)shown.delete(k);left=list.length>1?list.filter(k=>k!==latest):list}
  return seen(left[Math.floor(Math.random()*left.length)])
}
/** The number of the next move. free(f,s): how much room there is at a place, below 0 outside of the pitch. */
export function pick(kind,win,tier,free=()=>1){
  const all=[...SKILLS.values()].filter(s=>s.kind===kind&&s.win===win),fits=s=>!s.need||s.need.every(([f,q])=>free(f,q)>0)
  // A better move than he has earned never, a plainer one when there is none, or no room for it.
  for(const n of [tier,tier-1,tier-2,tier+1,tier+2]){
    const list=all.filter(s=>s.tier===n);if(!list.length)continue
    const id=kind+win+n;let p=packs.get(id);if(!p)packs.set(id,p={left:[],last:0,extra:0})
    for(let go=0;go<2;go++){
      const i=p.left.findIndex(k=>fits(SKILLS.get(k)));if(i>=0)return seen(p.last=p.left[i])
      // Mixed anew. The last one of before is not the first one of now. A pack with a single move borrows another one every time, a better one if there is.
      const more=list.length>1?[]:shuffle([n+1,n-1].map(t=>all.filter(s=>s.tier===t)).find(l=>l.length)||[]).filter((s,i,l)=>s.id!==p.extra||l.length<2).slice(0,1)
      if(more.length)p.extra=more[0].id
      const mix=shuffle([...list,...more]).map(s=>s.id),old=k=>k===p.last||k===latest;p.left=[...mix.filter(k=>!old(k)),...mix.filter(old)]
    }
  }
  return all.find(fits)?.id??all[0].id
}

// ---- Where everybody is
const sharp=(keys,j)=>keys[j][4]!==undefined||j>0&&keys[j-1][4]==='fly'
const secant=(keys,i,k)=>(keys[i+1][k]-keys[i][k])/(keys[i+1][0]-keys[i][0])
function along(keys,t,k){
  const n=keys.length-1;if(t<=0)return keys[0][k];if(t>=keys[n][0])return keys[n][k]+secant(keys,n-1,k)*(k<3?t-keys[n][0]:0)
  let i=0;while(keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=(t-a[0])/h
  if(a[4]==='fly')return a[k]+(b[k]-a[k])*u+(k===3?G/2*h*h*u*(1-u):0)
  const own=secant(keys,i,k),slope=j=>j===0&&!sharp(keys,0)?0:j===0||j===n||sharp(keys,j)?own:(keys[j+1][k]-keys[j-1][k])/(keys[j+1][0]-keys[j-1][0])
  const u2=u*u,u3=u2*u;return a[k]*(2*u3-3*u2+1)+slope(i)*h*(u3-2*u2+u)+b[k]*(3*u2-2*u3)+slope(i+1)*h*(u3-u2)
}
/** Whether it is played mirrored: the other foot, the other side. */
export const flipped=u=>!!u.flip
/** Where everybody is at second m of the move, before the winner's way is bent: {af,as,df,ds,bf,bs,bh}. */
export function places(s,m,o={}){
  o.af=along(s.a,m,1);o.as=along(s.a,m,2);o.df=along(s.d,m,1);o.ds=along(s.d,m,2);o.bf=along(s.b,m,1);o.bs=along(s.b,m,2);o.bh=Math.max(0,along(s.b,m,3));return o
}
const at0={}
/** Where everybody is at second m of trick u, in metres from where the ball was when it began, as places() has it but mirrored where it has to be.
 * u.turn bends the way of the winner to his left (radians) from a certain moment on; o.turn is how much of it is done. */
export function stage(u,m,o={}){
  const s=skill(u),side=flipped(u)?-1:1,end=s.long-.04,k=clamp((m-s.bend)/(end-s.bend),0,1);places(s,m,o);o.turn=(u.turn||0)*k*k*(3-2*k)
  if(o.turn){
    const c=Math.cos(o.turn),n=Math.sin(o.turn)*side,z=places(s,s.bend,at0),f0=u.win?z.df:z.af,s0=u.win?z.ds:z.as
    const f=(u.win?o.df:o.af)-f0,q=(u.win?o.ds:o.as)-s0,x=f0+f*c-q*n,y=s0+f*n+q*c;if(u.win){o.df=x;o.ds=y}else{o.af=x;o.as=y}
    const g=o.bf-f0,h=o.bs-s0;o.bf=f0+g*c-h*n;o.bs=s0+g*n+h*c
  }
  o.as*=side;o.ds*=side;o.bs*=side;return o
}
const now={},then={}
/** How far a player of a move is turned to his left at second m of it, against the way he looked when it began. Not mirrored, not bent. role: 0 the carrier, 1 the tackler. */
export function turned(s,role,m){
  const part=role===s.win?s.won:s.lost,keyed=part.turn?between(part.turn,m):0;if(part.runs===undefined||m<part.runs)return keyed
  // Running by himself he looks where he goes.
  const h=.02;places(s,Math.min(m,s.long)-h,then);places(s,Math.min(m,s.long),now)
  const f=(role?then.df-now.df:now.af-then.af)/h,q=(role?then.ds-now.ds:now.as-then.as)/h;if(Math.hypot(f,q)<.8)return keyed
  const k=clamp((m-part.runs)/.22,0,1),way=Math.atan2(q,f)-keyed;return keyed+Math.atan2(Math.sin(way),Math.cos(way))*k*k*(3-2*k)
}
