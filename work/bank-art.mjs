// The painting of the riverbank: the silt of the pitch, the shade that lies on it, the far bank, everything woven,
// thatched, sewn or written, and the leaves that hang into the picture close to the camera. All of it is drawn here in code.
import * as T from 'three'
import {K,clamp,patches} from './physics.mjs'
import {PAINT,airUniforms} from './paint.mjs'
import {smooth,inland,LEVEL,FAR,mirror,mirrorGL} from './water.mjs'
const PI=Math.PI,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t
let seed=70391
export const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const pick=a=>a[Math.floor(rnd()*a.length)]
const grain=Float32Array.from({length:4096},()=>rnd()-.5)
export function noise(x,y){
  const u=Math.floor(x),v=Math.floor(y);let a=x-u,b=y-v;a*=a*(3-2*a);b*=b*(3-2*b)
  const g=(i,j)=>grain[(j&63)*64+(i&63)];return (g(u,v)*(1-a)+g(u+1,v)*a)*(1-b)+(g(u,v+1)*(1-a)+g(u+1,v+1)*a)*b
}
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c.getContext('2d',{willReadFrequently:w<=512}),c]}
const picture=(c,colour=true)=>{const t=new T.CanvasTexture(c);t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t}
// One pull of the brush: a bent line with blunt ends.
function pull(g,x,y,l,a,w,c,bend=.1){const u=Math.cos(a)*l/2,v=Math.sin(a)*l/2,k=(rnd()-.5)*l*bend*2;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x-u,y-v);g.quadraticCurveTo(x-v*k/l,y+u*k/l+k,x+u,y+v);g.stroke()}
const again=(S,x,y,r,fn)=>{for(const i of [-S,0,S])for(const j of [-S,0,S])if(x+i>-r&&x+i<S+r&&y+j>-r&&y+j<S+r)fn(x+i,y+j)}

// ---- The ground.
// How grassy a place is: 0 bare silt, 1 thick turf. It creeps a little over the touchlines and leaves paths to the landing,
// the stall and the huts.
const paths=[[1.9,-9.2,1.5,2.2],[-6.4,-8.4,1.9,1.1],[10,-8.9,2.6,1],[18.4,0,1.5,3.4],[-17.2,0,1.6,3]]
export function turf(x,z){
  const edge=Math.max(Math.abs(z)-6.75,(Math.abs(x)-13.5)*.8),v=noise(x*.55+4,z*.8)*1.3+noise(x*1.9,z*2.2+3)*.6
  let t=smooth(-.35,1.05,edge+v*1.15);for(const [cx,cz,rx,rz] of paths)t*=1-.9*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2))
  return t*smooth(.35,1.5,inland(x,z)+v*.5)
}
// The way out from the middle of the nearest wet patch, 1 at the edge that physics.mjs uses, with a ragged rim.
const wetOut=(x,z)=>{let d=9;for(const [cx,cz,rx,rz] of patches(1)){const dx=(x-cx)/rx,dz=(z-cz)/rz;if(dx*dx+dz*dz<9)d=Math.min(d,Math.sqrt(dx*dx+dz*dz))}
  return d>8?d:d+noise(x*1.5+3,z*2.3)*.5+noise(x*4.3,z*6.1+9)*.22}
