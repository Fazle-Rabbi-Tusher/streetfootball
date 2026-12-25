// Long work in small pieces. A pitch takes a second or two to build, and nobody who presses a button should have to wait for it.
// A job is a function. One that takes longer than a moment is a generator (function*) and says `yield` wherever it may be interrupted.
// What it makes is the same either way: atOnce goes through it without a pause, inPieces lets the page answer in between.
const goesOn=v=>typeof v?.next==='function'
/** Does a job in one go and returns what it returns. */
export function atOnce(job){
  let v=job();if(!goesOn(v))return v
  const run=v;do v=run.next();while(!v.done)
  return v.value
}
/** A job made of jobs, one after the other. It yields how far it is, 0 to 1. */
export function* inARow(jobs){
  let i=0
  for(const job of jobs){const run=job();if(goesOn(run))for(const k of run)yield (i+(typeof k==='number'?k:0))/jobs.length;yield ++i/jobs.length}
}
/** A moment for the page. In a window nobody sees there is nobody to answer, and a clock there runs slowly. */
export const breath=(ms=0)=>document.hidden?Promise.resolve():new Promise(go=>setTimeout(go,ms))
/** Does a job and rests whenever `slice` milliseconds of work are over. rest(): gives a promise. say(k): how far it is, if the job yields that.
 *  A job that has been begun is always finished. */
export async function inPieces(job,{rest=breath,say,slice=12}={}){
  const run=job();if(!goesOn(run))return run
  for(let clock=performance.now();;){
    const {done,value}=run.next();if(done)return value
    if(performance.now()-clock<slice)continue
    if(typeof value==='number')say?.(value)
    await rest();clock=performance.now()
  }
}
