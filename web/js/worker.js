// Runs the game off the UI thread, so the screen never freezes.
import {VM} from './vm.js';import {C} from './jit.js';import {Glk} from './glk.js';import {imgDims} from './blorb.js';
let vm,glk,src,ticks=null,hidden=false,turnStart=0,fast=null;const marks=[];let idx,dims=new Map(),pict=new Map(),data=new Map(),ovImg={};
function rd(o,n){
  if(src.file)return new Uint8Array(new FileReaderSync().readAsArrayBuffer(src.file.slice(o,o+n)));
  const x=new XMLHttpRequest();x.open('GET',src.url+'?o='+o+'&n='+n,false);x.responseType='arraybuffer';x.send();if(x.status!==200)throw Error('Could not read the game file ('+x.status+')');return new Uint8Array(x.response);
}
function image(n){
  if(dims.has(n))return dims.get(n);let r=null;
  if(ovImg[n])r={w:ovImg[n][0],h:ovImg[n][1]};else{const e=pict.get(n);if(e)for(let k=e[2]==='PNG '?32:4096;;k*=16){r=imgDims(rd(e[3],Math.min(k,e[4])));if(r||k>=e[4])break}}
  dims.set(n,r);return r;
}
let lastGfx=0,quick=0,started=false;
const host={files:new Map(),gfxBg:0,image,
  resource(us,n){const e=data.get(n);return e?{data:rd(e[3],e[4]),text:e[2]==='TEXT'}:null},
  ui(m){if(m.t==='up'){if(m.c.some(c=>c.gfx))lastGfx=performance.now();const now=performance.now();m.ms=turnStart?now-turnStart:0;m.rw=marks.length;turnStart=0;if(m.c.length||m.wins)posted=true}postMessage(m)},
  persist(name,d){postMessage({t:'file',name,data:d})},
  timer(ms){clearInterval(ticks);ticks=null;if(ms&&!hidden)ticks=setInterval(tick,Math.max(ms,16))}};
