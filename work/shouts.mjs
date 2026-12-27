// What the players shout, in Bangla, for the bubble over whoever says it. Nothing is spoken.
const lines={
  pass:['পাস দে!','দে দে, পাস দে!'],
  here:['এইদিকে!','এইদিকে দে!'],
  shoot:['শুট কর!','মার! মার!'],
  miss:['বোকাচোদা!'],
  clean:['ধুর! কী মারলি!','ইশ!'],
  saved:['ইশ! ধরে ফেলল!'],
  parried:['ইশ! ঠেকিয়ে দিল!'],
  keeper:['সাবাশ!','দারুণ সেভ!'],
  // In the celebrations: celebrate.mjs says when.
  goal:['গোওওল!','দিছি রে!','জিতছি!','হুররে!'],
  snake:['নাগিন! নাগিন!','ফোঁস!'],
  kite:['ভোকাট্টা!','কাইট্যা দিছি!'],
  six:['ছক্কাআ!','ছয়!'],
  heave:['হেঁইয়ো!','আরো জোরে, হেঁইয়ো!'],
  bell:['ক্রিং ক্রিং!','সাইড! সাইড!'],
  hear:['কই? শুনি না!','জোরে কও!'],
  photo:['চিইইজ!','সবাই তাকাও!']
}
/** One of the lines for an occasion, or '' for none. mode: 0 off, 1 clean, 2 street (with the jeer for a miss). */
export function line(key,mode){
  const list=mode?lines[key==='miss'&&mode<2?'clean':key]:null
  return list?list[Math.floor(Math.random()*list.length)]:''
}
