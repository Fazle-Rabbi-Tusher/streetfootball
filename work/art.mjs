import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {atOnce} from './pieces.mjs'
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
// Strokes of a broad brush over everything that is built of plain shapes.
let strokes
export function brush(){
  if(strokes)return strokes
  strokes=canvas(256,256,(c,w,h)=>{
    c.fillStyle='#efeae6';c.fillRect(0,0,w,h);c.lineCap='round'
    for(let i=0;i<190;i++){
      const x=random()*w,y=random()*h,l=26+random()*74,k=random()*20-10
      c.strokeStyle=['#ffffff','#e2dad8','#f3eeea','#d8d0d2','#fff8ec'][i%5]+'90';c.lineWidth=3+random()*11
      for(const u of [-w,0,w])for(const v of [-h,0,h]){c.beginPath();c.moveTo(x+u,y+v);c.quadraticCurveTo(x+u+l/2,y+v+k,x+u+l,y+v+k*.4);c.stroke()}
    }
  })
  strokes.wrapS=strokes.wrapT=T.RepeatWrapping;return strokes
}
// Collapse rigid details into single vertex-coloured draw calls, retaining animated joints.
export const batchMat=new T.MeshLambertMaterial({vertexColors:true,map:brush()})
// batchBit, bakeBit and canvasBit are the same as jobs that can be interrupted (pieces.mjs), for what takes longer than a moment.
export function* batchBit(g,deep=false){const baked=yield* bakeBit(g,deep);return baked&&shape(g,baked,batchMat,0,0,0)}
export function batch(...a){return atOnce(()=>batchBit(...a))}
// Merges the meshes of a group into one geometry and removes them. "each" can add more attributes.
export function bake(...a){return atOnce(()=>bakeBit(...a))}
export function* bakeBit(g,deep=false,each,only){
  const geos=[],meshes=[],all=[]
  g.updateWorldMatrix(true,true)
  const inverse=g.matrixWorld.clone().invert()
  function collect(m){
    if(!m.isMesh||m.material.map||m.material.transparent||m.material===batchMat||!m.material.isMeshLambertMaterial||only&&!only(m))return
    const geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    const place=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld)
    // Round things are shaded as round, whatever they are built of.
    if(m.geometry.type==='DodecahedronGeometry'){geom.setAttribute('normal',geom.attributes.position.clone());geom.normalizeNormals()}
    geom.applyMatrix4(place);const paint=m.material.color
    for(const a of Object.keys(geom.attributes))if(a!=='position'&&a!=='normal')geom.deleteAttribute(a)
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
    geos.push(geom);meshes.push(m)
  }
  if(deep)g.traverse(m=>all.push(m));else all.push(...g.children)
  for(const m of all){collect(m);yield}
  if(!geos.length)return
  const baked=mergeGeometries(geos);yield
  for(const m of meshes)m.removeFromParent()
  for(const v of geos)v.dispose()
  return baked
}
/** A picture. paint(g,w,h) draws it; for canvasBit it may be a generator. */
export function canvas(...a){return atOnce(()=>canvasBit(...a))}
export function* canvasBit(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const ctx=c.getContext('2d',{willReadFrequently:w>=3000}),job=paint(ctx,w,h);if(job?.next)yield* job
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