export const wetness=(x,z)=>1-smooth(.95,1.5,wetOut(x,z))
const S=64,GW=2048,GH=1110
function* silt(){
  const [g,c]=sheet(GW,GH);g.fillStyle='#ab957a';g.fillRect(0,0,GW,GH);g.lineCap='round'
  // Broad pulls of a wide brush first, then narrower ones: cream, clay, pink and cool grey, mostly along the pitch.
  const wide=['#cdb48c','#93806a','#bf9a74','#877f80','#d6bc8e','#a07a60','#8f8786']
  for(let i=0;i<620;i++){if(i%200===199)yield;g.globalAlpha=.10+rnd()*.16;pull(g,rnd()*GW,rnd()*GH,90+rnd()*300,(rnd()-.5)*.5,24+rnd()*70,pick(wide))}
  for(let i=0;i<3600;i++){if(i%700===0)yield;g.globalAlpha=.12+rnd()*.22;pull(g,rnd()*GW,rnd()*GH,18+rnd()*80,(rnd()-.5)*.6,3+rnd()*11,pick(wide))}
  g.globalAlpha=1;g.save();g.translate(GW/2,GH/2);g.scale(S,S)
  // The van and the bicycles that cross the pitch on their way to the ferry: two soft ruts with a lit rim.
  const track=(x0,z0,x1,z1,bend,wide)=>{for(const [o,w,c] of [[.03,wide*1.5,'#f3e2c03a'],[0,wide,'#5f493a55'],[-.012,wide*.4,'#4a3a3440']]){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,z0+o);for(let i=1;i<=40;i++){const t=i/40;g.lineTo(mix(x0,x1,t),mix(z0,z1,t)+Math.sin(t*PI)*bend+.08*Math.sin(t*17)+o)}g.stroke()}}
  for(const o of [-.42,.42])track(-16,-5.2+o,16,-6.9+o,.9,.10);track(-16,7.4,16,5.2,-1,.06);track(-16,1.2,16,3.4,1.4,.05)
  // Bare feet: a sole, a ball and five toes, pressed in with a bright edge.
  for(let w=0;w<46;w++){
    if(w%15===0)yield
    let x=rnd()*30-15,z=rnd()*16-8,a=rnd()*TAU
    for(let i=0;i<8+rnd()*14;i++){
      a+=(rnd()-.5)*.3;x+=Math.cos(a)*.42;z+=Math.sin(a)*.42;if(Math.abs(x)>15.6||Math.abs(z)>8.4)break
      const s=i%2?1:-1;g.save();g.translate(x-Math.sin(a)*s*.085,z+Math.cos(a)*s*.085);g.rotate(a+s*.12)
      g.fillStyle='#fbeccb66';g.beginPath();g.ellipse(.014,.022,.13,.058,0,0,TAU);g.fill();g.fillStyle='#54414066'
      g.beginPath();g.ellipse(-.058,0,.05,.038,0,0,TAU);g.ellipse(.035,0,.058,.047,0,0,TAU);g.fill()
      for(let k=0;k<5;k++){g.beginPath();g.arc(.108-.006*k,(k-2)*.021*s,.014-.001*k,0,TAU);g.fill()}g.restore()
    }
  }
  // Shells, bits of brick, straw and dry leaves, most of them near the edges.
  for(let i=0;i<900;i++){
    if(i%300===0)yield
    const far=rnd()<.7,x=far?rnd()*31-15.5:(13+rnd()*2.6)*pick([-1,1]),z=far?(5.9+rnd()*2.6)*pick([-1,-1,1]):rnd()*16-8,k=rnd(),a=rnd()*TAU
    g.save();g.translate(x,z);g.rotate(a);const r=.014+rnd()**2*.034
    g.fillStyle='#3d2f3a55';g.beginPath();g.ellipse(r*.6,r*.5,r*1.2,r*.8,0,0,TAU);g.fill()
    if(k<.45){g.fillStyle=pick(['#fff6e2','#f6dcc6','#f1e6d2']);g.beginPath();g.ellipse(0,0,r*1.2,r*.85,0,0,PI);g.fill();g.strokeStyle='#b99c8c';g.lineWidth=.004;for(let j=1;j<4;j++){g.beginPath();g.moveTo(0,0);g.lineTo(r*1.1*Math.cos(j*PI/4),r*.8*Math.sin(j*PI/4));g.stroke()}}
    else if(k<.75){g.fillStyle=pick(['#b9803a','#8a6a34','#d3aa52','#71753a']);g.beginPath();g.ellipse(0,0,r*2.4,r*.9,0,0,TAU);g.fill()}
    else{g.fillStyle=pick(['#a4553c','#8d8078','#7a7f86','#c98d62']);g.beginPath();g.ellipse(0,0,r,r*.8,0,0,TAU);g.fill()}
    g.restore()
  }
  // Mud thrown out of the wet places.
  for(const [cx,cz,rx,rz] of patches(1))for(let i=0;i<70;i++){const a=rnd()*TAU,r=.95+rnd()**2*.8,q=.01+rnd()**3*.045;g.fillStyle='#4b3b3a77';g.beginPath();g.ellipse(cx+rx*r*Math.cos(a),cz+rz*r*Math.sin(a),q*1.5,q*.8,a,0,TAU);g.fill()}
  g.restore();return c
}
// Red: standing water, green: damp silt, blue: where the wind has combed ripples.
function* wetMask(){
  const W=1024,H=555,[g,c]=sheet(W,H),d=g.createImageData(W,H),p=d.data
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(!x&&y%32===0)yield
    const u=(x-W/2)/32,v=(y-H/2)/32,m=wetOut(u,v),k=(x+y*W)*4
    p[k]=255*(1-smooth(.62,.86,m));p[k+1]=m<8?255*(1-smooth(.82,1.75,m)):0;p[k+2]=255*smooth(-.05,.22,noise(u*.42+2,v*.6+7)+noise(u*1.3,v*1.6)*.35);p[k+3]=255
  }
  g.putImageData(d,0,0);return c
}
// A tile without a seam. Red: ripples as pairs of light and dark strokes. Green: grains. Blue: plates of dried mud.
function* combed(){
  const Q=512,[g,c]=sheet(Q,Q),[e]=sheet(Q,Q);g.fillStyle=e.fillStyle='#808080';g.fillRect(0,0,Q,Q);e.fillRect(0,0,Q,Q);g.lineCap='round'
  for(let j=0;j<34;j++)for(let i=0;i<11;i++){
    const y=(j+.5*(i%2))*Q/34+(rnd()-.5)*7,x=(i+rnd())*Q/11,l=26+rnd()*44,k=(rnd()-.5)*9,w=2.4+rnd()*3.4
    again(Q,x,y,60,(u,v)=>{for(const [o,t] of [[w*.55,'#30303088'],[-w*.45,'#f0f0f0a0']]){g.strokeStyle=t;g.lineWidth=w;g.beginPath();g.moveTo(u,v+o);g.quadraticCurveTo(u+l/2,v+o+k,u+l,v+o+k*.2);g.stroke()}})
  }
  for(let i=0;i<5200;i++){if(i%1300===0)yield;const v=rnd()<.5?40+rnd()*50:170+rnd()*85;e.fillStyle='rgba('+v+','+v+','+v+',.7)';const r=.5+rnd()**4*2.6;again(Q,rnd()*Q,rnd()*Q,4,(x,y)=>{e.beginPath();e.ellipse(x,y,r*1.2,r*.8,0,0,TAU);e.fill()})}
  yield
  const a=g.getImageData(0,0,Q,Q),b=e.getImageData(0,0,Q,Q).data,p=a.data,N=11,px=new Float32Array(N*N),py=new Float32Array(N*N)
  for(let i=0;i<N*N;i++){px[i]=.12+rnd()*.76;py[i]=.12+rnd()*.76}
  for(let y=0;y<Q;y++)for(let x=0;x<Q;x++){
    if(!x&&y%48===0)yield
    const u=x/Q*N,v=y/Q*N,cx=Math.floor(u),cy=Math.floor(v),k=(x+y*Q)*4;let m=9,n=9
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=(cy+j+N)%N*N+(cx+i+N)%N,dx=cx+i+px[q]-u,dy=cy+j+py[q]-v,r=Math.sqrt(dx*dx+dy*dy);if(r<m){n=m;m=r}else if(r<n)n=r}
    p[k+1]=b[k];p[k+2]=255*clamp((n-m)*2.2,0,1)
  }
  g.putImageData(a,0,0);return c
}
// The shade over the pitch. The sun is low at the left, so every crown lies stretched to the right. Red and green are two
// layers of leaves that sway against each other, blue is steady shade (roofs, trunks).
function* shade(){
  const w=1024,h=555,s=w/32,[g,c]=sheet(w,h);g.fillStyle='#000';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(s,s);g.globalCompositeOperation='lighter';g.lineCap='round'
  const leaves=['255,0,0','0,255,0'],trunk=(x0,z0,x1,z1,a,b)=>{g.strokeStyle='#00f';for(let i=0;i<8;i++){g.lineWidth=mix(a,b,i/7);g.beginPath();g.moveTo(mix(x0,x1,i/8),mix(z0,z1,i/8)+.12*Math.sin(i*.8));g.lineTo(mix(x0,x1,(i+1)/8),mix(z0,z1,(i+1)/8)+.12*Math.sin(i*.8+.8));g.stroke()}}
  // A crown: heaps of leaves, thick in the middle, torn at the rim, with a few holes of sun.
  const tree=(x,z,rx,rz,n)=>{
    const heaps=Array.from({length:Math.round(6+rx*2)},(_,i)=>{const a=i*2.4,r=Math.sqrt((i+.5)/(6+rx*2))*.86;return [x+Math.cos(a)*rx*r,z+Math.sin(a)*rz*r,.34*Math.min(rx,rz*1.6)*(1.15-r*.5)]})
    for(const col of leaves)for(const [hx,hz,hr] of heaps)for(let i=0;i<n;i++){
      const a=rnd()*TAU,r=Math.sqrt(rnd());g.save();g.translate(hx+Math.cos(a)*hr*1.35*r,hz+Math.sin(a)*hr*.8*r);g.rotate((rnd()-.5)*1.6);g.fillStyle='rgba('+col+','+(.92-.35*r)+')';g.beginPath();g.ellipse(0,0,.14+rnd()*.26,.06+rnd()*.10,0,0,TAU);g.fill();g.restore()
    }
  }
  const palm=(x,z,r)=>{for(const col of leaves)for(let i=0;i<11;i++){
    const a=i/11*TAU+rnd()*.3,l=r*(.8+rnd()*.3);g.strokeStyle='rgba('+col+',.9)';g.lineWidth=.036*r
    for(let j=1;j<19;j++){const t=j/19,px=x+Math.cos(a)*l*t*1.35,pz=z+Math.sin(a)*l*t*.72+.22*t*t*r,q=.24*r*Math.sin(PI*Math.min(1,t*.85+.12));for(const e of [-1,1]){g.beginPath();g.moveTo(px,pz);g.lineTo(px+Math.cos(a+e*.8)*q*1.3,pz+Math.sin(a+e*.8)*q*.8);g.stroke()}}
  }}
  // The rain tree along the back at the left, the palms before the huts, big trees behind the camera, two long palms across the near side.
  tree(-9.4,-6.9,7.6,2.3,58);tree(-14.6,-4.4,3,2,44);tree(-.6,-7.7,4.4,1.1,40);yield;tree(9.4,-7.7,5.4,1.1,42)
  yield;tree(-9.4,6.2,7.4,2.9,64);tree(-15,2.6,2.6,2.4,40);yield;tree(-.8,7.5,5.2,1.7,50);tree(14.4,6.9,3.6,2.4,46);tree(7.6,8.3,5.4,1.2,42);tree(15.2,-3.2,2,2.8,36)
  yield;trunk(-2,7.6,5.4,4.6,.20,.12);palm(5.8,4.45,2.5);trunk(4,8.4,10.9,4.1,.18,.11);palm(11.2,3.9,2.2);palm(6.2,-6.3,2.3);palm(12.2,-6.4,2.5)
  return c
}
const colour=x=>{const c=new T.Color(x);return 'vec3('+[c.r,c.g,c.b].map(v=>v.toFixed(4))+')'}
/** The material of all land here: silt, turf, lines, puddles. The mesh gives `lay`: x how grassy, y how much darker (old shade). */
export function* ground(){
  const macro=picture(yield* silt()),mask=picture(yield* wetMask(),false),tile=picture(yield* combed(),false),canopy=picture(yield* shade(),false)
  macro.wrapS=macro.wrapT=T.MirroredRepeatWrapping;tile.wrapS=tile.wrapT=T.RepeatWrapping
  const m=new T.MeshLambertMaterial();m.canopy=canopy;m.addEventListener('dispose',()=>{for(const t of [macro,mask,tile,canopy])t.dispose()})
  m.userData.more={key:'silt',uniforms:{tMacro:{value:macro},tMask:{value:mask},tTile:{value:tile},...mirror()},
    vertPars:'attribute vec2 lay;varying vec2 vLay;',vert:'vLay=lay;',
    fragPars:`uniform sampler2D tMacro,tMask,tTile;varying vec2 vLay;vec3 gWet,gTile;float gTurf,gSun;${mirrorGL}
    // How far from the nearest line of the pitch, in units of the small pitch.
    float lines(vec2 p){
      vec2 q=abs(p),e=q-vec2(13.,6.7);float d=abs(max(e.x,e.y));
      if(max(e.x,e.y)<.2){
        d=min(d,min(q.x,abs(length(p)-2.36)));
        if(q.x>9.3)d=min(d,max(abs(q.y-3.5),9.4-q.x));if(q.y<3.5)d=min(d,abs(q.x-9.4));
        if(q.y<1.53){float k=q.y/1.53;d=min(d,abs(q.x-10.165+.765*k*k)/sqrt(1.+k*k));}
        d=min(d,abs(length(e)-.55));d=min(d,max(0.,min(length(p),length(vec2(q.x-10.,q.y)))-.09));
      }
      return d;
    }`,
    albedo:`
    vec2 u=vPW.xz/${K.toFixed(4)};float eye=distance(vPW,cameraPosition);
    vec4 b1=texture2D(tBrush,u*.19),b2=texture2D(tBrush,u.yx*vec2(.07,.043)+.4);float br=b1.r-.5,bb=b2.r-.5;
    gTile=texture2D(tTile,u*.30+bb*.03).rgb;vec2 muv=vec2(u.x/32.+.5,.5-u.y/17.34);vec2 ins=step(abs(muv-.5),vec2(.5));
    gWet=texture2D(tMask,muv).rgb;gWet.rg*=ins.x*ins.y;gWet.b=mix(.5+bb,gWet.b,ins.x*ins.y);gSun=canopy(vPW);
    vec3 dry=texture2D(tMacro,muv).rgb*(1.+bb*.38);
    float near=smoothstep(34.,9.,eye);
    dry*=1.+(gTile.r-.5)*.62*gWet.b*mix(.35,1.,near)+(gTile.g-.5)*.42*near;
    // Dried plates round the wet places, then dark damp silt.
    float ring=smoothstep(.02,.22,gWet.g)*(1.-smoothstep(.34,.62,gWet.g));dry*=1.-.42*ring*smoothstep(.16,.03,gTile.b);dry=mix(dry,dry*vec3(1.09,1.05,1.),ring*smoothstep(.16,.3,gTile.b));
    float damp=smoothstep(.34,.72,gWet.g+br*.25);dry=mix(dry,dry*vec3(.46,.42,.44),damp);
    // The sand is dark as far as the last wave came.
    float lap=(vPW.y/${K.toFixed(4)}-(${LEVEL}))/.34+br*.7;dry*=mix(vec3(.42,.40,.43),vec3(1.),smoothstep(.1,.9,lap));
    gTurf=smoothstep(.34,.60,vLay.x+br*.55+(gTile.g-.5)*.2);
    vec3 grass=mix(${colour('#355c2a')},${colour('#6d8a3a')},smoothstep(-.25,.3,bb+br*.8));
    diffuseColor.rgb=mix(dry,grass,gTurf*.92);
    // The lines: a groove scratched with a stick and filled with lime, broken where feet went over it.
    float wob=(texture2D(tBrush,u*.043).r-.5)*.05,ld=lines(u+wob),aa=max(.004,eye*.0011);
    float worn=smoothstep(-.36,-.18,br+(gTile.g-.5)*.5-.1*gWet.r),lime=smoothstep(.036+aa+br*.03,.036-aa+br*.03,ld);
    diffuseColor.rgb*=1.-.34*smoothstep(.105+aa,.055,ld)*(1.-gTurf*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.90,.82),lime*mix(.45,1.,worn));
    diffuseColor.rgb*=vLay.y;`,
    light:`
    float sunny=min(gSun,sunShade);
    // Where shade begins the light glows through: the warm edge that makes a painting sunny.
    c+=diffuseColor.rgb*vec3(1.1,.34,.06)*sunny*(1.-sunny)*2.*(1.-uNight);
    vec3 eyeWay=normalize(vPW-cameraPosition);
    float jig=(gTile.r-.5)*.10+br*.12+.025*sin(vPW.x*3.+uClock*1.4+br*9.);
    // The true ray shows only the empty top of the sky; bent down, the pools hold clouds and the far trees.
    vec3 way=normalize(vec3(eyeWay.x+jig*.4,max(.03,-eyeWay.y*.52+jig*.35),eyeWay.z)),glass=mirrored(vPW,way);
    float fr=.30+.66*pow(1.-clamp(-eyeWay.y,0.,1.),2.2),pool=smoothstep(.30,.62,gWet.r+br*.16);
    c=mix(c,c*.32+glass*fr*(1.12+1.5*uNight+.9*br),pool*.95);
    // Damp silt shines a little, and the rim of each pool catches the sun.
    c+=glass*damp*(1.-pool)*smoothstep(.02,.22,br+(gTile.r-.5)*.4)*.34;
    float rim=smoothstep(.22,.34,gWet.r+br*.16)*(1.-smoothstep(.36,.46,gWet.r+br*.16));c+=rim*(uSun*.20*sunny+glass*.14);`}
  return m
}

