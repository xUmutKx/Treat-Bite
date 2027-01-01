// Blorb container reading/writing. `rd(off,len)` may be sync or async.
export const u32=(d,o)=>((d[o]<<24|d[o+1]<<16|d[o+2]<<8|d[o+3])>>>0);
export const tag=(d,o)=>String.fromCharCode(d[o],d[o+1],d[o+2],d[o+3]);
const w32=v=>[v>>>24&255,v>>>16&255,v>>>8&255,v&255];
export const chunkHead=(t,l)=>new Uint8Array([...[...t].map(c=>c.charCodeAt(0)),...w32(l)]);
// index = {blorb, size, story:[off,len], res:[[usage,num,type,off,len]], other:[[type,off,len]]}  (off = start of data)
export async function indexBlorb(rd,size,onp){
  const h=await rd(0,12);if(tag(h,0)==='Glul')return{blorb:false,size,story:[0,size],res:[],other:[]};
  if(tag(h,0)!=='FORM'||tag(h,8)!=='IFRS')throw Error('Bu dosya .gblorb / .ulx değil');
  const end=Math.min(size,8+u32(h,4)),byStart=new Map(),res=[],other=[];let p=12,n=0,story=null;
  while(p+8<=end){
    const c=await rd(p,8),t=tag(c,0),l=u32(c,4);
    if(t==='RIdx'){const d=await rd(p+8,l),k=u32(d,0);for(let i=0;i<k;i++){const o=4+i*12;const s=u32(d,o+8);(byStart.get(s)||byStart.set(s,[]).get(s)).push([tag(d,o),u32(d,o+4)])}}
    else{const r=byStart.get(p);const isForm=t==='FORM';const off=isForm?p:p+8,len=isForm?l+8:l;
      if(r)for(const[us,num]of r){if(us==='Exec'){if(t!=='GLUL')throw Error('Bu blorb Glulx oyunu içermiyor ('+t+')');story=[off,len]}else res.push([us,num,t,off,len])}
      else other.push([t,off,len])}
    p+=8+l+(l&1);if(onp&&!(++n&255))onp(p/end);
  }
  if(!story)throw Error('Dosyada oyun (Exec) bulunamadı');return{blorb:true,size,story,res,other};
}
export function imgDims(d){ // null when more bytes are needed / unknown
  if(d.length>24&&d[0]===0x89&&d[1]===0x50)return{w:u32(d,16),h:u32(d,20)};
  if(d[0]===0xff&&d[1]===0xd8){let p=2;while(p+9<d.length){if(d[p]!==0xff){p++;continue}const m=d[p+1];if(m===0xff){p++;continue}if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return{h:d[p+5]<<8|d[p+6],w:d[p+7]<<8|d[p+8]};if(m===1||m>=0xd0&&m<=0xd8){p+=2;continue}p+=2+(d[p+2]<<8|d[p+3])}return null}
  return null;
}
export const mime=t=>({'PNG ':'image/png',JPEG:'image/jpeg',OGGV:'audio/ogg',FORM:'audio/aiff','MOD ':'audio/mod','GIF ':'image/gif',WEBP:'image/webp',TEXT:'text/plain',MP3:'audio/mpeg',WAV:'audio/wav'}[t]||'application/octet-stream');
export const ext=t=>({'PNG ':'.png',JPEG:'.jpg',OGGV:'.ogg',FORM:'.aiff','MOD ':'.mod',TEXT:'.txt',WEBP:'.webp',WAV:'.wav','MP3 ':'.mp3'}[t]||'.bin');
// plan: parts are Uint8Array | Blob | {off,len} (range of the source file)
export function buildBlorb(story,res,other){
  const parts=[],items=[['Exec',0,'GLUL',story],...res],len=x=>x.len??x.size??x.length;const n=items.length;
  let pos=12+8+4+n*12;const idx=[...w32(n)],body=[];
  const add=(t,d)=>{const l=len(d),form=t==='FORM';if(!form)body.push(chunkHead(t,l));body.push(d);if(l&1)body.push(new Uint8Array(1));pos+=(form?0:8)+l+(l&1)};
  for(const[us,num,t,d]of items){idx.push(...[...us].map(c=>c.charCodeAt(0)),...w32(num),...w32(pos));add(t,d)}
  for(const[t,d]of other)add(t,d);
  parts.push(chunkHead('FORM',pos-8),new Uint8Array([73,70,82,83]),chunkHead('RIdx',idx.length),new Uint8Array(idx),...body);return{parts,size:pos};
}
