// How hard the computer is to beat, and how much happens in a match: many matches without a picture.
// node simulate.mjs [matches]    a weak, an average and a strong person on every level, all nine at the same time
// The tests use the same person (see Person), on his own and two of them against each other.
import {Match,X} from './match.mjs'
import {SHOW,open} from './strike.mjs'
import {rival,timing} from './tricks.mjs'
import {attacker} from './cue.mjs'
import {taker} from './outs.mjs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const to=(x,z)=>{const m=Math.hypot(x,z)||1;return {x:x/m,z:z/m}},apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
/** Somebody at the controls: he runs at the goal, takes opponents on, passes when he is closed in, crosses from the wing, holds Shoot and lets go when he thinks
 * the bar is in the gold. Without the ball he presses, and now and then he slides. When something turns gold for Skill he presses it, a third of a second later or more;
 * a weak one does not always see it, and sometimes he is too soon. side: 0 green, 1 red. miss: how far he is from the right moment on average, in
 * seconds. He sees and decides a few times a second, a weak one less often than a strong one. */
export class Person{
  constructor(side,miss){Object.assign(this,{side,miss,k:{x:0,z:0},t:0,next:0,held:null,seen:null,due:0,dare:false})}
  bell(){let s=0;for(let i=0;i<12;i++)s+=Math.random();return (s-6)*this.miss*1.2533}
  /** One step of dt seconds in the match g, as he sees it. act(button,stick): what he does with the buttons. Returns where the stick points. */
  think(g,dt,act){
    const s=this.side,p=g.users[s],b=g.b,dir=s?-1:1,w=g.down[s];this.t+=dt
    if(g.phase!=='play'||!p){if(this.held){this.held=null;act('strike',{})}return this.k}
    // Gold: a "!" over somebody who goes in on him, or the ring round the ball.
    const mark=g.owner===p?attacker(g,p):g.ring[s],what=mark&&(mark.o.i??mark.o)+(g.owner===p?'!':'o')+(mark.now?1:0)
    if(what!==this.seen){
      // He can see the ring coming, the other one is a surprise.
      const wait=(g.owner===p?.3:.2)+Math.abs(this.bell())*1.2,r=Math.random();if(!this.seen)this.dare=Math.random()<.7
      this.seen=what
      this.due=!mark?0:mark.now?r<1-1.6*this.miss?this.t+wait:0:r<.9*this.miss?this.t+wait:0
    }
    if(this.due&&this.t>=this.due){this.due=0;if(this.held&&!w?.c){this.held=null;act('strike',{})}if(!this.held){act('skill',this.k);this.next=this.t+.2;return this.k}}
    // A throw-in or a corner: he looks up, and plays it.
    if(taker(g,p)){
      if(this.held){this.held=null;act('strike',{})}
      if(this.t>=this.next){this.next=this.t+.1+1.1*this.miss;if(g.gone.on>.1&&Math.random()<.4)act('pass',this.k={x:dir*.5*(1+Math.random()),z:Math.random()*2-1})}
      return this.k
    }
    // Shoot is down.
    if(this.held){
      const h=this.held;h.t+=dt
      if(w&&!w.used&&w.c>0){
        // He looks where the mark is and moves it to the corner he wants, and watches the bar.
        if(h.z===null&&w.z!==null)h.z=(Math.random()<.8?Math.sign(open(g,p)):-Math.sign(open(g,p)))*(1.25+.35*Math.random()+this.bell()*2)
        const off=h.z===null||w.z===null?0:h.z-w.z;this.k={x:this.k.x,z:Math.abs(off)>.12?Math.sign(off):0,sprint:false}
        if(w.c>=(h.tap?SHOW*.6:(w.gold[0]+w.gold[1])/2+h.off)){this.held=null;act('strike',{});this.next=this.t+.15}
        return this.k
      }
      // It is the ball he is after.
      if(g.owner===p||w?.used||!w||g.owner?.team===s||h.t>h.most){this.held=null;act('strike',{});this.next=this.t+.05+this.miss}
      else{this.k={...to(b.x-p.x,b.z-p.z),sprint:false};if(g.owner&&apart(p,g.owner)>1.6&&apart(p,g.owner)<3&&p.energy>.4&&Math.random()<.02)act('dash',this.k)}
      return this.k
    }
    if(this.t<this.next)return this.k
    this.next=this.t+.1+1.1*this.miss
    const far=X-b.x*dir,r=Math.random(),gk=g.keeper(s),press=(most,tap=false)=>{this.held={t:0,z:null,off:this.bell(),most,tap};act('shoot',this.k)}
    if(g.owner===gk){if(r<.15)act('pass',{x:dir,z:0});this.k=to(-dir,-p.z*.2);return this.k}
    if(g.owner===p){
      const foe=g.closest(g.team(1-s).filter(q=>!q.stun),p)||p,near=apart(foe,p),ahead=(foe.x-p.x)*dir>-.4
      this.k={...to(X*dir-p.x,-p.z*.5+(near<2.8&&ahead?(p.z>foe.z?1:-1)*6:0)),sprint:near>2.2&&this.t%6<3.5}
      const o=rival(g,p)
      // Somebody is going to go in on him: more often than not he keeps the ball and waits for the moment.
      if(mark&&this.dare)return this.k
      if(far<7+5*Math.random()&&Math.abs(p.z)<6&&(near>1.5||!ahead)&&r<.6)press(9,far<4.5&&r<.2)
      else if(o&&!mark&&timing(g,p,o)>1&&r<.12)act('skill',this.k)
      else if(near<2.4&&ahead&&r<.55)act(r<.2&&p.energy>.4?'dash':'pass',r<.2?this.k:{x:dir,z:Math.random()*2-1})
      else if(p.x*dir>1&&Math.abs(p.z)>3.2&&far>3&&r<.18)act('lob',{x:.6*dir,z:-Math.sign(p.z)*.8})
      else if(r>.97)act('through',{x:dir,z:0})
      else if(p.held>3&&r<.2)act('pass',{x:dir,z:Math.random()*2-1})
    }else{
      const o=g.owner,n=apart(b,p);this.k={...to(b.x+b.vx*.2-p.x,b.z+b.vz*.2-p.z),sprint:n>4}
      if(g.receiver===p){if(far<10&&r<.45)press(9)}
      else if(!o&&far<10&&n<4&&r<.5)press(9)
      else if(o?.team===1-s&&!o.gk){if(n<2.6&&r<.1)act('skill',this.k);else if(n<7&&r<.6)press(1+Math.random());else if(n>7&&r<.3)act('pass',{})}
    }
    return this.k
  }
}
/** A whole match of such a person against the computer. The result: what happened. */
export function person(level,miss,seconds=180){
  const c={what:[{},{}],shots:[{},{}],match:0,golden:false},g=new Match(level,seconds,(e,p)=>{
    const w=c.what[typeof p==='number'?p:p?.team];if(w)w[e]=(w[e]||0)+1;if(e==='golden')c.golden=true
    if(e==='perfect'||e==='struck'||e==='late'){const l=c.shots[p.team],k=g.b.grade;l[k]=(l[k]||0)+1;last=[p.team,k]}
    if(e==='goal'&&last?.[0]===p){const l=c.shots[p];l[last[1]+'!']=(l[last[1]+'!']||0)+1}})
  let last=null;g.action('pass',{x:0,z:1})
  const he=new Person(0,miss),act=(a,v)=>g.action(a,v);let i=0
  while(g.phase!=='end'&&i++<120000){
    g.update(1/120,he.think(g,1/120,act))
    if(!Number.isFinite(g.b.x+g.b.y+g.b.z+g.user.x+g.user.z))throw Error('NaN')
    if(g.phase==='play')c.match+=1/120
  }
  return Object.assign(c,{points:g.points,ended:g.phase==='end',stats:g.stats,saves:g.saves})
}
const run=process.argv[1]===fileURLToPath(import.meta.url),n=+process.argv[2]||20
if(run&&process.argv[4]){
  const [level,miss]=process.argv.slice(3).map(Number),all=Array.from({length:n},()=>person(level,miss))
  const sum=f=>all.reduce((s,c)=>s+f(c),0),per=(f,d=1)=>(sum(f)/n).toFixed(d),both=e=>per(c=>c.what[0][e]||0)+'/'+per(c=>c.what[1][e]||0)
  const grades=t=>['tap','early','perfect','good','late'].map(k=>k+' '+per(c=>c.shots[t][k]||0)+' ('+Math.round(100*sum(c=>c.shots[t][k+'!']||0)/(sum(c=>c.shots[t][k]||0)||1))+'%)').join(', ')
  console.log(['Easy','Normal','Hard'][level]+' '+miss.toFixed(2)+' s | goals '+per(c=>c.points[0])+' : '+per(c=>c.points[1])+', wins '+Math.round(100*sum(c=>c.points[0]>c.points[1])/n)+'%, golden goal '+Math.round(100*sum(c=>c.golden)/n)+'% | a shot every '+(sum(c=>c.match)/sum(c=>c.stats[0].shots+c.stats[1].shots)).toFixed(1)+
    ' s, ball '+Math.round(100*sum(c=>c.stats[0].hold)/sum(c=>c.stats[0].hold+c.stats[1].hold))+'%\n   his shots: '+grades(0)+'\n   theirs:    '+grades(1)+'\n   takes '+both('take')+', slides '+both('slide')+', stabs '+both('poke')+', moves '+both('beaten')+', prime '+per(c=>c.stats[0].prime)+', shows '+both('trick')+', dashes '+both('dash')+', passes '+both('pass')+', lobs '+both('lob')+', saves '+per(c=>c.saves[0])+'/'+per(c=>c.saves[1])+', blocked '+both('block'))
}else if(run){
  const lines=[]
  await Promise.all([0,1,2].flatMap(l=>[.15,.09,.05].map(m=>[l,m])).map(([level,miss],i)=>new Promise(ok=>spawn(process.execPath,[fileURLToPath(import.meta.url),n,level,miss],{stdio:['ignore','pipe','inherit']}).stdout.on('data',d=>lines[i]=(lines[i]||'')+d).on('end',ok))))
  console.log(lines.join(''))
}
