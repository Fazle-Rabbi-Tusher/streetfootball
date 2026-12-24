// What the players shout, in Bangla, for the bubble over whoever says it. Nothing is spoken.
const lines={
  pass:['পাস দে!','দে দে, পাস দে!'],
  here:['এইদিকে!','এইদিকে দে!'],
  shoot:['শুট কর!','মার! মার!'],
  miss:['বোকাচোদা!'],
  clean:['ধুর! কী মারলি!','ইশ!'],
  saved:['ইশ! ধরে ফেলল!'],
  keeper:['সাবাশ!','দারুণ সেভ!']
}
/** One of the lines for an occasion, or '' for none. mode: 0 off, 1 clean, 2 street (with the jeer for a miss). */
export function line(key,mode){
  const list=mode?lines[key==='miss'&&mode<2?'clean':key]:null
  return list?list[Math.floor(Math.random()*list.length)]:''
}
