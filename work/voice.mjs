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
  constructor(clips={}){this.mode=2;this.on=true;this.clips=clips;this.playing=null}
  init(){try{window.speechSynthesis?.getVoices()}catch{}}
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
    if(synth.speaking||synth.pending){if(!urgent)return;synth.cancel()}
    const voices=synth.getVoices(),find=l=>voices.find(v=>v.lang.replace('_','-').toLowerCase().startsWith(l))
    const voice=find('bn')||find('hi'),u=new SpeechSynthesisUtterance(!voice?line[2]:voice.lang.toLowerCase().startsWith('bn')?line[0]:line[1])
    if(voice){u.voice=voice;u.lang=voice.lang}
    // Each player has a slightly different pitch.
    u.rate=1.12;u.pitch=urgent?1.15:.85+(who%5)*.09;u.volume=1
    synth.speak(u)
  }
  stop(){this.playing?.pause();try{window.speechSynthesis?.cancel()}catch{}}
}
