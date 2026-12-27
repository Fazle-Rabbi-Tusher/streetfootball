// SI units. The same patch locations drive the surface painting, particles and contact model.
export const MOUTH=1.9, BAR=1.9, R=.137, POST=.066, G=9.81
// Half length and half width of the pitch. The match plays on a pitch K times this one: 1.4 for 4 v 4 (see match.mjs).
export let X=13, Z=6.7, K=1
export function setField(k=1){K=k;X=13*k;Z=6.7*k}
export const clamp=(v,m,M)=>Math.max(m,Math.min(M,v))
const city=[[-10.55,-2.59,1.65,.79],[-7.22,4.83,2.21,.72],[-4.42,-3.4,1.74,.68],[-1.8,2.2,1.12,.53],[3.6,.45,1.45,.72],[5.24,-5.45,2.46,.92],[7.4,3.85,1.42,.62],[11.6,1.46,1.62,.87],[.52,6.36,2.75,.58],[-.5,-6.5,2.51,.62]]
const shore=[[-11.67,1,1.53,.96],[-8.2,-5.629,3.2,.96],[-6.31,2.5,1.79,.81],[-1.56,-1.78,1.26,.54],[1.73,4.17,2.82,.87],[4.85,-3.7,1.86,1.2],[8.49,.081,1.8,.87],[10.8,5.56,2.09,.91],[.8,-6.7,3.11,1.32],[10.6,-6.28,2.8,1.07]]
// The pitches: 0 Old Dhaka, 1 riverbank, 2 neighbourhood field, 3 the Workbench. The first two are told apart by "rural"
// in older code, so true and false still work. The grass field and the Workbench have no puddles: they play like dry Old Dhaka everywhere.
export const venue=v=>[0,1,2,3].includes(+v)?+v:0
const wetPlaces=[city,shore,[],[]],soft=v=>+v===1?1:0
export function patches(v){return wetPlaces[venue(v)]}
export function wet(x,z,rural){
  // The painted ground stretches with the pitch, so the wet patches do too.
  x/=K;z/=K
  for(const a of patches(rural)){
    if(Math.abs(x-a[0])>a[2]*1.14||Math.abs(z-a[1])>a[3]*1.14)continue
    const d=((x-a[0])/a[2])**2+((z-a[1])/a[3])**2
    if(d<1.15)return clamp((1.15-d)*1.5,0,1)
  }
  return 0
}
// The prevailing breeze runs along the pitch: full strength on the open riverbank and field, and what
// is left of it between the houses of Old Dhaka. Use simulation time, so trajectory previews and the
// host integrate the same gust.
export const BREEZE=[.4,1,1,0]
// How fast the way of a ball turns that spins once round itself in 2 PI seconds: radians a second, in the air.
export const CURL=.022
/** One step of a ball. b.heavy: so many times as hard as usual it falls, until it has touched the ground: a lob is up and down again sooner than a real one. */
export function integrate(b,dt,rural,emit,time=0){
  const ground=b.y<=R+.0001&&b.vy<=0
  const wind=b.y>1?(BREEZE[+rural]||0)*clamp((b.y-1)*.7,0,1)*(1.8+.74*Math.sin(3.15*time-1.46*b.x/K+.84*b.z/K)):0
  const v=Math.hypot(b.vx-wind,b.vz)
  const mud=ground?wet(b.x,b.z,rural):0
  // Rolling resistance is speed dependent. Air drag is proportional to speed squared.
  const loss=ground?1.22+.34*soft(rural)+.37*v+mud*(2.34+.43*v):.0108*v*v
  const scale=v>0?Math.max(0,1-dt*loss/v):0
  const curl=b.spin*dt*(ground?.007:CURL)
  const nx=b.vx-b.vz*curl,nz=b.vz+b.vx*curl
  b.vx=(nx-wind)*scale+wind;b.vz=nz*scale
  b.spin*=Math.exp(-(ground?2.37:.54)*dt)
  b.x+=b.vx*dt;b.z+=b.vz*dt
  if(!ground){
    const g=G*(b.heavy||1)
    b.y+=dt*(b.vy-g*dt*.5)
    b.vy-=g*dt
    if(b.y<=R){
      const w=wet(b.x,b.z,rural)
      b.y=R
      // It comes up again as if it had fallen like any other.
      if(b.heavy>1){b.vy/=Math.sqrt(b.heavy);b.heavy=1}
      if(b.vy<-.94)emit('bounce',b)
      b.vy=b.vy<-.94?-b.vy*(.56-.28*w-.064*soft(rural)):0
      b.vx*=.926-.18*w;b.vz*=.926-.18*w
      b.spin*=.61
    }
  }else{b.y=R;b.vy=0}
}
// A sphere against a vertical post or the horizontal crossbar, including the rounded joints.
function strikePipe(b,x,y,z,emit){
  const dx=b.x-x,dy=b.y-y,dz=b.z-z,d=Math.hypot(dx,dy,dz)
  if(d>=R+POST)return false
  const ux=d?dx/d:-Math.sign(x),uy=d?dy/d:0,uz=d?dz/d:0
  b.x+=ux*(R+POST-d+.0005);b.y+=uy*(R+POST-d+.0005);b.z+=uz*(R+POST-d+.0005)
  const normal=b.vx*ux+b.vy*uy+b.vz*uz
  if(normal>=0)return false
  const impulse=1.75*normal
  b.vx=(b.vx-impulse*ux)*.95;b.vy=(b.vy-impulse*uy)*.95;b.vz=(b.vz-impulse*uz)*.95
  b.spin+=uz*b.vx*.74-ux*b.vz*.74
  if(normal<-.65)emit('post',b)
  return true
}
/** Keeps the ball on the pitch. Returns 1 for a goal of the left side, 2 for one of the right side, 3 and 4 when it has flown out over the left or the right end,
 *  -1 when it has come back off the goal or the wall at an end, and otherwise 0. */
