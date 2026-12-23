// Cuts the short moments the game plays out of the full recordings, into assets/sounds/. MP3 frames are copied as
// they are, so nothing is encoded twice. The recordings are the MP3 previews of the Freesound pages listed in
// assets/sounds/CREDITS.md, saved as <number>.mp3 in one folder:  node sound-cut.mjs path/to/that/folder
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
// name: [recording, start, length] in seconds. The names are what AudioFX in menu.mjs plays; a number means another take.
const CUTS={
  kick1:[515908,20.54,.2],kick2:[515908,19.01,.2],kick3:[515908,27.4,.2],kick4:[515908,22.12,.2],
  hard1:[813402,.58,.4],hard2:[555042,.08,.25],
  pass1:[515908,8.1,.2],pass2:[515908,11.01,.2],pass3:[261267,.06,.2],
  touch1:[788268,15.73,.16],touch2:[788268,8.72,.16],touch3:[788268,34.76,.16],
  bounce1:[154786,18.31,.2],bounce2:[154786,7.18,.2],bounce3:[154786,3.29,.2],
  wall:[543167,.89,.4],net:[655323,2.56,.45],post:[386888,.12,.4],whistle:[218318,.07,1],
  goal:[829455,.2,5],miss:[829456,109.75,2.6],react:[829456,187.6,2],murmur:[829456,152,5.5],
  cheer:[863035,.5,2.4],dhol:[172446,4.95,2.6]
}
const RATE=[[11025,12000,8000],,[22050,24000,16000],[44100,48000,32000]],BITS=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
function frames(b){
  let i=b.toString('latin1',0,3)==='ID3'?10+((b[6]&127)<<21|(b[7]&127)<<14|(b[8]&127)<<7|b[9]&127):0;const list=[];let rate=0
  while(i+4<b.length){
    if(b[i]!==255||(b[i+1]&224)!==224){i++;continue}
    rate=RATE[b[i+1]>>3&3][b[i+2]>>2&3];const size=Math.floor(144000*BITS[b[i+2]>>4]/rate)+(b[i+2]>>1&1)
    if(!size||i+size>b.length)break
    if(!/Xing|Info/.test(b.toString('latin1',i,i+48)))list.push(b.subarray(i,i+size))
    i+=size
  }
  return {list,dt:1152/rate}
}
const from=process.argv[2];if(!from)throw Error('Which folder holds the recordings?')
const out=fileURLToPath(new URL('assets/sounds/',import.meta.url));fs.mkdirSync(out,{recursive:true});let total=0
for(const [name,[id,start,length]] of Object.entries(CUTS)){
  const {list,dt}=frames(fs.readFileSync(from+'/'+id+'.mp3'))
  // Three frames of run-up: a frame may lean on data in the ones before it. The game skips them.
  const a=Math.max(0,Math.floor(start/dt)-2),cut=Buffer.concat(list.slice(a,Math.ceil((start+length)/dt)+2))
  fs.writeFileSync(out+name+'.mp3',cut);total+=cut.length
}
console.log(Object.keys(CUTS).length+' sounds, '+Math.round(total/1024)+' KB')
