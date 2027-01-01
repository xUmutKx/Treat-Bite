// Built-in keyboard: a floating window with its own title bar (drag, resize, fade, hide).
import {h,I,ib,drag} from './ui.js';import {cfg,saveCfg} from './store.js';
const L={tr:['1234567890','qwertyuıopğü','asdfghjklşi','zxcvbnmöç'],en:['1234567890','qwertyuiop','asdfghjkl','zxcvbnm'],sym:['1234567890','@#$_&-+()/','*"\':;!?%=\\','<>[]{}~^|']};
const SVG={shift:'M12 4l8 9h-4v6H8v-6H4z',bksp:'M8 5h13v14H8l-6-7zM12 9l5 6M17 9l-5 6',enter:'M20 7v6H5M9 9l-4 4 4 4',tab:'M3 12h13M11 7l5 5-5 5M20 6v12'};
const ic=n=>{if(!SVG[n])return I(n);const s=I('x');s.innerHTML='<path d="'+SVG[n]+'"/>';return s};
export class Keyboard{
  constructor(inp,act){this.i=inp;this.act=act;this.sh=0;this.sym=false;this.el=h('div',{class:'kb',hidden:true});this.rows=h('div',{class:'krs'});
    const hd=this.hd=h('div',{class:'hd'},h('i',{class:'grip'}),ib('min','Smaller',()=>this.size(-1)),ib('plus','Bigger',()=>this.size(1)),ib('theme','See-through',()=>{cfg.kbA=cfg.kbA>.8?.6:cfg.kbA>.5?.35:1;saveCfg();this.place()}),this.lang=h('button',{class:'ib',onclick:()=>{cfg.kbLayout=cfg.kbLayout==='tr'?'en':'tr';saveCfg();this.build()}}),ib('kbd','Use the Android keyboard',()=>act.sys()),ib('x','Hide keyboard',()=>act.hide()));
    this.el.append(hd,this.rows);this.drag=drag(this.el,hd,'kbPos',[100,100]);this.build()}
  show(v){this.el.hidden=!v;if(v)this.place()}
  width(){const W=innerWidth,d=W>innerHeight?Math.min(430,W*.5):Math.min(W-12,440);return Math.max(230,Math.min(W-8,d*(1+.12*cfg.kbW)))}
  size(d){cfg.kbW=Math.max(-4,Math.min(6,cfg.kbW+d));saveCfg();this.place()}
  place(){if(this.el.hidden)return;const w=this.width(),small=innerHeight<520;this.el.style.width=w+'px';this.el.style.opacity=cfg.kbA;this.el.style.setProperty('--kh',Math.round(Math.max(24,Math.min(54,w*(small?.082:.105))))+'px');this.el.classList.toggle('small',small);this.drag()}
  key(lbl,fn,o={}){
    const k=h('button',{class:'k '+(o.c||''),type:'button','aria-label':o.a||(typeof lbl==='string'?lbl:''),style:o.w?'flex-grow:'+o.w:'',tabindex:'-1'},lbl);let t,rp;
    const end=()=>{k.classList.remove('dn');clearTimeout(t);clearInterval(rp)};
    k.addEventListener('pointerdown',e=>{e.preventDefault();k.classList.add('dn');navigator.vibrate?.(6);fn();if(o.rep)t=setTimeout(()=>rp=setInterval(fn,45),380)});for(const x of['pointerup','pointercancel','pointerleave'])k.addEventListener(x,end);return k;
  }
  ins(s){const i=this.i;if(i.disabled)return this.act.key?.(s);const a=i.selectionStart??i.value.length,b=i.selectionEnd??a;i.value=i.value.slice(0,a)+s+i.value.slice(b);i.setSelectionRange(a+s.length,a+s.length);if(this.sh===1){this.sh=0;this.build()}}
  bk(){const i=this.i,a=i.selectionStart,b=i.selectionEnd;if(a===b){if(!a)return;i.value=i.value.slice(0,a-1)+i.value.slice(b);i.setSelectionRange(a-1,a-1)}else{i.value=i.value.slice(0,a)+i.value.slice(b);i.setSelectionRange(a,a)}}
  mv(d){if(this.i.disabled)return this.act.side(d);const i=this.i,p=Math.max(0,Math.min(i.value.length,(i.selectionStart||0)+d));i.setSelectionRange(p,p)}
  build(){
    const lay=this.sym?L.sym:L[cfg.kbLayout]||L.en,up=c=>this.sh?c.toLocaleUpperCase(cfg.kbLayout):c,K=c=>this.key(up(c),()=>this.ins(up(c)));this.lang.textContent=cfg.kbLayout.toUpperCase();
    const row=(c,...k)=>h('div',{class:'kr '+c},...k),half=()=>h('div',{style:'flex:.5 1 0'});
    this.rows.replaceChildren(row('n',...[...lay[0]].map(K)),row('',...[...lay[1]].map(K)),row('',half(),...[...lay[2]].map(K),half()),
      row('',this.key(ic('shift'),()=>{this.sh=(this.sh+1)%3;this.build()},{c:'f'+(this.sh?' on':''),w:1.5,a:'Shift'}),...[...lay[3]].map(K),this.key(ic('bksp'),()=>this.bk(),{c:'f',w:1.5,a:'Delete',rep:true})),
      row('',this.key(this.sym?'ABC':'?123',()=>{this.sym=!this.sym;this.build()},{c:'f',w:1.4}),this.key(ic('tab'),()=>this.act.tab(),{c:'f',a:'Complete word'}),this.key(' ',()=>this.ins(' '),{w:4.5,a:'Space'}),this.key('.',()=>this.ins('.'),{c:'f'}),this.key(ic('enter'),()=>this.act.enter(),{w:1.8,c:'go',a:'Enter'})),
      row('b',this.key('Esc',()=>this.act.esc(),{c:'f'}),this.key(ic('undo'),()=>this.act.undo(),{c:'f',a:'Undo last command'}),this.key(ic('cmp'),()=>this.act.pad(),{c:'f',a:'Direction pad'}),this.key(ic('l'),()=>this.mv(-1),{c:'f',rep:true,a:'Left'}),this.key(ic('d'),()=>this.act.hist(1),{c:'f',a:'Next command'}),this.key(ic('u'),()=>this.act.hist(-1),{c:'f',a:'Previous command'}),this.key(ic('r'),()=>this.mv(1),{c:'f',rep:true,a:'Right'})));
  }
}