export function boundaries(b,emit){
  if(Math.abs(b.z)>Z-R){
    const side=Math.sign(b.z)
    b.z=side*(Z-R)
    if(side*b.vz>0){
      if(Math.abs(b.vz)>1.2)emit('wall',b)
      b.vz*=-.68;b.vx*=.93;b.spin*=-.63
    }
  }
  const s=Math.sign(b.x)
  if(Math.abs(b.x)<X-R-POST-.005)return 0
  const post=strikePipe(b,X*s,clamp(b.y,0,BAR),Math.sign(b.z||1)*MOUTH,emit)
  const bar=strikePipe(b,X*s,BAR,clamp(b.z,-MOUTH,MOUTH),emit)
  if(post||bar){b.shot=false;return -1}
  if(Math.abs(b.z)<MOUTH&&b.y<BAR){
    if(Math.abs(b.x)>X+R)return s>0?1:2
  }else if(Math.abs(b.x)>X-R){
    // Over the crossbar, and over the wall beside it: nothing holds it there.
    if(b.y>BAR+R*.5)return Math.abs(b.x)>X+R?s>0?4:3:0
    b.x=s*(X-R)
    if(b.vx*s>0){
      if(Math.abs(b.vx)>1.3)emit('wall',b)
      b.vx*=-.67;b.vz*=.92;b.spin*=-.54
      b.shot=false
      return -1
    }
  }
  return 0
}
export const netDepth=y=>1.32-.47*y/BAR
/** The ball in the goal. */
export function netStep(b,dt,rural,emit){
  integrate(b,dt,rural,emit)
  const s=Math.sign(b.x),depth=netDepth(b.y)
  if(b.y>BAR-R){b.y=BAR-R;b.vy=-Math.abs(b.vy)*.21}
  if(Math.abs(b.z)>MOUTH-R){b.z=Math.sign(b.z)*(MOUTH-R);b.vz*=-.22}
  if(Math.abs(b.x)>X+depth-R){
    const past=s*b.x-(X+depth-R),v=b.vx*s
    if(v>.45&&!b.net)emit('net',b)
    b.net=true
    // The cloth gives, pulls back like a soft spring and swallows nearly all of the speed.
    b.vx-=s*dt*(past*(v>0?150:26)+v*(v>0?6.5:7))
    const hold=Math.exp(-dt*7);b.vy*=hold;b.vz*=hold
    if(past>.6){b.x=s*(X+depth-R+.6);b.vx=Math.min(0,b.vx*s)*s}
  }else b.net=false
  if(s*b.x<X+R){b.x=s*(X+R);b.vx*= -.26}
}
