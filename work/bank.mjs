// The riverbank built in 3D for the Real look: packed sand between reeds, boats, huts and a wide river at sunset.
// Everything is drawn in code, by the method of field.mjs. Units are those of the original small pitch, scaled by K;
// people, the stall and bicycles keep their size and are moved out to the edge.
// The Painted look still uses the older riverbank in streets.mjs.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {goal} from './goals.mjs'
import {PI,group,shape,box,tube,oval,line,canvas,batch,bake,batchMat,random,pick} from './art.mjs'
import {K,clamp,patches} from './physics.mjs'
import {groundLight,poolMap,night,clock,gale,riverAir,lamps} from './sky.mjs'
import {people,cloth,breezy,hang,MOOD} from './life.mjs'
import {meadow,marked} from './meadow.mjs'
import {noise,Leaves,limb,letters} from './field.mjs'
import {bamboo,person,wheel,stall,bicycle,bench,banana,crates,bunting,lighting} from './scenery.mjs'
const X=13,Z=6.7,TAU=PI*2,LEVEL=-.42
const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}
const mix=(a,b,t)=>a+(b-a)*t

// ---- The lie of the land. "inland" is the way to the waterline, negative in the river, which runs along the far
// side and bends round behind the left goal. The water shader has the same sums, so its edge fits the sand.
function inland(x,z){
  const a=z+11.1+2.3*smooth(4.5,8.5,x)-.3*Math.sin(x*.9)-.22*Math.sin(x*2.1+1),b=x+21.3+.5*Math.sin(z*.5)
  const h=clamp(.5+.5*(b-a)/5,0,1);return mix(b,a,h)-5*h*(1-h)
}
const inlandGL=`float inland(vec2 u){
  float a=u.y+11.1+2.3*smoothstep(4.5,8.5,u.x)-.3*sin(u.x*.9)-.22*sin(u.x*2.1+1.),b=u.x+21.3+.5*sin(u.y*.5);
  float h=clamp(.5+.5*(b-a)/5.,0.,1.);return mix(b,a,h)-5.*h*(1.-h);}`
const beach=s=>-1.55*(1-smooth(-2.2,1.6,s))
function rise(x,z){
  const out=smooth(0,4,Math.max(Math.abs(x)-16.6,Math.abs(z)-9.2))
  return beach(inland(x,z))+out*(.16+.3*noise(x*.28,z*.3)+.5*smooth(21,32,x)+.4*smooth(11,18,z))
}

