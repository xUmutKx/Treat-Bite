// Glulx -> WebAssembly compiler. One Glulx function becomes one wasm function;
// all Glulx state (stack, pc) stays in linear memory so saves/undo always work.
export const SB=0xC00000, GB=0x1000000;
export const C={SP:1024,PC:1028,FP:1032,RV:1036,RV2:1040,ARGC:1044,CALLEE:1048,XOP:1052,XA:1056,OUTN:1076,IOSYS:1080,IOROCK:1084,STRTBL:1088,LIMIT:1092,ENDMEM:1096,RAMSTART:1100,SUSP:1104,OVR:1108,TREEIND:1112,ENT:1116,RNG:1120,AP:1200,ARGS:2048,OUTBUF:0x2000,DIFF:0x1C000};
// operand signatures: L load, S store, B branch target
const SIG={0:'',0x10:'LLS',0x11:'LLS',0x12:'LLS',0x13:'LLS',0x14:'LLS',0x15:'LS',0x18:'LLS',0x19:'LLS',0x1A:'LLS',0x1B:'LS',0x1C:'LLS',0x1D:'LLS',0x1E:'LLS',
0x20:'B',0x22:'LB',0x23:'LB',0x24:'LLB',0x25:'LLB',0x26:'LLB',0x27:'LLB',0x28:'LLB',0x29:'LLB',0x2A:'LLB',0x2B:'LLB',0x2C:'LLB',0x2D:'LLB',
0x30:'LLS',0x31:'L',0x32:'SB',0x33:'LL',0x34:'LL',0x40:'LS',0x41:'LS',0x42:'LS',0x44:'LS',0x45:'LS',0x48:'LLS',0x49:'LLS',0x4A:'LLS',0x4B:'LLS',0x4C:'LLL',0x4D:'LLL',0x4E:'LLL',0x4F:'LLL',
0x50:'S',0x51:'LS',0x52:'',0x53:'LL',0x54:'L',0x70:'L',0x71:'L',0x72:'L',0x73:'L',0x100:'LLS',0x101:'L',0x102:'S',0x103:'LS',0x104:'L',0x110:'LS',0x111:'L',
0x120:'',0x121:'S',0x122:'',0x123:'LS',0x124:'LS',0x125:'S',0x126:'S',0x127:'LL',0x128:'S',0x129:'',0x130:'LLS',0x140:'S',0x141:'L',0x148:'SS',0x149:'LL',
0x150:'LLLLLLLS',0x151:'LLLLLLLS',0x152:'LLLLLLS',0x160:'LS',0x161:'LLS',0x162:'LLLS',0x163:'LLLLS',0x170:'LL',0x171:'LLL',0x178:'LS',0x179:'L',0x180:'LL',0x181:'LL',
0x190:'LS',0x191:'LS',0x192:'LS',0x198:'LS',0x199:'LS',0x1A0:'LLS',0x1A1:'LLS',0x1A2:'LLS',0x1A3:'LLS',0x1A4:'LLSS',0x1A8:'LS',0x1A9:'LS',0x1AA:'LS',0x1AB:'LLS',
0x1B0:'LS',0x1B1:'LS',0x1B2:'LS',0x1B3:'LS',0x1B4:'LS',0x1B5:'LS',0x1B6:'LLS',0x1C0:'LLLB',0x1C1:'LLLB',0x1C2:'LLB',0x1C3:'LLB',0x1C4:'LLB',0x1C5:'LLB',0x1C8:'LB',0x1C9:'LB',
0x200:'LSS',0x201:'LLS',0x202:'LLS',0x203:'LSS',0x204:'LLS',0x208:'LLSS',0x209:'LLSS',0x210:'LLLLSS',0x211:'LLLLSS',0x212:'LLLLSS',0x213:'LLLLSS',0x214:'LLLLSS',0x215:'LLLLSS',
0x218:'LLSS',0x219:'LLSS',0x21A:'LLSS',0x21B:'LLLLSS',0x220:'LLSS',0x221:'LLSS',0x222:'LLSS',0x223:'LLSS',0x224:'LLSS',0x225:'LLSS',0x226:'LLLLSS',
0x230:'LLLLLLB',0x231:'LLLLLLB',0x232:'LLLLB',0x233:'LLLLB',0x234:'LLLLB',0x235:'LLLLB',0x238:'LLB',0x239:'LLB'};
const LEAFOP=new Set([0,0x10,0x11,0x12,0x13,0x14,0x15,0x18,0x19,0x1A,0x1B,0x1C,0x1D,0x1E,0x31,0x40,0x41,0x42,0x44,0x45,0x48,0x49,0x4A,0x4B,0x4C,0x4D,0x4E,0x4F]);
const TERM=new Set([0x20,0x31,0x33,0x34,0x104,0x120,0x122,0x32]);
const RESUME=new Set([0x30,0x130,0x160,0x161,0x162,0x163,0x32,0x125,0x123,0x124]);
// imported helpers: name -> [params, results]
const IMP=[['rt','res',1,1],['rt','putch',4,1],['rt','putnum',4,1],['rt','putstr',4,1],['rt','rnd',1,1],['rt','mcopy',3,0],['rt','mzero',2,0],['rt','popn',2,1],['rt','roll',3,0],['rt','bitaddr',2,1],['rt','bitset',3,0],['rt','search',1,1],['rt','f2',3,1],['rt','fj',4,1],['rt','d2',1,0],['rt','dj',1,1],['rt','stkcopy',2,1],['rt','chain',3,1],['rt','xst',6,1],['rt','d1',2,1],['rt','d2_',2,1],['rt','d3',2,1],['rt','d4',2,1],['rt','d5',2,1],['rt','d6',2,1],['rt','d7',2,1],['rt','d8',2,1],['rt','d9',2,1],['rt','d10',2,1],['rt','d11',2,1],['rt','d12',2,1],['rt','d13',2,1],['js','glk',2,1],['js','misc',3,1]];
const FI={};IMP.forEach((x,i)=>FI[x[1]]=i);

