import * as T from 'three'
import {BAR,MOUTH,X,netDepth} from './physics.mjs'
import {line,box,tube,group,PI} from './art.mjs'
// The back, roof and sides share a displacement field at their seams.
export function goal(scene,props,sign,rural){
  const f=group(props,X*sign,0,0)
  const rope=0xb4ac9a,bar=rural?0xcdad7c:0xe7e7de,tint=sign===1?0xa53e31:0x276c5b
  const points=[],index=[]
  function panel(n,m,point){
    const base=points.length/3
    for(let y=0;y<=m;y++)for(let x=0;x<=n;x++){
      const k=base+y*(n+1)+x
      points.push(...point(x/n,y/m))
      if(x)index.push(k-1,k)
      if(y)index.push(k-n-1,k)
    }
  }
  const depth=netDepth(BAR)
  for(const s of [-1,1]){
    const z=MOUTH*s
    line(f,bar,[0,0,z],[0,BAR,z],.066,.066,12)
    line(f,rope,[0,BAR,z],[sign*depth,BAR,z],.036)
    line(f,rope,[sign*depth,BAR,z],[sign*1.32,.04,z],.038)
    line(f,bar,[0,.042,z],[sign*1.32,.042,z],.042)
    for(const k of [0,1,5,6])tube(f,tint,0,.152+k*.265,z,.067,.067,.071,16)
    for(const y of [.12,BAR-.16,BAR-.11,BAR-.06])tube(f,0x654733,0,y,z,.073,.073,.022,12)
    box(f,0x994627,.07*sign,.08,z+s*.135,.36,.16,.18)
    panel(7,12,(u,v)=>[sign*u*netDepth(v*BAR),v*BAR,z])
  }
  line(f,bar,[0,BAR,-MOUTH],[0,BAR,MOUTH],.066,.066,12)
  for(const [x,y] of [[1.32,.04],[depth,BAR]])line(f,rope,[sign*x,y,-MOUTH],[sign*x,y,MOUTH],.027)
  panel(25,12,(u,v)=>[sign*netDepth(v*BAR),v*BAR,(2*u-1)*MOUTH])
  panel(25,7,(u,v)=>[sign*v*depth,BAR,(2*u-1)*MOUTH])
  const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(points,3)
  geo.setAttribute('position',pos);geo.setIndex(index)
  const net=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xf1eede,opacity:.59,transparent:true}))
  net.position.x=X*sign;net.frustumCulled=false
  scene.add(net)
  return function(g,t){
    const hit=g.ripple,impact=hit&&hit.x*sign>0&&g.phase==='goal'
    const age=impact?hit.time-g.delay:0
    for(let i=0;i<pos.count;i++){
      const x=points[i*3],y=points[i*3+1],z=points[i*3+2]
      const factor=Math.min(1,Math.abs(x)*1.67)*Math.max(0,Math.min(1,y*4.5))
      let flex=.015*Math.sin(y*3+z*4+t*2)+.05*Math.sin(y*PI/BAR)
      if(impact){
        const r=Math.hypot(y-hit.y,z-hit.z)
        const a=Math.max(0,age-.029*r)
        flex+=hit.power*Math.exp(-r*r*.572-a*4.24)*Math.sin(a*22.3)*.94
      }
      pos.setXYZ(i,x+sign*factor*flex,y-.052*factor*Math.cos(z*.73)+.009*Math.sin(4*z+y)*factor,z)
    }
    pos.needsUpdate=true
  }
}