// ---- The wind. One gust crosses the riverbank, the same that carries a high ball in physics.mjs and bends the grass in
// meadow.mjs: "gale" is the time of the match. All that hangs, grows, floats or lies loose here asks gustAt.
const GUST='uniform float gale;float gustAt(vec2 q){return .5+.5*sin(3.15*gale-1.46*q.x+.84*q.y);}\n',PLACE=()=>'(modelMatrix*vec4(position,1.)).xz/'+K.toFixed(4)
// Cloth and leaves of life.mjs keep their flutter, but swell and lean with this gust. So does the shadow they cast.
function gusty(m,name,lean){
  if(!m)return m
  for(const key of ['material','customDepthMaterial']){
    const old=m[key];if(!old)continue
    const mat=old.clone(),was=old.onBeforeCompile
    mat.onBeforeCompile=s=>{
      was.call(mat,s);s.uniforms.gale=gale
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+GUST).replace(/float gust=[^;]*?\*\.3\),/,'float gust=.22+1.15*gustAt('+PLACE()+'),').replace('transformed.x+=sway','transformed.x+=sway*gust*'+lean+';transformed.x+=sway')
    }
    mat.customProgramCacheKey=()=>'bank-'+name;m[key]=mat
  }
  return m
}
// Nets and sails, which are pictures on sheets.
const billow=(mat,name)=>also(mat,'billow-'+name,s=>{
  Object.assign(s.uniforms,{gale,clock})
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float sway;uniform float clock;'+GUST).replace('#include <begin_vertex>',`#include <begin_vertex>
    if(sway>0.){float g=gustAt(${PLACE()}),r=clock*4.6+position.x*2.3+position.z;
      transformed.x+=sway*(.1+1.2*g+.3*g*sin(r));transformed.z+=sway*(.8*g+(.1+.3*g)*sin(r*.83+position.y*3.));transformed.y+=sway*g*.25*sin(r*1.2);}`)
})
// Loose sand that streams low over the ground with the crest of each gust, and white fluff from the kash, which keeps
// off the pitch, where a white speck could be taken for the ball.
function drift(scene){
  const n=84,geo=new T.InstancedBufferGeometry(),a=new Float32Array(n*4)
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));geo.setIndex([0,1,2,0,2,3])
  for(let i=0;i<n;i++){const fluff=i%2;a.set([random()*36-18,fluff?(i%8===1?7+random()*2:-9.8+random()*3):-8.6+random()*16.6,random(),fluff],i*4)}
  geo.setAttribute('seed',new T.InstancedBufferAttribute(a,4))
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{gale,clock,night},
    vertexShader:GUST+`uniform float clock;attribute vec4 seed;varying vec3 m;varying float fluff;
    void main(){
      fluff=seed.w;float s=seed.z,x=mod(seed.x+18.+clock*(.35+.35*s)+gale*mix(1.7,.9,fluff),36.)-18.;
      vec2 q=vec2(x,seed.y);float g=gustAt(q),e=clock*(1.1+s)+s*40.;q.y+=.25*sin(e*.6);
      float edge=smoothstep(18.,16.,abs(x));vec4 v;
      if(fluff>.5){
        v=viewMatrix*vec4(vec3(q.x+.5*g,.25+s*1.25+.18*sin(e)+.3*g,q.y)*${K.toFixed(4)},1.);v.xy+=position.xy*(.016+.014*s);m=vec3(position.xy,edge*(.35+.65*g));
      }else{
        vec3 p=vec3(q.x+position.x*(.55+.75*s),.035,q.y+position.y*(.05+.07*s)+.07*sin(position.x*2.+e));
        v=viewMatrix*vec4(p*${K.toFixed(4)},1.);m=vec3(position.xy,edge*smoothstep(.45,.95,g));
      }
      gl_Position=projectionMatrix*v;if(m.z<.01)gl_Position=vec4(2.,2.,2.,1.);
    }`,
    fragmentShader:`uniform float night;varying vec3 m;varying float fluff;
    void main(){
      float a=fluff>.5?smoothstep(1.,.2,length(m.xy))*.85:(1.-m.x*m.x)*(1.-m.y*m.y)*(.55+.45*sin(m.x*7.+m.y*3.))*.58;a*=m.z;if(a<.01)discard;
      gl_FragColor=vec4(fluff>.5?mix(vec3(1.,.95,.84),vec3(.40,.42,.58),night):mix(vec3(.93,.68,.40),vec3(.34,.27,.33),night),a);
      #include <colorspace_fragment>
    }`})
  const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=3;scene.add(m)
}

// ---- Paint for the ground.
// Dried mud: a seamless picture of the distance to the nearest crack, 256 dots and 14 plates each way.
let crackle
function cracks(){
  if(crackle)return crackle
  const S=256,N=14,px=new Float32Array(N*N),py=new Float32Array(N*N);crackle=new Float32Array(S*S)
  for(let i=0;i<N*N;i++){px[i]=.12+random()*.76;py[i]=.12+random()*.76}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const u=x/S*N,v=y/S*N,cx=Math.floor(u),cy=Math.floor(v);let a=9,b=9
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
      const k=(cy+j+N)%N*N+(cx+i+N)%N,dx=cx+i+px[k]-u,dy=cy+j+py[k]-v,d=Math.sqrt(dx*dx+dy*dy)
      if(d<a){b=a;a=d}else if(d<b)b=d
    }
    crackle[x+y*S]=b-a
  }
  return crackle
}
// One tile of packed river sand, 8 by 8 units, that repeats without a seam.
function sand(){
  const S=768,c=document.createElement('canvas');c.width=c.height=S
  const g=c.getContext('2d');g.fillStyle='#c0a077';g.fillRect(0,0,S,S)
  const again=(x,y,r,fn)=>{for(const i of [-S,0,S])for(const j of [-S,0,S])if(x+i>-r&&x+i<S+r&&y+j>-r&&y+j<S+r)fn(x+i,y+j)}
  for(let i=0;i<130;i++){
    const x=random()*S,y=random()*S,r=22+random()*64,col=pick(['#d6b88426','#8f6c4524','#e0c79a22','#a37c5024'])
    again(x,y,r,(u,v)=>{const q=g.createRadialGradient(u,v,0,u,v,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');g.fillStyle=q;g.fillRect(u-r,v-r,2*r,2*r)})
  }
  // Wind has combed it into short ripples, light above and dark below.
  g.lineCap='round'
  for(let i=0;i<4200;i++){
    const x=random()*S,y=random()*S,l=7+random()*22,k=(random()-.5)*5,up=random()<.5
    g.strokeStyle=up?'#e6cc9c38':'#7d5a3630';g.lineWidth=.8+random()*1.7
    again(x,y,34,(u,v)=>{g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+l*.5,v+k,u+l,v+k*.3);g.stroke()})
  }
  for(let i=0;i<15000;i++){g.fillStyle=pick(['#7a573680','#e9d3a688','#9a744a88','#f3e2bc66','#5d422a55']);const r=.6+random()*1.5;g.fillRect(random()*S,random()*S,r,r)}
  // Grit that throws a small shadow, chips of shell, bits of straw.
  for(let i=0;i<520;i++){
    const x=random()*S,y=random()*S,r=1+random()**3*3.4,col=pick(['#8d7760','#a58f74','#6f5b49','#d9c6a2','#c9b7a0'])
    again(x,y,8,(u,v)=>{g.fillStyle='#4a321f66';g.beginPath();g.ellipse(u+r*.6,v+r*.5,r,r*.7,0,0,TAU);g.fill();g.fillStyle=col;g.beginPath();g.ellipse(u,v,r,r*.75,random()*3,0,TAU);g.fill()})
  }
  for(let i=0;i<260;i++){const x=random()*S,y=random()*S,a=random()*PI,l=4+random()*8;g.strokeStyle=pick(['#dcc07c88','#8f733f77','#6d6a3477']);g.lineWidth=.9;again(x,y,14,(u,v)=>{g.beginPath();g.moveTo(u,v);g.lineTo(u+Math.cos(a)*l,v+Math.sin(a)*l);g.stroke()})}
  return c
}
// Lime lines, exactly where the riverbank has always had them (pitch() in art.mjs).
function lime(g){
  const path=()=>{
    g.beginPath();g.rect(-X,-Z,X*2,Z*2);g.moveTo(0,-Z);g.lineTo(0,Z);g.moveTo(2.36,0);g.arc(0,0,2.36,0,TAU)
    for(const s of [-1,1]){
      g.moveTo(s*X,-3.5);g.lineTo(s*(X-3.6),-3.5);g.lineTo(s*(X-3.6),3.5);g.lineTo(s*X,3.5)
      g.moveTo(s*(X-3.6),-1.53);g.quadraticCurveTo(s*(X-2.07),0,s*(X-3.6),1.53)
      for(const n of [-1,1]){g.moveTo(s*(X-.59),n*Z);g.quadraticCurveTo(s*(X-.57),n*(Z-.57),s*X,n*(Z-.59))}
    }
  }
  path();g.strokeStyle='#5b3d2430';g.lineWidth=.13;g.stroke()
  for(let k=0;k<3;k++){g.save();g.translate((random()-.5)*.03,(random()-.5)*.03);path();g.strokeStyle=k?'#fbf6e688':'#fdf9ecd8';g.lineWidth=k?.045:.068;g.stroke();g.restore()}
  g.fillStyle='#fffbeee8';for(const p of [0,X-3,3-X]){g.beginPath();g.arc(p,0,.112,0,TAU);g.fill()}
}
// The ground of the pitch, and a small picture of its water: red where it stands, green where the mud shines, blue for ripples.
function surface(tile){
  const s=96,plates=cracks(),W=1024,H=555,wetness=document.createElement('canvas');wetness.width=W;wetness.height=H
  const places=patches(1)
  // The way out from the middle of the nearest wet patch, 1 at the edge that physics.mjs uses, with a ragged rim.
  const from=(x,z)=>{let d=9;for(const [cx,cz,rx,rz] of places){const dx=(x-cx)/rx,dz=(z-cz)/rz;if(dx*dx+dz*dz<6)d=Math.min(d,Math.sqrt(dx*dx+dz*dz))}
    return d>8?d:d+noise(x*1.7+3,z*2.1)*.42+noise(x*5.3,z*6.1+9)*.2}
  const map=canvas(3072,1664,(g,w,h)=>{
    g.translate(w/2,h/2);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(-w/2,-h/2,w,h)
    // Drifts of dry and of damp sand, gone at the edge where the plain sand outside begins.
    const small=document.createElement('canvas');small.width=384;small.height=208
    const q=small.getContext('2d'),d=q.createImageData(384,208),p=d.data
    for(let j=0;j<208;j++)for(let i=0;i<384;i++){
      const x=(i-192)/12,z=(j-104)/12,k=(i+j*384)*4,edge=smooth(0,1.5,16-Math.abs(x))*smooth(0,1,8.66-Math.abs(z))
      const v=noise(x*.4,z*.52)+noise(x*1.2+7,z*1.5)*.5,m=from(x,z),damp=m<8?.62*(1-smooth(.9,1.95,m)):0
      if(damp>.04)p.set([110,80,50,Math.max(damp*200,v<0?-v*110:0)*edge],k)
      else p.set(v>0?[229,205,158,Math.min(105,v*200)*edge]:[128,94,60,Math.min(95,-v*165)*edge],k)
    }
    q.putImageData(d,0,0);g.imageSmoothingEnabled=true;g.drawImage(small,-w/2,-h/2,w,h)
    g.save();g.scale(s,s)
    // The van and bicycles that cross the pitch on their way to the ferry.
    const track=(x0,z0,x1,z1,bend,wide,tone)=>{
      const n=Math.round(Math.hypot(x1-x0,z1-z0)/.055),nx=-(z1-z0),nz=x1-x0,l=Math.hypot(nx,nz)
      for(let i=0;i<n;i++){
        const t=i/n,o=Math.sin(t*PI)*bend+.1*Math.sin(t*17),x=x0+(x1-x0)*t+nx/l*o,z=z0+(z1-z0)*t+nz/l*o
        if(noise(x*1.3,z*1.4)<-.2)continue
        g.fillStyle=tone;g.fillRect(x-wide/2,z-.03,wide,.03);g.fillStyle='#f0d9ab30';g.fillRect(x-wide/2-.012,z-.03,.014,.05);g.fillRect(x+wide/2,z-.03,.014,.05)
        if(i%2){g.fillStyle='#5a3e2540';g.fillRect(x-wide/2+(i%4?0:wide*.5),z-.02,wide*.5,.02)}
      }
    }
    for(const o of [-.42,.42])track(-15.8,-7.6+o,15.8,-7.2+o*.8,.5,.075,'#6b4b2e44')
    track(-15.5,7.7,15.6,7.1,-.5,.05,'#6b4b2e44');for(const o of [-.4,0,.4])track(3.5+o,8.6,8.6+o,-8.6,1.6,.055,'#6b4b2e2c')
    track(-9,-8.6,-14.8,8.6,-1.2,.05,'#6b4b2e2c')
    // Bare feet: a sole, a ball and five toes.
    for(let w=0;w<34;w++){
      let x=random()*30-15,z=random()*16-8,a=random()*TAU
      for(let i=0;i<9+random()*12;i++){
        a+=(random()-.5)*.3;x+=Math.cos(a)*.42;z+=Math.sin(a)*.42;if(Math.abs(x)>15.6||Math.abs(z)>8.4)break
        const side=i%2?1:-1;g.save();g.translate(x-Math.sin(a)*side*.085,z+Math.cos(a)*side*.085);g.rotate(a+side*.12)
        g.fillStyle='#f0dcb23c';g.beginPath();g.ellipse(-.012,.012,.125,.052,0,0,TAU);g.fill()
        g.fillStyle='#5f432952';g.beginPath();g.ellipse(-.058,0,.045,.034,0,0,TAU);g.ellipse(.035,0,.055,.043,0,0,TAU);g.fill()
        for(let k=0;k<5;k++){g.beginPath();g.arc(.105-.006*k,(k-2)*.02*side,.012-.001*k,0,TAU);g.fill()}
        g.restore()
      }
    }
    g.restore()
    // Mud, dot by dot: cracked plates round every patch, then wet earth, then standing water.
    for(const [cx,cz,rx,rz] of places){
      const x0=Math.max(0,Math.floor((cx-rx*2)*s+w/2)),x1=Math.min(w,Math.ceil((cx+rx*2)*s+w/2)),y0=Math.max(0,Math.floor((cz-rz*2)*s+h/2)),y1=Math.min(h,Math.ceil((cz+rz*2)*s+h/2))
      const img=g.getImageData(x0,y0,x1-x0,y1-y0),o=img.data,n=x1-x0
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const ux=(x-w/2)/s,uz=(y-h/2)/s,ex=(ux-cx)/rx,ez=(uz-cz)/rz,e=ex*ex+ez*ez;if(e>4)continue
        const m=Math.sqrt(e)+noise(ux*1.7+3,uz*2.1)*.42+noise(ux*5.3,uz*6.1+9)*.2,k=(x-x0+(y-y0)*n)*4
        if(m>1.95||o[k+3]===254)continue
        const plate=plates[(x*.72&255)+(y*.86&255)*256],dry=smooth(.95,1.15,m)*(1-smooth(1.45,1.95,m))
        const gap=(1-smooth(.02,.075,plate))*dry,lip=smooth(.075,.13,plate)*(1-smooth(.13,.3,plate))*dry
        const wet=1-smooth(.96,1.12,m),grain=(random()-.5)*13+noise(ux*9,uz*11)*26
        const t=[mix(o[k],186,dry*.4),mix(o[k+1],154,dry*.4),mix(o[k+2],112,dry*.4)]
        for(let c=0;c<3;c++){let v=t[c]+lip*17;v=mix(v,[72,50,32][c],gap*.8);v=mix(v,[104,75,49][c]+grain*[1,.9,.7][c]-(m<.62?10:0),wet*.95);o[k+c]=v}
      }
      g.putImageData(img,x0,y0)
    }
    g.save();g.scale(s,s)
    // Splashes thrown out of the mud, and feet that went through it.
    for(const [cx,cz,rx,rz] of places)for(let i=0;i<90;i++){const a=random()*TAU,r=.8+random()**2*.75,q=.008+random()**3*.035;g.fillStyle='#3f291a66';g.beginPath();g.ellipse(cx+rx*r*Math.cos(a),cz+rz*r*Math.sin(a),q,q*.6,a,0,TAU);g.fill()}
    lime(g);g.restore()
    // Wear on the lime: grains of sand kicked over it.
    const near=[];for(let i=0;i<2600;i++){const t=random()*2-1,u=random();near.push(u<.3?[t*X,Z*pick([-1,1])]:u<.45?[X*pick([-1,1]),t*Z]:u<.55?[0,t*Z]:u<.75?[2.36*Math.cos(t*PI),2.36*Math.sin(t*PI)]:u<.88?[(X-3.6)*pick([-1,1]),t*3.5]:[(X-1.8+t*1.8)*pick([-1,1]),3.5*pick([-1,1])])}
    for(const [x,z] of near){g.fillStyle=pick(['#b8946799','#a5815688','#cdab7a88']);g.beginPath();g.ellipse((x+(random()-.5)*.09)*s,(z+(random()-.5)*.09)*s,.6+random()*1.9,.6+random()*1.2,random()*3,0,TAU);g.fill()}
    // Dry leaves and straw near the edges.
    for(let i=0;i<420;i++){
      const [x,z]=random()<.75?[random()*31-15.5,(6.6+random()*1.9)*pick([-1,-1,1])]:[(13.4+random()*2.2)*pick([-1,1]),random()*15-7.5]
      g.save();g.translate(x*s,z*s);g.rotate(random()*TAU);g.fillStyle=pick(['#a8782f','#7d5a2a','#c9a34a','#6d6a30','#5d4a22']);g.beginPath();g.ellipse(0,0,4+random()*4,1.4+random()*1.8,0,0,TAU);g.fill();g.restore()
    }
  })
  const g=wetness.getContext('2d'),d=g.createImageData(W,H),p=d.data
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const ux=(x-W/2)/32,uz=(y-H/2)/32,m=from(ux,uz),k=(x+y*W)*4
    p[k+3]=255;if(m>1.2)continue
    p[k]=255*(1-smooth(.50,.60,m));p[k+1]=255*(1-smooth(.86,1.08,m));p[k+2]=128+150*noise(ux*3.1,uz*9)+70*noise(ux*9,uz*21)
  }
  g.putImageData(d,0,0);const pool=new T.CanvasTexture(wetness);pool.anisotropy=4
  return {map,pool}
}
// Adds a change to a material that already has one, under a name of its own.
function also(mat,name,more){const own=mat.onBeforeCompile;mat.onBeforeCompile=s=>{own?.(s);more(s)};mat.customProgramCacheKey=()=>'bank-'+name;return mat}
const spots=(x0,x1,near,far,edge)=>{const v=[];for(let x=x0;x<x1;)v.push(x),x+=Math.abs(x)<edge?near:far;v.push(x1);return v}
function land(scene){
  const tile=sand(),{map,pool}=surface(tile)
  const main=also(groundLight(new T.MeshLambertMaterial({map}),1),'pitch',s=>{
    // Standing water and wet mud mirror the evening sky, without drawing the scene twice.
    s.uniforms.pool={value:pool};s.uniforms.gale=gale
    // The shade of the leaves leans with the gust, and swings back after it.
    s.fragmentShader=s.fragmentShader.replace('uniform float night,clock;','uniform float night,clock,gale;').replace('float leaf=min(','wind.x-=2.6*(.5+.5*sin(3.15*gale-1.46*(vMapUv.x-.5)*32.-.84*(vMapUv.y-.5)*17.333));float leaf=min(')
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 at;').replace('#include <project_vertex>','#include <project_vertex>\nat=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D pool;varying vec3 at;'+riverAir)
      .replace('#include <opaque_fragment>',`
      vec3 m=texture2D(pool,vMapUv).rgb;
      if(m.g>.02){
        vec3 v=normalize(at-cameraPosition);float jig=(m.b-.5)+.10*sin(at.x*7.+clock*1.6+m.b*9.)*m.r;
        vec2 a=vec2(atan(v.x,-v.z)+jig*.10,-v.y*.62+jig*.13);
        vec3 glass=air(a,night)*mix(vec3(.72,.80,.86),vec3(1.),night)+vec3(1.,.62,.28)*(1.-night)*smoothstep(.10,.34,jig)*.35;
        // Reeds and trees on the far bank stand in the mirror too.
        glass*=mix(vec3(.30,.27,.25),vec3(1.),smoothstep(.10,.17,a.y+.025*sin(a.x*31.)+.02*sin(a.x*73.)));
        float f=.16+.72*pow(1.-clamp(-v.y,0.,1.),2.2);
        outgoingLight=mix(outgoingLight,outgoingLight*.55+glass*f,m.r*(.92-.3*leaf*(1.-night)));
        outgoingLight+=glass*m.g*(1.-m.r)*smoothstep(.40,.72,m.b)*vec3(.13,.11,.08)*(1.-leaf*(1.-night));
      }
      #include <opaque_fragment>`)
  })
  main.addEventListener('dispose',()=>pool.dispose())
  const floor=shape(scene,new T.PlaneGeometry(32,1664/96),main,0,0,0);floor.rotation.x=-PI/2;floor.castShadow=false

  // The bank all around: the same tile in step with the pitch, down to the river bed.
  const xs=spots(-62,62,.62,3.4,25),zs=spots(-20,34,.5,2.6,15),at=[],col=[],uv=[],index=[],W=128,H=96
  // Shade under trees, huts and boats, where the sun's own shadows do not reach.
  const under=[[-9.6,-10.2,2.6,.5],[9.6,-10.3,2.5,.55],[13.4,-10.6,2,.5],[-13.2,-8.9,1.8,.4],[-6.5,-8.9,1.4,.45],[19.5,-3.4,2.8,.55],[20.8,3.6,3,.55],[17.8,7.5,2,.4],[-18.4,3.4,2.6,.45],[-18.8,-4,2,.35],[19,12,3.6,.5],[-19,12.4,3.6,.5]]
  for(const z of zs)for(const x of xs){
    const y=rise(x,z),out=smooth(1,4,Math.max(Math.abs(x)-16,Math.abs(z)-8.7)),v=out*noise(x*.3,z*.33)*.4,s=inland(x,z),near=Math.max(Math.abs(x)-16,Math.abs(z)-8.66)
    let k=1;for(const [cx,cz,r,m] of under)k*=1-m*Math.exp(-((x-cx)**2+(z-cz)**2)/r/r*1.8)
    // Greener inland, where the grass is thick.
    const green=.72*out*smooth(3,9,s)*clamp(.62+noise(x*.5,z*.5)*1.2,0,1);if(near<.1)k=1
    at.push(x,y-.014,z);uv.push(x/8,-z/8);col.push((1+v-green*.62)*k,(1+v*.8-green*.3)*k,(1+v*.5-green*.62)*k)
  }
  const n=xs.length
  for(let j=0;j+1<zs.length;j++)for(let i=0;i+1<n;i++){const k=i+j*n;if(at[k*3+1]<-1.5&&at[(k+n+1)*3+1]<-1.5&&at[(k+1)*3+1]<-1.5&&at[(k+n)*3+1]<-1.5)continue;index.push(k,k+n,k+1,k+1,k+n,k+n+1)}
  const geo=new T.BufferGeometry();for(const [k,a,c] of [['position',at,3],['color',col,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(a,c))
  geo.setIndex(index);geo.computeVertexNormals()
  const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.wrapS=tex.wrapT=T.RepeatWrapping
  const pools=poolMap(1,1024,768,W);pools.repeat.set(8/W,8/H);pools.offset.set(.5,.5)
  const shore=also(new T.MeshLambertMaterial({map:tex,vertexColors:true,lightMap:pools,lightMapIntensity:0}),'shore',s=>{
    s.uniforms.clock=clock
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 at;').replace('#include <begin_vertex>','#include <begin_vertex>\nat=transformed;')
    // The sand is dark as far as the last wave came, and shines a little.
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float clock;varying vec3 at;').replace('#include <color_fragment>',`#include <color_fragment>
      float lap=.05+.035*sin(at.x*2.3+at.z*1.7)+.02*sin(clock*.8+at.x*1.3);
      diffuseColor.rgb*=mix(vec3(.50,.45,.42),vec3(1.),smoothstep(${LEVEL.toFixed(2)}+lap,${LEVEL.toFixed(2)}+lap+.10,at.y));`)
  })
  shore.addEventListener('dispose',()=>pools.dispose())
  const wide=shape(scene,geo,shore,0,0,0);wide.castShadow=false
  const base=shore.color.clone()
  return {canopy:main.canopy,lightLand:k=>{main.lightMapIntensity=k*8;shore.color.copy(base).lerp(new T.Color(.50,.54,.80),k);shore.lightMapIntensity=k*7}}
}

// ---- The river: one sheet with a cheap shader. Two pictures of waves slide over each other and tilt a mirror of the
// evening sky; the sun, the moon and each lamp leave a broken path of light on it.
function ripples(){
  const S=128,p=new Float32Array(S*S),d=new Uint8Array(S*S*4),wave=[]
  for(let i=0;i<34;i++){const u=Math.round((random()-.5)*2*(3+i*.55)),v=Math.round((random()-.5)*2*(3+i*.55)),l=Math.hypot(u,v)||1;wave.push([u,v,random()*TAU,1/(l**.95)])}
  // Sums of waves that fit the tile a whole number of times, taken apart into tables of sines.
  const table=Float32Array.from({length:S},(_,i)=>Math.sin(i/S*TAU))
  for(const [u,v,f,a] of wave){const o=Math.round(f/TAU*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++)p[x+y*S]+=a*table[(u*x+v*y+o)&(S-1)]}
  let top=0;for(const v of p)top=Math.max(top,Math.abs(v))
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const k=x+y*S,q=v=>Math.round(clamp(128+v,0,255)),dx=p[(x+1&S-1)+y*S]-p[(x-1&S-1)+y*S],dy=p[x+(y+1&S-1)*S]-p[x+(y-1&S-1)*S]
    d.set([q(dx/top*330),q(dy/top*330),q(p[k]/top*127),255],k*4)
  }
  const t=new T.DataTexture(d,S,S);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t
}
function river(scene,boats){
  const wave=ripples(),lights=[[1.02,1.12,-10.7],[2.78,1.12,-13.2],[.7,1.12,-15.6],[-14.5,.95,-42],[8.8,.95,-43.6],[-31,.95,-36],[24,.95,-38.5]]
  const mat=new T.ShaderMaterial({uniforms:{night,clock,gale,wave:{value:wave},boats:{value:boats.map(b=>new T.Vector4(...b))},lights:{value:lights.map(([x,y,z])=>new T.Vector3(x*K,y*K,z*K))},haze:{value:.0125}},
    vertexShader:'varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`${GUST}uniform float night,clock,haze;uniform sampler2D wave;uniform vec4 boats[${boats.length}];uniform vec3 lights[${lights.length}];varying vec3 at;
    ${riverAir}${inlandGL}
    void main(){
      vec2 p=at.xz,u=p/${K.toFixed(4)};float s=inland(u);if(s>.9)discard;
      vec3 v=at-cameraPosition;float far=length(v);v/=far;
      vec3 a1=texture2D(wave,p*vec2(.031,.055)+clock*vec2(.0052,.0068)).xyz-.5,a2=texture2D(wave,p*vec2(.087,.15)-clock*vec2(.0125,-.0085)).xyz-.5,a3=texture2D(wave,p*vec2(.26,.43)+clock*vec2(.031,.024)).xyz-.5;
      float calm=smoothstep(.35,-2.6,s),reach=1./(1.+far*.012);
      vec2 g=(a1.xy*1.+a2.xy*.95+a3.xy*.6)*mix(.35,1.,calm)*reach;
      // Each gust roughens and darkens the water as it crosses, in ragged patches, not in stripes.
      float puff=gustAt(u+a1.xy*5.+a2.yx*3.)*smoothstep(-.12,.2,a1.z+.35*a2.z)*smoothstep(70.,22.,far);g*=.82+.75*puff;
      vec3 n=normalize(vec3(g.x*.36,1.,g.y*.60)),r=reflect(v,n);
      vec2 dir=vec2(atan(r.x,-r.z),abs(r.y));
      vec3 sky=air(dir,night)*mix(vec3(.74,.80,.90),vec3(1.),night);
      // The far bank stands on its head in the water.
      float trees=.070+.022*sin(dir.x*13.)+.013*sin(dir.x*37.+1.)+.007*sin(dir.x*91.);
      float bank=(1.-smoothstep(trees-.022,trees+.022,dir.y))*smoothstep(26.,48.,far);
      sky=mix(sky,mix(vec3(.40,.25,.155),vec3(.034,.022,.060),night),bank*.62);
      float f=.05+.95*pow(1.-clamp(dot(-v,n),0.,1.),4.);
      vec3 body=mix(vec3(.135,.125,.082),vec3(.010,.014,.034),night);
      float slope=a1.z+a2.z*.8;
      vec3 k=mix(body*(1.+.5*slope),sky,clamp(f*1.06+.06,0.,.92))*(1.-.20*puff);
      // The path of the sun by day and of the moon by night.
      vec2 low=mix(SUN,MOON,step(.5,night));
      vec2 e=vec2(atan(v.x,-v.z)-low.x+g.x*.9,abs(r.y)-low.y);
      float path=exp(-pow(e.x/(.11+1.6/far),2.)),glint=smoothstep(.09,.30,a3.z+a2.z*.75+a1.z*.35);
      float lit=mix(path*(.30+2.2*glint)*exp(-pow(e.y*2.6,2.)),0.,smoothstep(.3,.5,night)*(1.-smoothstep(.5,.7,night)));
      k+=lit*mix(vec3(1.75,1.02,.40),vec3(.50,.52,.62),step(.5,night));
      if(night>.01)for(int i=0;i<${lights.length};i++){
        vec3 l=lights[i]-at;float d=length(l);l/=d;
        vec2 o=normalize(l.xz),q=normalize(v.xz);float side=(o.x*q.y-o.y*q.x)+g.x*.42;
        k+=night*vec3(1.,.47,.13)*exp(-side*side*950.)*exp(-pow((l.y-r.y)*3.4,2.))*(.25+1.2*smoothstep(-.02,.22,a3.z+a2.z))*min(1.3,9./d+.38);
      }
      // Dark water under each boat, drawn out toward the camera.
      for(int i=0;i<${boats.length};i++){
        vec2 q=p-boats[i].xy-vec2(0.,.55);float c=cos(boats[i].z),z=sin(boats[i].z);q=vec2(q.x*c-q.y*z,q.x*z+q.y*c)+g*2.;
        k*=1.-.66*exp(-pow(abs(q.x/boats[i].w),4.)-pow(q.y/.95,2.));
      }
      // Shallows show the bed, and small waves run up the sand and leave foam.
      float shallow=smoothstep(-1.5,.30,s);
      k=mix(k,mix(vec3(.27,.175,.095),vec3(.035,.027,.045),night),shallow*.72);
      float run=.10+.10*sin(clock*.8+u.x*1.3+u.y*.7)+.05*sin(u.x*3.7-clock*.5),foam=smoothstep(.075,.0,abs(s-run)+.10*(.5-a3.z-a2.z))+.5*smoothstep(.06,0.,abs(s-run+.62)+.16*(.5-a2.z));
      k=mix(k,mix(vec3(1.,.86,.66),vec3(.18,.18,.28),night),clamp(foam,0.,1.)*.75);
      float mist=1.-exp(-pow(far*haze,2.));
      k=mix(k,air(vec2(atan(v.x,-v.z),.012),night),mist*.85);
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }`})
  mat.addEventListener('dispose',()=>wave.dispose())
  const m=shape(scene,new T.PlaneGeometry(150,110).rotateX(-PI/2),mat,0,LEVEL,-32);m.castShadow=m.receiveShadow=false;m.frustumCulled=false
  // Drawn after the land and the boats, so the hidden part costs nothing.
  m.renderOrder=1;return m
}

// ---- One picture for everything woven, thatched, sewn or written, and one for what glows at night.
const A=1024,parts={thatch:[0,0,512,256],mat:[512,0,512,256],tin:[0,256,256,256],hood:[256,256,512,256],plank:[768,256,256,256],sail:[0,512,256,256],net:[256,512,256,256],
  tea:[512,512,512,96],ghat:[512,608,340,80],wish:[512,688,340,56],door:[852,608,86,166],window:[938,608,86,86],quilt:[0,768,256,128],quilt2:[256,768,256,128],mud:[512,774,340,250]}
function paint(){
  const glow=document.createElement('canvas');glow.width=glow.height=A;const e=glow.getContext('2d');e.fillStyle='#000';e.fillRect(0,0,A,A)
  const map=canvas(A,A,g=>{
    const inside=(name,back,fn)=>{const [x,y,w,h]=parts[name];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);if(back){g.fillStyle=back;g.fillRect(0,0,w,h)}fn(w,h);g.restore()}
    // Straw laid in courses, each a little over the one below.
    inside('thatch','#a5813f',(w,h)=>{
      for(let r=9;r>=0;r--){
        const y=r*h/9
        for(let i=0;i<560;i++){const x=random()*w,l=h/9*(.9+random()*.8);g.strokeStyle=pick(['#c9a254','#b78f45','#dcb968','#8f6d33','#a27f3d','#e6c87c','#75572a']);g.lineWidth=1+random()*1.4;g.beginPath();g.moveTo(x,y-6);g.lineTo(x+(random()-.5)*7,y+l);g.stroke()}
        const q=g.createLinearGradient(0,y,0,y+15);q.addColorStop(0,'#3a260f88');q.addColorStop(1,'#3a260f00');g.fillStyle=q;g.fillRect(0,y,w,15)
      }
    })
    // Split bamboo woven over two and under two.
    const weave=(w,h,a,tones,gap)=>{for(let j=0;j*a<h;j++)for(let i=0;i*a<w;i++){const up=((i+j)>>1)%2===0;g.fillStyle=pick(tones);g.fillRect(i*a,j*a,a-1,a-1);g.fillStyle=gap;if(up){g.fillRect(i*a,j*a+a-2,a,2);g.fillStyle='#fff2';g.fillRect(i*a,j*a+1,a,2)}else{g.fillRect(i*a+a-2,j*a,2,a);g.fillStyle='#fff1';g.fillRect(i*a+1,j*a,2,a)}}}
    inside('mat','#8d6f3c',(w,h)=>{weave(w,h,11,['#c5a261','#b8934f','#d2b173','#aa8647','#bd9956'],'#5b431f88');for(let x=0;x<=w;x+=w/4){g.fillStyle='#8a6a34';g.fillRect(x-5,0,10,h);g.fillStyle='#d9bd80';g.fillRect(x-3,0,3,h)}for(const y of [0,h/2-4,h-9]){g.fillStyle='#8a6a34';g.fillRect(0,y,w,9);g.fillStyle='#d9bd80';g.fillRect(0,y+1,w,3)}
      const q=g.createLinearGradient(0,h*.6,0,h);q.addColorStop(0,'#4a321700');q.addColorStop(1,'#4a321788');g.fillStyle=q;g.fillRect(0,0,w,h)})
    inside('hood','#6d5128',(w,h)=>{weave(w,h,14,['#b48c4a','#a27b3d','#c39c58','#916d35'],'#40290f99');for(let x=0;x<=w;x+=w/7){g.fillStyle='#6a4b22';g.fillRect(x-6,0,12,h);g.fillStyle='#d3ae68';g.fillRect(x-4,0,4,h)}for(const y of [0,h*.33,h*.67,h-8]){g.fillStyle='#7a5829';g.fillRect(0,y,w,8)}})
    inside('tin','#8d9aa0',(w,h)=>{for(let x=0;x<w;x+=16){const q=g.createLinearGradient(x,0,x+16,0);q.addColorStop(0,'#5f6d74');q.addColorStop(.45,'#bcc8cb');q.addColorStop(1,'#5f6d74');g.fillStyle=q;g.fillRect(x,0,16,h)}
      for(let i=0;i<46;i++){const x=random()*w,y=random()*h,r=5+random()*26,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'#8a4a22b0');q.addColorStop(1,'#8a4a2200');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}g.fillStyle='#39434866';g.fillRect(0,h*.5,w,4)})
    inside('plank','#77563a',(w,h)=>{for(let i=0;i<8;i++){g.fillStyle=pick(['#7f5c3e','#6d4d32','#8b6746','#5f432c']);g.fillRect(0,i*32,w,30);g.fillStyle='#2a190d';g.fillRect(0,i*32+30,w,2);for(let k=0;k<26;k++){g.fillStyle=pick(['#0002','#fff1']);g.fillRect(random()*w,i*32+random()*28,20+random()*70,1.4)}}})
    // A sail sewn from old cloth.
    inside('sail','#b8562c',(w,h)=>{for(let j=0;j<5;j++)for(let i=0;i<4;i++){g.fillStyle=pick(['#b9552b','#c5642f','#a94a28','#cf7436','#b04f2b']);if((i*3+j*5)%7===2)g.fillStyle=pick(['#e3c68e','#3f6f78','#d9a23c']);g.fillRect(i*w/4,j*h/5,w/4,h/5);g.strokeStyle='#5a2413aa';g.lineWidth=2;g.setLineDash([7,5]);g.strokeRect(i*w/4+3,j*h/5+3,w/4-6,h/5-6)}g.setLineDash([]);for(let i=0;i<900;i++){g.fillStyle=pick(['#0001','#fff1']);g.fillRect(random()*w,random()*h,1,8+random()*22)}})
    inside('net','',(w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#e4dcc4';g.lineWidth=2.6;for(let i=-16;i<34;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+h,h);g.moveTo(i*16,h);g.lineTo(i*16+h,0);g.stroke()}g.fillStyle='#c9b88c';g.fillRect(0,0,w,6);g.fillStyle='#b3442c';for(let i=0;i<9;i++)g.fillRect(i*30,0,12,9)})
    const board=(name,back,front,text,size)=>inside(name,back,(w,h)=>{g.strokeStyle=front;g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);letters(g,text,w/2,h*.54,size,front,w-34);for(let i=0;i<60;i++){g.fillStyle='rgba(60,40,20,'+random()*.18+')';g.fillRect(random()*w,random()*h,2+random()*26,1+random()*3)}})
    board('tea','#0f6b63','#ffe9a6','নদীর পাড় টি স্টল',62);board('ghat','#e9b52d','#7a1a14','খেয়া ঘাট',52);board('wish','#174a86','#ffe27a','মায়ের দোয়া',38)
    inside('door','#4a3018',(w,h)=>{g.fillStyle='#2a1a10';g.fillRect(8,8,w-16,h-8);g.fillStyle='#a7382c';g.fillRect(8,8,w*.36,h-8);g.fillStyle='#e9c96e';for(let y=20;y<h;y+=26)g.fillRect(8,y,w*.36,4)})
    inside('window','#7a5a30',(w,h)=>{g.fillStyle='#2f2013';g.fillRect(9,9,w-18,h-18);g.fillStyle='#8a6a3a';for(let i=1;i<6;i++)g.fillRect(9+i*11,9,3,h-18)})
    for(const [name,back] of [['quilt','#a32e44'],['quilt2','#1f6a78']])inside(name,back,(w,h)=>{for(let j=0;j<4;j++)for(let i=0;i<8;i++){g.fillStyle=pick(['#f0dcb0','#d99a2b','#f3efe0','#3d7d4c','#c8412f','#7a3f8a']);g.beginPath();for(let k=0;k<4;k++)g.lineTo(i*32+16+Math.sin(k*PI/2)*11,j*32+16+Math.cos(k*PI/2)*11);g.fill();g.fillStyle=back;g.fillRect(i*32+12,j*32+12,8,8)}g.strokeStyle='#fff6';g.setLineDash([4,4]);for(let j=0;j<=8;j++){g.beginPath();g.moveTo(0,j*16);g.lineTo(w,j*16);g.stroke()}g.setLineDash([])})
    // Mud plaster with a hand-painted border (alpona).
    inside('mud','#b98d5e',(w,h)=>{for(let i=0;i<240;i++){g.strokeStyle=pick(['#cba27244','#94693f3c','#d9b48644']);g.lineWidth=5+random()*11;const x=random()*w,y=random()*h;g.beginPath();g.arc(x,y,20+random()*46,random()*6,random()*6+1.4);g.stroke()}
      g.fillStyle='#8d4a2c';g.fillRect(0,h*.78,w,h*.22);g.fillStyle='#f3ead2';for(let i=0;i<14;i++){const x=12+i*25;g.beginPath();g.arc(x,h*.735,6,0,TAU);g.fill();for(let k=0;k<5;k++){g.beginPath();g.ellipse(x+Math.cos(k*TAU/5)*9,h*.735+Math.sin(k*TAU/5)*9,3.2,2.2,0,0,TAU);g.fill()}}g.fillRect(0,h*.772,w,3)})
    // Light: signs, doors and windows, and a warm bloom through the woven walls.
    const shine=(name,a,tone,own=true)=>{const [x,y,w,h]=parts[name];if(own){e.globalAlpha=a;e.drawImage(g.canvas,x,y,w,h,x,y,w,h);e.globalAlpha=1;e.globalCompositeOperation='multiply';e.fillStyle=tone;e.fillRect(x,y,w,h);e.globalCompositeOperation='source-over'}else{const q=e.createRadialGradient(x+w*.55,y+h*.35,3,x+w/2,y+h/2,Math.max(w,h)*.7);q.addColorStop(0,tone);q.addColorStop(1,'#3a1c08');e.globalAlpha=a;e.fillStyle=q;e.fillRect(x+8,y+8,w-16,h-16);e.globalAlpha=1}}
    shine('tea',.85,'#ffd9a0');shine('ghat',.7,'#ffd9a0');shine('wish',.35,'#ffd9a0');shine('door',1,'#ffbf66',false);shine('window',1,'#ffce7a',false);shine('mat',.20,'#ffa050');shine('mud',.16,'#ffb060');shine('hood',.26,'#ff9a48')
  })
  const half=canvas(A/2,A/2,g=>{g.imageSmoothingQuality='high';g.drawImage(glow,0,0,A/2,A/2)})
  const mat=new T.MeshLambertMaterial({map,emissiveMap:half,emissive:0xffffff,emissiveIntensity:0,side:T.DoubleSide,alphaTest:.4})
  mat.addEventListener('dispose',()=>half.dispose());return mat
}
// Collects curved pieces cut from that picture and turns them into one mesh.
class Skin{
  constructor(){this.list=[]}
  // fn(u,v) gives a place for u from left to right and v from the foot to the top; "on" is the group it belongs to.
  sheet(part,nu,nv,fn,on,times=1){
    const [x,y,w,h]=parts[part],p=[],uv=[],index=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...fn(i/nu,j/nv));uv.push((x+2+(w-4)*(times===1?i/nu:i/nu*times%1.0001))/A,1-(y+2+(h-4)*(1-j/nv))/A)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=i+j*(nu+1);index.push(k,k+1,k+nu+2,k,k+nu+2,k+nu+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
    if(on){on.updateMatrix();g.applyMatrix4(on.matrix)}
    g.computeVertexNormals();g.userData.on=on;this.list.push(g);return g
  }
  // How far each corner of a sheet gives to the wind.
  loose(g,nu,nv,fn){const a=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)a.push(Math.max(0,fn(i/nu,j/nv)));g.setAttribute('sway',new T.Float32BufferAttribute(a,1))}
  flat(part,x,y,z,w,h,on,turn=0){const c=Math.cos(turn),s=Math.sin(turn);return this.sheet(part,1,1,(u,v)=>[x+(u-.5)*w*c,y+(v-.5)*h,z-(u-.5)*w*s],on)}
  done(parent,mat,rock){
    if(rock)for(const g of this.list)rocking(g,g.userData.on)
    for(const g of this.list){g.userData={};if(!g.attributes.sway)g.setAttribute('sway',new T.BufferAttribute(new Float32Array(g.attributes.position.count),1))}
    const m=shape(parent,mergeGeometries(this.list),mat,0,0,0);for(const g of this.list)g.dispose();return m
  }
}

// ---- Palms: long fronds cut from a picture, bent by the wind. Trunks go to the shared batch.
const FROND=512
function frondPicture(){
  return canvas(FROND,FROND,g=>{
    // Coconut: narrow leaflets in two rows along the rib.
    const leaflets=(y,h,n,tones,wide)=>{for(let i=0;i<n;i++)for(const s of [-1,1]){const t=i/n,l=h*.5*Math.sin(PI*Math.min(1,.16+t*.8))*(.86+random()*.18),x=8+t*(FROND-60);g.strokeStyle=pick(tones);g.lineWidth=wide*(1-.35*t);g.lineCap='butt';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.28,y+s*l*.62,x+l*.62,y+s*l*.97);g.stroke()}g.strokeStyle='#a9a052';g.lineWidth=5;g.beginPath();g.moveTo(0,y);g.lineTo(FROND-24,y);g.stroke()}
    leaflets(88,170,56,['#5f8f35','#4b7a2c','#76a43f','#8cb34d','#3f6a27'],5.2)
    leaflets(250,120,40,['#4c8034','#5c9340','#3d6d2b','#72a64c'],9)
    // Banana: a broad blade, torn along the veins.
    for(const s of [-1,1])for(let i=0;i<64;i++){const t=i/64,l=74*Math.sin(PI*Math.min(1,.1+t*.87))**.6,x=6+t*(FROND-30);if(random()<.09)continue;g.fillStyle=pick(['#7fae3f','#72a238','#8dbb4a','#679634']);g.beginPath();g.moveTo(x,400);g.lineTo(x+9.5,400);g.lineTo(x+24,400+s*l);g.lineTo(x+13,400+s*l);g.fill()}
    g.strokeStyle='#d3d98a';g.lineWidth=6;g.beginPath();g.moveTo(0,400);g.lineTo(FROND-20,400);g.stroke()
  })
}
const COCO=[4,172],BETEL=[190,310],LEAF=[324,476]
class Fronds{
  constructor(){this.p=[];this.n=[];this.uv=[];this.c=[];this.s=[]}
  // One frond from a place, in a direction, rising by "up" and then falling; "fold" lets its sides hang.
  add([x,y,z],a,long,up,fall,wide,[v0,v1],shade=1,fold=.35){
    const N=6,ca=Math.cos(a),sa=Math.sin(a),pts=[]
    for(let i=0;i<=N;i++){const t=i/N,r=long*(t-.12*t*t),h=y+up*t*long-fall*t*t*long;pts.push([x+ca*r,h,z+sa*r,t])}
    const v=(i,s)=>{const [px,py,pz,t]=pts[i],w=wide*.5*Math.min(1,.5+t*2)*s;this.p.push(px-sa*w,py-Math.abs(w)*fold*(1+t),pz+ca*w);this.n.push(ca*.25-sa*s*.35,.85,sa*.25+ca*s*.35);this.uv.push(t,1-((v0+v1)/2+s*(v1-v0)/2)/FROND)
      const k=shade*(.62+.5*t);this.c.push(k*1.02,k*1.05,k*.86);this.s.push(.05*t*t*long)}
    for(let i=0;i<N;i++)for(const s of [-1,1]){v(i,0);v(i,s);v(i+1,s);v(i,0);v(i+1,s);v(i+1,0)}
  }
  done(parent){
    const g=new T.BufferGeometry();for(const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3],['sway',this.s,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    const mat=breezy(new T.MeshLambertMaterial({map:frondPicture(),alphaTest:.4,side:T.DoubleSide,vertexColors:true}),s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')})
    const m=shape(parent,g,mat,0,0,0);m.castShadow=false;m.frustumCulled=false;return m
  }
}
function coconut(g,f,x,z,high,lean,turn=0){
  const y=rise(x,z);let last=[x,y-.1,z];const n=9,cx=Math.cos(turn),cz=Math.sin(turn)
  for(let i=1;i<=n;i++){const t=i/n,p=[x+cx*lean*t*t,y+high*t,z+cz*lean*t*t];line(g,i%2?0x85745c:0x94836a,last,p,.17-.075*t+(i===1?.07:0),.165-.075*t,8);line(g,0x6a5a46,[p[0],p[1]-.03,p[2]],[p[0],p[1]+.02,p[2]],.175-.075*t,.17-.075*t,8);last=p}
  for(let i=0;i<15;i++){const a=i*2.4+random()*.3,tier=i/15;f.add(last,a,1.9+random()*.5,.95-tier*1.05,.75+random()*.25,.92,COCO,.82+.35*(1-tier))}
  for(let i=0;i<6;i++)oval(g,i%3?0x7f8f35:0xa8883a,last[0]+Math.cos(i*1.05)*.17,last[1]-.14-.05*(i%2),last[2]+Math.sin(i*1.05)*.17,.105,.125,.105,1)
}
function betel(g,f,x,z,high){
  const y=rise(x,z),top=[x+.12,y+high,z];for(let i=0;i<6;i++)line(g,i%2?0x9aa08a:0x7f8872,[x+.02*i,y+high*i/6,z],[x+.02*(i+1),y+high*(i+1)/6,z],.062,.056,7)
  line(g,0x6f9a48,top,[top[0],top[1]+.42,top[2]],.065,.045,7);const t=[top[0],top[1]+.4,top[2]]
  for(let i=0;i<8;i++)f.add(t,i*TAU/8+random()*.3,1.15+random()*.25,.9,.95,.62,BETEL,1);for(let i=0;i<5;i++)oval(g,0xd98a2b,top[0]+Math.cos(i)*.1,top[1]-.08-i%2*.07,top[2]+Math.sin(i)*.1,.04,.055,.04,0)
}
function plantain(g,f,x,z,size=1){
  const y=rise(x,z);line(g,0x8fa353,[x,y,z],[x+.04,y+1.35*size,z],.11*size,.07*size,7);line(g,0xa89a5c,[x-.09,y,z+.05],[x-.06,y+.8*size,z+.05],.05,.03,5)
  for(let i=0;i<8;i++)f.add([x+.04,y+1.3*size,z],i*2.4+random()*.4,(1.15+random()*.45)*size,1.05-i*.09,1+random()*.3,.52*size,LEAF,.86+random()*.3,.22)
}

// ---- Things on the bank.
// A house of woven bamboo or mud plaster under a thick thatched roof, or under tin.
function hut(g,skin,x,z,turn,w,d,{high=1.55,roof='thatch',wall='mat',porch=0}={}){
  const y=rise(x,z),q=group(g,x,y,z);q.rotation.y=turn
  box(q,0xa57d52,0,.06,porch/2,w+.5,.3,d+.5+porch);box(q,0x8f6a44,0,.0,porch/2,w+.8,.16,d+.8+porch)
  box(q,0x4a3520,0,.2+high/2,0,w-.06,high,d-.06)
  skin.flat(wall,0,.2+high/2,d/2,w,high,q);skin.flat(wall,0,.2+high/2,-d/2,w,high,q,PI);for(const s of [-1,1])skin.flat(wall,s*w/2,.2+high/2,0,d,high,q,s*PI/2)
  const at=w>2.6?-.42:0;skin.flat('door',at,.2+.66,d/2+.02,.7,1.32,q);if(w>2.2)skin.flat('window',at+w*.36,.2+.98,d/2+.02,.55,.55,q);skin.flat('window',w/2+.02,1.15,0,.5,.5,q,PI/2);skin.flat('window',-w/2-.02,1.15,0,.5,.5,q,-PI/2)
  for(const s of [-1,1])for(const f of [-1,1])line(q,0xb39f52,[s*w/2,.1,f*d/2],[s*w/2,.25+high,f*d/2],.045,.04,7)
  // The roof hangs well over the walls, sags a little and has rounded edges.
  const straw=roof==='thatch',over=straw?.42:.3,top=high+.2+(straw?d*.42+.28:d*.27),low=high+(straw?-.05:.12),half=d/2+over,long=w+over*2
  for(const s of [-1,1]){
    const out=s>0?half+porch:half,foot=s>0?low-porch*.16:low
    skin.sheet(roof,8,5,(u,v)=>[(u-.5)*long*(1-(straw?.1:0)*v),mix(foot,top,v)-(straw?Math.sin(v*PI)*.10-Math.sin(u*PI)*.05*(1-v)+.07*(2*u-1)**4:0),s*out*(1-v)*(s>0?1:-1)*s],q,1)
    if(straw){
      skin.sheet('thatch',8,1,(u,v)=>[(u-.5)*long,foot-.17+v*.19-.07*(2*u-1)**4+Math.sin(u*PI)*.05,s*(out-.1*(1-v))],q)
      for(let i=0;i<22;i++){const u=(i+random()*.6)/22-.5;line(q,pick([0xb08a42,0x8f6d33,0xc7a254]),[u*long,foot-.04,s*out],[u*long+(random()-.5)*.08,foot-.27-random()*.1,s*(out-.06)],.022,.004,4)}
    }
  }
  // Gables, and a roll of straw or a tin cap along the ridge.
  for(const s of [-1,1])skin.sheet(wall,2,3,(u,v)=>[s*w/2,.2+high+(top-.28-high-.2)*v,(u-.5)*d*(1-v)],q)
  if(straw){tube(q,0x9a7836,0,top+.0,0,.13,.13,long*.92,9).rotation.z=PI/2;for(let i=0;i<5;i++){const u=(i-2)*long*.2;line(q,0x6f5426,[u-.12,top-.2,.3],[u+.12,top-.2,-.3],.02,.02,4);line(q,0x6f5426,[u,top+.13,0],[u,top-.2,.34],.018,.018,4)}}
  else box(q,0x76848a,0,top+.02,0,long,.05,.24)
  if(porch)for(const u of [-1,0,1])bamboo(q,[u*(w/2+.1),.1,d/2+porch],[u*(w/2+.1),low-.1,d/2+porch],.035)
  return q
}
function haystack(g,x,z,r,h){const y=rise(x,z);line(g,0x8a6a45,[x,y,z],[x,y+h+.55,z],.04,.03,6)
  for(let i=0;i<7;i++){const t=i/7;tube(g,[0xcaa04c,0xb98f41,0xd6b060][i%3],x+(random()-.5)*.05,y+h*(t+.08),z,r*[1,1.1,1.12,1.02,.82,.54,.22][i]*.93,r*[.9,1.03,1.12,1.1,1,.8,.5][i],h/6.4,13)}
  for(let i=0;i<70;i++){const a=random()*TAU,t=random()*.75;line(g,pick([0xe0bd6e,0x9c7834,0xc79c49]),[x+Math.cos(a)*r*1.02,y+h*t+.15,z+Math.sin(a)*r*1.02],[x+Math.cos(a)*r*1.13,y+h*t-.12,z+Math.sin(a)*r*1.13],.018,.004,3)}}
const pot=(g,x,y,z,r,c=0xa65a34)=>{oval(g,c,x,y+r*.86,z,r,r*.88,r,1);tube(g,c,x,y+r*1.72,z,r*.52,r*.42,r*.26,10);tube(g,0x2a1810,x,y+r*1.855,z,r*.4,r*.4,.01,10)}
function fence(g,x0,z0,x1,z1,high=.8){const n=Math.round(Math.hypot(x1-x0,z1-z0)/.17);for(let i=0;i<=n;i++){const t=i/n,x=mix(x0,x1,t),z=mix(z0,z1,t),y=rise(x,z);line(g,[0xb89a55,0x9c7f45,0xc9ad66][i%3],[x,y-.05,z],[x+(random()-.5)*.04,y+high*(.85+random()*.25),z+(random()-.5)*.04],.026,.02,5)}
  for(const h of [.3,.75])line(g,0x8a6f3c,[x0,rise(x0,z0)+high*h,z0+.03],[x1,rise(x1,z1)+high*h,z1+.03],.022,.022,5)}
// Four-legged company: a cow at its trough and two goats.
function beast(g,x,z,turn,s,coat,horn){
  const q=group(g,x,rise(x,z),z);q.rotation.y=turn;q.scale.setScalar(s)
  oval(q,coat,0,.86,0,.62,.31,.27,2);oval(q,coat,.42,.93,0,.3,.31,.23,1);oval(q,coat,-.44,.9,0,.27,.29,.25,1)
  for(const u of [-.45,.42])for(const w of [-.14,.14]){line(q,coat,[u,.75,w],[u+.02,.36,w],.075,.045,7);line(q,coat,[u+.02,.36,w],[u,.04,w],.045,.035,6);box(q,0x2d241e,u+.01,.03,w,.09,.07,.075)}
  line(q,coat,[.58,1,0],[.86,1.2,0],.16,.11,8);oval(q,coat,1,1.2,0,.19,.12,.105,1);oval(q,0x3a2a22,1.16,1.15,0,.06,.07,.075,1)
  for(const w of [-1,1]){oval(q,coat,.9,1.24,w*.16,.05,.035,.1,0).rotation.x=w*.4;oval(q,0x17110d,1.05,1.24,w*.09,.02,.02,.014,0);line(q,horn,[.9,1.3,w*.06],[.94,1.47,w*.15],.026,.006,5)}
  line(q,coat,[-.66,.98,0],[-.74,.42,.03],.025,.018,5);oval(q,0x2d241e,-.745,.38,.03,.035,.09,.035,0)
}
// Fish traps, baskets and coils of rope by the water.
function gear(g,x,z){const y=rise(x,z);for(const [u,v,r] of [[0,0,.26],[.5,.18,.2]]){tube(g,0xb18f4c,x+u,y+r*.7,z+v,r,r*.72,r*1.4,12);tube(g,0x7a5c2c,x+u,y+r*1.4,z+v,r*1.05,r*1.05,.035,12);for(let i=0;i<5;i++)oval(g,0xb9c4c6,x+u+Math.cos(i*2)*r*.5,y+r*1.42,z+v+Math.sin(i*2)*r*.5,.09,.025,.03,0).rotation.y=i}
  for(let i=0;i<3;i++)tube(g,i%2?0x8f7a50:0xa58d5e,x-.5,y+.03+i*.05,z+.12,.2-.02*i,.2-.02*i,.05,12)}

// ---- Boats. The hull is a skin over ribs: high at both ends, tarred outside, planks inside.
function hull(g,L,W,H,lift,tar,inner,trim=0xd9a53a){
  const N=18,M=7,at=(t,j,k)=>{const q=Math.abs(t),w=(W*(1-q**2.6)**.72+.035)*k,y=lift*q**2.7,a=j/M*PI;return [t*L*(k===1?1:.985),y+H-Math.sin(a)**.75*H*(1-.42*q**3)*(k===1?1:.86),-Math.cos(a)*w]}
  const skin=(k,c,turn)=>{const p=[],tri=(a,b,d)=>turn?p.push(...a,...d,...b):p.push(...a,...b,...d)
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=at(i/N*2-1,j,k),b=at((i+1)/N*2-1,j,k),d=at((i+1)/N*2-1,j+1,k),e=at(i/N*2-1,j+1,k);tri(a,b,d);tri(a,d,e)}
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.computeVertexNormals();shape(g,o,c,0,0,0)}
  skin(1,tar,false);skin(.93,inner,true)
  for(const s of [0,M])for(let i=0;i<N;i++){const a=at(i/N*2-1,s,1),b=at((i+1)/N*2-1,s,1);line(g,i<2||i>N-3?trim:0x8a6338,a,b,.036,.036,5)}
  for(let i=0;i<11;i++){const t=(i-5)/11*1.1,w=W*(1-Math.abs(t)**2.6)**.72;box(g,i%2?0x9a744a:0x8a6540,t*L,H*.70+lift*Math.abs(t)**2.7,0,L*.094,.03,w*1.8)}
  for(const s of [-1,1]){const e=at(s,0,1);oval(g,trim,e[0]-s*.05,e[1]+.02,0,.09,.09,.075,1)}
}
function nouka(g,skin,x,z,turn,{L=2.5,W=.56,hood=1.5,name=true,colour=0x33261d,moor}={}){
  const q=group(g,x,LEVEL-.12,z);q.rotation.y=turn;hull(q,L,W,.42,.62,colour,0x77552f)
  const deck=.3
  if(hood){
    skin.sheet('hood',7,8,(u,v)=>[(u-.5)*hood-.1,deck+.08+Math.sin(v*PI)*.72,-Math.cos(v*PI)*(W-.02)],q)
    for(const u of [-.5,0,.5])for(let i=0;i<8;i++){const a=i/8*PI,b=(i+1)/8*PI,r=W;line(q,0xc3a45c,[u*hood-.1,deck+.08+Math.sin(a)*.735,-Math.cos(a)*r],[u*hood-.1,deck+.08+Math.sin(b)*.735,-Math.cos(b)*r],.024,.024,5)}
    if(name)skin.flat('wish',-.1,deck+.24,W+.03,.86,.2,q)
    // A lantern hangs in the mouth of the hood.
    tube(q,0xa8322a,hood/2-.02,deck+.52,0,.04,.05,.05,8);oval(q,0xffd690,hood/2-.02,deck+.45,0,.035,.05,.035,1)
  }
  line(q,0xa88d50,[-L*.72,.62,.1],[-L*1.28,-.1,.62],.028,.022,6);box(q,0x8a6a3c,-L*1.27,-.06,.6,.4,.03,.16).rotation.y=-.7
  bamboo(q,[-L*.3,deck+.28,-W*.7],[L*1.05,.88,-W*.35],.025);pot(q,L*.42,deck+.02,.12,.12)
  if(moor){const c=Math.cos(turn),s=Math.sin(turn),e=[x+L*.96*c,LEVEL+.7,z-L*.96*s];line(g,0xa58d5e,e,moor,.012,.012,4)}
  return q
}
// Each boat rolls and nods on its own: the shader needs its middle and the beat it keeps.
function rocking(geo,on){
  const n=geo.attributes.position.count,a=new Float32Array(n*4),x=on?on.position.x:0,z=on?on.position.z:0,amp=on?1:0
  for(let i=0;i<n;i++)a.set([x,z,x*1.7+z,amp],i*4)
  geo.setAttribute('rock',new T.BufferAttribute(a,4));return geo
}
const afloat=(mat,name)=>also(mat,'afloat-'+name,s=>{
  Object.assign(s.uniforms,{clock,gale})
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 rock;'+(s.vertexShader.includes('float gale')?'':'uniform float clock;'+GUST)).replace('#include <begin_vertex>',`#include <begin_vertex>
    float push=gustAt(rock.xy);vec2 off=transformed.xz-rock.xy;float roll=rock.w*(.028*sin(clock*1.05+rock.z)+.024*push),nod=rock.w*(.014*sin(clock*.73+rock.z*2.)+.014*push),up=transformed.y+.4;
    transformed+=vec3(-up*nod,off.x*nod+off.y*roll+rock.w*.03*sin(clock*.9+rock.z*1.3),-up*roll);`)
})

function ghat(g,skin){
  // The ferry landing: steps cut in the bank and held by bamboo, then a jetty on poles.
  const x=1.9;for(let i=0;i<4;i++){box(g,i%2?0x9c7a4e:0x8a6a42,x,.02-.03*i,-9.5-i*.34,1.9-.08*i,.12,.34);bamboo(g,[x-1,.07-.03*i,-9.34-i*.34],[x+1,.07-.03*i,-9.34-i*.34],.035)}
  for(let i=0;i<34;i++){const z=-10.6-i*.165,w=z<-14.6?1.35:.72;box(g,pick([0xa88a4c,0xb99a58,0x957840,0xc4a765]),x+(z<-14.6?-.1:0)+(random()-.5)*.05,.02+(random()-.5)*.012,z,w*2,.045,.15)}
  for(let i=0;i<6;i++)for(const s of [-1,1]){const z=-10.7-i*1.06,w=z<-14.6?1.3:.7;bamboo(g,[x+s*w,-1.5,z],[x+s*w+.02,(i+(s>0?1:0))%2?.95:.3,z],.045);line(g,0x8a7440,[x-w,-.04,z],[x+w,-.04,z],.035,.035,6)}
  for(const s of [-1,1])bamboo(g,[x+s*.72,.85,-10.7],[x+s*.72,.78,-14.4],.026)
  // Its name on two poles by the steps.
  for(const s of [-1,1])bamboo(g,[x+1.55+s*.72,0,-9.55],[x+1.55+s*.72,1.95,-9.55],.04);skin.flat('ghat',x+1.55,1.62,-9.5,1.5,.36)
}
// The great dip net of the rivers (bheshal): a triangle of bamboo that is lowered and lifted from a platform.
function liftNet(g,skin,x,z,turn){
  const q=group(g,x,0,z);q.rotation.y=turn
  for(const s of [-1,1]){bamboo(q,[s*.5,-1.4,0],[s*.32,1.75,0],.05);bamboo(q,[s*.18,1.5,.9],[s*2.5,2.5,-4.4],.04);bamboo(q,[s*.5,-1.3,1.5],[s*.4,.9,1.4],.04)}
  bamboo(q,[-.6,1.65,0],[.6,1.65,0],.045);bamboo(q,[-2.5,2.5,-4.4],[2.5,2.5,-4.4],.03);box(q,0x9a7a45,0,.55,.9,1.2,.06,1.6);bamboo(q,[0,1.5,.8],[0,.95,2.4],.04)
  skin.loose(skin.sheet('net',8,8,(u,v)=>{const w=mix(2.45,.22,v);return [(u*2-1)*w,mix(2.45,1.55,v)-Math.sin(v*PI)*Math.sin(u*PI)*.95-.05,mix(-4.3,.75,v)]},q),8,8,(u,v)=>.42*Math.sin(v*PI)*Math.sin(u*PI))
}
function drying(g,skin,x,z,turn,w=2.6){
  const q=group(g,x,rise(x,z),z);q.rotation.y=turn;for(const s of [-1,0,1])bamboo(q,[s*w/2,0,0],[s*w/2+.03,1.75+(s?0:.12),0],.036);bamboo(q,[-w/2-.2,1.66,0],[w/2+.2,1.68,0],.028)
  skin.loose(skin.sheet('net',10,5,(u,v)=>[(u-.5)*w,1.64*v+.1*(1-v)-Math.sin((u*2%1)*PI)*.17*v,.05+.12*Math.sin(u*9)*(1-v)],q),10,5,(u,v)=>.3*(1-v));for(let i=0;i<3;i++)hang(line(q,0xe4dcc4,[-w/2+.4+i*.9,1.6,.08],[-w/2+.45+i*.9,.2,.12],.008,.008,3),{top:1.6,k:.05})
}

// ---- Across the water: a low bank with trees, palms, a village and a brick kiln, in two rows that fade into the haze.
const bend=x=>-43.5+x*x*.0135
function across(g,leaves){
  const strip=(off,y0,y1,c)=>{const p=[];for(let i=0;i<40;i++){const a=-54+i*2.7,b=a+2.7,A0=[a,y0,bend(a)+off],B0=[b,y0,bend(b)+off],A1=[a,y1,bend(a)+off-2.4],B1=[b,y1,bend(b)+off-2.4];p.push(...A0,...B0,...B1,...A0,...B1,...A1)}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.computeVertexNormals();shape(g,o,c,0,0,0)}
  strip(1.4,LEVEL-.05,.12,0xb08d5e);strip(-.6,.1,.4,0x7f8440);strip(-2.8,.38,.9,0x5f6f33)
  for(let i=0;i<62;i++){
    const x=-53+i*1.72+random(),back=i%2,z=bend(x)-2-back*4-random()*1.5,r=1+random()*1.05+back*.75
    if(!back&&(Math.abs(x+11)<4||Math.abs(x-10.5)<4.2||Math.abs(x+22)<2.6))continue
    const h=r*(.75+random()*.55);line(g,0x5a4936,[x,0,z],[x,h,z],.13,.1,5);leaves.crown(x,h+r*.5,z,r*1.15,r*(.68+random()*.3),r*.7,Math.round(17+r*5),r*.82,0,.62+random()*.22)
  }
  for(const [x,h,b] of [[-35,5,.5],[-28.5,5.6,-.6],[-17,5.4,.6],[-15.6,4.6,-.4],[-6.4,5.8,.7],[-5,4.7,-.5],[4.6,5.3,-.6],[16.2,5.9,.8],[17.6,4.9,-.4],[28.5,5.4,.6],[37,5,-.5]]){
    const z=bend(x)-1.4;line(g,0x5f4f3c,[x,0,z],[x+b,h,z],.11,.07,5);for(let i=0;i<9;i++){const a=i/9*TAU,l=1.35+random()*.3,m=[x+b+Math.cos(a)*l*.6,h+.34,z+Math.sin(a)*l*.4];line(g,0x47662d,[x+b,h,z],m,.06,.16,4);line(g,0x4f7031,m,[x+b+Math.cos(a)*l,h-.35-random()*.3,z+Math.sin(a)*l*.6],.16,.02,4)}
  }
  // The village: small houses under tin and straw.
  for(const [x,w,c,r] of [[-14.6,2,0xb58a55,0x9f7a3d],[-12,2.4,0x9aa9a4,0x7f8f96],[-9.2,1.8,0xc29a63,0xa9843f],[7.4,2.2,0xb58a55,0xa27d3e],[10.2,2.6,0xc6b490,0x9a5a42],[13.2,1.9,0x8f9fa0,0x77878f],[24,2.2,0xb58a55,0x9f7a3d],[-31,2.3,0xc29a63,0x9f7a3d]]){
    const z=bend(x)-1.1;box(g,c,x,.95,z,w,1.3,1.4);box(g,0x3b2a1c,x-.2,.8,z+.72,.42,.9,.03);for(const s of [-1,1]){const q=box(g,r,x,1.95,z+s*.48,w+.6,.09,1.25);q.rotation.x=s*.62}
  }
  // The kiln: a long bank of bricks and a tall chimney with a painted ring.
  const kx=-22,kz=bend(kx)-1.2;box(g,0xa35a3a,kx+.4,.75,kz,5,1,1.8);box(g,0x8f4a30,kx+.4,1.3,kz,4.2,.3,1.4);tube(g,0xb0654a,kx,5.4,kz-.4,.34,.62,9.8,10);tube(g,0xe6d3b4,kx,9.1,kz-.4,.4,.42,.7,10);tube(g,0x5f3a2c,kx,10.35,kz-.4,.42,.38,.18,10)
}

// ---- What grows. Thin dry turf at the edge of play, long grass at the back, and kash with white plumes by the water.
const reeds=[[-15.4,-10.3,1.5],[-12.4,-10.9,1],[-4.4,-10.7,1.2],[-1.1,-10.9,.75],[5.1,-11.6,1.1],[7,-12.8,1.2],[11.6,-13,1.6],[16.4,-12.4,2.3],[21.5,-12.2,2.8],[-19.7,-7.5,1.5],[-19.9,-1.6,1.3],[-19.6,6.8,1.7],[-20,12.5,2],[18.2,-7.4,1.5],[18,.4,1.05],[24.5,-6,2.4],[-26,14,2.5]]
const free=(x,z)=>!(x>.2&&x<4.4&&z<-8.9&&z>-12)&&!(x>-8&&x<-5&&z<-8&&z>-9.8)&&!(x>7.4&&x<15&&z<-8.4&&z>-11.8)&&!(x>-14.8&&x<-11.6&&z<-7.9&&z>-9.6)
const turf={seed:911,tries:23000,foot:true,
  sow(random,wear,noise){
    const x=random()*35-17.5,z=random()*21.5-11.3,a=Math.abs(x),b=Math.abs(z),edge=Math.max(b-6.45,(a-13.1)*1.1),v=noise(x*.8+4,z*.9)+noise(x*2.4,z*2.6+3)*.6
    // In play only a few tufts; outside it thickens quickly, in patches.
    const chance=edge<0?(v>.34?.34*smooth(-3.4,0,edge)+.03:0):clamp(.10+edge*.62+v*.9,0,1)
    if(random()>chance||wear(x,z)>1||marked(a,b)&&edge<.5||!free(x,z))return
    const s=inland(x,z);if(s<.75||patches(1).some(([cx,cz,rx,rz])=>((x-cx)/rx)**2+((z-cz)/rz)**2<1.5))return
    const h=(.05+.075*random()+clamp(edge,0,1.4)*.15)*(1+noise(x*2,z*2)*.6)
    return [x,z,h,rise(x,z)-.004,clamp(.62-v*.7-clamp(edge,0,2)*.17+random()*.3,0,1)]
  },
  blade:[-.052,0,0,-.013,0,0,-.10,.8,.03, -.016,0,-.012,.019,0,-.012,.008,1.,-.03, .012,0,.02,.048,0,.02,.092,.72,.045, -.03,0,.03,0,0,.035,-.03,.62,.09],
  low:'.105,.165,.030',high:'.43,.57,.105',dryLow:'.30,.205,.085',dryHigh:'.92,.67,.28',gust:'.14,.08,.02',shade:'.34,.42,.62',dark:'.24,.27,.50'}
const tall={seed:4211,tries:4400,foot:true,
  sow(random){
    // In the clumps of kash, and along the back of the bank and both ends.
    let x,z,h;const [cx,cz,r]=reeds[Math.floor(random()*reeds.length)],a=random()*TAU,q=Math.sqrt(random())*r
    if(random()<.66){x=cx+Math.cos(a)*q*1.25;z=cz+Math.sin(a)*q*.7;h=.62+.6*random()*(1-.4*q/r)}
    else{const u=random();if(u<.42){x=random()*36-18;z=-9.7-random()*1.8}else if(u<.86){x=(16.9+random()**1.4*3)*(random()<.5?-1:1);z=random()*21-10}else{x=random()*44-19;z=10.4+random()**1.5*9}h=.2+.36*random()}
    const s=inland(x,z);if(s<.12||!free(x,z)||x>17.6&&z>-5.4&&z<6&&h>.6)return
    return [x,z,h,rise(x,z)-.02,clamp(random()*.8,0,1)]
  },
  blade:[-.03,0,0,.0,0,0,-.045,.55,.03, .0,0,0,-.012,.55,.03,-.045,.55,.03, -.045,.55,.03,-.012,.55,.03,-.075,1,.07,
    .02,0,-.02,.045,0,-.02,.06,.5,-.04, .045,0,-.02,.09,.5,-.04,.06,.5,-.04, .06,.5,-.04,.09,.5,-.04,.13,.9,-.08, -.01,0,.03,.022,0,.03,.004,.78,.10],
  low:'.10,.155,.034',high:'.45,.56,.12',dryLow:'.24,.18,.07',dryHigh:'.86,.66,.29',gust:'.13,.08,.02',shade:'.4,.46,.62',dark:'.20,.235,.46'}
const kash={seed:5077,tries:900,foot:true,plume:true,
  sow(random){
    const [cx,cz,r]=reeds[Math.floor(random()*reeds.length)],a=random()*TAU,q=Math.sqrt(random())*r,x=cx+Math.cos(a)*q*1.2,z=cz+Math.sin(a)*q*.66
    if(inland(x,z)<.1||!free(x,z)||z>9&&random()<.5)return
    return [x,z,1.05+.55*random(),rise(x,z)-.02,.5]
  },
  // A thin stalk, and a feather made of two crossed blades.
  blade:[-.004,0,0,.004,0,0,.003,.7,0, -.004,0,0,.003,.7,0,-.003,.7,0]
    .concat(...[[1,0],[.25,.75]].map(([c,s])=>[[-1,.6],[1,.6],[1,1],[-1,.6],[1,1],[-1,1]].flatMap(([u,v])=>[u*.0161*c,v,u*.0161*s]))),
  low:'.16,.17,.05',high:'.55,.5,.2',dryLow:'.24,.19,.08',dryHigh:'.7,.55,.26',gust:'.1,.07,.03',shade:'.6,.62,.7',dark:'.25,.29,.52'}

// Pebbles, shells and bits of brick: small solid things, only where nobody plays.
function pebbles(scene){
  const m=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),900),o=new T.Object3D(),c=new T.Color();let n=0
  while(n<900){
    const u=random(),x=u<.6?random()*36-18:(13.7+random()**1.5*5)*pick([-1,1]),z=u<.45?-6.95-random()*4.4:u<.6?7+random()*3.4:random()*20-10,s=inland(x,z);if(s<.1||Math.abs(x)<13.3&&Math.abs(z)<6.85)continue
    const shell=random()<.22,r=(.016+random()**3*.062)*(s<1.2?1.35:1)
    o.position.set(x,rise(x,z)+r*.18,z);o.rotation.set(random()*.5,random()*TAU,random()*.5);o.scale.set(r,r*(shell?.3:.55),r*(shell?.72:.85));o.updateMatrix();m.setMatrixAt(n,o.matrix)
    m.setColorAt(n++,c.set(shell?pick([0xeadfca,0xd8c3a2,0xe6cdb8]):pick([0x8d7c68,0xa08d74,0x6e6256,0xb59c7c,0x9a5a40])))
  }
  m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false;scene.add(m)
}

export function bank(root){
  const scene=group(root);scene.scale.setScalar(K)
  const {canopy,lightLand}=land(scene),mat=billow(paint(),'paint'),skin=new Skin(),g=group(scene),leaves=new Leaves(),fronds=new Fronds()
  // Huts, stacks and beasts to the right, trees at the left, open water in the middle.
  hut(g,skin,9.7,-10.3,-.06,3,2,{porch:.55});hut(g,skin,13.7,-10.9,-.28,2.3,1.8,{wall:'mud',high:1.4})
  hut(g,skin,20,-3.4,-PI/2+.1,3.4,2.4,{roof:'tin',high:1.75,porch:.6});hut(g,skin,21,3.7,-PI/2-.14,3.2,2.3,{wall:'mud',porch:.5});hut(g,skin,26.5,-9,-.7,3.4,2.4);hut(g,skin,27.5,7,-PI/2,3.4,2.4,{roof:'tin'});hut(g,skin,3.5,20.5,PI,3.4,2.4);hut(g,skin,-9,21.5,PI-.3,3,2.2,{roof:'tin'})
  haystack(g,18.1,7.7,.95,1.9);haystack(g,16.1,-9.7,.8,1.6);haystack(g,24.6,0,1,2.1)
  beast(g,17.6,5.2,2.5,.86,0xb98d62,0xd9cbb0);beast(g,11.75,-8.75,-2.4,.47,0xf0e6d6,0x6a5a48);beast(g,-15.9,-8.6,.5,.45,0x5a4032,0xb9a888)
  tube(g,0x9a5a3a,17.05,.14,5.75,.32,.24,.28,12);tube(g,0xb99a4a,17.05,.27,5.75,.28,.28,.03,10);line(g,0x7a5c3c,[18.2,0,4.9],[18.2,.7,4.9],.045,.04,6)
  fence(g,7.55,-9.1,8.3,-8.95);fence(g,11.3,-9.25,12.3,-9.3);fence(g,14.9,-9.7,15.5,-10.6);fence(g,17.3,-8.4,17.9,-6);fence(g,17.9,.9,18.2,2.2);fence(g,17.6,9.6,22,9.9);fence(g,-18.6,8.6,-15.2,10)
  for(const [x,z,r,c] of [[8.35,-8.75,.19],[8.72,-8.62,.15,0x8f4a2c],[10.9,-8.75,.2,0x7d4028],[11.18,-8.55,.13],[18.05,-1.35,.2],[17.8,-1.02,.16,0x8f4a2c],[-5.1,-8.9,.17]])pot(g,x,rise(x,z),z,r,c)
  ghat(g,skin);drying(g,skin,-14.9,-9.4,.22,2.4);drying(g,skin,5.9,-9.5,-.12,2.2);drying(g,skin,-17.6,-1.2,PI/2-.1,3);gear(g,-1.6,-9.5);gear(g,4.9,-9.1);gear(g,-17,-5.6)
  // A boat turned over for tarring, on two logs.
  const over=group(g,-13.1,.62,-8.75);over.rotation.set(PI-.1,.12,0);hull(over,2.1,.6,.44,.36,0x3b2c22,0x7d5a34);for(const x of [-14,-12.2])line(g,0x6b5139,[x,.09,-9.4],[x,.09,-8.1],.1,.1,8)
  tube(g,0x2a2420,-11.35,.16,-8.35,.16,.14,.32,10);tube(g,0x15110f,-11.35,.325,-8.35,.14,.14,.01,10)
  // Two boats drawn up on the sand behind the left goal, one of them half built.
  const dry=group(g,-18.3,.08,4.3);dry.rotation.set(.12,PI/2-.25,0);hull(dry,2.3,.55,.44,.6,0x3b2c22,0x7d5a34)
  // Trees.
  const bark=[0x6b5a48,0x75634f],pale=[0x8a7a66,0x94836d]
  const rx=-9.7,rz=-10.15
  limb(g,[rx,-.1,rz],[rx+.35,2.5,rz],.42,.3,bark,.08);for(let i=0;i<6;i++){const a=i/6*TAU;line(g,bark[i%2],[rx+Math.cos(a)*.75,-.05,rz+Math.sin(a)*.6],[rx+.05+Math.cos(a)*.2,.85,rz+Math.sin(a)*.2],.12,.07,6)}
  for(const [x,y,z,r] of [[-3.1,4.1,.9,.17],[3,4.25,.8,.17],[-1.4,5,-.8,.14],[1.6,5.1,-.4,.14],[.2,4.5,1.5,.13]])limb(g,[rx+.3,2.3,rz],[rx+x,y,rz+z],r,.05,bark,.25)
  leaves.crown(rx-2.4,4.5,rz+.7,2.2,.86,1.5,54,1.45);leaves.crown(rx+2.6,4.6,rz+.6,2.3,.86,1.5,56,1.45,0,1.05);leaves.crown(rx+.1,5.15,rz,3.1,.95,1.9,78,1.7,0,1.08)
  for(const [x,z,h,r,red,tone] of [[-18.7,-4.2,2.9,2,0,bark],[18.8,-8.6,3,2.1,1,pale],[17.9,10.8,3.4,2.7,0,bark],[-18.6,12,3.3,2.7,0,bark],[24,-6,3.3,2.5,0,bark],[24.5,9.5,3.6,2.9,0,bark],[30,1,3.8,3.2,0,bark],[33,-8,4,3.4,0,bark]]){
    const y=rise(x,z);limb(g,[x,y-.1,z],[x+.2,y+h,z],.13*r*.8,.09*r*.8,tone,.1);for(const s of [-1,1])limb(g,[x+.1,y+h*.72,z],[x+s*r*.6,y+h+r*.32,z+s*.6],.1*r*.6,.05,tone,.15)
    leaves.crown(x,y+h+r*.42,z,r,r*.55,r*.9,Math.round(26*r),r*.66,red);leaves.crown(x+.3,y+h+r*.8,z,r*.66,r*.38,r*.6,Math.round(9*r),r*.6,red,1.06)
  }
  // A line of trees along the fields behind the near side and beyond the village.
  for(let i=0;i<34;i++){const t=i/33,x=t<.62?mix(-34,40,t/.62):mix(40,47,(t-.62)/.38)+random()*3,z=t<.62?23+4*Math.sin(i*2.1)+Math.abs(x)*.05:mix(22,-10,(t-.62)/.38),r=1.7+random()*1.5,h=1.5+random()*1.4,y=rise(x,z);if(inland(x,z)<2)continue;line(g,bark[i%2],[x,y-.1,z],[x+.1,y+h+r*.3,z],.2,.12,6);leaves.crown(x,y+h+r*.45,z,r,r*.68,r*.85,Math.round(15*r),r*.8,i%9===4?1:0,.8+random()*.2)}
  for(const [x,z,h,lean,turn] of [[-6,21.5,5.6,.7,0],[8.5,22.5,6,-.6,0],[13.5,19.5,5.2,.6,0],[-13.5,19,5.4,-.7,0],[36,4,6,.7,0],[34.5,12,5.5,-.6,0],[6.75,-11.6,5.4,-1.5,.5],[7.5,-12.2,4.5,1.1,.2],[12.1,-12.2,5.8,.8,-.2],[15.9,-11.6,5.2,1.1,.2],[-17.2,-9.1,5.3,-1.2,.4],[-4.9,-10.35,4.7,-1,.5],[18.9,1,5.4,.7,1],[23.4,-1.4,6,.8,2],[22.8,7.2,5.5,-.6,0],[-19.3,1.4,4.9,-1.3,0],[-19.1,8.9,5.2,-1,.6],[28.5,-3,6,.7,0]])coconut(g,fronds,x,z,h,lean,turn)
  for(const [x,z,h] of [[11.5,-11.7,4.2],[11.95,-12.5,4.8],[14.9,-12.5,4.5],[19.1,-6.2,4.6],[19.7,-5.9,4.1],[22.6,1,4.7],[23.2,.6,4.2],[19.4,6.3,4.4]])betel(g,fronds,x,z,h)
  for(const [x,z,s] of [[11.75,-10.35,1.05],[7.5,-10.2,1],[15.9,-10.9,1.1],[18.4,-1.2,1.1],[18.7,2,1.15],[18.1,-5.8,1],[19.6,9.1,1.1],[22.9,-5.2,1.2],[-16.9,9.7,1],[-18.1,-9.7,.9]])plantain(g,fronds,x,z,s)
  lighting(g,1);bunting(g,-12.6,-1.6,3.45,-7.87,true);bunting(g,-1.4,6.5,3.45,-7.87,true)
  across(g,leaves);gusty(cloth(g),'cloth','.9');batch(g,true)

  // Boats at the landing and in the bend, all in two meshes that rock in the shader.
  const fleet=group(scene),hoods=new Skin()
  const moored=[[-.55,-13.4,.10,{moor:[1.2,.3,-12.9]}],[5.05,-14.6,PI-.16,{hood:1.7,colour:0x3a2a1e,moor:[3.2,.25,-14.8]}],[-7.2,-13.6,-.22,{hood:0,L:2,W:.44,moor:[-6.4,.3,-10.6]}],[10.6,-16.2,.3,{L:2.8,W:.62,hood:1.9,colour:0x2c2724}],[-24.6,-3.4,1.3,{moor:[-20.6,.2,-4.6]}],[-24.2,4.4,1.75,{hood:0,L:2.1,W:.46}],[-25.6,10.6,1.45,{colour:0x3a2a1e}]]
  for(const [x,z,t,how] of moored)nouka(fleet,hoods,x,z,t,how)
  liftNet(fleet,hoods,-14.3,-13.9,.42)
  // Ducks paddle by the reeds.
  for(const [x,z] of [[-3.2,-12.3],[-3.7,-12.7],[-2.6,-12.8],[8.6,-14.2],[9.1,-14.5]]){const q=group(fleet,x,LEVEL,z);q.rotation.y=random()*TAU;oval(q,0xe9e0cc,0,.05,0,.17,.085,.1,1);line(q,0xe9e0cc,[.12,.08,0],[.18,.23,0],.035,.03,6);oval(q,0x3f6a45,.2,.25,0,.055,.045,.042,1);line(q,0xe0a030,[.24,.245,0],[.31,.235,0],.018,.01,4)}
  for(const q of [...fleet.children])if(q.isGroup)q.userData.boat=true
  const owner=m=>{while(m.parent&&m.parent!==fleet)m=m.parent;return m.userData.boat?m:null}
  const hulls=bake(fleet,true,(geom,m)=>rocking(geom,owner(m)))
  const wood=afloat(batchMat.clone(),'wood'),weave=afloat(billow(mat.clone(),'weave'),'weave'),ship=shape(scene,hulls,wood,0,0,0),shelter=hoods.done(scene,weave,true)
  for(const m of [ship,shelter]){m.castShadow=false;m.frustumCulled=false}
  // A cargo boat under a patched sail goes down the river, all day long.
  const sailer=group(scene),canvasSkin=new Skin(),body=nouka(sailer,canvasSkin,0,0,0,{L:3.2,W:.7,hood:1.5,name:false,colour:0x2f241d});body.position.y=0;for(const p of canvasSkin.list)p.translate(0,-(LEVEL-.12),0)
  bamboo(sailer,[.75,.3,0],[.75,4.3,0],.05);bamboo(sailer,[.7,4.15,-1.25],[.8,3.95,1.25],.035);bamboo(sailer,[.7,1.15,-1.45],[.8,1.05,1.45],.035)
  canvasSkin.loose(canvasSkin.sheet('sail',6,6,(u,v)=>[.8+Math.sin(u*PI)*Math.sin((.15+v*.8)*PI)*.75,mix(1.12,4.02,v),(u-.5)*mix(2.8,2.4,v)]),6,6,(u,v)=>.34*Math.sin(u*PI)*Math.sin((.1+v*.8)*PI))
  const helm=person(sailer,-2.3,0,PI/2,{arms:.5});helm.scale.setScalar(.78);helm.position.y=.45;batch(sailer,true);canvasSkin.done(sailer,mat);sailer.traverse(m=>{m.castShadow=false});sailer.rotation.order='YXZ'

  const nets=[],thatch=skin.done(scene,mat);thatch.receiveShadow=true
  const crowns=gusty(leaves.done(scene),'leaves','1.9').material,palms=gusty(fronds.done(scene),'fronds','1.7').material
  river(scene,moored.map(([x,z,t,{L=2.5}])=>[x*K,z*K,t,L*K*.98]))
  const sway=[turf,tall,kash].map(kind=>meadow(scene,canopy,()=>0,noise,kind));pebbles(scene);drift(scene)

  // Things that keep their size. "far" is just outside the far touchline, "end" outside a goal line.
  const k=K,far=-Z*k-.62,end=X*k+1.85,life=group(root),frames=group(root),tea=-6.5*k,back=-8.75*k,ground=(x,z)=>rise(x/k,z/k)*k
  stall(group(life,0,0,back+7.72),tea);const name=new Skin();name.flat('tea',tea,2.2,back+.86,1.95,.37);name.done(root,mat).castShadow=false
  bench(life,tea+2.05,back+.55,1.5);crates(life,tea-2.1,back+.1);bicycle(life,-3.6*k,-8.7*k);bicycle(life,-10.6*k,-8.75*k);bicycle(life,14.6*k,-8.7*k)
  const van=group(life,15.7*k,0,-6.9*k);van.rotation.y=1.9
  wheel(van,-.5,.34,-.46,.34);wheel(van,-.5,.34,.46,.34);wheel(van,1.25,.34,0,.34);for(let i=0;i<6;i++)box(van,i%2?0xa57a45:0x94693a,-.5,.62,-.42+i*.168,1.7,.05,.16)
  line(van,0x8f2f28,[.3,.56,0],[.8,.7,0],.03);line(van,0x8f2f28,[.8,.7,0],[1.25,.34,0],.03);line(van,0x1b1b1b,[1.12,.5,0],[1.02,1.05,0],.025);line(van,0x1b1b1b,[1.02,1.05,-.24],[1.02,1.05,.24],.02);box(van,0x1c1c1c,.6,.93,0,.26,.07,.2);for(let i=0;i<13;i++)pot(van,-1.15+(i%5)*.31,.64+Math.floor(i/10)*.24,-.27+(Math.floor(i/5)%2)*.42,.14,i%3?0xa65a34:0x8f4a2c)
  for(const s of [-1,1]){const x=s*(end+.3);line(life,0x7d6248,[x,.24,-1.1*k],[x+.05,.24,3.5*k],.25,.21,11);for(const z of [-.6,1.4,3])line(life,0x5d4735,[x,.1,z*k],[x+s*.02,.5,z*k+.02],.26,.225,11)}

  const folk=[],add=(x,z,turn,mood,{y=ground(x,z),...how}={})=>folk.push({g:person(null,0,0,0,{sit:mood===MOOD.sit&&!how.floor,...how}),x,y,z,turn,mood,seed:random()*9,keen:.5+random()*.5})
  const sit=(x,z,turn,y,scale=.97)=>add(x,z,turn,MOOD.sit,{y,scale}),onSand=(x,z,turn,scale=1)=>add(x,z,turn,MOOD.sit,{floor:true,scale})
  const stood=[MOOD.stand,MOOD.wave,MOOD.stand,MOOD.clap,MOOD.stand,MOOD.point,MOOD.stand]
  const stand=(i,x,z,turn,scale=.94+random()*.12,y)=>{const m=scale<.8?i%2?MOOD.point:MOOD.wave:stood[i%7];add(x,z,turn,m,{scale,...(y===undefined?{}:{y}),arms:m===MOOD.stand?i%3?.5:0:0})}
  const turn=()=>(random()-.5)*.5
  // Along the far touchline in groups, with gaps that leave the river open to view.
  let n=0
  for(const [at,...who] of [[-12.2,0,.8],[-9.4,0,.85,1.6],[-4.1,0,.75],[-.6,0],[4.9,0,.8],[8,0,.85],[10.4,0,.8],[13.6,0,.9]])for(const x of who)stand(n++,at*k+x,far-random()*.5,turn(),random()<.24?.66+random()*.12:undefined)
  for(const [at,...who] of [[-10.7,0],[-7.7,0,.8],[-2.6,0,.75,1.5],[1.3,0,.8],[3.3,0],[6.8,0,.75],[11.9,0,.8]])for(const x of who)onSand(at*k+x,far-.1-random()*.25,turn(),random()<.4?.76:1)
  // On the upturned boat, at the stall, on the jetty and by the huts.
  for(const x of [-14.1,-13.4,-12.6,-12])sit(x*k,-8.62*k,turn()*.6,.34)
  sit(tea-.35,back+.62,.15,0);sit(tea+.35,back+.62,-.1,0);sit(tea+1.7,back+.57,-.2,0);sit(tea+2.4,back+.57,-.3,0);add(tea+.1,back-.75,0,MOOD.stand,{arms:.5})
  for(const [x,z,t] of [[1.5,-10.9,.1],[2.3,-11.7,-.2],[1.7,-13.1,.2],[2.6,-14.9,-.3]])stand(n++,x*k,z*k,t,undefined,.05*k)
  for(const [x,z,t] of [[1.18,-12.2,-PI/2],[2.62,-12.6,PI/2],[1.3,-15.4,.2]])sit(x*k,z*k,t,.05*k-.42)
  for(const [x,z,t] of [[8.9,-8.75,.1],[10.3,-8.7,-.2],[13.3,-9.2,.1],[5.2,-8.7,.1]])add(x*k,z*k,t,MOOD.stand,{arms:random()<.5?.5:0});onSand(9.6*k,-8.65*k,0)
  // Behind both goals: on the log and on their feet, with children on the sand.
  for(const s of [-1,1]){
    for(const z of [-.5,.4,1.4,2.5])sit(s*(end+.25),z*k,-s*PI/2,.05);for(const z of [-6.2,-3.3,4.8])stand(n++,s*(end+.1),z*k,-s*PI/2+turn())
    onSand(s*(end-.05),-4.5*k,-s*PI/2+.2,.78);onSand(s*end,3.95*k,-s*PI/2);stand(n++,s*(end+1.4),-1.9*k,-s*PI/2+turn())
  }
  stand(n++,17.4*k,-3.2*k,-PI/2);stand(n++,18.1*k,3.9*k,-PI/2)
  people(root,folk);gusty(cloth(life),'cloth','.9');batch(life,true)
  nets.push(goal(root,frames,-1,true),goal(root,frames,1,true));batch(frames,true)

  // Now and then three children run along behind the crowd, the first one rolling an old tyre.
  const race=group(root,0,0,-Z*k-1.6),ring=tube(race,0x1f1f21,1.05,.33,.1,.33,.33,.06,20);ring.rotation.x=PI/2;tube(race,0x8d8f6a,1.05,.33,.1,.25,.25,.064,20).rotation.x=PI/2
  line(race,0xb39f52,[.3,.72,.14],[.86,.5,.12],.014);batch(race,true)
  people(race,[[0,0,.74],[-1.5,.12,.68],[-2.7,-.1,.78]].map(([x,z,scale],i)=>({g:person(null,0,0,0,{run:true,scale}),x,z,turn:PI/2,mood:MOOD.run,seed:i*2.1,keen:.3})))
  return {mirror:null,
    night(v){lightLand(v);mat.emissiveIntensity=v*1.15;weave.emissiveIntensity=v*1.3;crowns.color.setRGB(mix(1.22,.66,v),mix(.98,.70,v),mix(.62,.78,v));palms.color.setRGB(mix(1.12,.68,v),mix(.98,.70,v),mix(.74,.76,v));for(const net of nets)net.night(v)},
    animate(game,t){
      gale.value=game.elapsed
      for(const bend of sway)bend(game)
      for(const net of nets)net(game,t)
      const w=(t*.0068+.44)%1;sailer.position.set(mix(-46,44,w),LEVEL-.12+.03*Math.sin(t*.9),-27+5*(2*w-1)**2);sailer.rotation.x=.025*Math.sin(t*.8)+.03*Math.sin(3.15*game.elapsed-(1.46*sailer.position.x-.84*sailer.position.z));sailer.rotation.y=.12*Math.sin(t*.05)
      const u=(t+6)%24/8,other=(t+6)%48>24;race.visible=u<1
      if(race.visible){race.position.x=(other?1:-1)*(16-32*u)*k;race.rotation.y=other?PI:0}
    }}
}
