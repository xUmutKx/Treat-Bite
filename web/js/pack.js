// Picture packs: pictures as files named after the figure, so they move between games whose numbers differ.
import {zip,unzip} from './zip.js';import {group,GROUPS} from './names.js';
const PART=140e6,EXT={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'};
export const key=n=>String(n).toLowerCase().replace(/^(dq|tq|tf)[_ ]?clothing[_ ]?/,'clothing ').replace(/[^\p{L}\p{N}]+/gu,'');
const safe=s=>s.replace(/[^\p{L}\p{N} ._-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,90)||'picture';
// list: [[number,name]]; blob(number) -> Blob|null; save(fileName,parts)
export async function exportPack(title,list,blob,save,onp){
  let files=[],man={},size=0,part=0,done=0;const used=new Set(),folder=new Map(GROUPS.map(([k,l])=>[k,l]));
  const flush=async last=>{if(!files.length)return true;part++;files.push(['pictures.json',new TextEncoder().encode(JSON.stringify(man,null,1))]);
    const ok=await save(title+' pictures'+(last&&part===1?'':' '+part)+'.zip',[await zip(files)]);files=[];man={};size=0;return ok};
  for(let i=0;i<list.length;i++){const[n,name]=list[i];onp?.(i/list.length);const b=await blob(n);if(!b)continue;
    const dir=folder.get(group(name||''))||'Other';let f=dir+'/'+safe(name||String(n)),e=EXT[b.type]||'.png';if(used.has((f+e).toLowerCase()))f+=' '+n;used.add((f+e).toLowerCase());
    const d=new Uint8Array(await b.arrayBuffer());files.push([f+e,d]);man[f+e]=name||String(n);size+=d.length;done++;
    if(size>PART&&!await flush(false))return done}
  await flush(true);return done}
// names: Map number -> {n}; has(number) is true when the game already shows a picture there
export async function importPack(zips,names,has,set,onlyMissing,onp){
  const exact=new Map(),loose=new Map(),add=(m,k,v)=>{const l=m.get(k);l?l.push(v):m.set(k,[v])};
  for(const[i,v]of names){const n=v?.n??v;if(!n)continue;add(exact,n.toLowerCase(),i);add(loose,key(n),i)}
  const done=new Set();let unknown=0,bad=0;const near=[];
  for(let z=0;z<zips.length;z++){const files=await unzip(zips[z]);const mj=files.find(([n])=>/(^|\/)pictures\.json$/i.test(n));const man=mj?JSON.parse(new TextDecoder().decode(mj[1])):{};
    const pics=files.filter(([n])=>/\.(png|jpe?g|webp)$/i.test(n));
    // exact names first, so a look-alike never takes a slot that has its own picture in the pack
    for(let i=0;i<pics.length;i++){const[path,data]=pics[i];onp?.((z+i/pics.length)/zips.length);
      const name=man[path]||path.split('/').pop().replace(/\.\w+$/,''),hit=exact.get(name.toLowerCase());
      if(!hit){near.push([name,path,data]);continue}
      for(const n of hit){if(onlyMissing&&has(n))continue;try{await set(n,new Blob([data],{type:mime(path)}));done.add(n)}catch{bad++}}}}
  for(const[name,path,data]of near){const hit=loose.get(key(name));if(!hit){unknown++;continue}
    for(const n of hit){if(done.has(n)||(onlyMissing&&has(n)))continue;try{await set(n,new Blob([data],{type:mime(path)}));done.add(n)}catch{bad++}}}
  return{done:done.size,unknown,bad}}
const mime=p=>/png$/i.test(p)?'image/png':/webp$/i.test(p)?'image/webp':'image/jpeg';
