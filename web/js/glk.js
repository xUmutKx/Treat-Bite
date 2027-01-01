// Glk 0.7.5 library for the worker. Output is batched and handed to ui(msg) once per glk_select.
import {C,GB} from './jit.js';
const WT={PAIR:1,BLANK:2,BUF:3,GRID:4,GFX:5};
const EXT={0:'.glkdata',1:'.glksave',2:'.txt',3:'.txt'};
const KEYS={left:0xfffffffe,right:0xfffffffd,up:0xfffffffc,down:0xfffffffb,enter:0xfffffffa,backspace:0xfffffff9,escape:0xfffffff8,tab:0xfffffff7,pageup:0xfffffff6,pagedown:0xfffffff5,home:0xfffffff4,end:0xfffffff3};
export const cps=s=>Array.from(s,c=>c.codePointAt(0));
const lat=c=>c<256?c:63;
function str(a,i,n){let s='';while(n>0){const k=Math.min(n,4096);s+=String.fromCodePoint.apply(null,a.subarray(i,i+k).map?.(c=>c>0x10ffff?63:c)??a);i+=k;n-=k}return s}
export class Glk{
  // host: {ui(msg), image(num)->{w,h}|null, resource(usage,num)->{data,text}|null, files:Map, persist(name,data|null)}
  constructor(host,metrics){
    this.h=host;this.m=metrics;this.id=100;this.win=new Map();this.str=new Map();this.fref=new Map();this.sch=new Map();
    this.root=null;this.cur=null;this.susp=false;this.evq=[];this.hints={3:{},4:{}};this.wait=null;this.timer=0;this.layoutDirty=true;this.sounds=[];this.out=[];
  }
  attach(vm){this.vm=vm}
  // ---- memory refs
  ref(p,v){if(!p)return;if(p===0xffffffff)this.vm.pushStk(v);else this.vm.w4(p,v)}
  struct(p,a){if(!p)return;if(p===0xffffffff)a.forEach(v=>this.vm.pushStk(v>>>0));else a.forEach((v,i)=>this.vm.w4(p+i*4,v))}
  rd(p,n){if(p===0xffffffff){const r=[];for(let i=0;i<n;i++)r.push(this.vm.popStk()|0);return r}const r=[];for(let i=0;i<n;i++)r.push(this.vm.m4(p+i*4)|0);return r}
  cstr(p){const m=this.vm.u8;if(m[GB+p]===0xE0)p++;let s='';for(;;){const c=m[GB+p++];if(!c)return s;s+=String.fromCharCode(c)}}
  ustr(p){if(this.vm.u8[GB+p]===0xE2)p+=4;let s='';for(;;){const c=this.vm.m4(p);p+=4;if(!c)return s;s+=String.fromCodePoint(c>0x10ffff?63:c)}}
  // ---- streams
  newStr(o){const s=Object.assign({id:this.id++,rc:0,wc:0,pos:0},o);this.str.set(s.id,s);return s}
  put(s,t){ // t: js string
    if(!s||s.ro)return;
    switch(s.k){
    case'w':{s.wc+=t.length;const w=s.win;if(w.line&&w.type!==WT.PAIR){}this.winPut(w,t);if(w.echo)this.put(w.echo,t);break}
    case'm':{const vm=this.vm;for(const ch of t){const c=ch.codePointAt(0);s.wc++;if(s.pos<s.len){if(s.buf){if(s.uni)vm.w4(s.buf+s.pos*4,c);else vm.u8[GB+s.buf+s.pos]=lat(c)}s.pos++;if(s.pos>s.eof)s.eof=s.pos}}break}
    case'f':for(const ch of t){const c=ch.codePointAt(0);s.wc++;this.fput(s,s.uni?c:lat(c))}break;
    }
  }
  fneed(s,n){if(n>s.d.length){const d=new s.d.constructor(Math.max(n,s.d.length*2,1024));d.set(s.d.subarray(0,s.eof));s.d=d}}
  fput(s,c){if(s.k2==='u32'||!s.uni){this.fneed(s,s.pos+1);s.d[s.pos++]=c}else{this.fneed(s,s.pos+4);s.d[s.pos++]=c>>>24;s.d[s.pos++]=c>>>16;s.d[s.pos++]=c>>>8;s.d[s.pos++]=c}if(s.pos>s.eof)s.eof=s.pos}
  fget(s){if(s.k==='m'){if(s.pos>=s.eof||!s.buf)return-1;const c=s.uni?this.vm.m4(s.buf+s.pos*4):this.vm.u8[GB+s.buf+s.pos];s.pos++;return c}
    if(s.k!=='f'||s.pos>=s.eof)return-1;if(s.k2==='u32'||!s.uni)return s.d[s.pos++];const d=s.d,p=s.pos;s.pos+=4;return((d[p]<<24|d[p+1]<<16|d[p+2]<<8|d[p+3])>>>0)}
  openFile(f,mode,uni){
    const nm=f.name,old=this.h.files.get(nm),txt=f.txt;if(mode===2&&!old)return 0;
    const s={k:'f',file:nm,mode,uni,rock:0,ro:mode===2,wo:mode===1||mode===5};
    if(txt&&uni){s.k2='u32';const a=old&&mode!==1?cps(new TextDecoder().decode(old)):[];s.d=Uint32Array.from(a);s.eof=a.length}
    else if(old&&mode!==1){s.d=mode===2?old:old.slice();s.eof=old.length}else{s.d=new Uint8Array(mode===1?4096:64);s.eof=0}
    if(mode===5)s.pos=s.eof;if(mode!==2&&!old)this.h.files.set(nm,new Uint8Array(0));
    return s;
  }
  closeStr(s){const r=[s.rc,s.wc];if(s.k==='f'&&!s.ro){let d=s.d.subarray(0,s.eof);if(s.k2==='u32')d=new TextEncoder().encode(str(d,0,d.length));else d=d.slice();this.h.files.set(s.file,d);this.h.persist(s.file,d)}
    if(this.cur===s)this.cur=null;for(const w of this.win.values())if(w.echo===s)w.echo=null;this.str.delete(s.id);return r}
  writeStream(id,data){const s=this.str.get(id);if(!s||s.ro)return false;if(s.k==='f'&&s.k2!=='u32'){this.fneed(s,s.pos+data.length);s.d.set(data,s.pos);s.pos+=data.length;if(s.pos>s.eof)s.eof=s.pos;s.wc+=data.length;return true}if(s.k==='m'){for(const b of data)this.put(s,String.fromCharCode(b));return true}return false}
  readStream(id){const s=this.str.get(id);if(!s)return null;if(s.k==='f'&&s.k2!=='u32'){const d=s.d.slice(s.pos,s.eof);s.pos=s.eof;return d}if(s.k==='m'&&!s.uni){return this.vm.u8.slice(GB+s.buf+s.pos,GB+s.buf+s.eof)}return null}
  // fast paths from the VM
  putCh(c){if(this.cur)this.put(this.cur,String.fromCodePoint(c>0x10ffff?63:c))}
  putText(t){if(this.cur)this.put(this.cur,t)}
  putBuf(u,i,n){const s=this.cur;if(!s)return;
    if(s.k==='m'){const vm=this.vm;s.wc+=n;for(let k=0;k<n&&s.pos<s.len;k++,s.pos++)if(s.buf){if(s.uni)vm.w4(s.buf+s.pos*4,u[i+k]);else vm.u8[GB+s.buf+s.pos]=lat(u[i+k])}if(s.pos>s.eof)s.eof=s.pos;return}
    this.put(s,str(u,i,n))}
  // ---- windows
  winPut(w,t){
    if(w.type===WT.BUF){const o=w.ops,l=o[o.length-1],st=w.s.style|0,lk=w.s.link|0;if(l&&l.t!==undefined&&l.s===st&&(l.l|0)===lk)l.t+=t;else o.push(lk?{t,s:st,l:lk}:{t,s:st});w.dirty=true}
    else if(w.type===WT.GRID){for(const ch of t){if(ch==='\n'){w.cx=0;w.cy++;continue}if(w.cx>=w.cols){w.cx=0;w.cy++}if(w.cy>=w.rows)break;if(w.cy<0)continue;const r=w.g[w.cy];r.c[w.cx]=ch;r.s[w.cx]=w.s.style|0;r.l[w.cx]=w.s.link|0;w.cx++}w.dirty=true}
  }
  gridSize(w,c,r){const g=w.g||[];g.length=Math.min(g.length,r);while(g.length<r)g.push({c:[],s:[],l:[]});for(const x of g){const n=x.c.length;x.c.length=c;x.s.length=c;x.l.length=c;for(let i=n;i<c;i++){x.c[i]=' ';x.s[i]=0;x.l[i]=0}}w.g=g;w.cols=c;w.rows=r;w.dirty=true}
  clear(w){if(w.type===WT.BUF){w.ops=[{clear:w.hintBg??1}];w.dirty=true}else if(w.type===WT.GRID){const c=w.cols,r=w.rows;w.g=[];this.gridSize(w,c,r);w.cx=w.cy=0}else if(w.type===WT.GFX){w.ops=[['f',w.bg,0,0,w.w,w.h]];w.dirty=true}else if(w.type===WT.PAIR){this.clear(w.a);this.clear(w.b)}}
  arrange(w,x,y,W,H){
    const ch=w.w!==W||w.h!==H;if(ch||w.x!==x||w.y!==y)this.layoutDirty=true;w.x=x;w.y=y;w.w=W;w.h=H;const m=this.m;
    if(w.type===WT.GRID){const c=Math.max(0,Math.floor(W/m.cw)),r=Math.max(0,Math.floor(H/m.ch));if(c!==w.cols||r!==w.rows)this.gridSize(w,c,r)}
    else if(w.type===WT.GFX){if(ch){w.ops=[['f',w.bg,0,0,W,H]];w.dirty=true;if(w.born)this.evq.push([6,w.id,0,0]);w.born=true}}
    else if(w.type===WT.BUF){w.cols=Math.max(0,Math.floor(W/m.bw));w.rows=Math.max(0,Math.floor(H/m.bh))}
    else if(w.type===WT.PAIR){
      const vert=(w.dir===0||w.dir===1),tot=vert?W:H;let sz;
      if(w.div===0x20)sz=Math.floor(tot*w.size/100);
      else{const k=w.key;if(!k)sz=0;else if(k.type===WT.BUF)sz=vert?w.size*m.bw:w.size*m.bh;else if(k.type===WT.GRID)sz=vert?w.size*m.cw:w.size*m.ch;else if(k.type===WT.GFX)sz=w.size;else sz=0;sz=Math.ceil(sz)}
      sz=Math.max(0,Math.min(tot,sz));const o=tot-sz; // b is the new (key side) child
      if(w.dir===0){this.arrange(w.b,x,y,sz,H);this.arrange(w.a,x+sz,y,o,H)}else if(w.dir===1){this.arrange(w.a,x,y,o,H);this.arrange(w.b,x+o,y,sz,H)}
      else if(w.dir===2){this.arrange(w.b,x,y,W,sz);this.arrange(w.a,x,y+sz,W,o)}else{this.arrange(w.a,x,y,W,o);this.arrange(w.b,x,y+o,W,sz)}
    }
  }
  relayout(){if(this.root)this.arrange(this.root,0,0,this.m.w,this.m.h);this.layoutDirty=true}
  open(split,method,size,type,rock){
    if(!this.root){if(split)return 0}else if(!split)return 0;if(type<2||type>5)return 0;
    const w={id:this.id++,type,rock,ops:[],parent:null,w:-1,h:-1,cx:0,cy:0,bg:this.h.gfxBg??0,g:null,hints:type===3||type===4?structuredClone(this.hints[type]):null,echoLine:true};
    w.s=this.newStr({k:'w',win:w,rock:0});this.win.set(w.id,w);
    if(!this.root)this.root=w;else{const p={id:this.id++,type:WT.PAIR,rock:0,dir:method&15,div:method&0xf0,border:method&0x100,size,key:w,a:split,b:w,parent:split.parent,w:-1,h:-1};p.s=this.newStr({k:'w',win:p,rock:0});
      this.win.set(p.id,p);if(split.parent){if(split.parent.a===split)split.parent.a=p;else split.parent.b=p}else this.root=p;split.parent=p;w.parent=p}
    this.relayout();return w.id;
  }
  kill(w){if(w.type===WT.PAIR){this.kill(w.a);this.kill(w.b)}this.closeStr(w.s);this.win.delete(w.id);for(const p of this.win.values())if(p.key===w)p.key=null}
  close(w){const r=[w.s.rc,w.s.wc],p=w.parent;this.kill(w);if(!p)this.root=null;else{const sib=p.a===w?p.b:p.a,g=p.parent;sib.parent=g;if(g){if(g.a===p)g.a=sib;else g.b=sib}else this.root=sib;this.closeStr(p.s);this.win.delete(p.id);for(const q of this.win.values())if(q.key===p)q.key=null}this.relayout();return r}
  // ---- updates and events
  update(){
    const u={t:'up',wins:null,c:[],req:[],timer:this.timer,snd:this.sounds};this.sounds=[];
    if(this.layoutDirty){u.wins=[...this.win.values()].filter(w=>w.type!==1).map(w=>({id:w.id,type:w.type,rock:w.rock,x:w.x,y:w.y,w:w.w,h:w.h,hints:w.hints,cols:w.cols,rows:w.rows}));this.layoutDirty=false}
    for(const w of this.win.values()){
      if(w.dirty){w.dirty=false;
        if(w.type===WT.BUF){u.c.push({id:w.id,ops:w.ops});w.ops=[]}
        else if(w.type===WT.GRID){const L=w.g.map(r=>{const o=[];let l=null;for(let i=0;i<r.c.length;i++){if(l&&l.s===r.s[i]&&l.l===r.l[i])l.t+=r.c[i];else o.push(l={t:r.c[i],s:r.s[i],l:r.l[i]})}return o});u.c.push({id:w.id,grid:L})}
        else if(w.type===WT.GFX){const k=w.ops.length>1&&w.ops[0][0]==='f'&&this.full(w,w.ops[0])?JSON.stringify(w.ops):null;if(!k||k!==w.last)u.c.push({id:w.id,gfx:w.ops});w.last=k;w.ops=[]}}
      if(w.line||w.char||w.link||w.mouse)u.req.push({id:w.id,line:w.line?{max:w.line.max,init:w.line.init}:null,char:!!w.char,link:!!w.link,mouse:!!w.mouse});
    }
    const rk=JSON.stringify(u.req);if(!u.wins&&!u.c.length&&!u.snd.length&&rk===this.lastReq&&!this.force)return;this.lastReq=rk;this.force=false;this.h.ui(u);
  }
  full(w,o){return o[2]<=0&&o[3]<=0&&o[2]+o[4]>=w.w&&o[3]+o[5]>=w.h}
  gfx(w,o){if(o[0]==='f'&&this.full(w,o))w.ops=[];w.ops.push(o);w.dirty=true}
  deliver(ev){const p=this.wait;this.wait=null;this.struct(p,ev);return true}
  // returns an event for an input message, or null when nobody asked for it
  input(i){
    const w=i.id?this.win.get(i.id):null;
    switch(i.k){
    case'line':{if(!w||!w.line)return null;const L=w.line;w.line=null;let c=cps(i.text);if(!L.uni)c=c.map(lat);c=c.slice(0,L.max);c.forEach((x,k)=>{if(L.uni)this.vm.w4(L.buf+k*4,x);else this.vm.u8[GB+L.buf+k]=x});
      if(L.echo){const s=w.s.style,t=str(Uint32Array.from(c),0,c.length);w.s.style=8;const e=w.echo;this.winPut(w,t+(w.type===3?'\n':''));w.s.style=s;if(e)this.put(e,t+'\n')}return[3,w.id,c.length,0]}
    case'char':{if(!w||!w.char)return null;const u=w.char;w.char=null;let c=KEYS[i.key]??i.key.codePointAt(0);if(u===1&&c>255&&c<0xffff0000)c=63;return[2,w.id,c,0]}
    case'link':if(!w||!w.link)return null;w.link=false;return[8,w.id,i.v,0];
    case'mouse':if(!w||!w.mouse)return null;w.mouse=false;return[4,w.id,i.x,i.y];
    case'timer':return[1,0,0,0];
    case'size':this.m=i.m;this.relayout();return[5,0,0,0];
    case'redraw':for(const x of this.win.values())if(x.type===5)x.last=null;return[6,0,0,0];
    case'sound':return[7,0,i.snd,i.v];case'vol':return[9,0,0,i.v];
    }return null}
  dump(copy){
    const W=[...this.win.values()].map(w=>({id:w.id,type:w.type,rock:w.rock,x:w.x,y:w.y,w:w.w,h:w.h,cx:w.cx,cy:w.cy,bg:w.bg,hints:w.hints&&structuredClone(w.hints),echoLine:w.echoLine,born:w.born,cols:w.cols,rows:w.rows,g:w.g&&w.g.map(r=>({c:r.c.slice(),s:r.s.slice(),l:r.l.slice()})),line:w.line&&{...w.line},char:w.char,link:w.link,mouse:w.mouse,last:w.last,dir:w.dir,div:w.div,border:w.border,size:w.size,key:w.key?.id,a:w.a?.id,b:w.b?.id,parent:w.parent?.id,echo:w.echo?.id,s:w.s.id}));
    const S=[...this.str.values()].map(s=>{const o={...s};if(s.win)o.win=s.win.id;if(copy&&s.d)o.d=s.d.slice(0,s.eof);return o});
    return{W,S,F:[...this.fref.values()].map(f=>({...f})),C:[...this.sch.values()],root:this.root?.id,cur:this.cur?.id,hints:structuredClone(this.hints),timer:this.timer,id:this.id,wait:this.wait,evq:this.evq.map(e=>[...e]),m:{...this.m}}}
  load(q){
    const same=this.win.size===q.W.length&&q.W.every(w=>{const o=this.win.get(w.id);return o&&o.x===w.x&&o.y===w.y&&o.w===w.w&&o.h===w.h});
    this.win=new Map();this.str=new Map();for(const s of q.S)this.str.set(s.id,{...s});
    for(const w of q.W)this.win.set(w.id,{...w,hints:w.hints&&structuredClone(w.hints),g:w.g&&w.g.map(r=>({c:r.c.slice(),s:r.s.slice(),l:r.l.slice()})),line:w.line&&{...w.line},ops:[],dirty:w.type===4});
    const at=i=>this.win.get(i)||null;for(const w of this.win.values()){w.a=at(w.a);w.b=at(w.b);w.key=at(w.key);w.parent=at(w.parent);w.echo=this.str.get(w.echo)||null;w.s=this.str.get(w.s);w.s.win=w}
    this.fref=new Map(q.F.map(f=>[f.id,{...f}]));this.sch=new Map(q.C.map(c=>[c.id,c]));this.root=at(q.root);this.cur=this.str.get(q.cur)||null;this.hints=structuredClone(q.hints);this.id=Math.max(q.id,this.id);this.wait=q.wait;this.evq=q.evq.map(e=>[...e]);this.m=q.m;this.sounds=[];this.susp=false;this.prompt=null;this.layoutDirty=!same;this.force=true;
    if(this.timer!==q.timer){this.timer=q.timer;this.h.timer(q.timer)}}
  // snapshot of pending requests, for engine-level rewind
  reqs(){return{wait:this.wait,wins:[...this.win.keys()].join(),cur:this.cur?.id,r:[...this.win.values()].map(w=>[w.id,w.line&&{...w.line},w.char,w.link,w.mouse,w.s?.style,w.s?.link])}}
  setReqs(q){if([...this.win.keys()].join()!==q.wins)return false;for(const[id,l,c,k,m,s,lk]of q.r){const w=this.win.get(id);w.line=l&&{...l};w.char=c;w.link=k;w.mouse=m;w.s.style=s;w.s.link=lk}this.cur=this.str.get(q.cur)||null;this.wait=q.wait;this.force=true;return true}
  iter(map,id,rp,cls){const k=[...map.values()];let i=id?k.findIndex(x=>x.id===id)+1:0;const o=k[i];this.ref(rp,o?o.rock>>>0:0);return o?o.id:0}
  img(w,n,a,b,sw,sh){const inf=this.h.image(n);if(!inf||!w)return 0;if(sw===undefined){sw=inf.w;sh=inf.h}if(w.type===WT.BUF){w.ops.push({img:n,al:a,w:sw,h:sh,l:w.s.link|0});w.dirty=true;return 1}if(w.type===WT.GFX){this.gfx(w,['i',n,a|0,b|0,sw,sh]);return 1}return 0}
  caseBuf(p,len,n,f){let s='';for(let i=0;i<n;i++)s+=String.fromCodePoint(this.vm.m4(p+i*4));const r=cps(f(s));r.slice(0,len).forEach((c,i)=>this.vm.w4(p+i*4,c));return r.length}
  getLine(s,buf,len,uni){let n=0;while(n<len-1){const c=this.fget(s);if(c<0)break;if(uni)this.vm.w4(buf+n*4,c);else this.vm.u8[GB+buf+n]=lat(c);n++;if(c===10)break}if(uni)this.vm.w4(buf+n*4,0);else this.vm.u8[GB+buf+n]=0;s.rc+=n;return n}
  getBuf(s,buf,len,uni){let n=0;if(s.k==='f'&&!s.uni&&!uni){n=Math.max(0,Math.min(len,s.eof-s.pos));this.vm.u8.set(s.d.subarray(s.pos,s.pos+n),GB+buf);s.pos+=n}else while(n<len){const c=this.fget(s);if(c<0)break;if(uni)this.vm.w4(buf+n*4,c);else this.vm.u8[GB+buf+n]=lat(c);n++}s.rc+=n;return n}
  mkref(name,usage,rock){const t=usage&15;name=name.replace(/["\\/><:|?*\x00-\x1f]/g,'').replace(/\..*$/,'')||'null';const f={id:this.id++,name:name+(EXT[t]??''),usage,txt:!!(usage&0x100),rock};this.fref.set(f.id,f);return f.id}
  // answer to fileref_create_by_prompt
  prompted(name){const p=this.prompt;this.prompt=null;return name?this.mkref(name,p.usage,p.rock):0}
  dispatch(sel,u,p,n){
    const A=(i)=>i<n?u[p+i]:0,a=A(0),b=A(1),c=A(2),d=A(3),W=this.win.get(a),S=this.str.get(a),vm=this.vm;
    switch(sel){
    case 0x01:this.h.exit=true;vm.act=null;this.susp=true;this.exited=true;return 0;
    case 0x02:case 0x03:return 0;
    case 0x04:return this.gestalt(a,b);
    case 0x05:{if(a===3&&c&&d)vm.w4(c,1);return this.gestalt(a,b)}
    case 0x20:return this.iter(this.win,a,b);case 0x21:return W?W.rock:0;case 0x22:return this.root?this.root.id:0;
    case 0x23:return this.open(this.win.get(a),b,c,d,A(4));
    case 0x24:if(W)this.struct(b,this.close(W));return 0;
    case 0x25:{let x=0,y=0;if(W){if(W.type===3||W.type===4){x=W.cols;y=W.rows}else if(W.type===5){x=W.w;y=W.h}}this.ref(b,x);this.ref(c,y);return 0}
    case 0x26:if(W&&W.type===1){const nd=b&15,k=this.win.get(d),od=W.dir;if((nd^od)===1){const t=W.a;W.a=W.b;W.b=t;W.a===undefined}W.dir=nd;if((nd^od)===1){const t=W.a;W.a=W.b;W.b=t}W.div=b&0xf0;W.size=c;if(k)W.key=k;this.relayout()}return 0;
    case 0x27:if(W&&W.type===1){this.ref(b,W.dir|W.div|W.border);this.ref(c,W.size);this.ref(d,W.key?W.key.id:0)}return 0;
    case 0x28:return W?W.type:0;case 0x29:return W&&W.parent?W.parent.id:0;
    case 0x2A:if(W)this.clear(W);return 0;
    case 0x2B:if(W){W.cx=b;W.cy=c}return 0;
    case 0x2C:return W?W.s.id:0;case 0x2D:if(W)W.echo=this.str.get(b)||null;return 0;case 0x2E:return W&&W.echo?W.echo.id:0;
    case 0x2F:this.cur=W?W.s:null;return 0;
    case 0x30:{if(!W||!W.parent)return 0;const q=W.parent;return(q.a===W?q.b:q.a).id}
    case 0x40:return this.iter(this.str,a,b);case 0x41:return S?S.rock:0;
    case 0x42:case 0x138:{const f=this.fref.get(a);if(!f)return 0;const o=this.openFile(f,b,sel===0x138);if(!o)return 0;o.rock=c;return this.newStr(o).id}
    case 0x43:case 0x139:{const uni=sel===0x139;return this.newStr({k:'m',buf:a,len:a?b:0,eof:c===1?0:(a?b:0),uni,ro:c===2,rock:d}).id}
    case 0x44:if(S)this.struct(b,this.closeStr(S));return 0;
    case 0x45:if(S&&S.k!=='w'){const k=S.k==='f'&&S.uni&&S.k2!=='u32'?4:1;let q=(b|0)*k;if(c===1)q+=S.pos;else if(c===2)q+=S.eof;S.pos=Math.max(0,Math.min(q,S.eof))}return 0;
    case 0x46:return S?(S.k==='w'?S.wc:S.k==='f'&&S.uni&&S.k2!=='u32'?S.pos>>2:S.pos):0;
    case 0x47:this.cur=S||null;return 0;case 0x48:return this.cur?this.cur.id:0;
    case 0x49:case 0x13A:{const r=this.h.resource('Data',a);if(!r)return 0;const uni=sel===0x13A,o={k:'f',ro:true,uni,rock:b,d:r.data,eof:r.data.length,file:null};if(uni&&r.text){o.k2='u32';o.d=Uint32Array.from(cps(new TextDecoder().decode(r.data)));o.eof=o.d.length}return this.newStr(o).id}
    case 0x60:return this.mkref('tmp'+Math.random().toString(36).slice(2,8),a,b);
    case 0x61:return this.mkref(this.cstr(b),a,c);
    case 0x62:this.prompt={usage:a,mode:b,rock:c};this.susp=true;this.update();this.h.ui({t:'prompt',usage:a&15,mode:b});return 0;
    case 0x63:this.fref.delete(a);return 0;case 0x64:return this.iter(this.fref,a,b);case 0x65:return this.fref.get(a)?.rock||0;
    case 0x66:{const f=this.fref.get(a);if(f){this.h.files.delete(f.name);this.h.persist(f.name,null)}return 0}
    case 0x67:{const f=this.fref.get(a);return f&&this.h.files.has(f.name)?1:0}
    case 0x68:{const f=this.fref.get(b);if(!f)return 0;const g={...f,id:this.id++,usage:a,txt:!!(a&0x100),rock:c};this.fref.set(g.id,g);return g.id}
    case 0x80:this.put(this.cur,String.fromCharCode(a&255));return 0;case 0x81:this.put(S,String.fromCharCode(b&255));return 0;
    case 0x82:this.put(this.cur,this.cstr(a));return 0;case 0x83:this.put(S,this.cstr(b));return 0;
    case 0x84:this.put(this.cur,this.bstr(a,b));return 0;case 0x85:this.put(S,this.bstr(b,c));return 0;
    case 0x86:if(this.cur)this.cur.style=a<11?a:0;return 0;case 0x87:if(S)S.style=b<11?b:0;return 0;
    case 0x90:case 0x130:{if(!S||S.wo)return-1;const r=this.fget(S);if(r>=0)S.rc++;return sel===0x90&&r>255?63:r}
    case 0x91:case 0x131:return S&&!S.wo?this.getLine(S,b,c,sel===0x131):0;case 0x92:case 0x132:return S&&!S.wo?this.getBuf(S,b,c,sel===0x132):0;
    case 0xA0:{const x=a&255;return x>=65&&x<=90||x>=0xC0&&x<=0xDE&&x!==0xD7?x+32:x}case 0xA1:{const x=a&255;return x>=97&&x<=122||x>=0xE0&&x<=0xFE&&x!==0xF7?x-32:x}
    case 0xB0:{const t=a===0?[3,4]:[a];for(const k of t)if(this.hints[k])(this.hints[k][b]??={})[c]=d|0;return 0}
    case 0xB1:{const t=a===0?[3,4]:[a];for(const k of t)if(this.hints[k]?.[b])delete this.hints[k][b][c];return 0}
    case 0xB2:return b!==c?1:0;case 0xB3:return 0;
    case 0xC0:this.wait=a;if(this.evq.length){const e=this.evq.shift();this.deliver(e);return 0}this.susp=true;this.update();return 0;
    case 0xC1:{const e=this.h.poll?.()?[1,0,0,0]:[0,0,0,0];this.struct(a,e);return 0}
    case 0xD0:case 0x141:if(W){const uni=sel===0x141;let init='';if(d)init=uni?this.ubstr(b,d):this.bstr(b,d);W.line={buf:b,max:c,init,uni,echo:W.echoLine}}return 0;
    case 0xD1:if(W&&W.line){W.line=null;this.struct(b,[3,W.id,0,0])}else this.struct(b,[0,0,0,0]);return 0;
    case 0xD2:if(W)W.char=1;return 0;case 0x140:if(W)W.char=2;return 0;case 0xD3:if(W)W.char=null;return 0;
    case 0xD4:if(W)W.mouse=true;return 0;case 0xD5:if(W)W.mouse=false;return 0;
    case 0xD6:this.timer=a;this.h.timer(a);return 0;
    case 0xE0:{const i=this.h.image(a);this.ref(b,i?i.w:0);this.ref(c,i?i.h:0);return i?1:0}
    case 0xE1:return this.img(W,b,c,d);case 0xE2:case 0xEC:return this.img(W,b,c,d,A(4),A(5));
    case 0xE8:if(W&&W.type===3){W.ops.push({fb:1});W.dirty=true}return 0;
    case 0xE9:if(W&&W.type===5)this.gfx(W,['f',W.bg,b|0,c|0,d,A(4)]);return 0;
    case 0xEA:if(W&&W.type===5)this.gfx(W,['f',b&0xffffff,c|0,d|0,A(4),A(5)]);return 0;
    case 0xEB:if(W)W.bg=b&0xffffff;return 0;
    case 0xF0:return this.iter(this.sch,a,b);case 0xF1:return this.sch.get(a)?.rock||0;
    case 0xF2:case 0xF4:{const s={id:this.id++,rock:sel===0xF2?a:b};this.sch.set(s.id,s);if(sel===0xF4)this.sounds.push(['vol',s.id,b/65536,0]);return s.id}
    case 0xF3:this.sounds.push(['stop',a]);this.sch.delete(a);return 0;
    case 0xF8:this.sounds.push(['play',a,b,1,0]);return 1;case 0xF9:if(c===0)this.sounds.push(['stop',a]);else this.sounds.push(['play',a,b,c|0,d]);return 1;
    case 0xF7:{for(let i=0;i<Math.min(b,d);i++)this.sounds.push(['play',vm.m4(a+i*4),vm.m4(c+i*4),1,A(4)]);return Math.min(b,d)}
    case 0xFA:this.sounds.push(['stop',a]);return 0;case 0xFB:this.sounds.push(['vol',a,b/65536,0]);return 0;case 0xFC:return 0;case 0xFD:this.sounds.push(['vol',a,b/65536,c,d]);return 0;
    case 0xFE:this.sounds.push(['pause',a]);return 0;case 0xFF:this.sounds.push(['unpause',a]);return 0;
    case 0x100:if(this.cur)this.cur.link=a;return 0;case 0x101:if(S)S.link=b;return 0;
    case 0x102:if(W)W.link=true;return 0;case 0x103:if(W)W.link=false;return 0;
    case 0x120:return this.caseBuf(a,b,c,s=>s.toLowerCase());case 0x121:return this.caseBuf(a,b,c,s=>s.toUpperCase());
    case 0x122:return this.caseBuf(a,b,c,s=>{const k=Array.from(s);return k.length?(k[0]==='ß'?'Ss':k[0].toUpperCase())+(d?k.slice(1).join('').toLowerCase():k.slice(1).join('')):''});
    case 0x123:return this.caseBuf(a,b,c,s=>s.normalize('NFD'));case 0x124:return this.caseBuf(a,b,c,s=>s.normalize('NFC'));
    case 0x128:this.put(this.cur,String.fromCodePoint(a>0x10ffff?63:a));return 0;case 0x129:this.put(this.cur,this.ustr(a));return 0;case 0x12A:this.put(this.cur,this.ubstr(a,b));return 0;
    case 0x12B:this.put(S,String.fromCodePoint(b>0x10ffff?63:b));return 0;case 0x12C:this.put(S,this.ustr(b));return 0;case 0x12D:this.put(S,this.ubstr(b,c));return 0;
    case 0x150:if(W)W.echoLine=!!b;return 0;case 0x151:return 0;
    case 0x160:{const t=Date.now(),s=Math.floor(t/1000);this.struct(a,[Math.floor(s/4294967296),s|0,(t%1000)*1000]);return 0}
    case 0x161:return Math.floor(Date.now()/1000/(a||1));
    case 0x168:case 0x169:{const[h,l,m]=this.rd(a,3);this.date(b,h*4294967296+(l>>>0),m,sel&1);return 0}
    case 0x16A:case 0x16B:this.date(c,(a|0)*b,0,sel&1);return 0;
    case 0x16C:case 0x16D:{const r=this.undate(this.rd(a,8),sel&1);this.struct(b,[Math.floor(r.s/4294967296),r.s|0,r.us]);return 0}
    case 0x16E:case 0x16F:return Math.floor(this.undate(this.rd(a,8),sel&1).s/(b||1));
    }
    console.warn('glk 0x'+sel.toString(16));return 0;
  }
  date(p,s,us,loc){const d=new Date(s*1000);this.struct(p,loc?[d.getFullYear(),d.getMonth()+1,d.getDate(),d.getDay(),d.getHours(),d.getMinutes(),d.getSeconds(),us]:[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),d.getUTCDay(),d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds(),us])}
  undate(f,loc){const[y,mo,dy,,h,mi,se,us]=f;const cs=Math.floor(us/1e6),s=se+cs;const t=loc?new Date(y,mo-1,dy,h,mi,s).getTime():Date.UTC(y,mo-1,dy,h,mi,s);return{s:Math.floor(t/1000),us:us-cs*1e6}}
  bstr(p,n){const m=this.vm.u8;let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(m[GB+p+i]);return s}
  ubstr(p,n){let s='';for(let i=0;i<n;i++){const c=this.vm.m4(p+i*4);s+=String.fromCodePoint(c>0x10ffff?63:c)}return s}
  gestalt(a,b){switch(a){case 0:return 0x705;case 1:return 1;case 2:return b>=32&&b<127||b>159&&b<0x110000?1:0;case 3:return b===10||b>=32&&b<127||b>159?2:0;case 4:return b===4||b===5?1:0;case 5:case 6:return 1;case 7:return b===3||b===5?1:0;case 8:case 9:case 10:case 11:return 1;case 12:return b===3||b===4?1:0;case 13:return 0;case 14:case 15:case 16:case 17:return 1;case 18:case 19:return 0;case 20:case 21:case 22:case 23:return 1}return 0}
}
