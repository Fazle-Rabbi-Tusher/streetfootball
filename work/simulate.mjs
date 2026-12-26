// How hard the computer is to beat, and how much happens in a match: many matches without a picture.
// node simulate.mjs [matches]    a weak, an average and a strong person on every level, all nine at the same time
// The tests use the same person (see Person): on his own in duel-test.mjs, and two of them against each other in lag-test.mjs.
import {Match,X} from './match.mjs'
import {left} from './duel.mjs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const to=(x,z)=>{const m=Math.hypot(x,z)||1;return {x:x/m,z:z/m}},apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
/** Somebody at the controls: he runs at the ball, takes opponents on, shows a trick when nobody is near, crosses from the wing, passes when he is closed in and
 * shoots when he is near enough. side: 0 green, 1 red. miss: how far he is from the perfect moment on average, in seconds. He sees and decides a few times a
 * second, a weak one less often than a strong one, and does not always sprint. */
export class Person{
  constructor(side,miss){Object.assign(this,{side,miss,k:{x:0,z:0},t:0,next:0,u:null,plan:0,did:false})}
  bell(){let s=0;for(let i=0;i<12;i++)s+=Math.random();return (s-6)*this.miss*1.2533}
  /** One step of dt seconds in the match g, as he sees it. act(button,stick): what he presses in the play. press(): his press in a scene. Returns where he runs. */
  think(g,dt,act,press){
    const s=this.side,p=g.users[s],u=g.duel;this.t+=dt
    if(u!==this.u){this.u=u;this.plan=this.bell();this.did=false}
    if(u){
      const me=g.players[u.a].team===s?0:1
      if(!this.did&&u.err[me]===null&&(u.kind!=='shot'||!me||u.struck)&&left(u,me)<=-this.plan){this.did=true;press()}
      return this.k
    }
    if(!p||g.phase!=='play'||this.t<this.next)return this.k
    this.next=this.t+.12+1.3*this.miss
    // dir: the way he attacks. far: from there to the goal line.
    const b=g.b,dir=s?-1:1,r=Math.random()
    if(g.owner===p){
      const foe=g.closest(g.team(1-s).filter(q=>!q.stun),p)||p,near=apart(foe,p),ahead=(foe.x-p.x)*dir>-.5,far=X-b.x*dir,aim={x:dir,z:Math.random()<.5?-.8:.8}
      this.k=to(X*dir-p.x,-p.z*.5+(near<2.6&&ahead?(p.z>foe.z?1:-1)*6:0))
      if(g.hot(s)&&far<22&&r<.3||far<7+4*Math.random()&&Math.abs(p.z)<6&&(near>1.6||!ahead)&&r<.5)act('shoot',aim)
      else if(near<2.7&&ahead&&r<.35)act('skill',this.k)
      else if(p.x*dir>1&&Math.abs(p.z)>3.2&&far>3&&r<.22)act('lob',{x:.6*dir,z:-Math.sign(p.z)*.8})
      else if(near>5&&r<.05)act('skill',this.k)
      else if(near<2.6&&r<.55||p.held>3&&r<.2)act('pass',{x:dir,z:Math.random()*2-1})
    }else{
      this.k=to(b.x+b.vx*.2-p.x,b.z+b.vz*.2-p.z);const o=g.owner,n=apart(b,p)
      if(g.receiver===p){if(!g.air&&X-p.x*dir<9&&r<.4)act('shoot',{x:dir,z:Math.random()<.5?-.8:.8})}
      else if(o?.team===1-s&&!o.gk&&n<3.3&&r<.5)act(r<.12?'skill':'shoot',this.k)
      else if(o?.team!==s&&!o?.gk&&n>5&&r<.12)act(r<.05?'pass':'shoot',this.k)
    }
    this.k.sprint=this.t%5<3
    if(g.owner===g.keeper(s)&&r<.1)act('pass',{x:dir,z:0})
    return this.k
  }
}
/** A whole match of such a person against the computer. The result: what happened, see c. */
export function person(level,miss,seconds=180){
  // match, slow: real seconds altogether and in scenes. gaps: seconds between two scenes. won: [lost, won] by what he did in them. what: events by side.
  const c={match:0,slow:0,scenes:0,gaps:[],kinds:{tackle:0,slide:0,shot:0},won:{att:[0,0],def:[0,0],shoot:[0,0],save:[0,0],super:[0,0],air:[0,0]},what:[{},{}],golden:false}
  const g=new Match(level,seconds,(e,p)=>{const w=c.what[typeof p==='number'?p:p?.team];if(w)w[e]=(w[e]||0)+1;if(e==='golden')c.golden=true})
  g.action('pass',{x:0,z:1})
  const he=new Person(0,miss),act=(a,v)=>g.action(a,v),press=()=>g.press(0);let u=null,last=0,done=false,i=0
  while(g.phase!=='end'&&i++<120000){
    if(g.duel!==u){
      if(u)last=c.match
      u=g.duel;done=false
      if(u){c.scenes++;c.kinds[u.kind]++;if(last)c.gaps.push(c.match-last)}
    }
    g.update(1/120,he.think(g,1/120,act,press))
    if(u&&u.done>=0&&!done){done=true;const me=g.players[u.a].team===0?0:1,w=+(u.win===me);c.won[u.kind==='shot'?me?'save':'shoot':me?'def':'att'][w]++;if(u.hot)c.won.super[+!u.win]++;if(u.leap)c.won.air[+!u.win]++}
    if(!Number.isFinite(g.b.x+g.b.y+g.b.z+g.user.x+g.user.z))throw Error('NaN')
    if(i>1){c.match+=1/120;if(g.duel)c.slow+=1/120}
  }
  return Object.assign(c,{points:g.points,ended:g.phase==='end',stats:g.stats})
}
const run=process.argv[1]===fileURLToPath(import.meta.url),n=+process.argv[2]||20
if(run&&process.argv[4]){
  const [level,miss]=process.argv.slice(3).map(Number),all=Array.from({length:n},()=>person(level,miss))
  const sum=f=>all.reduce((s,c)=>s+f(c),0),time=sum(c=>c.match),per=f=>(sum(f)/n).toFixed(1),pct=k=>{const w=sum(c=>c.won[k][1]),l=sum(c=>c.won[k][0]);return (w+l?Math.round(100*w/(w+l)):0)+'% of '+((w+l)/n).toFixed(1)}
  const gaps=all.flatMap(c=>c.gaps).sort((a,b)=>a-b),q=p=>gaps[Math.floor(gaps.length*p)]?.toFixed(1),both=e=>per(c=>c.what[0][e]||0)+'/'+per(c=>c.what[1][e]||0)
  console.log(['Easy','Normal','Hard'][level]+' '+miss.toFixed(2)+' s | goals '+per(c=>c.points[0])+' : '+per(c=>c.points[1])+', wins '+Math.round(100*sum(c=>c.points[0]>c.points[1])/n)+'%, golden goal '+Math.round(100*sum(c=>c.golden)/n)+'% | lasts '+(time/n/60).toFixed(1)+
    ' min, a scene every '+(time/sum(c=>c.scenes)).toFixed(1)+' s (gap '+q(.1)+' / '+q(.5)+' / '+q(.9)+'), slow '+Math.round(100*sum(c=>c.slow)/time)+'%\n   keeps the ball '+pct('att')+', wins it '+pct('def')+', scores '+pct('shoot')+', saves '+pct('save')+
    ', super '+pct('super')+', in the air '+pct('air')+' | passes '+both('pass')+', lobs '+both('lob')+', tricks '+both('trick')+', fired up '+both('josh')+', blocked '+both('block'))
}else if(run){
  const lines=[]
  await Promise.all([0,1,2].flatMap(l=>[.15,.09,.05].map(m=>[l,m])).map(([level,miss],i)=>new Promise(ok=>spawn(process.execPath,[fileURLToPath(import.meta.url),n,level,miss],{stdio:['ignore','pipe','inherit']}).stdout.on('data',d=>lines[i]=(lines[i]||'')+d).on('end',ok))))
  console.log(lines.join(''))
}
