// Single-track baseline H.264, one media chunk, one sample per frame.
import fs from 'node:fs'
export function saveVideo(url,config,frames,fps,w,h){
  const bin=Buffer.concat,word=(v)=>Buffer.from([v>>8,v&255]),u=(v)=>bin([word(v>>>16),word(v)]),s=t=>Buffer.from(t,'ascii')
  const box=(tag,...data)=>{const a=bin(data);return bin([u(a.length+8),s(tag),a])}
  const z=Buffer.alloc,full=(tag,...data)=>box(tag,u(0),...data)
  const ftyp=box('ftyp',s('isom'),u(512),s('isomiso2avc1mp41'))
  const mdat=box('mdat',...frames.map(f=>f.data))
  const matrix=bin([u(65536),u(0),u(0),u(0),u(65536),u(0),u(0),u(0),u(1073741824)])
  const n=frames.length,num=u(n),clock=bin([u(fps),num]),size=bin([word(w),word(h)])
  const header=full('mvhd',z(8),clock,u(65536),word(256),z(10),matrix,z(24),u(2))
  const trak=box('tkhd',u(7),z(8),u(1),u(0),num,z(16),matrix,u(w<<16),u(h<<16))
  const mdhd=full('mdhd',z(8),clock,word(0x55c4),word(0))
  const hdlr=full('hdlr',u(0),s('vide'),z(12),s('VideoHandler'),z(1))
  const vmhd=box('vmhd',u(1),z(8))
  const dinf=box('dinf',full('dref',u(1),box('url ',u(1))))
  const codec=box('avc1',z(6),word(1),z(16),size,u(72<<16),u(72<<16),u(0),word(1),z(32),word(24),word(65535),box('avcC',config))
  const keys=frames.flatMap((f,i)=>f.key?[u(i+1)]:[])
  const table=box('stbl',full('stsd',u(1),codec),full('stts',u(1),num,u(1)),full('stss',u(keys.length),...keys),
    full('stsc',u(1),u(1),num,u(1)),full('stsz',u(0),num,...frames.map(f=>u(f.data.length))),full('stco',u(1),u(ftyp.length+8)))
  const media=box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,table))
  const moov=box('moov',header,box('trak',trak,media))
  fs.writeFileSync(url,bin([ftyp,mdat,moov]))
}
