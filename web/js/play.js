import {h,I,ib,btn,toast,sheet,ask,input,pick,closeTop,drag,tr} from './ui.js';
import {cfg,saveCfg,source,entries,put,del,get,TB,all} from './store.js';import {mime} from './blorb.js';import {Keyboard} from './kbd.js';import {DIRS,ascii,isTQ} from './cmds.js';import {packs,openPack,manage} from './addon.js';import {View3D,label} from './view3d.js';import {slash,chips} from './slash.js';import {Hud} from './hud3d.js';import {build,reset} from './map3d.js';import {names} from './names.js';import {guide,quick,NAMES,refused} from './predic.js';import {card,banner} from './cards.js';import {Sel,Options} from './sel.js';import {extras} from './extras.js';import {women,patchOf,options,missing,isUnder,isOver,swell,GENERIC,realLayers,realName,seat} from './combine.js';import {Goals} from './goals.js';import {imgSizes} from './store.js';import {saves,list as saveList} from './saves.js';import {loadTools,toolIcon,editTools} from './tools.js';
const $=document.getElementById('play');const MAXLN=300;
const NUMS=['1','5','10','20','50','100'];const lines=t=>t?[...t.querySelectorAll('.ln')].map(x=>x.textContent).join('\n'):'',pl_=p=>p.pl||'';
const sign=(w,extra)=>{let h=w.frame.length;for(const o of w.frame)for(let i=1;i<o.length;i++)h=(h*31+(o[i]|0))|0;for(let i=0;i<extra.length;i++)h=(h*31+extra.charCodeAt(i))|0;return h||1};
export let cur=null;
export async function play(g,o={}){if(cur)cur.stop();reset();cur=new Player(g);cur.toLoad=o.load||null;cur.fresh=!!o.fresh;cur.slot=o.slot??-1;try{await cur.start()}catch(e){console.error(e);toast(e.message);cur?.stop()}}
const SHAPE={wide:[1280,880],tall:[1040,1120],big:[1600,1000]};
class Player{
  constructor(g){this.g=g;this.w=new Map();this.req=[];this.hist=[];this.hp=0;this.log=[];this.words=new Set();this.bmp=new Map();this.bmpB=0;this.urls=new Map();this.pend=new Map();this.keyq=[];this.z={k:1,x:0,y:0}}
  // small helper games (an unlock file, a character pack) write data files for the big one, as if they sat in the same folder
  async folder(){const g=this.g,own=new Map(await entries('files',g.id));
    for(const o of await all('games'))if(o.id!==g.id&&o.size<30e6&&o.size<g.size/4)for(const[n,f]of await entries('files',o.id)){if(!n.endsWith('.glkdata')||!f.d?.length||(own.get(n)?.t||0)>=f.t)continue;const c={d:f.d,t:f.t};own.set(n,c);await put('files',[g.id,n],c)}}
  async start(){
    const g=this.g;this.src=await source(g);await this.folder();const files=await entries('files',g.id);this.ov=new Map(await entries('ov',g.id));
    const ovImg={};for(const[n,o]of this.ov)ovImg[n]=[o.w,o.h];this.pict=new Map(g.idx.res.filter(e=>e[0]==='Pict').map(e=>[e[1],e]));if(g.mix)realLayers(g).then(r=>{this.rl=r;if(r)for(const w of this.w.values())if(w.type===5){w.stale=true;this.paint(w)}}).catch(e=>console.warn(e));if(g.goals)this.goals=await new Goals(this).load();if(g.mix){const m=await missing(g,await names(g,async()=>await get('meta','story:'+g.id)||this.src.bytes(g.idx.story[0],g.idx.story[1]))).catch(e=>{console.warn(e);return null});if(m){this.more=m;const{imgDims}=await import('./blorb.js');const J=[...m.map];for(let i=0;i<J.length;i+=40)await Promise.all(J.slice(i,i+40).map(async([n,e])=>{if(ovImg[n])return;const d=imgDims(await m.src.bytes(e[3],Math.min(e[4],4096)));if(d)ovImg[n]=[d.w,d.h]}))}}this.sndx=new Map(g.idx.res.filter(e=>e[0]==='Snd ').map(e=>[e[1],e]));this.chan=new Map();
    const[texts,story,dims]=await Promise.all([get('meta','txt:'+g.id),get('meta','story:'+g.id),imgSizes(g,this.src)]);this.nm=new Map();this.l3=(await get('meta','v3:'+g.id))||{it:{},at:{}};this.p3=(await get('meta','v3p:'+g.id))||new Map();this.c3=new Map();this.tools=await loadTools(g);this.packs=cfg.dev?await packs(g):[];if(g.mix)try{this.gym=await(await fetch('packs/gym.json')).json();this.packs=[...this.packs,this.gym]}catch{}
    this.ui();if(!history.state?.play)history.pushState({play:1},'');
    this.wk=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});this.wk.onmessage=e=>this.msg(e.data);this.wk.onerror=e=>this.crash(e.message||'Engine failed to start');
    this.wk.postMessage({t:'init',src:this.src.msg(),idx:g.idx,ovImg,files:files.map(([k,v])=>[k,v.d]),texts,story,dims,patch:patchOf(g),gid:g.id,resume:!this.toLoad&&!this.fresh,slot:this.slot,slotN:Date.now()%3,metrics:this.metrics(),hot:await get('meta','hot:'+g.id)});this.busy(true);
    g.last=Date.now();put('games',g.id,g);TB?.keepOn?.(true);try{localStorage.tb_open=g.id}catch{}const au=await get('meta','ui:'+g.id+(this.slot>=0?':'+this.slot:''));this.past=au;
    this.vis=()=>{this.wk.postMessage({t:'hide',v:document.hidden});if(document.hidden)this.flushFiles()};document.addEventListener('visibilitychange',this.vis);
    // layout follows the screen in the same frame: the game itself keeps one fixed canvas and never has to redraw
    this.ro=new ResizeObserver(()=>this.fit());this.ro.observe($);
  }
  // the text and picture on screen, kept next to the engine's own state
  keepUi(slot=-1){const m=this.main;if(!m)return;const T=[...m.el.querySelectorAll('.turn')].slice(-8).map(t=>{return t.innerHTML.replace(/<img[^>]*>/g,'')}).join('\u0001').slice(-60000);const fr=[...this.w.values()].filter(w=>w.type===5&&w.frame.length&&w.frame.length<3000).map(w=>[w.id,w.frame]);const o={h:T,fr,place:this.place(),t:Date.now()};put('meta','ui:'+this.g.id,o).catch(()=>{});if(slot>=0)this.shot().then(shot=>put('meta','ui:'+this.g.id+':'+slot,{...o,shot})).catch(()=>{})}
  async leave(){if(!this.wk)return;this.wk.postMessage({t:'hide',v:true});await new Promise(r=>setTimeout(r,this.w.size?260:0))}
  stop(){try{delete localStorage.tb_open}catch{}this.flushFiles();this.wk?.terminate();this.ro?.disconnect();clearTimeout(this.v3t);this.v3?.destroy();this.v3=null;document.removeEventListener('keydown',this.kd);document.removeEventListener('visibilitychange',this.vis);for(const c of this.chan?.values()||[])c.a?.pause();for(const u of this.urls.values())URL.revokeObjectURL(u);for(const e of this.bmp.values())e.b?.close?.();clearTimeout(this.bt);if(this.fs)this.full(false);$.replaceChildren();$.hidden=true;cur=null;TB?.keepOn?.(false);dispatchEvent(new Event('tb-refresh'))}
  metrics(){const[w,hh]=SHAPE[cfg.shape]||SHAPE.wide;return{w,h:hh,cw:w/118,ch:20,bw:10,bh:20}}
  send(i){this.wk.postMessage({t:'in',i})}
  // ---- chrome
  ui(){
    $.hidden=false;const A=(a,el)=>{el.style.gridArea=a;return el};
    this.msB=h('span',{class:'ms'});this.undoB=ib('undo','Undo last command',()=>this.rewind());
    this.top=A('top',h('div',{class:'ptop'},ib('back','Leave game',()=>history.back()),h('h1',{},this.g.title),this.msB,this.undoB,ib('save','Save and load',()=>this.saves()),this.cubeB=ib('cube','3D view',()=>this.toggle3()),ib('layout','Change layout',()=>this.cycle()),ib('full','Full screen',()=>this.full()),ib('more','Menu',()=>this.menu())));
    this.grids=A('status',h('div',{class:'grids'}));this.gp=A('gfx',h('div',{class:'gpane'},this.box=h('div',{class:'gbox'}),this.load=h('div',{class:'loading'},h('i'))));
    this.split=A('split',h('div',{class:'split',role:'separator','aria-label':'Resize panels'},h('i')));
    this.stage=A('text',h('div',{class:'stage'+(cfg.serif?' serif':''),style:'font-size:'+cfg.font+'px'}));
    this.inp=h('input',{class:'in',placeholder:'Type a command',autocapitalize:'off',autocomplete:'off',autocorrect:'off',spellcheck:'false',enterkeyhint:'send','aria-label':'Command'});this.inp.disabled=true;
    this.bar=A('bar',h('form',{class:'bar',onsubmit:e=>{e.preventDefault();this.submit()}},ib('cmp','Direction pad',()=>this.togglePad(),{type:'button'}),this.kbB=ib('kbd','Keyboard',()=>this.toggleKb(),{type:'button'}),this.inp,h('button',{class:'ib go',type:'submit','aria-label':'Send'},I('send'))));
    this.cont=A('bar',h('div',{class:'bar keys',hidden:true},...[['left','l','Left'],['up','u','Up'],['down','d','Down'],['right','r','Right']].map(([k,i,l])=>ib(i,l,()=>this.char(k))),h('button',{class:'btn p cont',onclick:()=>this.char(this.menu_?'enter':' ')},'Continue'),ib('kbd','Keyboard',()=>this.toggleKb()),h('button',{class:'ib',onclick:()=>this.char('escape')},'Esc')));
    this.tb=A('tools',h('div',{class:'tools'}));this.pad=h('div',{class:'pad',hidden:true});
    this.opt=A('tools',h('div',{class:'opts',hidden:true}));this.mn=h('div',{class:'mn big',hidden:true});this.stage.append(this.mn);
    this.cap=h('button',{class:'cap',hidden:true,'aria-label':'Show text',onclick:()=>this.setMode('split')});
    this.rail=h('div',{class:'rail'},ib('save','Save and load',()=>this.saves()),ib('undo','Undo last command',()=>this.rewind()),ib('cmp','Direction pad',()=>this.togglePad()),ib('kbd','Keyboard',()=>this.toggleKb()),ib('cube','3D view',()=>this.toggle3()),ib('layout','Change layout',()=>this.cycle()),ib('unfull','Leave full screen',()=>this.full(false)));
    slash(this.inp,this.bar,{tq:()=>isTQ(this.g),nouns:()=>[...new Set((this.v3?.sc?.sprites||[]).filter(s=>!s.far&&!s.deco&&!s.tagof&&(s.noun||s.name)).map(s=>s.noun||s.name))],send:c=>this.submit(c),key:()=>this.useKey(),pre:q=>{this.needNames();return quick(this,q)},who:()=>{const T=(this.main?.el.innerText||'').slice(-9000),S=new Set();for(const n of NAMES)if(new RegExp('\\b'+n+'\\b','i').test(T))S.add(n);for(const q of this.v3?.sc?.sprites||[])if(q.person&&q.name&&q.name.length<18)S.add(q.name);return S.size?[...S].slice(0,14):NAMES.slice(0,14)}});
    this.inp.addEventListener('keydown',e=>{if(e.key==='ArrowUp'){e.preventDefault();this.histMove(-1)}else if(e.key==='ArrowDown'){e.preventDefault();this.histMove(1)}else if(e.key==='Tab'){e.preventDefault();this.complete()}});
    this.kd=e=>{if(this.charW&&!e.ctrlKey&&!e.metaKey&&!document.getElementById('sheets').childElementCount){const m={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Enter:'enter',Escape:'escape',Backspace:'backspace',Tab:'tab',PageUp:'pageup',PageDown:'pagedown',Home:'home',End:'end'}[e.key]||(e.key.length===1?e.key:null);if(m){e.preventDefault();this.char(m)}}};
    document.addEventListener('keydown',this.kd);
    this.kb=new Keyboard(this.inp,{enter:()=>this.charW?this.char('enter'):this.submit(),esc:()=>this.charW?this.char('escape'):this.inp.value='',undo:()=>this.rewind(),tab:()=>this.complete(),pad:()=>this.togglePad(),hist:d=>this.charW?this.char(d<0?'up':'down'):this.histMove(d),side:d=>this.charW?this.char(d<0?'left':'right'):null,key:s=>this.charW&&this.char(s),
      hide:()=>this.toggleKb(false),sys:()=>{cfg.kbType='system';saveCfg();this.kbMode();this.toggleKb(true)}});
    $.replaceChildren(this.gp,this.split,this.top,this.grids,this.stage,this.tb,this.opt,this.bar,this.cont,this.pad,this.cap,this.rail,this.kb.el);
    this.type();this.drawPad();this.drawTools();this.splitter();this.pinch();this.kbMode();this.fit();
  }
  // ---- layout: split / game / text, portrait or landscape
  setMode(m){cfg.mode=m;saveCfg();this.fit();this.bottom()}
  cycle(){const o=['split','game','text'],n=o[(o.indexOf(cfg.mode)+1)%3];this.setMode(n);toast({split:'Game and text',game:'Game only',text:'Text only'}[n])}
  gfxWins(){return[...this.w.values()].filter(w=>w!==this.main&&!w.flow&&w.x.w>8&&w.x.h>8)}
  fit(){
    if(!this.gp)return;const W=$.clientWidth,H=$.clientHeight;if(!W||!H)return;const land=W>H*1.05,gw=this.gfxWins();
    let ux=0,uy=0,uw=0,uh=0;if(gw.length){ux=Math.min(...gw.map(w=>w.x.x));uy=Math.min(...gw.map(w=>w.x.y));uw=Math.max(...gw.map(w=>w.x.x+w.x.w))-ux;uh=Math.max(...gw.map(w=>w.x.y+w.x.h))-uy}
    const M=this.metricsNow||this.metrics();const solo=gw.length&&this.main&&this.main.x.h<M.h*.12; // the game opened a full-screen menu
    let mode=!gw.length?'text':solo?'solo':cfg.mode==='game'||cfg.mode==='text'?cfg.mode:'split';
    $.dataset.mode=mode;$.classList.toggle('land',land);$.classList.toggle('fs',!!this.fs);
    if(mode==='split'){
      if(land){const a=uw/uh,auto=Math.min(H*a,W*.62);$.style.setProperty('--g',Math.round(cfg.splitL?W*cfg.splitL:auto)+'px')}
      else{const auto=Math.min(W*uh/uw,H*.5);$.style.setProperty('--g',Math.round(cfg.splitP?H*cfg.splitP:auto)+'px')}
    }
    if(gw.length&&mode!=='text'){const r=this.gp.getBoundingClientRect(),k=Math.min(r.width/uw,r.height/uh);this.k=k;this.box.style.width=uw*k+'px';this.box.style.height=uh*k+'px';
      for(const w of gw){const s=w.el.style;s.left=(w.x.x-ux)*k+'px';s.top=(w.x.y-uy)*k+'px';s.width=w.x.w*k+'px';s.height=w.x.h*k+'px';if(w.type===5)this.sizeGfx(w,k);else if(w.type===4)s.fontSize=w.x.w*k/Math.max(1,w.x.cols)/.602+'px'}}
    this.reflow();this.zoomTo();this.caption();this.drawTools(true);this.kb.place();this.placeFloat();this.bottom();
  }
  reflow(){if(!this.gp)return;const solo=$.dataset.mode==='solo',w=solo&&this.gfxWins().sort((a,b)=>b.x.w*b.x.h-a.x.w*a.x.h)[0];if(solo)this.needNames();else this.sl?.hide();if(!this.sl){this.sl=new Sel(this);this.gp.append(this.sl.el)}
    const on=!!w&&cfg.selFit!==false&&this.sl.show(w,n=>this.nm?.get(n)?.n||'');$.classList.toggle('resel',on);
    // keys only while the game waits for one, arrows only on a menu that needs them
    const wait=this.req?.some(r=>r.char||r.mouse);$.classList.toggle('nokeys',solo&&(on||!wait))}
  // ---- first-person view, rebuilt from the map the game draws
  needNames(){if(!this.nq)this.nq=names(this.g,async()=>await get('meta','story:'+this.g.id)||this.src.bytes(this.g.idx.story[0],this.g.idx.story[1])).then(m=>{this.nm=m;if(this.menu_)this.prompts();this.reflow();if(cfg.v3d)this.view3()}).catch(e=>console.warn(e))}
  toggle3(v=!cfg.v3d){cfg.v3d=v;saveCfg();if(v&&$.dataset.mode==='text')this.setMode('split');this.view3(true)}
  view3(tell){clearTimeout(this.v3t);this.v3t=setTimeout(async()=>{
    const off=()=>{this.v3?.destroy();this.v3=null;this.v3w=null;this.hud=null};if(!cfg.v3d||!$.isConnected||$.hidden)return off();
    this.needNames();const w=[...this.w.values()].filter(w=>w.type===5&&w.frame.length>20).sort((a,b)=>b.frame.length-a.frame.length)[0];this.fg??=new Map();const fig=t=>{let c=this.fg.get(t);if(!c)this.fg.set(t,c=label(t,{fig:1}));return c};
    // a full-screen menu or a mini-game that is played on the picture itself: let it through
    const own=$.dataset.mode==='solo';if(own&&!(this.v3&&w)){if(this.v3)this.v3.el.hidden=true;return}
    if(own){this.v3.el.hidden=false;if(this.v3.el.parentNode!==this.gp)this.gp.append(this.v3.el);this.v3.el.style.cssText='inset:0';this.v3.el.classList.remove('sm');this.v3.draw();this.hud.screen(w);return}
    this.hud?.screen(null);
    const sig=w&&this.v3&&sign(w,lines(this.main?.turn)+pl_(this)+cfg.models3+this.mv+this.inp.disabled);if(sig&&sig===this.v3sig&&!tell&&!own){this.talk3();return}this.v3sig=sig;
    let why='';const my=this.v3n=(this.v3n||0)+1,N=n=>this.nm.get(n)?.n||'',pl=this.place(),last=this.v3?.sc||null;this.mem3??=new Map();this.noun3??=new Map();
    const sc=w&&await build(w,this.roomText(),n=>this.blob(n),{secret:!!this.packs?.length,say:t=>toast(t),models:cfg.models3,run:cfg.doorUp!==false,names:this.nm,look:this.l3,pic:k=>this.pic3(k),fig,memory:this.mem3,nouns:this.noun3,last,moved:this.mv,place:pl,face:this.mv||this.v3?.face()}).catch(e=>{console.warn(e);why=String(e.message||e);return null});if(my!==this.v3n||!cfg.v3d)return;
    if(sc){const seen=new Set();sc.sprites=sc.sprites.filter(q=>{if(q.far||q.deco||q.person||q.tagof||!q.name)return true;const n=q.name.toLowerCase();return seen.has(n)?false:!!seen.add(n)})}
    if(!sc){if(!last)off();if(tell)toast(why?'3D: '+why:'The 3D view appears once the game shows its map');return}
    if(!this.v3)try{this.v3=new View3D({move:d=>{if(!this.inp.disabled){this.hud?.close();this.submit(d)}},close:()=>this.toggle3(false),size:()=>{cfg.v3big=!cfg.v3big;saveCfg();this.place3()},save:false,picture:k=>this.pick3(k)});this.hud=new Hud(this);this.v3.el.append(this.hud.el)}catch(e){toast(e.message);cfg.v3d=false;return}
    const said=[...(this.main?.el.children||[])].slice(-12).map(lines).join('\n'),at=re=>Math.max(-1,...[...said.matchAll(re)].map(x=>x.index));sc.low=at(/you crawl|on your hands and knees|you (kneel|get down)/gi)>at(/you (stand|get back up|get up|walk|run)\b/gi);
    const tags=[];for(const q of sc.sprites){if(q.far)continue;q.pick=q.slot&&(()=>{const r=this.req.find(r=>r.id===w.id&&r.mouse);if(r){this.mark();this.busy(true);this.send({k:'mouse',id:w.id,x:q.slot.x|0,y:q.slot.y|0})}});q.tap=q.secret?()=>this.secret():()=>this.hud?.open(q);if(q.person)tags.push({key:'t'+q.key,shape:'stand',tex:label(q.name),x:q.x,y:q.y,b:q.h+.015,h:.05,tap:q.tap,far:1,tagof:q})}sc.sprites.push(...tags);
    sc.mini=sc.mini?{...sc.mini,cv:w.cv,x:sc.mini.x*w.q,y:sc.mini.y*w.q,s:sc.mini.s*w.q}:last?.mini&&last.title===pl?last.mini:null;sc.shutDoors=cfg.doorUp===false;sc.title=pl||sc.roomName.replace(/^\w/,c=>c.toUpperCase());if(sc.rect)this.v3w=[w,sc.rect];this.v3.el.hidden=false;this.place3();this.v3.scene(sc);this.mv=null;this.hud.people(sc.sprites);this.hud.status(this.stat?chips(this.stat):[]);this.hud.exits(sc.stairs);this.hud.movie(cfg.sceneUp===false?null:w,sc.rect,sc.held);this.hud.st.hidden=cfg.hud3===false;this.hud.frame(w,N,sc.rect?.[0],sc.rect);this.hud.figure(w,N,sc.rect?.[0]).catch(e=>console.warn(e));this.talk3()},tell?0:90)}
  // text about this room: the newest turns back to the last description
  roomText(){const T=[...(this.main?.el.querySelectorAll('.turn')||[])].slice(-8);let o='';for(const t of T.reverse()){const x=lines(t);o=x+'\n'+o;if(/You can (also )?see|To the \w+ you can see/i.test(x)&&this.place()&&x.includes(this.place()))break}return o}
  // what the game is asking right now, shown inside the room
  talk3(){const H=this.hud;if(!H||!this.v3||this.v3.el.hidden)return;if(this.keyq.length){H.talk(null);$.classList.remove('v3ask');return}
    if(this.menu_){H.talk({text:'',menu:[...this.mn.children].map(b=>[b.textContent,()=>b.click()])});$.classList.add('v3ask');return}
    if(!this.charW){const q=this.amount();
      if(q){H.talk({text:q,menu:[...NUMS.map(n=>[n,()=>this.submit(n)]),['Cancel',()=>this.submit('0')]],num:1});$.classList.add('v3ask')}else{H.talk(null);$.classList.remove('v3ask')}return}
    const clean=x=>x.replace(/^>?.*\n/,m=>/^>|^\w{1,12}\n$/.test(m)?'':m).replace(/\n?>\s*$/,'').split('\n').filter(l=>l.trim()&&!/^\s*[\[(]?\d[\]).:]+\s/.test(l)&&!/^\s*input not understood|please choose a valid number|^\s*\(?yes ?\/ ?no\)?\s*$/i.test(l)).join('\n').trim();
    let t='';for(const e of[...(this.main?.el.querySelectorAll('.turn')||[])].slice(-7).reverse()){const x=clean(e.innerText||'');if(x){t=x;break}}
    if(t.length>900)t='…'+t.slice(-900).replace(/^\S*\s/,'');H.talk({text:t,opts:this.opts_});$.classList.toggle('v3ask',cfg.v3big!==false)}
  // where the player is: the newest bold heading that is followed by a description
  place(){let T=[...(this.main?.el.querySelectorAll('.turn')||[])];const i=T.indexOf(this.pt);T=T.slice(Math.max(i>=0?i+1:0,T.length-4));for(const t of T.reverse())for(const l of[...t.querySelectorAll('.ln')].reverse()){const e=l.querySelector('.s3,.s4'),x=l.textContent.trim();if(e&&e.textContent.trim()===x&&/^[A-Z][^.!?:>]{2,40}$/.test(x)&&l.nextElementSibling?.textContent.trim().length>20)return this.pl=x}return this.pl||''}
  async pic3(k){if(this.c3.has(k))return this.c3.get(k);const b=this.p3.get(k);let c=null;if(b){const m=await createImageBitmap(b),q=Math.min(1,512/Math.max(m.width,m.height));c=h('canvas',{width:Math.max(1,m.width*q|0),height:Math.max(1,m.height*q|0)});c.getContext('2d').drawImage(m,0,0,c.width,c.height)}this.c3.set(k,c);return c}
  async pick3(k){this.v3sig=0;if(this.p3.has(k)&&await ask('Picture','You already chose a picture here.','Remove it')){this.p3.delete(k)}else{const f=await pick('image/*');if(!f)return;try{(await createImageBitmap(f)).close()}catch{return toast('Bu dosya görsel olarak açılamadı')}this.p3.set(k,new Blob([await f.arrayBuffer()],{type:f.type}))}this.c3.delete(k);await put('meta','v3p:'+this.g.id,this.p3);this.view3()}
  save3(o){this.v3sig=0;const L=this.l3,rm=this.v3?.sc.room;if(o.reset){delete L.it[o.key];delete L.at[rm+'|'+o.key]}else if(o.at)L.at[rm+'|'+o.key]=o.at;else{const{key,...v}=o;L.it[key]={...L.it[key],...v}}put('meta','v3:'+this.g.id,L);if(o.reset){this.v3.sel=null;this.v3.panel();this.view3()}}
  place3(){const v=this.v3;if(!v||!this.v3w)return;const[w,r]=this.v3w,big=cfg.v3big!==false,box=big?this.gp:w.el;if(v.el.parentNode!==box)box.append(v.el);v.el.style.cssText=big?'inset:0':`left:${r[0]/w.x.w*100}%;top:${r[1]/w.x.h*100}%;width:${r[2]/w.x.w*100}%;height:${r[3]/w.x.h*100}%`;v.el.classList.toggle('sm',!big);v.draw()}
  splitter(){let on=false;const s=this.split;s.onpointerdown=e=>{on=true;s.setPointerCapture(e.pointerId);e.preventDefault()};s.onpointermove=e=>{if(!on)return;const r=$.getBoundingClientRect(),t=this.gp.getBoundingClientRect();if($.classList.contains('land'))cfg.splitL=Math.max(.2,Math.min(.8,(e.clientX-t.left)/r.width));else cfg.splitP=Math.max(.15,Math.min(.75,(e.clientY-t.top)/r.height));cancelAnimationFrame(this.sr);this.sr=requestAnimationFrame(()=>this.fit())};s.onpointerup=()=>{on=false;saveCfg()};s.ondblclick=()=>{cfg.splitL=cfg.splitP=0;saveCfg();this.fit()}}
  async full(v=!this.fs){this.fs=v;if(TB?.immersive)TB.immersive(v);else try{if(v)await document.documentElement.requestFullscreen?.();else if(document.fullscreenElement)await document.exitFullscreen()}catch{}this.fit()}
  // two fingers zoom the game picture, one finger pans while zoomed
  pinch(){const P=new Map(),g=this.gp;let d0,k0,c0,mv=0;const mid=()=>{const a=[...P.values()];return[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2,Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])]};
    g.addEventListener('pointerdown',e=>{P.set(e.pointerId,[e.clientX,e.clientY]);mv=0;this.panned=false;if(P.size===2){const m=mid();d0=m[2];k0=this.z.k;c0=m}});
    g.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const m=mid(),r=g.getBoundingClientRect(),k=Math.max(1,Math.min(5,k0*m[2]/d0)),f=k/this.z.k,cx=m[0]-r.left-r.width/2,cy=m[1]-r.top-r.height/2;this.z.x=cx-(cx-this.z.x)*f+(m[0]-c0[0]);this.z.y=cy-(cy-this.z.y)*f+(m[1]-c0[1]);c0=m;this.z.k=k;this.panned=true;this.zoomTo()}else if(this.z.k>1){mv+=Math.hypot(dx,dy);if(mv>8){this.panned=true;this.z.x+=dx;this.z.y+=dy;this.zoomTo()}}});
    for(const x of['pointerup','pointercancel','pointerleave'])g.addEventListener(x,e=>P.delete(e.pointerId))}
  zoomTo(){const z=this.z,r=this.gp,b=this.box;if(z.k<=1.02)z.k=1,z.x=z.y=0;const mx=Math.max(0,(b.offsetWidth*z.k-r.clientWidth)/2),my=Math.max(0,(b.offsetHeight*z.k-r.clientHeight)/2);z.x=Math.max(-mx,Math.min(mx,z.x));z.y=Math.max(-my,Math.min(my,z.y));b.style.transform=z.k===1?'':`translate(${z.x}px,${z.y}px) scale(${z.k})`}
  caption(){const on=$.dataset.mode==='game';this.cap.hidden=!on;if(on&&this.main){const t=(this.main.turn?.innerText||'').replace(/\n{2,}/g,'\n').replace(/^>.*\n/,'').replace(/\n?>\s*$/,'').trim();this.cap.textContent=t.length>420?'…'+t.slice(-420):t;this.cap.scrollTop=0}}
  // ---- floating direction pad, tool buttons
  drawPad(){const ar={nw:'nw',n:'u',ne:'ne',w:'l',e:'r',sw:'sw',s:'d',se:'se'};const b=([l,c,d])=>h('button',{'aria-label':d,title:d,onclick:()=>this.quick(c)},ar[c]?I(ar[c]):l);const D=Object.fromEntries(DIRS.map(d=>[d[1],d]));
    this.pad.replaceChildren(h('div',{class:'hd'}),h('div',{class:'pg'},...['nw','n','ne','w','z','e','sw','s','se'].map(k=>k==='z'?h('button',{'aria-label':'Wait',title:'Wait',onclick:()=>this.quick('z')},I('clock')):b(D[k])),h('button',{'aria-label':'Up',title:'Up',onclick:()=>this.quick('u')},I('ul')),h('button',{'aria-label':'Down',title:'Down',onclick:()=>this.quick('d')},I('dl')),h('button',{'aria-label':'Look',onclick:()=>this.quick('look')},I('eye'))));
    drag(this.pad,this.pad.firstChild,'padPos',[3,40])}
  togglePad(){this.pad.hidden=!this.pad.hidden;this.placeFloat()}
  placeFloat(){this.pad._place?.();this.tb._place?.()}
  drawTools(lazy){if(cfg.noRow!==2){if(cfg.noRow===1&&cfg.toolPos==='off')cfg.toolPos='bar';cfg.noRow=2;saveCfg()}const key=JSON.stringify([cfg.toolPos,cfg.toolLbl,cfg.toolSize]);if(lazy&&key===this.tk)return;this.tk=key;const t=this.tb,fl=cfg.toolPos==='float';t.className='tools'+(fl?' fl':'')+(cfg.toolLbl?' lbl':'')+' '+(cfg.toolSize||'m');t.hidden=!this.tools.length||cfg.toolPos==='off';
    const mk=(b,i)=>{let lp;const e=h('button',{'aria-label':b.l,title:b.d||b.l,onclick:()=>{if(!e._lp)this.quick(b.c);e._lp=0}},toolIcon(b,n=>this.url(n)),h('span',{},b.l));e.addEventListener('pointerdown',()=>{e._lp=0;lp=setTimeout(()=>{e._lp=1;this.editTools(i)},550)});for(const x of['pointerup','pointerleave','pointercancel','pointermove'])e.addEventListener(x,ev=>{if(x!=='pointermove'||Math.abs(ev.movementX)+Math.abs(ev.movementY)>4)clearTimeout(lp)});e.oncontextmenu=ev=>ev.preventDefault();return e};
    const row=h('div',{class:'tr'},...this.tools.map(mk));t.replaceChildren(...(fl?[h('div',{class:'hd'}),row]:[row]));t.style.left=t.style.top='';t._place=null;if(fl)drag(t,t.firstChild,'toolXY',[2,60])}
  editTools(i){editTools(this.g,this.tools,i,n=>this.url(n),t=>{this.tools=t;this.drawTools()})}
  quick(c){if(/^(save|restore)$/i.test(c.trim()))return this.saves();if(this.inp.disabled)return this.charW?this.char('enter'):0;if(/ $/.test(c)){this.inp.value=c;if($.dataset.mode==='game')this.setMode('split');this.toggleKb(true)}else this.submit(c)}
  // ---- keyboards: built-in floating one, or the phone's own
  kbMode(){if(cfg.kbType==='app')this.inp.setAttribute('inputmode','none');else this.inp.removeAttribute('inputmode');this.kb.show(cfg.kbType==='app'&&cfg.kbOpen)}
  toggleKb(v){if(cfg.kbType==='app'){cfg.kbOpen=v??!cfg.kbOpen;saveCfg();this.kb.show(cfg.kbOpen)}else{const on=v??!this.imeOn;this.imeOn=on;if(on){if(this.inp.disabled&&this.charW)this.proxy();else this.inp.focus()}else document.activeElement?.blur();TB?.ime?.(on)}}
  proxy(){ // lets the phone keyboard answer single-key prompts
    let p=this.px;if(!p){p=this.px=h('input',{class:'px','aria-label':'Key',autocapitalize:'off',autocomplete:'off'});p.oninput=()=>{const c=p.value.slice(-1);p.value='';if(c)this.char(c)};$.append(p)}p.focus()}
  help(){const row=b=>h('button',{class:'li',onclick:()=>{s.close();this.quick(b.c)}},toolIcon(b,n=>this.url(n)),h('div',{},b.l,h('small',{},(b.d?tr(b.d)+' · ':'')+b.c)));const s=sheet('Buttons and commands',h('p',{class:'mut'},'Commands ending with … are typed into the box, you finish them. Hold a button to edit it.'),...this.tools.map(row),h('h2',{style:'margin-top:18px'},'Directions'),...DIRS.map(d=>row({l:d[0],c:d[1],d:d[2],i:'cmp'})),h('div',{class:'row'},btn('Edit buttons',()=>{s.close();this.editTools()},'p')))}
  swapModels(){cfg.models3=!cfg.models3;saveCfg();this.mem3=new Map();this.v3sig=0;this.view3()}
  menu(){const s=sheet(this.g.title,...[['play','New game',async()=>{if(await ask('New game','The game opens again. Your save files stay.','Restart'))this.again()}],['save','Save and load',()=>this.saves()],this.g.key&&!this.inp.disabled&&['key','Enter the subscriber key now',()=>this.useKey()],['hist','Transcript',()=>this.history()],isTQ(this.g)&&['kbd','Change names',()=>this.rename()],['help','Buttons and commands',()=>this.help()],isTQ(this.g)&&['eye','Predicaments',()=>{this.needNames();(this.nq||Promise.resolve()).then(()=>guide(this))}],['cube','3D view',()=>this.toggle3()],cfg.v3d&&['layout',cfg.models3?'2.5D: show the game pictures':'2.5D: show 3D furniture',()=>this.swapModels()],this.goals&&['flag','Goals and bestiary',()=>this.goals.show()],this.g.mix&&['gear','Combined game',()=>options(this.g,()=>{if(this.g.goals&&!this.goals)new Goals(this).load().then(x=>this.goals=x);else if(!this.g.goals)this.goals=null})],this.gym&&['bolt','Evening Gym',()=>this.addon(this.gym)],['star','Extras',()=>this.extras()],cfg.dev&&['flag','Add-on packs',()=>manage(this.g,async k=>{this.packs=await packs(this.g);this.addon(k)})],['tool','Edit buttons',()=>this.editTools()],['text','Display',()=>this.look()],['kbd',cfg.kbType==='app'?'Use the Android keyboard':'Use the built-in keyboard',()=>{cfg.kbType=cfg.kbType==='app'?'system':'app';cfg.kbOpen=true;saveCfg();this.kbMode();if(cfg.kbType==='system')this.toggleKb(true)}],TB?.rotate&&['rot','Rotate the screen',()=>TB.rotate()],['gear','Engine info',()=>this.wk.postMessage({t:'stat'})],].filter(Boolean).map(([i,t,f])=>h('button',{class:'li',onclick:()=>{s.close();f()}},I(i),h('div',{},t))))}
  look(){const rg=(k,a,b,f)=>{const r=h('input',{type:'range',min:String(a),max:String(b),value:String(cfg[k]),oninput:()=>{cfg[k]=+r.value;saveCfg();f()}});return r},sel=(k,o,f)=>h('select',{class:'in',onchange:e=>{cfg[k]=e.target.value;saveCfg();f()}},...o.map(([v,l])=>h('option',{value:v,selected:cfg[k]===v},l))),sw=(k,f)=>{const b=h('button',{class:'sw',role:'switch','aria-checked':String(!!cfg[k]),onclick:()=>{cfg[k]=!cfg[k];saveCfg();b.setAttribute('aria-checked',String(cfg[k]));f()}});return b};const S=(t,c,d)=>h('div',{class:'set'},h('div',{},t,d&&h('small',{},d)),c);
    sheet('Display',S('Text size',rg('font',11,28,()=>{this.stage.style.fontSize=cfg.font+'px'})),S('Line spacing',rg('line',12,22,()=>this.type())),S('Bold text',sw('bold',()=>this.type())),S('Layout',sel('mode',[['split','Game and text'],['game','Game only'],['text','Text only']],()=>this.fit())),S('Game canvas',sel('shape',[['wide','Wide'],['tall','Tall'],['big','Large map']],()=>{this.metricsNow=this.metrics();this.send({k:'size',m:this.metrics()})}),'Shape the game draws its own interface in'),S('Black game panels',sw('black',()=>this.repaint()),'Dark grey in the game’s own interface becomes pure black'),S('Button bar',sel('toolPos',[['bar','Bottom bar'],['float','Floating'],['off','Hidden']],()=>this.fit())),S('Button size',sel('toolSize',[['s','Small'],['m','Medium'],['l','Large']],()=>this.drawTools())),S('Button labels',sw('toolLbl',()=>this.drawTools())),h('div',{class:'row'},btn('Reset panel sizes',()=>{cfg.splitL=cfg.splitP=0;saveCfg();this.fit()})))}
  type(){this.stage.style.lineHeight=cfg.line/10;this.stage.style.fontWeight=cfg.bold?500:400}
  repaint(){for(const w of this.w.values())if(w.type===5){w.stale=true;this.paint(w)}}
  rename(){const T=cfg.lang==='tr',txt=(this.main?.el.innerText||'').slice(-12000),cur=new Map((this.g.names||'').split('\n').map(l=>l.split('=').map(x=>x.trim())).filter(x=>x[0]&&x[1]));
    const here=new Set([...cur.keys()]);for(const q of this.v3?.sc?.sprites||[])if(q.person&&q.name&&q.name.length<18)here.add(q.name);
    for(const n of NAMES)if(new RegExp('\\b'+n+'\\b').test(txt))here.add(n);
    const L=[...here,...NAMES.filter(n=>!here.has(n))],F=new Map();
    const rows=L.map(n=>{const i=h('input',{class:'in',value:cur.get(n)||'',placeholder:T?'Yeni ad':'New name',autocapitalize:'words',autocomplete:'off'});F.set(n,i);return h('div',{class:'set'},h('div',{},n,here.has(n)&&!NAMES.includes(n)?h('small',{},T?'oyunda':'in game'):null),i)});
    const s=sheet(T?'İsimleri değiştir':'Change names',h('p',{class:'mut'},T?'Okuduğun yerde yeni ad görünür, yazdığın ad eskiye çevrilir.':'You read the new name; what you type is turned back.'),...rows,h('div',{class:'row'},btn(T?'Kaydet':'Save',async()=>{
      const keep=(this.g.names||'').split('\n').filter(l=>{const a=l.split('=')[0].trim();return a&&!F.has(a)&&l.includes('=')});
      const out=[...keep,...[...F].filter(([,i])=>i.value.trim()).map(([n,i])=>n+'='+i.value.trim())].join('\n');
      const fresh=(await get('games',this.g.id))||this.g;fresh.names=out;await put('games',this.g.id,fresh);this.g.names=out;this.nk=null;this.v3sig=0;this.view3();s.close();toast(T?'Kaydedildi':'Saved')},'p')));}
  history(){const t=h('div',{class:'hist'});t.textContent=[...this.log,this.main?this.main.el.innerText:''].join('\n').slice(-400000)||tr('No text yet.');const s=sheet('Transcript',t);s.el.scrollTop=s.el.scrollHeight}
  // ---- input
  names(){const k=this.g?.names||'';if(k!==this.nk){this.nk=k;this.nl=k.split('\n').map(l=>l.split('=').map(x=>x.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))).filter(x=>x[0]&&x[1])}return this.nl||[]}
  submit(c){
    if(c===undefined&&this.inp.value.trim()==='/key'){this.inp.value='';return this.useKey()}
    if(c===undefined&&this.inp.value.startsWith('/'))this.inp.value=this.inp.value.slice(1);
    const w=this.req.find(r=>r.line);if(!w)return;let t=c??this.inp.value;if(c===undefined&&cfg.tr)t=ascii(t);t=t.trim();for(const[a,b]of this.names())t=t.replace(new RegExp('\\b'+b+'\\b','gi'),a.replace(/\\/g,''));
    const pk=(this.packs||[]).find(k=>(k.words||[]).includes(t.toLowerCase()));if(pk){this.inp.value='';this.addon(pk);return}
    if(t){if(this.hist[this.hist.length-1]!==t)this.hist.push(t);this.hp=this.hist.length}const hit=/^(slap|knee|kick)\b/i.exec(t);if(hit&&this.v3)this.hud?.strike(hit[1].toLowerCase());this.mv={n:'n',e:'e',s:'s',w:'w',north:'n',east:'e',south:'s',west:'w'}[t.toLowerCase()]||null;this.inp.value='';this.mark();this.req=[];this.inp.disabled=true;this.busy(true);this.send({k:'line',id:w.id,text:t});
  }
  char(k){const w=this.charW;if(!w)return;this.charW=null;this.mark();this.busy(true);this.send({k:'char',id:w,key:k})}
  link(w,v){const r=this.req.find(r=>r.id===w&&r.link);if(!r)return;this.mark();this.busy(true);this.send({k:'link',id:w,v})}
  // text menus and \u0071\u0075\u0065\u0073\u0074ions become real buttons instead of "press N, P, Q"
  // the game wants an amount (turns to wait, a value): the \u0071\u0075\u0065\u0073\u0074ion itself, or null
  amount(){if(this.charW||this.inp.disabled)return null;const L=lines(this.main?.turn).split('\n').map(x=>x.trim()).filter(x=>x&&x!=='>'),t=(L.at(-1)||'').replace(/\s*>$/,'');if(/^>/.test(t)||/digit|password|key\b/i.test(t))return null;
    return/(how many|how long)\b[^.!]*\?$|\b(type|enter|choose|pick)\b[^.!]{0,40}\b(number|amount|value)\b[^.!]*[:?]?$/i.test(t)?t:null}
  prompts(){
    const C=this.charW,M=this.main,m=this.mn,o=this.opt;let menu=null,opts=null;
    if(C&&M&&!this.keyq.length){
      const L=[...M.el.children].slice(-3).flatMap(t=>[...t.querySelectorAll('.ln')]).filter(x=>x.textContent.trim()),at=L.findIndex(x=>/^\s*>\s*\S/.test(x.textContent)),T=L.map(x=>x.textContent),tail=T.slice(-6).join('\n');
      if($.dataset.mode!=='solo'&&at>=0&&L.length>2&&L.length<60&&T.every(t=>t.length<230)&&T.filter((t,i)=>i!==at&&/^\s{2,}\S/.test(t)).length>=(T.length-1)*.6)menu={T,at};
      else{const nums=[],seen=new Set();for(let i=T.length-1,n=0;i>=0&&n<16;i--,n++){const q=/^\s*[\[(]?(\d)[\]).:]+\s*(.{2,})$/.exec(T[i]);if(!q){if(nums.length)break;continue}if(seen.has(q[1]))break;seen.add(q[1]);nums.unshift([q[2],q[1]])}if(nums.length>1||nums.length===1&&/^\s*[\[(]?\d[\]).:]+\s*\S/.test(T[T.length-1]||''))opts=nums;else if(/\by(es)?\s*(\/|or|,)\s*n(o)?\b/i.test(tail.slice(-170)))opts=[['Yes','y'],['No','n']]}
    }
    this.menu_=!!menu;m.hidden=!menu;M&&(M.el.style.visibility=menu?'hidden':'');
    if(menu){const top=m.scrollTop,root=menu.T.some(t=>/shortcut: Q/i.test(t));this.needNames();let pics=0;m.replaceChildren(...[...menu.T.map((t,i)=>{t=t.replace(/^\s*>\s*/,'').trim();const cd=card(this.nm,t);if(cd){pics++;t=t.replace(/[\s(]*\b(not this time|yes this time|this time|not now|not chosen|chosen|never|always)\b[)\s]*$/i,'').trim()}const a=/^(.{3,60}?)\s*(\(.*\))$/.exec(t),v=!a&&/^(.{3,70}?):\s+(\S.{0,40})$/.exec(t),caps=t===t.toUpperCase()&&/[A-Z]{3}/.test(t);let l=a?a[1]:v?v[1]:t;if(caps)l=l[0]+l.slice(1).toLowerCase();if(cd){const im=h('img',{alt:'',hidden:true});if(cd.n)this.url(cd.n).then(u=>{if(u){im.src=u;im.hidden=false}});const q=/^(.{3,60}?)\s*(\(.*)$/.exec(t);return h('button',{class:'oc '+cd.key+(i===menu.at?' on':''),onclick:()=>this.menuGo(i-menu.at)},im,h('span',{},q?q[1]:t,q&&h('small',{},q[2].replace(/^\(|\)(?=\s*-|\s*$)/g,'').replace(/^\((.*)/,'$1'))),cd.label&&h('i',{class:'os'},cd.label))}return h('button',{class:i===menu.at?'on':'',onclick:()=>this.menuGo(i-menu.at)},h('span',{},l,a&&h('small',{},a[2].slice(1,-1))),v&&h('b',{},v[2]),caps&&I('r'))}),menu.T.some(t=>/^\s*>?\s*normal start/i.test(t))&&h('button',{class:'bk',onclick:()=>this.extras()},I('star'),h('span',{},'Extras',h('small',{},'What the app adds to this game'))),!root&&h('button',{class:'bk',onclick:()=>this.char('q')},I('back'),h('span',{},'Back'))].filter(Boolean));m.scrollTop=top;this.stageMenu(m,menu)}else{m.classList.remove('bn');this.os?.hide()}
    const am=this.amount();this.opts_=opts;this.talk3();o.hidden=!opts&&!am;if(opts)o.replaceChildren(...opts.map(([l,k],i)=>btn(l,()=>this.char(k),i?'':'p')),btn('Cancel',()=>this.rewind(),'','undo'));else if(!C&&!this.inp.disabled&&!(this.v3&&!this.v3.el.hidden)&&!this.gfxWins().length&&cfg.linkBt!==false&&this.linkBtns(o)){}else if(am)o.replaceChildren(...NUMS.map(n=>btn(n,()=>this.submit(n))),btn('Cancel',()=>this.submit('0'),'','x'));
    this.tb.style.display=C&&cfg.toolPos!=='float'?'none':'';const keys=!!menu||$.dataset.mode==='solo';this.cont.classList.toggle('few',!keys);this.cont.style.display=opts||menu?'none':'';
  }
  linkBtns(o){const A=[...(this.main?.turn?.querySelectorAll('[data-l]')||[])],B=[];let last='';for(const a of A){const t=a.textContent.trim(),m=/^\[(.+)\]$/.exec(t)||(t.length<9&&last&&[0,t]);if(m){const v=m[1].trim();B.push(btn(v[0].toUpperCase()+v.slice(1)+(last?' '+last:''),()=>a.click(),B.length?'':'p'))}else last=t}if(!B.length||B.length>6)return false;o.hidden=false;o.replaceChildren(...B);return true}
  // a printed option list, shown as the game's own picture screen
  stageMenu(m,menu){const L=menu.T.map(t=>t.replace(/^\s*>\s*/,'').trim()),act=t=>/^(confirm choices|-+ ?(more|back|previous|next).*|back\b.*)$/i.test(t.replace(/\s*\(.*$/,'')),on=cfg.optUI!==false&&L.filter(t=>card(this.nm,t)).length>=4;m.classList.toggle('bn',on);if(!this.os){this.os=new Sel(this);m.after(this.os.el)}if(!on){this.os.hide();return}
    const SU=/[\s(]*\b(not this time|yes this time|this time|not now|not chosen|chosen|never|always)\b[)\s]*$/i,O=[];L.forEach((t,i)=>{if(act(t))return;const c=card(this.nm,t),b=t.replace(SU,'').trim(),q=/^(.{3,46}?)(?:\s*\((.*)|:\s+(.*)|\s+-\s+(.*))$/.exec(b),pt=/(-?\d+) points?/.exec(t);O.push({i,name:(q?q[1]:b).replace(/:$/,''),pts:pt?pt[1]:'',text:(q?q[2]||q[3]||q[4]:'').replace(/\)?\s*-?\s*\(?-?\d+ points?\)?.*$/,'').replace(/\)$/,''),state:c&&c.key?c.key==='not_this_time'?'not_now':c.key:'',tile:c?c.n:0,banner:banner(this.nm,t)})});
    const go=(i,en)=>{const n=i-menu.at;this.keyq=[...Array(Math.abs(n)).fill(n<0?'up':'down'),...(en?['enter']:[])];if(this.keyq.length)this.char(this.keyq.shift())};
    let at=O.findIndex(o=>o.i===menu.at);if(at>=0)this.optAt=O[at].name;else at=Math.max(0,O.findIndex(o=>o.name===this.optAt));const cur=O[at],find=re=>L.findIndex(t=>re.test(t));
    const W=this.wantSt;if(W){if(!cur||W.t!==cur.name||cur.state===W.k||--W.l<0)this.wantSt=null;else if(!this.keyq.length){setTimeout(()=>{if(this.menu_)go(cur.i,1)},20);return}}
    const ids=this.nid||new Map();if(this.nidM!==this.nm){ids.clear();for(const[n,v]of this.nm)ids.set(v.n,n);this.nid=ids;this.nidM=this.nm}
    const E=this.op??=new Options(n=>this.blob(n)),d={nm:n=>ids.get(n)||0,title:'HANDICAP SELECTION',options:O,at,more:find(/more/i)>=0&&find(/^-+ ?more/i)>=0};
    const show=()=>{if(!this.menu_)return;const cv=E.draw(d,show);this.os.render({cv,W:1920,H:1080,cols:0,T:E.T,on:at,name:'opt',fig:!!(cur&&cur.banner),tap:(x,y)=>{const r=E.hit(x,y);if(!r)return;if(r[0]==='tile')O[r[1]]&&go(O[r[1]].i);else if(r[0]==='more')go(find(/^-+ ?more/i),1);else if(r[0]==='confirm')go(Math.max(0,find(/^confirm/i)),1);else if(r[0]==='back')this.char('q');else if(cur){if(!cur.state)go(cur.i,1);else if(cur.state!==r[1]){this.wantSt={k:r[1],l:5,t:cur.name};go(cur.i,1)}}}})};show()}
  menuGo(n){this.keyq=[...Array(Math.abs(n)).fill(n<0?'up':'down'),'enter'];this.char(this.keyq.shift())}
  secret(){const k=this.packs?.[0];if(!k)return;const s=sheet('Hidden portal',btn('Go through',()=>{s.close();this.addon(k)},'p'),btn('Edit its pictures and places',()=>{s.close();manage(this.g,async x=>{this.packs=await packs(this.g);if(x)this.addon(x)})}))}
  extras(){extras(()=>{this.v3sig=0;this.prompts();this.fit();if(cfg.v3d)this.view3()})}
  async addon(k){if(this.pk)return;this.g._pl=this.place();this.pk=await openPack(this.g,k,()=>{this.pk=null})}
  // tap a row of a "> item" menu: walk the cursor there, then press enter
  menuTap(e){const ln=e.target.closest('.ln');if(!ln||!this.charW)return false;const L=[...this.main.el.querySelectorAll('.ln')].filter(x=>x.textContent.trim()),at=L.findIndex(x=>/^\s*>\s*\S/.test(x.textContent)),to=L.indexOf(ln);if(at<0||to<0)return false;const n=to-at;this.keyq=[...Array(Math.abs(n)).fill(n<0?'up':'down'),'enter'];this.char(this.keyq.shift());return true}
  mark(){ // new turn: carry the prompt line along so "> command" stays together
    const m=this.main;if(!m)return;const old=m.turn,L=m.line;const t=h('div',{class:'turn'});if(old&&L&&L.parentNode===old&&L.textContent.length<24){t.append(L);t.pr=L.cloneNode(true)}else m.line=null;old?.classList.add('old');m.el.append(t);m.turn=t}
  busy(v){clearTimeout(this.bt);if(v)this.bt=setTimeout(()=>this.gp.classList.add('busy')||$.classList.add('busy'),220);else{$.classList.remove('busy');this.gp.classList.remove('busy')}}
  rewind(){this.wk.postMessage({t:'rewind'})}
  histMove(d){if(!this.hist.length)return;this.hp=Math.max(0,Math.min(this.hist.length,this.hp+d));this.inp.value=this.hist[this.hp]||'';const n=this.inp.value.length;this.inp.setSelectionRange(n,n)}
  complete(){const v=this.inp.value,m=/(\S+)$/.exec(v);if(!m)return;const p=m[1].toLowerCase();const c=[...this.words].reverse().find(w=>w.startsWith(p)&&w!==p);if(c)this.inp.value=v.slice(0,m.index)+c}
  // ---- messages from the engine
  msg(m){
    switch(m.t){
    case'state':this.keepUi(m.slot);break;
    case'resumed':this.resumed=true;toast('Continuing where you left off');break;
    case'forgot':break;
    case'up':this.update(m);break;
    case'hot':put('meta','hot:'+this.g.id,m.hot);break;
    case'file':this.pend.set(m.name,m.data);clearTimeout(this.ft);this.ft=setTimeout(()=>this.flushFiles(),600);break;
    case'prompt':this.busy(false);this.prompt(m);break;
    case'rewound':if(!m.ok)toast(m.msg);else{const M=this.main;if(M){const t=M.turn,q=t&&t.previousElementSibling;if(q){q.classList.remove('old');M.line=null;if(t.pr){q.append(t.pr);M.line=t.pr}t.remove();M.turn=q;this.bottom()}}navigator.vibrate?.(12)}break;
    case'stat':sheet('Engine info',h('p',{},`${m.stat.fns} functions compiled to WebAssembly in ${Math.round(m.stat.jit)} ms (${m.stat.hot||0} known from earlier).`),h('p',{class:'mut'},`Memory ${Math.round(m.mem/1048576)} MB · ${m.marks} undo points · image cache ${Math.round(this.bmpB/1048576)} MB`));break;
    case'end':this.req=[];this.inp.disabled=true;this.charW=null;this.busy(false);this.flushFiles();this.bar.hidden=true;this.cont.hidden=false;this.cont.replaceChildren(btn('Play again',()=>this.again(),'p cont'),btn('Close',()=>history.back()));break;
    case'err':this.crash(m.msg,m.pc);
    }
  }
  again(){const g=this.g;this.stop();play(g,{fresh:true})}
  crash(msg,pc){this.busy(false);this.flushFiles();const s=sheet('The game stopped',h('p',{},msg),pc&&h('p',{class:'path'},'pc 0x'+pc),h('div',{class:'row'},btn('Restart',()=>{s.close();this.again()},'p'),btn('Close',()=>{s.close();history.back()})))}
  async flushFiles(){const J=[...this.pend];this.pend.clear();await Promise.all(J.map(([n,d])=>d?put('files',[this.g.id,n],{d,t:Date.now(),...(n.endsWith('.glksave')?this.meta:null)}):del('files',[this.g.id,n])))}
  // a small picture of the moment for the save list
  async shot(){let W=480,H=300,c=h('canvas',{width:W,height:H}),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,W,H);const fit=s=>{const k=Math.max(W/s.width,H/s.height);x.drawImage(s,(W-s.width*k)/2,(H-s.height*k)/2,s.width*k,s.height*k)};try{const g=this.gfxWins().filter(w=>w.cv&&w.cv.width>40).sort((a,b)=>b.cv.width*b.cv.height-a.cv.width*a.cv.height)[0];if(this.v3){this.v3.draw();fit(this.v3.cv)}else if(g){const s=g.cv,k=Math.min(W/s.width,H/s.height);x.drawImage(s,(W-s.width*k)/2,(H-s.height*k)/2,s.width*k,s.height*k)}else return null;return await new Promise(r=>c.toBlob(r,'image/webp',.8))}catch{return null}}
  async saveMeta(){this.meta={place:this.place(),shot:await this.shot()}}
  async loaded(n){const f=await get('files',[this.g.id,n+'.glksave']);if(f?.place){this.pl=f.place;this.pt=this.main?.turn}}
  newName(){const d=new Date(),p=n=>String(n).padStart(2,'0');return(this.place()||this.g.title).replace(/[^\p{L}\d -]/gu,'').trim()+` ${p(d.getDate())}-${p(d.getMonth()+1)} ${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`}
  auto(n,cmd){this.ans=n;clearTimeout(this.at);this.at=setTimeout(()=>{if(this.ans){this.ans=null;toast('The game did not answer. Try it from its own menu')}},12000);if(cmd)this.submit(cmd)}
  useKey(){if(!this.g.key)return toast('Write your key under Customize on the home screen first');this.keyN=0;this.quick('update donators password')}
  menuFind(re){const C=this.charW,L=this.main&&C?[...this.main.el.querySelectorAll('.ln')].filter(x=>x.textContent.trim()):[],at=L.findIndex(x=>/^\s*>\s*\S/.test(x.textContent)),to=L.findIndex(x=>re.test(x.textContent));return at>=0&&to>=0?to-at:null}
  doLoad(n){const b=n.replace(/\.glksave$/,'');if(!this.inp.disabled)return this.auto(b,'restore');const k=this.menuFind(/^\s*>?\s*(restore|load)\b.*(save|game)/i);if(k!==null){this.auto(b);return k?this.menuGo(k):this.char('enter')}this.toLoad=n;toast('It loads as soon as the game accepts commands')}
  async saves(){await this.flushFiles();const can=!this.inp.disabled;saves(this.g,{auto:k=>{const g=this.g;this.stop();play(g,{slot:k})},load:n=>this.doLoad(n),save:can&&(async n=>{this.auto(n,'save')}),name:this.newName(),renamed:(a,b,f)=>this.wk.postMessage({t:'files',del:a,add:b,d:f?.d})})}
  // the supporter key \u0071\u0075\u0065\u0073\u0074ion: typed in once on the home screen, answered here
  // the game reads a newly accepted password only at a new game or when told to look again
  recheck(){const t=this.main?.turn;if(!t||this.rck===t||!/donators password successfully updated/i.test(t.textContent))return false;this.rck=t;toast('Password accepted, checking it now');this.submit('update donators file');return true}
  askKey(L,C){const k=this.g.key;if(!k||!this.main||this.keyN>=2||L&&this.inp.value)return false;const t=(this.main.turn?.innerText||'').slice(-700),re=this.g.keyOn?new RegExp(this.g.keyOn.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'):/seven.digit number|7.digit number|(password|subscriber|supporter|donator|unlock|access)[^\n]{0,60}(key|code|password|enter|type)|(enter|type|what is)[^\n]{0,80}(password|key\b(?! to)|code)/i;if(!re.test(t)||/password successfully/i.test(t)||/press (any|a) key|not recognised|not understood/i.test(t.slice(-160)))return false;this.keyN=(this.keyN||0)+1;toast('Key filled in');if(L){this.submit(k)}else{this.keyq=[...k,'enter'];this.char(this.keyq.shift())}return true}
  async prompt(m){
    if(m.usage===1){if(m.mode!==2)await this.saveMeta();if(this.ans){const n=this.ans;this.ans=null;clearTimeout(this.at);if(m.mode===2)await this.loaded(n);this.wk.postMessage({t:'prompt',name:n});toast(m.mode===2?'Loaded':'Saved');return}
      await this.flushFiles();let d=false;const go=async n=>{d=true;if(m.mode===2)await this.loaded(n);this.wk.postMessage({t:'prompt',name:n});toast(m.mode===2?'Loaded':'Saved')};await saves(this.g,m.mode===2?{load:n=>go(n.replace(/\.glksave$/,''))}:{save:go,name:this.newName()});if(!d)this.wk.postMessage({t:'prompt',name:null});return}
    const ext={0:'.glkdata',1:'.glksave',2:'.txt',3:'.txt'}[m.usage]||'';await this.flushFiles();const list=(await entries('files',this.g.id)).filter(([n])=>n.endsWith(ext)).sort((a,b)=>b[1].t-a[1].t),rd=m.mode===2;
    const i=h('input',{class:'in',value:rd?'':'kayıt '+(list.length+1),'aria-label':'Dosya adı'});let done=false;const fin=n=>{done=true;s.close();this.wk.postMessage({t:'prompt',name:n})};
    const s=sheet(rd?'Dosya aç':'Dosya kaydet',!rd&&i,...list.map(([n,f])=>h('button',{class:'li',onclick:async()=>{if(rd||await ask('Üzerine yaz',n+' değişecek.','Yaz'))fin(n.slice(0,-ext.length))}},I('save'),h('div',{},n,h('small',{},new Date(f.t).toLocaleString('tr'))))),rd&&!list.length&&h('p',{class:'mut'},'Kayıt yok.'),h('div',{class:'row'},!rd&&btn('Kaydet',()=>fin(i.value.trim()||'kayıt'),'p'),btn('Vazgeç',()=>fin(null))));s.done.then(()=>{if(!done)this.wk.postMessage({t:'prompt',name:null})});
  }
  // ---- windows
  update(m){
    if(m.ms){this.msB.textContent=m.ms<10?m.ms.toFixed(1)+' ms':Math.round(m.ms)+' ms'}
    if(m.wins)this.layout(m.wins);let text=false;
    if(this.resumed&&this.past&&this.main){const p=this.past;this.past=null;this.resumed=false;const el=this.main.el;el.replaceChildren();p.h.split('\u0001').forEach((x,i,a)=>{const t=h('div',{class:'turn'+(i<a.length-1?' old':''),html:x});el.append(t);this.main.turn=t});const ls=this.main.turn.querySelectorAll('.ln');this.main.line=ls[ls.length-1]||null;this.pl=p.place;for(const[id,f]of p.fr){const w=this.w.get(id);if(w){w.frame=f;w.ops=[];w.stale=true;this.paint(w)}}text=true;if(cfg.v3d)this.view3()}
    for(const c of m.c){const w=this.w.get(c.id);if(!w)continue;if(c.ops){if(this.addBuf(w,c.ops)&&w===this.main)text=true}else if(c.grid)this.drawGrid(w,c.grid);else if(c.gfx)this.addGfx(w,c.gfx)}
    for(const s of m.snd)this.sound(s);
    this.req=m.req;const L=m.req.find(r=>r.line),C=!L&&m.req.find(r=>r.char);this.inp.disabled=!L;this.charW=C?C.id:null;if(L||C)this.busy(false);
    this.bar.hidden=!!C;this.cont.hidden=!C;if(L&&L.line.init&&!this.inp.value)this.inp.value=L.line.init;this.undoB.disabled=m.rw<2;
    if(C&&this.keyq.length)this.char(this.keyq.shift());else if(L)this.keyq=[];
    if(this.toLoad&&(L||this.menuFind(/^\s*>?\s*(restore|load)\b.*(save|game)/i)!==null)){const n=this.toLoad;this.toLoad=null;this.doLoad(n);return}
    if((L||C&&!this.keyq.length)&&this.askKey(L,C))return;if(L&&this.recheck())return;
    this.prompts();this.reflow();
    if(L&&matchMedia('(pointer:fine)').matches)this.inp.focus({preventScroll:true});
    if(L&&this.main?.turn&&this.rfd!==this.main.turn&&refused(this,this.main.turn.innerText||''))this.rfd=this.main.turn;
    if(L&&this.goals)this.goals.turn(this.main?.turn?.innerText||'',this.place());
    if(L&&this.hud?.want)this.hud.listed(this.main?.turn?.innerText||'');
    if(text)this.bottom();this.caption();if(this.v3?.sc)this.v3.hint.textContent=this.place()||this.v3.sc.title;
  }
  bottom(){const m=this.main;if(!m)return;const e=m.el,t=m.turn;const go=()=>e.scrollTop=e.scrollHeight;requestAnimationFrame(go);setTimeout(go,250)}
  layout(list){
    const ids=new Set(list.map(w=>w.id));for(const[id,w]of this.w)if(!ids.has(id)){w.el.remove();this.w.delete(id);if(this.main===w)this.main=null}
    const bufs=list.filter(w=>w.type===3).sort((a,b)=>a.id-b.id);
    for(const x of list){
      let w=this.w.get(x.id);if(!w){w={id:x.id,type:x.type,ops:[],frame:[]};w.el=h('div',{class:'w '+(x.type===3?'buf':x.type===4?'gridw':'gfx')});
        if(x.type===5){w.cv=h('canvas');w.ctx=w.cv.getContext('2d',{alpha:false});w.el.append(w.cv);w.cv.onclick=e=>this.tap(w,e)}
        else w.el.onclick=e=>{const a=e.target.closest('[data-l]');if(a)this.link(w.id,+a.dataset.l);else if(w.type===3&&this.charW&&getSelection().isCollapsed){if(!this.menuTap(e))this.char(' ')}else if(w.type===4)this.tapGrid(w,e)};
        this.w.set(x.id,w)}
      w.x=x;if(x.type!==5)this.hint(w,x.hints);
    }
    if(!this.main||!this.w.has(this.main.id))this.main=bufs[0]?this.w.get(bufs[0].id):null;
    for(const x of list){const w=this.w.get(x.id);w.flow=x.type===4&&x.rows<=4;w.el.classList.toggle('main',w===this.main);w.el.classList.toggle('flow',w.flow);
      const box=w===this.main?this.stage:w.flow?this.grids:this.box;if(w.el.parentNode!==box){w.el.style.cssText='';box.append(w.el)}}
    this.fit();
  }
  hint(w,H){ // stylehints -> css per style
    w.st={};for(const s in H||{}){const q=H[s],o={};let fg=q[7],bg=q[8];if(q[9]){const t=fg;fg=bg??0;bg=t??0xffffff}
      if(cfg.colors&&fg!==undefined&&fg>=0)o.color=this.vis2(fg);if(q[4]!==undefined)o.fontWeight=q[4]>0?700:q[4]<0?300:400;if(q[5]!==undefined)o.fontStyle=q[5]?'italic':'normal';if(q[3])o.fontSize=Math.max(.7,1+q[3]*.12)+'em';if(q[6]===0)o.fontFamily='"Roboto Mono",monospace';if(w.type===3){if(q[2]===2)o.textAlign='center';else if(q[2]===3)o.textAlign='right';if(q[0])o.marginLeft=Math.min(4,q[0])+'em'}w.st[s]=o}
  }
  vis2(c){if(document.documentElement.dataset.theme==='light'){let r=c>>16&255,g=c>>8&255,b=c&255;const l=(.3*r+.59*g+.11*b)/255;const k=l>.5?.5/l:1;return`rgb(${r*k|0},${g*k|0},${b*k|0})`}let r=c>>16&255,g=c>>8&255,b=c&255;const l=(.3*r+.59*g+.11*b)/255;if(l<.45){const k=l<.03?1:(.45-l)/(1-l)*1.15;r+=(255-r)*k;g+=(255-g)*k;b+=(255-b)*k}return`rgb(${r|0},${g|0},${b|0})`}
  span(w,t,s,l){if(this.g.women)t=women(t);for(const[a,b]of this.names())t=t.replace(new RegExp('\\b'+a+'\\b','g'),b);const st=w.st&&w.st[s];if(!s&&!l&&!st)return document.createTextNode(t);const e=document.createElement(l?'a':'span');if(s)e.className='s'+s;if(l){e.dataset.l=l;e.setAttribute('role','link')}if(st)for(const k in st)if(k!=='textAlign'&&k!=='marginLeft')e.style[k]=st[k];e.textContent=t;return e}
  addBuf(w,ops){
    const el=w.el;let any=false;
    const turn=()=>{if(!w.turn||!w.turn.isConnected){w.turn=h('div',{class:'turn'});el.append(w.turn);w.line=null}return w.turn};
    const line=()=>{const t=turn();if(!w.line){w.line=h('div',{class:'ln e'});t.append(w.line)}return w.line};
    for(const o of ops){
      if(o.clear!==undefined){if(w===this.main)this.stash(el);el.replaceChildren();w.turn=w.line=null;any=true}
      else if(o.t!==undefined){any=true;const p=o.t.split('\n');for(let i=0;i<p.length;i++){if(i){line();w.line=null}if(p[i]){const L=line();L.classList.remove('e');const st=w.st&&w.st[o.s];if(st){if(st.textAlign)L.style.textAlign=st.textAlign;if(st.marginLeft)L.style.marginLeft=st.marginLeft}L.append(this.span(w,p[i],o.s,o.l))}}
        if(w===this.main&&this.words.size<6000)for(const x of o.t.toLowerCase().match(/[a-z][a-z'-]{3,}/g)||[]){this.words.delete(x);this.words.add(x)}}
      else if(o.img!==undefined){any=true;const L=line();L.classList.remove('e');const im=h('img',{class:'im'+(o.al===4?' l':o.al===5?' r':''),alt:'Görsel '+o.img,decoding:'async',width:String(o.w),height:String(o.h),style:`aspect-ratio:${o.w}/${o.h};height:auto;width:${o.w}px`});if(o.l)im.dataset.l=o.l;this.url(o.img).then(u=>{if(u)im.src=u});L.append(im)}
      else if(o.fb){line().append(h('div',{class:'fb'}))}
    }
    if(w===this.main){let n=el.childElementCount;if(n>60||el.querySelectorAll('.ln').length>MAXLN){while(el.childElementCount>12&&(el.childElementCount>60||el.querySelectorAll('.ln').length>MAXLN)){this.keep(el.firstChild.innerText);el.firstChild.remove()}}}
    else while(el.childElementCount>30)el.firstChild.remove();
    return any;
  }
  stash(el){if(el.childElementCount)this.keep(el.innerText)}
  keep(t){if(!t||!t.trim())return;this.log.push(t);this.logN=(this.logN||0)+t.length;while(this.logN>2e6&&this.log.length>1)this.logN-=this.log.shift().length}
  drawGrid(w,g){
    const f=document.createDocumentFragment();
    if(w.flow){ // status bars: reflow the columns as chips instead of cutting them off
      for(const r of g){const d=h('div',{class:'fl'});let any=false;for(const o of r){const p=o.t.split(/\s{2,}/);p.forEach((t,i)=>{if(i||!d.lastChild||o.l)d.append(h('span',{class:'sg'}));if(t.trim()){any=true;d.lastChild?.append(this.span(w,t,o.s,o.l))}})}[...d.children].forEach(x=>x.textContent.trim()||x.remove());if(any)f.append(d)}
    }else g.forEach((r,i)=>{if(i)f.append('\n');for(const o of r)f.append(this.span(w,o.t,o.s,o.l))});
    w.el.replaceChildren(f);
    if(w.flow&&!w.el.querySelector('[data-l]')){const t=[...w.el.children].map(d=>[...d.children].map(x=>x.textContent.trim()).join('   ')).join('   ');if(t.trim()){this.stat=t;w.el.replaceChildren(h('div',{class:'chips'},...chips(t)));this.hud?.status(chips(t))}}
  }
  tapGrid(w,e){if(!this.req.find(r=>r.id===w.id&&r.mouse))return;const r=w.el.getBoundingClientRect();this.mark();this.send({k:'mouse',id:w.id,x:Math.floor((e.clientX-r.left)/r.width*w.x.cols),y:Math.floor((e.clientY-r.top)/r.height*w.x.rows)})}
  tap(w,e){if(this.panned){this.panned=false;return}const r=w.cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*w.x.w),y=Math.floor((e.clientY-r.top)/r.height*w.x.h);
    const p=h('i',{class:'rip',style:`left:${e.clientX}px;top:${e.clientY}px`});$.append(p);setTimeout(()=>p.remove(),350);
    if(this.req.find(q=>q.id===w.id&&q.mouse)){this.mark();this.busy(true);this.send({k:'mouse',id:w.id,x,y})}else if(this.charW)this.char(' ')}
  // ---- graphics: newest frame wins, bitmaps cached at draw size, partial frames show while pictures load
  sizeGfx(w,k){const x=w.x,q=$.dataset.mode==='solo'?Math.min(2.6,Math.max(1,1700/x.w)):Math.max(.4,Math.min(2,k*Math.min(3,devicePixelRatio))),W=Math.max(1,Math.round(x.w*q)),H=Math.max(1,Math.round(x.h*q));if(Math.abs(w.cv.width-W)>W*.06||Math.abs(w.cv.height-H)>H*.06){w.nq=[W,H,q];w.stale=true;if(w.frame.length||!w.cv._i){w.cv._i=1;this.paint(w)}}}
  addGfx(w,ops){for(const o of ops){if(o[0]==='f'&&o[2]<=0&&o[3]<=0&&o[2]+o[4]>=w.x.w&&o[3]+o[5]>=w.x.h){w.ops=[];w.frame=[];w.stale=true}w.ops.push(o);w.frame.push(o)}if(w.frame.length>6000)w.frame.splice(0,w.frame.length-6000);this.paint(w);if(cfg.v3d)this.view3()}
  async paint(w){
    if(w.painting){w.again=true;return}w.painting=true;
    try{do{
      w.again=false;const q=w.nq?w.nq[2]:w.q||1,all=()=>w.stale||w.nq?w.frame:w.ops,need=new Map();for(const o of all())if(o[0]==='i'){const e=need.get(o[1]);if(!e||e[0]<o[4]*q)need.set(o[1],[o[4]*q,o[5]*q])}
      const wait=[...need].map(([n,[a,b]])=>this.bitmap(n,a,b)).filter(p=>p.then);
      if(wait.length){const done=Promise.all(wait);let on=setTimeout(()=>this.load.classList.add('on'),250);await Promise.race([done,new Promise(r=>setTimeout(r,w.shown?8000:1500))]);clearTimeout(on);this.load.classList.remove('on');if([...need.keys()].some(n=>this.bmp.get(n)?.p))done.then(()=>{w.stale=true;this.paint(w)})}
      if(w.again)continue; // something newer arrived: paint only that
      const full=w.stale||w.nq,ops=full?w.frame.slice():w.ops;w.ops=[];w.stale=false;if(w.nq){const[W,H,k]=w.nq;w.nq=null;w.cv.width=W;w.cv.height=H;w.q=k}
      this.draw(w,ops,w.q||1);w.shown=true}while(w.again||w.ops.length||w.stale||w.nq)}finally{w.painting=false}
  }
  draw(w,ops,x){const c=w.ctx,bk=cfg.black;c.imageSmoothingQuality='medium';for(const o of ops){if(o[0]==='f'){let v=o[1]&0xffffff;if(bk&&(v>>16)<0x3a&&(v>>8&255)<0x3a&&(v&255)<0x3a)v=0;c.fillStyle='#'+v.toString(16).padStart(6,'0');c.fillRect(o[2]*x,o[3]*x,o[4]*x,o[5]*x)}else{let b=this.bmp.get(o[1])?.b;if(b&&this.rl&&cfg.realD!==false)b=this.worn(w,o,b,x);if(b&&cfg.swell!==false)b=this.fitOver(w,o,b,x);if(b)try{c.drawImage(b,o[2]*x,o[3]*x,o[4]*x,o[5]*x)}catch{}}}}
  // the picture of what is really worn, out of the other game
  worn(w,o,b,x){if(!GENERIC.test(this.nm?.get(o[1])?.n||''))return b;const R=this.rl,k=realName(R.map,w.frame,n=>this.nm.get(n)?.n||'');if(!k)return b;w.wk=k;const e=R.bm.get(k);if(!e){R.bm.set(k,{});const q=R.map.get(k);R.src.blob(q[3],q[4],mime(q[2])).then(f=>createImageBitmap(f)).then(m=>{R.bm.set(k,{m});w.stale=true;this.paint(w)}).catch(()=>{});return b}if(!e.m)return b;
    const W=Math.max(1,Math.round(o[4]*x)),H=Math.max(1,Math.round(o[5]*x));if(e.W!==W){e.W=W;e.c=seat(e.m,b,k,W,H)}return e.c||b}
  // a garment drawn over padding takes its shape
  fitOver(w,o,b,x){const n=this.nm?.get(o[1])?.n;if(!n||!isOver(n))return b;let u=null;for(const q of w.frame){if(q===o)break;if(q[0]==='i'&&q[2]===o[2]&&q[3]===o[3]&&q[4]===o[4]&&isUnder(this.nm.get(q[1])?.n||''))u=q}if(!u)return b;let d=this.bmp.get(u[1])?.b;if(!d)return b;if(this.rl&&cfg.realD!==false)d=this.worn(w,u,d,x);
    const W=Math.max(1,Math.round(o[4]*x)),H=Math.max(1,Math.round(o[5]*x)),k=o[1]+'/'+u[1]+'/'+W+(this.rl&&this.rl.bm.get(w.wk)?.c?w.wk:'');this.sw??=new Map();if(!this.sw.has(k)){if(this.sw.size>24)this.sw.delete(this.sw.keys().next().value);this.sw.set(k,swell(b,d,W,H))}return this.sw.get(k)||b}
  bk(n,w,hh){return n+':'+Math.max(1,Math.ceil(w))+':'+Math.max(1,Math.ceil(hh))}
  async blob(n){const o=this.ov.get(n);if(o)return o.blob;const e=this.pict.get(n);if(e)return this.src.blob(e[3],e[4],mime(e[2]));const q=this.more?.map.get(n);return q?this.more.src.blob(q[3],q[4],mime(q[2])):null}
  async url(n){if(this.urls.has(n))return this.urls.get(n);const b=await this.blob(n).catch(()=>null);if(!b)return null;const u=URL.createObjectURL(b);this.urls.set(n,u);if(this.urls.size>160){const k=this.urls.keys().next().value;URL.revokeObjectURL(this.urls.get(k));this.urls.delete(k)}return u}
  // one decoded copy per picture, kept at the largest size asked for. Returns a promise only when there is nothing to draw yet
  bitmap(n,w,hh){
    w=Math.max(1,Math.ceil(w));hh=Math.max(1,Math.ceil(hh));let e=this.bmp.get(n);if(e){this.bmp.delete(n);this.bmp.set(n,e);if(e.none||e.w>=w*.8)return e.b||e.none?e:e.p;if(e.b){if(!e.up){e.up=1;this.grow(n,e,w,hh)}return e}return e.p}
    e={w,h:hh,b:null};this.bmp.set(n,e);e.p=this.dec(n,w,hh).then(b=>{e.p=null;if(b){e.b=b;this.fit2(w*hh*4)}else e.none=true});return e.p}
  async dec(n,w,hh){while(this.decN>=8)await new Promise(r=>(this.decQ??=[]).push(r));this.decN=(this.decN||0)+1;try{const b=await this.blob(n);return b?await createImageBitmap(b,{resizeWidth:w,resizeHeight:hh,resizeQuality:'medium'}):null}catch(x){console.warn('image',n,x);return null}finally{this.decN--;this.decQ?.shift()?.()}}
  async grow(n,e,w,hh){const b=await this.dec(n,w,hh);e.up=0;if(!b||this.bmp.get(n)!==e)return;e.b.close?.();this.bmpB-=e.w*e.h*4;e.b=b;e.w=w;e.h=hh;this.fit2(w*hh*4);clearTimeout(this.gt);this.gt=setTimeout(()=>{for(const x of this.w.values())if(x.type===5&&x.frame.length){x.stale=true;this.paint(x)}},60)}
  fit2(add){this.bmpB+=add;if(this.bmpB>cfg.cache*1048576)for(const[k,v]of this.bmp){if(this.bmpB<=cfg.cache*900000||this.bmp.size<60)break;if(!v.b)continue;v.b.close?.();this.bmp.delete(k);this.bmpB-=v.w*v.h*4}}
  async sound([op,ch,a,b,c]){
    const C=this.chan.get(ch)||{v:1};this.chan.set(ch,C);
    if(op==='vol'){C.v=Math.min(1,a);if(C.a)C.a.volume=C.v;if(c)this.send({k:'vol',v:c})}else if(op==='stop'){C.a?.pause();C.a=null}else if(op==='pause')C.a?.pause();else if(op==='unpause')C.a?.play().catch(()=>{});
    else if(op==='play'){C.a?.pause();const e=this.sndx.get(a);if(!e)return;const u=URL.createObjectURL(await this.src.blob(e[3],e[4],mime(e[2])));const au=C.a=new Audio(u);au.volume=C.v;let n=b<0?Infinity:b;au.onended=()=>{if(--n>0)au.play();else{URL.revokeObjectURL(u);if(c)this.send({k:'sound',snd:a,v:c})}};au.play().catch(()=>{})}
  }
}
export function playBack(){if(!cur)return false;const keep=()=>{history.pushState({play:1},'');return true};if(closeTop())return keep();if(cur.pk){cur.pk._shut();return keep()}if(cur.fs){cur.full(false);return keep()}const c=cur;c.leave().then(()=>{if(cur===c)c.stop()});return true}
