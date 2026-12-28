// The ball of the street pitches: an old leather ball that has seen many walls. Pale panels gone yellow, black ones gone grey,
// seams, scuffs, and one panel torn open. Worked out for every point of the ball, so it is as sharp in a close-up as from afar.
import * as T from 'three'
import {paint} from './paint.mjs'
import {R} from './physics.mjs'

// A football has 12 five-sided and 20 six-sided panels. A point belongs to the panel whose flat side it would hit first.
const five=[],six=[],phi=(1+Math.sqrt(5))/2
for(const s of [-1,1])for(const t of [-phi,phi])for(const p of [[0,s,t],[s,t,0],[t,0,s]])five.push(new T.Vector3(...p).normalize())
for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){
  const [a,b,c]=[five[i],five[j],five[k]];if(a.distanceTo(b)<1.1&&b.distanceTo(c)<1.1&&a.distanceTo(c)<1.1)six.push(a.clone().add(b).add(c).normalize())
}
const list=a=>a.map(v=>'vec3('+v.toArray().map(n=>n.toFixed(5)).join()+')').join()
const LEATHER=`
varying vec3 vBall;
float bh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+1.),f.x),f.y),f.z);}
vec3 leather(vec3 n){
  const vec3 A[12]=vec3[12](${list(five)});const vec3 B[20]=vec3[20](${list(six)});
  float one=0.,two=0.,black=0.,who=0.;
  for(int i=0;i<12;i++){float d=dot(n,A[i])/2.327;if(d>one){two=one;one=d;black=1.;who=float(i);}else two=max(two,d);}
  for(int i=0;i<20;i++){float d=dot(n,B[i])/2.267;if(d>one){two=one;one=d;black=0.;who=float(i)+20.;}else two=max(two,d);}
  float seam=(one-two)*2.3,soft=max(fwidth(seam),.0001),tone=fract(who*.618),scuff=bn(n*7.)*.6+bn(n*19.)*.4,fine=bn(n*46.);
  vec3 pale=mix(vec3(.90,.86,.74),vec3(.80,.72,.56),tone*.6+scuff*.3),dark=mix(vec3(.030,.026,.036),vec3(.10,.08,.08),smoothstep(.5,.85,scuff+fine*.2));
  vec3 c=mix(pale,dark,black);
  // Where the paint has gone the brown leather shows.
  c=mix(c,vec3(.42,.25,.13),smoothstep(.73,.79,scuff+.16*fine)*(.7-.3*black));
  // One panel is torn: a dark hole with a frayed edge.
  float tear=who==27.?smoothstep(.115,.15,seam+.05*(bn(n*24.)-.5)):0.;c=mix(c,vec3(.035,.018,.02),tear);
  c=mix(c,vec3(.86,.70,.45),who==27.?smoothstep(.08,.115,seam)*(1.-tear):0.);
  return c*mix(.34,1.,smoothstep(.012-soft,.026+soft,seam));
}`
export function football(parent){
  // In the shade of a tree it stays pale enough to be found at a glance.
  const m=paint({more:{key:'ball',vertPars:'varying vec3 vBall;',vert:'vBall=normalize(position);',fragPars:LEATHER,albedo:'diffuseColor.rgb=leather(normalize(vBall));',
    light:'c=max(c,diffuseColor.rgb*(.62+.26*inverseTransformDirection(normal,viewMatrix).y)*mix(1.,.8,uNight));'}})
  const ball=new T.Mesh(new T.SphereGeometry(R*1.02,28,20),m);ball.castShadow=ball.receiveShadow=true;parent.add(ball);return ball
}