export class Buf{
  constructor(n=4096){this.b=new Uint8Array(n);this.n=0}
  need(k){if(this.n+k>this.b.length){const b=new Uint8Array(Math.max(this.b.length*2,this.n+k));b.set(this.b.subarray(0,this.n));this.b=b}}
  u8(x){if(this.n>=this.b.length)this.need(1);this.b[this.n++]=x}
  op(...a){this.need(a.length);for(let i=0;i<a.length;i++)this.b[this.n++]=a[i]}
  u(x){x>>>=0;this.need(5);while(x>127){this.b[this.n++]=x&127|128;x>>>=7}this.b[this.n++]=x}
  s(x){x|=0;this.need(5);for(;;){const c=x&127;x>>=7;if((x===0&&!(c&64))||(x===-1&&(c&64))){this.b[this.n++]=c;return}this.b[this.n++]=c|128}}
  bytes(a){this.need(a.length);this.b.set(a,this.n);this.n+=a.length}
  str(s){const a=new TextEncoder().encode(s);this.u(a.length);this.bytes(a)}
  done(){return this.b.subarray(0,this.n)}
}
const bsw=x=>((x<<24)|((x<<8)&0xff0000)|((x>>>8)&0xff00)|(x>>>24))|0;

export class FnCompiler{
  // vm: {u8, funcIdx(addr), ramstart}; start: function address, or a pc when frag given
  constructor(vm,start,frag){this.vm=vm;this.start=start;this.frag=frag;this.max=0;this.m=vm.u8;this.callees=[]}
  decode(){
    const m=this.m;let p=this.start;
    if(this.frag&&!this.frag.head){this.nloc=this.frag.nloc;this.lpos=this.frag.lpos}
    else{
      this.type=m[GB+p];if(this.type!==0xC0&&this.type!==0xC1)throw Error('Fonksiyon değil: 0x'+p.toString(16));
      p++;const f=[];let n=0;for(;;){const t=m[GB+p++],c=m[GB+p++];f.push(t,c);if(!t)break;if(t!==4)throw Error('Desteklenmeyen yerel tipi '+t);n+=c}
      while(f.length&3)f.push(0);this.fmt=f;this.nloc=n;this.lpos=8+f.length
    }
    this.flen=this.lpos+this.nloc*4;this.code0=p;
    const R=this.frag?.region;const ins=this.ins=new Map(),lead=this.lead=new Set(R?R.leads:[p]),work=R?[...R.leads]:[p];
    const r4=a=>(m[GB+a]<<24|m[GB+a+1]<<16|m[GB+a+2]<<8|m[GB+a+3]);
    while(work.length){
      let pc=work.pop();
      while(!ins.has(pc)){if(R&&(pc<R.a||pc>=R.b))break;if(this.max&&ins.size>this.max)throw Error('big');
        const pc0=pc;let op=m[GB+pc++];
        if(op&0x80){if(op&0x40){op=((op&0x3f)<<24|m[GB+pc]<<16|m[GB+pc+1]<<8|m[GB+pc+2]);pc+=3}else op=(op&0x7f)<<8|m[GB+pc++]}
        const sig=SIG[op];
        if(sig===undefined){ins.set(pc0,{pc:pc0,op:-1,bad:op,o:[],next:pc});break}
        const o=[],k=sig.length;let mp=pc;pc+=(k+1)>>1;
        for(let i=0;i<k;i++){
          const md=i&1?m[GB+mp+(i>>1)]>>4:m[GB+mp+(i>>1)]&15;let v=0;
          switch(md){case 0:case 8:break;case 1:v=m[GB+pc]<<24>>24;pc++;break;case 2:v=(m[GB+pc]<<8|m[GB+pc+1])<<16>>16;pc+=2;break;
          case 3:case 7:case 11:case 15:v=r4(pc);pc+=4;break;case 5:case 9:case 13:v=m[GB+pc];pc++;break;case 6:case 10:case 14:v=m[GB+pc]<<8|m[GB+pc+1];pc+=2;break;
          default:throw Error('Bilinmeyen adres kipi '+md)}
          // kinds: 0 const/discard, 1 memory, 2 local, 3 stack
          if(md<=3)o.push({k:0,v});else if(md<=7)o.push({k:1,v:v>>>0});else if(md===8)o.push({k:3,v:0});else if(md<=11)o.push({k:2,v});else o.push({k:1,v:(v+this.vm.ramstart)>>>0});
        }
        const I={pc:pc0,op,o,next:pc,sig};ins.set(pc0,I);
        if(sig[k-1]==='B'){const b=o[k-1];if(b.k===0&&b.v!==0&&b.v!==1){I.t=(pc+b.v-2)>>>0;lead.add(I.t);work.push(I.t)}}
        if(RESUME.has(op)){lead.add(pc);if(op===0x32)work.push(pc)}
        if(op===0x104&&o[0].k===0){I.t=o[0].v>>>0;lead.add(I.t);work.push(I.t)}
        if(TERM.has(op))break;
      }
    }
    this.order=[...ins.values()].sort((a,b)=>a.pc-b.pc);
    this.leads=[...lead].filter(x=>ins.has(x)).sort((a,b)=>a-b);this.li=new Map(this.leads.map((x,i)=>[x,i]));
    if(!this.frag&&!this.max&&this.order.length>700&&this.vm.split){this.vm.split(this);this.decode()}
  }
  // ---- emit helpers
  k(x){this.c.u8(0x41);this.c.s(x)} get(i){this.c.u8(0x20);this.c.u(i)} set(i){this.c.u8(0x21);this.c.u(i)} tee(i){this.c.u8(0x22);this.c.u(i)}
  call(n){this.c.u8(0x10);this.c.u(FI[n])}
  ld(off){this.c.op(0x28,0);this.c.u(off)} st(off){this.c.op(0x36,0);this.c.u(off)}
  cell(a){this.k(0);this.ld(a)} setcell(a,g){this.k(0);g();this.st(a)}
  swap(){const c=this.c;this.tee(3);this.k(8);c.u8(0x77);this.k(0x00ff00ff);c.u8(0x71);this.get(3);this.k(8);c.u8(0x78);this.k(0xff00ff00);c.u8(0x71);c.u8(0x72)}
  swap16(){const c=this.c;this.tee(3);this.k(8);c.u8(0x74);this.get(3);this.k(8);c.u8(0x76);this.k(255);c.u8(0x71);c.u8(0x72)}
  tmp(){const t=this.tbase+this.tc++;if(this.tc>this.tmax)this.tmax=this.tc;return t}
  // resolve an operand to a side-effect free descriptor
  res(o){if(o.k!==3)return o;if(this.vs.length)return this.vs.pop();
    this.get(2);this.k(4);this.c.u8(0x6b);this.tee(2);this.ld(SB);const t=this.tmp();this.set(t);return{k:4,v:t}}
  val(o){switch(o.k){case 0:this.k(o.v);break;case 1:this.k(0);this.ld(GB+o.v);this.swap();break;case 2:this.get(this.loc(o.v));break;case 4:this.get(o.v);break}}
  loc(v){const i=v>>2;if(this.lm){if(i>=this.lm.lm.length||v&3)throw Error('Yerel değişken sınır dışı');return this.lm.lm[i]}if(i>=this.nloc||v&3)throw Error('Yerel değişken sınır dışı');return 5+i}
  push(g){g();const t=this.tmp();this.set(t);this.vs.push({k:4,v:t})}
  flush(){const v=this.vs,n=v.length;if(!n)return;for(let i=0;i<n;i++){this.get(2);this.val(v[i]);this.st(SB+i*4)}this.get(2);this.k(n*4);this.c.u8(0x6a);this.set(2);v.length=0}
  store(d,g){switch(d.k){case 0:g();this.c.u8(0x1a);break;case 1:this.k(0);g();this.swap();this.st(GB+d.v);break;
    case 2:{const l=this.loc(d.v);if(this.lm){g();this.set(l);break}this.get(1);g();this.tee(l);this.st(SB+this.lpos+d.v);break}case 3:this.push(g)}}
  jump(bi){const d=bi-this.cur-1;if(d>=0){this.c.u8(0x0c);this.c.u(d+this.nest)}else{this.k(bi);this.set(4);this.c.u8(0x0c);this.c.u(this.N-1-this.cur+this.nest)}}
  // leave this region: continue at t in another one
  chain(t){this.k(t);this.get(1);this.get(2);this.call('chain');this.c.u8(0x0f)}
  ret(g){if(this.lm){g();this.set(this.lm.r);this.c.u8(0x0c);this.c.u(this.N-1-this.cur+this.nest);return}this.setcell(C.RV,g);this.k(0);this.c.u8(0x0f)}
  exitPC(g,st){this.setcell(C.PC,g);this.setcell(C.FP,()=>this.get(1));this.setcell(C.SP,()=>this.get(2));this.k(st);this.c.u8(0x0f)}
  // branch if cond() (null = always). operands already resolved, vstack already flushed
  branch(I,b,cond){
    const c=this.c;
    if(b.k===0&&I.t!==undefined){const bi=this.li.get(I.t);
      if(bi===undefined){if(!cond)return this.chain(I.t);cond();c.op(0x04,0x40);this.chain(I.t);c.u8(0x0b);return}
      if(!cond)return this.jump(bi);
      if(bi>this.cur){cond();c.u8(0x0d);c.u(bi-this.cur-1+this.nest);return}
      cond();c.op(0x04,0x40);this.nest++;this.jump(bi);this.nest--;c.u8(0x0b);return}
    if(cond){cond();c.op(0x04,0x40);this.nest++}
    if(b.k===0)this.ret(()=>this.k(b.v));
    else{const t=this.tmp();this.val(b);this.tee(t);this.k(2);c.u8(0x49);c.op(0x04,0x40);this.ret(()=>this.get(t));c.u8(0x0b);
      this.exitPC(()=>{this.get(t);this.k(I.next-2);c.u8(0x6a)},1)}
    if(cond){this.nest--;c.u8(0x0b)}
  }
  args(list){list.forEach((a,i)=>this.setcell(C.ARGS+i*4,()=>this.val(a)))}
  dst(d){return d.k===0?[0,0]:d.k===1?[1,d.v]:d.k===2?[2,d.v]:[3,0]}
  // accelerated veneer routine with a constant address: call the C version straight away
  direct(f,l,d,I){if(f.k!==0)return false;const a=this.vm.accel?.get(f.v>>>0);if(!a)return this.inline(f,l,d,I);const t=this.tmp(),c=this.c,Z={k:0,v:0},fn=a===2?'d2_':'d'+a,R=this.vm.rt;
    const slow=()=>{this.val(l[0]||Z);this.val(l[1]||Z);this.call(fn);this.set(t)};
    const kd=a===5||a===11?'c':a===6||a===12?'v':a===3||a===9?'a':a===7||a===13?'p':'';
    if(kd&&!this.cold&&l[1]&&l[1].k===0&&l[0]&&R.prow){const id=l[1].v>>>0,row=kd==='c'?R.crow(id):kd==='p'&&id>=R.indv()?0:R.prow(id);
      if(row){const i=this.tmp(),v=this.tmp(),o0=R.obj0()|0,n=R.nobj();
        c.op(0x02,0x40);c.op(0x02,0x40); // done / slow
        this.val(l[0]);this.k(o0);c.u8(0x6b);this.k(5);c.u8(0x78);this.tee(i);this.k(n);c.u8(0x4f);c.op(0x0d,0);
        if(kd==='c'){this.get(i);this.k(2);c.u8(0x76);c.op(0x2d,0);c.u(row);this.get(i);this.k(3);c.u8(0x71);this.k(1);c.u8(0x74);c.u8(0x76);this.tee(v);this.k(1);c.u8(0x71);c.u8(0x45);c.op(0x0d,0);this.get(v);this.k(1);c.u8(0x76);this.k(1);c.u8(0x71);this.set(t)}
        else{this.get(i);this.k(2);c.u8(0x74);this.ld(row);this.tee(v);this.k(2);c.u8(0x4d);c.op(0x0d,0);if(kd==='v'){this.get(v);this.ld(GB);this.swap()}else if(kd==='a')this.get(v);else this.k(1);this.set(t)}
        c.op(0x0c,1);c.u8(0x0b);this.nest++;slow();this.nest--;c.u8(0x0b);this.store(d,()=>this.get(t));return true}}
    slow();this.store(d,()=>this.get(t));return true}
  // ---- inlining of small leaf routines (array readers, type tests...)
  leaf(a,depth){
    const M=this.vm.inl??=new Map();let v=M.get(a);if(v!==undefined)return v;if(depth>3)return false;M.set(a,false);
    let f;try{f=new FnCompiler(this.vm,a);f.max=92;f.decode()}catch{return false}
    if(f.type!==0xC1||f.nloc>14||f.order.length>90||f.leads[0]!==f.code0)return false;let cost=0,bail=false,wr=false,first=true;const seen=new Set();
    for(const I of f.order){const o=I.op;cost++;
      // reads of a global before this routine writes it make a restart unsafe
      for(let i=0;i<I.o.length;i++)if(I.sig[i]==='L'&&I.o[i].k===1&&!seen.has(I.o[i].v))seen.add(-I.o[i].v-1);
      if(o>=0x160&&o<=0x163||o===0x30){const t=I.o[0];if(t.k!==0)return false;const q=t.v>>>0;
        if(o!==0x30){if(this.vm.accel?.get(q)){first=false;continue}const g=this.leaf(q,depth+1);if(g){cost+=g.cost;if(g.bail)bail=true;if(g.wr)wr=true;continue}}
        if(first||!this.vm.hotSet||this.vm.hotSet.has(q))return false;I.bail=bail=true;continue}
      if(o>=0x70&&o<=0x73){if(first)return false;I.bail=bail=true;continue}
      if(o>=0x20&&o<=0x2D){first=false;const b=I.o[I.o.length-1];if(b.k!==0||(I.t!==undefined&&I.t<=I.pc))return false;continue}
      if(!LEAFOP.has(o))return false;if(o>=0x4C&&o<=0x4F)wr=true;
      if(o===0x31)first=false;const d=I.sig.lastIndexOf('S');if(d>=0&&I.o[d].k===1){if(seen.has(-I.o[d].v-1))wr=true;else seen.add(I.o[d].v)}}
    if(cost>220||(bail&&wr))return false;f.cost=cost;f.bail=bail;f.wr=wr;M.set(a,f);return f}
  inline(f,l,d,I0){
    if(f.k!==0||this.cold)return false;const g=this.leaf(f.v>>>0,0);if(!g||(this.grow=(this.grow||0)+g.cost)>2600)return false;
    const c=this.c,n=g.nloc,top=!this.lm,wrap=top&&g.bail;
    let keep=null;if(wrap){keep=l.map(x=>{if(x.k===0)return x;const t=this.tmp();this.val(x);this.set(t);return{k:4,v:t}});l=keep;this.flush();c.op(0x02,0x40);c.op(0x02,0x40)}
    const base=top?0:this.N-1-this.cur+this.nest+1+this.lm.base;
    const sv=[this.vs,this.cur,this.N,this.nest,this.li,this.lm];
    const lm=[];for(let i=0;i<n;i++)lm.push(this.tmp());
    for(let i=0;i<n;i++)this.val(l[i]||{k:0,v:0});for(let i=n-1;i>=0;i--)this.set(lm[i]);
    const r=this.tmp(),sp=this.tmp(),t0=this.tc;this.get(2);this.set(sp);
    this.vs=[];this.cur=-1;this.N=g.leads.length;this.nest=0;this.li=g.li;this.lm={lm,r,base};
    c.op(0x02,0x40);for(let i=0;i<this.N;i++)c.op(0x02,0x40);
    const ord=g.order;
    for(let i=0;i<ord.length;i++){const I=ord[i];if(g.li.has(I.pc)){this.cur++;c.u8(0x0b);this.vs.length=0}if(!this.vs.length)this.tc=t0;
      if(I.bail){c.u8(0x0c);c.u(this.N-1-this.cur+this.nest+1+base);this.vs.length=0;
        // skip to the next block: nothing after a bail-out runs
        while(i+1<ord.length&&!g.li.has(ord[i+1].pc))i++;continue}
      this.inst(I);
      if(I.op!==0x31&&I.op!==0x20){const nx=ord[i+1];if(!nx||nx.pc!==I.next){this.flush();this.jump(g.li.get(I.next))}else if(g.li.has(nx.pc))this.flush()}}
    c.u8(0x0b);[this.vs,this.cur,this.N,this.nest,this.li,this.lm]=sv;this.tc=t0;this.get(sp);this.set(2);
    if(wrap){c.op(0x0c,1);c.u8(0x0b);this.get(sp);this.set(2);this.nest++;this.args(keep);this.setcell(C.ARGC,()=>this.k(keep.length));this.callFn(I0,f,d);this.cell(C.RV);this.set(r);this.nest--;c.u8(0x0b)}
    this.store(d,()=>this.get(r));return true}
  // common call sequence: args are already in ARGS and ARGC set
  invoke(I,f,d){this.callFn(I,f,d);this.store(d,()=>this.cell(C.RV))}
  callFn(I,f,d){
    const c=this.c,[dt,da]=this.dst(d);const fv=f.k===0?null:(()=>{const t=this.tmp();this.val(f);this.set(t);return t})();
    this.flush();
    const w=(o,g)=>{this.get(2);g();this.st(SB+o)};
    w(0,()=>this.k(dt));w(4,()=>this.k(da));w(8,()=>this.k(I.next));w(12,()=>this.get(1));
    this.setcell(C.CALLEE,()=>fv===null?this.k(f.v):this.get(fv));
    this.k(0);this.get(2);this.k(16);c.u8(0x6a);this.tee(4);this.get(4);
    if(fv===null){this.callees.push(f.v>>>0);this.k(this.vm.funcIdx(f.v>>>0))}else{this.get(fv);this.call('res')}
    c.op(0x11,0,0);this.tee(3);c.op(0x04,0x40);this.get(3);c.u8(0x0f);c.u8(0x0b);
  }
  exitOp(I,args,d,op){args.forEach((a,i)=>this.setcell(C.XA+i*4,()=>this.val(a)));this.flush();const[dt,da]=this.dst(d);this.k(dt);this.k(da);this.k(I.next);this.get(1);this.get(2);this.k(op);this.call('xst');this.c.u8(0x0f)}
  compile(){
    this.decode();const c=this.c=new Buf(this.order.length*40+256);
    const N=this.N=this.leads.length;this.tbase=5+this.nloc;this.tc=0;this.tmax=0;this.vs=[];this.nest=0;this.cur=-1;
    // prologue
    const P=!this.frag||this.frag.region&&this.frag.head;
    const reload=()=>{for(let i=0;i<this.nloc;i++){this.get(1);this.ld(SB+this.lpos+i*4);this.set(5+i)}this.get(0);this.k(1);c.u8(0x6b);this.set(4)};
    if(P){
      this.get(0);c.op(0x04,0x40);reload();c.u8(0x05);
      const w=(o,g)=>{this.get(1);g();this.st(SB+o)};
      w(0,()=>this.k(this.flen));w(4,()=>this.k(this.lpos));
      for(let i=0;i<this.fmt.length;i+=4){const v=this.fmt[i]|this.fmt[i+1]<<8|this.fmt[i+2]<<16|this.fmt[i+3]<<24;w(8+i,()=>this.k(v))}
      if(this.type===0xC1){
        // args beyond argc read as 0
        if(this.nloc){this.cell(C.ARGC);this.set(3);for(let i=0;i<this.nloc;i++){w(this.lpos+i*4,()=>{this.cell(C.ARGS+i*4);this.k(0);this.get(3);this.k(i);c.u8(0x4b);c.u8(0x1b);this.tee(5+i)})}}
        this.get(1);this.k(this.flen);c.u8(0x6a);this.set(2);
      }else{
        for(let i=0;i<this.nloc;i++){w(this.lpos+i*4,()=>this.k(0))}
        this.get(1);this.k(this.flen);c.u8(0x6a);this.set(2);
        // push args in reverse, then argc
        this.cell(C.ARGC);this.set(4);
        c.op(0x02,0x40);c.op(0x03,0x40);this.get(4);c.u8(0x45);c.op(0x0d,1);
        this.get(4);this.k(1);c.u8(0x6b);this.set(4);
        this.get(2);this.get(4);this.k(2);c.u8(0x74);this.ld(C.ARGS);this.st(SB);this.get(2);this.k(4);c.u8(0x6a);this.set(2);c.op(0x0c,0);c.u8(0x0b);c.u8(0x0b);
        this.get(2);this.cell(C.ARGC);this.st(SB);this.get(2);this.k(4);c.u8(0x6a);this.set(2);
      }
      // deep recursion: unwind to the dispatcher instead of overflowing the native stack
      this.get(2);this.cell(C.LIMIT);c.u8(0x4b);c.op(0x04,0x40);this.exitPC(()=>this.k(this.code0),1);c.u8(0x0b);
      this.k(this.li.get(this.code0));this.set(4);c.u8(0x0b);
    }else reload();
    c.op(0x03,0x40);for(let i=0;i<N;i++)c.op(0x02,0x40);
    this.get(4);c.u8(0x0e);c.u(N-1);for(let i=0;i<N;i++)c.u(i);
    const ord=this.order;
    for(let i=0;i<ord.length;i++){
      const I=ord[i];
      if(this.li.has(I.pc)){this.cur++;c.u8(0x0b);this.vs.length=0}
      if(!this.vs.length)this.tc=0;
      this.inst(I);
      if(!TERM.has(I.op)&&I.op!==-1){
        const nx=ord[i+1];
        if(!nx||nx.pc!==I.next){this.flush();const bi=this.li.get(I.next);if(bi!==undefined)this.jump(bi);else this.chain(I.next)}
        else if(this.li.has(nx.pc))this.flush();
      }
    }
    c.u8(0x0b);c.u8(0);c.u8(0x0b);
    const h=new Buf(16);h.u(1);h.u(2+this.nloc+this.tmax);h.u8(0x7f);
    const out=new Buf(h.n+c.n+8);out.u(h.n+c.n);out.bytes(h.done());out.bytes(c.done());
    return out.done();
  }
  bin(o,code){const a=this.res(o[0]),b=this.res(o[1]);this.store(o[2],()=>{this.val(a);this.val(b);this.c.u8(code)})}
  inst(I){
    const c=this.c,o=I.o,op=I.op;
    switch(op){
    case -1:{this.flush();this.k(I.bad);this.k(I.pc);this.k(0);c.u8(0x1a);c.u8(0x1a);c.u8(0x1a);this.k(1);this.k(I.bad);this.k(I.pc);this.call('misc');c.u8(0);return}
    case 0:return;
    case 0x10:return this.bin(o,0x6a);case 0x11:return this.bin(o,0x6b);case 0x12:return this.bin(o,0x6c);
    case 0x13:{const a=this.res(o[0]),b=this.res(o[1]);
      // MIN/-1 would trap in wasm: negate instead
      if(b.k===0&&b.v!==-1)return this.store(o[2],()=>{this.val(a);this.val(b);c.u8(0x6d)});
      const x=this.tmp(),y=this.tmp(),r=this.tmp();this.val(a);this.set(x);this.val(b);this.tee(y);this.k(-1);c.u8(0x46);c.op(0x04,0x7f);this.k(0);this.get(x);c.u8(0x6b);c.u8(0x05);this.get(x);this.get(y);c.u8(0x6d);c.u8(0x0b);this.set(r);
      return this.store(o[2],()=>this.get(r))}
    case 0x14:return this.bin(o,0x6f);
    case 0x15:{const a=this.res(o[0]);return this.store(o[1],()=>{this.k(0);this.val(a);c.u8(0x6b)})}
    case 0x18:return this.bin(o,0x71);case 0x19:return this.bin(o,0x72);case 0x1A:return this.bin(o,0x73);
    case 0x1B:{const a=this.res(o[0]);return this.store(o[1],()=>{this.val(a);this.k(-1);c.u8(0x73)})}
    case 0x1C:case 0x1D:case 0x1E:{const a=this.res(o[0]),b=this.res(o[1]),code=op===0x1C?0x74:op===0x1D?0x75:0x76;
      if(b.k===0){const s=b.v>>>0;if(s<32)return this.store(o[2],()=>{this.val(a);this.k(s);c.u8(code)});return this.store(o[2],()=>{if(op===0x1D){this.val(a);this.k(31);c.u8(0x75)}else this.k(0)})}
      const y=this.tmp();this.val(b);this.set(y);
      return this.store(o[2],()=>{this.val(a);if(op===0x1D){this.get(y);this.k(31);this.get(y);this.k(32);c.u8(0x49);c.u8(0x1b);c.u8(0x75)}else{this.get(y);c.u8(code);this.k(0);this.get(y);this.k(32);c.u8(0x49);c.u8(0x1b)}})}
    case 0x20:{const b=this.res(o[0]);this.flush();return this.branch(I,b,null)}
    case 0x22:case 0x23:{const a=this.res(o[0]),b=this.res(o[1]);this.flush();return this.branch(I,b,()=>{this.val(a);if(op===0x22)c.u8(0x45)})}
    case 0x24:case 0x25:case 0x26:case 0x27:case 0x28:case 0x29:case 0x2A:case 0x2B:case 0x2C:case 0x2D:{
      const a=this.res(o[0]),b=this.res(o[1]),t=this.res(o[2]);this.flush();
      const code=[0x46,0x47,0x48,0x4e,0x4a,0x4c,0x49,0x4f,0x4b,0x4d][op-0x24];return this.branch(I,t,()=>{this.val(a);this.val(b);c.u8(code)})}
    case 0x30:case 0x34:{
      const f=this.res(o[0]),n=this.res(o[1]);
      if(n.k===0){const k=n.v;const l=[];for(let i=0;i<k;i++)l.push(this.res({k:3}));if(op===0x30&&this.direct(f,l,o[2],I))return;this.args(l);this.setcell(C.ARGC,()=>this.k(k))}
      else{this.flush();const t=this.tmp();this.val(n);this.set(t);this.get(t);this.get(2);this.call('popn');this.set(2);this.setcell(C.ARGC,()=>this.get(t))}
      if(op===0x30)return this.invoke(I,f,o[2]);
      this.setcell(C.CALLEE,()=>this.val(f));this.setcell(C.SP,()=>this.get(1));this.k(4);c.u8(0x0f);return}
    case 0x160:case 0x161:case 0x162:case 0x163:{const n=op-0x160,f=this.res(o[0]),l=[];for(let i=0;i<n;i++)l.push(this.res(o[1+i]));if(this.direct(f,l,o[n+1],I))return;this.args(l);this.setcell(C.ARGC,()=>this.k(n));return this.invoke(I,f,o[n+1])}
    case 0x31:{const a=this.res(o[0]);return this.ret(()=>this.val(a))}
    case 0x32:{const[dt,da]=this.dst(o[0]);let b=this.res(o[1]);if(b.k){const q=this.tmp();this.val(b);this.set(q);b={k:4,v:q}}this.flush();
      this.k(dt);this.k(da);this.k(I.next);this.get(1);this.get(2);this.k(0);this.call('xst');c.u8(0x1a);this.get(2);this.k(16);c.u8(0x6a);this.set(2);const t=this.tmp();this.get(2);this.set(t);
      this.store(o[0],()=>this.get(t));this.flush();return this.branch(I,b,null)}
    case 0x33:{const a=this.res(o[0]),b=this.res(o[1]);this.setcell(C.XA,()=>this.val(a));this.setcell(C.SP,()=>this.val(b));this.setcell(C.XOP,()=>this.k(0x33));this.k(2);c.u8(0x0f);return}
    case 0x40:{const a=this.res(o[0]);if(a.k===4&&o[1].k===3){this.vs.push(a);return}return this.store(o[1],()=>this.val(a))}
    case 0x41:case 0x42:{const s=op===0x41;let g;const a=o[0];
      if(a.k===1)g=()=>{this.k(0);c.op(s?0x2f:0x2d,0);c.u(GB+a.v);if(s)this.swap16(),this.k(0xffff),c.u8(0x71)};else{const r=this.res(a);g=()=>{this.val(r);this.k(s?0xffff:0xff);c.u8(0x71)}}
      if(o[1].k===1){this.k(0);g();if(s)this.swap16();c.op(s?0x3b:0x3a,0);c.u(GB+o[1].v);return}return this.store(o[1],g)}
    case 0x44:case 0x45:{const a=this.res(o[0]);return this.store(o[1],()=>{this.val(a);c.u8(op===0x44?0xc1:0xc0)})}
    case 0x48:case 0x49:case 0x4A:{const a=this.res(o[0]),b=this.res(o[1]);return this.store(o[2],()=>{const off=this.addr(a,b,op===0x48?2:op===0x49?1:0);if(op===0x48){this.ld(off);this.swap()}else if(op===0x49){c.op(0x2f,0);c.u(off);this.swap16();this.k(0xffff);c.u8(0x71)}else{c.op(0x2d,0);c.u(off)}})}
    case 0x4B:{const a=this.res(o[0]),b=this.res(o[1]);return this.store(o[2],()=>{this.val(a);this.val(b);this.call('bitaddr')})}
    case 0x4C:case 0x4D:case 0x4E:{const a=this.res(o[0]),b=this.res(o[1]),v=this.res(o[2]);const off=this.addr(a,b,op===0x4C?2:op===0x4D?1:0);
      if(op===0x4C){if(v.k===0)this.k(bsw(v.v));else{this.val(v);this.swap()}this.st(off)}else if(op===0x4D){this.val(v);this.swap16();c.op(0x3b,0);c.u(off)}else{this.val(v);c.op(0x3a,0);c.u(off)}return}
    case 0x4F:{const a=this.res(o[0]),b=this.res(o[1]),v=this.res(o[2]);this.val(a);this.val(b);this.val(v);this.call('bitset');return}
    case 0x50:this.flush();return this.store(o[0],()=>{this.get(2);this.get(1);c.u8(0x6b);this.k(this.flen);c.u8(0x6b);this.k(2);c.u8(0x76)});
    case 0x51:{const a=this.res(o[0]);this.flush();return this.store(o[1],()=>{this.get(2);this.val(a);this.k(2);c.u8(0x74);c.u8(0x6b);this.ld(SB-4)})}
    case 0x52:{if(this.vs.length>1){const n=this.vs.length,t=this.vs[n-1];this.vs[n-1]=this.vs[n-2];this.vs[n-2]=t;return}this.flush();this.k(2);this.k(1);this.get(2);this.call('roll');return}
    case 0x53:{const a=this.res(o[0]),b=this.res(o[1]);this.flush();this.val(a);this.val(b);this.get(2);this.call('roll');return}
    case 0x54:{const a=this.res(o[0]);this.flush();this.val(a);this.get(2);this.call('stkcopy');this.set(2);return}
    case 0x70:case 0x71:case 0x72:case 0x73:{const a=this.res(o[0]);this.flush();this.val(a);if(op===0x70){this.k(255);c.u8(0x71)}this.k(I.next);this.get(1);this.get(2);this.call(op===0x71?'putnum':op===0x72?'putstr':'putch');this.tee(3);c.op(0x04,0x40);this.get(3);c.u8(0x0f);c.u8(0x0b);return}
    case 0x102:return this.store(o[0],()=>this.cell(C.ENDMEM));
    case 0x104:{if(I.t!==undefined){this.flush();const bi=this.li.get(I.t);return bi===undefined?this.chain(I.t):this.jump(bi)}const a=this.res(o[0]);this.flush();return this.exitPC(()=>this.val(a),1)}
    case 0x110:{const a=this.res(o[0]),t=this.tmp();this.val(a);this.call('rnd');this.set(t);return this.store(o[1],()=>this.get(t))}
    case 0x120:this.k(0);this.k(0);this.k(I.next);this.get(1);this.get(2);this.k(0x120);this.call('xst');c.u8(0x0f);return;
    case 0x122:return this.exitOp(I,[],{k:0},op);
    case 0x123:case 0x124:{const a=this.res(o[0]);return this.exitOp(I,[a],o[1],op)}
    case 0x125:case 0x126:return this.exitOp(I,[],o[0],op);
    case 0x130:{
      const s=this.res(o[0]),n=this.res(o[1]);let nt;
      if(n.k===0){const l=[];for(let i=0;i<n.v;i++)l.push(this.res({k:3}));this.args(l)}
      else{this.flush();nt=this.tmp();this.val(n);this.set(nt);this.get(nt);this.get(2);this.call('popn');this.set(2)}
      const st=this.tmp();this.val(s);this.set(st);this.flush();this.setcell(C.SP,()=>this.get(2));this.setcell(C.FP,()=>this.get(1));
      this.get(st);nt===undefined?this.k(n.v):this.get(nt);this.call('glk');const r=this.tmp();this.set(r);this.cell(C.SP);this.set(2);
      this.cell(C.SUSP);c.op(0x04,0x40);{const[dt,da]=this.dst(o[2]);this.k(dt);this.k(da);this.k(I.next);this.get(1);this.get(2);this.k(0x130);this.call('xst');c.u8(0x0f)}c.u8(0x0b);
      return this.store(o[2],()=>this.get(r))}
    case 0x140:return this.store(o[0],()=>this.cell(C.STRTBL));
    case 0x148:this.store(o[0],()=>this.cell(C.IOSYS));return this.store(o[1],()=>this.cell(C.IOROCK));
    case 0x150:case 0x151:case 0x152:{const n=op===0x152?6:7,l=[];for(let i=0;i<n;i++)l.push(this.res(o[i]));this.args(l);const t=this.tmp();this.k(op);this.call('search');this.set(t);return this.store(o[n],()=>this.get(t))}
    case 0x170:{const a=this.res(o[0]),b=this.res(o[1]);this.val(a);this.val(b);this.call('mzero');return}
    case 0x171:{const a=this.res(o[0]),b=this.res(o[1]),d=this.res(o[2]);this.val(a);this.val(b);this.val(d);this.call('mcopy');return}
    case 0x181:{const a=this.res(o[0]),b=this.res(o[1]);this.val(a);this.k(2);c.u8(0x74);this.val(b);this.st(C.AP);return}
    }
    if(op>=0x190&&op<0x1C0){const sg=I.sig,n=sg.lastIndexOf('L')+1,a=this.res(o[0]),b=n>1?this.res(o[1]):{k:0,v:0},t=this.tmp();this.k(op);this.val(a);this.val(b);this.call('f2');this.set(t);this.store(o[n],()=>this.get(t));if(sg.length>n+1)this.store(o[n+1],()=>this.cell(C.RV2));return}
    if(op>=0x1C0&&op<0x1D0){const n=o.length-1,l=[];for(let i=0;i<n;i++)l.push(this.res(o[i]));const b=this.res(o[n]);this.flush();while(l.length<3)l.push({k:0,v:0});return this.branch(I,b,()=>{this.k(op);l.forEach(x=>this.val(x));this.call('fj')})}
    if(op>=0x200&&op<0x230){const n=I.sig.lastIndexOf('L')+1,l=[];for(let i=0;i<n;i++)l.push(this.res(o[i]));this.args(l);this.k(op);this.call('d2');this.store(o[n],()=>this.cell(C.RV));if(o.length>n+1)this.store(o[n+1],()=>this.cell(C.RV2));return}
    if(op>=0x230){const n=o.length-1,l=[];for(let i=0;i<n;i++)l.push(this.res(o[i]));const b=this.res(o[n]);this.flush();this.args(l);return this.branch(I,b,()=>{this.k(op);this.call('dj')})}
    // everything else: misc(op,a,b) in JS
    {const l=[];let i=0;for(;i<I.sig.length&&I.sig[i]==='L';i++)l.push(this.res(o[i]));while(l.length<2)l.push({k:0,v:0});const t=this.tmp();this.k(op);this.val(l[0]);this.val(l[1]);this.call('misc');this.set(t);if(i<o.length)this.store(o[i],()=>this.get(t))}
  }
  // address expression base+idx<<sh; returns the static offset to use
  addr(a,b,sh){
    if(b.k===0){const d=b.v<<sh;if(a.k===0){this.k(0);return GB+((a.v+d)>>>0)}if(d>=0&&d<0x10000){this.val(a);return GB+d}this.val(a);this.k(d);this.c.u8(0x6a);return GB}
    if(a.k===0){this.val(b);if(sh){this.k(sh);this.c.u8(0x74)}this.k(a.v);this.c.u8(0x6a);return GB}
    this.val(a);this.val(b);if(sh){this.k(sh);this.c.u8(0x74)}this.c.u8(0x6a);return GB}
}

