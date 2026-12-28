// The match display in the Chuti look: whatever hud.css needs drawn (slate, torn paper, brush strokes, rays, signs on the touch
// buttons) and the few things a style sheet cannot do by itself. The elements and their words stay those of index.html and main.mjs.
import {GG} from './gg.mjs'
import './util.mjs'
import './paint.mjs'
import {t,lang} from '../lang.mjs'
import {giveBit} from '../ink.mjs'
const P=GG.paint,K=P.K,TAU=Math.PI*2,$=id=>document.getElementById(id),chuti=()=>document.body.classList.contains('chuti')
const CREAM=K.cream,INK=K.ink
const list=[]
// To be drawn: w by h units large, with `ratio` pixels to the unit.
const put=(name,w,h,draw,ratio=2)=>list.push([name,()=>{
  const el=document.createElement('canvas'),c=el.getContext('2d');el.width=Math.ceil(w*ratio);el.height=Math.ceil(h*ratio);c.scale(ratio,ratio);P.use(c,0);draw(c);return el
}])
function* drawings(){for(const [name,draw] of list)yield [name,draw()]}
// ---- What a touch button does, drawn small: a ball, a way to go, in cream with an ink edge. 48 units across, the middle at 0,0.
const way=(c,path,tip,turn,size=8)=>{
  for(const [col,w,o] of [[INK,10,4],[CREAM,4.4,0]]){c.strokeStyle=c.fillStyle=col;c.lineWidth=w;c.beginPath();path(c);c.stroke();if(tip){c.save();c.translate(...tip);c.rotate(turn);c.beginPath();c.moveTo(size,0);c.lineTo(-size*.7,-size*.9);c.lineTo(-size*.7,size*.9);c.closePath();if(o){c.lineWidth=o*1.6;c.stroke()}c.fill();c.restore()}}
}
const line=(...p)=>c=>{c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
const signs={
  run:c=>{for(const x of [-11,4])way(c,line(x-4,-12,x+8,0,x-4,12));way(c,line(-22,-6,-16,-6));way(c,line(-22,6,-16,6))},
  pass:c=>{way(c,line(-4,0,10,0),[14,0],0,9);P.ball(-13,0,8.5,.3)},
  swap:c=>{way(c,line(-14,-8,10,-8),[12,-8],0);way(c,line(14,8,-10,8),[-12,8],Math.PI)},
  shoot:c=>{way(c,line(-21,-9,-7,-5));way(c,line(-22,1,-8,1));way(c,line(-21,11,-7,7));P.ball(9,0,12.5,.2)},
  tackle:c=>{way(c,line(-14,-16,-9,4,4,9),[7,10],.35);P.ball(14,-6,7.5,.5)},
  lob:c=>{way(c,c=>{c.moveTo(-12,8);c.quadraticCurveTo(-2,-24,14,2)},[15,5],1.15);P.ball(-14,11,7.5,.3)},
  slide:c=>{way(c,line(-18,-10,-8,6,8,6),[13,6],0);way(c,line(-20,15,16,15))},
  feint:c=>{way(c,line(-18,9,-7,-9,3,9,12,-6),[14,-10],-1.05)},
  flick:c=>{way(c,c=>{c.moveTo(-2,14);c.quadraticCurveTo(12,10,10,-8)},[9.6,-11],-1.65);P.ball(-9,6,9,.3)},
  roll:c=>{way(c,c=>c.arc(0,0,16,-2.6,1.1),[7,14.6],2.75,7);P.ball(0,0,8.5,.6)},
  volley:c=>{P.burst(5,-2,13,23,9,CREAM,4);P.ball(5,-2,10,.2);way(c,line(-20,14,-9,7))},
  head:c=>{for(const [w,col] of [[10,INK],[4.4,CREAM]]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(-3,9,9,0,TAU);c.stroke()}P.ball(6,-11,8.5,.4)},
  bike:c=>{way(c,c=>c.arc(-1,3,14,-.35,-3.3,true),[-14.5,6],1.75,7);P.ball(12,-9,8,.2)},
  hand:c=>{way(c,c=>{c.moveTo(-14,12);c.quadraticCurveTo(-6,-6,8,-7)},[11,-7],0);P.ball(-13,-7,7.5,.3)},
  drop:c=>{way(c,line(0,-17,0,-4));way(c,line(-15,17,15,17));P.ball(0,6,8.5,.3)}
}
// Which sign goes with which word. The words are the ones main.mjs writes on the buttons, in English.
const SIGN={Run:'run',Pass:'pass',Switch:'swap',Throw:'hand',Shoot:'shoot',Tackle:'tackle',Volley:'volley',Drop:'drop',Kick:'shoot',Lob:'lob',Header:'head',Slide:'slide',Feint:'feint','Bicycle#button':'bike',Flick:'flick',Roll:'roll'}
let drawn=false
/** Draws everything once and gives it to the style sheet as --c-slate, --c-strip and so on. A job (pieces.mjs) to do when the letters are
 *  loaded: one drawing after the other. */
export function* dressHud(){
  if(drawn)return;drawn=true
  // The slate with room for its shadow, and the dash between the two numbers.
  put('slate',248,114,()=>{P.slate(12,10,224,86);P.chalk('–',124,63,30,'#eef5ee')},2.5)
  put('worn',96,96,c=>{for(let i=0;i<700;i++){const h=GG.U.hash;c.globalAlpha=.25+.6*h(i+.3);c.fillStyle=K.slate;c.fillRect(h(i)*96,h(i+.6)*96,.5+1.3*h(i+.1),.5+.7*h(i+.2))}})
  put('rope',6,12,c=>{c.fillStyle=INK;c.fillRect(0,0,6,12);c.fillStyle='#d9b073';c.fillRect(1.3,0,3.4,12);c.strokeStyle='#8a5a28';c.lineWidth=1.3;for(const y of [-3,3,9,15]){c.beginPath();c.moveTo(.8,y+3);c.lineTo(5.2,y-2);c.stroke()}})
  // Torn paper: only its middle is stretched, so the torn ends keep their shape.
  const strip=(col,seed)=>[452,96,()=>P.strip(26,26,400,44,{seed,col})]
  put('strip',...strip(K.paper,4));put('strip-sun',...strip('#ffcf55',8));put('time',192,93,()=>P.strip(26,26,140,41,{seed:5}));put('time-hot',192,93,()=>P.strip(26,26,140,41,{seed:5,col:'#ffd0b8'}))
  put('bell',44,44,c=>{const r=13;P.clock(22,23,r,0,K.red);c.beginPath();c.arc(22,23,r*.7,0,TAU);c.fillStyle='#fffef8';c.fill()},3)
  // Brush strokes.
  const brush=(col,seed)=>[260,60,()=>{P.brush(0,8,262,46,col,seed);P.brush(10,14,238,32,col,seed+4)}]
  put('brush',...brush('#0a2321',3));put('brush-red',...brush(K.red,5));put('brush-green',...brush(K.green,7));put('brush-blue',...brush(K.pen,9));put('brush-sun',...brush('#e8890c',11));put('mark',60,40,()=>P.mark(5,6,48,28,K.yellow,3))
  // The kite over the head of the player who is steered.
  put('kite',36,38,c=>{P.poly([18,34,4,17,18,4,32,17],K.yellow,INK,6.5);c.lineWidth=1.9;c.strokeStyle=INK;c.beginPath();c.moveTo(18,33);c.lineTo(18,5);c.moveTo(6,17);c.lineTo(30,17);c.stroke()},3)
  // Printer's dots that grow towards the foot of a letter, one column of them; rays; and the speed lines behind a goal.
  const dots=col=>[11,182,c=>{c.fillStyle=col;const st=11;for(let j=0,y=0;y<182;y+=st*.86,j++){const r=st*GG.U.clamp(.1+y/200*1.2,.1,.74);c.beginPath();for(let x=(j%2)*st/2-st;x<st*2;x+=st){c.moveTo(x+r,y);c.arc(x,y,r,0,TAU)}c.fill()}},1]
  put('dots',...dots('#ff5a1a'));put('dots-sun',...dots(K.mari));put('dots-blue',...dots('#4c9bea'))
  put('rays',400,240,c=>{c.translate(200,120);c.scale(1,.6);P.burst(0,0,118,196,26,CREAM,3)},1.5)
  const band=base=>[1400,520,()=>P.slash(700,260,1180,112,-.13,1,base),1];put('band',...band(K.bottle));put('band-foe',...band('#1b2146'))
  // What a kid shouts: a round bubble, and a spiky yellow one for the jeer.
  const bubble=sp=>[200,72,c=>{
    const w=sp?78:92,h=sp?25:29,n=sp?40:44;c.translate(100,36);c.beginPath()
    for(let i=0;i<n;i++){const a=i/n*TAU,x=Math.cos(a),y=Math.sin(a),e=(Math.abs(x)**3.2+Math.abs(y)**3.2)**(-1/3.2),q=sp&&i%2===0?1.2+.1*GG.U.hash(i):1;c.lineTo(x*e*w*(1+(q-1)*.5),y*e*h*q)}
    c.closePath();c.lineWidth=6;c.strokeStyle=INK;c.stroke();c.fillStyle=sp?K.yellow:'#fffdf6';c.fill()
  }]
  put('bubble',...bubble(false));put('yell',...bubble(true));put('tail',28,24,c=>{c.beginPath();c.moveTo(5,0);c.quadraticCurveTo(9,13,14,20);c.quadraticCurveTo(21,11,22,0);c.lineWidth=6;c.strokeStyle=INK;c.stroke();c.fillStyle='#fffdf6';c.fill()})
  for(const [name,draw] of Object.entries(signs))put('s-'+name,52,48,c=>{c.translate(26,24);draw(c)})
  yield* giveBit('--c-',drawings());listen()
}
// main.mjs writes a word into an element only when it changes. That is the moment to pick the sign of a button, to copy a comic word
// for its second layer of paint, to draw the keys of a hint as keys and to make a new number of the score jump.
function listen(){
  const names=new Map()
  const sign=el=>{const id=lang();if(names.at!==id){names.clear();names.at=id;for(const k in SIGN)names.set(t(k),SIGN[k])}const s=names.get(el.textContent.trim())||'';if(el.dataset.sign!==s)el.dataset.sign=s}
  const word=el=>{if(el.dataset.word!==el.textContent)el.dataset.word=el.textContent}
  // "S  Volley  •  Q  Header": what stands before the last word of a piece is a key. The text stays letter for letter the same,
  // and in the painted look it is one piece.
  const caps=el=>{
    const text=el.textContent,cut=!!el.querySelector('.cap');if(cut===chuti()||!cut&&!text.includes('  '))return
    if(cut){el.textContent=text;return}
    el.replaceChildren(...text.split('  •  ').flatMap((piece,i)=>{
      const part=piece.split('  '),out=i?['  •  ']:[],k=part.length-2;part.forEach((s,j)=>{if(j)out.push('  ');if(j===k){const c=document.createElement('span');c.className='cap';c.textContent=s;out.push(c)}else out.push(s)})
      return out
    }))
  }
  const jump=el=>{if(chuti()&&el.textContent!=='0'&&el.textContent!=='০'&&!matchMedia('(prefers-reduced-motion:reduce)').matches)el.animate([{scale:1},{scale:1.7,color:K.yellow,backgroundColor:K.yellow,offset:.25},{scale:1.4,backgroundColor:K.yellow,offset:.7},{scale:1}],{duration:900,easing:'ease-out'})}
  const watch=(el,f,first=true)=>{if(first)f(el);new MutationObserver(()=>f(el)).observe(el,{childList:true,characterData:true,subtree:true})}
  for(const el of document.querySelectorAll('#mobile [data-key]'))watch(el,sign)
  for(const id of ['perfect','announce'])watch($(id),word)
  for(const id of ['airHint','keeperHint'])watch($(id),caps)
  new MutationObserver(()=>{caps($('airHint'));caps($('keeperHint'))}).observe(document.body,{attributes:true,attributeFilter:['class']})
  for(const id of ['our','their'])watch($(id),jump,false)
}
let whole=1,last=-1
/** The alarm clock beside the time: how much of the match is left, and the last ten seconds in red. */
export function tellTime(time){
  const s=Math.ceil(time);if(s===last)return
  if(s>last||last-s>3)whole=Math.max(1,s)
  last=s;$('clock').style.setProperty('--f',(s/whole).toFixed(3));$('clock').classList.toggle('late',s<=10)
}