function tick(){if(glk&&glk.wait&&!hidden)send({k:'timer'})}
function fail(e){console.error(e);clearInterval(ticks);postMessage({t:'err',msg:String(e&&e.message||e),pc:vm?vm.g(1028).toString(16):''})}
// The game runs in short slices. When the player acts while the game is only repainting itself,
// the repaint is dropped, the command runs at once, and the game repaints afterwards.
const ch=new MessageChannel();ch.port1.onmessage=()=>{if(busy)go()};
let busy=null,base=null,dirty=true,queue=[];const SLICE=10;
function go(){
  try{
    vm.slicing=true;vm.dl=performance.now()+SLICE;const r=vm.run();
    if(r==='slice'){ch.port2.postMessage(0);return}
    const was=busy;busy=null;
    if(vm.hotQ&&vm.hotQ.length)rest();
    clearTimeout(quick);const W=[...glk.win.values()],ask=W.some(w=>w.line||w.char),asks=ask||W.some(w=>w.mouse);if(ask)started=true;
    if(glk.wait&&ticks&&(!started||!asks&&performance.now()-lastGfx>120))quick=setTimeout(tick,2);
    if(glk.exited||r==='quit'){clearInterval(ticks);glk.update();postMessage({t:'end'});dropState();return}
    if(!glk.prompt&&W.some(w=>w.line)){ // engine-level rewind point
      const last=marks[marks.length-1];if(!last||last.turn!==turns){base={s:vm.snap(),q:glk.dump()};dirty=false;marks.push({turn:turns,s:base.s,q:glk.reqs()});if(marks.length>80)marks.shift();learn();keepState()}else if(was==='timer'&&posted)dirty=true}
    else base=null;
    posted=false;if(queue.length){const i=queue.shift();send(i)}
  }catch(e){busy=null;try{glk.update()}catch{}fail(e)}
}
let posted=false;
let turns=0,learnT=0,idle=0;
function rest(){clearTimeout(idle);idle=setTimeout(()=>{if(!glk.exited&&vm.prep(40))rest()},30)}
// remember which routines this game really uses; next start compiles them up front
function learn(){clearTimeout(learnT);learnT=setTimeout(()=>{const u=[...vm.used];if(u.length>(vm.sent||0)+20){vm.sent=u.length;postMessage({t:'hot',hot:u})}},4000)}
function send(i){
  if(!glk)return;
  if(busy){
    if(i.k==='timer')return;
    if(busy==='timer'&&base&&!dirtyBase&&(i.k==='line'||i.k==='mouse'||i.k==='link'||i.k==='char')){busy=null;vm.act=null;glk.load(base.q);vm.rewindTo(base.s)}
    else{if(i.k!=='size')queue.push(i);return}
  }
  if(!glk.wait)return;
  if(i.k==='timer'){if(dirty&&base&&glk.win.size){base={s:vm.snap(),q:glk.dump()};dirty=false}dirtyBase=!base||![...glk.win.values()].some(w=>w.line)}
  else turnStart=performance.now();
  const ev=glk.input(i);if(!ev)return;if(i.k==='line'||i.k==='link'||i.k==='char'||i.k==='mouse')turns++;
  busy=i.k==='timer'?'timer':'turn';glk.deliver(ev);vm.resume(0);go();
}
let savedAt=0,dirtyBase=true,lastSlot=0,lastAt=0,slotN=null;
// ---- small database access of its own: compiled code and the running state outlive the app
const db=new Promise((ok,no)=>{const r=indexedDB.open('treat-bite',1);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const meta=async(m,f)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('meta',m),r=f(t.objectStore('meta'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})};
const dbGet=k=>meta('readonly',o=>o.get(k)),dbPut=(k,v)=>meta('readwrite',o=>o.put(v,k)),dbDel=k=>meta('readwrite',o=>o.delete(k));
const JV=3;let gid='',skey='',jit=null,jitN=0,jitT=0,stT=0,stN=0,stBusy=false;
async function keepJit(){ // called when idle
  if(!vm||vm.hotQ?.length||vm.recs.length<(jit?hidden?60:400:1))return;const k=vm.keep();if(!jit)jit={v:JV,key:skey,n:0};const n=jit.n;jit={...jit,n:n+k.chunks.length,fidx:k.fidx,big:k.big,rows:k.rows,nr:k.nr};
  try{for(let i=0;i<k.chunks.length;i++)await dbPut('jit:'+gid+':'+(n+i),k.chunks[i]);await dbPut('jit:'+gid,jit)}catch(e){console.warn('code cache',e)}}
async function loadJit(){try{const j=await dbGet('jit:'+gid);if(!j)return null;if(j.v!==JV||j.key!==skey||j.n>60){for(let i=0;i<j.n;i++)await dbDel('jit:'+gid+':'+i);await dbDel('jit:'+gid);return null}const chunks=[];for(let i=0;i<j.n;i++){const c=await dbGet('jit:'+gid+':'+i);if(!c)return null;chunks.push(c)}jit=j;return{...j,chunks}}catch{return null}}
function keepState(now){clearTimeout(stT);if(now)saveState();else stT=setTimeout(saveState,Math.max(2500,Math.min(12000,savedAt+12000-Date.now())))}
async function saveState(){ // the whole running game, between turns
  if(!vm||!base||stBusy||vm.quit||marks.length<1)return;if(busy){stT=setTimeout(saveState,800);return}if(!glk.wait||glk.prompt||![...glk.win.values()].some(w=>w.line))return;
  stBusy=true;const t0=performance.now();try{const d=vm.serialize(),o={v:1,key:skey,t:Date.now(),d,acc:[...(vm.accel||[])],ap:vm.u8.slice(C.AP,C.AP+64),io:[vm.g(C.IOSYS),vm.g(C.IOROCK),vm.g(C.STRTBL)],rng:vm.u8.slice(C.RNG,C.RNG+16),prot:vm.prot,glk:glk.dump(true)};let slot=-1;if(!lastAt||turns-lastSlot>=15){lastSlot=turns;lastAt=Date.now();slotN=((slotN??0)+1)%3;slot=slotN}postMessage({t:'state',ms:performance.now()-t0,slot});await dbPut('run:'+gid,o);savedAt=Date.now();if(slot>=0)await dbPut('run:'+gid+':'+slot,o)}catch(e){console.warn('state',e)}stBusy=false;keepJit()}
const dropState=()=>{clearTimeout(stT);return dbDel('run:'+gid).catch(()=>{})};
onmessage=async({data:m})=>{
  try{switch(m.t){
  case'init':{
    src=m.src;idx=m.idx;gid=m.gid;if(m.dims)for(const[n,w,h]of m.dims)dims.set(n,w?{w,h}:null);for(const n in ovImg=m.ovImg||{})dims.delete(+n);ovImg=m.ovImg||{};for(const e of idx.res){if(e[0]==='Pict')pict.set(e[1],e);else if(e[0]==='Data')data.set(e[1],e)}
    for(const[k,v]of m.files)host.files.set(k,v);
    let story=m.story||rd(idx.story[0],idx.story[1]);m.story=null;if(m.patch){story=story.slice();for(const[a,b]of m.patch)story.set(b,a)}
    const rt=await WebAssembly.compile(await(await fetch(new URL('./rt.wasm',import.meta.url))).arrayBuffer());
    let hot=m.hot;const key=[32,36,24,12].map(o=>((story[o]<<24|story[o+1]<<16|story[o+2]<<8|story[o+3])>>>0).toString(16)).join('');
    try{const r=await fetch(new URL('../hot/'+key+'.json',import.meta.url));if(r.ok)hot=[...new Set([...(await r.json()),...(hot||[])])]}catch{}
    skey=key+(m.texts&&m.texts.size?':t':'')+(m.patch?':p':'');const J=await loadJit();let run=null;if(m.resume)try{run=await dbGet('run:'+gid+(m.slot>=0?':'+m.slot:''));slotN=m.slotN??0;if(run&&(run.v!==1||run.key!==skey))run=null}catch{}
    glk=new Glk(host,m.metrics);vm=new VM(rt,story,glk,{undoMax:12,hot,jit:J,keepJit:true,boot:J?600:1200});story=null;vm.hotN=vm.used.size;glk.attach(vm);if(m.texts&&m.texts.size)vm.setOverrides(m.texts);
    if(run){ // pick the game up exactly where it was
      vm.act=null;if(vm.deserialize(run.d)){vm.popStk0?.();vm.u8.set(run.ap,C.AP);for(const[f,n]of run.acc)vm.misc(0x180,n,f);vm.u8.set(run.rng,C.RNG);vm.prot=run.prot;vm.s(C.IOSYS,run.io[0]);vm.s(C.IOROCK,run.io[1]);vm.setStr(run.io[2]);vm.relearn();vm.s(C.SUSP,1);vm.s(C.OUTN,0);glk.load(run.glk);glk.layoutDirty=true;for(const w of glk.win.values())w.last=null;host.timer(glk.timer);started=true;base={s:vm.snap(),q:glk.dump()};dirty=false;marks.push({turn:turns,s:base.s,q:glk.reqs()});postMessage({t:'resumed',at:run.t});glk.update();rest();break}
      vm.reset()}
    turnStart=performance.now();busy='turn';go();break}
  case'in':send(m.i);break;
  case'forget':dropState().then(()=>postMessage({t:'forgot'}));break;
  case'prompt':{const v=glk.prompted(m.name);vm.resume(v);turnStart=performance.now();busy='turn';go();break}
  case'files':if(m.del)host.files.delete(m.del);if(m.add)host.files.set(m.add,m.d);break;
  case'hide':if(m.v)keepState(true);hidden=m.v;host.timer(hidden?0:glk?glk.timer:0);if(hidden)clearInterval(ticks);break;
  case'rewind':{
    if(busy==='timer'&&base){busy=null;vm.act=null;glk.load(base.q);vm.rewindTo(base.s)}else if(busy)break;
    if(!glk.wait||marks.length<2){postMessage({t:'rewound',ok:false,msg:'Nothing to undo'});break}
    marks.pop();const k=marks[marks.length-1];if(!glk.setReqs(k.q)){marks.length=0;marks.push({turn:turns,s:vm.snap(),q:glk.reqs()});postMessage({t:'rewound',ok:false,msg:'The screen layout changed, cannot undo past this point'});break}
    vm.rewindTo(k.s);turns++;k.turn=turns;base={s:k.s,q:glk.dump()};dirty=false;postMessage({t:'rewound',ok:true});glk.update();break}
  case'stat':postMessage({t:'stat',stat:vm.stat,mem:vm.mem.buffer.byteLength,marks:marks.length});break;
  }}catch(e){fail(e)}
};
