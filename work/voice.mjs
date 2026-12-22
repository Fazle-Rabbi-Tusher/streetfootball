// Bangla street shouts. Each line is written three ways: in Bangla for a Bangla speech voice and the
// bubble on screen, in Devanagari for a Hindi voice (the nearest most devices have), and in Latin
// letters as a last resort. A recorded clip in assets/voice/ replaces the speech voice for its line:
// pass.mp3, here.mp3, shoot.mp3, goal.mp3, cheer.mp3, conceded.mp3, miss.mp3, clean.mp3, saved.mp3
// or keeper.mp3 (also .ogg, .m4a, .wav; add a number, as in pass2.mp3, for more than one take).
const lines={
  pass:[['পাস দে!','पास दे!','Paas de!'],['দে দে, পাস দে!','दे दे, पास दे!','De de, paas de!']],
  here:[['এইদিকে!','एइ दिके!','Ei dikey!'],['এইদিকে দে!','एइ दिके दे!','Ei dikey de!']],
  shoot:[['শুট কর!','शूट कोर!','Shoot kor!'],['মার! মার!','मार! मार!','Maar! Maar!']],
  goal:[['গোওওল!','गोओओल!','Goooal!']],
  cheer:[['কী গোল রে ভাই!','की गोल रे भाई!','Ki goal re bhai!'],['ফাটাফাটি!','फाटाफाटि!','Fataafaati!'],['সাবাশ!','शाबाश!','Shabaash!']],
  conceded:[['ধুর!','धुर!','Dhur!'],['গোল খাইলি!','गोल खाइली!','Goal khaili!']],
  miss:[['বোকাচোদা!','बोकाचोदा!','Bokachoda!']],
  clean:[['ধুর! কী মারলি!','धुर! की मारली!','Dhur! Ki maarli!'],['ইশ!','इश!','Ish!']],
  saved:[['ইশ! ধরে ফেলল!','इश! धोरे फेल्लो!','Ish! Dhore fello!']],
  keeper:[['সাবাশ!','शाबाश!','Shabaash!'],['দারুণ সেভ!','दारुण सेव!','Darun save!']]
}
const any=list=>list[Math.floor(Math.random()*list.length)]
export class Voice{
  // mode: 0 off, 1 clean, 2 street (with the jeer for a miss).
  constructor(clips={}){this.mode=2;this.on=true;this.clips=clips;this.playing=null;this.unlocked=false;this.busy=0;this.voices=[]}
  // Call this from a tap or a key press. Phones only let a page speak after it has spoken once
  // during a touch, so the first touches each say a silent, empty line until one gets through.
  // (Without this an iPhone drops every shout, because they all start from the match, not a touch.)
  init(){
    const synth=window.speechSynthesis
    if(!synth||!window.SpeechSynthesisUtterance)return
    try{
      this.load()
      if(!this.listening){this.listening=true;synth.addEventListener?.('voiceschanged',()=>this.load())}
      // One try per touch is enough. The engine's own "speaking" flag is not trusted here either.
      const now=performance.now()
      if(this.unlocked)return
      // A shout the phone has just refused is said again now, inside the touch. That also unlocks
      // the phones on which the silent line does not count.
      const w=this.waiting
      if(w&&now>w.at+150&&now<w.at+1500){
        this.waiting=null;this.tried=now+400
        const u=new SpeechSynthesisUtterance(w.text)
        Object.assign(u,{voice:w.voice,lang:w.lang,rate:w.rate,pitch:w.pitch,volume:1})
        u.onstart=()=>{this.unlocked=true}
        u.onend=u.onerror=()=>{if(this.keep===u)this.busy=0}
        this.busy=now+2600;this.keep=u;synth.cancel();synth.resume();synth.speak(u);return
      }
      if(now<this.busy&&!w||now<this.tried)return
      this.tried=now+400
      const u=new SpeechSynthesisUtterance('');u.volume=0
      u.onstart=u.onend=()=>{this.unlocked=true}
      this.keep=u;synth.resume();synth.speak(u)
    }catch{}
  }
  // Android fills in its list of voices some time after the page opens, so keep the latest list.
  load(){
    try{const v=window.speechSynthesis.getVoices();if(v?.length)this.voices=v}catch{}
  }
  // Speaks a line and returns its Bangla text for the bubble, or '' when voices are off.
  say(key,urgent=false,who=0){
    if(!this.mode)return ''
    if(key==='miss'&&this.mode<2)key='clean'
    const line=any(lines[key])
    // A device whose speech voice fails must never stop the match.
    if(this.on)try{this.sound(key,line,urgent,who)}catch{}
    return line[0]
  }
  sound(key,line,urgent,who){
    const takes=this.clips[key],synth=window.speechSynthesis
    if(takes?.length){
      if(this.playing&&!this.playing.ended&&!urgent)return
      this.playing?.pause()
      const a=this.playing=new Audio(any(takes));a.volume=.95;a.play().catch(()=>{});return
    }
    if(!synth||!window.SpeechSynthesisUtterance)return
    // Time the line ourselves: on phones the browser's own "speaking" flag can stay set for good
    // after the page has been in the background, which would silence every later shout.
    const now=performance.now(),talking=now<this.busy
    if(talking&&!urgent)return
    this.load()
    // Phones write languages as bn_BD as well as bn-BD.
    const find=l=>this.voices.find(v=>(v.lang||'').replace('_','-').toLowerCase().startsWith(l))
    const voice=find('bn')||find('hi'),bangla=voice&&voice.lang.toLowerCase().startsWith('bn')
    const u=new SpeechSynthesisUtterance(!voice?line[2]:bangla?line[0]:line[1])
    if(voice){u.voice=voice;u.lang=voice.lang.replace('_','-')}
    // Each player has a slightly different pitch.
    u.rate=1.12;u.pitch=urgent?1.15:.85+(who%5)*.09;u.volume=1
    this.busy=now+2600
    // Until a line is known to have been heard, remember the latest one for the next touch.
    if(!this.unlocked)this.waiting={at:now,text:u.text,voice:u.voice,lang:u.lang,rate:u.rate,pitch:u.pitch}
    u.onstart=()=>{this.unlocked=true;this.waiting=null}
    u.onend=u.onerror=()=>{if(this.keep===u)this.busy=0}
    // Hold on to the line until it has been spoken, or some browsers drop it half way.
    this.keep=u
    const speak=()=>{try{synth.resume();synth.speak(u)}catch{}}
    // A line that interrupts another has to wait a moment after the cancel, or an iPhone loses it.
    if(talking||synth.speaking||synth.pending){synth.cancel();setTimeout(speak,70)}else speak()
  }
  stop(){this.playing?.pause();this.busy=0;try{window.speechSynthesis?.cancel()}catch{}}
}