export function buildModule(list,mem,tab){ // list: [{idx,body}]
  const o=new Buf(list.reduce((n,f)=>n+f.body.length+24,2048));o.op(0,0x61,0x73,0x6d,1,0,0,0);
  const sec=(id,f)=>{const b=new Buf(1024);f(b);o.u8(id);o.u(b.n);o.bytes(b.done())};
  const ty=[[3,1]];const ti=(p,r)=>{let i=ty.findIndex(x=>x[0]===p&&x[1]===r);if(i<0){ty.push([p,r]);i=ty.length-1}return i};const it=IMP.map(x=>ti(x[2],x[3]));
  sec(1,b=>{b.u(ty.length);for(const[p,r]of ty){b.u8(0x60);b.u(p);for(let i=0;i<p;i++)b.u8(0x7f);b.u(r);if(r)b.u8(0x7f)}});
  sec(2,b=>{b.u(IMP.length+2);IMP.forEach((x,i)=>{b.str(x[0]);b.str(x[1]);b.u8(0);b.u(it[i])});b.str('env');b.str('memory');b.op(2,1);b.u(512);b.u(65536);b.str('env');b.str('__indirect_function_table');b.op(1,0x70,0);b.u(1)});
  sec(3,b=>{b.u(list.length);list.forEach(()=>b.u(0))});
  sec(9,b=>{b.u(list.length);list.forEach((f,i)=>{b.u(0);b.u8(0x41);b.s(f.idx);b.u8(0x0b);b.u(1);b.u(IMP.length+i)})});
  sec(10,b=>{b.u(list.length);for(const f of list)b.bytes(f.body)});
  if(globalThis.TB_NAMES)sec(0,b=>{b.str('name');const n=new Buf();n.u(list.length);list.forEach((f,i)=>{n.u(IMP.length+i);n.str('G'+f.a.toString(16))});b.u8(1);b.u(n.n);b.bytes(n.done())});
  return o.done();
}
