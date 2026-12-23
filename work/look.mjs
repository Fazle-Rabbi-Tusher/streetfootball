// The two looks of the game. "Real" is the photographic one. "Painted" takes after rickshaw art and
// hand-painted cinema banners: flat saturated colour in two or three tones, and dark outlines.
// "look.painted" is set by view.mjs before a street is built; everything that is built reads it.
import * as T from 'three'
// What a player who has never chosen gets: 0 is Real, 1 is Painted.
export const DEFAULT_LOOK=0
export const look={painted:false}
// The colour of every outline: a warm, nearly black plum.
export const INK='#2b1320'
const ink=new T.Color(INK),glsl=c=>'vec3('+[c.r,c.g,c.b].map(v=>v.toFixed(4)).join()+')'
// Its own random numbers, so that the Real look draws exactly what it did before.
export function dice(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}

// Colour as a sign painter would mix it: stronger, never grey, and a little lighter in the darks.
const hsl={}
export function vivid(c){
  c.getHSL(hsl,T.SRGBColorSpace)
  const s=hsl.s<.07?hsl.s*1.8:Math.min(.92,hsl.s*1.35+.17)
  return c.setHSL(hsl.s<.03?.08:hsl.h,hsl.s<.03?.12:s,.09+hsl.l*.93,T.SRGBColorSpace)
}
// Light falls in three flat tones. The steps are a few pixels soft, so they do not flicker.
let ramp
function tones(){
  if(ramp)return ramp
  const n=128,d=new Uint8Array(n),step=(v,e)=>Math.max(0,Math.min(1,(v-e)/.018+.5))
  for(let i=0;i<n;i++){const v=i/(n-1);d[i]=255*(.62*step(v,.53)+.38*step(v,.735))}
  ramp=new T.DataTexture(d,n,1,T.RedFormat);ramp.minFilter=ramp.magFilter=T.LinearFilter;ramp.needsUpdate=true
  return ramp
}
export const toon=opts=>new T.MeshToonMaterial({gradientMap:tones(),...opts})
// Outlines without another drawing pass: each shape carries a copy of itself, turned inside out and
// marked with "hull", which is pushed outward by a width that grows with the distance to the camera.
// "shine" adds the short highlight a banner painter puts on the upper left of every form.
export function outlined(s,{shine=0,width=1}={}){
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float hull;varying float inkAt;')
    .replace('#include <project_vertex>',`inkAt=hull>0.?1.:0.;
      if(hull>0.)transformed+=normalize(objectNormal)*hull*${width.toFixed(2)}*(.0045+.00125*max(0.,-(modelViewMatrix*vec4(transformed,1.)).z));
      #include <project_vertex>`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float inkAt;')
    .replace('#include <opaque_fragment>',(shine?`
      float lit=smoothstep(.82,.845,dot(normal,vec3(-.42,.74,.525)));
      outgoingLight+=(diffuseColor.rgb*.5+.1)*lit*${shine.toFixed(2)}*(.35+.65*min(1.,reflectedLight.directDiffuse.g*3.));`:'')+`
      outgoingLight=mix(outgoingLight,${glsl(ink)},inkAt);
      #include <opaque_fragment>`)
}
export function inkMat(opts,how={}){
  const m=toon(opts);m.onBeforeCompile=s=>outlined(s,how);m.customProgramCacheKey=()=>'ink'+JSON.stringify(how);return m
}
// The direction in which each corner of a shape moves outward: the mean of the sides that meet there.
const spread=new WeakMap()
function outward(source,flat){
  if(spread.has(source))return spread.get(source)
  const p=flat.attributes.position,q=flat.attributes.normal,at=new Map(),out=new Float32Array(p.count*3)
  const key=i=>Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3)
  for(let i=0;i<p.count;i++){
    const k=key(i),n=[q.getX(i),q.getY(i),q.getZ(i)];if(!at.has(k))at.set(k,[])
    const list=at.get(k);if(!list.some(v=>v[0]*n[0]+v[1]*n[1]+v[2]*n[2]>.98))list.push(n)
  }
  for(let i=0;i<p.count;i++){
    let x=0,y=0,z=0;for(const v of at.get(key(i))){x+=v[0];y+=v[1];z+=v[2]}
    const l=Math.hypot(x,y,z)||1;out[i*3]=x/l;out[i*3+1]=y/l;out[i*3+2]=z/l
  }
  spread.set(source,out);return out
}
// Which earlier corner of a shape is the same as this one, for the shape itself and for its outline, so that the
// graphics card works out each corner once and not once for every triangle that touches it.
const pairs=new WeakMap()
function twins(source,flat){
  if(pairs.has(source))return pairs.get(source)
  const p=flat.attributes.position,q=flat.attributes.normal,n=p.count,own=new Uint32Array(n),line=new Uint32Array(n),a=new Map(),b=new Map()
  const near=v=>Math.round(v*1e5),first=(map,k,i)=>map.has(k)?map.get(k):(map.set(k,i),i)
  const at=i=>near(p.getX(i))+','+near(p.getY(i))+','+near(p.getZ(i))
  for(let i=0;i<n;i++){
    own[i]=first(a,at(i)+','+near(q.getX(i))+','+near(q.getY(i))+','+near(q.getZ(i)),i)
    line[i]=first(b,at(turned(i)),i)
  }
  const both=[own,line];pairs.set(source,both);return both
}
// The outline goes round the other way, so only its inside is ever seen.
const turned=i=>i%3===0?i:i%3===1?i+1:i-1
const axis=[new T.Vector3(),new T.Vector3(),new T.Vector3()],size=new T.Vector3(),box=new T.Box3()
// Adds the outline to one shape of a merged group. "geom" has been moved by "matrix" already. Thin
// things such as wires stay as they are: they are lines anyway.
export function hulled(geom,source,flat,matrix,thick=1){
  const p=geom.attributes.position,q=geom.attributes.normal,n=p.count
  if(!source.boundingBox)source.computeBoundingBox()
  matrix.extractBasis(...axis);source.boundingBox.getSize(size)
  const e=[size.x*axis[0].length(),size.y*axis[1].length(),size.z*axis[2].length()].sort((a,b)=>a-b)
  const w=thick*Math.max(0,Math.min(1,(e[1]-.05)/.12))
  const g=new T.BufferGeometry(),total=w>.05?2*n:n
  const P=new Float32Array(total*3),N=new Float32Array(total*3),H=new Float32Array(total)
  P.set(p.array);N.set(q.array)
  if(total>n){
    const dir=outward(source,flat);for(const a of axis)a.normalize()
    for(let i=0;i<n;i++){
      const from=turned(i),o=(n+i)*3,x=dir[from*3],y=dir[from*3+1],z=dir[from*3+2]
      for(let k=0;k<3;k++)P[o+k]=p.array[from*3+k]
      N[o]=axis[0].x*x+axis[1].x*y+axis[2].x*z;N[o+1]=axis[0].y*x+axis[1].y*y+axis[2].y*z;N[o+2]=axis[0].z*x+axis[1].z*y+axis[2].z*z
      H[n+i]=w
    }
  }
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('hull',new T.BufferAttribute(H,1))
  const [own,line]=twins(source,flat),same=g.userData.same=new Uint32Array(total)
  same.set(own);if(total>n)for(let i=0;i<n;i++)same[n+i]=n+line[i]
  geom.dispose();return g
}
// The shadow of a painted thing needs neither its outline nor its smallest parts. This puts the triangles that
// count first, and the shadow picture then draws only those. A corner whose "hull" is below 0 can be left out.
export function thrifty(mesh){
  const g=mesh.geometry,hull=g.attributes.hull,skip=i=>hull.getX(i)!==0
  const a=g.index.array,from=a.slice(),n=a.length;let first=0,last=n
  for(let i=0;i<n;i+=3)if(!skip(from[i])){a[first++]=from[i];a[first++]=from[i+1];a[first++]=from[i+2]}
  for(let i=n-3;i>=0;i-=3)if(skip(from[i])){a[--last]=from[i+2];a[--last]=from[i+1];a[--last]=from[i]}
  mesh.onBeforeShadow=()=>g.setDrawRange(0,first);mesh.onAfterShadow=()=>g.setDrawRange(0,Infinity)
  return mesh
}
// Gives a shape its index and throws away the corners that no triangle uses.
export function packed(g,index){
  const old=g.attributes.position.count,to=new Int32Array(old).fill(-1),from=[]
  for(let i=0;i<index.length;i++){const k=index[i];if(to[k]<0){to[k]=from.length;from.push(k)}index[i]=to[k]}
  for(const a of Object.values(g.attributes)){
    const n=a.itemSize,was=a.array,now=new was.constructor(from.length*n)
    for(let i=0;i<from.length;i++)for(let k=0;k<n;k++)now[i*n+k]=was[from[i]*n+k]
    a.array=now;a.count=from.length
  }
  g.setIndex(new T.BufferAttribute(index,1));return g
}
// Cuts a large merged mesh into the parts of the ground it stands on, so that what the camera does not see is not
// drawn. The parts share one set of corners. "where" gives the place of a corner, "reach" what is added round it.
export function areas(mesh,where=mesh.geometry.attributes.position,reach=0){
  const g=mesh.geometry,index=g.index.array,parts=new Map()
  for(let i=0;i<index.length;i+=3){
    const a=index[i],x=where.getX(a),key=(x<-9?0:x<0?1:x<9?2:3)+(where.getZ(a)<0?0:4)
    let list=parts.get(key);if(!list)parts.set(key,list=[]);list.push(a,index[i+1],index[i+2])
  }
  const p=new T.Vector3()
  for(const list of parts.values()){
    const part=new T.BufferGeometry(),around=new T.Box3();for(const k in g.attributes)part.setAttribute(k,g.attributes[k])
    part.setIndex(new T.BufferAttribute(new Uint32Array(list),1))
    for(const i of list)around.expandByPoint(p.fromBufferAttribute(where,i))
    part.boundingSphere=around.expandByScalar(reach).getBoundingSphere(new T.Sphere())
    const m=mesh.clone(false);m.geometry=part;m.customDepthMaterial=mesh.customDepthMaterial;m.frustumCulled=true;mesh.parent.add(thrifty(m))
  }
  mesh.removeFromParent();return mesh
}
