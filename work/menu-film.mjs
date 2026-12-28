// The film that opens the title page: one round of the scene behind the menu (menu-scene.mjs), recorded with "node film.mjs menu". It plays
// from the first moment on, long before the game itself has arrived and a pitch can be built.
// There are eight of it: in both looks, by day and by night, for wide and for upright windows. A visitor loads only the one that fits.
//
// first.mjs, which comes with the first lines of the page, starts it. menu-scene.mjs says what follows it and writes the words on it.
import {clamp,lerp} from './engine/core/math.mjs'

/** Until a player chooses, the game follows his clock: night from six in the evening to five in the morning. time: 0 day, 1 night.
 *  Automatic tests start by day. */
export function darkAt(time){
  if(time===0||time===1)return time===1
  const h=new Date().getHours();return !navigator.webdriver&&(h>=18||h<5)
}
/** The name of the film that fits. The Workbench is painted in both looks. */
export const title=({look,pitch,night})=>['menu',pitch===3?'painted':look,night?'night':'day',matchMedia('(max-aspect-ratio:1/1)').matches?'tall':'wide'].join('-')

// The films lie beside the page. A page opened from a folder of the project finds them among the pictures.
const SHELVES=location.protocol==='file:'?['','assets/app/','../work/assets/app/']:['']
export class Film{
  /** el: the video of the page. */
  constructor(el){
    Object.assign(this,{el,name:'',on:false,ready:null,take:0,s:1,x:0,y:0,seen:0});const look=(_,f)=>{this.seen=f.mediaTime;el.requestVideoFrameCallback(look)};el.requestVideoFrameCallback?.(look)
  }
  get look(){return this.name.split('-')[1]}
  get shape(){return this.name.split('-')[3]}
  /** Where it is, in seconds. */
  get time(){return this.el.currentTime}
  /** The number of the picture that is to be seen, thirty of them a second. On a busy device it can be behind the time. */
  get shown(){return Math.floor((this.el.requestVideoFrameCallback?this.seen:this.time)*30+.01)}
  get over(){return this.el.ended}
  /** Begins the film of this name, at seconds from its start. ready tells whether there is something to see: false when the film
   *  is not there or the browser does not let it play by itself, as an iPhone that saves its battery does. */
  roll(name,at=0,loop=false){
    const {el}=this,same=name===this.name&&this.on,take=++this.take,left=[...SHELVES];this.name=name;this.on=false;el.hidden=false;el.loop=loop
    return this.ready=new Promise(done=>{
      const end=ok=>{if(take!==this.take)return done(false);if(ok)this.on=true;else this.drop();done(ok)}
      const go=()=>{el.currentTime=this.seen=at;el.play().catch(e=>{if(e.name==='NotAllowedError')end(false)})}
      const next=()=>{if(take!==this.take||!left.length)return end(false);el.src=left.shift()+name+'.mp4';go()}
      el.onerror=next;el.onplaying=()=>end(true);if(same)go();else next()
    })
  }
  /** It stands still while nobody looks at it. */
  hold(still){const {el}=this;if(still)el.pause();else if(el.paused)el.play().catch(()=>{})}
  /** Takes it away. A match needs the memory, above all on a phone. */
  drop(){
    if(!this.name)return
    const {el}=this;this.take++;this.name='';this.on=false;el.hidden=true;el.onerror=el.onplaying=null;el.pause();el.removeAttribute('src');el.load()
  }
  /** Fills a place of W by H pixels, and moves the picture so that its story lies where the page has room for it. here: that room, in pixels.
   *  there: the room it was recorded for, in parts of the picture. by: 0 lays the upper edges of the two on each other, 1 the lower ones. */
  aim([W,H],here,there,by){
    const {el}=this,w=el.videoWidth,h=el.videoHeight,s=this.s=Math.max(W/w,H/h),lay=(k,i,all,own)=>clamp(lerp(here[i],here[i+2],k)-s*own*lerp(there[i],there[i+2],k),all-s*own,0)
    this.x=lay(.5,0,W,w);this.y=lay(by,1,H,h);const to=this.x.toFixed(1)+'px '+this.y.toFixed(1)+'px';if(to!==this.to)el.style.objectPosition=this.to=to
  }
  /** Where the word of this moment belongs, in pixels. xy: its place in every picture, in thousandths of the width and the height. */
  spot(xy){
    const {el,s}=this,i=2*Math.min(this.shown,xy.length/2-1);return [this.x+xy[i]/1000*s*el.videoWidth,this.y+xy[i+1]/1000*s*el.videoHeight]
  }
}
