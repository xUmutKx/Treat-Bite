// Runs the game off the UI thread, so the screen never freezes.
import {VM} from './vm.js';import {Glk} from './glk.js';import {imgDims} from './blorb.js';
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
  ui(m){if(m.t==='up'){if(m.c.some(c=>c.gfx))lastGfx=performance.now();const now=performance.now();m.ms=turnStart?now-turnStart:0;m.rw=marks.length;turnStart=0}postMessage(m)},
  persist(name,d){postMessage({t:'file',name,data:d})},
  timer(ms){clearInterval(ticks);ticks=null;if(ms&&!hidden)ticks=setInterval(tick,Math.max(ms,16))}};
function tick(){if(glk&&glk.wait&&!hidden)send({k:'timer'})}
function fail(e){console.error(e);clearInterval(ticks);postMessage({t:'err',msg:String(e&&e.message||e),pc:vm?vm.g(1028).toString(16):''})}
function go(){
  try{
    const r=vm.run();
    if(vm.hotQ&&vm.hotQ.length)rest();
    // the game is only waiting for its own clock and nothing is being animated: don't make the player wait for it
    clearTimeout(quick);const asks=[...glk.win.values()].some(w=>w.line||w.char||w.mouse);if([...glk.win.values()].some(w=>w.line||w.char))started=true;if(glk.wait&&ticks&&(!started||!asks&&performance.now()-lastGfx>120))quick=setTimeout(tick,2);if(glk.exited||r==='quit'){clearInterval(ticks);glk.update();postMessage({t:'end'});return}
    if(!glk.prompt&&[...glk.win.values()].some(w=>w.line)){ // engine-level rewind point
      const last=marks[marks.length-1];if(!last||last.turn!==turns){marks.push({turn:turns,s:vm.snap(),q:glk.reqs()});if(marks.length>80)marks.shift();learn()}
    }
  }catch(e){try{glk.update()}catch{}fail(e)}
}
let turns=0,learnT=0,idle=0;
function rest(){clearTimeout(idle);idle=setTimeout(()=>{if(!glk.exited&&vm.prep(40))rest()},30)}
// remember which routines this game really uses; next start compiles them up front
function learn(){clearTimeout(learnT);learnT=setTimeout(()=>{const u=[...vm.used];if(u.length>(vm.sent||0)+20){vm.sent=u.length;postMessage({t:'hot',hot:u})}},4000)}
function send(i){
  if(!glk||!glk.wait)return;if(i.k!=='timer')turnStart=performance.now();
  const ev=glk.input(i);if(!ev)return;if(i.k==='line'||i.k==='link'||i.k==='char'||i.k==='mouse')turns++;
  glk.deliver(ev);vm.resume(0);go();
}
onmessage=async({data:m})=>{
  try{switch(m.t){
  case'init':{
    src=m.src;idx=m.idx;ovImg=m.ovImg||{};for(const e of idx.res){if(e[0]==='Pict')pict.set(e[1],e);else if(e[0]==='Data')data.set(e[1],e)}
    for(const[k,v]of m.files)host.files.set(k,v);
    const story=m.story||rd(idx.story[0],idx.story[1]);
    const rt=await WebAssembly.compile(await(await fetch(new URL('./rt.wasm',import.meta.url))).arrayBuffer());
    let hot=m.hot;const key=[32,36,24,12].map(o=>((story[o]<<24|story[o+1]<<16|story[o+2]<<8|story[o+3])>>>0).toString(16)).join('');
    try{const r=await fetch(new URL('../hot/'+key+'.json',import.meta.url));if(r.ok)hot=[...new Set([...(await r.json()),...(hot||[])])]}catch{}
    glk=new Glk(host,m.metrics);vm=new VM(rt,story,glk,{undoMax:20,hot});vm.hotN=vm.used.size;glk.attach(vm);if(m.texts&&m.texts.size)vm.setOverrides(m.texts);
    turnStart=performance.now();go();break}
  case'in':send(m.i);break;
  case'prompt':{const v=glk.prompted(m.name);vm.resume(v);turnStart=performance.now();go();break}
  case'files':if(m.del)host.files.delete(m.del);if(m.add)host.files.set(m.add,m.d);break;
  case'hide':hidden=m.v;host.timer(hidden?0:glk?glk.timer:0);if(hidden)clearInterval(ticks);break;
  case'rewind':{
    if(!glk.wait||marks.length<2){postMessage({t:'rewound',ok:false,msg:'Nothing to undo'});break}
    marks.pop();const k=marks[marks.length-1];if(!glk.setReqs(k.q)){marks.length=0;marks.push({turn:turns,s:vm.snap(),q:glk.reqs()});postMessage({t:'rewound',ok:false,msg:'The screen layout changed, cannot undo past this point'});break}
    vm.rewindTo(k.s);turns++;k.turn=turns;postMessage({t:'rewound',ok:true});glk.update();break}
  case'stat':postMessage({t:'stat',stat:vm.stat,mem:vm.mem.buffer.byteLength,marks:marks.length});break;
  }}catch(e){fail(e)}
};
