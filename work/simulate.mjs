import {Match} from './match.mjs'
for(const mode of ['still','run','pass','skill','shoot','up']){
for(let level=0;level<3;level++){
let totals=[0,0,0,0,0,0,0],n=5
for(let rep=0;rep<n;rep++){
  let max=0,stuck=0,losses=0
  const g=new Match(level,60,e=>{if(e==='take')losses++},false,false,+process.env.SIZE||3)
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
