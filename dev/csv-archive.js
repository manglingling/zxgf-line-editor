// Standalone ZIP (stored entries) for offline use. Project limits keep offsets below 4 GiB.
function csvArchive(lines,toText){
 const encoder=new TextEncoder(),files=[],directory=[],names=new Set();
 const table=Uint32Array.from({length:256},(_,i)=>{
  for(let bit=0;bit<8;bit++)i=(i>>>1)^((i&1)?0xedb88320:0);
  return i
 });
 const now=new Date(),date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
 let offset=0,dirLength=0;
 for(const line of lines){
  let base=line.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[ .]+$/g,'')||(toText?'曲面':'折线');
  if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(base))base='_'+base;
  let name=base;
  for(let n=2;names.has(name.toLowerCase());n++)name=base+' ('+n+')';
  names.add(name.toLowerCase());
  const path=encoder.encode(name+'.csv'),data=encoder.encode('\uFEFF'+(toText?toText(line):csv(line.p)));
  let crc=0xffffffff;
  for(const byte of data)crc=(crc>>>8)^table[(crc^byte)&255];
  const local=new DataView(new ArrayBuffer(30)),entry=new DataView(new ArrayBuffer(46));
  local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(6,0x800,true);
  local.setUint16(10,time,true);local.setUint16(12,date,true);local.setUint32(14,~crc,true);
  local.setUint32(18,data.length,true);local.setUint32(22,data.length,true);local.setUint16(26,path.length,true);
  entry.setUint32(0,0x02014b50,true);entry.setUint16(4,20,true);
  new Uint8Array(entry.buffer).set(new Uint8Array(local.buffer,4),6);
  entry.setUint32(42,offset,true);
  files.push(local,path,data);directory.push(entry,path);
  offset+=30+path.length+data.length;dirLength+=46+path.length
 }
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,lines.length,true);end.setUint16(10,lines.length,true);
 end.setUint32(12,dirLength,true);end.setUint32(16,offset,true);
 return new Blob([...files,...directory,end],{type:'application/zip'})
}
