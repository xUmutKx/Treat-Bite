// The save screen: a list with a picture of the moment, where you were and your own note.
import {h,I,ib,btn,toast,sheet,ask,input,pick,tr} from './ui.js';import {entries,put,del,saveOut,cfg} from './store.js';
export const isSave=n=>n.endsWith('.glksave');const bare=n=>n.replace(/\.glksave$/,'');
export const list=async g=>(await entries('files',g.id)).filter(([n])=>isSave(n)).sort((a,b)=>b[1].t-a[1].t);
const when=t=>{const d=new Date(t),n=new Date(),hm=d.toLocaleTimeString(cfg.lang,{hour:'2-digit',minute:'2-digit'});return d.toDateString()===n.toDateString()?tr('Today')+' '+hm:d.toLocaleDateString(cfg.lang,{day:'numeric',month:'short'})+' '+hm};
// o.load(name) / o.save(name) are left out when that is not possible right now
export async function saves(g,o){
  const L=h('div'),urls=[];let s;
  const draw=async()=>{const l=await list(g);L.replaceChildren();if(!l.length)L.append(h('p',{class:'mut'},'No saves yet.'));
    for(const[n,f]of l){const im=h('div',{class:'sv'},I('save'));if(f.shot){const u=URL.createObjectURL(f.shot);urls.push(u);im.style.backgroundImage=`url(${u})`;im.replaceChildren()}
      const main=()=>o.load?(s.close(),o.load(n)):o.save?over():0,over=async()=>{if(await ask('Overwrite',bare(n),'Overwrite')){s.close();o.save(bare(n))}};
      L.append(h('div',{class:'svr'},h('button',{class:'svm',onclick:main},im,h('div',{},h('b',{},f.place||bare(n)),h('small',{},(f.place?bare(n)+' · ':'')+when(f.t)),f.note&&h('small',{class:'nt'},f.note))),ib('more','More',()=>{
        const q=sheet(f.place||bare(n),...[o.load&&['play','Load',()=>{s.close();o.load(n)}],o.save&&['save','Overwrite',over],['text','Note',async()=>{const v=await input('Note',f.note||'','');if(v!==null&&v!==undefined){f.note=v;await put('files',[g.id,n],f);draw()}}],['tool','Rename',async()=>{const v=await input('New name',bare(n));if(v&&v!==bare(n)){await put('files',[g.id,v+'.glksave'],f);await del('files',[g.id,n]);o.renamed?.(n,v+'.glksave',f);draw()}}],['dl','Export',()=>saveOut(n,[f.d]).catch(e=>toast(e.message))],['del','Delete',async()=>{if(await ask('Delete save',bare(n),'Delete',true)){await del('files',[g.id,n]);o.renamed?.(n);draw()}}]].filter(Boolean).map(([i,t,f])=>h('button',{class:'li',onclick:()=>{q.close();f()}},I(i),h('div',{},t))))})))}};
  s=sheet('Saves',o.save&&btn('Save now',()=>{s.close();o.save(o.name)},'p','save'),L,h('div',{class:'row',style:'margin-top:12px'},btn('Add save files',async()=>{const x=await pick('',true);if(!x||!x.length)return;for(const y of x){const n=y.name.replace(/\.(sav|qzl|glksave)$/i,'')+'.glksave',d=new Uint8Array(await y.arrayBuffer());if(String.fromCharCode(...d.slice(0,4))!=='FORM'){toast(y.name+': not a save file');continue}const v={d,t:Date.now()};await put('files',[g.id,n],v);o.renamed?.(null,n,v)}draw()},'','ul')));
  await draw();return s.done.finally?.(()=>urls.forEach(u=>URL.revokeObjectURL(u)))??s.done;
}
