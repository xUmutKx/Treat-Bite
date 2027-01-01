// Worker: lists, searches and re-encodes the text strings inside a Glulx story.
let m,dv,tbl,root,addr=[],end=[],text=[],low=null,codes=null,ramstart;const r4=a=>dv.getUint32(a);
function build(){
  ramstart=r4(8);tbl=r4(28);addr=[];end=[];text=[];low=null;codes=null;if(!tbl)return;
  const tl=r4(tbl);root=r4(tbl+8);
  // flatten the Huffman tree into typed arrays for speed
  const L=[],R=[],T=[],V=[],ids=new Map();const walk=[root];ids.set(root,0);let n=1;codes=new Map();const path=new Map([[root,'']]);
  while(walk.length){const a=walk.pop(),i=ids.get(a),t=m[a],p=path.get(a);T[i]=t;L[i]=R[i]=0;V[i]='';
    if(t===0){for(const[k,arr]of[[1,L],[5,R]]){const b=r4(a+k);if(!ids.has(b)){ids.set(b,n++);walk.push(b);path.set(b,p+(k===1?'0':'1'))}arr[i]=ids.get(b)}}
    else if(t===1)codes.set('',p);else if(t===2||t===4){const c=t===2?String.fromCharCode(m[a+1]):String.fromCodePoint(r4(a+1));V[i]=c;if(!codes.has(c)||codes.get(c).length>p.length)codes.set(c,p)}
    else if(t===3){let q=a+1,s='';while(m[q])s+=String.fromCharCode(m[q++]);V[i]=s;if(s.length>1)codes.set(s,p)}else if(t===5){let q=a+1,s='';while(r4(q)){s+=String.fromCodePoint(r4(q));q+=4}V[i]=s;if(s.length>1)codes.set(s,p)}else V[i]='⟨?⟩'}
  let p=tbl+tl,bad=0;
  while(p<ramstart){
    const t=m[p];let s='';const a0=p;
    if(t===0xE1){let a=p+1,bit=0,by=m[a],nd=0,g=0;for(;;){const k=T[nd];if(k===0){nd=(by>>bit)&1?R[nd]:L[nd];if(++bit===8){bit=0;by=m[++a]}if(a>=ramstart){g=1;break}}else if(k===1)break;else{s+=V[nd];nd=0}}if(g)break;p=bit?a+1:a;}
    else if(t===0xE0){let a=p+1;while(m[a])s+=String.fromCharCode(m[a++]);p=a+1}
    else if(t===0xE2){let a=p+4;while(a<ramstart&&r4(a)){const c=r4(a);s+=String.fromCodePoint(c<0x110000?c:63);a+=4}p=a+4}
    else{p++;if(t&&++bad>4096)break;continue}
    if(s.trim()){addr.push(a0);end.push(p);text.push(s)}
  }
}
function encode(s){let b='';const multi=[...codes.keys()].filter(k=>k.length>1).sort((a,b)=>b.length-a.length);for(let i=0;i<s.length;){let hit=null;for(const k of multi)if(s.startsWith(k,i)){hit=k;break}const c=hit||String.fromCodePoint(s.codePointAt(i));const e=codes.get(c);if(e===undefined)return null;b+=e;i+=c.length}b+=codes.get('');const o=new Uint8Array(1+Math.ceil(b.length/8));o[0]=0xE1;for(let i=0;i<b.length;i++)if(b[i]==='1')o[1+(i>>3)]|=1<<(i&7);return o}
onmessage=({data:q})=>{
  try{
    if(q.t==='load'){m=new Uint8Array(q.story);dv=new DataView(m.buffer);build();postMessage({id:q.id,n:addr.length})}
    else if(q.t==='find'){low??=text.map(s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i'));const s=q.q.toLocaleLowerCase('tr').replace(/ı/g,'i'),out=[];let total=0;const only=q.only&&new Set(q.only);
      for(let i=0;i<addr.length;i++){if(only&&!only.has(addr[i]))continue;if(!s||low[i].includes(s)||(q.texts&&q.texts.get(addr[i])?.toLowerCase().includes(s))){if(total>=q.from&&out.length<q.n)out.push([addr[i],text[i]]);total++}}postMessage({id:q.id,out,total})}
    else if(q.t==='patch'){ // write edits that fit into the original space; return the ones that don't
      const c=m.slice(),rest=[];let fit=0;const ix=new Map(addr.map((a,i)=>[a,i]));
      for(const[a,s]of q.texts){const i=ix.get(a),e=i!==undefined&&codes?encode(s):null;if(e&&e.length<=end[i]-a){c.fill(0,a,end[i]);c.set(e,a);fit++}rest.push([a,s])}
      // checksum
      const v=new DataView(c.buffer);v.setUint32(32,0);let sum=0;const ext=v.getUint32(12);for(let i=0;i<ext;i+=4)sum=(sum+v.getUint32(i))>>>0;v.setUint32(32,sum);postMessage({id:q.id,story:c,rest,fit},[c.buffer])}
    else if(q.t==='figs'){m=new Uint8Array(q.story);dv=new DataView(m.buffer);build();const s=new Set();for(const t of text)if(/^Figure of \S/i.test(t)&&t.length<120&&!/[.!?]\s*$/.test(t))s.add(t.slice(10));postMessage({id:q.id,figs:[...s]})}
    else if(q.t==='dump')postMessage({id:q.id,list:addr.map((a,i)=>[a,text[i]])});
  }catch(e){postMessage({id:q.id,err:String(e.message||e)})}
};
