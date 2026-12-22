import * as T from 'three'
import {BAR,MOUTH,X,netDepth} from './physics.mjs'
import {line,oval,group,PI} from './art.mjs'
import {look} from './look.mjs'
// A bamboo pole: tapering internodes in slightly different tones with a dark ring at every node.
function bamboo(g,a,b,r=.066,n=10){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),k=Math.max(1,Math.round(len/.33))
  const at=t=>a.map((v,i)=>v+(b[i]-v)*t)
  for(let i=0;i<k;i++){
    const r0=r*(1-.12*i/k),r1=r*(1-.12*(i+1)/k)
    line(g,(look.painted?[0xffc83a,0xffd95c,0xf7b92e,0xffd24a]:[0xc9b566,0xd6c47a,0xbcab5c,0xcfbc6e])[i%4],at(i/k),at((i+1)/k),r0,r1,n)
    if(i)line(g,look.painted?0xd8332b:0x7a6833,at(i/k-.013/len),at(i/k+.013/len),r0*1.13,r0*1.13,n)
  }
  for(const t of [0,1])line(g,0x8d7b45,at(t-.004/len),at(t+.004/len),r*.8,r*.8,n)
}
// Coir rope wound round a joint.
function lash(g,x,y,z,r,axis){
  for(let i=-2;i<=2;i++){
    const o=i*.021,a=[x,y,z],b=[x,y,z]
    a[axis]+=o-.009;b[axis]+=o+.009
    line(g,i%2?0x8a7450:0x6e5a3b,a,b,r,r,9)
  }
}
// The back, roof and sides share a displacement field at their seams.
export function goal(scene,props,sign,rural){
  const f=group(props,X*sign,0,0)
  const rope=0xb4ac9a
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
    bamboo(f,[0,0,z],[0,BAR+.19,z],.07,12)
    bamboo(f,[0,BAR,z],[sign*depth,BAR,z],.034,8)
    bamboo(f,[sign*depth,BAR+.05,z],[sign*1.32,.02,z],.037,8)
    bamboo(f,[-.05*sign,.042,z],[sign*1.4,.042,z],.04,8)
    // Diagonal brace and the rope lashings that hold the frame together.
    bamboo(f,[sign*.04,1.02,z+s*.075],[sign*.98,.03,z+s*.075],.03,8)
    lash(f,0,BAR,z,.078,1);lash(f,sign*depth,BAR,z,.046,0);lash(f,sign*1.32,.045,z,.05,0)
    oval(f,0x6f6a5c,sign*.02,.03,z+s*.14,.13,.07,.11)
    oval(f,0x857d6b,-sign*.09,.025,z-s*.02,.09,.05,.08)
    panel(7,12,(u,v)=>[sign*u*netDepth(v*BAR),v*BAR,z])
  }
  bamboo(f,[0,BAR,-MOUTH-.27],[0,BAR,MOUTH+.27],.068,12)
  bamboo(f,[sign*depth,BAR,-MOUTH-.1],[sign*depth,BAR,MOUTH+.1],.034,8)
  bamboo(f,[sign*1.32,.042,-MOUTH-.1],[sign*1.32,.042,MOUTH+.1],.04,8)
  panel(25,12,(u,v)=>[sign*netDepth(v*BAR),v*BAR,(2*u-1)*MOUTH])
  panel(25,7,(u,v)=>[sign*v*depth,BAR,(2*u-1)*MOUTH])
  const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(points,3)
  geo.setAttribute('position',pos);geo.setIndex(index)
  const net=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xf1eede,opacity:.59,transparent:true}))
  net.position.x=X*sign;net.frustumCulled=false
  scene.add(net)
  const cord=net.material.color.clone()
  // The painted net is made of flat cords as thick as string, turned to the camera in the shader.
  let cords
  if(look.painted){
    net.visible=false
    const g=new T.InstancedBufferGeometry(),data=new T.InstancedInterleavedBuffer(new Float32Array(index.length*3),6)
    data.setUsage(T.DynamicDrawUsage);g.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,1,0,1,-1,0],3));g.setIndex([0,2,1,0,3,2])
    g.setAttribute('a',new T.InterleavedBufferAttribute(data,3,0));g.setAttribute('b',new T.InterleavedBufferAttribute(data,3,3));g.instanceCount=index.length/2
    cords=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{color:net.material},
      vertexShader:`attribute vec3 a,b;void main(){
        vec4 p=modelViewMatrix*vec4(a,1.),q=modelViewMatrix*vec4(b,1.);
        vec3 d=normalize(q.xyz-p.xyz+1e-5),o=normalize(cross(d,p.xyz));vec4 v=mix(p,q,position.x);
        v.xyz+=o*position.y*max(.0075,-v.z*.00072)+d*(position.x-.5)*.012;gl_Position=projectionMatrix*v;}`,
      fragmentShader:`uniform vec3 color;void main(){gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`}))
    cords.material.uniforms.color={value:net.material.color};cord.set(0xfffaf0)
    cords.position.x=X*sign;cords.frustumCulled=false;cords.data=data;scene.add(cords)
  }
  function update(g,t){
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
    if(cords){
      const to=cords.data.array,from=pos.array
      for(let i=0;i<index.length;i++){const k=index[i]*3;to[i*3]=from[k];to[i*3+1]=from[k+1];to[i*3+2]=from[k+2]}
      cords.data.needsUpdate=true
    }else pos.needsUpdate=true
  }
  update.night=k=>net.material.color.copy(cord).multiplyScalar(1-.42*k)
  return update
}
