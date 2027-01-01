// "/" suggestions over the command box, and the status lines as small icon chips.
import {h,toast} from './ui.js';
// [command, what it does]; a trailing space means it needs a target
// the game's debug commands (Debug Mode), from its wiki
const TQ=[['debug','Debug mode on or off'],['dirtycheater','Cheats, no debug text'],['gonear ','Go to a thing or person'],['showme ','Details of something'],['purloin ','Get any item'],['item','Random chest item'],['set ','Change a stat'],['heal','Full health and rest'],['lumos','Show the whole map'],['domeupstairs','Go to the next stairs'],['one more time','Reset all timers'],['weaken','Weaken a monster'],['befriend ','Make friendly'],['anger ','Make angry'],['bore ','Lose interest'],['refresh ','Reset an object'],['disintegrate ','Destroy it'],['bless ','Bless clothing'],['curse ','Curse clothing'],['imbue ','Add magic'],['dispel ','Remove magic'],['trigger','Set off a trap'],['epilogue','End and pick an ending'],['hastur','Summon the MindFlayer'],['final battle','Start the last fight'],['bad teleport','Random bad event'],['joint predicament with ','Two-person predicament'],['predicament time','Predicament at next portal'],['execute ','Start a solo predicament'],['update donators file','Refresh an older save'],['update donators password','Enter a new password']];
const BASIC=[['look','Look around'],['inventory','What you carry'],['wait','Wait a turn'],['n','North'],['s','South'],['e','East'],['w','West'],['save','Save'],['restore','Load']];
export function slash(inp,bar,{tq,nouns,send,key,pre,who}){
  const box=h('div',{class:'pal',hidden:true});bar.append(box);let last='';
  const put=v=>{inp.value=v;inp.setSelectionRange(v.length,v.length);show()};
  const btn=(l,s,f)=>h('button',{type:'button',onpointerdown:e=>e.preventDefault(),onclick:f},h('b',{},l),s&&h('small',{},s));
  function show(){const v=inp.value;if(v===last)return;const was=last;last=v;
    box.classList.remove('pq');const pm=tq()&&/^\/?pre(?:d|dicaments?)?(?: (.*))?$/i.exec(v);
    if(/^\/?joint predicament with\s*$/i.test(v)&&tq()){const N=who();box.replaceChildren(...N.map(n=>btn(n,'',()=>{put('');send('joint predicament with '+n)})));box.hidden=!N.length;box.classList.add('nn')}
    else if(pm){const L=pre(pm[1]||'');box.replaceChildren(...L);box.classList.add('pq');box.hidden=!L.length;box.classList.remove('nn')}
    else if(v.startsWith('/')){const q=v.slice(1).toLowerCase(),L=(tq()?TQ:BASIC).filter(([c])=>c.startsWith(q)).concat((tq()?TQ:BASIC).filter(([c,d])=>q&&!c.startsWith(q)&&d.toLowerCase().includes(q)));
      if(tq()&&!q)L.unshift(['/pre','Predicaments with pictures']);if(tq()&&'key'.startsWith(q))L.unshift(['key','Enter my saved key']);box.replaceChildren(...L.map(([c,d])=>btn(c.trim()+(c.endsWith(' ')?' …':''),d,()=>{if(c==='/pre')put('/pre ');else if(c.endsWith(' '))put(c);else{put('');c==='key'?key():send(c)}})));box.hidden=!L.length;box.classList.remove('nn')}
    else if(/ $/.test(v)&&(was.startsWith('/')||!box.hidden)&&TQ.some(([c])=>c===v)){const N=nouns();box.replaceChildren(...N.map(n=>btn(n,'',()=>{put('');send(v+n)})));box.hidden=!N.length;box.classList.add('nn')}
    else box.hidden=true}
  inp.addEventListener('input',show);inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp&&!inp.value.startsWith('/'))box.hidden=true},200));
  // the app's own keyboard writes into the box without an event
  const t=setInterval(()=>{if(!inp.isConnected)return clearInterval(t);show()},250);
}
const IC={str:'💪',dex:'🤸',int:'🧠',slap:'✋',knee:'🦵',kick:'🦶',magic:'🔮',appearance:'👗',cash:'💰',money:'💰',score:'⭐',turns:'⏱',time:'⏱'};
// folded into one line until tapped; the choice holds across turns
let stOpen=false;
// two rows: the numbers first, who you are and how you look below; a tap shows a shortened text in full
export function chips(text){const top=[],low=[];for(const x of text.split(/\s{2,}|(?=\b[A-Z]{3,}(?: [A-Z]+)*:)/).map(x=>x.trim()).filter(Boolean)){const m=/^([A-Z][A-Z ]*):\s*(.*)$/.exec(x),k=m?m[1].toLowerCase():'',i=IC[k]||(/wand|weapon|sword|whip/.test(k)?'🪄':''),v=m?m[2]:x,look=!m||k==='appearance'||v.length>22;
    (look?low:top).push(h('span',{title:x,'aria-label':x,onclick:()=>toast(x)},m&&(i?h('i',{},i):h('em',{},m[1])),h('b',{},v.replace(/\s*\(caused by [^)]*\)?$/,''))))}
  const rows=[top,low].filter(l=>l.length).map(l=>h('div',{class:'cr'},...l));if(!rows.length)return[];
  const d=h('details',{class:'stx'},h('summary',{},h('em',{},'Status'),...top.filter(s=>/^\D{0,3}\d+$/.test(s.textContent)).slice(0,4).map(s=>h('span',{},s.textContent))),...rows);d.open=stOpen;d.addEventListener('toggle',()=>stOpen=d.open);return[d]}
