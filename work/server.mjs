// Online room server for Goli Football. No dependencies: plain Node HTTP plus a small WebSocket relay.
// It pairs two players (by room code or quick match), then forwards their messages to each other.
// The match itself runs in the host player's browser, so one small server carries many matches.
//   node server.mjs            listens on http://localhost:8787 and serves the game page too
//   PORT=3000 MAX_PLAYERS=400 node server.mjs
//   LAG_MS=150 node server.mjs  delays every relayed message, to try the game against a distant server
import http from 'node:http'
import fs from 'node:fs'
import crypto from 'node:crypto'
import {fileURLToPath} from 'node:url'
const PORT=+process.env.PORT||8787,MAX=+process.env.MAX_PLAYERS||400
const MAX_FRAME=32768,RATE=150,IDLE=45000,LAG=+process.env.LAG_MS||0
const here=f=>fileURLToPath(new URL(f,import.meta.url))
const page=['dist/Goli Football.html','../outputs/Goli Football.html'].map(here).find(f=>fs.existsSync(f))
const clients=new Set(),rooms=new Map()
// Everyone who has the game open: in a menu, against the computer or online. Each open page says
// "here" every 15 seconds with a random id it made up for that visit, and an id not heard from for
// 40 seconds is gone. Nothing about the player is kept: no name, no address.
const present=new Map(),STALE=+process.env.STALE_MS||40000,MAX_PRESENT=20000
let tally=null,tallied=0
function count(){
  const now=Date.now()
  if(!tally||now-tallied>1000){
    let playing=0
    for(const [id,p] of present){
      if(now-p.t>STALE)present.delete(id)
      else if(p.s)playing++
    }
    tally={online:Math.max(present.size,clients.size),playing,players:clients.size,matches:[...clients].filter(c=>c.peer).length/2,rooms:rooms.size,max:MAX}
    tallied=now
  }
  return tally
}
let waiting=null
// What sits beside the page: the home-screen icon, app details and the films that open the title page.
const kinds={png:'image/png',webmanifest:'application/manifest+json',mp4:'video/mp4'},beside=here('assets/app/')
const extras=Object.fromEntries((fs.existsSync(beside)?fs.readdirSync(beside):[]).filter(f=>kinds[f.split('.').pop()]).map(f=>['/'+f,kinds[f.split('.').pop()]]))
// An iPhone asks for a film in pieces, and shows it only if it gets them.
function hand(req,res,path){
  const file=beside+path.slice(1),all=fs.statSync(file).size,ask=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||''),part=ask&&(ask[1]||ask[2])
  const from=!part?0:ask[1]?+ask[1]:Math.max(0,all-+ask[2]),to=part&&ask[1]&&ask[2]?Math.min(all-1,+ask[2]):all-1
  if(from>to){res.writeHead(416,{'Content-Range':'bytes */'+all});return res.end()}
  res.writeHead(part?206:200,{'Content-Type':extras[path],'Content-Length':to-from+1,'Accept-Ranges':'bytes','Cache-Control':'max-age=3600',...(part&&{'Content-Range':`bytes ${from}-${to}/${all}`})})
  fs.createReadStream(file,{start:from,end:to}).pipe(res)
}
const server=http.createServer((req,res)=>{
  const cors={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}
  const [path,search='']=req.url.split('?')
  if(path==='/here'||path==='/bye'){
    const q=new URLSearchParams(search),id=q.get('id')||''
    if(/^[a-z0-9]{8,20}$/.test(id)){
      if(path==='/bye')present.delete(id)
      else if(present.has(id)||present.size<MAX_PRESENT)present.set(id,{t:Date.now(),s:q.get('s')==='1'?1:0})
      tally=null
    }
    res.writeHead(200,{...cors,'Content-Type':'application/json'})
    res.end(JSON.stringify(count()))
  }else if(req.url==='/health'){
    res.writeHead(200,{...cors,'Content-Type':'application/json'})
    res.end(JSON.stringify(count()))
  }else if((req.url==='/'||req.url.startsWith('/?'))&&page){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
    fs.createReadStream(page).pipe(res)
  }else if(Object.hasOwn(extras,path)){
    hand(req,res,path)
  }else{res.writeHead(404,cors);res.end('Not found')}
})
function frame(data,opcode=1){
  const body=Buffer.isBuffer(data)?data:Buffer.from(data),n=body.length
  const head=n<126?Buffer.from([128|opcode,n]):n<65536?Buffer.from([128|opcode,126,n>>8,n&255]):null
  if(head)return Buffer.concat([head,body])
  const big=Buffer.alloc(10);big[0]=128|opcode;big[1]=127;big.writeBigUInt64BE(BigInt(n),2)
  return Buffer.concat([big,body])
}
const send=(c,obj)=>{if(!c.socket.destroyed)c.socket.write(frame(JSON.stringify(obj)))}
function code(){
  const letters='ABCDEFGHJKLMNPQRSTUVWXYZ'
  for(;;){
    let s=''
    for(let i=0;i<4;i++)s+=letters[crypto.randomInt(letters.length)]
    if(!rooms.has(s))return s
  }
}
function pair(host,guest){
  host.peer=guest;guest.peer=host
  send(host,{t:'start',role:'host'});send(guest,{t:'start',role:'guest'})
}
function leave(c){
  if(!clients.delete(c))return
  if(waiting===c)waiting=null
  if(c.room){rooms.delete(c.room);c.room=null}
  if(c.peer){const p=c.peer;p.peer=null;c.peer=null;send(p,{t:'left'})}
  c.socket.destroy()
}
function lobby(c,text){
  let m
  try{m=JSON.parse(text)}catch{return}
  if(c.room){rooms.delete(c.room);c.room=null}
  if(waiting===c)waiting=null
  if(m.t==='host'){
    c.room=code();rooms.set(c.room,c);send(c,{t:'room',code:c.room})
  }else if(m.t==='join'){
    const host=rooms.get(String(m.code||'').toUpperCase().trim())
    if(!host||host===c)return send(c,{t:'error',msg:'Room not found'})
    rooms.delete(host.room);host.room=null;pair(host,c)
  }else if(m.t==='quick'){
    if(waiting&&waiting!==c&&clients.has(waiting)){const host=waiting;waiting=null;pair(host,c)}
    else{waiting=c;send(c,{t:'wait'})}
  }else if(m.t==='cancel')send(c,{t:'idle'})
}
function message(c,opcode,body){
  c.seen=Date.now()
  if(opcode===8)return leave(c)
  if(opcode===9)return c.socket.write(frame(body,10))
  if(opcode!==1)return
  // A simple per-second cap keeps one bad client from flooding its opponent.
  const second=Math.floor(c.seen/1000)
  if(second!==c.second){c.second=second;c.count=0}
  if(++c.count>RATE)return
  if(c.peer){
    // Drop updates for an opponent whose connection has stalled instead of queueing them.
    const to=c.peer,out=frame(body),go=()=>{if(to.socket.writable&&to.socket.writableLength<1<<20)to.socket.write(out)}
    if(LAG)setTimeout(go,LAG);else go()
  }else lobby(c,body.toString())
}
server.on('upgrade',(req,socket)=>{
  const key=req.headers['sec-websocket-key']
  if(!key||(req.headers.upgrade||'').toLowerCase()!=='websocket'||clients.size>=MAX){
    socket.end('HTTP/1.1 '+(key?'503 Service Unavailable':'400 Bad Request')+'\r\n\r\n');return
  }
  const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n')
  socket.setNoDelay(true)
  const c={socket,peer:null,room:null,seen:Date.now(),second:0,count:0,buf:Buffer.alloc(0),parts:[]}
  clients.add(c)
  socket.on('data',chunk=>{
    c.buf=c.buf.length?Buffer.concat([c.buf,chunk]):chunk
    for(;;){
      const b=c.buf
      if(b.length<2)return
      let n=b[1]&127,at=2
      if(n===126){if(b.length<4)return;n=b.readUInt16BE(2);at=4}
      else if(n===127){if(b.length<10)return;const big=b.readBigUInt64BE(2);if(big>BigInt(MAX_FRAME))return leave(c);n=Number(big);at=10}
      if(n>MAX_FRAME||!(b[1]&128))return leave(c)
      if(b.length<at+4+n)return
      const mask=b.subarray(at,at+4),body=Buffer.from(b.subarray(at+4,at+4+n))
      for(let i=0;i<n;i++)body[i]^=mask[i&3]
      c.buf=b.subarray(at+4+n)
      const fin=b[0]&128,opcode=b[0]&15
      if(opcode===0||!fin){
        c.parts.push(body)
        if(c.parts.reduce((s,p)=>s+p.length,0)>MAX_FRAME)return leave(c)
        if(opcode)c.kind=opcode
        if(fin){message(c,c.kind,Buffer.concat(c.parts));c.parts=[]}
      }else message(c,opcode,body)
      if(!clients.has(c))return
    }
  })
  socket.on('close',()=>leave(c));socket.on('error',()=>leave(c))
})
setInterval(()=>{
  const now=Date.now()
  for(const c of clients){
    if(now-c.seen>IDLE)leave(c)
    else if(!c.socket.destroyed)c.socket.write(frame('',9))
  }
},15000).unref()
server.listen(PORT,()=>console.log('Goli Football server on http://localhost:'+PORT+'  (up to '+MAX+' players)'))
