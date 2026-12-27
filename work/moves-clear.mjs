// The last word on a pose of a street move or a save: no boot in the ball, no hand through a head, a chest or a leg. Both work on the
// finished rig (lengths of the figure) and remember where they moved a foot or a hand to, so that it stays on that side.
import {P,DIM} from './engine/doll/skeleton.mjs'
import {SIZE} from './engine/config.mjs'
import {clamp} from './engine/core/math.mjs'
const BALL=.137/SIZE,A={x:0,y:0,z:0},B={x:0,y:0,z:0},Q={x:0,y:0,z:0,d:0,k:0}
// The place on the line from A to B that is nearest to a point.
function near(x,y,z){
  const dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,k=clamp(((x-A.x)*dx+(y-A.y)*dy+(z-A.z)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1)
  Q.k=k;Q.x=A.x+dx*k;Q.y=A.y+dy*k;Q.z=A.z+dz*k;Q.d=Math.hypot(Q.x-x,Q.y-y,Q.z-z)||1e-6
}
// Moves the end of a leg or an arm by a vector; knee and elbow keep pointing where they did.
function shift(rig,root,x,y,z,low){
  const p=rig.p,r=root*3,m=r+3,e=r+6,leg=root>=P.thL
  rig.ik(root,p[e]+x,Math.max(low,p[e+1]+y),p[e+2]+z,p[m]-(p[r]+p[e])/2,p[m+1]-(p[r+1]+p[e+1])/2-(leg?0:.02),p[m+2]-(p[r+2]+p[e+2])/2,1,leg?1:-1)
}
/** Boots and shins stay outside of the ball b. kept: six numbers that belong to this player. busy: feet that are on the ball as they should be. most: how
 * far a foot is moved in one picture; it never jumps. */
export function offBall(rig,b,kept,busy,most=.05){
  for(let i=0;i<2;i++){
    const root=i?P.thR:P.thL,ft=root+2,o=i*3;let x=kept[o]*.82,y=kept[o+1]*.82,z=kept[o+2]*.82
    if(Math.abs(x)+Math.abs(y)+Math.abs(z)>.002)shift(rig,root,x,y,z,DIM.ankle);else x=y=z=0
    for(let n=busy?.[i]?5:0;n<5;n++){
      // The boot, from the heel to the toes; then the shin with its sock.
      rig.point(ft,0,-.02,-.035,A);rig.point(ft,0,-.03,.125,B);near(b.x,b.y,b.z);let need=BALL+.042,s=1
      if(Q.d>=need){rig.point(root+1,0,-.06,0,A);rig.point(root+1,0,-DIM.shin,0,B);near(b.x,b.y,b.z);need=BALL+.04;s=Math.max(.45,Q.k)}
      if(Q.d>=need)break
      let dx=Q.x-b.x,dy=Q.y-b.y,dz=Q.z-b.z;const l=Math.hypot(dx,dz)||1e-6
      let k=(need-Q.d)/Q.d/s
      // Not into the ground: beside the ball instead, or over it when he is over it already. Under a ball in the air there is room.
      if(dy<l*.9&&b.y<BALL+.14){k=(Math.sqrt(Math.max(0,need*need-dy*dy))-l)/l/s;dy=0}
      shift(rig,root,dx*k,dy*k,dz*k,DIM.ankle);x+=dx*k;y+=dy*k;z+=dz*k
    }
    const mx=x-kept[o],my=y-kept[o+1],mz=z-kept[o+2],far=Math.hypot(mx,my,mz);if(far>most&&!busy?.[i]){const k=1-most/far;shift(rig,root,-mx*k,-my*k,-mz*k,DIM.ankle);x-=mx*k;y-=my*k;z-=mz*k}
    kept[o]=x;kept[o+1]=y;kept[o+2]=z
  }
}
// What a hand must not go into: joint, from and to in its own frame, how thick.
const BODY=[[P.head,0,.17,0,0,.21,0,.15],[P.chest,0,.02,0,0,.2,0,.112],[P.pelvis,-.04,0,0,.04,0,0,.105],[P.thL,0,-.04,0,0,-.33,0,.072],[P.thR,0,-.04,0,0,-.33,0,.072],[P.shL,0,0,0,0,-.33,0,.05],[P.shR,0,0,0,0,-.33,0,.05]]
/** Hands stay outside of his own body and that of the other one (a rig, or null). */
export function offBody(rig,foe,kept){
  for(let i=0;i<2;i++){
    const root=i?P.uaR:P.uaL,o=i*3;let x=kept[o]*.82,y=kept[o+1]*.82,z=kept[o+2]*.82
    if(Math.abs(x)+Math.abs(y)+Math.abs(z)>.002)shift(rig,root,x,y,z,.04);else x=y=z=0
    for(let n=0;n<2;n++)for(const r of [rig,foe])if(r)for(const c of BODY){
      r.point(c[0],c[1],c[2],c[3],A);r.point(c[0],c[4],c[5],c[6],B)
      // The middle of the hand, and half way down the forearm.
      for(const [part,far,s] of HAND){
        rig.point(root+part,0,far,0,H);near(H.x,H.y,H.z);const need=c[7]+.03;if(Q.d>=need)continue
        const k=(need-Q.d)/Q.d/s,dx=(H.x-Q.x)*k,dy=(H.y-Q.y)*k,dz=(H.z-Q.z)*k;shift(rig,root,dx,dy,dz,.04);x+=dx;y+=dy;z+=dz
      }
    }
    kept[o]=x;kept[o+1]=y;kept[o+2]=z
  }
}
/** Somebody who stands with the ball in his arms has it in front of his chest: the body gives way, the feet stay. kept: one number. */
export function giveWay(rig,b,yaw,kept){
  const p=rig.p,fx=Math.sin(yaw),fz=Math.cos(yaw);let back=kept[0]*.86
  for(const c of [BODY[1],BODY[0]]){
    rig.point(c[0],c[1],c[2],c[3],A);rig.point(c[0],c[4],c[5],c[6],B);near(b.x,b.y,b.z)
    // How far back until the ball just touches him.
    const need=BALL+c[7]-.01,x=b.x-Q.x,z=b.z-Q.z,f=x*fx+z*fz,q=need*need-(b.y-Q.y)**2-Math.max(0,x*x+z*z-f*f);if(q>0)back=Math.max(back,Math.sqrt(q)-f)
  }
  kept[0]=back=Math.min(back,.4);if(back<.003)return
  for(let i=0;i<2;i++){const e=(i?P.ftR:P.ftL)*3,f=FEET[i];f[0]=p[e];f[1]=p[e+1];f[2]=p[e+2]}
  for(let i=0;i<45;i+=3){p[i]-=fx*back;p[i+2]-=fz*back}
  for(let i=0;i<2;i++){const e=(i?P.ftR:P.ftL)*3,f=FEET[i];shift(rig,i?P.thR:P.thL,f[0]-p[e],f[1]-p[e+1],f[2]-p[e+2],0)}
}
const FEET=[[0,0,0],[0,0,0]]
const H={x:0,y:0,z:0},HAND=[[2,-.05,1],[1,-.12,.6]]
