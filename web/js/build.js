// Worker: compiles an Inform 7 project (inform7 -> inform6 -> inblorb), fully offline.
import {runWasi} from '../inform/lib/wasi.js';import {parseVirtualFS} from '../inform/lib/virtualfs.js';
const A=new URL('../inform/',import.meta.url);const load=async f=>{const r=await fetch(new URL(f,A));if(!r.ok)throw Error(f+' yüklenemedi');return r.arrayBuffer()};let kit;
onmessage=async({data:q})=>{
  const log=[],say=s=>postMessage({t:'say',s});let pct='';
  const io={onStdout:l=>{if(!/^wasi:/.test(l))log.push(l)},onStderr:l=>{if(/^wasi:/.test(l))return;log.push(l);const m=/^\+\+ (\d+)% \((.*)\)/.exec(l);if(m&&m[0]!==pct){pct=m[0];postMessage({t:'say',s:'Inform 7: %'+m[1]+' '+m[2]})}}};
  try{
    say('Derleyici yükleniyor…');kit??=await(async()=>{const[a,b,c,d]=await Promise.all(['inform7.wasm','inform6.wasm','inblorb.wasm','inform7-internal.data'].map(load));const[x,y,z]=await Promise.all([a,b,c].map(x=>WebAssembly.compile(x)));return{x,y,z,d:new Uint8Array(d)}})();
    let v={...parseVirtualFS(kit.d),...q.files,'/p/Game.inform/Build/.e':new Uint8Array(0)};const P='/p/Game.inform';
    Object.assign(v,await runWasi(kit.x,{args:['inform7.wasm','-project',P,'-internal','/inform7/Internal'],virtualFs:v,...io}));
    if(!v[P+'/Build/auto.inf'])throw Error('Inform 7 kaynakta hata buldu');
    const m=log.length;say('Inform 6 → Glulx…');Object.assign(v,await runWasi(kit.y,{args:['inform6.wasm','-E2SwG',P+'/Build/auto.inf',P+'/Build/output.ulx'],virtualFs:v,...io}));
    let out=v[P+'/Build/output.ulx'],ext='.ulx';if(!out)throw Error('Inform 6 hata verdi');log.length=m;
    say('Paketleniyor…');const r=await runWasi(kit.z,{args:['inblorb.wasm','-project',P],virtualFs:v,...io}).catch(()=>null);const b=r&&r[P+'/Build/output.zblorb'];if(b&&b.length>out.length){out=b;ext='.gblorb'}
    postMessage({t:'ok',out,ext,log:log.slice(0,m)});
  }catch(e){postMessage({t:'err',msg:String(e.message||e),log})}
};
