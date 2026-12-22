import * as T from 'three'
import {photos} from './photos.mjs'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {R} from './match.mjs'
import {look,vivid,inkMat,hulled,dice,thrifty,areas,packed} from './look.mjs'
const X=13,Z=6.7
export const PI=Math.PI
let seed=3983
export function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
export const pick=arr=>arr[Math.floor(random()*arr.length)]
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
const materials=new Map(),primitives=new Map()
export function mat(c){
  if(c?.isMaterial)return c
  if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}))
  return materials.get(c)
}
function geo(k,fn){if(!primitives.has(k))primitives.set(k,fn());return primitives.get(k)}
export function shape(parent,geometry,c,x,y,z){
  const mesh=new T.Mesh(geometry,mat(c));mesh.position.set(x,y,z)
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
}
export function box(g,c,x,y,z,w,h,d){
  const m=shape(g,geo('cube',()=>new T.BoxGeometry()),c,x,y,z)
  m.scale.set(w,h,d);return m
}
export function oval(g,c,x,y,z,w,h,d,detail=0){
  const m=shape(g,geo('s'+detail,()=>new T.DodecahedronGeometry(1,detail)),c,x,y,z)
  m.scale.set(w,h,d);return m
}
export function tube(g,c,x,y,z,top,bottom,h,n=9){
  const m=shape(g,geo([top,bottom,h,n].join(),()=>new T.CylinderGeometry(top,bottom,h,n)),c,x,y,z)
  return m
}
const up=new T.Vector3(0,1,0)
export function line(g,c,a,b,r=.03,r2=r,n=6){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),mid=A.clone().lerp(B,.5)
  const m=tube(g,c,...mid.toArray(),r2,r,B.distanceTo(A),n)
  m.quaternion.setFromUnitVectors(up,B.sub(A).normalize());return m
}
// Collapse rigid details into single vertex-coloured draw calls, retaining animated joints.
// Project a small repeating weathering map on the merged kerbs, posts and fittings.
const grit=canvas(256,256,(c,w,h)=>{
  const d=c.createImageData(w,h)
  for(let k=0;k<d.data.length;k+=4){
    const v=252-33*random()-(random()<.034?random()*95:0)
    d.data.set([v,v-.5,v-1.4,255],k)
  }
  c.putImageData(d,0,0)
  for(let j=0;j<700;j++){
    const x=random()*w,y=random()*h,r=1+random()**3*11
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'#463b2c31');g.addColorStop(1,'#4b413100')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
})
grit.wrapS=grit.wrapT=T.RepeatWrapping
export const batchMat=new T.MeshLambertMaterial({vertexColors:true,map:grit})
// The Painted look has strokes of a broad brush instead of grit, flat tones of light and outlines.
let strokes,inkBatch
export function brush(){
  if(strokes)return strokes
  const rnd=dice(77)
  strokes=canvas(256,256,(c,w,h)=>{
    c.fillStyle='#f6f3f2';c.fillRect(0,0,w,h);c.lineCap='round'
    for(let i=0;i<150;i++){
      const x=rnd()*w,y=rnd()*h,l=30+rnd()*70,k=rnd()*18-9
      c.strokeStyle=['#ffffff','#efeaea','#f6f3f2','#e9e2e4'][i%4]+'a0';c.lineWidth=3+rnd()*10
      for(const u of [-w,0,w])for(const v of [-h,0,h]){c.beginPath();c.moveTo(x+u,y+v);c.quadraticCurveTo(x+u+l/2,y+v+k,x+u+l,y+v+k*.4);c.stroke()}
    }
  })
  strokes.wrapS=strokes.wrapT=T.RepeatWrapping;return strokes
}
const inked=()=>inkBatch||=inkMat({vertexColors:true,map:brush()})
export function batch(g,deep=false){
  const baked=bake(g,deep)
  if(look.painted){const m=baked&&shape(g,baked,inked(),0,0,0);return m&&(baked.index.count>45e3?areas(m):thrifty(m))}
  return baked&&shape(g,baked,batchMat,0,0,0)
}
const tint=new T.Color()
// Merges the meshes of a group into one geometry and removes them. "each" can add more attributes.
export function bake(g,deep=false,each,only){
  const geos=[],meshes=[],same=[];let count=0
  g.updateWorldMatrix(true,true)
  const inverse=g.matrixWorld.clone().invert()
  function collect(m){
    if(!m.isMesh||m.material.map||m.material.transparent||m.material===batchMat||!m.material.isMeshLambertMaterial||only&&!only(m))return
    let geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    const place=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld)
    if(look.painted){
      // Round things are shaded as round, whatever they are built of.
      if(m.geometry.type==='DodecahedronGeometry'){geom.setAttribute('normal',geom.attributes.position.clone());geom.normalizeNormals()}
      const flat=geom.clone();geom.applyMatrix4(place);geom=hulled(geom,m.geometry,flat,place,m.userData.ink??1);tint.copy(m.material.color);if(!m.userData.raw)vivid(tint)
    }else{
      geom.applyMatrix4(place)
      for(const a of Object.keys(geom.attributes))if(a!=='position'&&a!=='normal')geom.deleteAttribute(a)
    }
    const paint=look.painted?tint:m.material.color
    const size=geom.attributes.position.count*3,colors=new Float32Array(size)
    const uv=new Float32Array(size/3*2),loc=geom.attributes.position
    for(let j=0;j<loc.count;j++){
      const x=loc.getX(j),y=loc.getY(j),z=loc.getZ(j)
      paint.toArray(colors,j*3)
      const shade=.74+.37*Math.min(1,Math.max(y*5.1,0))
      for(let k=0;k<3;k++)colors[j*3+k]*=shade
      uv[2*j]=(x+.62*z)*.73;uv[2*j+1]=(y-.46*x+.63*z)*.73
    }
    geom.setAttribute('uv',new T.BufferAttribute(uv,2))
    geom.setAttribute('color',new T.BufferAttribute(colors,3))
    each?.(geom,m)
    if(look.painted){same.push([geom.userData.same,count]);count+=loc.count;geom.userData={}}
    geos.push(geom);meshes.push(m)
  }
  if(deep)g.traverse(collect);else g.children.forEach(collect)
  if(!geos.length)return
  const baked=mergeGeometries(geos)
  if(look.painted){const index=new Uint32Array(count);for(const [list,at] of same)for(let i=0;i<list.length;i++)index[at+i]=at+list[i];packed(baked,index)}
  for(const m of meshes)m.removeFromParent()
  for(const v of geos)v.dispose()
  return baked
}
export function canvas(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const ctx=c.getContext('2d',{willReadFrequently:w>=3000});paint(ctx,w,h)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
export function decal(g,map,x,y,z,w,h,lit=true){
  const params={map,side:T.DoubleSide,alphaTest:.32}
  const m=shape(g,geo('plane',()=>new T.PlaneGeometry()),lit?new T.MeshLambertMaterial(params):new T.MeshBasicMaterial(params),x,y,z)
  m.castShadow=false;m.scale.set(w,h,1);return m
}
let contact,contactArt
export function shadow(g,size,opacity){
  if(!contact)contact=canvas(64,64,c=>{
    const gr=c.createRadialGradient(32,32,1,32,32,32);gr.addColorStop(0,'#180d12');gr.addColorStop(.6,'#1e0c1055');gr.addColorStop(1,'#11051100')
    c.fillStyle=gr;c.fillRect(0,0,64,64)
  })
  if(look.painted&&!contactArt)contactArt=canvas(64,64,c=>{for(const [r,a] of [[30,.3],[21,.45]]){c.fillStyle='rgba(43,19,32,'+a+')';c.beginPath();c.arc(32,32,r,0,PI*2);c.fill()}})
  const m=decal(g,look.painted?contactArt:contact,0,.019,0,size,size,false)
  Object.assign(m.material,{depthWrite:false,transparent:true,opacity,alphaTest:.001})
  m.rotation.x=-PI/2;return m
}
export function pitch(rural){
  const w=3072,h=1664,scale=96
  return canvas(w,h,(c)=>{
    c.drawImage(photos.tar,0,0,w,h)
    if(rural){
      c.fillStyle='#d3ab7aaf';c.fillRect(0,0,w,h)
      for(let i=0;i<5800;i++){
        const x=random()*w,y=random()*h
        c.fillStyle=pick(['#612e1624','#dbaf792e','#fff3cd44'])
        c.fillRect(x,y,random()*15,random()*3)
      }
    }
    c.translate(w/2,h/2);c.scale(scale,scale)
    for(let k=0;k<4;k++){
      c.save();c.translate((random()-.5)*.078,(random()-.5)*.085)
      c.lineWidth=.025+random()*.04;c.strokeStyle='rgba(246,242,224,'+(k===0?.39:.165)+')'
      c.beginPath();c.rect(-X,-Z,X*2,Z*2);c.moveTo(0,-Z);c.lineTo(0,Z)
      c.moveTo(2.36,0);c.arc(0,0,2.36,0,Math.PI*2)
      for(const s of [-1,1]){
        c.moveTo(s*X,-3.5);c.lineTo(s*(X-3.6),-3.5);c.lineTo(s*(X-3.6),3.5);c.lineTo(s*X,3.5)
        c.moveTo(s*(X-3.6),-1.53);c.quadraticCurveTo(s*(X-2.07),0,s*(X-3.6),1.53)
        for(const n of [-1,1]){
          c.moveTo(s*(X-.59),n*Z);c.quadraticCurveTo(s*(X-.57),n*(Z-.57),s*X,n*(Z-.59))
        }
      }
      c.stroke();c.restore()
    }
    c.fillStyle='#fffee3bb'
    for(const pos of [0,X-3,-X+3]){c.beginPath();c.arc(pos,0,.106,0,PI*2);c.fill()}
    for(let i=0;i<1800;i++){
      const x=random()*32-16,y=(random()*1.7+6.34)*pick([1,-1])
      c.fillStyle=pick(['#70463272','#e0bd8199','#744e3477','#e7dca68a','#22252c45'])
      c.fillRect(x,y,random()*.11,.015+random()*.042)
    }
    const data=c.getImageData(0,0,w,h),pix=data.data
    for(let i=0;i<pix.length;i+=4){
      const n=(random()-.5)*12+(random()<.013?-random()*68:0)
      pix[i]+=n;pix[i+1]+=n;pix[i+2]+=n
    }
    c.putImageData(data,0,0)
  })
}
export function football(parent){
  // The painted ball has bigger black panels, clean white between them and an outline, so it reads from afar.
  const art=look.painted,deep=art?.41:1/3
  const g=group(parent)
  // Truncate an icosahedron to put the twelve black panels on the ball.
  const phi=(1+Math.sqrt(5))/2,vs=[]
  for(const s of [-1,1])for(const t of [-phi,phi])for(const p of [[0,s,t],[s,t,0],[t,0,s]])vs.push(new T.Vector3(...p).normalize())
  const tri=[],color=[]
  function polygon(poly,c){
    const mid=poly.reduce((sum,v)=>sum.add(v),new T.Vector3()).normalize()
    const tangent=poly[0].clone().sub(mid.clone().multiplyScalar(mid.dot(poly[0]))).normalize(),bit=mid.clone().cross(tangent)
    const angle=p=>Math.atan2(p.dot(bit),p.dot(tangent))
    poly.sort((a,b)=>angle(a)-angle(b))
    const rgb=new T.Color(c)
    for(let i=0;i<poly.length;i++)for(const v of [mid,poly[i],poly[(i+1)%poly.length]]){
      tri.push(...v.clone().multiplyScalar(R*1.02).toArray());color.push(...rgb.toArray())
    }
  }
  const cut=(a,b)=>a.clone().lerp(b,deep).normalize()
  for(const a of vs){
    const near=vs.filter(b=>b!==a&&a.distanceTo(b)<1.1)
    polygon(near.map(b=>cut(a,b)),art?0x2b1320:0x222328)
    for(const b of near)for(const c of near)if(vs.indexOf(a)<vs.indexOf(b)&&vs.indexOf(b)<vs.indexOf(c)&&c.distanceTo(b)<1.1)
      polygon([cut(a,b),cut(a,c),cut(b,a),cut(b,c),cut(c,a),cut(c,b)],art?0xfffdf4:0xfffbea)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(tri,3));geom.setAttribute('color',new T.Float32BufferAttribute(color,3));geom.computeVertexNormals()
  const normal=geom.attributes.position.clone()
  for(let k=0;k<normal.count;k++){
    const v=new T.Vector3().fromBufferAttribute(normal,k).normalize()
    normal.setXYZ(k,...v.toArray())
    const colors=geom.attributes.color,f=art||k%3===0?1:.76+random()*.13
    colors.setXYZ(k,colors.getX(k)*f,colors.getY(k)*f,colors.getZ(k)*f)
  }
  geom.setAttribute('normal',normal)
  if(art){
    const all=hulled(geom,geom,geom.clone(),new T.Matrix4()),c=all.attributes.hull.count,cols=new Float32Array(c*3)
    cols.set(color);all.setAttribute('color',new T.BufferAttribute(cols,3))
    shape(g,all,inkMat({vertexColors:true},{shine:.5,width:1.15}),0,0,0).scale.setScalar(1.06);return g
  }
  shape(g,geom,new T.MeshStandardMaterial({vertexColors:true,roughness:.65}),0,0,0)
  return g
}
