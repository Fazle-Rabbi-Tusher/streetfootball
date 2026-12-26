// How somebody is built. All moves are made for one body, a boy of 1.56 m. Here his bones become those of the one who is drawn: longer or shorter legs,
// trunk and arms, broader or narrower shoulders. That happens to the finished picture, so neither the moves nor the rules know of it.
// A foot that stands on the ground, a hand that leans on it, and both at the ball stay exactly where they were, and the knee or elbow makes up for the
// difference: so nothing slides and nothing misses the ball. Free in the air a limb keeps its angles.
import {SIZE as S} from './engine/config.mjs'
import {NP,P,qmul,qrot} from './engine/doll/skeleton.mjs'
const {sqrt,acos,sin,cos,min,max,hypot,abs,sign}=Math
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k
// The usual lengths, as in skeleton.mjs: ankle above the ground, thigh and shin, hip to pelvis, pelvis to chest, chest to neck, chest to shoulder, half the
// shoulders, upper arm, forearm.
const ANKLE=.07,LEG=.345,HIP=.045,WAIST=.065,NECK=.34,SHOULDER=.275,HALF=.16,UPPER=.25,FORE=.215
const T=new Float64Array(20),V=new Float64Array(3)
export class Stature{
  /** build: [legs, trunk, arms, head, shoulders], 1 is the boy of 1.56 m. */
  constructor([legs=1,trunk=1,arms=1,head=1,broad=1]=[]){
    Object.assign(this,{legs,trunk,arms,head,broad,plain:legs===1&&trunk===1&&arms===1&&broad===1})
    this.p=new Float64Array(NP*3);this.q=new Float64Array(NP*4)
    // How much higher the middle of the head is than it would be: x, y, z in metres on the pitch.
    this.rise={x:0,y:0,z:0}
    const hip=ANKLE+2*LEG*legs,pel=hip+HIP,chest=pel+WAIST*trunk,neck=chest+NECK*trunk,sh=chest+SHOULDER*trunk,x=HALF*broad,el=sh-UPPER*arms,wr=el-FORE*arms
    /** The joints of the resting stance in which the body is modelled, arms hanging and feet together, in the units of the rig. */
    this.rest=[[0,pel,0],[0,chest,0],[0,neck,0],[x,sh,0],[x,el,0],[x,wr,0],[-x,sh,0],[-x,el,0],[-x,wr,0],[.082,hip,0],[.082,ANKLE+LEG*legs,0],[.082,ANKLE,0],[-.082,hip,0],[-.082,ANKLE+LEG*legs,0],[-.082,ANKLE,0]]
    Object.assign(this,{hip,pel,chest,neck,sh,wr})
  }
  /** Where a point of the usual body in the resting stance is on this one. arm: whether it belongs to an arm. */
  place(x,y,arm,o){
    if(arm){
      const top=ANKLE+2*LEG+HIP+WAIST+SHOULDER,low=top-UPPER-FORE;o[0]=x+sign(x)*HALF*(this.broad-1)
      o[1]=y>top?this.sh+y-top:y>low?this.sh-(top-y)*this.arms:this.wr+y-low
    }else{
      const hip=ANKLE+2*LEG,pel=hip+HIP,chest=pel+WAIST,neck=chest+NECK
      o[0]=x*(1+(this.broad-1)*smooth(.95,1.12,y)*(1-smooth(1.16,1.2,y)))
      o[1]=y<ANKLE?y:y<hip?ANKLE+(y-ANKLE)*this.legs:y<pel?this.hip+y-hip:y<chest?this.pel+(y-pel)*this.trunk:y<neck?this.chest+(y-chest)*this.trunk:this.neck+y-neck
    }
    return o
  }
  /** This body in the pose of a rig; its p and q are then like those of a rig. ball: {x,y,z}, what hands and feet may be busy with, or nothing. */
  fit(rig,ball){
    const {p:A,q:Q}=rig,{p,q,legs:L,trunk:R,arms:M,broad:B,rise:O}=this;q.set(Q)
    if(this.plain)p.set(A)
    else{
      // On his feet he is higher by what his legs are longer, upside down by his arms and his trunk, and on the ground not at all.
      const upright=smooth(-.35,.35,1-2*(Q[0]*Q[0]+Q[2]*Q[2])),h=A[1]/S,at=A[1];let up=S*mix(((M-1)*(UPPER+FORE)+(R-1)*(NECK))*clamp((h-.1)/.9),(L-1)*2*LEG*clamp((h-ANKLE)/.735),upright)
      // Short legs that do not reach the ground any more: then he goes down a little.
      const reach=2*LEG*L*S*.9995;let down=0
      for(const s of [P.thL,P.thR]){
        const i=s*3,f=i+6,w=this.held(A,f,ball),x=A[i]-A[f],z=A[i+2]-A[f+2],y=A[i+1]+up-A[f+1],far=x*x+z*z
        if(w>.01&&y>0&&far+y*y>reach*reach)down=max(down,(y-sqrt(max(0,reach*reach-far)))*w)
      }
      up-=min(down,.07*S);p[0]=A[0];p[1]=at+up;p[2]=A[2]
      for(let k=0;k<3;k++){p[3+k]=p[k]+(A[3+k]-A[k])*R;p[6+k]=p[3+k]+(A[6+k]-A[3+k])*R}
      qrot(Q,P.chest*4,1,0,0,V,0);const X=V[0],Y=V[1],Z=V[2]
      for(const s of [P.uaL,P.uaR]){
        const i=s*3,x=A[i]-A[3],y=A[i+1]-A[4],z=A[i+2]-A[5],out=(x*X+y*Y+z*Z)*(B-R)
        p[i]=p[3]+x*R+X*out;p[i+1]=p[4]+y*R+Y*out;p[i+2]=p[5]+z*R+Z*out
        const w=this.gripped(A,i+6,ball);this.limb(A,Q,s,UPPER*S,FORE*S,M,w,-1)
      }
      for(const s of [P.thL,P.thR]){const i=s*3;for(let k=0;k<3;k++)p[i+k]=p[k]+A[i+k]-A[k];this.limb(A,Q,s,LEG*S,LEG*S,L,this.held(A,i+6,ball),1)}
    }
    // The head turns about its joint; it is bigger or smaller too.
    qrot(Q,P.head*4,0,.195*S*(this.head-1),0,V,0);O.x=p[6]-A[6]+V[0];O.y=p[7]-A[7]+V[1];O.z=p[8]-A[8]+V[2]
    return this
  }
  // How firmly a foot is held where it is, 0 to 1: by the ground he stands on, or by the ball. Lying or sliding he does not stand on it.
  held(A,i,b){
    const h=i-6,g=smooth(.32*S,.11*S,A[i+1])*smooth(.4,.75,(A[h+1]-A[i+1])/(hypot(A[h]-A[i],A[h+1]-A[i+1],A[h+2]-A[i+2])||1))
    return b?max(g,smooth(.75,.34,hypot(A[i]-b.x,A[i+1]-b.y,A[i+2]-b.z))):g
  }
  gripped(A,i,b){const g=smooth(.24*S,.12*S,A[i+1]);return b?max(g,smooth(.6,.3,hypot(A[i]-b.x,A[i+1]-b.y,A[i+2]-b.z))):g}
  // An arm or a leg from its place s on, times k as long as it was. w: how much its end stays where it was. bend: 1 for a knee, -1 for an elbow.
  limb(A,Q,s,l1,l2,k,w,bend){
    const {p,q}=this,i=s*3,m=i+3,e=i+6
    if(w<=.001||k===1&&abs(p[i]-A[i])+abs(p[i+1]-A[i+1])+abs(p[i+2]-A[i+2])<1e-6){for(let n=0;n<3;n++){p[m+n]=p[i+n]+(A[m+n]-A[i+n])*k;p[e+n]=p[m+n]+(A[e+n]-A[m+n])*k}return}
    let x0=A[e]-A[i],y0=A[e+1]-A[i+1],z0=A[e+2]-A[i+2];const d0=hypot(x0,y0,z0)||1e-6
    let x1=mix(p[i]+x0*k,A[e],w)-p[i],y1=mix(p[i+1]+y0*k,A[e+1],w)-p[i+1],z1=mix(p[i+2]+z0*k,A[e+2],w)-p[i+2],d1=hypot(x1,y1,z1)||1e-6
    const L1=l1*k,L2=l2*k;x0/=d0;y0/=d0;z0/=d0;x1/=d1;y1/=d1;z1/=d1;d1=clamp(d1,abs(L1-L2)+.02,(L1+L2)*.9995)
    // The turn from the old way to the new one, and the hinge of the knee turned along with it.
    let a=y0*z1-z0*y1,b=z0*x1-x0*z1,c=x0*y1-y0*x1,o=1+x0*x1+y0*y1+z0*z1;const n=1/(sqrt(a*a+b*b+c*c+o*o)||1);T[0]=a*n;T[1]=b*n;T[2]=c*n;T[3]=o*n
    qmul(T,0,Q,s*4,T,4);qrot(T,4,1,0,0,V,0);qmul(T,0,Q,s*4+4,T,8)
    const at=(p,q,d)=>acos(clamp((p*p+d*d-q*q)/(2*p*d),-1,1)),turn=(g,j,to)=>{const h=sin(g/2);T[12]=V[0]*h;T[13]=V[1]*h;T[14]=V[2]*h;T[15]=cos(g/2);qmul(T,12,T,j,q,to)}
    turn(-(at(L1,L2,d1)-at(l1,l2,min(d0,l1+l2)))*bend,4,s*4);turn((at(L2,L1,d1)-at(l2,l1,min(d0,l1+l2)))*bend,8,s*4+4)
    qrot(q,s*4,0,-L1,0,V,0);for(let n=0;n<3;n++)p[m+n]=p[i+n]+V[n];qrot(q,s*4+4,0,-L2,0,V,0);for(let n=0;n<3;n++)p[e+n]=p[m+n]+V[n]
  }
}
