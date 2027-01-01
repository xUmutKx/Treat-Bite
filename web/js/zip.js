// Minimal zip reader/writer built on the browser's own (De)CompressionStream.
const CT=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[i]=c>>>0}return t})();
const crc=d=>{let c=~0;for(let i=0;i<d.length;i++)c=CT[(c^d[i])&255]^(c>>>8);return~c>>>0};
const pipe=async(d,s)=>new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(s)).arrayBuffer());
export async function unzip(file,onp){
  const d=new Uint8Array(await file.arrayBuffer()),v=new DataView(d.buffer);let e=d.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('Geçerli bir zip değil');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out=[];
  for(let i=0;i<n;i++){
    const fl=v.getUint16(p+8,true),m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true);
    const name=new TextDecoder().decode(d.subarray(p+46,p+46+nl)).replace(/\\/g,'/');p+=46+nl+xl+cl;
    if(name.endsWith('/')||name.startsWith('__MACOSX')||name.split('/').includes('..'))continue;if(fl&1)throw Error('Şifreli zip açılamaz');
    const s=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),raw=d.subarray(s,s+cs);if(m!==0&&m!==8)throw Error('Desteklenmeyen zip sıkıştırması: '+name);
    out.push([name,m?await pipe(raw,new DecompressionStream('deflate-raw')):raw.slice()]);if(onp&&!(i&15))onp(i/n);
  }
  return out;
}
export async function zip(files,onp){
  const parts=[],cen=[];let off=0,k=0;const le=(a)=>{const b=[];for(const[v,n]of a)for(let i=0;i<n;i++)b.push(v>>>(8*i)&255);return new Uint8Array(b)};
  for(const[name,data]of files){const nm=new TextEncoder().encode(name),c=crc(data),z=await pipe(data,new CompressionStream('deflate-raw')),use=z.length<data.length,b=use?z:data;
    const com=[[20,2],[0x800,2],[use?8:0,2],[0,2],[0x21,2],[c,4],[b.length,4],[data.length,4],[nm.length,2],[0,2]];
    parts.push(le([[0x04034b50,4],...com]),nm,b);cen.push(le([[0x02014b50,4],[20,2],...com,[0,2],[0,2],[0,2],[0,4],[off,4]]),nm);off+=30+nm.length+b.length;if(onp&&!(++k&15))onp(k/files.length)}
  const cl=cen.reduce((s,x)=>s+x.length,0);parts.push(...cen,le([[0x06054b50,4],[0,2],[0,2],[files.length,2],[files.length,2],[cl,4],[off,4],[0,2]]));return new Blob(parts,{type:'application/zip'});
}
