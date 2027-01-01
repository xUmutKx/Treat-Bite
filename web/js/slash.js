// "/" suggestions over the command box, and the status lines as small icon chips.
import {h} from './ui.js';
// [command, what it does]; a trailing space means it needs a target
const TQ=[['look','Look around'],['inventory','What you carry'],['map','Visited rooms'],['wait','Wait a turn'],['long wait','Wait several turns'],['rest','Rest until fresh'],['quests','Active quests'],['recipes','Known recipes'],['n','North'],['s','South'],['e','East'],['w','West'],['u','Up'],['d','Down'],['kneel','Get down'],['stand','Stand up'],['remember','Remember this room'],['return','Walk back there'],['jump','Jump out of a trap'],['pee','Pee'],['poop','Poop'],['pay','Pay the shopkeeper'],['swallow','Swallow'],['spit','Spit out'],['hold breath','Hold your breath'],['invoke','Bless or curse'],['pineapple','Safe word'],['slap','Attack nearest'],['knee','Attack nearest'],['kick','Attack nearest'],['talk','Talk to nearest'],['open','Open nearest'],['take','Pick up nearby'],['wear','Put on nearby'],['drink','Drink something'],['examine ','Look closely'],['take ','Pick up'],['wear ','Put on'],['remove ','Take off'],['drop ','Put down'],['use ','Use'],['open ','Open'],['search ','Check for traps'],['eat ','Eat'],['drink ','Drink from'],['talk ','Talk to'],['slap ','Attack'],['knee ','Attack'],['kick ','Attack'],['push ','Press'],['pull ','Pull'],['read ','Read'],['unlock ','Unlock'],['unzip ','Unzip'],['zip ','Zip'],['sit on ','Sit'],['enter ','Go into'],['climb ','Climb'],['wash in ','Swim or wash'],['clean ','Clean'],['fill ','Fill'],['craft ','Alchemy'],['repair ','Mend'],['cast ','Use a scroll'],['wish ','Wishing well'],['memorize ','Learn a recipe'],['poke ','Wake someone'],['adjust ','Adjust'],['move ','Move aside'],['replace ','Put back'],['save','Save'],['restore','Load']];
const BASIC=TQ.filter(([c])=>/^(look|inventory|wait|n|s|e|w|u|d|take|open|talk|examine|save|restore)\b/.test(c));
export function slash(inp,bar,{tq,nouns,send,key}){
  const box=h('div',{class:'pal',hidden:true});bar.append(box);let last='';
  const put=v=>{inp.value=v;inp.setSelectionRange(v.length,v.length);show()};
  const btn=(l,s,f)=>h('button',{type:'button',onpointerdown:e=>e.preventDefault(),onclick:f},h('b',{},l),s&&h('small',{},s));
  function show(){const v=inp.value;if(v===last)return;const was=last;last=v;
    if(v.startsWith('/')){const q=v.slice(1).toLowerCase(),L=(tq()?TQ:BASIC).filter(([c])=>c.startsWith(q)).concat((tq()?TQ:BASIC).filter(([c,d])=>q&&!c.startsWith(q)&&d.toLowerCase().includes(q)));
      if(tq()&&'key'.startsWith(q))L.unshift(['key','Enter my saved key']);box.replaceChildren(...L.map(([c,d])=>btn(c.trim()+(c.endsWith(' ')?' …':''),d,()=>{if(c.endsWith(' '))put(c);else{put('');c==='key'?key():send(c)}})));box.hidden=!L.length;box.classList.remove('nn')}
    else if(/ $/.test(v)&&(was.startsWith('/')||!box.hidden)&&TQ.some(([c])=>c===v)){const N=nouns();box.replaceChildren(...N.map(n=>btn(n,'',()=>{put('');send(v+n)})));box.hidden=!N.length;box.classList.add('nn')}
    else box.hidden=true}
  inp.addEventListener('input',show);inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp&&!inp.value.startsWith('/'))box.hidden=true},200));
  // the app's own keyboard writes into the box without an event
  const t=setInterval(()=>{if(!inp.isConnected)return clearInterval(t);show()},250);
}
const IC={str:'💪',dex:'🤸',int:'🧠',slap:'✋',knee:'🦵',kick:'🦶',magic:'🔮',appearance:'👗',cash:'💰',money:'💰',score:'⭐',turns:'⏱',time:'⏱'};
export function chips(text){return text.split(/\s{2,}|(?=\b[A-Z]{3,}(?: [A-Z]+)*:)/).map(x=>x.trim()).filter(Boolean).map(x=>{const m=/^([A-Z][A-Z ]*):\s*(.*)$/.exec(x);if(!m)return h('span',{},x);const k=m[1].toLowerCase(),i=IC[k]||(/wand|weapon|sword|whip/.test(k)?'🪄':'');return h('span',{title:m[1],'aria-label':m[1]+' '+m[2]},i?h('i',{},i):h('em',{},m[1]),m[2])})}
