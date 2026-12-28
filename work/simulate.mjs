// node simulate.mjs                    the ways to play of the older rules, on every level
// node simulate.mjs duels [matches]    with duels: a weak, an average and a strong person on every level, all nine at the same time
import {Match,X} from './match.mjs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
// A person who runs at the ball, presses when he is near, dribbles at goal, passes when he is closed in and shoots from
// eight metres. "miss" is how far he is from the perfect moment on average, in seconds. He sees and decides a few times a second,
// a weak one less often than a strong one, and does not always sprint.
export function person(level,miss,seconds=180,seen={}){
  const bell=()=>{let s=0;for(let i=0;i<12;i++)s+=Math.random();return (s-6)*miss*1.2533}
  const c={match:0,slow:0,scenes:0,gaps:[],kinds:{tackle:0,slide:0,shot:0},won:{att:[0,0],def:[0,0],shoot:[0,0],save:[0,0]},...seen}
  const g=new Match(level,seconds,()=>{});g.duels=true;g.action('pass',{x:0,z:1})
  const every=Math.round(120*(.12+1.3*miss))
  let k={x:0,z:0},u=null,plan=0,last=0,done=false,i=0,wait=0,aim=1
  while(g.phase!=='end'&&i++<90000){
    const p=g.user,b=g.b,has=g.owner===p
    if(g.duel!==u){
      if(u)last=c.match
      u=g.duel;plan=bell();done=false
      if(u){c.scenes++;c.kinds[u.kind]++;if(last)c.gaps.push(c.match-last)}
    }
    if(u){
      const mine=g.players[u.a].team===0?0:1
      if(u.err[mine]===null&&u.t>=u.beat[mine]+plan)g.press(0)
      if(u.done>=0&&!done){done=true;c.won[u.kind==='shot'?mine?'save':'shoot':mine?'def':'att'][+(u.win===mine)]++}
    }else if(g.phase==='play'&&i%every===0){
      const to=(x,z)=>{const m=Math.hypot(x,z)||1;return {x:x/m,z:z/m,sprint:i%600<360}}
      if(has){
        const foe=g.closest(g.team(1),p),near=Math.hypot(foe.x-p.x,foe.z-p.z),far=X-b.x
        k=to(X-p.x,-p.z*.5+(near<2.6&&foe.x>p.x?(p.z>foe.z?1:-1)*6:0))
        if(g.charging){if(g.charge>wait)g.action('release',{x:1,z:aim})}
        else if(far<8+plan*9&&Math.abs(p.z)<6){aim=Math.random()<.5?-.8:.8;wait=.3+Math.random()*.5;g.action('shoot',k)}
        else if(near<2.2&&Math.random()<.22||p.held>2.5&&Math.random()<.14)g.action('pass',{x:1,z:Math.random()*2-1})
      }else{
        k=to(b.x+b.vx*.2-p.x,b.z+b.vz*.2-p.z)
        const t=g.arrival(p)
        if(t!==null){if(t<.3&&X-p.x<8&&Math.random()<.5)g.action('shoot',{x:1,z:Math.random()<.5?-.8:.8})}
        else if(g.owner?.team===1&&Math.hypot(b.x-p.x,b.z-p.z)<1.7&&Math.random()<.6)g.action(Math.random()<.2?'slide':'shoot',k)
      }
      if(g.owner===g.keeper(0)&&Math.random()<.1)g.action('pass',{x:1,z:0})
    }
    g.update(1/120,k)
    if(!Number.isFinite(b.x+b.y+b.z+p.x+p.z))throw Error('NaN')
    if(i>1){c.match+=1/120;if(g.duel)c.slow+=1/120}
  }
  return Object.assign(c,{points:g.points,ended:g.phase==='end'})
}
const mode=process.argv[2]
if(mode==='duels'&&process.argv[4]){
  const [level,miss]=process.argv.slice(4).map(Number),n=+process.argv[3],all=[]
  for(let i=0;i<n;i++)all.push(person(level,miss))
  const sum=f=>all.reduce((s,c)=>s+f(c),0),time=sum(c=>c.match),pct=k=>{const w=sum(c=>c.won[k][1]),l=sum(c=>c.won[k][0]);return (w+l?Math.round(100*w/(w+l)):0)+'% of '+((w+l)/n).toFixed(1)}
  const gaps=all.flatMap(c=>c.gaps).sort((a,b)=>a-b),q=p=>gaps[Math.floor(gaps.length*p)]?.toFixed(1)
  console.log(['Easy','Normal','Hard'][level]+' '+miss.toFixed(2)+' s | every '+(time/sum(c=>c.scenes)).toFixed(1)+' s, gap '+q(.1)+' / '+q(.5)+' / '+q(.9)+' | slow '+Math.round(100*sum(c=>c.slow)/time)+'% | goals '+(sum(c=>c.points[0])/n).toFixed(1)+' : '+(sum(c=>c.points[1])/n).toFixed(1)+
    ' | keeps the ball '+pct('att')+', wins it '+pct('def')+', scores '+pct('shoot')+', saves '+pct('save')+' | slides '+(sum(c=>c.kinds.slide)/n).toFixed(1)+' | lasts '+(time/n/60).toFixed(1)+' min')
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
