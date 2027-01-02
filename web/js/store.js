// Storage. Web: OPFS for big games, IndexedDB for the rest. Android: games live in the app's private folder.
import {indexBlorb,u32} from './blorb.js';
export const TB=window.TB||null;
let db;
const open=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open('treat-bite',1);r.onupgradeneeded=()=>{for(const s of['games','files','ov','meta','projects','pf'])r.result.createObjectStore(s)};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(s,m,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('Depolama dolu olabilir'))})};
export const get=(s,k)=>tx(s,'readonly',o=>o.get(k)),put=(s,k,v)=>tx(s,'readwrite',o=>o.put(v,k)),del=(s,k)=>tx(s,'readwrite',o=>o.delete(k)),all=s=>tx(s,'readonly',o=>o.getAll());
const pre=p=>IDBKeyRange.bound([p],[p,[]]);
export const keys=(s,p)=>tx(s,'readonly',o=>o.getAllKeys(pre(p)));export const vals=(s,p)=>tx(s,'readonly',o=>o.getAll(pre(p)));export const delAll=(s,p)=>tx(s,'readwrite',o=>o.delete(pre(p)));
export const entries=async(s,p)=>{const[k,v]=await Promise.all([keys(s,p),vals(s,p)]);return k.map((x,i)=>[x[1],v[i]])};
export const putMany=(s,list)=>tx(s,'readwrite',o=>{let r;for(const[k,v]of list)r=o.put(v,k);return r});
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

// ---- settings
const DEF={lang:'en',theme:'amoled',accent:'#ffffff',font:16,mode:'split',shape:'wide',black:true,colors:true,tr:true,serif:false,cache:160,secure:false,splitP:0,splitL:0,kbType:'system',kbOpen:false,kbLayout:'en',kbW:0,kbA:1,toolPos:'bar',toolLbl:false,toolSize:'m',v3d:false,v3big:true,line:15,bold:false,askSave:false,dev:false};
export const cfg=Object.assign({},DEF,(()=>{try{return JSON.parse(localStorage.tb_cfg2||'{}')}catch{return{}}})());
export const saveCfg=()=>{try{localStorage.tb_cfg2=JSON.stringify(cfg)}catch{}};

// ---- native bridge events
const wait={};window.onNative=(ev,j)=>{const d=typeof j==='string'?JSON.parse(j):j;(wait[ev]||[]).slice().forEach(f=>f(d))};
export const on=(ev,f)=>{(wait[ev]??=[]).push(f);return()=>{wait[ev]=wait[ev].filter(x=>x!==f)}};
const once=ev=>new Promise(r=>{const o=on(ev,d=>{o();r(d)})});

