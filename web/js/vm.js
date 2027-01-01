// Treat-Bite Glulx VM: dispatcher, undo, Quetzal saves, heap. Runs in a worker.
import {C,SB,GB,Buf,FnCompiler,buildModule} from './jit.js';
const PAGE=16384;
export class VM{
  constructor(rtModule,story,glk,opts={}){
    this.glk=glk;this.opts=opts;this.story=story;this.undoMax=opts.undoMax??12;this.stat={fns:0,mods:0,jit:0,bytes:0};
    const dv=new DataView(story.buffer,story.byteOffset,story.byteLength);this.head=story.slice(0,128);this.cut=0;this.dl=0;this.slicing=false;this.recs=[];
    if(dv.getUint32(0)!==0x476C756C)throw Error('Bu bir Glulx oyunu değil');
    this.ramstart=dv.getUint32(8);this.extstart=dv.getUint32(12);this.endmem0=dv.getUint32(16);this.stacksize=Math.min(dv.getUint32(20),0x3F0000);this.startfn=dv.getUint32(24);this.ram0=story.slice(this.ramstart,this.extstart);this.strtbl0=dv.getUint32(28);
    this.mem=new WebAssembly.Memory({initial:512,maximum:65536});this.tab=new WebAssembly.Table({element:'anyfunc',initial:64});
    this.views();this.ensure(this.endmem0);
    const js={tick:()=>{if(this.slicing&&!this.cut&&performance.now()>this.dl){this.cut=1;this.s(C.LIMIT,0)}},flush:()=>this.flush(),compile:a=>{const r=this.compile(a>>>0);js.tick();return r},resolve:a=>this.funcIdx(a>>>0,true),entry:a=>{const e=this.entry(a>>>0);this.s(C.ENT,e[1]);return e[0]},ovr:a=>this.ovr(a>>>0),fatal:(c,a)=>{throw Error(['','Yazılamayan nesne','Bozuk metin ağacı','Arama anahtarı boyutu'][c]+' 0x'+(a>>>0).toString(16))},math:(o,a,b)=>this.math(o,a,b),glk:(s,n)=>this.doglk(s>>>0,n),misc:(o,a,b)=>this.misc(o,a,b)};
    const inst=new WebAssembly.Instance(rtModule,{env:{memory:this.mem,__indirect_function_table:this.tab},js});
    this.rt=inst.exports;this.imp={env:{memory:this.mem,__indirect_function_table:this.tab},js,rt:this.rt};
    this.fidx=new Map();this.fbyidx=[];this.nextIdx=64;this.done=new Map();this.sorted=[];this.frags=new Map();this.big=new Map();this.regs=[];
    this.overrides=null;this.rt.memocl();this.undo=[];this.orig32=null;this.used=new Set();
    for(let i=0;i<4;i++)this.u32[(C.RNG>>2)+i]=(Math.random()*0xffffffff)>>>0;
    this.tab.grow(opts.hot?.length>3000||opts.jit?24000:6000,this.rt.lazy);this.u8.set(story.subarray(0,this.extstart),GB);this.story=null;if(opts.jit)this.preload(opts.jit);this.reset();
  }
  views(){const b=this.mem.buffer;this.u8=new Uint8Array(b);this.i32=new Int32Array(b);this.u32=new Uint32Array(b);this.dv=new DataView(b)}
  ensure(end){const need=GB+end+65536,have=this.mem.buffer.byteLength;if(need>have){const extra=Math.min(65536-(have/65536),Math.ceil((need-have)/65536)+(this.rt?1024:512));this.mem.grow(extra);this.views()}}
  g(a){return this.u32[a>>2]} s(a,v){this.u32[a>>2]=v}
  m4(a){return this.dv.getUint32(GB+a)} w4(a,v){this.dv.setUint32(GB+a,v)}
  reset(){
    this.u8.fill(0,GB+this.extstart,GB+Math.max(this.endmem0,this.endmem||0));this.u8.set(this.ram0,GB+this.ramstart);
    this.heapStart=0;this.heap=[];this.endmem=this.endmem0;this.s(C.ENDMEM,this.endmem);this.s(C.RAMSTART,this.ramstart);this.s(C.IOSYS,0);this.s(C.IOROCK,0);this.s(C.OUTN,0);this.s(C.SUSP,0);this.s(C.OVR,this.overrides&&this.overrides.size?1:0);
    this.setStr(this.strtbl0);this.prot=[0,0];this.s(C.SP,0);this.s(C.FP,0);this.s(C.ARGC,0);
    this.act={t:'call',a:this.startfn,top:true};this.quit=false;
  }
  setOverrides(map){this.overrides=map;this.s(C.OVR,map&&map.size?1:0)}
  ovr(a){const t=this.overrides.get(a);if(t===undefined)return 0;this.flush();this.glk.putText(t);return 1}
  setStr(a){this.s(C.STRTBL,a);let ind=0;if(a){this.tcache??=new Map();if(this.tcache.has(a))ind=this.tcache.get(a);else{const st=[this.m4(a+8)],seen=new Set();let n=0;while(st.length&&n++<200000){const p=st.pop();if(seen.has(p))continue;seen.add(p);const t=this.u8[GB+p];if(t===0){st.push(this.m4(p+1),this.m4(p+5))}else if(t>=8)ind=1}this.tcache.set(a,ind)}}this.s(C.TREEIND,ind)}
  // ---- function table
  funcIdx(a,check){
    let i=this.fidx.get(a);if(i!==undefined)return i;
    const t=this.u8[GB+a];if(t!==0xC0&&t!==0xC1){if(check)throw Error('Fonksiyon olmayan adres çağrıldı: 0x'+a.toString(16))}
    i=this.nextIdx++;if(i>=this.tab.length)this.tab.grow(8000,this.rt.lazy);this.fidx.set(a,i);this.fbyidx[i]=a;return i;
  }
  compile(a){
    if(this.accDirty){this.relearn();if(this.done.has(a))return this.fidx.get(a)}
    this.used.add(a);
    const t0=performance.now(),q=[a],list=[],LIM=this.opts.batch??(this.hotSet?10:24);let bytes=0;const seen=new Set([a]);
    while(q.length&&list.length<LIM&&bytes<400000){
      const f=q.shift();if(this.done.has(f))continue;const ty=this.u8[GB+f];if(ty!==0xC0&&ty!==0xC1){if(f===a)throw Error('Fonksiyon olmayan adres çağrıldı: 0x'+a.toString(16));continue}
      const c=new FnCompiler(this,f);if(this.big.has(f))c.frag={region:this.big.get(f).rg[0],head:true};c.cold=!!this.hotSet&&!this.hotSet.has(f);const body=c.compile();bytes+=body.length;const idx=this.funcIdx(f);
      if(this.accel?.has(f)){this.done.set(f,c.meta=this.meta(c,idx));continue}
      list.push({idx,body,a:f});this.done.set(f,this.meta(c,idx));this.insertSorted(f);
      for(const k of c.callees)if(!seen.has(k)&&!this.done.has(k)&&!this.accel?.has(k)){seen.add(k);q.push(k)}
    }
    this.link(list);this.stat.jit+=performance.now()-t0;this.stat.bytes+=bytes;return this.fidx.get(a);
  }
  // Once the game has registered its veneer routines, throw away code compiled before that and
  // compile everything this game is known to use in a few big modules.
  relearn(){
    this.accDirty=false;this.inl=null;const T=this.tab,L=this.rt.lazy;for(const[f,m]of this.done)if(!this.accel?.has(f))T.set(m.idx,L);this.done.clear();this.frags.clear();this.rt.chcl();this.sorted.length=0;this.recs=[];this.recOn=true;if(this.jitc){const J=this.jitc;this.jitc=null;const t0=performance.now();for(const c of J.chunks){new WebAssembly.Instance(new WebAssembly.Module(c.bin),this.imp);this.stat.mods++;for(let i=0;i<c.fns.length;i++){const[a,idx,end,leads]=c.fns[i];if(this.accel?.has(a)){T.set(idx,this.rt['acc'+this.accel.get(a)]);continue}this.done.set(a,{idx,leads,end});this.sorted.push(a);this.used.add(a);this.stat.fns++}}this.sorted.sort((a,b)=>a-b);this.stat.cached=this.stat.fns;this.stat.load=performance.now()-t0}
    const hot=this.opts.hot;if(!hot||!hot.length)return;this.hotSet=new Set(hot);this.hotQ=hot.filter(f=>!this.done.has(f));this.stat.hot=hot.length;this.prep(this.opts.boot??2600);}
  // compile the next n known routines; the worker calls this again while the player is reading
  prep(n){
    const Q=this.hotQ;if(!Q||!Q.length)return false;const t0=performance.now();let list=[],b=0;
    while(Q.length&&n-->0){const f=Q.shift(),ty=this.u8[GB+f];if((ty!==0xC0&&ty!==0xC1)||this.accel?.has(f)||this.done.has(f))continue;
      try{const c=new FnCompiler(this,f);if(this.big.has(f)){const B=this.big.get(f);c.frag={region:B.rg[0],head:true}}const body=c.compile(),idx=this.funcIdx(f);list.push({idx,body,a:f});this.done.set(f,this.meta(c,idx));this.insertSorted(f);this.used.add(f);b+=body.length}catch{continue}if(b>6e6){this.link(list);list=[];b=0}}
    this.link(list);this.stat.jit+=performance.now()-t0;return Q.length>0}
  meta(c,idx){return{idx,leads:Int32Array.from(c.leads),end:c.order[c.order.length-1].next}}
  // a huge routine: cut it into regions of a few hundred instructions, each compiled when it is first reached
  split(c){const O=c.order,L=c.leads,rg=[];let i=0,li=0;while(i<O.length){const a=O[i].pc;let j=Math.min(O.length,i+450);const b=j<O.length?O[j].pc:O[j-1].next;const ld=[a];while(li<L.length&&L[li]<b){if(L[li]!==a)ld.push(L[li]);li++}rg.push({a,b,leads:Int32Array.from(ld)});i=j}
    this.addBig(c.start,{rg,nloc:c.nloc,lpos:c.lpos});c.frag={region:rg[0],head:true}}
  addBig(f,B){this.big.set(f,B);B.rg.forEach((r,i)=>{r.B=B;r.f=f;r.i=i;this.regs.push(r)});this.regs.sort((x,y)=>x.a-y.a)}
  region(pc){const s=this.regs;let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi)>>1;if(s[m].a<=pc)lo=m+1;else hi=m}const r=s[lo-1];if(!r||pc>=r.b)return null;
    const t0=performance.now();if(r.i===0)this.compile(r.f);else if(!this.done.has(r.a)){const c=new FnCompiler(this,r.a,{region:r,nloc:r.B.nloc,lpos:r.B.lpos});c.cold=!!this.hotSet&&!this.hotSet.has(r.f);const body=c.compile();let idx=this.fidx.get(r.a);if(idx===undefined){idx=this.nextIdx++;if(idx>=this.tab.length)this.tab.grow(8000,this.rt.lazy);this.fidx.set(r.a,idx);this.fbyidx[idx]=r.a}
      this.done.set(r.a,{idx,leads:Int32Array.from(c.leads),end:r.b});this.insertSorted(r.a);this.link([{idx,body,a:r.a}]);this.stat.jit+=performance.now()-t0;this.stat.regs=(this.stat.regs||0)+1}
    return r}
  insertSorted(f){const s=this.sorted;let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi)>>1;if(s[m]<f)lo=m+1;else hi=m}s.splice(lo,0,f)}
  link(list){if(!list.length)return;const bin=buildModule(list);const m=new WebAssembly.Module(bin);new WebAssembly.Instance(m,this.imp);this.stat.fns+=list.length;this.stat.mods++;if(this.recOn&&this.opts.keepJit)for(const f of list)if(this.done.has(f.a)&&this.done.get(f.a).idx===f.idx)this.recs.push(f)}
  // ---- compiled code kept between sessions
  preload(J){this.jitc=J;for(const[f,nloc,lpos,rg]of J.big)this.addBig(f,{nloc,lpos,rg:rg.map(([a,b,leads])=>({a,b,leads}))});J.fidx.forEach((a,i)=>{const k=i+64;this.fidx.set(a,k);this.fbyidx[k]=a});this.nextIdx=64+J.fidx.length;while(this.tab.length<this.nextIdx+4000)this.tab.grow(8000,this.rt.lazy);this.u8.set(J.rows,0x100000);this.rt.setrows(J.nr[0],J.nr[1])}
  // returns what changed since the last call
  keep(){const L=this.recs;this.recs=[];const chunks=[];for(let i=0;i<L.length;){const part=[];let b=0;while(i<L.length&&b<3e6){b+=L[i].body.length;part.push(L[i++])}chunks.push({bin:buildModule(part),fns:part.map(f=>{const m=this.done.get(f.a);return[f.a,f.idx,m.end,m.leads]})})}
    const fidx=[];for(let i=64;i<this.nextIdx;i++)fidx.push(this.fbyidx[i]||0);return{chunks,fidx,big:[...this.big].map(([f,B])=>[f,B.nloc,B.lpos,B.rg.map(r=>[r.a,r.b,r.leads])]),rows:this.u8.slice(0x100000,0x140000),nr:[this.rt.getrows(0),this.rt.getrows(1)]}}
  entry(pc){ // pc -> [table index, entry]
    const e=this.frags.get(pc);if(e)return e;
    const s=this.sorted;let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi)>>1;if(s[m]<=pc)lo=m+1;else hi=m}
    if(lo>0){const M=this.done.get(s[lo-1]);if(pc<M.end){const L=M.leads;let a=0,b=L.length;while(a<b){const m=(a+b)>>1;if((L[m]>>>0)<pc)a=m+1;else b=m}if((L[a]>>>0)===pc){const r=[M.idx,a+1];this.frags.set(pc,r);return r}}}
    if(this.region(pc)&&!this.miss){this.miss=1;try{return this.entry(pc)}finally{this.miss=0}}
    const fp=this.g(C.FP),lpos=this.g(SB+fp+4),flen=this.g(SB+fp);
    const c=new FnCompiler(this,pc,{lpos,nloc:(flen-lpos)>>2}),body=c.compile();const idx=this.nextIdx++;if(idx>=this.tab.length)this.tab.grow(8000,this.rt.lazy);
    this.link([{idx,body,a:-1}]);const r=[idx,c.li.get(pc)+1];this.frags.set(pc,r);return r;
  }
  // ---- main loop. Returns 'wait' or 'quit'
  run(){
    const rt=this.rt;let fp,st;
    for(;;){
      const A=this.act;this.act=null;
      if(A){
        if(A.t==='call'){const sp=this.g(C.SP);this.lim(sp);fp=sp;this.s(C.CALLEE,A.a);st=rt.enter(this.funcIdx(A.a>>>0,true),0,sp,sp)}
        else if(A.t==='ret'){if(this.popStub(A.v)==='end')return this.end();continue}
      }else{
        const pc=this.g(C.PC);fp=this.g(C.FP);const e=this.entry(pc),sp=this.g(C.SP);this.lim(sp);st=rt.enter(e[0],e[1],fp,sp);
      }
      if(st===0){ // function at frame fp returned
        if(fp===0)return this.end();
        this.s(C.SP,fp);this.act={t:'ret',v:this.g(C.RV)};
      }else if(st===1){if(this.cut){this.cut=0;return'slice'}if(this.g(C.SP)>this.stacksize+65536)throw Error('Yığın taştı (sonsuz özyineleme)')}
      else if(st===4){this.act={t:'call',a:this.g(C.CALLEE)}}
      else{const r=this.xop(this.g(C.XOP));if(r)return r}
    }
  }
  lim(sp){this.cut=0;this.s(C.LIMIT,sp+98304)}
  end(){this.flush();this.quit=true;return'quit'}
  resume(v){this.s(C.SUSP,0);this.act={t:'ret',v}}
  popStub(v){
    const sp=this.g(C.SP)-16;if(sp<0)return'end';const b=SB+sp,dt=this.g(b),da=this.g(b+4),pc=this.g(b+8),fp=this.g(b+12);
    this.s(C.SP,sp);this.s(C.FP,fp);this.s(C.PC,pc);
    switch(dt){
    case 0:break;case 1:this.w4(da,v);break;case 2:this.s(SB+fp+this.g(SB+fp+4)+da,v);break;case 3:this.s(SB+sp,v);this.s(C.SP,sp+4);break;
    case 0x10:this.str(pc,0xE1,da,true);break;case 0x11:break;case 0x12:this.num(pc|0,true,da);break;case 0x13:this.str(pc,0xE0,0,true);break;case 0x14:this.str(pc,0xE2,0,true);break;
    default:throw Error('Bozuk çağrı kaydı '+dt)}
  }
  stub(dt,da,pc){const sp=this.g(C.SP),b=SB+sp;this.s(b,dt);this.s(b+4,da);this.s(b+8,pc);this.s(b+12,this.g(C.FP));this.s(C.SP,sp+16)}
  enterFn(a,args){args.forEach((x,i)=>this.s(C.ARGS+i*4,x));this.s(C.ARGC,args.length);this.act={t:'call',a}}
  xop(op){
    const a=this.g(C.XA);
    switch(op){
    case 0x70:case 0x73:case 0x71:case 0x72:{this.popStub(0); // the stub carries the resume pc
      if(op===0x73)this.ch(a);else if(op===0x71)this.num(a|0,false,0);else this.str(a,0,0,false);return}
    case 0x120:return this.end();
    case 0x33:this.act={t:'ret',v:a};return;
    case 0x122:{const u=this.undo;this.flush();const p=this.prot,keep=p[1]>p[0]?this.u8.slice(GB+p[0],GB+p[1]):null;this.reset();this.undo=u;this.prot=p;if(keep)this.u8.set(keep,GB+p[0]);return}
    case 0x125:this.saveUndo();this.act={t:'ret',v:0};return;
    case 0x126:if(this.undo.length){this.restoreUndo();this.act={t:'ret',v:0xffffffff}}else this.act={t:'ret',v:1};return;
    case 0x123:{this.flush();const d=this.serialize();this.act={t:'ret',v:this.glk.writeStream(a,d)?0:1};return}
    case 0x124:{this.flush();const d=this.glk.readStream(a);let ok=false;if(d)ok=this.deserialize(d);if(ok){this.act={t:'ret',v:0xffffffff}}else this.act={t:'ret',v:1};return}
    case 0x130:this.flush();return'wait';
    }
    throw Error('xop '+op);
  }
  // ---- string output through the filter iosystem / indirect nodes (rare path)
  ch(c){this.flush();const io=this.g(C.IOSYS);if(io===2)this.glk.putCh(c);else if(io===1){this.stub(0,0,this.g(C.PC));this.enterFn(this.g(C.IOROCK),[c])}}
  num(v,mid,i){this.flush();const s=String(v),io=this.g(C.IOSYS);if(io===2){this.glk.putText(s.slice(i))}else if(io===1){
      if(!mid)this.stub(0x11,0,this.g(C.PC));if(i<s.length){this.s(C.PC,v>>>0);this.stub(0x12,i+1,v>>>0);this.enterFn(this.g(C.IOROCK),[s.charCodeAt(i)]);return}}
    if(mid&&io!==1||io===1&&mid)this.popStub(0)}
  str(a,mid,bit,sub){
    this.flush();
    const io=this.g(C.IOSYS),m=this.u8,rock=this.g(C.IOROCK);
    const call=(t,da,pc,f,args)=>{if(!sub){this.stub(0x11,0,this.g(C.PC));sub=true}this.stub(t,da,pc);this.enterFn(f,args)};
    const out=c=>this.glk.putCh(c);
    for(;;){
      let ty=mid;if(!mid){ty=m[GB+a];a+=ty===0xE2?4:1;bit=0}mid=0;
      if(ty===0xE0){for(;;){const c=m[GB+a++];if(!c)break;if(io===1)return call(0x13,0,a,rock,[c]);if(io===2)out(c)}}
      else if(ty===0xE2){for(;;){const c=this.m4(a);a+=4;if(!c)break;if(io===1)return call(0x14,0,a,rock,[c]);if(io===2)out(c)}}
      else if(ty===0xE1){
        const root=this.m4(this.g(C.STRTBL)+8);let n=root,go=true,restart=false;
        while(go){
          const t=m[GB+n];
          switch(t){
          case 0:n=this.m4(n+1+((m[GB+a]>>bit)&1)*4);if(++bit===8){bit=0;a++}break;
          case 1:go=false;break;
          case 2:case 4:{const c=t===2?m[GB+n+1]:this.m4(n+1);if(io===1)return call(0x10,bit,a,rock,[c]);if(io===2)out(c);n=root;break}
          case 3:case 5:if(io===1){if(!sub){this.stub(0x11,0,this.g(C.PC));sub=true}this.stub(0x10,bit,a);a=n+1;mid=t===3?0xE0:0xE2;go=false;restart=true}else{let p=n+1;for(;;){const c=t===3?m[GB+p]:this.m4(p);if(!c)break;if(io===2)out(c);p+=t===3?1:4}n=root}break;
          case 8:case 9:case 10:case 11:{let o=this.m4(n+1);if(t===9||t===11)o=this.m4(o);const ot=m[GB+o];
            if(ot>=0xE0){if(!sub){this.stub(0x11,0,this.g(C.PC));sub=true}this.stub(0x10,bit,a);a=o;mid=0;go=false;restart=true;break}
            if(ot>=0xC0){const args=[];if(t>=10){const k=this.m4(n+5);for(let i=0;i<k;i++)args.push(this.m4(n+9+i*4))}return call(0x10,bit,a,o,args)}
            throw Error('Metinde bilinmeyen dolaylı nesne')}
          default:throw Error('Bozuk metin ağacı')}
        }
        if(restart)continue;
      }else throw Error('Yazılamayan nesne 0x'+a.toString(16));
      if(!sub)return;
      // finished a substring: pop the enclosing stub
      const sp=this.g(C.SP)-16,b=SB+sp,dt=this.g(b),da=this.g(b+4),pc=this.g(b+8);this.s(C.SP,sp);this.s(C.FP,this.g(b+12));
      if(dt===0x11){this.s(C.PC,pc);return}if(dt===0x10){a=pc;bit=da;mid=0xE1;continue}throw Error('Metin yığını bozuk');
    }
  }
  // ---- glue
  flush(){const n=this.g(C.OUTN);if(n){this.s(C.OUTN,0);this.glk.putBuf(this.u32,C.OUTBUF>>2,n)}}
  doglk(sel,n){if(this.slicing&&!this.cut&&performance.now()>this.dl){this.cut=1;this.s(C.LIMIT,0)}if(this.g(C.OUTN))this.flush();const p=C.ARGS>>2;const r=this.glk.dispatch(sel,this.u32,p,n);if(this.glk.susp){this.glk.susp=false;this.s(C.SUSP,1);return 0}return r|0}
  pushStk(v){const sp=this.g(C.SP);this.s(SB+sp,v);this.s(C.SP,sp+4)}
  popStk(){const sp=this.g(C.SP)-4;this.s(C.SP,sp);return this.g(SB+sp)}
  math(o,a,b){switch(o){case 0:return a%b;case 9:return Math.exp(a);case 10:return Math.log(a);case 11:if(a===1)return 1;if(a===-1&&(b===Infinity||b===-Infinity))return 1;return Math.pow(a,b);case 16:return Math.sin(a);case 17:return Math.cos(a);case 18:return Math.tan(a);case 19:return Math.asin(a);case 20:return Math.acos(a);case 21:return Math.atan(a);case 22:return Math.atan2(a,b)}return NaN}
  misc(op,a,b){
    a>>>=0;b>>>=0;
    switch(op){
    case 1:throw Error('Bilinmeyen opcode 0x'+a.toString(16)+' @0x'+b.toString(16));
    case 0x100:switch(a){case 0:return 0x30103;case 1:return 0x10000;case 2:case 3:case 5:case 6:case 7:case 9:case 11:case 12:case 13:return 1;case 4:return b<=2?1:0;case 8:return this.heapStart;case 10:return b>=1&&b<=13?1:0}return 0;
    case 0x101:throw Error('Oyun debugtrap çağırdı: '+a);
    case 0x103:if(this.heapStart)return 1;return this.resize(a)?0:1;
    case 0x111:{const r=this.u32,p=C.RNG>>2;if(a===0)for(let i=0;i<4;i++)r[p+i]=(Math.random()*0xffffffff)>>>0;else{let x=a;for(let i=0;i<4;i++){x=(x+0x9E3779B9)|0;let z=x;z=Math.imul(z^z>>>16,0x85ebca6b);z=Math.imul(z^z>>>13,0xc2b2ae35);r[p+i]=(z^z>>>16)>>>0}}return 0}
    case 0x121:return 0;
    case 0x127:this.prot=b?[a,a+b]:[0,0];return 0;
    case 0x128:return this.undo.length?0:1;
    case 0x129:this.undo.pop();return 0;
    case 0x141:this.setStr(a);return 0;
    case 0x149:this.s(C.IOSYS,a<=2?a:0);this.s(C.IOROCK,b);return 0;
    case 0x178:return this.malloc(a);case 0x179:this.mfree(a);return 0;
    case 0x180:{this.accel??=new Map();const t=this.u8[GB+b];if(t!==0xC0&&t!==0xC1)throw Error('accelfunc: fonksiyon değil');
      const i=this.funcIdx(b);if(a>=1&&a<=13){this.accel.set(b,a);this.tab.set(i,this.rt['acc'+a])}else if(this.accel.delete(b)){this.done.delete(b);this.tab.set(i,this.rt.lazy)}this.accDirty=true;return 0}
    }
    throw Error('Desteklenmeyen opcode 0x'+op.toString(16));
  }
  resize(n){if(n<this.endmem0||n&255)return false;if(n===this.endmem)return true;if(n>this.endmem){try{this.ensure(n)}catch{return false}this.u8.fill(0,GB+this.endmem,GB+n)}this.endmem=n;this.s(C.ENDMEM,n);return true}
  // ---- heap: sorted array of [addr,len]
  malloc(n){
    if(!n)return 0;n=(n+15)&~15;const h=this.heap;
    if(!this.heapStart){this.heapStart=this.endmem;this.heapHint=0}
    let prev=this.heapStart,i=0;
    for(;i<h.length;i++){if(h[i][0]-prev>=n)break;prev=h[i][0]+h[i][1]}
    if(i===h.length&&prev+n>this.endmem){const want=(Math.max(prev+n,this.endmem+((this.endmem-this.heapStart)>>1))+255)&~255;if(!this.resize(want)&&!this.resize((prev+n+255)&~255)){if(!h.length)this.heapStart=0;return 0}}
    h.splice(i,0,[prev,n]);return prev;
  }
  mfree(a){const h=this.heap;let lo=0,hi=h.length;while(lo<hi){const m=(lo+hi)>>1;if(h[m][0]<a)lo=m+1;else hi=m}if(!h[lo]||h[lo][0]!==a)throw Error('mfree: geçersiz adres');h.splice(lo,1);if(!h.length){const s=this.heapStart;this.heapStart=0;this.endmem=s;this.s(C.ENDMEM,s)}}
  // ---- undo: page-shared snapshots, so 12 levels cost little more than one
  snap(){
    const last=this.lastSnap,r0=this.ramstart,len0=this.endmem-r0,n=Math.ceil(len0/PAGE),pages=new Array(n),SH=this.shadow();
    if(SH){const same=last&&last.pages.length===n&&last===this.shSnap&&last.end===this.endmem;if(same){for(let i=0;i<n;i++)pages[i]=last.pages[i];const k=this.rt.pdiff(GB+r0,SH,len0,PAGE,C.DIFF);for(let j=0;j<k;j++){const i=this.u32[(C.DIFF>>2)+j],a=GB+r0+i*PAGE;pages[i]=this.u8.slice(a,a+Math.min(PAGE,len0-i*PAGE))}}else{this.u8.copyWithin(SH,GB+r0,GB+this.endmem);for(let i=0;i<n;i++){const a=GB+r0+i*PAGE;pages[i]=this.u8.slice(a,a+Math.min(PAGE,len0-i*PAGE))}}}
    else for(let i=0;i<n;i++){const a=GB+r0+i*PAGE,len=Math.min(PAGE,this.endmem-r0-i*PAGE),o=last&&last.pages[i];pages[i]=o&&o.length===len&&this.eq(a,o)?o:this.u8.slice(a,a+len)}
    const sp=this.g(C.SP);
    return this.shSnap=this.lastSnap={pages,end:this.endmem,stk:this.u8.slice(SB,SB+sp),fp:this.g(C.FP),heapStart:this.heapStart,heap:this.heap.map(x=>x.slice()),io:[this.g(C.IOSYS),this.g(C.IOROCK),this.g(C.STRTBL)]};
  }
  saveUndo(){this.undo.push(this.snap());if(this.undo.length>this.undoMax)this.undo.shift()}
  // a second copy of RAM inside wasm memory, far enough up that the game's heap does not reach it
  shadow(){const len=this.endmem-this.ramstart;if(len>64<<20)return 0;const at=GB+this.endmem0+(24<<20);if(GB+this.endmem>at)return 0;if(this.mem.buffer.byteLength<at+len){try{this.mem.grow(Math.ceil((at+len-this.mem.buffer.byteLength)/65536));this.views()}catch{return 0}}return at}
  eq(a,o){const n=o.length>>2,x=this.u32,y=o.w??=new Uint32Array(o.buffer,0,n),p=a>>2;for(let i=0;i<n;i++)if(x[p+i]!==y[i])return false;return true}
  apply(u){this.ensure(u.end);const L=this.lastSnap,SH=L&&L===this.shSnap&&L.end===u.end&&this.endmem===u.end&&L.pages.length===u.pages.length?this.shadow():0;this.endmem=u.end;this.s(C.ENDMEM,u.end);const r=GB+this.ramstart;if(SH){const k=this.rt.pdiff(r,SH,u.end-this.ramstart,PAGE,C.DIFF),t=new Set(this.u32.subarray(C.DIFF>>2,(C.DIFF>>2)+k));u.pages.forEach((p,i)=>{if(t.has(i)||p!==L.pages[i]){this.u8.set(p,r+i*PAGE);this.u8.set(p,SH+i*PAGE)}})}else{u.pages.forEach((p,i)=>this.u8.set(p,r+i*PAGE));const S2=this.shadow();if(S2)this.u8.copyWithin(S2,r,GB+u.end)}this.lastSnap=this.shSnap=u;this.u8.set(u.stk,SB);this.s(C.SP,u.stk.length);this.s(C.FP,u.fp);this.heapStart=u.heapStart;this.heap=u.heap.map(x=>x.slice())}
  restoreUndo(){const u=this.undo.pop();this.withProt(()=>this.apply(u))}
  rewindTo(u){this.apply(u);this.s(C.IOSYS,u.io[0]);this.s(C.IOROCK,u.io[1]);this.setStr(u.io[2]);this.s(C.SUSP,1);this.s(C.OUTN,0);this.act=null}
