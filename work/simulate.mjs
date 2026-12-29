// node simulate.mjs                    the ways to play of the older rules, on every level
// node simulate.mjs duels [matches]    with duels: a weak, an average and a strong person on every level, all nine at the same time
// The tests use the same person (see Person): on his own in duel-test.mjs, and two of them against each other in lag-test.mjs.
import {Match,X} from './match.mjs'
import {left} from './duel.mjs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const to=(x,z)=>{const m=Math.hypot(x,z)||1;return {x:x/m,z:z/m}},apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
/** Somebody at the controls: he runs at the ball, presses when he is near, dribbles at goal, shows a street move with room round him, passes when he is closed in,
 * crosses from the wing and shoots from eight metres. side: 0 green, 1 red. miss: how far he is from the perfect moment on average, in seconds. He sees and
 * decides a few times a second, a weak one less often than a strong one, and does not always sprint. */
export class Person{
  constructor(side,miss){Object.assign(this,{side,miss,k:{x:0,z:0},t:0,next:0,u:null,plan:0,did:false,aim:.8,wait:.4})}
  bell(){let s=0;for(let i=0;i<12;i++)s+=Math.random();return (s-6)*this.miss*1.2533}
  /** One step of dt seconds in the match g, as he sees it. act(button,stick): what he presses in the play. press(): his press in a scene. Returns where he runs. */
  think(g,dt,act,press){
    const s=this.side,p=g.users[s],u=g.duel,ch=g.ch[s];this.t+=dt
    if(u!==this.u){this.u=u;this.plan=this.bell();this.did=false}
    if(u){
      const me=g.players[u.a].team===s?0:1
      if(!this.did&&u.err[me]===null&&(u.kind!=='shot'||!me||u.struck)&&left(u,me)<=-this.plan){this.did=true;press()}
      return this.k
    }
    if(!p||g.phase!=='play')return this.k
    // dir: the way he attacks. far: from the ball to the goal line.
    const b=g.b,dir=s?-1:1
    if(ch.on&&ch.v>this.wait){act(ch.kind==='lob'?'lobRelease':'release',{x:dir,z:this.aim});return this.k}
    if(this.t<this.next)return this.k
    this.next=this.t+.12+1.3*this.miss
    if(g.owner===p){
      const foe=g.closest(g.team(1-s),p),near=apart(foe,p),far=X-b.x*dir
      this.k=to(X*dir-p.x,-p.z*.5+(near<2.6&&(foe.x-p.x)*dir>0?(p.z>foe.z?1:-1)*6:0))
      if(ch.on||g.trick);
      else if(far<8+this.bell()*9&&Math.abs(p.z)<6){this.aim=Math.random()<.5?-.8:.8;this.wait=.3+Math.random()*.5;act('shoot',this.k)}
      else if(near>4&&Math.random()<.06)act('skill',this.k)
      else if(p.x*dir>1&&Math.abs(p.z)>4&&Math.random()<.12){this.aim=-Math.sign(p.z)*.8;this.wait=.3+Math.random()*.3;act('lob',this.k)}
      else if(near<2.2&&Math.random()<.22||p.held>2.5&&Math.random()<.14)act('pass',{x:dir,z:Math.random()*2-1})
    }else{
      this.k=to(b.x+b.vx*.2-p.x,b.z+b.vz*.2-p.z);const t=g.arrival(p)
      if(t!==null){if(t<.3&&X-p.x*dir<8&&Math.random()<.5)act('shoot',{x:dir,z:Math.random()<.5?-.8:.8})}
      else if(g.owner?.team===1-s&&!g.owner.gk&&apart(b,p)<1.7&&Math.random()<.6)act(Math.random()<.2?'slide':'shoot',this.k)
    }
    this.k.sprint=this.t%5<3
    if(g.owner===g.keeper(s)&&Math.random()<.1)act('pass',{x:dir,z:0})
    return this.k
  }
}
/** A whole match of such a person against the computer. The result: what happened, see c. */
export function person(level,miss,seconds=180,seen={}){
  // match, slow: real seconds altogether and in scenes. gaps: seconds between two scenes. won: [lost, won] by what he did in them.
  const c={match:0,slow:0,scenes:0,gaps:[],kinds:{tackle:0,slide:0,shot:0},won:{att:[0,0],def:[0,0],shoot:[0,0],save:[0,0]},...seen}
  const g=new Match(level,seconds,()=>{});g.duels=true;g.action('pass',{x:0,z:1})
  const he=new Person(0,miss),act=(a,k)=>g.action(a,k),press=()=>g.press(0);let u=null,last=0,done=false,i=0
  while(g.phase!=='end'&&i++<90000){
    if(g.duel!==u){
      if(u)last=c.match
      u=g.duel;done=false
      if(u){c.scenes++;c.kinds[u.kind]++;if(last)c.gaps.push(c.match-last)}
    }
    g.update(1/120,he.think(g,1/120,act,press));const p=g.user,b=g.b
    if(u&&u.done>=0&&!done){done=true;const me=g.players[u.a].team===0?0:1;c.won[u.kind==='shot'?me?'save':'shoot':me?'def':'att'][+(u.win===me)]++}
    if(!Number.isFinite(b.x+b.y+b.z+p.x+p.z))throw Error('NaN')
    if(i>1){c.match+=1/120;if(g.duel)c.slow+=1/120}
  }
  return Object.assign(c,{points:g.points,ended:g.phase==='end',tricks:g.stats[0].tricks})
}
const mode=process.argv[2]
if(mode==='duels'&&process.argv[4]){
  const [level,miss]=process.argv.slice(4).map(Number),n=+process.argv[3],all=[]
  for(let i=0;i<n;i++)all.push(person(level,miss))
  const sum=f=>all.reduce((s,c)=>s+f(c),0),time=sum(c=>c.match),pct=k=>{const w=sum(c=>c.won[k][1]),l=sum(c=>c.won[k][0]);return (w+l?Math.round(100*w/(w+l)):0)+'% of '+((w+l)/n).toFixed(1)}
  const gaps=all.flatMap(c=>c.gaps).sort((a,b)=>a-b),q=p=>gaps[Math.floor(gaps.length*p)]?.toFixed(1)
  console.log(['Easy','Normal','Hard'][level]+' '+miss.toFixed(2)+' s | every '+(time/sum(c=>c.scenes)).toFixed(1)+' s, gap '+q(.1)+' / '+q(.5)+' / '+q(.9)+' | slow '+Math.round(100*sum(c=>c.slow)/time)+'% | goals '+(sum(c=>c.points[0])/n).toFixed(1)+' : '+(sum(c=>c.points[1])/n).toFixed(1)+
    ' | keeps the ball '+pct('att')+', wins it '+pct('def')+', scores '+pct('shoot')+', saves '+pct('save')+' | slides '+(sum(c=>c.kinds.slide)/n).toFixed(1)+', street moves '+(sum(c=>c.tricks)/n).toFixed(1)+' | lasts '+(time/n/60).toFixed(1)+' min')
}else if(mode==='duels'){
  // The number of matches has to come before the other two, which only the runs started here are given.
  const lines=[],jobs=[]
  for(const [i,[level,miss]] of [0,1,2].flatMap(l=>[.15,.09,.05].map(m=>[l,m])).entries())
    jobs.push(new Promise(ok=>spawn(process.execPath,[fileURLToPath(import.meta.url),'duels',process.argv[3]||'20',level,miss]).stdout.on('data',d=>lines[i]=(lines[i]||'')+d).on('end',ok)))
  await Promise.all(jobs);console.log(lines.join(''))
}else if(mode===undefined&&process.argv[1]===fileURLToPath(import.meta.url))
for(const mode of ['still','run','pass','skill','shoot','up']){
for(let level=0;level<3;level++){
let totals=[0,0,0,0,0,0,0],n=5
for(let rep=0;rep<n;rep++){
  let max=0,stuck=0,losses=0
  const g=new Match(level,60,e=>{if(e==='take')losses++},false,false,+process.env.SIZE||4)
  let k={x:0,z:0}
  for(let i=0;i<12000&&g.phase!=='end';i++){
    const {user:p,b}=g,has=g.owner===p
    if(i%12===0&&mode!=='still'){
      k={x:1,z:0,sprint:mode!=='run'}
      if(!has){
        const m=Math.hypot(b.x-p.x,b.z-p.z)||1
        k.x=(b.x-p.x)/m;k.z=(b.z-p.z)/m
        if(m<1.1)g.action('shoot',k)
      }else if(mode==='up'||mode==='skill'||mode==='pass'){
        const close=g.team(1).some(q=>Math.hypot(q.x-p.x,q.z-p.z)<2&&q.x>=p.x)
        if(mode==='up')k.z=-.6
        if(mode==='skill'&&close)g.action('skill',k)
        if(mode==='pass'&&close&&p.x<6)g.action('pass',k)
      }
      if(has&&mode!=='run'){
        if(g.charging&&g.charge>.55){g.action('release',{x:1,z:rep%2?1:-1})}
        else if(!g.charging&&(mode==='shoot'||p.x>2.3))g.action('shoot',k)
      }
    }
    const ox=b.x,oz=b.z;g.update(1/120,k)
    if(!Number.isFinite(b.x+b.z+b.y))throw Error('NaN')
    if(g.phase==='play'&&Math.hypot(b.x-ox,b.z-oz)<.002)stuck++;else stuck=0
    max=Math.max(max,stuck/120)
  }
  ;[...g.points,...g.stats.map(x=>x.shots),losses,max,g.stats[0].hold].forEach((x,i)=>totals[i]+=x)
}
console.log(mode,level,totals.map(x=>Math.round(10*x/n)/10).join(' '))
}
}