// ---- game sources
const live=new Map();
export class Source{
  constructor(g,file){this.g=g;this.file=file;this.url=file?null:'/g/'+g.id}
  async bytes(o,n){if(this.file)return new Uint8Array(await this.file.slice(o,o+n).arrayBuffer());const r=await fetch(this.url+'?o='+o+'&n='+n);if(!r.ok)throw Error('Oyun dosyası okunamadı');return new Uint8Array(await r.arrayBuffer())}
  async blob(o,n,t){if(this.file)return this.file.slice(o,o+n,t);const r=await fetch(this.url+'?o='+o+'&n='+n);if(!r.ok)throw Error('Okunamadı');return new Blob([await r.arrayBuffer()],{type:t})}
  msg(){return this.file?{file:this.file}:{url:location.origin+this.url}}
}
export async function source(g){
  if(live.has(g.id))return live.get(g.id);let s;const own=g;if(g.of){g=await get('games',g.of);if(!g)throw Error('The game this one is made from was deleted')}
  if(g.store==='native')s=new Source(g);
  else if(g.store==='opfs'){const r=await navigator.storage.getDirectory();s=new Source(g,await(await(await r.getDirectoryHandle('games')).getFileHandle(g.id)).getFile())}
  else{const b=await get('meta','blob:'+g.id);if(!b)throw Error('Oyun dosyası bu cihazda bulunamadı, tekrar ekle');s=new Source(g,b)}
  live.set(own.id,s);return s;
}
async function finish(g,src,onp){
  g.idx=src.url?await(await fetch(src.url+'/walk')).json().then(j=>{if(j.err)throw Error(j.err);return j}):await indexBlorb((o,n)=>src.bytes(o,n),g.size,p=>onp&&onp(.9+p*.1));
  const dec=new TextDecoder();
  for(const[t,o,l]of g.idx.other){
    if(t==='IFmd'){const x=new DOMParser().parseFromString(dec.decode(await src.bytes(o,l)),'text/xml');g.title=x.querySelector('bibliographic title')?.textContent||g.title;g.author=x.querySelector('bibliographic author')?.textContent||''}
    else if(t==='Fspc')g.cover=u32(await src.bytes(o,4),0);
    else if(t==='TBpt'){const m=JSON.parse(dec.decode(await src.bytes(o,l)));await put('meta','txt:'+g.id,new Map(m))}
  }
  live.set(g.id,src);await put('games',g.id,g);return g;
}
const gname=n=>n.replace(/\.(gblorb|blorb|blb|ulx|glb)$/i,'');
export async function importFile(file,onp,extra={}){
  const g={id:uid(),name:file.name,title:gname(file.name),author:'',size:file.size,added:Date.now(),last:0,...extra};
  // validate before copying a gigabyte
  const h=new Uint8Array(await file.slice(0,12).arrayBuffer());const sig=String.fromCharCode(...h);if(!sig.startsWith('Glul')&&!(sig.startsWith('FORM')&&sig.endsWith('IFRS')))throw Error('Bu dosya .gblorb / .ulx değil');
  navigator.storage?.persist?.();
  try{
    const dir=await(await navigator.storage.getDirectory()).getDirectoryHandle('games',{create:true});const fh=await dir.getFileHandle(g.id,{create:true});
    const w=await fh.createWritable();try{for(let o=0;o<file.size;o+=8<<20){await w.write(file.slice(o,o+(8<<20)));onp&&onp(.9*Math.min(1,(o+(8<<20))/file.size))}await w.close()}catch(e){try{await w.abort()}catch{}await dir.removeEntry(g.id).catch(()=>{});throw e}
    g.store='opfs';return await finish(g,new Source(g,await fh.getFile()),onp);
  }catch(e){
    if(e.name==='QuotaExceededError')throw Error('Tarayıcının depolama alanı yetmedi');
    if(!/getDirectory|createWritable|Security|undefined/.test(String(e)+e.name))throw e;
    await put('meta','blob:'+g.id,file);g.store='idb';return finish(g,new Source(g,file),onp);
  }
}
export async function importNative(copy,onp){
  const off=on('progress',d=>onp&&onp(d.p*.95));TB.pickGame(copy);const r=await once('game');off();if(!r.ok){if(r.msg)throw Error(r.msg);return null}
  return adoptNative(r);
}
export async function adoptNative(r){const g={id:r.id,name:r.name,title:gname(r.name),author:'',size:r.size,added:Date.now(),last:0,store:'native',linked:!!r.linked};try{return await finish(g,new Source(g))}catch(e){TB.delGame(r.id);throw e}}
export async function importBytes(name,bytes,extra){return importFile(new File([bytes],name),null,extra)}
export async function removeGame(g){
  live.delete(g.id);if(g.of);else if(g.store==='native')TB.delGame(g.id);else if(g.store==='opfs')await(await(await navigator.storage.getDirectory()).getDirectoryHandle('games')).removeEntry(g.id).catch(()=>{});
  await Promise.all([del('games',g.id),del('meta','blob:'+g.id),del('meta','txt:'+g.id),del('meta','story:'+g.id),delAll('files',g.id),delAll('ov',g.id),...['goal:','names:','uname:','v3:','v3p:','cover:','hot:','btn:','dims:','run:','ui:'].map(k=>del('meta',k+g.id)),...[0,1,2].flatMap(i=>[del('meta','run:'+g.id+':'+i),del('meta','ui:'+g.id+':'+i)]),tx('meta','readwrite',o=>o.delete(IDBKeyRange.bound('jit:'+g.id,'jit:'+g.id+':~')))]);
}
// width and height of every picture, read once: the game asks for them hundreds of times per move
export async function imgSizes(g,src){const k='dims:'+g.id;let d=await get('meta',k);if(d)return d;if(src.url)try{const r=await fetch(src.url+'/dims');if(r.ok){d=await r.json();if(Array.isArray(d)){await put('meta',k,d);return d}}}catch{}return null}
// ---- saving files out. parts: Uint8Array | Blob | {off,len} ranges of src
const b64=a=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.slice(f.result.indexOf(',')+1));f.readAsDataURL(new Blob([a]))});
export async function saveOut(name,parts,src,onp){
  if(TB){
    let where='';if(!cfg.askSave&&TB.expDownload){where=TB.expDownload(name)}if(!where){TB.expStart(name);const r=await once('exp');if(!r.ok)return false}let n=0;
    // merge neighbouring small pieces so the bridge is crossed rarely
    let buf=[],bl=0;const fl=async()=>{if(bl){const e=TB.expB64(await b64(new Blob(buf)));if(e)throw Error(e);buf=[];bl=0}};
    for(const p of parts){
      if(p.off!==undefined&&!(p instanceof Blob)){if(src.url){await fl();const e=TB.expRange(src.g.id,String(p.off),String(p.len));if(e)throw Error(e)}else{buf.push(src.file.slice(p.off,p.off+p.len));bl+=p.len}}
      else{const B=p instanceof Blob?p:new Blob([p]);for(let o=0;o<B.size;o+=1<<20){buf.push(B.slice(o,o+(1<<20)));bl+=Math.min(1<<20,B.size-o);if(bl>=1<<20)await fl()}}
      if(onp&&!(++n&63)){onp(n/parts.length);await new Promise(r=>setTimeout(r))}
    }
    await fl();const e=TB.expEnd();if(e)throw Error(e);if(where)dispatchEvent(new CustomEvent('tb-saved',{detail:where}));return true;
  }
  const b=new Blob(parts.map(p=>p.off!==undefined&&!(p instanceof Blob)?src.file.slice(p.off,p.off+p.len):p),{type:'application/octet-stream'});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return true;
}