withProt(f){const[a,b]=this.prot;let k=null;if(b>a){k=new Uint8Array(b-a);if(a<this.endmem)k.set(this.u8.subarray(GB+a,GB+Math.min(b,this.endmem)))}f();if(k&&a<this.endmem)this.u8.set(k.subarray(0,this.endmem-a),GB+a)}
  // ---- Quetzal
  swapStack(buf,fp,toBE){ // buf: Uint8Array of the stack. Converts words, leaving the format bytes alone
    const u=new Uint32Array(buf.buffer,buf.byteOffset,buf.length>>2),sw=x=>((x<<24)|((x&0xff00)<<8)|((x>>>8)&0xff00)|(x>>>24))>>>0;
    const skip=[];
    if(toBE){let f=fp;for(;;){skip.push([f+8,f+u[(f+4)>>2]]);if(f<16)break;f=u[(f-4)>>2]}}
    else{ // top stub's frameptr is the last word
      let f=sw(u[u.length-1]);for(;;){skip.push([f+8,f+sw(u[(f+4)>>2])]);if(f<16)break;f=sw(u[(f-4)>>2])}}
    skip.sort((a,b)=>a[0]-b[0]);let k=0;for(let i=0;i<u.length;i++){const o=i*4;while(k<skip.length&&o>=skip[k][1])k++;if(k<skip.length&&o>=skip[k][0])continue;u[i]=sw(u[i])}
  }
  serialize(){
    const end=this.endmem,r0=this.ramstart,ext=this.extstart,sp=this.g(C.SP);
    const o=this.sbuf??=new Buf(1<<20);o.n=0;const w32=v=>o.op(v>>>24,v>>>16&255,v>>>8&255,v&255),tag=s=>o.op(...[...s].map(c=>c.charCodeAt(0)));
    const patch=(p,v)=>{o.b[p]=v>>>24;o.b[p+1]=v>>>16;o.b[p+2]=v>>>8;o.b[p+3]=v};
    tag('FORM');w32(0);tag('IFZS');tag('IFhd');w32(128);o.bytes(this.u8.subarray(GB,GB+128));
    tag('CMem');const lp=o.n;w32(0);w32(end);
    if(!this.orig32){const t=new Uint8Array((ext-r0+3)&~3);t.set(this.ram0);this.orig32=new Uint32Array(t.buffer)}const ob=r0>>2;
    o.need(((end-r0)*1.5|0)+1024);const R=this.u32,O=this.orig32,gw=GB>>2,b=o.b,ew=end>>2,xw=ext>>2;let run=0,n=o.n;
    for(let i=r0>>2;i<ew;i++){const x=R[gw+i]^(i<xw?O[i-ob]:0);if(x===0){run+=4;continue}
      for(let j=0;j<32;j+=8){const d=(x>>>j)&255;if(d===0){run++;continue}while(run>0){b[n++]=0;if(run>256){b[n++]=255;run-=256}else{b[n++]=run-1;run=0}}b[n++]=d}}
    o.n=n;
    run=0;patch(lp,o.n-lp-4);if(o.n&1)o.u8(0);
    if(this.heapStart){tag('MAll');w32(8+this.heap.length*8);w32(this.heapStart);w32(this.heap.length);for(const[a,l]of this.heap){w32(a);w32(l)}}
    tag('Stks');w32(sp);const st=this.u8.slice(SB,SB+sp);this.swapStack(st,this.g(C.FP),true);o.bytes(st);
    patch(4,o.n-8);return o.b.slice(0,o.n);
  }
  deserialize(d){
    try{
      const v=new DataView(d.buffer,d.byteOffset,d.byteLength);if(v.getUint32(0)!==0x464F524D||v.getUint32(8)!==0x49465A53)return false;
      const fend=Math.min(d.length,8+v.getUint32(4));let p=12,mem,stk,mal=null;
      while(p+8<=fend){const t=v.getUint32(p),l=v.getUint32(p+4);p+=8;
        if(t===0x49466864){for(let i=0;i<128;i++)if(d[p+i]!==this.head[i]&&!(i>=0&&this.opts.looseSaves))return false}
        else if(t===0x434D656D)mem=[p,l];else if(t===0x53746B73)stk=d.slice(p,p+l);else if(t===0x4D416C6C)mal=p;
        p+=l+(l&1)}
      if(!mem||!stk||stk.length&3)return false;
      this.withProt(()=>{
        const end=v.getUint32(mem[0]),ext=this.extstart,r0=this.ramstart;this.ensure(end);this.endmem=end;this.s(C.ENDMEM,end);
        this.u8.fill(0,GB+r0,GB+end);this.u8.set(this.ram0.subarray(0,Math.max(0,Math.min(ext,end)-r0)),GB+r0);
        let a=GB+r0,i=mem[0]+4;const e=mem[0]+mem[1],M=this.u8;while(i<e){const c=d[i++];if(c){M[a++]^=c}else a+=d[i++]+1}
        this.swapStack(stk,0,false);this.u8.set(stk,SB);this.s(C.SP,stk.length);
        this.heapStart=0;this.heap=[];if(mal!==null){this.heapStart=v.getUint32(mal);const n=v.getUint32(mal+4);for(let k=0;k<n;k++)this.heap.push([v.getUint32(mal+8+k*8),v.getUint32(mal+12+k*8)]);this.heap.sort((x,y)=>x[0]-y[0])}
      });return true;
    }catch(e){console.error(e);return false}
  }
}
