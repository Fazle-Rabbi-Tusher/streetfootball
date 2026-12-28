// The two languages of the game. The code is written in English: t('Kick off') gives that text back in
// English, or its Bangla from the list below. {name} marks a place for a value; numbers put there are
// written in Bengali digits when the game is in Bangla.
import {whois} from './cast.mjs'
export const languages=[['en','English'],['bn','বাংলা']]
let now='en'
export const lang=()=>now
export const isLang=v=>languages.some(([l])=>l===v)
export function setLang(v){now=isLang(v)?v:'en'}
// Digits: ০১২৩৪৫৬৭৮৯ in Bangla, unchanged in English.
export const num=v=>now==='bn'?String(v).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]):String(v)
export function t(text,values){
  // 'Street#shout' reads "Street": the part after # only tells two uses of one English word apart.
  const s=now==='bn'&&bn[text]||text.replace(/#\w+$/,'')
  return values?s.replace(/\{(\w+)\}/g,(all,k)=>k in values?typeof values[k]==='number'?num(values[k]):values[k]:all):s
}
// Player names travel between two online players in Latin letters. Only what is shown changes.
export const who=name=>now==='bn'&&whois(name,true)?.bn||name

// The text written in the page itself. It is collected once, in English, and put back in either
// language. An element marked data-t is translated as a whole, because word order differs.
let still=null
export function dress(root=document.body){
  if(!still){
    still=[]
    for(const el of root.querySelectorAll('[data-t]')){const html=el.innerHTML.trim();still.push(()=>{el.innerHTML=t(html)})}
    const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
    while(walk.nextNode()){
      const node=walk.currentNode,all=node.data,text=all.trim()
      if(Object.hasOwn(bn,text)&&!node.parentElement.closest('[data-t],script,style'))still.push(()=>{node.data=all.replace(text,()=>t(text))})
    }
    for(const name of ['title','aria-label'])for(const el of root.querySelectorAll('['+name+']')){
      const text=el.getAttribute(name)
      if(Object.hasOwn(bn,text))still.push(()=>el.setAttribute(name,t(text)))
    }
  }
  for(const put of still)put()
}

const bn={
  // Title screen
  'Bangladesh':'বাংলাদেশ','Goli Football':'গলি ফুটবল',
  '{n} MIN':'{n} মিনিট','CPU or online':'কম্পিউটার বা অনলাইন','Players with the game open right now':'এখন যারা গেমটা খুলে রেখেছে',
  '{n} player online':'{n} জন অনলাইনে','{n} players online':'{n} জন অনলাইনে',
  '4 v 4':'৪ বনাম ৪',
  'Kick off':'খেলা শুরু','Online':'অনলাইন','Controls':'কন্ট্রোল','Install':'ইনস্টল',
  'Choose a pitch':'মাঠ বেছে নাও',
  'Sound':'সাউন্ড','Toggle sound':'সাউন্ড চালু বা বন্ধ','Mute sound':'সাউন্ড বন্ধ করো','Enable sound':'সাউন্ড চালু করো',
  'Match settings':'ম্যাচ সেটিংস','Fullscreen':'ফুল স্ক্রিন','Toggle fullscreen':'ফুল স্ক্রিন চালু বা বন্ধ','Pause (Esc)':'বিরতি (Esc)','Pause':'বিরতি',
  'Taking the pitch':'মাঠে নামছি',
  // The scene behind the title: kids measure the goal with their feet
  '{n} feet!':'{n} পা!','Just right!':'একদম ঠিক!',
  // Teams and the match screen
  'Shobuj':'সবুজ','Lal':'লাল','Attack right':'ডানে আক্রমণ','Attack left':'বাঁয়ে আক্রমণ','Goal!':'গোল!','Perfect!':'পারফেক্ট!','{team} scores!':'{team} গোল দিল!',
  'Direct':'সরাসরি','Via server':'সার্ভার দিয়ে','ms':'মি.সে.',
  'Celebrate':'উদযাপন','Knee slide':'হাঁটু','Backflip':'ডিগবাজি','Cartwheel':'চাকা','Snake dance':'নাগিন','Dhol':'ঢোল','Kite':'ঘুড়ি','Hit a six':'ছক্কা',
  'Boat race':'নৌকা','Rickshaw':'রিকশা','Heart':'হার্ট','Listen':'কান','Spin':'ঘূর্ণি','Huddle':'জটলা','Photo':'ছবি',
  // Short labels, also on the round buttons of a phone
  'Move':'চলা','Dash':'ড্যাশ','Pass':'পাস','Switch':'বদল','Shoot':'শট','Press':'কাড়ো','Tackle':'ট্যাকল','Lob':'লব','Through':'থ্রু','Skill':'স্কিল',
  'Throw':'ছোড়ো','Drop':'নামাও','Kick':'কিক',
  'Put it down':'পায়ে নামাও','Long kick':'লম্বা কিক','Goalkeeper:':'গোলকিপার:','Your goalkeeper has the ball':'বল তোমার গোলকিপারের হাতে',
  // The ball is out
  'Throw-in!':'থ্রো-ইন!','Corner!':'কর্নার!','Goal kick!':'গোল কিক!','Cross':'ক্রস','Press {key}':'{key} চাপো','Tap {key}':'{key} চাপো',
  'Skill!':'স্কিল!','Tackle!':'ট্যাকল!','Next goal wins!':'পরের গোলেই জয়!','Blocked!':'আটকে গেল!','Won the ball!':'বল কেড়ে নিলে!','Saved!#mine':'ঠেকিয়ে দিলে!',
  // What is said to a shot
  'Good!':'ভালো!','Too early!':'একটু আগে!','Too late!':'একটু দেরি!','Let go in the gold!':'সোনালি ঘরে ছাড়ো!','Let go now!':'এখনই ছাড়ো!',
  'Your best move:':'তোমার সেরা স্কিল:','Stars in this match: {n}':'এই ম্যাচে তারা: {n}','Moves found: {n}':'স্কিল পেয়েছ: {n}',
  // The first matches
  'Hold {shoot} to shoot. Let go in the gold!':'শট নিতে {shoot} চেপে ধরো, সোনালি ঘরে ছাড়ো!','Hold {shoot} to win the ball':'বল কাড়তে {shoot} চেপে ধরো',
  'A golden ! means: press {skill} now!':'মাথায় সোনালি ! মানে এখনই {skill} চাপো!','When the ring is gold: {skill}!':'রিং সোনালি হলেই {skill} চাপো!','{pass} passes to the white ring':'{pass} চাপলে পাস যাবে সাদা রিঙে',
  // Dialogs
  'Close':'বন্ধ করো','Paused':'বিরতি','Match menu':'ম্যাচ মেনু','Full time':'খেলা শেষ','3D unavailable':'থ্রিডি চলছে না','Play online':'অনলাইনে খেলো','Match ended':'ম্যাচ শেষ','Full screen':'ফুল স্ক্রিন','Touch controls':'টাচ কন্ট্রোল',
  'Got it':'বুঝেছি','Done':'ঠিক আছে','OK':'ঠিক আছে','Back':'ফিরে যাও','Main menu':'মেইন মেনু','Resume':'খেলা চালাও','Restart match':'আবার শুরু করো','Button layout':'বাটন সাজাও',
  // Settings
  'Graphics':'গ্রাফিক্স','Auto':'অটো','Low':'কম','Medium':'মাঝারি','High':'বেশি',
  'Time':'সময়','Day':'দিন','Night':'রাত','Switch to night':'রাত করে দাও','Switch to day':'দিন করে দাও',
  'Language':'ভাষা','Match length':'ম্যাচের সময়','{n} min':'{n} মিনিট','Difficulty':'কতটা কঠিন','Easy':'সহজ','Normal':'মাঝারি','Hard':'কঠিন',
  'Camera':'ক্যামেরা','Live':'লাইভ','Street':'নিচু','Follow':'উঁচু','Wide':'দূর','Shouts':'খেলোয়াড়দের ডাক','Off':'বন্ধ','Clean':'ভদ্র','Street#shout':'পাড়ার',
  // Touch layout
  'Layout':'সাজানো','Classic':'ক্লাসিক','Arc':'বাঁকা','Diamond':'ডায়মন্ড','Simple':'সহজ','Button size':'বাটনের সাইজ','Small':'ছোট','Large':'বড়','Buttons on the':'বাটন কোন পাশে','Right':'ডানে','Left':'বাঁয়ে',
  'Shoot in the corner, Pass beside it, the others above them.':'কোনায় শট, পাশে পাস, বাকিগুলো উপরে।',
  'The buttons fan out around your thumb, with Dash at the top of the arc.':'বুড়ো আঙুল ঘিরে অর্ধবৃত্তে সাজানো বাটন, সবার উপরে ড্যাশ।',
  'Four buttons in a cross like a gamepad: Pass below, Shoot right, Skill left, Lob above. Dash and Through above them.':'গেমপ্যাডের মতো চারটা বাটন: নিচে পাস, ডানে শট, বাঁয়ে স্কিল, উপরে লব। তার উপরে ড্যাশ আর থ্রু।',
  'Only the four you need most: Pass, Shoot, Skill and Dash.':'শুধু সবচেয়ে দরকারি চারটা: পাস, শট, স্কিল আর ড্যাশ।',
  // Controls
  'You play in <strong>green</strong>. Attack the goal on the right. The yellow marker shows who you control.':'তুমি <strong>সবুজ</strong> দলে। ডান দিকের গোলে আক্রমণ করো। যার মাথায় হলুদ চিহ্ন, তাকে তুমি চালাচ্ছ।',
  'Press the new key now. <kbd>Backspace</kbd> clears it, <kbd>Esc</kbd> cancels.':'এখন নতুন বাটন চাপো। মুছতে <kbd>Backspace</kbd>, বাতিল করতে <kbd>Esc</kbd>।',
  'Click a key to change it. Your keys are saved in this browser. <kbd>Esc</kbd> pauses.':'বদলাতে চাইলে বাটনে ক্লিক করো। তোমার পছন্দ এই ব্রাউজারেই থাকবে। বিরতি নিতে <kbd>Esc</kbd>।',
  'Press a key':'বাটন চাপো','{title}, key {n}':'{title}, বাটন {n}','or':'বা','Default keys':'শুরুর বাটন ফেরাও',
  'Move up':'উপরে','Move down':'নিচে','Move left':'বাঁয়ে','Move right':'ডানে','Pass / Switch player':'পাস / খেলোয়াড় বদল','Dash / Run':'ড্যাশ / দৌড়','Shoot / Win the ball':'শট / বল কাড়া','Skill / Slide tackle':'স্কিল / স্লাইড ট্যাকল','Through ball':'থ্রু বল',
  'Move & aim':'চলা ও নিশানা','Left thumb':'বাঁ বুড়ো আঙুল','Left stick':'বাঁ স্টিক','Stick':'স্টিক','Pause menu':'বিরতির মেনু',
  'Hold <strong>{shoot}</strong>: a football rolls along the bar under your player. Let go when it is in the <strong>gold</strong>, and the shot is perfect: it even bends round a defender. Hold on too long, and it goes over the goal. A quick tap is a low shot.':'<strong>{shoot}</strong> চেপে ধরো: তোমার খেলোয়াড়ের নিচের বারে একটা বল গড়াবে। বল <strong>সোনালি ঘরে</strong> এলে ছেড়ে দাও, শট হবে পারফেক্ট, সামনে কেউ থাকলে তার পাশ দিয়ে বেঁকে যাবে। বেশিক্ষণ ধরে রাখলে বল গোলের উপর দিয়ে চলে যাবে। শুধু একবার চাপলে নিচু শট।',
  'Aim':'নিশানা','While you hold <strong>{shoot}</strong>, <strong>{up}</strong> and <strong>{down}</strong> move the mark on the goal from post to post. After the shot they bend the ball in the air.':'<strong>{shoot}</strong> ধরে রেখে <strong>{up}</strong> আর <strong>{down}</strong> দিয়ে নিশানা এক পোস্ট থেকে অন্য পোস্টে সরাও। শটের পরে ওগুলো দিয়েই বল বাঁকানো যায়।',
  'Out of the air':'শূন্যে শট','Hold <strong>{shoot}</strong> while a pass or a lob is on its way, and your player strikes it without taking it down first: a volley, a header, or a bicycle kick when you steer away from the goal. Let go in the <strong>gold</strong>, and you see the bicycle kick in slow motion.':'পাস বা লব আসতে থাকতেই <strong>{shoot}</strong> চেপে ধরো: তোমার খেলোয়াড় বল না থামিয়েই মারবে, ভলি বা হেড। গোলের উল্টো দিকে চালালে বাইসাইকেল কিক, আর <strong>সোনালি ঘরে</strong> ছাড়লে সেটা দেখা যাবে স্লো মোশনে।',
  'A <strong>!</strong> over an opponent means that a tackle is coming. When it turns <strong>gold</strong>, press <strong>{skill}</strong>: your player gets past with a perfect street move, a different one every time, and you see it in slow motion. With nobody near you show a trick.':'প্রতিপক্ষের মাথার উপর <strong>!</strong> মানে সে ট্যাকল করতে আসছে। সেটা <strong>সোনালি</strong> হলেই <strong>{skill}</strong> চাপো: তোমার খেলোয়াড় পারফেক্ট স্কিলে তাকে কাটিয়ে যাবে, প্রতিবার আলাদা, আর সেটা দেখা যাবে স্লো মোশনে। কাছে কেউ না থাকলে একটা কারিকুরি দেখাবে।',
  '<strong>{pass}</strong> goes to the friend with the white ring. Steer to choose another one. <strong>{through}</strong> plays the ball ahead of a runner, <strong>{lob}</strong> sends it through the air.':'<strong>{pass}</strong> চাপলে বল যায় সাদা রিং দেওয়া সতীর্থের কাছে। অন্য কাউকে দিতে চাইলে তার দিকে চালাও। <strong>{through}</strong> চাপলে বল যায় ছুটন্ত সতীর্থের সামনে, <strong>{lob}</strong> চাপলে উপর দিয়ে।',
  'Throw-ins and corners':'থ্রো-ইন আর কর্নার','Over the side line it is a <strong>throw-in</strong>. Off an opponent and over the goal line behind him it is a <strong>corner</strong>. Press <strong>{pass}</strong>: the ball goes to the friend with the white ring, from a corner high in front of the goal. Hold <strong>{shoot}</strong> while it comes, for a header or a volley.':'বল পাশের লাইন পেরোলে <strong>থ্রো-ইন</strong>। প্রতিপক্ষের গায়ে লেগে তাদের গোললাইন পেরোলে <strong>কর্নার</strong>। <strong>{pass}</strong> চাপো: বল যাবে সাদা রিং দেওয়া সতীর্থের কাছে, কর্নার থেকে উঁচু হয়ে গোলের সামনে। বল আসতে থাকতেই <strong>{shoot}</strong> চেপে ধরো: হবে হেড বা ভলি।',
  'Win the ball':'বল কাড়ো','Hold <strong>{shoot}</strong>: your player runs after the ball and takes it. Near the ball a ring closes in on it. When the ring is <strong>gold</strong>, press <strong>{skill}</strong> for a perfect tackle in slow motion. At any other time it is only a slide. <strong>{pass}</strong> takes another player.':'<strong>{shoot}</strong> চেপে ধরো: তোমার খেলোয়াড় নিজেই বলের পেছনে ছুটে গিয়ে কেড়ে নেবে। বলের কাছে গেলে একটা রিং ছোট হয়ে আসে। রিং <strong>সোনালি</strong> হলেই <strong>{skill}</strong> চাপো: ট্যাকল হবে পারফেক্ট, দেখা যাবে স্লো মোশনে। অন্য সময়ে শুধু স্লাইড। <strong>{pass}</strong> চাপলে অন্য খেলোয়াড়।',
  'Tap <strong>{dash}</strong> for a quick dash, hold it to run faster. Both cost breath: that is the bar over your player.':'<strong>{dash}</strong> একবার চাপলে এক ঝটকায় ছুটবে, ধরে রাখলে জোরে দৌড়াবে। দুটোতেই দম খরচ হয়: খেলোয়াড়ের মাথার উপরের বারটা দেখো।',
  'Even at the end?':'শেষে সমান হলে?','Then the next goal wins.':'তখন পরের গোলেই জয়।',
  'Goalkeeper':'গোলকিপার','With the ball in the goalkeeper’s hands <strong>{pass}</strong> throws it, <strong>{shoot}</strong> puts it down and <strong>{lob}</strong> kicks it long.':'তার হাতে বল থাকলে <strong>{pass}</strong> চাপলে ছুড়ে দেবে, <strong>{shoot}</strong> চাপলে পায়ে নামাবে, আর <strong>{lob}</strong> চাপলে লম্বা কিক মারবে।',
  'After a goal':'গোলের পর','Choose one of five celebrations, or go on to another one. There are fourteen: every goal brings other ones.':'পাঁচটা উদযাপনের একটা বেছে নাও, চাইলে পরে আরেকটা। মোট চৌদ্দটা আছে: প্রতি গোলের পর নতুন কয়েকটা আসে।',
  'Choose one of five celebrations with <strong>{keys}</strong>, or go on to another one. There are fourteen: every goal brings other ones.':'<strong>{keys}</strong> চেপে পাঁচটা উদযাপনের একটা বেছে নাও, চাইলে পরে আরেকটা। মোট চৌদ্দটা আছে: প্রতি গোলের পর নতুন কয়েকটা আসে।',
  '1 to 5':'1 থেকে 5','X, Y, B, LB or RB':'X, Y, B, LB বা RB',
  // Online
  'Play a friend, each on your own device. One of you creates a room and shares the four-letter code.':'বন্ধুর সাথে খেলো, যার যার ফোন বা কম্পিউটারে। একজন রুম বানিয়ে চার অক্ষরের কোডটা অন্যজনকে দাও।',
  'Quick match':'ঝটপট ম্যাচ','Create room':'রুম বানাও','Join room':'রুমে ঢোকো','CODE':'কোড','Room code':'রুম কোড','Server address':'সার্ভারের ঠিকানা',
  'You are the only player online right now.':'এখন শুধু তুমিই অনলাইনে আছ।',
  '{n} players online now.':'এখন {n} জন অনলাইনে।','{n} players online now, {m} in a match.':'এখন {n} জন অনলাইনে, {m} জন ম্যাচে।',
  'Enter the four-letter room code.':'চার অক্ষরের রুম কোডটা লেখো।','Connecting…':'কানেক্ট হচ্ছে…',
  'Could not reach the server at {url}. Check the address and that the server is running.':'{url} ঠিকানায় সার্ভার পাওয়া যায়নি। ঠিকানাটা দেখো, আর সার্ভার চালু আছে কি না দেখো।',
  'Could not reach the game server. It may be waking up: wait a minute and try again.':'গেমের সার্ভার পাওয়া যায়নি। হয়তো চালু হতে সময় নিচ্ছে, এক মিনিট পর আবার চেষ্টা করো।',
  'Room code: {code}. Share it with your friend. Waiting for them to join…':'রুম কোড: {code}। বন্ধুকে কোডটা পাঠাও। সে ঢুকলেই খেলা শুরু…',
  'Looking for an opponent…':'প্রতিপক্ষ খুঁজছি…','{error}. Check the code and try again.':'{error}। কোডটা দেখে আবার চেষ্টা করো।','Room not found':'রুম পাওয়া যায়নি',
  'Connected. Waiting for kick-off…':'কানেক্ট হয়েছে। খেলা এখনই শুরু হবে…','You and your friend have different versions of the game. Both of you: reload the page, then try again.':'তোমার আর তোমার বন্ধুর গেমের ভার্সন আলাদা। দুজনেই পেজটা রিলোড করে আবার চেষ্টা করো।',
  'Your opponent left. Try again.':'প্রতিপক্ষ চলে গেছে। আবার চেষ্টা করো।','Connection closed.':'কানেকশন কেটে গেছে।',
  'Your opponent left or the connection dropped.':'প্রতিপক্ষ চলে গেছে বা কানেকশন কেটে গেছে।',
  'Online match':'অনলাইন ম্যাচ','Resume now':'এখনই চালাও','Back to match':'খেলায় ফেরো','Leave match':'ম্যাচ ছাড়ো',
  'The match keeps running while this menu is open.':'এই মেনু খোলা থাকলেও খেলা চলতে থাকবে।',
  'You have used both of your pauses. The match keeps running while this menu is open.':'তোমার দুইটা বিরতিই শেষ। এই মেনু খোলা থাকলেও খেলা চলতে থাকবে।',
  'You paused the match for both players.':'তুমি দুজনের জন্যই খেলা থামিয়েছ।','Your opponent paused the match.':'প্রতিপক্ষ খেলা থামিয়েছে।',
  'It resumes in <b>{n}</b> s.':'<b>{n}</b> সেকেন্ড পর আবার শুরু হবে।','Pauses you have left: <b>{n}</b>.':'তোমার বিরতি বাকি আছে: <b>{n}</b>টা।',
  // Full time
  'Draw':'ড্র','You win!':'তুমি জিতেছ!','{team} wins':'{team} জিতেছে','vs':'বনাম','Goals':'গোল','Shots':'শট','Saves':'সেভ','Perfect shots':'পারফেক্ট শট','Balls won':'বল কাড়া','Shots out of the air':'শূন্যে শট','Street tricks':'রাস্তার স্কিল','Passes':'পাস','Possession':'বল দখল',
  'Waiting for the host to start a rematch.':'আবার খেলা শুরু করবে তোমার প্রতিপক্ষ। একটু অপেক্ষা করো।','Rematch':'আবার ম্যাচ','Play again':'আবার খেলো',
  // Full screen, 3D and the home screen. Names of buttons in other apps are written as they sound, so they can be found.
  'This browser cannot switch a page to full screen.':'এই ব্রাউজারে ফুল স্ক্রিন করা যায় না।',
  '<strong>iPhone:</strong> in Safari, tap Share, choose <strong>Add to Home Screen</strong>, then open Goli Football from its icon. It starts full screen.':'<strong>আইফোন:</strong> সাফারিতে শেয়ার চাপো, <strong>অ্যাড টু হোম স্ক্রিন</strong> বেছে নাও, তারপর আইকন থেকে গলি ফুটবল খোলো। ফুল স্ক্রিনেই চালু হবে।',
  '<strong>Inside another app</strong> such as Messenger or Facebook: open the link in Chrome or Safari first.':'<strong>অন্য অ্যাপের ভেতরে</strong> (যেমন মেসেঞ্জার বা ফেসবুক) থাকলে লিংকটা আগে ক্রোম বা সাফারিতে খোলো।',
  'This game needs WebGL 2. Enable graphics acceleration in Chrome or Edge, then reopen the game.':'গেমটা চালাতে ওয়েবজিএল ২ লাগে। ক্রোম বা এজে গ্রাফিক্স অ্যাক্সিলারেশন চালু করে গেমটা আবার খোলো।',
  'Rotate your phone for the best experience':'ভালোভাবে খেলতে ফোনটা ঘোরাও',
  'Add to home screen':'হোম স্ক্রিনে রাখো','Open in your browser':'ব্রাউজারে খোলো',
  'Open the game like an app, with the whole screen for the pitch.':'অ্যাপের মতো খোলো, পুরো স্ক্রিন জুড়ে মাঠ।',
  'Tap <b>Share</b> <span id="installWhere">at the bottom of Safari</span>':'<span id="installWhere">সাফারির নিচে</span> <b>শেয়ার</b> চাপো',
  'at the bottom of Safari':'সাফারির নিচে','at the top of Safari':'সাফারির উপরে','in the browser bar':'ব্রাউজারের বারে',
  'Scroll down and choose <b>Add to Home Screen</b>':'নিচে নেমে <b>অ্যাড টু হোম স্ক্রিন</b> বেছে নাও','Tap <b>Add</b>':'<b>অ্যাড</b> চাপো','Add':'অ্যাড',
  'No Share button? Tap the ••• button first.':'শেয়ার বাটন নেই? আগে ••• বাটন চাপো।',
  'This app cannot add the game. Open it in <b>Safari</b> or <b>Chrome</b> first.':'এই অ্যাপ থেকে গেমটা রাখা যায় না। আগে <b>সাফারি</b> বা <b>ক্রোমে</b> খোলো।',
  'Tap the <b>menu</b> in the corner':'কোনার <b>মেনু</b> চাপো','Choose <b>Open in browser</b>':'<b>ওপেন ইন ব্রাউজার</b> বেছে নাও','Tap <b>Install</b> there':'সেখানে <b>ইনস্টল</b> চাপো',
  'Copy link':'লিংক কপি করো','Link copied':'কপি হয়েছে','Or paste the link into your browser.':'অথবা লিংকটা ব্রাউজারে পেস্ট করো।','Link copied. Paste it into Safari or Chrome.':'লিংক কপি হয়েছে। সাফারি বা ক্রোমে পেস্ট করো।','Press and hold the link to copy it.':'কপি করতে লিংকটা চেপে ধরো।',
  'Open the browser <b>menu</b>':'ব্রাউজারের <b>মেনু</b> খোলো','Choose <b>Add to Home screen</b>':'<b>অ্যাড টু হোম স্ক্রিন</b> বেছে নাও','Some browsers call it Install.':'কোনো কোনো ব্রাউজারে এর নাম ইনস্টল।'
}