// ---- The far bank: three rows of trees, each paler and bluer, painted once and set up as three long screens in the haze.
const FW=2048,FH=1024
export function* farBank(scene){
  const [g,c]=sheet(FW,FH);g.lineCap='round'
  const blob=(x,y,rx,ry,n,tone,r0,r1)=>{for(let i=0;i<n;i++){const a=rnd()*TAU,r=Math.sqrt(rnd());g.fillStyle=pick(tone);g.beginPath();g.ellipse(x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r,r0+rnd()*(r1-r0),(r0+rnd()*(r1-r0))*.7,rnd()*3,0,TAU);g.fill()}}
  // A crown is laid in dark first; the sun then touches the upper left in three smaller and brighter layers.
  const crown=(x,y,rx,ry,t,k=1)=>{const n=rx*ry*.05*k;blob(x,y,rx,ry,30+n*2.2,t[0],3,7);blob(x-rx*.12,y-ry*.18,rx*.82,ry*.74,12+n*1.2,t[1],2.4,5.5);blob(x-rx*.26,y-ry*.36,rx*.6,ry*.5,6+n*.7,t[2],2,4.4);blob(x-rx*.36,y-ry*.52,rx*.4,ry*.32,3+n*.3,t[3],1.4,3.2)}
  const palm=(x,y,h,lean,t)=>{
    g.strokeStyle=t[4];g.lineWidth=3.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+lean*.2,y-h*.6,x+lean,y-h);g.stroke()
    for(let i=0;i<13;i++){const a=-PI/2+(i-6)*.42+(rnd()-.5)*.2,l=19+rnd()*9,ex=x+lean+Math.cos(a)*l,ey=y-h+Math.sin(a)*l*.62+l*.42;g.strokeStyle=pick(i<6?t[2]:t[1]);g.lineWidth=2.6;g.beginPath();g.moveTo(x+lean,y-h);g.quadraticCurveTo(x+lean+Math.cos(a)*l*.6,y-h+Math.sin(a)*l*.8-3,ex,ey);g.stroke()
      g.lineWidth=1.1;for(let j=2;j<7;j++){const u=j/7,px=mix(x+lean,ex,u),py=mix(y-h,ey,u)-4*Math.sin(u*PI);g.beginPath();g.moveTo(px,py);g.lineTo(px+2,py+5.5);g.stroke()}}
  }
  const bamboo=(x,y,h,t)=>{for(let i=0;i<24;i++){const a=(i/23-.5)*1.5+(rnd()-.5)*.2,l=h*(.75+rnd()*.35),ex=x+Math.sin(a)*l*.7,ey=y-Math.cos(a)*l;g.strokeStyle=pick(a<0?t[2]:t[1]);g.lineWidth=1.8;g.beginPath();g.moveTo(x+(rnd()-.5)*9,y);g.quadraticCurveTo(x+Math.sin(a)*l*.2,y-l*.8,ex,ey);g.stroke();blob(ex,ey+6,8,7,8,pick([t[1],t[2]]),1.4,3)}}
  const sway=(y,h,t,a,b)=>{for(let x=-10;x<FW+10;x+=a+rnd()*b){const r=h*(.42+rnd()*.4);crown(x,y-r*.72,r*(.95+rnd()*.7),r*.8,t)}g.fillStyle=t[0][0];g.fillRect(0,y-h*.24,FW,h*.24)}
  const tones=[
    [['#174650','#1c5055','#123c4a'],['#2a6b58','#34775a','#236053'],['#6f9b4c','#86a94f','#5b8c4c'],['#d6cb70','#f0d982','#b9bf60'],'#4a4147'],
    [['#4d7e92','#568899','#47768c'],['#639a9d','#6fa49f'],['#93b999','#a5c39a'],['#e2d6a2','#d2d19d'],'#6d7f8f'],
    [['#86a9c6','#8fb1ca'],['#9dbdd0','#a5c4d2'],['#bcd0cd','#c6d5ca'],['#e6dcc2'],'#93a9bd']]
  // Farthest first: a low blue line, the second row with groves, then the bank itself with its village.
  sway(600,58,tones[2],20,22);for(const x of [180,640,1210,1720])palm(x,598,62,rnd()*16-8,tones[2])
  yield;sway(450,96,tones[1],30,30);for(let i=0;i<17;i++)palm(60+i*122+rnd()*60,448,92+rnd()*34,rnd()*26-13,tones[1]);for(const x of [420,980,1560,1890])bamboo(x,448,84,tones[1])
  yield;const A=236,t=tones[0]
  // The temple with its curved spire and the chimney of the brick kiln stand behind the first trees.
  const tower=(x,w,h,lit,dark,top)=>{g.fillStyle=dark;g.beginPath();g.moveTo(x-w/2,A);g.lineTo(x-w*top/2,A-h);g.lineTo(x+w*top/2,A-h);g.lineTo(x+w/2,A);g.fill();g.fillStyle=lit;g.beginPath();g.moveTo(x-w/2,A);g.lineTo(x-w*top/2,A-h);g.lineTo(x-w*top*.02,A-h);g.lineTo(x-w*.04,A);g.fill()}
  tower(735,24,143,'#e08a5c','#8c4a50',.55);g.fillStyle='#f3dcb6';g.fillRect(727,115,8,11);g.fillStyle='#a8877f';g.fillRect(735,115,7,11)
  g.fillStyle='#c98b62';g.fillRect(668,A-30,132,30);g.fillStyle='#8c4a50';for(let i=0;i<9;i++)g.fillRect(674+i*14,A-20,8,20)
  for(const [o,c1] of [[0,'#8d6f86'],[-1,'#f0d6b4']]){g.fillStyle=c1;g.beginPath();const q=o?.02:1;g.moveTo(1490-22,A-20);g.quadraticCurveTo(1490-24,A-92,1490,A-128);g.quadraticCurveTo(1490+24*q,A-92,1490+22*q,A-20);g.fill()}
  g.fillStyle='#d6a24a';g.fillRect(1488.5,A-142,3,15);g.fillStyle='#b98f86';for(let i=0;i<5;i++)g.fillRect(1470,A-34-i*17,39,2)
  for(let x=-10;x<FW+10;x+=26+rnd()*34){
    yield
    if(Math.abs(x-850)<150||Math.abs(x-1172)<84||Math.abs(x-1745)<60)continue
    const r=(24+rnd()*30)*(.95+.55*Math.sin(x*.0125+.6));g.strokeStyle='#3b3440';g.lineWidth=4;g.beginPath();g.moveTo(x,A);g.lineTo(x+3,A-r);g.stroke();crown(x,A-r*1.02,r*(.9+rnd()*.5),r*.78,t)
  }
  yield;for(const [x,h,l] of [[92,118,14],[136,96,-10],[300,126,-16],[610,120,18],[650,98,-12],[704,132,8],[858,112,-16],[960,126,12],[1106,104,-9],[1150,128,20],[1322,116,-14],[1420,98,10],[1610,130,-12],[1668,108,14],[1838,122,18],[1960,112,-12]])palm(x,A-4,h,l,t)
  for(const x of [236,1050,1384,1900])bamboo(x,A-6,94,t)
  yield
  // The village: tin and straw roofs, lit on the left, with a window here and there.
  const house=(x,w,h,roof,roof2,wall)=>{const y=A-6;g.fillStyle=wall;g.fillRect(x-w/2,y-h,w,h);g.fillStyle='#5b4a6466';g.fillRect(x-w/2,y-h,w,h*.35);g.fillStyle='#3b2c3a';g.fillRect(x+w*.05,y-h*.72,w*.16,h*.72);g.fillStyle='#ffd678';g.fillRect(x-w*.28,y-h*.6,w*.14,h*.3);g.fillStyle=roof2;g.beginPath();g.moveTo(x-w*.62,y-h);g.lineTo(x-w*.4,y-h*1.8);g.lineTo(x+w*.42,y-h*1.8);g.lineTo(x+w*.62,y-h);g.fill();g.fillStyle=roof;g.beginPath();g.moveTo(x-w*.62,y-h);g.lineTo(x-w*.4,y-h*1.8);g.lineTo(x+w*.12,y-h*1.8);g.lineTo(x+w*.04,y-h);g.fill()}
  for(const h of [[836,34,20,'#e9bd74','#a87f56','#d8b48c'],[878,44,24,'#c9d6d2','#7d93a6','#e8d8b8'],[926,36,20,'#e2815a','#a2505a','#cfb08e'],[966,30,17,'#e9bd74','#a87f56','#c99e78'],[1118,34,20,'#e9bd74','#a87f56','#d8b48c'],[1166,46,26,'#d96a4e','#96465a','#efe0c0'],[1216,36,19,'#c9d6d2','#7d93a6','#d8b48c'],[1722,40,22,'#e9bd74','#a87f56','#e1c79c'],[1768,32,18,'#c9d6d2','#7d93a6','#cfb08e'],[1339,30,17,'#e9bd74','#a87f56','#d8b48c'],[362,34,20,'#e2815a','#a2505a','#e1c79c']])house(...h)
  yield
  // Bushes, the sandy foot of the bank, and boats drawn up on it.
  for(let x=0;x<FW;x+=15+rnd()*26)crown(x,A-7,12+rnd()*12,6+rnd()*6,t,2)
  for(let i=0;i<420;i++){g.globalAlpha=.75;pull(g,rnd()*FW,A+1+rnd()*9,20+rnd()*70,0,2+rnd()*3,pick(['#f0d3a0','#d9b288','#b48c7c','#8d7480']))}g.globalAlpha=1
  for(const x of [560,905,1290,1560,1810]){g.fillStyle='#3a2c3a';g.beginPath();g.moveTo(x-22,A-1);g.quadraticCurveTo(x,A+12,x+22,A-1);g.quadraticCurveTo(x,A+4,x-22,A-1);g.fill();g.fillStyle='#d8a862';g.beginPath();g.ellipse(x-2,A+2,9,6,0,PI,TAU);g.fill()}
  yield
  // Cards for the river: the old paddle steamer, and two boats under sail far out.
  const hullAt=(x,y,w,h,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x-w/2,y-h);g.quadraticCurveTo(x-w*.36,y,x-w*.2,y);g.lineTo(x+w*.3,y);g.quadraticCurveTo(x+w*.42,y,x+w/2,y-h*1.15);g.lineTo(x-w/2,y-h);g.fill()}
  hullAt(170,1000,300,30,'#7a3f4c');g.fillStyle='#f6e6c6';g.fillRect(40,936,250,36);g.fillStyle='#c9b7c4';g.fillRect(60,936,230,8);g.fillStyle='#fdf0d2';g.fillRect(62,904,196,32);g.fillStyle='#c9b7c4';g.fillRect(74,904,184,7)
  g.fillStyle='#e2793f';for(const [x,y,w] of [[30,968,272],[52,932,226],[70,898,176]])g.fillRect(x,y,w,5);g.fillStyle='#4a4a66';for(let i=0;i<17;i++)g.fillRect(50+i*14,948,8,12);for(let i=0;i<13;i++)g.fillRect(72+i*14,915,8,11)
  g.fillStyle='#ffd678';for(const i of [2,5,9,12])g.fillRect(50+i*14,948,8,12);g.fillStyle='#d9a23c';g.fillRect(150,850,20,48);g.fillStyle='#33303f';g.fillRect(150,850,20,10);g.fillStyle='#8c4a50';g.beginPath();g.arc(200,985,24,PI,TAU);g.fill();g.strokeStyle='#f6e6c6';g.lineWidth=2;for(let i=1;i<6;i++){g.beginPath();g.moveTo(200,985);g.lineTo(200+24*Math.cos(PI+i*PI/6),985+24*Math.sin(PI+i*PI/6));g.stroke()}
  for(const [x,a,b] of [[430,['#d9693f','#c4573a','#e48a4c','#e9c98a'],'#f0a35c'],[590,['#3f7f8c','#356f80','#5a9a98','#e3b04c'],'#8cc0ae']]){
    g.fillStyle='#3a2c3a';g.beginPath();g.moveTo(x-70,962);g.quadraticCurveTo(x-20,1010,x+20,1000);g.quadraticCurveTo(x+54,994,x+74,950);g.quadraticCurveTo(x+20,984,x-70,962);g.fill();g.fillRect(x-2,790,4,200)
    // The sail is filled by the wind: a curved cloth with seams, two patches and light on its left half.
    const cloth=(l,r)=>{g.beginPath();g.moveTo(x+l*34,802);g.quadraticCurveTo(x+l*34+30,880,x+l*44,958);g.quadraticCurveTo(x+(l+r)*22,966,x+r*44,952);g.quadraticCurveTo(x+r*34+34,880,x+r*34,806);g.fill()}
    g.fillStyle=a[0];cloth(-1,1);g.globalAlpha=.45;g.fillStyle=b;cloth(-1,0);g.globalAlpha=1;g.fillStyle=a[3];g.fillRect(x+16,900,20,24);g.fillStyle=a[1];g.fillRect(x-14,836,22,20)
    g.strokeStyle=a[1];g.lineWidth=1.6;for(let i=1;i<5;i++){const y=802+i*31,k=Math.sin(i/5*PI)*20;g.beginPath();g.moveTo(x-36+k*.8,y);g.lineTo(x+37+k,y-2);g.stroke()}
    g.fillStyle='#d8a862';g.beginPath();g.ellipse(x-34,968,20,16,0,PI,TAU);g.fill()
  }
  const map=picture(c),p=[],uv=[],index=[],moving=[]
  const quad=(pts,u0,v0,u1,v1,go=0)=>{const k=p.length/3;for(const q of pts)p.push(...q);uv.push(u0,v1,u1,v1,u1,v0,u0,v0);for(let i=0;i<4;i++)moving.push(go);index.push(k,k+1,k+2,k,k+2,k+3)}
  // A screen of N pieces, bent toward the camera at both ends as the river does.
  const strip=(y0,y1,z,wide,high)=>{const N=28,bend=x=>z+x*x*.0046;for(let i=0;i<N;i++){const a=(i/N-.5)*wide,b=((i+1)/N-.5)*wide;quad([[a,LEVEL-.05,bend(a)],[b,LEVEL-.05,bend(b)],[b,LEVEL-.05+high,bend(b)],[a,LEVEL-.05+high,bend(a)]],i/N,1-y0/FH,(i+1)/N,1-y1/FH)}}
  strip(520,612,FAR-16,190,7.6);strip(300,462,FAR-8,172,10.6);strip(0,250,FAR,156,14.2)
  const card=(x0,y0,x1,y1,w,z,go)=>{const h=w*(y1-y0)/(x1-x0);quad([[-w/2,LEVEL-.02,z],[w/2,LEVEL-.02,z],[w/2,LEVEL-.02+h,z],[-w/2,LEVEL-.02+h,z]],x0/FW,1-y0/FH,x1/FW,1-y1/FH,go)}
  card(8,846,332,1002,10,-40,1);card(352,784,512,1004,3.6,-34,2);card(512,784,672,1004,3,-37,3)
  const geo=new T.BufferGeometry();for(const [k,a,n] of [['position',p,3],['uv',uv,2],['go',moving,1]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n));geo.setIndex(index)
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{...airUniforms(),map:{value:map}},
    vertexShader:`attribute float go;uniform float uClock;varying vec2 q;varying vec3 at;
    void main(){q=uv;vec3 p=position;if(go>.5){float u=fract(uClock*(go<1.5?.0042:go<2.5?.0031:-.0024)+go*.27);p.x+=(u-.5)*130.;p.y+=.05*sin(uClock*.8+go*2.);}
      vec4 w=modelMatrix*vec4(p,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`${PAINT}uniform sampler2D map;varying vec2 q;varying vec3 at;
    void main(){
      vec4 t=texture2D(map,q);if(t.a<.05)discard;
      // Yellow windows are dark by day and shine at night.
      float pane=smoothstep(.16,.06,distance(t.rgb,vec3(1.,.672,.188)));
      vec3 day=mix(t.rgb,vec3(.09,.06,.08),pane)*1.12,dark=(t.rgb*.7+.3*dot(t.rgb,vec3(.3,.5,.2)))*vec3(.050,.082,.21)+pane*vec3(2.4,1.25,.36);
      vec3 k=mix(day,dark,uNight);gl_FragColor=vec4(haze(k,at),t.a);
      #include <colorspace_fragment>
    }`})
  mat.addEventListener('dispose',()=>map.dispose())
  const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=-1;scene.add(m);return m
}

// ---- Leaves that hang into the corners of the picture, close to the lens. They stand in front of the camera itself and slide a
// little as it moves. In the close-ups of a duel, where the camera is low, they draw back.
export function frame(scene){
  const Q=1024,[g,c]=sheet(Q,Q);g.lineCap='round'
  const lit=['#7fae3e','#a8c552','#d8d26a'],dim=['#12404a','#174c4b','#1d5a4a','#0f3543']
  // A coconut frond: rib first, then the hanging leaflets, sunlit only near the top edge.
  const frond=(x,y,a,l,w,sun)=>{let px=x,py=y;for(let i=0;i<46;i++){const t=i/46,b=a+t*t*.75;px+=Math.cos(b)*l/46;py+=Math.sin(b)*l/46;const q=w*Math.sin(PI*Math.min(1,.14+t*.86))**.8
    for(const s of [-1,1]){const e=b+s*(.85-.3*t)+.12*(rnd()-.5);g.strokeStyle=pick(s<0&&rnd()<sun?lit:dim);g.lineWidth=7*(1-.55*t);g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+Math.cos(e)*q*.6,py+Math.sin(e)*q*.6,px+Math.cos(e)*q,py+Math.sin(e)*q+q*.28);g.stroke()}
    g.strokeStyle='#6d8a42';g.lineWidth=6*(1-.7*t);g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(b)*l/46,py+Math.sin(b)*l/46);g.stroke()}}
  g.save();g.beginPath();g.rect(0,0,512,512);g.clip();frond(-20,60,.10,470,120,.16);frond(-30,-10,.42,450,120,.3);frond(120,-60,.95,330,96,.34);g.restore()
  // A leafy branch of the rain tree.
  g.save();g.beginPath();g.rect(512,0,512,512);g.clip();for(let i=0;i<7;i++){const a=PI-.05-i*.22;let x=1040,y=-20+i*12;for(let j=0;j<34;j++){const l=300+60*Math.sin(i*2.);x+=Math.cos(a+.012*j)*l/34;y-=Math.sin(-a+.02*j)*l/34*.9;if(j<5)continue;for(let k=0;k<5;k++){g.save();g.translate(x+(rnd()-.5)*46,y+(rnd()-.5)*40);g.rotate(rnd()*PI);g.fillStyle=pick(rnd()<.2?lit:dim);g.beginPath();g.ellipse(0,0,15+rnd()*8,6+rnd()*3,0,0,TAU);g.fill();g.restore()}}}g.restore()
  // Reeds and blades for the lower corners.
  const reed=(x,h,b,w,tone)=>{g.fillStyle=tone;g.beginPath();g.moveTo(x-w,1024);g.quadraticCurveTo(x-w*.6+b*.2,1024-h*.6,x+b,1024-h);g.quadraticCurveTo(x+w+b*.3,1024-h*.5,x+w,1024);g.fill()}
  for(const o of [0,512]){g.save();g.beginPath();g.rect(o,512,512,512);g.clip();for(let i=0;i<64;i++){const u=rnd()**1.3;reed(o+(o?512-u*430:u*430),(90+rnd()*300)*(1-u*.72),(rnd()-.3)*130,7+rnd()*8,pick(rnd()<.16?lit:dim))}g.restore()}
  const map=picture(c),geo=new T.BufferGeometry(),p=[],uv=[],index=[]
  // Corner (-1 or 1), side of the card nearest to the corner, and its size in heights of the screen.
  for(const [n,sx,sy,w,h] of [[0,-1,1,.34,.30],[1,1,1,.34,.26],[2,-1,-1,.36,.27],[3,1,-1,.36,.27]]){
    const N=6,k=p.length/4,x0=n%2*.5,y1=n<2?1:.5
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u=i/N,v=j/N;p.push(sx,sy,(sx<0?u:1-u)*w,(sy>0?1-v:v)*h);uv.push(x0+u*.5,y1-.5+v*.5)}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=k+i+j*(N+1);index.push(a,a+1,a+N+2,a,a+N+2,a+N+1)}
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(p.length/4*3),3));geo.setAttribute('corner',new T.Float32BufferAttribute(p,4));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...airUniforms(),map:{value:map}},
    vertexShader:`attribute vec4 corner;uniform float uClock;varying vec2 q;
    void main(){
      q=uv;float out2=1.-smoothstep(2.3,3.3,cameraPosition.y),far=length(corner.zw),i=corner.x*1.7+corner.y;
      vec2 s=corner.zw;s.x-=.035+.05*sin(cameraPosition.x*.30+i*2.)+out2*.6;s.y-=(corner.y<0.?.10:.02)+.02*sin(cameraPosition.x*.21+i)+out2*.6;
      s+=far*far*.12*vec2(sin(uClock*1.1+i*3.),sin(uClock*.8+i*2.+far*3.));
      float half1=1./projectionMatrix[1][1],aspect=projectionMatrix[1][1]/projectionMatrix[0][0],D=1.7;
      gl_Position=projectionMatrix*vec4(vec2(corner.x*(aspect-2.*s.x),corner.y*(1.-2.*s.y))*half1*D,-D,1.);
      if(aspect<1.&&corner.y<0.)gl_Position=vec4(2.,2.,2.,1.);
    }`,
    fragmentShader:`${PAINT}uniform sampler2D map;varying vec2 q;
    void main(){vec4 t=texture2D(map,q);if(t.a<.5)discard;gl_FragColor=vec4(mix(t.rgb*(uSkyAmb+uSun*.42),t.rgb*vec3(.03,.05,.12),uNight),1.);
      #include <colorspace_fragment>
    }`})
  mat.addEventListener('dispose',()=>map.dispose())
  const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=-2;scene.add(m);return m
}

// ---- One picture for everything woven, thatched, sewn or written, and one for what glows at night.
export const A=2048
const parts={thatch:[0,0,512,512],mat:[512,0,512,256],hood:[512,256,512,256],mud:[1024,0,512,384],mudside:[1536,0,512,384],tin:[1024,384,512,384],rust:[1536,384,512,384],
  sail:[0,512,384,512],sail2:[384,512,384,512],plank:[768,512,256,256],net:[768,768,256,256],saree0:[1024,768,256,512],saree1:[1280,768,256,512],saree2:[1536,768,256,512],saree3:[1792,768,256,512],
  tea:[0,1024,768,144],ghat:[0,1168,512,128],wish:[512,1168,384,96],door:[0,1296,192,320],window:[192,1296,160,160],shutter:[192,1456,160,160],quilt:[352,1296,320,256],quilt2:[672,1296,320,256],hay:[0,1616,512,384],prow:[512,1616,512,128],kite:[1024,1280,256,256]}
const letters=(g,text,x,y,size,color,wide)=>{g.font='700 '+size+'px Hind, sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(text).width,k=w>wide?wide/w:1;g.save();g.translate(x,y);g.scale(k,1);g.fillStyle=color;g.fillText(text,0,0);g.restore()}
export function* stuffs(){
  const [e,glow]=sheet(A/2,A/2),[g,c]=sheet(A,A);e.fillStyle='#000';e.fillRect(0,0,A,A);e.scale(.5,.5);g.lineCap='round'
  const inside=(name,back,fn)=>{const [x,y,w,h]=parts[name];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);if(back){g.fillStyle=back;g.fillRect(0,0,w,h)}fn(w,h);g.restore()}
  const wash=(w,h,n,tones,wide,long,a,turn=.4)=>{for(let i=0;i<n;i++){g.globalAlpha=.16+rnd()*.3;pull(g,rnd()*w,rnd()*h,long*(.5+rnd()),a+(rnd()-.5)*turn,wide*(.4+rnd()),pick(tones))}g.globalAlpha=1}
  // Under the eaves the wall lies in blue shade with a brushed edge.
  const eaves=(w,h,deep)=>{g.globalCompositeOperation='multiply';for(let i=0;i<90;i++){g.globalAlpha=.5;pull(g,rnd()*w,rnd()*rnd()*h*deep,50+rnd()*90,(rnd()-.5)*.3,16+rnd()*18,pick(['#7f86b8','#8d8fbb','#9a93b4']))}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
  // Thatch: bundles laid in rows, every straw a stroke; lighter where the sun strikes the row, violet under its edge.
  const straw=(w,h,rows)=>{wash(w,h,160,['#7f6048','#987656','#655047'],26,120,PI/2,.3);for(let r=0;r<rows;r++){const y=r*h/rows,q=h/rows
    for(let i=0;i<w*.9;i++){const x=rnd()*w,l=q*(.5+rnd()*.75);g.strokeStyle=pick(['#d3b27c','#bd9563','#e6cd9c','#a07a54','#b08a66','#84654c']);g.globalAlpha=.55+rnd()*.4;g.lineWidth=1.3+rnd()*2.4;g.beginPath();g.moveTo(x,y+rnd()*q*.3);g.lineTo(x+(rnd()-.5)*12,y+l);g.stroke()}
    g.globalAlpha=.5;for(let i=0;i<w/14;i++)pull(g,i*14+rnd()*8,y+q*.98,22,0,5+rnd()*7,pick(['#5b4358','#6d4f50']));g.globalAlpha=1}}
  yield;inside('thatch','#947253',(w,h)=>straw(w,h,6));yield;inside('hay','#a98555',(w,h)=>straw(w,h,3))
  // Split bamboo woven in herringbone.
  const woven=(w,h,a,b,dark,q)=>{wash(w,h,40,[a,b],30,120,0);for(let y=0;y<h/q+1;y++)for(let x=0;x<w/q+1;x++){const up=(x+y)%4<2;g.fillStyle=pick(up?[a,'#d9b878',a]:[b,'#a88450',b]);g.fillRect(x*q,y*q,q*(up?.8:1),q*(up?1:.8));g.fillStyle=dark;g.fillRect(x*q+(up?q*.8:0),y*q+(up?0:q*.8),up?2.4:q,up?q:2.4)}}
  yield;inside('mat','#b8935a',(w,h)=>{woven(w,h,'#cdaa6a','#b48e56','#6b4d3c99',13);for(let x=0;x<w;x+=64){g.fillStyle='#8f6c40';g.fillRect(x,0,9,h);g.fillStyle='#e2c27e';g.fillRect(x,0,3,h)}eaves(w,h,.62)})
  yield;inside('hood','#a98448',(w,h)=>{woven(w,h,'#c29a58','#a47c48','#5b3f3899',11);for(let y=0;y<h;y+=42){g.fillStyle='#6b4a32';g.fillRect(0,y,w,6);g.fillStyle='#e0bc74';g.fillRect(0,y,w,2)}})
  // Mud plaster with an alpona: white rice paste drawn by hand on red clay.
  const lotus=(x,y,r,col)=>{g.strokeStyle=g.fillStyle=col;g.lineWidth=r*.09;for(let i=0;i<8;i++){g.save();g.translate(x,y);g.rotate(i*TAU/8);g.beginPath();g.moveTo(0,-r*.25);g.quadraticCurveTo(r*.3,-r*.6,0,-r);g.quadraticCurveTo(-r*.3,-r*.6,0,-r*.25);g.stroke();g.beginPath();g.arc(0,-r*1.18,r*.07,0,TAU);g.fill();g.restore()}g.beginPath();g.arc(x,y,r*.16,0,TAU);g.fill();g.beginPath();g.arc(x,y,r*1.36,0,TAU);g.stroke()}
  const vine=(w,y,col)=>{g.strokeStyle=g.fillStyle=col;g.lineWidth=3.4;g.beginPath();for(let x=0;x<=w;x+=6)g.lineTo(x,y+9*Math.sin(x*TAU/64));g.stroke();for(let x=16;x<w;x+=32){const s=Math.sin(x*TAU/64)>0?-1:1;for(const o of [-8,0,8]){g.beginPath();g.ellipse(x+o,y+s*(10+(o?0:5)),3,6.5,o*.07,0,TAU);g.fill()}}}
  yield;for(const name of ['mud','mudside'])inside(name,'#cf9f72',(w,h)=>{wash(w,h,240,['#e0b688','#bd8a62','#d9a878','#c08c6c','#eac79a'],22,110,0,1.4);g.fillStyle='#9c4a35';g.fillRect(0,h*.72,w,h*.28);
    g.save();g.beginPath();g.rect(0,h*.72,w,h*.28);g.clip();wash(w,h,120,['#b45a3e','#84393a','#a5523c'],18,90,0,.6);g.restore();vine(w,h*.68,'#fff3da');g.fillStyle='#fff3da';g.fillRect(0,h*.725,w,4);for(let x=0;x<w;x+=22){g.beginPath();g.moveTo(x,h*.735);g.lineTo(x+11,h*.79);g.lineTo(x+22,h*.735);g.fill()}
    if(name==='mudside'){lotus(w*.26,h*.40,34,'#fff3da');lotus(w*.76,h*.40,34,'#fff3da')}else for(const x of [.08,.92])lotus(w*x,h*.45,25,'#fff3da');eaves(w,h,.5)})
  const sheetMetal=(w,h,base,tones,rust)=>{g.fillStyle=base;g.fillRect(0,0,w,h);wash(w,h,120,tones,28,130,PI/2,.2);for(let x=0;x<w;x+=16){g.fillStyle='#4a567099';g.fillRect(x,0,5,h);g.fillStyle='#ffffff55';g.fillRect(x+8,0,3,h)}for(let i=0;i<rust;i++){const x=rnd()*w;g.globalAlpha=.4;pull(g,x,rnd()*h,30+rnd()*120,PI/2,4+rnd()*14,pick(['#b5623a','#8f4a38','#d2844a']),.02)}g.globalAlpha=1;for(const y of [h*.02,h*.5]){g.fillStyle='#3b425a88';g.fillRect(0,y,w,5)}}
  yield;inside('tin','',(w,h)=>sheetMetal(w,h,'#a9b9be',['#c4d0cf','#8b9dab','#b5c4c4'],34));inside('rust','',(w,h)=>sheetMetal(w,h,'#b8785a',['#cf8a62','#9a5a50','#d9a27a'],90))
  // Sails sewn from old cloth: one rust and ochre, one indigo.
  const patched=(w,h,main,odd)=>{for(let j=0;j<6;j++)for(let i=0;i<4;i++){g.fillStyle=pick((i*3+j*5)%7===2?odd:main);g.fillRect(i*w/4,j*h/6,w/4+1,h/6+1)}wash(w,h,160,['#fff6d6','#5a2f4a',main[0]],16,80,PI/2,.3);g.strokeStyle='#4a2838aa';g.lineWidth=3;g.setLineDash([9,7]);for(let j=0;j<6;j++)for(let i=0;i<4;i++)g.strokeRect(i*w/4+4,j*h/6+4,w/4-8,h/6-8);g.setLineDash([])}
  yield;inside('sail','',(w,h)=>patched(w,h,['#cf5a34','#dd7038','#b94a34','#e4883f'],['#f0d290','#4a8a90','#edb03e']));inside('sail2','',(w,h)=>patched(w,h,['#2f6f8a','#3a8495','#285c7c','#4a98a0'],['#f0d290','#d9623c','#edb03e']))
  yield;inside('plank','#8a6544',(w,h)=>{for(let i=0;i<8;i++){g.fillStyle=pick(['#94704c','#7c5a40','#a57e54','#6f5040']);g.fillRect(0,i*32,w,30);g.fillStyle='#38262e';g.fillRect(0,i*32+29,w,3)}wash(w,h,90,['#d0a872','#5b4038'],3,80,0,.04)})
  yield;inside('net','',(w,h)=>{g.clearRect(0,0,w,h);for(const [c1,o] of [['#6f7f8c',2],['#f4ecd2',0]]){g.strokeStyle=c1;g.lineWidth=2.6;for(let i=-16;i<34;i++){g.beginPath();g.moveTo(i*16,o);g.lineTo(i*16+h,h+o);g.moveTo(i*16,h+o);g.lineTo(i*16+h,o);g.stroke()}}g.fillStyle='#d9c48c';g.fillRect(0,0,w,7);g.fillStyle='#d9502e';for(let i=0;i<9;i++)g.fillRect(i*30,0,13,11)})
  // Sarees: a field of one strong colour, small flowers, and a broad border with a worked end (anchal).
  yield;for(const [i,[a,b,d]] of [['#d8262f','#f4c542','#fff0c8'],['#0f7f78','#f08a2c','#fbe6a6'],['#f0a81e','#b0243e','#fff4d6'],['#5b2f8c','#f05f86','#ffe08a']].entries())inside('saree'+i,a,(w,h)=>{
    wash(w,h,120,[a,'#ffffff','#2b1440',a],14,130,PI/2,.2);g.fillStyle=d;for(let y=14;y<h*.76;y+=30)for(let x=y%60>30?34:50;x<w-30;x+=32){g.beginPath();g.arc(x,y,3.2,0,TAU);g.fill()}
    for(const x of [0,w-22]){g.fillStyle=b;g.fillRect(x,0,22,h);g.fillStyle=d;for(let y=4;y<h;y+=14){g.beginPath();g.moveTo(x+4,y);g.lineTo(x+11,y+7);g.lineTo(x+18,y);g.lineTo(x+11,y-7);g.fill()}}
    g.fillStyle=b;g.fillRect(0,h*.78,w,h*.22);g.fillStyle=d;for(const y of [.795,.86,.93])g.fillRect(0,h*y,w,5);g.fillStyle=a;for(let x=12;x<w;x+=26){g.beginPath();g.ellipse(x,h*.90,8,13,0,0,TAU);g.fill()}})
  const board=(name,back,front,text,size)=>inside(name,back,(w,h)=>{wash(w,h,50,[back,'#ffffff','#20304a'],14,120,0,.1);g.strokeStyle=front;g.lineWidth=5;g.strokeRect(7,7,w-14,h-14);for(const s of [0,1])for(const t of [0,1])lotus(30+s*(w-60),24+t*(h-48),9,front);letters(g,text,w/2,h*.55,size,front,w-110);wash(w,h,16,['#7a5a48'],2,60,0,.2)})
  yield;board('tea','#0c6f6a','#ffe9a6','নদীর পাড় টি স্টল',84);board('ghat','#f2b92c','#8a1a1c','খেয়া ঘাট',74);board('wish','#1b4f96','#ffe27a','মায়ের দোয়া',52)
  yield;inside('door','#6b4a34',(w,h)=>{g.fillStyle='#24182a';g.fillRect(12,12,w-24,h);g.fillStyle='#d9502e';g.fillRect(12,12,w*.36,h);g.fillStyle='#f4c542';for(let y=30;y<h;y+=34)g.fillRect(12,y,w*.36,5);wash(w*.36,h,20,['#8f2a3a','#f08a5c'],7,120,PI/2,.1)})
  inside('window','#94703c',(w,h)=>{g.fillStyle='#24182a';g.fillRect(14,14,w-28,h-28);g.fillStyle='#b98f4c';for(let i=1;i<6;i++)g.fillRect(14+i*22,14,6,h-28)})
  inside('shutter','#1f7a78',(w,h)=>{for(let y=12;y<h-10;y+=16){g.fillStyle='#165a62';g.fillRect(12,y,w-24,8);g.fillStyle='#46a398';g.fillRect(12,y,w-24,3)}g.fillStyle='#14484f';g.fillRect(w/2-3,0,6,h)})
  yield;for(const [name,back] of [['quilt','#b02a48'],['quilt2','#1f6f86']])inside(name,back,(w,h)=>{for(let j=0;j<4;j++)for(let i=0;i<5;i++)lotus(i*64+32,j*64+32,19,pick(['#fff0c8','#f4c542','#f7a3a0','#9fd6b0']));g.strokeStyle='#fff8';g.lineWidth=2;g.setLineDash([5,5]);for(let j=0;j<=8;j++){g.beginPath();g.moveTo(0,j*32);g.lineTo(w,j*32);g.stroke()}g.setLineDash([])})
  // The painted end of a boat: bands, a row of petals and the eye that finds the way.
  inside('prow','#d9392e',(w,h)=>{g.fillStyle='#f4c542';g.fillRect(0,0,w,16);g.fillRect(0,h-20,w,20);g.fillStyle='#0f7f78';g.fillRect(0,20,w*.30,h-44);g.fillStyle='#fff0c8';for(let i=0;i<5;i++){g.beginPath();g.ellipse(20+i*30,h*.5,10,24,0,0,TAU);g.fill()}for(let i=0;i<7;i++)lotus(w*.40+i*22,h*.5,7,'#ffe08a');const x=w*.84,y=h*.48;g.fillStyle='#fff8e8';g.beginPath();g.ellipse(x,y,44,30,0,0,TAU);g.fill();g.fillStyle='#17131f';g.beginPath();g.arc(x+6,y,18,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y-7,6,0,TAU);g.fill();g.strokeStyle='#17131f';g.lineWidth=6;g.beginPath();g.ellipse(x,y,46,32,0,0,TAU);g.stroke()})
  inside('kite','#d9262f',(w,h)=>{g.fillStyle='#fbe6a6';g.fillRect(w/2,0,w/2,h/2);g.fillRect(0,h/2,w/2,h/2);lotus(w/2,h/2,34,'#0f7f78')})
  yield
  // Light: signs, doors and windows, and a warm bloom through the woven walls.
  const shine=(name,a,tone,own=true)=>{const [x,y,w,h]=parts[name];e.globalAlpha=a;if(own){e.drawImage(c,x,y,w,h,x,y,w,h);e.globalAlpha=1;e.globalCompositeOperation='multiply';e.fillStyle=tone;e.fillRect(x,y,w,h);e.globalCompositeOperation='source-over'}
    else{const q=e.createRadialGradient(x+w*.55,y+h*.35,3,x+w/2,y+h/2,Math.max(w,h)*.7);q.addColorStop(0,tone);q.addColorStop(1,'#5a2408');e.fillStyle=q;e.fillRect(x+12,y+12,w-24,h-24)}e.globalAlpha=1}
  shine('tea',.8,'#ffd9a0');shine('ghat',.6,'#ffd9a0');shine('wish',.3,'#ffd9a0');shine('door',1,'#ffbf66',false);shine('window',1,'#ffce7a',false);shine('mat',.20,'#ffa050');shine('mud',.12,'#ffb060');shine('hood',.24,'#ff9a48')
  return {map:picture(c),glow:picture(glow)}
}
export const part=name=>parts[name]
