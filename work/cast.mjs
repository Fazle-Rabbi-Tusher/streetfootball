// Everybody who plays in the neighbourhood: twelve boys and thirteen girls. Who they are, how they are built, their faces, their hair, and what they
// wear of their own. A match deals out some of them (see lineup). The shirt comes from the team they are dealt to (KITS in kids.mjs).
// Only names, numbers and colours: the rules of the match read this file too, and nothing is drawn here.
//
//   bn, girl   the name in Bangla; a girl or a boy
//   build      [legs, trunk, arms, head, shoulders]: how long or broad, 1 is a boy of 1.56 m (see Stature in kids.mjs)
//   round      [girth, limbs, belly]: how wide the trunk and how thick arms and legs are, 1 is the usual; belly 0 to 1
//   skin       the colour of the skin        style, hair   how the hair is cut (STYLES in hair.mjs), and its colour: [deep, middle, light]
//   face       wide jaw cheek nose ear long chin   the shape, 1 is the usual one; a higher jaw is a narrower one
//              eye: [size, slant, thickness of the brow, angle of the brow]      apart: how far the eyes stand from the usual place, in metres
//              lip: how full     lash: 0 to 1     iris: colour     gap: between the front teeth, and where     brace: on the teeth
//              mole: [x, y]      freckles     fuzz: a first moustache     cut: a notch in one brow     plaster: [x, y, turn]     tip: a dot on the brow, its colour
//   shirt      plain, vee or sash: its cut   shorts, socks   which of the three of his team    sock   [left, right]: 1 up, 0 fallen down, -1 none
//   boot       {base, sole, toe, lace}, or bare: true
// And what somebody may wear besides: glasses, cap, band, ribbon, flower, studs, scarf (it takes the colour of the team), gamcha: [cloth, checks] with
// waist: true round the waist, orna: [cloth, edge] across the chest, tights and sleeves under the shirt and shorts, bangles, anklet, pads, tape.
const BLACK=['#1f1920','#30272f','#56464f'],DARK=['#231b23','#362b33','#5b4a52'],BROWN=['#33201a','#543429','#85573f'],WARM=['#2a1c19','#46302a','#765240'],BLUE=['#1c2136','#2e3650','#4f6186'],HENNA=['#2e1613','#50261c','#87482f']
const NAVY='#252a40',PLUM='#33253c',COAL='#2b2a2e'
export const CAST={
  // ---- The boys
  // A mop of hair, a plaster on his cheek, and always first on the pitch.
  Tusher:{bn:'তুষার',build:[1,1,1,1,1],round:[.98,1,0],skin:'#c68a62',style:'mop',hair:BROWN,
    face:{wide:1,jaw:1,cheek:1,nose:1,ear:1.05,eye:[1,.02,.0042,.02],iris:'#54301a',lip:.5,plaster:[.056,-.046,.35]},
    shirt:'plain',shorts:0,sock:[1,0],socks:0,boot:{base:'#2c62c9',sole:'#f6ead0',toe:'#e9eef5'}},
  // Long and thin, combed by his mother, round glasses on a string.
  Tazbi:{bn:'তাজবি',build:[1.075,1.04,1.06,.96,.96],round:[.85,.87,0],skin:'#a06a48',style:'parting',hair:DARK,
    face:{wide:.95,jaw:1.2,cheek:.55,nose:1.1,ear:1.14,long:1.05,chin:1.3,eye:[.96,-.05,.0036,-.06],iris:'#3a2012',lip:.45,mole:[.047,-.082]},
    glasses:'#2b2230',shirt:'vee',shorts:1,sock:[1,1],socks:1,boot:{base:'#23202b',sole:'#e9e2d2',lace:'#ffd84d'},gamcha:['#c8262c','#fff1d0'],waist:true},
  // The smallest, and the quickest: shorn at the sides, a notch in his brow, a gap in his grin.
  Dip:{bn:'দীপ',build:[.92,.95,.95,1.04,.94],round:[.92,.92,0],skin:'#b57a54',style:'tuft',hair:DARK,
    face:{wide:1.02,jaw:.95,cheek:1,nose:.92,ear:1.1,long:.96,chin:.8,eye:[1.03,.12,.0044,.16],iris:'#46260f',lip:.5,gap:.35,cut:true},
    shirt:'sash',shorts:2,sock:[0,0],socks:2,boot:{base:'#f4b41e',sole:'#fff6df'},tape:-1},
  // A folded gamcha round his head, and no shoes: he runs faster without.
  Rizvy:{bn:'রিজভী',build:[1,.97,1.03,1,.98],round:[.92,.92,0],skin:'#aa7049',style:'gamcha',hair:BROWN,gamcha:['#1f7f5a','#ffe08a'],
    face:{wide:.98,jaw:1.1,cheek:.7,nose:1.1,ear:.95,long:1.01,eye:[.96,.1,.0048,.2],iris:'#3f210f',lip:.55,fuzz:.5},
    shirt:'plain',shorts:0,sock:[-1,-1],bare:true,tape:1},
  // Round and jolly, his cap back to front, freckles.
  Papon:{bn:'পাপন',build:[.95,1,.97,1.03,1.05],round:[1.25,1.2,.9],skin:'#d0976c',style:'cap',hair:BROWN,cap:{base:'#1d4f9c',trim:'#f4b41e'},
    face:{wide:1.08,jaw:.5,cheek:1.8,nose:1.05,ear:1,long:.98,chin:.6,eye:[.95,-.02,.0042,-.04],iris:'#5b331b',lip:.5,freckles:1},
    shirt:'vee',shorts:1,sock:[1,1],socks:1,boot:{base:'#f3ece0',sole:'#c4b79c',toe:'#d3222a',lace:'#d3222a'}},
  // A head full of curls and a laugh one hears two lanes away.
  Omar:{bn:'ওমর',build:[1.02,1,1.02,1,1.02],round:[1,1.03,0],skin:'#8a583c',style:'curls',hair:DARK,
    face:{wide:.98,jaw:1,cheek:1,nose:1.18,ear:.95,eye:[1.05,.03,.004,0],iris:'#2e170b',lip:.75,gap:-.4},
    shirt:'sash',shorts:2,sock:[0,1],socks:0,boot:{base:'#1fa39a',sole:'#f6ead0',toe:'#167d78'}},
  // Straight hair to the eyes, under which he sees everything.
  Adnan:{bn:'আদনান',build:[.95,.98,.97,1.03,1.04],round:[1.13,1.1,.4],skin:'#bd8059',style:'fringe',hair:BLUE,
    face:{wide:1.05,jaw:.75,cheek:1.3,nose:1,ear:.9,chin:.8,eye:[.98,.05,.0046,.06],iris:'#46260f',lip:.5},
    shirt:'plain',shorts:0,sock:[1,1],socks:0,boot:{base:'#d9431f',sole:'#fff6df'}},
  // Tall, his hair tied up in a knot: he was made to keep goal.
  Farhan:{bn:'ফারহান',build:[1.06,1.05,1.05,.97,1.04],round:[.99,1.02,0],skin:'#a96c4b',style:'knot',hair:DARK,band:'#ffd23e',
    face:{wide:.97,jaw:1.15,cheek:.7,nose:1.08,ear:1.05,long:1.04,chin:1.2,eye:[.96,.09,.0046,.14],iris:'#3a1f10',lip:.6,plaster:[-.03,.052,.3]},
    shirt:'vee',shorts:1,sock:[1,0],socks:0,boot:{base:'#f3ece0',sole:'#30263f',toe:'#7a45b8'}},
  // Broad shoulders, his hair cropped short, a first moustache.
  Abdur:{bn:'আবদুর',build:[1.01,1.03,1.02,.97,1.1],round:[1.1,1.17,0],skin:'#7f5036',style:'buzz',hair:BLACK,
    face:{wide:1.02,jaw:.72,cheek:.7,nose:1.2,ear:1,long:1.02,chin:1.5,eye:[.92,.02,.0052,.12],iris:'#26140a',lip:.7,fuzz:.8},
    shirt:'plain',shorts:1,sock:[1,1],socks:1,boot:{base:'#2a2730',sole:'#f2ead8',toe:'#e2462f'},pads:'#26232b'},
  // Spikes with yellow tips. His mother does not know yet.
  Ayon:{bn:'অয়ন',build:[1.02,.98,1,1,.97],round:[.9,.92,0],skin:'#cf9a70',style:'spikes',hair:[...DARK,'#d8a04a'],
    face:{wide:.96,jaw:1.25,cheek:.7,nose:.9,ear:1.08,chin:.9,eye:[1.04,.1,.0036,.1],iris:'#6b4020',lip:.4,brace:true},
    shirt:'vee',shorts:2,sock:[1,1],socks:2,boot:{base:'#e2462f',sole:'#fff6df',toe:'#f4b41e',lace:'#fff6df'}},
  // Wavy hair to the neck, held by a thin band: the one with the best goals.
  Anik:{bn:'অনীক',build:[1.04,1.02,1.03,.98,1.05],round:[.96,1.05,0],skin:'#b97d58',style:'waves',hair:WARM,band:'#f3ece0',
    face:{wide:.98,jaw:.95,cheek:.6,nose:1.02,ear:.95,long:1.03,chin:1.3,eye:[.95,.06,.0046,.1],iris:'#5a3a1c',lip:.55,mole:[-.052,-.066]},
    shirt:'plain',shorts:1,sock:[1,1],socks:1,boot:{base:'#f6d23b',sole:'#2b2230',toe:'#2b2230'},tights:COAL},
  // The biggest of them all, and the gentlest. His flat top is cut with a ruler.
  Humayun:{bn:'হুমায়ুন',build:[1.05,1.07,1.05,1,1.09],round:[1.17,1.15,.35],skin:'#6f452f',style:'flat',hair:BLACK,
    face:{wide:1.03,jaw:.65,cheek:1.1,nose:1.25,ear:1.02,chin:1.2,eye:[1,-.04,.0046,-.1],iris:'#22120a',lip:.85},
    shirt:'plain',shorts:0,sock:[1,1],socks:0,boot:{base:'#f3ece0',sole:'#8a6b4a',toe:'#2c62c9',lace:'#2c62c9'}},
  // ---- The girls
  // Two looped plaits with red ribbons, a red dot on her brow. Do not let the plaits fool you.
  Mim:{bn:'মীম',girl:true,build:[.92,.95,.94,1.06,.92],round:[.91,.91,0],skin:'#c98f68',style:'plaits',hair:BLACK,ribbon:'#e0262e',studs:'#f2c23a',
    face:{wide:1.03,jaw:.85,cheek:1.35,nose:.85,ear:.95,long:.97,chin:.7,eye:[1.13,.03,.0032,-.05],iris:'#3b2010',lip:.6,lash:.7,tip:'#c8202c'},
    shirt:'plain',shorts:0,sock:[1,1],socks:2,boot:{base:'#f3ece0',sole:'#d8cbb0',lace:'#e0262e'},tights:NAVY,bangles:['#e0262e','#f2c23a','#e0262e']},
  // The fastest legs of the lane, her hair in a high tail that flies behind her.
  Nila:{bn:'নীলা',girl:true,build:[1.075,1,1.04,.97,.98],round:[.89,.98,0],skin:'#a8704c',style:'pony',hair:DARK,ribbon:'#2f7fe0',
    face:{wide:.95,jaw:1.15,cheek:.75,nose:.95,ear:.95,long:1.03,chin:1.1,eye:[1.04,.13,.0034,.12],iris:'#4a2812',lip:.65,lash:.6},
    shirt:'vee',shorts:1,sock:[1,1],socks:1,boot:{base:'#2f7fe0',sole:'#fff6df',toe:'#ffd23e'}},
  // One long plait over her shoulder with a marigold in it, and her orna knotted out of the way.
  Rupa:{bn:'রূপা',girl:true,build:[1,.98,.98,1.01,.95],round:[.95,.95,0],skin:'#b67c56',style:'braid',hair:WARM,flower:'#f59a1c',ribbon:'#f59a1c',orna:['#f2b51d','#c8262c'],
    face:{wide:1,jaw:1.05,cheek:1.05,nose:.92,ear:.92,eye:[1.08,.05,.0034,-.02],iris:'#54301a',lip:.75,lash:.8,mole:[.034,-.088]},
    shirt:'plain',shorts:2,sock:[0,0],socks:2,boot:{base:'#c8262c',sole:'#fff1d0'},tights:PLUM,bangles:['#1f9a5a','#1f9a5a']},
  // Small and silent, a bob as straight as her passes.
  Jui:{bn:'জুঁই',girl:true,build:[.95,.96,.96,1.03,.92],round:[.87,.88,0],skin:'#dba982',style:'bob',hair:BLACK,
    face:{wide:1,jaw:.95,cheek:1.15,nose:.82,ear:.9,long:.98,chin:.8,eye:[1.08,-.02,.003,-.08],iris:'#2e1a10',lip:.5,lash:.5,freckles:1},
    shirt:'plain',shorts:0,sock:[1,1],socks:0,boot:{base:'#8f5bcb',sole:'#fff6df',lace:'#fff6df'},tights:COAL},
  // A cloud of curls behind a wide yellow band. She sings while she dribbles.
  Tithi:{bn:'তিথি',girl:true,build:[1.01,1,1,1,1],round:[1.03,1.05,.1],skin:'#7a4a32',style:'cloud',hair:BLACK,band:'#ffcf33',studs:'#ffcf33',
    face:{wide:1.01,jaw:.9,cheek:1.2,nose:1.12,ear:.95,chin:.9,eye:[1.1,.06,.0036,0],iris:'#26130a',lip:.95,lash:.75},
    shirt:'sash',shorts:2,sock:[1,0],socks:0,boot:{base:'#ffcf33',sole:'#2b2230',toe:'#e2462f'},pads:'#f3ece0'},
  // Big round glasses, a tail at the side, and she counts every angle before she shoots.
  Oishi:{bn:'ঐশী',girl:true,build:[1.04,1.02,1.03,.99,.95],round:[.89,.9,0],skin:'#c08a60',style:'side',hair:BROWN,ribbon:'#ff7a3d',glasses:'#c8262c',
    face:{wide:.97,jaw:1.1,cheek:.9,nose:.95,ear:.98,long:1.02,eye:[1.02,-.03,.0032,-.08],iris:'#5b3820',lip:.6,lash:.5,brace:true},
    shirt:'vee',shorts:0,sock:[1,1],socks:1,boot:{base:'#1fa39a',sole:'#fff6df',lace:'#ff7a3d'},tights:NAVY},
  // A scarf in the colours of the team, long sleeves, and the hardest tackle of them all.
  Sadia:{bn:'সাদিয়া',girl:true,build:[1,1.01,1,1,.98],round:[1,1,0],skin:'#cc9268',style:'scarf',hair:DARK,scarf:true,
    face:{wide:1,jaw:.95,cheek:1.1,nose:.95,ear:.9,eye:[1.06,.08,.0036,.08],iris:'#4d2c15',lip:.65,lash:.75},
    shirt:'plain',shorts:1,sock:[1,1],socks:1,boot:{base:'#f3ece0',sole:'#2b2230',toe:'#1f9a5a'},tights:COAL,sleeves:COAL},
  // Two buns, two dimples, and a shoulder that nobody gets past.
  Keya:{bn:'কেয়া',girl:true,build:[.94,.97,.96,1.05,1.01],round:[1.19,1.17,.7],skin:'#d6a077',style:'puffs',hair:WARM,ribbon:'#ff5f8f',
    face:{wide:1.08,jaw:.6,cheek:1.75,nose:.95,ear:.95,long:.97,chin:.6,eye:[1.06,.02,.0034,-.04],iris:'#4d2a14',lip:.6,lash:.6,gap:.3},
    shirt:'vee',shorts:2,sock:[1,1],socks:0,boot:{base:'#ff5f8f',sole:'#fff6df'},tights:PLUM},
  // Hair cropped like her brother's, a plaster on her nose. She climbs every wall the ball goes over.
  Bristi:{bn:'বৃষ্টি',girl:true,build:[.97,.99,1,1.01,1.03],round:[1.04,1.09,0],skin:'#96603f',style:'pixie',hair:HENNA,studs:'#e9eef5',
    face:{wide:1.01,jaw:.9,cheek:.9,nose:1,ear:1.05,eye:[1,.12,.0044,.18],iris:'#4a2511',lip:.6,lash:.35,plaster:[0,-.036,.06]},
    shirt:'sash',shorts:1,sock:[0,1],socks:2,boot:{base:'#2a2730',sole:'#f4b41e',lace:'#f4b41e'},tape:1},
  // Half of it tied up, half of it loose, and a hibiscus behind her ear.
  Lamia:{bn:'লামিয়া',girl:true,build:[1.02,.99,1,1,.95],round:[.93,.93,0],skin:'#bf8259',style:'half',hair:HENNA,flower:'#e0262e',ribbon:'#ffd23e',
    face:{wide:.97,jaw:1.2,cheek:.95,nose:.9,ear:.92,long:1.01,eye:[1.09,.09,.0032,.02],iris:'#5e3418',lip:.8,lash:.9},
    shirt:'plain',shorts:0,sock:[1,1],socks:0,boot:{base:'#f59a1c',sole:'#fff6df',toe:'#e0262e'},tights:COAL,bangles:['#ffd23e','#e0262e','#ffd23e']},
  // All arms and legs, her cap pulled down and her hair through the back of it.
  Toma:{bn:'তমা',girl:true,build:[1.06,.99,1.05,1,.95],round:[.87,.88,0],skin:'#d3a078',style:'visor',hair:BROWN,cap:{base:'#e2462f',trim:'#fff1d0'},
    face:{wide:.96,jaw:1.15,cheek:.8,nose:.98,ear:1,long:1.03,eye:[1.02,.04,.0036,.04],iris:'#5f4522',lip:.5,lash:.4,freckles:1,gap:-.3},
    shirt:'vee',shorts:2,sock:[1,1],socks:2,boot:{base:'#2c62c9',sole:'#fff6df',toe:'#fff6df'},sleeves:NAVY},
  // A bun with a string of jasmine round it. In goal she reaches everything.
  Priya:{bn:'প্রিয়া',girl:true,build:[1.06,1.04,1.06,.98,1],round:[.97,.99,0],skin:'#8d5b3e',style:'garland',hair:BLACK,flower:'#fff8ea',studs:'#f2c23a',
    face:{wide:.98,jaw:1.05,cheek:.9,nose:1.05,ear:.95,long:1.03,chin:1.1,eye:[1.07,.07,.0036,.02],iris:'#2b160b',lip:.85,lash:.85,tip:'#8f1424'},
    shirt:'plain',shorts:1,sock:[1,1],socks:1,boot:{base:'#f2c23a',sole:'#2b2230'},tights:NAVY},
  // Long open hair in soft waves and a lilac bow in it. She smiles at you, and the ball is gone.
  Suhi:{bn:'সুহি',girl:true,build:[.98,.97,.98,1.02,.93],round:[.91,.92,0],skin:'#cb9269',style:'open',hair:['#2a1814','#552f1f','#935a34'],ribbon:'#a878ea',studs:'#e9eef5',
    face:{wide:1,jaw:1,cheek:1.2,nose:.86,ear:.92,long:.99,chin:.85,eye:[1.12,.09,.0032,-.02],iris:'#6a3d1c',lip:.75,lash:.9,mole:[-.046,-.050]},
    shirt:'sash',shorts:0,sock:[1,1],socks:2,boot:{base:'#a878ea',sole:'#fff6df',toe:'#ffd23e',lace:'#fff6df'},tights:PLUM,bangles:['#a878ea','#ffd23e','#a878ea']}
}
// Which way each lock of hair falls follows from this number.
Object.values(CAST).forEach((c,i)=>c.seed=i*7+3)
/** So many names has a match: five outfield places for each team, then the two goalkeepers. The game's three outfield players use the first three. */
export const PLACES=12
const all=Object.keys(CAST),girls=all.filter(n=>CAST[n].girl),boys=all.filter(n=>!CAST[n].girl)
const mixed=list=>{list=[...list];for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
/** Deals out the names for a match. Of the four that a side plays with two are girls and two are boys, in any places. had: who is taken last. */
export function lineup(had=new Set){
  const next=list=>mixed(list).sort((a,b)=>had.has(b)-had.has(a)),her=next(girls),his=next(boys),out=Array(PLACES)
  for(const team of [0,1])mixed([team*5,team*5+1,team*5+2,10+team]).forEach((place,i)=>out[place]=(i%2?her:his).pop())
  const rest=mixed([...her,...his]);for(let i=0;i<PLACES;i++)out[i]??=rest.pop()
  return out
}
/**
 * The same for the matches on one device, one after the other: nobody plays a second time before all the others have had their turn, and
 * whoever has joined the list since the last match (the last one in it) begins in the green team.
 * turns: {had, known} is kept from match to match. had: who has had his turn, known: how many names there were.
 */
export function deal(turns){
  const had=new Set(Array.isArray(turns.had)?turns.had.filter(n=>all.includes(n)):[]),out=lineup(had),swap=(a,b)=>{[out[a],out[b]]=[out[b],out[a]]}
  if(turns.known!==all.length){
    // In the place of one like her or him, so that there are two and two again.
    const joined=all.at(-1),like=[0,1,2,10].find(i=>girls.includes(out[i])===girls.includes(joined)),at=out.indexOf(joined)
    if(at<0)out[like]=joined;else swap(at,like)
    swap(like,0);turns.known=all.length
  }
  const now=[0,1,2,5,6,7,10,11].map(i=>out[i]);for(const n of now)had.add(n)
  for(const list of [girls,boys])if(list.every(n=>had.has(n)))for(const n of list)if(!now.includes(n))had.delete(n)
  turns.had=[...had];return out
}
/** The one of that name. Somebody unknown, from another version of the game, looks like one of ours, and always like the same one. only: then nobody. */
export function whois(name,only=false){
  if(Object.hasOwn(CAST,name))return CAST[name]
  if(only)return null
  let n=0;for(const c of String(name))n=n*31+c.codePointAt(0)>>>0;return CAST[all[n%all.length]]
}
