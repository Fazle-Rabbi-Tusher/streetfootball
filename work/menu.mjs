import {C,dice,sticker,flower,leaf,peacock,grain} from './ink.mjs'
/** The name of the game: letters cut out of paper on a crooked line, and a rickshaw peacock beside them. */
export function lettering(bangla=false){
  const c=document.querySelector('#logo').getContext('2d'),r=dice(371);c.clearRect(0,0,1260,885)
  // A word fitted into a place by its own ink.
  const word=(text,size,fill,x,y,w,h,turn)=>{const s=sticker(text,size,fill,{bn:bangla,seed:9}),k=Math.min(w/s.width,h/s.height);c.save();c.translate(x+w/2,y+h/2);c.rotate(turn);c.drawImage(s,-s.width*k/2,-s.height*k/2,s.width*k,s.height*k);c.restore()}
  // A swash of crayon runs under the words.
  c.lineCap='round';for(let i=0;i<26;i++){const y=752+r()*44;c.strokeStyle=i%5?C.red:'#ff7a3c';c.globalAlpha=.55+r()*.4;c.lineWidth=5+r()*8;c.beginPath();c.moveTo(70+r()*60,y+18);c.quadraticCurveTo(620,y-54+r()*20,1110+r()*110,y-14);c.stroke()}c.globalAlpha=1
  peacock(c,1000,322,262,-1)
  for(const [x,y,a,l] of [[1130,322,-.5,82],[1130,330,.4,74],[872,330,-2.6,80],[868,342,2.7,66]])leaf(c,x,y,l,a)
  flower(c,1128,322,46,C.pink,C.sun,7,.2);flower(c,876,336,40,C.red,C.sun,7);flower(c,1072,352,28,C.sun,C.red,6,.4)
  if(bangla){word('গলি',300,'#fff3d6',10,-14,800,470,-.06);word('ফুটবল',300,C.sun,10,330,1240,520,-.035)}
  else{word('GOLI',300,'#fff3d6',20,0,830,446,-.06);word('FOOTBALL',300,C.sun,4,356,1250,440,-.035)}
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=c.createPattern(grain(),'repeat');c.fillRect(0,0,1260,885);c.restore()
}
// The sounds of the match: short public-domain recordings (assets/sounds/), with a little synthesized weight under the
// kicks. Until the recordings are ready, or if a device cannot read them, every sound is made from noise and tones.
export class AudioFX{
  constructor(clips={}){this.on=true;this.last={};this.loud=.3;this.clips=clips;this.takes={};this.raw={};this.work=this.unpack();this.timer=0}
  // What takes time and can be done before anybody has touched the page, piece by piece: noise, applause and the recordings as plain bytes.
  *unpack(){
    const rate=48000,arr=this.hush=new Float32Array(rate*3);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
    yield
    // People clapping, mixed once here, so that a goal does not have to start fifty little sounds in one frame.
    const out=this.hands=new Float32Array(rate*3),len=rate*.03|0
    for(let i=0;i<70;i++){
      const at=Math.random()*(out.length-len)|0,amp=.35+.65*Math.random(),soft=.25+.4*Math.random();let low=0,deep=0
      for(let n=0;n<len;n++){low+=(arr[at+n]-low)*soft;deep+=(low-deep)*.09;out[at+n]+=(low-deep)*amp*Math.exp(-n/len*6)}
      if(i%10===9)yield
    }
    for(const [name,data] of Object.entries(this.clips)){const s=atob(data),b=this.raw[name]=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);yield}
  }
  /** Does that work while the page has nothing else to do. */
  prepare(){
    const later=window.requestIdleCallback?go=>requestIdleCallback(go,{timeout:4000}):go=>setTimeout(go,60)
    const go=()=>{const end=performance.now()+4;while(performance.now()<end)if(this.work.next().done)return;later(go)};later(go)
  }
  /** Somebody has pressed something, so there may be sound. The first time the browser needs a tenth of a second for that and does nothing else
   *  meanwhile. It gets it after the button has answered. lifted: a finger has left the screen. Only that counts as a press on a phone, and only
   *  a clock that was set by it may start the sound there. */
  wake(lifted=false){
    if(!this.on)return
    if(this.ctx){if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});return}
    if(lifted){clearTimeout(this.timer);this.timer=0}else if(navigator.userActivation?.hasBeenActive===false)return
    this.timer||=setTimeout(()=>{this.timer=0;this.init()},150)
  }
  // Decodes the recordings in the background. Takes of the same sound are kept together: kick1, kick2 and so on.
  async load(){
    const a=this.ctx
    await Promise.all(Object.entries(this.raw).map(async ([name,bytes])=>{
      try{
        let buffer=await a.decodeAudioData(bytes.buffer),peak=0,at=.06
        const d=buffer.getChannelData(0);for(let i=0;i<d.length;i++)peak=Math.max(peak,Math.abs(d[i]))
        const key=name.replace(/\d+$/,'')
        // A hit starts exactly where it is heard, whatever silence the device's decoder leaves in front of it.
        if(buffer.duration<.75){let i=0;while(Math.abs(d[i])<peak*.14)i++;at=Math.max(0,i/buffer.sampleRate-.003)}
        if(key==='murmur')buffer=this.loop(buffer,at)
        ;(this.takes[key]??=[]).push({buffer,at,peak:peak||1})
      }catch{/* This one stays synthesized. */}
    }))
  }
  // Joins the end of a recording to its beginning, so that it can go round without a seam.
  loop(b,at){
    const rate=b.sampleRate,skip=at*rate|0,over=rate*.8|0,n=b.length-2*skip-over,out=this.ctx.createBuffer(1,n,rate),d=b.getChannelData(0),o=out.getChannelData(0)
    for(let i=0;i<n;i++){const k=Math.min(1,i/over);o[i]=d[skip+i]*Math.sqrt(k)+(k<1?d[skip+n+i]*Math.sqrt(1-k):0)}
    return out
  }
  // Plays a recording, a different take each time. False when there is none.
  take(name,amp,{offset=0,rate=1,vary=.05,length=9,rise=0,tail=.05,from=0}={}){
    const list=this.takes[name];if(!list)return false
    let i=Math.floor(Math.random()*list.length);if(list.length>1&&i===this.last['take '+name])i=(i+1)%list.length
    this.last['take '+name]=i
    const {buffer,at,peak}=list[i],a=this.ctx,t=a.currentTime+offset,n=a.createBufferSource(),v=a.createGain(),speed=rate*(1-vary+Math.random()*vary*2)
    const end=Math.min(length,(buffer.duration-at-from)/speed),g=amp/peak
    n.buffer=buffer;n.playbackRate.value=speed;n.connect(v);v.connect(this.out)
    v.gain.setValueAtTime(rise?.0001:g,t);if(rise)v.gain.linearRampToValueAtTime(g,t+rise)
    v.gain.setValueAtTime(g,t+Math.max(rise,end-tail));v.gain.linearRampToValueAtTime(0,t+end)
    n.start(t,at+from);n.stop(t+end+.02);return true
  }
  init(ctx=null){
    if(!this.on||!ctx&&!window.AudioContext)return
    if(!this.ctx){
      const a=this.ctx=ctx||new AudioContext()
      this.master=a.createGain();this.master.gain.value=this.loud
      // Everything on the pitch goes through this filter, which closes in slow motion. The sounds of a duel go past it.
      this.world=a.createGain();this.dull=a.createBiquadFilter();this.dull.type='lowpass';this.dull.frequency.value=2e4;this.world.connect(this.dull);this.dull.connect(this.master);this.out=this.world
      // Holds the loudest moments together, so a goal never crackles.
      const c=a.createWaveShaper(),n=1025;c.curve=Float32Array.from({length:n},(_,i)=>{const x=i/(n-1)*2-1,v=Math.abs(x);return Math.sign(x)*(v<.5?v:.5+.4*Math.tanh((v-.5)/.4))})
      this.master.connect(c);c.connect(a.destination)
      for(;!this.work.next().done;);
      const buffer=arr=>{const b=a.createBuffer(1,arr.length,a.sampleRate);b.copyToChannel(arr,0);return b}
      this.noise=buffer(this.hush);this.applause=buffer(this.hands);this.hush=this.hands=null
      this.ready=this.load().then(()=>{this.raw={}})
    }
    if(this.ctx.state==='suspended'&&!ctx)this.ctx.resume().catch(()=>{})
  }
  tone(freq,end,length,amp=.4,offset=0,type='sine'){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime+offset,n=a.createOscillator(),v=a.createGain()
    n.type=type;n.frequency.setValueAtTime(freq,t);n.frequency.exponentialRampToValueAtTime(end,t+length)
    v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(amp,t+Math.min(.012,length*.1));v.gain.exponentialRampToValueAtTime(.001,t+length)
    n.connect(v);v.connect(this.out);n.start(t);n.stop(t+length+.02)
  }
  // Filtered noise. "rise" is how long it takes to swell, and "to" is where the filter slides.
  hiss(seconds,freq,amp,offset=0,{type='bandpass',q=.66,rise=seconds*.1,to=freq}={}){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime+offset,n=a.createBufferSource(),f=a.createBiquadFilter(),v=a.createGain()
    n.buffer=this.noise;n.loop=true;f.type=type;f.Q.value=q
    f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(to,t+seconds)
    n.connect(f);f.connect(v);v.connect(this.out)
    v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(amp,t+rise);v.gain.exponentialRampToValueAtTime(.001,t+seconds)
    n.start(t,Math.random()*2.5);n.stop(t+seconds+.02)
  }
  // A boot on the ball: the click of the leather, the slap, and the air inside giving way. No two are quite the same.
  kick(force,offset=0){
    const v=.94+Math.random()*.12,f=Math.max(.15,Math.min(1.3,force))
    this.hiss(.014,3600,.5+.9*f,offset,{type:'highpass',rise:.001})
    this.hiss(.05+.03*f,(900+700*f)*v,.5+1.1*f,offset,{q:.8,rise:.002,to:420})
    this.tone((205+45*f)*v,48,.09+.09*f,.65+1.5*f,offset)
    this.tone(410*v,150,.045,.3+.4*f,offset,'triangle')
  }
  // People on the touchline: many voices on one vowel, sliding from one pitch to another.
  voices(from,to,seconds,amp,offset=0,open=1){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime+offset,out=a.createGain()
    out.gain.setValueAtTime(.001,t);out.gain.linearRampToValueAtTime(amp,t+seconds*.22);out.gain.setValueAtTime(amp,t+seconds*.45);out.gain.exponentialRampToValueAtTime(.001,t+seconds)
    for(const [f,g,q] of open?[[720,1,5],[1150,.6,7],[2600,.14,6]]:[[430,1,5],[820,.5,7],[2400,.07,6]]){
      const b=a.createBiquadFilter(),v=a.createGain();b.type='bandpass';b.frequency.value=f;b.Q.value=q;v.gain.value=g;b.connect(v);v.connect(out)
      ;(out.parts??=[]).push(b)
    }
    for(let i=0;i<7;i++){
      const n=a.createOscillator(),k=(i%2?1:1.62)*(.86+Math.random()*.28),late=Math.random()*.09
      n.type='sawtooth';n.frequency.setValueAtTime(from*k,t+late);n.frequency.linearRampToValueAtTime(to*k,t+seconds)
      const v=a.createGain();v.gain.value=.16;n.connect(v);for(const b of out.parts)v.connect(b)
      n.start(t+late);n.stop(t+seconds+.02)
    }
    out.connect(this.out)
  }
  claps(seconds,amp,offset=0){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime+offset,n=a.createBufferSource(),v=a.createGain()
    n.buffer=this.applause;n.loop=true;n.connect(v);v.connect(this.out)
    v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(amp,t+.12);v.gain.setValueAtTime(amp,t+seconds*.55);v.gain.exponentialRampToValueAtTime(.001,t+seconds)
    n.start(t,Math.random()*2.5);n.stop(t+seconds+.02)
  }
  // The two sides of a dhol: the deep one and the sharp one.
  dhol(offset,deep,amp){
    if(deep){this.tone(128,62,.26,amp*1.5,offset);this.hiss(.03,500,amp*.6,offset,{rise:.001})}
    else{this.tone(430,330,.07,amp*.5,offset,'triangle');this.hiss(.035,2300,amp*.8,offset,{q:1.4,rise:.001})}
  }
  // The murmur of the crowd, from 0 (nobody) to 1 (a chance at goal). It fades by itself when it is no longer asked for,
  // so it stops with the match.
  crowd(level){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime
    const real=this.takes.murmur?.[0]
    // Until the recording is ready the murmur is filtered noise, which then makes way for it.
    if(real&&this.hum&&!this.hum.real){this.hum.gain.cancelScheduledValues(t);this.hum.gain.setTargetAtTime(0,t,.3);for(const n of this.hum.parts)n.stop(t+2);this.hum=null}
    if(!this.hum&&real){
      const v=this.hum=a.createGain(),n=a.createBufferSource();v.real=true;v.gain.value=0;n.buffer=real.buffer;n.loop=true;n.connect(v);v.connect(this.world);n.start(0,Math.random()*2)
    }
    if(!this.hum){
      const v=this.hum=a.createGain();v.gain.value=0;v.connect(this.world);v.parts=[]
      for(const [f,q,g,rate] of [[330,.9,1,.83],[680,1.1,.62,1],[1250,1.4,.2,1.13]]){
        const n=a.createBufferSource(),b=a.createBiquadFilter(),k=a.createGain(),w=a.createOscillator(),d=a.createGain()
        n.buffer=this.noise;n.loop=true;n.playbackRate.value=rate;b.type='bandpass';b.frequency.value=f;b.Q.value=q;k.gain.value=g
        // It breathes a little, each band at its own pace.
        w.frequency.value=.23*rate;d.gain.value=g*.3;w.connect(d);d.connect(k.gain);w.start()
        n.connect(b);b.connect(k);k.connect(v);n.start(0,Math.random()*2);v.parts.push(n,w)
      }
    }
    const g=this.hum.gain;g.cancelScheduledValues(t)
    g.setTargetAtTime(level<=0?0:this.hum.real?(.16+.5*level)/real.peak:.1+.34*level,t,.35);g.setTargetAtTime(0,t+.9,.25)
  }
  // The recorded version of a sound. False when it has none, and then it is synthesized.
  recorded(e,speed){
    const has=n=>this.takes[n]
    // The studio kicks are dry and short. Played a little lower for a harder strike, with a low thump under them, they have weight.
    const boot=(name,amp,rate,thump,offset=0)=>{this.take(name,amp,{rate,offset});this.tone(150+Math.random()*20,46,.08+.07*thump,thump*1.3,offset)}
    switch(e){
      case 'shot':{if(!has('kick'))return false;const f=Math.min(1,speed/28);boot(f>.72?'hard':'kick',.9+.9*f,1.05-.2*f,.25+.75*f);return true}
      // Struck out of the air: the leg through the air first, and people who see it coming.
      case 'volley':if(!has('hard'))return false;this.hiss(.2,700,.5,0,{to:2600});boot('hard',1.9,.86,1);this.take('react',.6,{offset:.05,rise:.1,length:1.6,tail:.7});return true
      case 'pass':return has('pass')?(boot('pass',.55+Math.min(.5,speed/30),1.05,.16),true):false
      case 'lob':if(!has('pass'))return false;boot('pass',.95,.9,.35);this.hiss(.24,900,.14,.03,{to:2200});return true
      case 'touch':return this.take('touch',.55)
      case 'tap':return this.take('touch',.3,{rate:1.08,vary:.1})
      case 'take':return this.take('pass',.6,{rate:.95})
      case 'head':if(!has('bounce'))return false;this.take('bounce',1.15,{rate:1.35});this.tone(330,165,.07,.45,0,'triangle');return true
      case 'bounce':return this.take('bounce',Math.min(.85,.3+speed/26),{rate:.95})
      case 'wall':return this.take('wall',1.1)
      case 'block':if(!has('bounce'))return false;this.take('bounce',1.1,{rate:.85});this.tone(160,58,.12,.5);return true
      case 'net':if(!has('net'))return false;this.take('net',1,{rate:.85,tail:.15});this.hiss(.34,3300,.3,0,{rise:.02,to:1500});return true
      // The goals are bamboo: the knock, and the rest of the frame rattling after it.
      case 'post':if(!has('post'))return false;this.take('post',1.5,{rate:.8,tail:.2});this.take('post',.25,{offset:.09,rate:1.05,tail:.2});this.take('miss',.75,{offset:.12,rise:.08,length:2,tail:.9});return true
      case 'miss':return this.take('miss',.8,{offset:.08,rise:.06,length:2.4,vary:.03,tail:1.2})
      case 'save':
        if(!has('react'))return false
        this.hiss(.05,1500,1.5,0,{rise:.001,to:700});this.tone(182,66,.13,1.1);this.take('react',.85,{offset:.08,rise:.12,vary:.03,tail:.9});return true
      case 'beaten':if(!has('react'))return false;this.hiss(.26,700,.4,0,{to:2800});this.take('react',.7,{offset:.05,rise:.12,length:1.5,tail:.8});return true
      case 'cheer':return this.take('cheer',1.05,{rise:.1,vary:.03,tail:1})
      case 'ooh':return this.take('react',.75,{rise:.06,length:1.9,vary:.03,tail:.9})
      case 'ready':return this.take('whistle',.75,{vary:.01,length:.55,tail:.12})
      case 'end':if(!has('whistle'))return false;for(const [t,l] of [[0,.24],[.34,.24],[.68,.95]])this.take('whistle',.75,{offset:t,length:l,vary:.005,tail:.08});return true
      case 'goal':
        if(!has('goal'))return false
        this.take('goal',1.35,{vary:.03,tail:2});this.take('cheer',.6,{offset:.4,rise:.2,tail:1});this.music(()=>this.take('dhol',.6,{offset:.55,vary:.02,rise:.05,tail:.8}));return true
    }
    return false
  }
  // "at" tells what is known about the moment: how fast the ball is now.
  play(e,at={}){
    if(!this.on||!this.ctx)return
    // The same sound twice in the same instant is only louder, not better.
    const now=this.ctx.currentTime;if(now-(this.last[e]??-1)<.03)return
    this.last[e]=now
    const speed=at.speed??10
    if(e==='shot'){
      // The big shot of a side on fire: thunder under the kick, and a flame that goes with the ball.
      if(at.hot){this.tone(86,27,.75,2.1);this.tone(172,54,.3,1,.01);this.hiss(1.15,420,1.05,0,{rise:.05,to:2300});this.hiss(.8,2600,.3,.05,{rise:.12,to:900})}
      e={head:'head',volley:'volley',bicycle:'volley'}[at.air]||e
    }
    if(this.recorded(e,speed))return
    if(e==='shot')this.kick(.45+speed/32)
    if(e==='pass')this.kick(.18+speed/60)
    if(e==='volley'){this.hiss(.2,700,.5,0,{to:2600});this.kick(1.3);this.voices(210,300,.8,1.3,.06)}
    // Somebody lands on his back or his chest.
    if(e==='fall'){this.hiss(.09,260,1.2,0,{type:'lowpass',rise:.004});this.tone(92,44,.14,.9);this.hiss(.2,900,.2,.02,{to:400})}
    if(e==='head'){this.tone(345,165,.075,1.15,0,'triangle');this.tone(150,82,.09,.8);this.hiss(.03,760,.75,0,{rise:.001})}
    if(e==='lob'){this.kick(.42);this.hiss(.24,900,.16,.03,{to:2200})}
    if(e==='touch'||e==='take')this.kick(e==='touch'?.16:.3)
    if(e==='tap'){this.tone(196,84,.06,.42);this.hiss(.022,950,.26,0,{rise:.001})}
    if(e==='bounce'){this.tone(236,104,.085,.55);this.tone(472,300,.05,.14,0,'triangle');this.hiss(.03,640,.25,0,{rise:.001})}
    // The goals are bamboo: a hollow knock, and the rest of the frame rattling after it.
    if(e==='post'){
      this.tone(436,405,.2,1.1,0,'triangle');this.tone(1012,950,.1,.42);this.hiss(.02,2100,1.1,0,{rise:.001})
      for(let i=1;i<4;i++)this.tone(560+70*i,520+70*i,.05,.3/i,.05+.055*i,'triangle')
      this.voices(300,180,.9,1.4,.08,0)
    }
    if(e==='wall'){this.tone(158,58,.13,1);this.hiss(.07,560,.8,0,{rise:.002});this.hiss(.16,2400,.16,.02)}
    if(e==='net'){this.hiss(.34,3300,.5,0,{rise:.02,to:1500});this.hiss(.22,5200,.24,.07,{type:'highpass'});this.tone(96,52,.16,.6)}
    if(e==='block'){this.tone(170,60,.15,1.1);this.hiss(.05,700,.9,0,{rise:.001})}
    // Gloves on the ball, then people clapping it.
    if(e==='save'){this.hiss(.05,1500,1.5,0,{rise:.001,to:700});this.tone(182,66,.13,1.2);this.voices(230,330,.75,1,.05);this.claps(1.2,.4,.2)}
    if(e==='dive'||e==='spread'){this.hiss(.22,480,.4,0,{to:1300});this.tone(86,46,.13,.7,.3);this.hiss(.16,420,.5,.3,{type:'lowpass',rise:.008})}
    if(e==='drop')this.tone(150,80,.08,.4)
    // Somebody slides over the ground: cloth and soles scrape along it.
    if(e==='slide'){this.tone(120,58,.1,.55);this.hiss(.75,1500,.5,0,{rise:.05,to:420});this.hiss(.6,3600,.16,.04,{rise:.1,to:1500})}
    if(e==='miss'){this.voices(330,170,1.15,1.7,.12,0);this.hiss(1,600,.22,.1,{rise:.25})}
    if(e==='tick')this.tone(560,745,.107,.17)
    // The sole brushing over the ball, twice, and the leg after it.
    if(e==='trick'){this.hiss(.11,1900,.36,.05,{to:900});this.hiss(.13,1300,.3,.2,{to:2400});this.hiss(.3,520,.4,.3,{rise:.14,to:1900})}
    // A side is on fire: the flame catches, and a dhol tells everybody.
    if(e==='josh'){this.hiss(.7,360,.9,0,{rise:.3,to:2700});this.tone(110,330,.5,.35,0,'triangle');for(const [i,deep] of [0,0,1].entries())this.dhol(.34+i*.12,deep,.9)}
    // A draw: the next goal wins.
    if(e==='golden'){this.whistle(0,.3);this.whistle(.42,.7);for(const [i,deep] of [1,0,0,1,0,1].entries())this.dhol(.7+i*.19,deep,.9);this.voices(240,370,1.2,1.4,.6)}
    if(e==='beaten'){this.hiss(.26,700,.45,0,{to:2800});this.voices(240,370,.85,1.5,.05);this.claps(.9,.35,.25)}
    if(e==='ready'||e==='end')for(const [at,len] of e==='end'?[[0,.2],[.3,.2],[.6,.75]]:[[0,.42]])this.whistle(at,len)
    // Celebrations: an arm or a body through the air, feet that land, a bat on a tennis ball, an oar on dry ground, the bell of a rickshaw, a camera.
    if(e==='cheer'){this.voices(260,360,1.2,1.7);this.claps(1.7,.55)}
    if(e==='ooh')this.voices(240,350,1,1.4)
    if(e==='shout')this.voices(300,430,.55,1.5)
    if(e==='clap')this.claps(1.7,.55)
    if(e==='swing')this.hiss(.3,520,.62,0,{rise:.15,to:2100})
    if(e==='whoosh')this.hiss(.55,620,.42,0,{rise:.26,to:1500})
    if(e==='foot'){this.hiss(.1,340,1.3,0,{type:'lowpass',rise:.003});this.tone(98,46,.13,.95);this.hiss(.05,2300,.16,.004)}
    if(e==='bat'){this.tone(655,410,.06,1.25,0,'triangle');this.tone(245,120,.09,.9);this.hiss(.025,2500,1.1,0,{rise:.001});this.hiss(.5,900,.2,.05,{to:2600,rise:.05})}
    if(e==='oar'){this.hiss(.34,1150,.42,0,{rise:.07,to:380});this.tone(120,62,.12,.4)}
    if(e==='bell')for(const at of [0,.11,.34,.45])for(const [f,g] of [[2100,.42],[3150,.24]])this.tone(f,f*.998,.2,g,at)
    if(e==='snap')for(const [at,f,g] of [[0,3200,1.5],[.012,1500,.9],[.075,2600,1.1]])this.hiss(.024,f,g,at,{q:1.2,rise:.001})
    if(e==='goal'){
      this.hiss(2.6,620,.7,0,{rise:.18});this.hiss(2.2,1450,.36,0,{rise:.2})
      this.voices(250,390,1.7,2.1,.03);this.voices(330,440,1.5,1.4,.5);this.claps(2.7,.6,.2)
      for(const [i,deep] of [[0,1],[1,0],[1.5,0],[2,1],[3,0],[3.5,1],[4,1],[5,0],[5.5,0],[6,1],[7,0],[7.5,0],[8,1]])this.dhol(.25+i*.19,deep,.75)
    }
  }
  // ---- What somebody dances to. It has a way out of its own, because it stops when the dance does.
  music(f){
    this.quiet();if(!this.on||!this.ctx)return
    const v=this.band=this.ctx.createGain();v.connect(this.world);this.out=v;try{f()}finally{this.out=this.world}
  }
  quiet(){
    const v=this.band;if(!v)return
    this.band=null;v.gain.setTargetAtTime(0,this.ctx.currentTime,.05);setTimeout(()=>v.disconnect(),500)
  }
  /** Music for so many seconds, from second "from" of it: 'dance' is a dhol, 'been' the pipe of a snake charmer. */
  tune(name,from=0,length=8){
    if(name==='been')this.music(()=>{for(let at=-from;at<length;at+=3.62)if(at>-3.62)this.been(at,length)})
    // The recording twice, the second time on the beat of the first: .375 seconds from one to the next, see TACT in moves-joy.mjs. Its first stroke comes a little late.
    else this.music(()=>{
      if(this.takes.dhol){for(let at=-from-.04;at<length;at+=2.635)if(at>-2.635)this.take('dhol',.85,{offset:Math.max(0,at),from:Math.max(0,-at),length:Math.min(2.68-Math.max(0,-at),length-Math.max(0,at)),rise:.02,tail:.12,vary:0});return}
      for(let i=Math.ceil(from/.375);i*.375<from+length;i++){const at=i*.375-from;this.dhol(at,1,.8);this.dhol(at+.185,0,.6);if(i%2)this.dhol(at+.278,0,.4)}
    })
  }
  // One reed that slides from note to note, trembling, and a second one that hums under it. at: seconds from now, also before now.
  been(at,length){
    const a=this.ctx,t=a.currentTime+at,now=a.currentTime,end=Math.min(t+3.6,now+length),body=a.createBiquadFilter(),NOTES=[[0,440],[.34,466.2],[.5,440],[.66,392],[.82,440],[1.24,466.2],[1.4,523.3],[1.56,466.2],[1.72,440],[1.88,392],[2.04,370],[2.36,392],[2.52,440],[2.68,392],[2.84,370],[3,293.7]]
    body.type='bandpass';body.frequency.value=1350;body.Q.value=.9;body.connect(this.out);const from=Math.max(now,t)
    for(const [i,amp] of [[0,.8],[1,.3]]){
      const n=a.createOscillator(),v=a.createGain(),w=a.createGain(),shake=a.createOscillator(),depth=a.createGain(),beat=a.createOscillator(),k=a.createGain();n.type='sawtooth';n.frequency.setValueAtTime(i?146.8:440,from)
      if(!i)for(const [j,[s,f]] of NOTES.entries())if(j){const g=NOTES[j-1][1];if(t+s+.02<=now){n.frequency.setValueAtTime(f,from);continue}if(t+s-.035>now)n.frequency.setValueAtTime(g,t+s-.035);n.frequency.linearRampToValueAtTime(f,t+s+.02)}
      shake.frequency.value=6.2;depth.gain.value=i?0:5;shake.connect(depth);depth.connect(n.frequency)
      beat.frequency.value=i?9:12.4;k.gain.value=.12;beat.connect(k);k.connect(w.gain);w.gain.value=.88
      v.gain.setValueAtTime(.0001,from);v.gain.linearRampToValueAtTime(amp,from+.05);v.gain.setValueAtTime(amp,Math.max(from+.05,end-.35));v.gain.linearRampToValueAtTime(.0001,end)
      n.connect(w);w.connect(v);v.connect(body);for(const o of [n,shake,beat]){o.start(from);o.stop(end+.02)}
    }
    for(let i=0;i<7;i++)if(at+i*.48>=0&&at+i*.48<length)this.dhol(at+i*.48,i%2===0,.42)
  }
  // ---- Duels: the world as if under water, a heart beating, three notes that climb, 3, 2, 1, and a rush of air that is loudest at the perfect moment.
  muffle(on){
    if(!this.ctx)return
    const t=this.ctx.currentTime;this.dull.frequency.cancelScheduledValues(t);this.dull.frequency.setTargetAtTime(on?340:2e4,t,on?.05:.16);this.world.gain.setTargetAtTime(on?.6:1,t,.08)
  }
  // Runs f with its sounds sent past the filter. to: through this gain.
  near(f,to=this.master){if(!this.on||!this.ctx)return;this.out=to;try{f()}finally{this.out=this.world}}
  heart(seconds){for(let at=.05;at<seconds;at+=.5){this.tone(74,38,.17,1.5,at);this.tone(66,34,.2,1.05,at+.16)}}
  /** The picture changes in the middle of a scene. part: what it shows now (montage.mjs). */
  cut(part){
    this.near(()=>{
      if(part==='open'||part==='press')this.hiss(.16,520,.34,0,{rise:.05,to:1700})
      else if(part==='fly'||part==='land'){this.hiss(.3,900,.42,0,{rise:.1,to:3600});this.tone(210,520,.26,.1,0,'triangle')}
      else if(part==='glove'||part==='save'){this.tone(118,40,.42,1.25);this.hiss(.2,2600,.3,0,{rise:.03,to:500})}
      else if(part==='joy')this.hiss(.24,700,.26,0,{rise:.09,to:2400})
    })
  }
  /** The replay of a goal: 'on', 'hit' when its ball is struck, 'off'. */
  again(what){
    if(what==='hit'){this.tone(120,38,.3,.8);this.hiss(.05,900,.6,0,{rise:.002,to:300});this.hiss(.5,700,.3,.04,{rise:.12,to:2600})}
    else this.near(()=>{this.hiss(.34,380,.5,0,{rise:.09,to:2900});this.hiss(.2,3200,.16,.05,{rise:.05,to:900})})
  }
  /** A shot is struck in a scene, louder than anything else in it. power: 0 a poor one, 1 good, 2 perfect, 3 a super shot. */
  strike(power){
    this.near(()=>{
      const k=[.5,.75,1,1.25][power];if(!this.take('hard',1.7*k,{rate:.96-.06*power}))this.kick(.8+.25*power)
      this.tone(140,34,.2+.1*power,1.5*k);this.hiss(.02,4200,.9*k,0,{type:'highpass',rise:.001})
      if(power>1){this.tone(70,28,.7,1.5*k,.02);this.hiss(.55,360,.6*k,.03,{rise:.04,to:1700});this.hiss(.4,2600,.22*k,.02,{rise:.02,to:700})}
      if(power>2)this.hiss(1.1,420,.85,.04,{rise:.08,to:2500})
    })
  }
  /** seconds: how long there is nothing to do yet but wait. */
  duelStart(seconds){this.muffle(true);this.near(()=>this.heart(seconds))}
  /** seconds: from now to the perfect moment. marks: when the ball rolls over 3, 2 and 1, evenly before it. All of it stops with the press. */
  duelBar(seconds,marks){
    if(!this.on||!this.ctx)return
    const turn=this.turn=this.ctx.createGain();turn.connect(this.master)
    this.near(()=>{
      const l=Math.min(.95,seconds);this.heart(seconds);this.hiss(l+.06,260,.34,seconds-l,{q:1.1,rise:l,to:3400});this.tone(150,620,l,.1,seconds-l,'triangle')
      for(const [i,at] of marks.entries()){const f=[523,587,659][i+3-marks.length];this.hiss(.02,3100,.4,at,{q:2.2,rise:.001});this.tone(f,f,.13,.42,at,'triangle');this.tone(f*2,f*2,.09,.14,at)}
    },turn)
  }
  duelPress(grade){
    if(this.turn){const t=this.ctx.currentTime;this.turn.gain.setTargetAtTime(0,t,.02);this.turn=null}
    this.near(()=>{
      if(grade==='perfect')for(const [f,a,at] of [[1318,.62,0],[1976,.5,.045],[2637,.24,.09]])this.tone(f,f*.997,.62,a,at)
      else if(grade==='good'){this.tone(880,874,.3,.5);this.tone(1318,1310,.22,.2,.03)}
      else{this.tone(233,150,.16,.8,0,'triangle');this.hiss(.04,700,.5,0,{rise:.001})}
    })
  }
  /** ace: he won it with a perfect press, and not with a shot, which has a noise of its own. */
  duelDone(won,ace=false){
    this.muffle(false)
    this.near(()=>{
      this.tone(104,34,.34,1.9);this.hiss(.07,420,1.1,0,{type:'lowpass',rise:.002})
      if(won){for(const [at,deep] of [[.1,1],[.22,0],[.34,1]])this.dhol(at,deep,.6);if(!this.take('react',ace?.95:.6,{offset:.08,rise:.1,length:1.5,tail:.7}))this.voices(240,370,.8,1.1,.08)
        if(ace&&!this.take('cheer',.8,{offset:.45,rise:.15,tail:1}))this.claps(1.6,.5,.4)}
      else{this.tone(294,247,.2,.36,.08,'triangle');this.tone(220,147,.42,.4,.26,'triangle')}
    })
  }
  /** One note for each star of a skill move, higher every time, just as they come up (duel-hud.mjs). */
  stars(n){this.near(()=>{for(let i=0;i<n;i++){const f=[784,880,988,1175,1568][i],at=.12+i*.08;this.tone(f,f,.2,.3,at,'triangle');this.tone(f*2,f*2,.12,.1,at)}})}
  // The pea inside is what makes a whistle shake.
  whistle(offset,length){
    if(!this.on||!this.ctx)return
    const a=this.ctx,t=a.currentTime+offset,v=a.createGain(),pea=a.createOscillator(),d=a.createGain()
    pea.frequency.value=34;d.gain.value=70;pea.connect(d);pea.start(t);pea.stop(t+length+.05)
    v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(.2,t+.02);v.gain.setValueAtTime(.2,t+length*.8);v.gain.exponentialRampToValueAtTime(.001,t+length)
    for(const f of [2140,2290]){const n=a.createOscillator();n.frequency.value=f;d.connect(n.frequency);n.connect(v);n.start(t);n.stop(t+length+.02)}
    v.connect(this.out);this.hiss(length,2300,.1,offset,{rise:.02})
  }
}
