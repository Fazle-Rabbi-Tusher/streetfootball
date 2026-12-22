// Online play. The host simulates the match and sends 30 snapshots a second.
// The guest sends its controls and draws a smoothed copy of the host's state.
const PF=['x','z','vx','vz','angle','phase','kick','strikeFoot','contact','volley','scoop','roll','rollSide','feint','lunging','stun','tap','foot','touchZ','touchX','energy','dive','diveZ','head','bike','diveY','grab','hands']
const kinds=['','shot','pass','lob','flick','volley','head','bicycle']
const r=v=>Math.round((+v||0)*1000)/1000
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function pack(g,arg){
  return arg===g.b?['b']:arg&&typeof arg==='object'?['p',arg.i]:['n',arg??0]
}
export function encode(g,ev){
  const idx=p=>p?p.i:-1,b=g.b,c=g.ch
  return {t:'s',
    g:[g.phase,r(g.time),g.delay===Infinity?99:r(g.delay),g.kickoff,g.goalTeam??-1,g.points[0],g.points[1],idx(g.owner),idx(g.receiver),idx(g.users[0]),idx(g.users[1]),+c[0].on,r(c[0].v),+c[1].on,r(c[1].v),r(g.elapsed)],
    b:[b.x,b.y,b.z,b.vx,b.vy,b.vz,b.spin].map(r).concat(+!!b.shot),
    p:g.players.map(p=>PF.map(f=>r(p[f])).concat(kinds.indexOf(p.kind))),
    air:g.air?[g.air.type,r(g.air.tx),r(g.air.tz)]:0,
    pend:g.pending?[g.pending.p.i,r(g.pending.prep),g.pending.a]:0,
    vol:g.volley?[g.volley.p.i,g.volley.kind||'volley']:0,
    rip:g.ripple?[g.ripple.x,g.ripple.y,g.ripple.z,g.ripple.time,g.ripple.power].map(r):0,
    st:g.phase==='end'?[g.stats,g.volleys,g.lobs,g.headers,g.bikes,g.saves]:0,
    ev}
}
// Apply a snapshot. Positions become targets that tick() eases toward.
export function decode(g,s){
  const [phase,time,delay,kickoff,goalTeam,p0,p1,owner,receiver,u0,u1,c0,v0,c1,v1,elapsed]=s.g
  const P=i=>i<0?null:g.players[i],n=g.net||(g.net={age:0,gap:1/30,pt:g.players.map(()=>null),bt:null})
  const jump=phase==='ready'&&g.phase!=='ready'||!n.bt
  Object.assign(g,{phase,time,delay,kickoff,goalTeam,elapsed,owner:P(owner),receiver:P(receiver),users:[P(u0),P(u1)]})
  g.points=[p0,p1];g.ch[0].on=!!c0;g.ch[0].v=v0;g.ch[1].on=!!c1;g.ch[1].v=v1
  const [x,y,z,vx,vy,vz,spin,shot]=s.b
  Object.assign(g.b,{vx,vy,vz,spin,shot:!!shot})
  n.bt={x,y,z}
  if(jump)Object.assign(g.b,n.bt)
  n.gap=Math.min(.2,Math.max(1/60,n.age));n.age=0
  for(const [i,row] of s.p.entries()){
    const p=g.players[i],old=n.pt[i]
    const t={x:row[0],z:row[1],angle:row[4],phase:row[5]}
    t.rate=old?Math.max(0,t.phase-old.phase)/n.gap:0
    n.pt[i]=t
    for(const [j,f] of PF.entries())if(j>1&&j!==4&&j!==5)p[f]=row[j]
    p.kind=kinds[row[PF.length]]||''
    if(jump||Math.hypot(t.x-p.x,t.z-p.z)>2.5)Object.assign(p,{x:t.x,z:t.z,angle:t.angle,phase:t.phase})
  }
  g.air=s.air?{type:s.air[0],tx:s.air[1],tz:s.air[2]}:null
  g.pending=s.pend?{p:P(s.pend[0]),prep:s.pend[1],a:s.pend[2]}:null
  g.volley=s.vol?{p:P(s.vol[0]),kind:s.vol[1]}:null
  g.ripple=s.rip?{x:s.rip[0],y:s.rip[1],z:s.rip[2],time:s.rip[3],power:s.rip[4]}:null
  if(s.st)[g.stats,g.volleys,g.lobs,g.headers,g.bikes,g.saves]=s.st
}
export function tick(g,dt){
  const n=g.net
  if(!n?.bt)return
  n.age+=dt
  const lead=Math.min(n.age,.12),k=1-Math.exp(-dt*22),live=g.phase==='play'||g.phase==='goal'
  for(const [i,p] of g.players.entries()){
    const t=n.pt[i]
    if(!t)continue
    p.x+=(t.x+(live?p.vx*lead:0)-p.x)*k;p.z+=(t.z+(live?p.vz*lead:0)-p.z)*k
    p.angle+=wrap(t.angle-p.angle)*k
    p.phase+=(t.phase+t.rate*lead-p.phase)*k
  }
  const b=g.b,t=n.bt,air=t.y>.15
  b.x+=(t.x+(live?b.vx*lead:0)-b.x)*k;b.z+=(t.z+(live?b.vz*lead:0)-b.z)*k
  b.y+=(Math.max(.137,t.y+(live&&air?b.vy*lead-4.9*lead*lead:0))-b.y)*k
}
export class Link{
  constructor(on){this.on=on;this.role=null;this.code='';this.k2={x:0,z:0};this.ev=[];this.steps=0}
  get live(){return this.ws?.readyState===1}
  open(url){
    this.close()
    return new Promise((ok,fail)=>{
      let ws
      try{ws=this.ws=new WebSocket(url)}catch(e){fail(e);return}
      ws.onopen=()=>ok()
      ws.onerror=()=>fail(Error('offline'))
      ws.onclose=()=>{if(this.ws===ws){this.ws=null;const was=this.role;this.role=null;this.on('closed',was)}}
      ws.onmessage=e=>{
        let m
        try{m=JSON.parse(e.data)}catch{return}
        if(m.t==='start'){this.role=m.role;this.k2={x:0,z:0};this.ev=[]}
        if(m.t==='i'&&this.role==='host'){const [x,z,sprint,close]=m.k;this.k2={x:+x||0,z:+z||0,sprint:!!sprint,close:!!close};return}
        this.on(m.t,m)
      }
    })
  }
  send(m){if(this.live&&this.ws.bufferedAmount<200000)this.ws.send(JSON.stringify(m))}
  close(){const ws=this.ws;this.ws=null;this.role=null;try{ws?.close()}catch{}}
}
