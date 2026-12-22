// Load check for the room server: pairs of fake players exchanging match traffic.
//   node loadtest.mjs [players=100] [seconds=6] [url=ws://localhost:8787]
const players=+process.argv[2]||100,seconds=+process.argv[3]||6,url=process.argv[4]||'ws://localhost:8787'
const snapshot='x'.repeat(2400)
let paired=0,sent=0,got=0,lag=0,worst=0,errors=0
const open=()=>new Promise((ok,fail)=>{const ws=new WebSocket(url);ws.onopen=()=>ok(ws);ws.onerror=()=>{errors++;fail(Error('connect'))}})
const all=[]
for(let i=0;i<players/2;i++){
  const host=await open(),guest=await open();all.push(host,guest)
  await new Promise(done=>{
    host.onmessage=e=>{
      const m=JSON.parse(e.data)
      if(m.t==='room')guest.send(JSON.stringify({t:'join',code:m.code}))
      if(m.t==='start'){paired++;done()}
    }
    host.send(JSON.stringify({t:'host'}))
  })
  const count=e=>{const m=JSON.parse(e.data);if(m.at){got++;const d=performance.now()-m.at;lag+=d;worst=Math.max(worst,d)}}
  host.onmessage=count;guest.onmessage=count
}
console.log(paired+' matches paired ('+all.length+' players). Sending match traffic for '+seconds+' s...')
const timer=setInterval(()=>{
  for(let i=0;i<all.length;i+=2){
    all[i].send(JSON.stringify({t:'s',at:performance.now(),pad:snapshot}));all[i+1].send(JSON.stringify({t:'i',at:performance.now(),k:[1,0,0,0]}));sent+=2
  }
},1000/30)
await new Promise(r=>setTimeout(r,seconds*1000))
clearInterval(timer)
await new Promise(r=>setTimeout(r,500))
console.log({sent,delivered:got,lost:sent-got,averageDelayMs:+(lag/got).toFixed(2),worstDelayMs:+worst.toFixed(1),errors})
for(const ws of all)ws.close()
if(got<sent*.995||errors)process.exitCode=1
