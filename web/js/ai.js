// One place for everything an AI can add to the game: pick what you want, get one complete prompt, load the answer back.
import {h,btn,toast,sheet,pick,prog} from './ui.js';import {saveOut} from './store.js';
const txt=f=>fetch('packs/'+f).then(r=>r.text());
export const PARTS=[['places','New places, characters and events'],['people','People'],['items','Clothes and items'],['tiles','Map floors and walls'],['better','Sharper versions of existing pictures']];
export async function build(on,idea,title,list){const all=await txt('ai-guide.txt'),sec={};for(const p of all.split(/^@@ /m).slice(1)){const i=p.indexOf('\n');sec[p.slice(0,i).trim()]=p.slice(i+1).trim()}
  const out=[sec.head.replace('{game}',title).replace('{idea}',idea.trim()||'(write here what you want to add)')];if(/quest/i.test(title))out.push(sec.world);let k=1;
  for(const[id]of PARTS)if(on.has(id)){let b=sec[id];if(id==='places'){const t=await txt('ai-prompt.txt');b+='\n\n'+t.slice(t.indexOf('Rules\n'))}if(id==='tiles'){const t=await txt('ai-tiles.txt');b+='\n\n'+t.slice(t.indexOf('SIZE:'))}out.push('PART '+k+++'. '+b)}
  out.push(sec.sources,sec.answer);if(list)out.push('PICTURES THE GAME ALREADY HAS (number | name). Use these exact names to replace one.\n'+list);return out.join('\n\n----------\n\n')}
// o: {title, list(): text, pictures(files): adds pictures by name, pack(file): adds a place pack}
export function aiHub(o){const on=new Set(['places','items']),idea=h('textarea',{class:'in',style:'min-height:14vh',placeholder:'A haunted hotel with a talking lift, three new guests and a card game'}),wl=h('input',{type:'checkbox',style:'width:20px;height:20px;accent-color:#fff'}),out=h('textarea',{class:'in',style:'min-height:34vh;font:13px/1.5 monospace'});
  const make=async()=>{out.value=await build(on,idea.value,o.title,wl.checked&&o.list?await o.list():'')};let t;idea.oninput=()=>{clearTimeout(t);t=setTimeout(make,300)};wl.onchange=make;
  const B=PARTS.map(([id,l])=>{const b=btn(l,()=>{on.has(id)?on.delete(id):on.add(id);b.classList.toggle('p',on.has(id));make()},on.has(id)?'p':'');return b});
  const s=sheet('Add to the game with an AI',h('p',{class:'mut'},'1. Choose what you want and describe it.  2. Give the prompt to any AI.  3. Load the zip it makes.'),h('div',{class:'row'},...B),h('h2',{},'Your idea'),idea,o.list&&h('label',{class:'row',style:'min-height:44px'},wl,'Include the list of existing pictures'),h('h2',{},'Prompt'),out,h('div',{class:'row'},
    btn('Copy prompt',async()=>{await make();try{await navigator.clipboard.writeText(out.value)}catch{out.select();document.execCommand('copy')}toast('Copied')},'p'),
    btn('Save as file',async()=>{await make();saveOut('prompt.txt',[new TextEncoder().encode(out.value)])},'','dl'),
    btn('Load the answer',async()=>{const f=await pick('',true);if(!f||!f.length)return;const g=prog('Loading');try{const r=await load([...f],o,x=>g.set(x));toast(r);s.close();o.done?.()}catch(e){toast(e.message)}finally{g.close()}},'','ul')));make()}
async function load(files,o,onp){const {unzip}=await import('./zip.js');const msg=[];for(const f of files){const zip=/\.zip$/i.test(f.name);if(zip){const l=await unzip(f),hasPack=l.some(([n])=>/pack\.json$/i.test(n)),pics=l.some(([n])=>/(^|\/)pictures\//i.test(n)||/pictures\.json$/i.test(n));
      if(hasPack)msg.push(await o.pack(f));if(pics||!hasPack){const r=await o.pictures([f],onp);msg.push(r.done+' pictures added'+(r.unknown?', '+r.unknown+' not used by this game':''))}}else msg.push(await o.pack(f))}return msg.join(' · ')}
