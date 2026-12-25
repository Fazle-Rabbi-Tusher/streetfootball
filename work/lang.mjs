// The two languages of the game. The code is written in English: t('Kick off') gives that text back in
// English, or its Bangla from the list below. {name} marks a place for a value; numbers put there are
// written in Bengali digits when the game is in Bangla.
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
const people={Tusher:'তুষার',Tazbi:'তাজবি',Papon:'পাপন',Dip:'দীপ',Abdur:'আবদুর',Omar:'ওমর',Rizvy:'রিজভী',Farhan:'ফারহান',Adnan:'আদনান',Ayon:'অয়ন',Anik:'অনীক',Humayun:'হুমায়ুন'}
export const who=name=>now==='bn'&&Object.hasOwn(people,name)?people[name]:name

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
  'Celebrate':'উদযাপন','Twerk':'টোয়ার্ক','Knee slide':'হাঁটু স্লাইড','Siuu':'সিউউ',
  // Short labels, also on the round buttons of a phone
  'Move':'চলা','Run':'দৌড়','Sprint':'দৌড়','Pass':'পাস','Switch':'বদল','Shoot':'শট','Tackle':'ট্যাকল','Slide':'স্লাইড','Lob':'লব','Feint':'ডজ','Flick':'ফ্লিক','Roll':'রোল',
  'Volley':'ভলি','Header':'হেড','Bicycle':'বাইসাইকেল','Bicycle#button':'সাইকেল','Throw':'ছোড়ো','Drop':'নামাও','Kick':'কিক',
  'Put it down':'পায়ে নামাও','Long kick':'লম্বা কিক','Goalkeeper:':'গোলকিপার:','Your goalkeeper has the ball':'বল তোমার গোলকিপারের হাতে',
  'Beat him!':'কাটিয়ে দিলে!','Too early!':'একটু আগে!','Too late!':'একটু দেরি!',
  'Volley!':'ভলি!','Header!':'হেড!','Bicycle kick!':'বাইসাইকেল কিক!','Volley ready':'ভলি রেডি','Header ready':'হেড রেডি','Bicycle kick ready':'বাইসাইকেল কিক রেডি',
  // Duels
  'Tap!':'চাপো!','Shoot!':'শট নাও!','Tackle!':'ট্যাকল করো!','Press':'চাপো','Space':'Space','You':'তুমি','Get ready!':'তৈরি হও!','Press when the ball is in the green!':'বল সবুজ ঘরে এলেই চাপো!','Early':'আগে','Late':'দেরি',
  'Full energy for your team!':'তোমার পুরো দলের দম ফুল!','Full energy and a speed boost!':'দম ফুল, সঙ্গে বাড়তি গতি!',
  'Good!':'ভালো!','Early!':'আগে!','Late!':'দেরি!','Missed!':'চাপোনি!','{n} s':'{n} সে.','{n} s early':'{n} সে. আগে','{n} s late':'{n} সে. দেরি',
  'Won the ball!':'বল কেড়ে নিলে!','He got past!':'কাটিয়ে গেল!','Skipped past!':'কাটিয়ে গেলে!','Lost the ball!':'বল হারালে!','Saved!#mine':'ঠেকিয়ে দিলে!','Saved!#theirs':'ঠেকিয়ে দিল!',
  'Slow-motion duels':'স্লো মোশনে লড়াই','On':'চালু',
  // Dialogs
  'Close':'বন্ধ করো','Paused':'বিরতি','Match menu':'ম্যাচ মেনু','Full time':'খেলা শেষ','3D unavailable':'থ্রিডি চলছে না','Play online':'অনলাইনে খেলো','Match ended':'ম্যাচ শেষ','Full screen':'ফুল স্ক্রিন','Touch controls':'টাচ কন্ট্রোল',
  'Got it':'বুঝেছি','Done':'ঠিক আছে','OK':'ঠিক আছে','Back':'ফিরে যাও','Main menu':'মেইন মেনু','Resume':'খেলা চালাও','Restart match':'আবার শুরু করো','Button layout':'বাটন সাজাও',
  // Settings
  'Look':'সাজ','Chuti':'ছুটি','Painted':'রংতুলি','Graphics':'গ্রাফিক্স','Auto':'অটো','Low':'কম','Medium':'মাঝারি','High':'বেশি',
  'Time':'সময়','Day':'দিন','Night':'রাত','Switch to night':'রাত করে দাও','Switch to day':'দিন করে দাও',
  'Language':'ভাষা','Match length':'ম্যাচের সময়','{n} min':'{n} মিনিট','Difficulty':'কতটা কঠিন','Easy':'সহজ','Normal':'মাঝারি','Hard':'কঠিন',
  'Camera':'ক্যামেরা','Live':'লাইভ','Street':'নিচু','Follow':'উঁচু','Wide':'দূর','Shouts':'খেলোয়াড়দের ডাক','Off':'বন্ধ','Clean':'ভদ্র','Street#shout':'পাড়ার',
  // Touch layout
  'Layout':'সাজানো','Classic':'ক্লাসিক','Arc':'বাঁকা','Diamond':'ডায়মন্ড','Simple':'সহজ','Button size':'বাটনের সাইজ','Small':'ছোট','Large':'বড়','Buttons on the':'বাটন কোন পাশে','Right':'ডানে','Left':'বাঁয়ে',
  'Shoot in the corner, Pass beside it and the three tricks in a row on top.':'কোনায় শট, পাশে পাস, আর উপরে এক সারিতে তিনটা কৌশল।',
  'The main buttons fan out around your thumb, with Run at the top of the arc.':'বুড়ো আঙুল ঘিরে অর্ধবৃত্তে সাজানো বাটন, সবার উপরে দৌড়।',
  'Four buttons in a cross like a gamepad: Pass below, Shoot right, Feint left, Lob above.':'গেমপ্যাডের মতো চারটা বাটন: নিচে পাস, ডানে শট, বাঁয়ে ডজ, উপরে লব।',
  'Only Pass, Shoot, Run and Feint. Swipe up on Feint to flick the ball, or sideways to roll it.':'শুধু পাস, শট, দৌড় আর ডজ। ডজ বাটনে উপরে সোয়াইপ করলে ফ্লিক, পাশে করলে রোল।',
  // Controls
  'You play in <strong>green</strong>. Attack the goal on the right. The yellow marker shows who you control.':'তুমি <strong>সবুজ</strong> দলে। ডান দিকের গোলে আক্রমণ করো। যার মাথায় হলুদ চিহ্ন, তাকে তুমি চালাচ্ছ।',
  'Press the new key now. <kbd>Backspace</kbd> clears it, <kbd>Esc</kbd> cancels.':'এখন নতুন বাটন চাপো। মুছতে <kbd>Backspace</kbd>, বাতিল করতে <kbd>Esc</kbd>।',
  'Click a key to change it. Your keys are saved in this browser.':'বদলাতে চাইলে বাটনে ক্লিক করো। তোমার পছন্দ এই ব্রাউজারেই থাকবে।',
  'Press a key':'বাটন চাপো','{title}, key {n}':'{title}, বাটন {n}','or':'বা','Default keys':'শুরুর বাটন ফেরাও',
  'Move up':'উপরে','Move down':'নিচে','Move left':'বাঁয়ে','Move right':'ডানে','Close control':'বল পায়ে রাখা','Pass / Switch player':'পাস / খেলোয়াড় বদল','Shoot / Tackle':'শট / ট্যাকল','Slide tackle':'স্লাইড ট্যাকল','Body feint':'ডজ','Lob pass':'লব পাস','Flick up':'বল উপরে তোলা','Ball roll':'বল রোল',
  'Move & aim':'চলা ও নিশানা','Left thumb':'বাঁ বুড়ো আঙুল','Left stick':'বাঁ স্টিক','Stick':'স্টিক','Tackle twice, or Slide':'ট্যাকল দুইবার বা স্লাইড','B twice':'B দুইবার','Pause menu':'বিরতির মেনু',
  'Volley (ball in the air)':'ভলি (বল শূন্যে)','Header (ball in the air)':'হেড (বল শূন্যে)','Bicycle kick (ball in the air)':'বাইসাইকেল কিক (বল শূন্যে)',
  'Hold <strong>{shoot}</strong> to build power. Aim up or down and release to shoot: the ball goes where you point, and hard over at full power it can hit the post.':'জোর বাড়াতে <strong>{shoot}</strong> চেপে রাখো। উপরে বা নিচে নিশানা করে ছেড়ে দাও: বল সেদিকেই যাবে। ফুল পাওয়ারে একদম কোনায় মারলে পোস্টেও লাগতে পারে।',
  'Let go while the power bar is inside the <strong>green band</strong> for a <strong>perfect shot</strong>: harder, more accurate and difficult to save.':'পাওয়ার বার <strong>সবুজ দাগের</strong> ভেতরে থাকতে ছেড়ে দিলে <strong>পারফেক্ট শট</strong>: জোরালো, নিখুঁত, আর ঠেকানো কঠিন।',
  '<strong>Slow-motion duels</strong>: a ball rolls along a track. Tap once, anywhere on the screen, when it is in the <strong>green</strong>. A perfect tap beats the computer and gives your whole team its energy back, and whoever wins a tackle with one is faster for a while. A shot you let go in the green band gets a wider green field.':'<strong>স্লো মোশনে লড়াই:</strong> একটা দাগ ধরে বল গড়িয়ে যায়। বল <strong>সবুজ ঘরে</strong> এলেই স্ক্রিনের যেকোনো জায়গায় একবার চাপো। একদম ঠিক সময়ে চাপলে কম্পিউটার হারবেই, পুরো দলের দম ফুল হবে, আর তাতে ট্যাকল জিতলে কিছুক্ষণ বেশি জোরে দৌড়াবে। শট সবুজ দাগে ছাড়লে সবুজ ঘরটা আরও চওড়া হয়।',
  '<strong>Slow-motion duels</strong>: a ball rolls along a track. Press any action key once when it is in the <strong>green</strong>. A perfect press beats the computer and gives your whole team its energy back, and whoever wins a tackle with one is faster for a while. A shot you let go in the green band gets a wider green field.':'<strong>স্লো মোশনে লড়াই:</strong> একটা দাগ ধরে বল গড়িয়ে যায়। বল <strong>সবুজ ঘরে</strong> এলেই খেলার যেকোনো বোতাম একবার চাপো। একদম ঠিক সময়ে চাপলে কম্পিউটার হারবেই, পুরো দলের দম ফুল হবে, আর তাতে ট্যাকল জিতলে কিছুক্ষণ বেশি জোরে দৌড়াবে। শট সবুজ দাগে ছাড়লে সবুজ ঘরটা আরও চওড়া হয়।',
  'Hold <strong>{lob}</strong> the same way to lob: a tap finds the nearest teammate in that direction, a full hold the furthest.':'লব করতে একইভাবে <strong>{lob}</strong> চেপে রাখো: অল্প চাপলে সেদিকের কাছের সতীর্থ বল পাবে, পুরো চাপলে সবচেয়ে দূরের জন।',
  'Without the ball the same button tackles: press it <strong>twice</strong> for a slide tackle.':'পায়ে বল না থাকলে শট বাটনেই ট্যাকল: স্লাইড ট্যাকল করতে <strong>দুইবার</strong> চাপো।',
  'Without the ball the same key tackles: press it <strong>twice</strong> for a slide tackle.':'পায়ে বল না থাকলে শট বাটনেই ট্যাকল: স্লাইড ট্যাকল করতে <strong>দুইবার</strong> চাপো।',
  'Without the ball the same key tackles: press it <strong>twice</strong> for a slide tackle, or use the slide key.':'পায়ে বল না থাকলে শট বাটনেই ট্যাকল: স্লাইড ট্যাকল করতে <strong>দুইবার</strong> চাপো, বা স্লাইড বাটন চাপো।',
  '<strong>In the air</strong>, flick up or lob to a teammate, then press <strong>{shoot}</strong> for a volley, <strong>{lob}</strong> for a header or <strong>{feint}</strong> for a bicycle kick. The yellow circle marks the landing spot.':'<strong>শূন্যে বল:</strong> বল উপরে তোলো বা সতীর্থকে লব দাও, তারপর ভলির জন্য <strong>{shoot}</strong>, হেডের জন্য <strong>{lob}</strong> আর বাইসাইকেল কিকের জন্য <strong>{feint}</strong> চাপো। বল যেখানে পড়বে সেখানে হলুদ বৃত্ত দেখাবে।',
  '<strong>First-time shots</strong>: when a pass or a lob reaches you near their goal, a bar fills as the ball comes in. Press <strong>{shoot}</strong> in the <strong>green band</strong> for a clean strike. Too early or too late and you mishit it.':'<strong>এক ছোঁয়ায় শট:</strong> ওদের গোলের কাছে পাস বা লব আসতে থাকলে একটা বার ভরে। বার <strong>সবুজ দাগের</strong> ভেতরে থাকতে <strong>{shoot}</strong> চাপলে জোরালো, নিখুঁত শট। আগে বা পরে চাপলে শট ঠিকমতো লাগবে না।',
  '<strong>Ball roll</strong>: roll just as a defender lunges in and he stumbles past you. Too early and he is still in front of you.':'<strong>বল রোল:</strong> ডিফেন্ডার ঝাঁপিয়ে আসার ঠিক মুহূর্তে রোল করলে সে হোঁচট খেয়ে তোমাকে পার হয়ে যাবে। বেশি আগে করলে সে সামনেই থাকবে।',
  '<strong>When your goalkeeper holds the ball</strong>, <strong>{pass}</strong> throws it to a teammate, <strong>{shoot}</strong> puts it down at his feet and <strong>{lob}</strong> kicks it long.':'<strong>তোমার গোলকিপারের হাতে বল থাকলে</strong> <strong>{pass}</strong> চাপলে সতীর্থকে ছুড়ে দেবে, <strong>{shoot}</strong> চাপলে পায়ে নামাবে, আর <strong>{lob}</strong> চাপলে লম্বা কিক মারবে।',
  '<strong>After a goal</strong> choose a celebration.':'<strong>গোলের পর</strong> উদযাপন বেছে নাও।',
  '<strong>After a goal</strong> choose a celebration with <strong>{keys}</strong>.':'<strong>গোলের পর</strong> <strong>{keys}</strong> চেপে উদযাপন বেছে নাও।',
  '1, 2 or 3':'1, 2 বা 3','X, Y or B':'X, Y বা B','<strong>Esc</strong> pauses.':'বিরতি নিতে <strong>Esc</strong>।',
  // Online
  'Play a friend, each on your own device. One of you creates a room and shares the four-letter code.':'বন্ধুর সাথে খেলো, যার যার ফোন বা কম্পিউটারে। একজন রুম বানিয়ে চার অক্ষরের কোডটা অন্যজনকে দাও।',
  'Quick match':'ঝটপট ম্যাচ','Create room':'রুম বানাও','Join room':'রুমে ঢোকো','CODE':'কোড','Room code':'রুম কোড','Server address':'সার্ভারের ঠিকানা',
  'You are the only player online right now.':'এখন শুধু তুমিই অনলাইনে আছ।',
  '{n} player online now.':'এখন {n} জন অনলাইনে।','{n} players online now.':'এখন {n} জন অনলাইনে।','{n} players online now, {m} in a match.':'এখন {n} জন অনলাইনে, {m} জন ম্যাচে।',
  'Enter the four-letter room code.':'চার অক্ষরের রুম কোডটা লেখো।','Connecting…':'কানেক্ট হচ্ছে…',
  'Could not reach the server at {url}. Check the address and that the server is running.':'{url} ঠিকানায় সার্ভার পাওয়া যায়নি। ঠিকানাটা দেখো, আর সার্ভার চালু আছে কি না দেখো।',
  'Could not reach the game server. It may be waking up: wait a minute and try again.':'গেমের সার্ভার পাওয়া যায়নি। হয়তো চালু হতে সময় নিচ্ছে, এক মিনিট পর আবার চেষ্টা করো।',
  'Room code: {code}. Share it with your friend. Waiting for them to join…':'রুম কোড: {code}। বন্ধুকে কোডটা পাঠাও। সে ঢুকলেই খেলা শুরু…',
  'Looking for an opponent…':'প্রতিপক্ষ খুঁজছি…','{error}. Check the code and try again.':'{error}। কোডটা দেখে আবার চেষ্টা করো।','Room not found':'রুম পাওয়া যায়নি',
  'Connected. Waiting for kick-off…':'কানেক্ট হয়েছে। খেলা এখনই শুরু হবে…','Your opponent left. Try again.':'প্রতিপক্ষ চলে গেছে। আবার চেষ্টা করো।','Connection closed.':'কানেকশন কেটে গেছে।',
  'Your opponent left or the connection dropped.':'প্রতিপক্ষ চলে গেছে বা কানেকশন কেটে গেছে।',
  'Online match':'অনলাইন ম্যাচ','Resume now':'এখনই চালাও','Back to match':'খেলায় ফেরো','Leave match':'ম্যাচ ছাড়ো',
  'The match keeps running while this menu is open.':'এই মেনু খোলা থাকলেও খেলা চলতে থাকবে।',
  'You have used both of your pauses. The match keeps running while this menu is open.':'তোমার দুইটা বিরতিই শেষ। এই মেনু খোলা থাকলেও খেলা চলতে থাকবে।',
  'You paused the match for both players.':'তুমি দুজনের জন্যই খেলা থামিয়েছ।','Your opponent paused the match.':'প্রতিপক্ষ খেলা থামিয়েছে।',
  'It resumes in <b>{n}</b> s.':'<b>{n}</b> সেকেন্ড পর আবার শুরু হবে।','Pauses you have left: <b>{n}</b>.':'তোমার বিরতি বাকি আছে: <b>{n}</b>টা।',
  // Full time
  'Draw':'ড্র','You win!':'তুমি জিতেছ!','{team} wins':'{team} জিতেছে','vs':'বনাম','Goals':'গোল','Shots':'শট','Saves':'সেভ','Volleys':'ভলি','Headers':'হেড','Bicycle kicks':'বাইসাইকেল কিক','Pass attempts':'পাসের চেষ্টা','Possession':'বল দখল',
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
