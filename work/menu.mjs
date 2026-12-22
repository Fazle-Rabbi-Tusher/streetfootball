export function lettering(bangla=false){
  const c=document.querySelector('#logo').getContext('2d')
  let seed=371
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  c.clearRect(0,0,1260,885)
  c.save();c.translate(12,98);c.transform(1,-.069,-.129,1,0,0)
  function word(s,x,y,w,h,color){
    c.save();c.font='400 380px Anton'
    const b=c.measureText(s)
    c.translate(x,y);c.scale(w/b.width,h/b.actualBoundingBoxAscent)
    c.fillStyle=color;c.fillText(s,0,0);c.restore()
  }
  // Bangla has marks above and below the line, so it is fitted by the whole height of its ink. The font
  // is lighter than the English poster face; an outline in the same color brings it to the same weight.
  function banglaWord(s,x,top,w,h,color){
    c.save();c.font='700 300px Hind';c.lineJoin='round';c.lineWidth=13
    const b=c.measureText(s),o=6.5,wide=b.actualBoundingBoxLeft+b.actualBoundingBoxRight+2*o,high=b.actualBoundingBoxAscent+b.actualBoundingBoxDescent+2*o
    c.translate(x,top);c.scale(w/wide,h/high)
    c.translate(b.actualBoundingBoxLeft+o,b.actualBoundingBoxAscent+o)
    c.fillStyle=c.strokeStyle=color;c.fillText(s,0,0);c.strokeText(s,0,0);c.restore()
  }
  if(bangla){
    banglaWord('গলি',71,-14,560,318,'#fff2d3')
    banglaWord('ফুটবল',78,322,1150,330,'#ffcb29')
  }else{
    word('GOLI',71,310,811,318,'#fff2d3')
    word('FOOTBALL',78,640,1197,295,'#ffcb29')
  }
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<18800;i++){
    const x=rand()*1250,y=rand()*660,r=rand()**4*3+.33
    c.globalAlpha=rand()*.81
    c.fillRect(x,y,r,r*(rand()+.3))
    if(i%17===0){
      c.lineWidth=rand()*3;c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*25,y-rand()*9);c.stroke()
    }
  }
  c.globalCompositeOperation='source-over'
  c.globalAlpha=1
  c.fillStyle='#fa3826';c.strokeStyle='#fa3826'
  c.beginPath();c.moveTo(68,705);c.quadraticCurveTo(546,618,1258,699);c.quadraticCurveTo(601,674,92,750);c.fill()
  for(let i=0;i<140;i++){
    const x=rand()*105+45,y=rand()*57+696
    c.lineWidth=rand()*4;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(562,626+rand()*46,1030+rand()*222,687+rand()*18);c.stroke()
  }
  for(let i=0;i<140;i++)c.fillRect(rand()*179+25,rand()*62+692,rand()*10,rand()*6)
  c.restore()
}
export class AudioFX{
  constructor(){this.on=true}
  init(){
    if(!this.on||!window.AudioContext)return
    if(!this.ctx){
      const a=this.ctx=new AudioContext()
      this.master=a.createGain();this.master.gain.value=.21;this.master.connect(a.destination)
      const buf=this.noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate)
      const arr=buf.getChannelData(0)
      for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }
  tone(freq,end,length,amp=.4,offset=0,type='sine'){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime+offset,n=a.createOscillator(),v=a.createGain()
    n.type=type;n.frequency.setValueAtTime(freq,t);n.frequency.exponentialRampToValueAtTime(end,t+length)
    v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(amp,t+.012);v.gain.exponentialRampToValueAtTime(.001,t+length)
    n.connect(v);v.connect(this.master);n.start(t);n.stop(t+length+.02)
  }
  hiss(seconds,freq,amp){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime,n=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain()
    n.buffer=this.noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.66
    n.connect(f);f.connect(v);v.connect(this.master)
    v.gain.setValueAtTime(.002,t);v.gain.linearRampToValueAtTime(amp,t+seconds*.1);v.gain.exponentialRampToValueAtTime(.001,t+seconds)
    n.start();n.stop(t+seconds)
  }
  play(e){
    if(!this.on||!this.ctx)return
    if(e==='post'){
      this.tone(794,569,.43,.31);this.tone(1376,1260,.35,.22);this.hiss(.11,1810,.38)
    }
    if(e==='net')this.hiss(.46,2870,.41)
    if(e==='volley'){this.tone(226,44,.23,1.95);this.hiss(.17,1050,.98)}
    if(e==='bounce'||e==='tap')this.tone(118,61,.099,.24)
    if(e==='lob'||e==='flick'){this.tone(146,73,.12,.75);this.hiss(.17,1390,.3)}
    if(e==='block')this.tone(179,63,.22,.77)
    if(e==='tick')this.tone(560,745,.107,.17)
    if(['shot','pass','take','wall','touch'].includes(e)){
      const force=e==='shot'?1.8:e==='touch'?.43:1
      this.tone(174,49,.16,.9*force);this.hiss(.111,731,.46*force)
    }
    // On top of the sound of the kick: a deep thump and a short bright ring.
    if(e==='perfect'){this.tone(112,34,.3,2.1);this.hiss(.09,2300,.7);this.tone(988,1480,.24,.2,.03,'triangle')}
    if(e==='lunge'||e==='skill')this.hiss(.245,1754,.13)
    if(e==='slide')this.hiss(.5,900,.2)
    if(e==='ready'||e==='end'){
      this.tone(2020,1713,.39,.19);this.tone(2170,1855,.34,.134)
      if(e==='end')this.tone(2245,1610,.62,.18,.44)
    }
    // A short whistle and a cheer from the street.
    if(e==='celebrate'){this.tone(1500,2350,.22,.12);this.tone(2350,1700,.3,.12,.24);this.hiss(1.5,1050,.5)}
    if(e==='goal'){
      this.hiss(2.22,666,.85);this.hiss(1.8,1423,.43)
      for(let i=0;i<3;i++)this.tone([294,370,440][i],[296,372,443][i],.63,.29,i*.105,'triangle')
    }
  }
}
