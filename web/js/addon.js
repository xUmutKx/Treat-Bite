// Add-on packs: extra places, characters and mini-games that open on top of any game.
// A pack is plain JSON; nothing in it is executed, conditions and changes are tiny expressions.
import {View3D,label,iconTex} from './view3d.js';import {person,propFor,decor,PROPS} from './fair3d.js';import {wall,floor} from './floor3d.js';import {h,I,ib,btn,toast,sheet,ask,pick,input} from './ui.js';import {isTQ} from './cmds.js';import {get,put,del,saveOut,cfg,saveCfg} from './store.js';
const $=document.getElementById('play');
const num=(v,t)=>/^-?\d+$/.test(t)?+t:(v[t]??0);
export const test=(v,s)=>!s||s.split('&').every(p=>{const m=/^\s*(\w+)\s*(>=|<=|!=|=|>|<)\s*(-?\w+)\s*$/.exec(p);if(!m)return false;const a=num(v,m[1]),b=num(v,m[3]);return{'>=':a>=b,'<=':a<=b,'!=':a!==b,'=':a===b,'>':a>b,'<':a<b}[m[2]]});
export const apply=(v,s)=>{for(const p of(s||'').split(',')){const m=/^\s*(\w+)\s*(\+|-)?=\s*(-?\w+)\s*$/.exec(p);if(m)v[m[1]]=m[2]==='+'?num(v,m[1])+num(v,m[3]):m[2]==='-'?Math.max(0,num(v,m[1])-num(v,m[3])):num(v,m[3])}};
export function check(k){if(!k||!k.title||!k.rooms||!k.rooms[k.start])throw Error('This pack needs a title, rooms and a start room');for(const[id,r]of Object.entries(k.rooms)){if(typeof r.d!=='string')throw Error('Room '+id+' has no text (d)');for(const c of r.c||[])if(c.to&&!k.rooms[c.to])throw Error('Room '+id+' leads to a missing room: '+c.to)}return k}
export async function packs(g){const own=(await get('meta','packs:'+g.id));
  if(own&&isTQ(g)&&!await get('meta','packs2:'+g.id))try{const n=await(await fetch('packs/fairground.json')).json();if(!own.some(k=>k.title===n.title))own.unshift(n);await put('meta','packs:'+g.id,own);await put('meta','packs2:'+g.id,1)}catch{}
  if(own)return own;if(!isTQ(g))return[];try{return[await(await fetch('packs/fairground.json')).json()]}catch{return[]}}
// accepts pack.json, a .txt/.md answer that contains the JSON, or a zip with pack.json and images/<room id>.png
const imgNames=k=>Object.entries(k.rooms).flatMap(([id,r])=>[id,'floor-'+id,'wall-'+id,...(r.who||[]).map(w=>'npc-'+w.id)]);
export async function readPack(f){
  const parse=t=>{const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw Error('No pack found in this file');let j=t.slice(a,b+1);try{return JSON.parse(j)}catch{}
    // the answer may have text after the JSON: cut at the matching bracket
    let d=0,q=false;for(let i=0;i<j.length;i++){const c=j[i];if(q){if(c==='\\')i++;else if(c==='"')q=false}else if(c==='"')q=true;else if(c==='{')d++;else if(c==='}'&&!--d){j=j.slice(0,i+1);break}}
    try{return JSON.parse(j.replace(/,(\s*[}\]])/g,'$1'))}catch(e){throw Error('The JSON has a mistake: '+e.message)}};
  const h4=new Uint8Array(await f.slice(0,2).arrayBuffer());if(h4[0]!==0x50||h4[1]!==0x4b)return{pack:check(parse(await f.text())),imgs:[]};
  const {unzip}=await import('./zip.js'),z=await unzip(f),dec=new TextDecoder(),base=n=>n.split('/').pop(),js=z.find(([n])=>/pack\.json$/i.test(n))||z.find(([n])=>/\.json$/i.test(n))||z.find(([n])=>/\.(txt|md)$/i.test(n));if(!js)throw Error('The zip has no pack.json');
  const pack=check(parse(dec.decode(js[1]))),ids=Object.keys(pack.rooms),names=imgNames(pack),imgs=[];for(const[n,d]of z){const m=/^(.*)\.(png|jpe?g|webp)$/i.exec(base(n));if(!m)continue;const id=names.find(r=>r.toLowerCase()===m[1].toLowerCase())||ids.find(r=>m[1].toLowerCase().includes(r.toLowerCase()));if(id)imgs.push([id,new Blob([d],{type:'image/'+m[2].toLowerCase().replace('jpg','jpeg')})])}
  return{pack,imgs}}
const savePacks=(g,l)=>put('meta','packs:'+g.id,l);
// ---- mini-games: each resolves true (won) or false
const GAMES={
  timing(box,c){return new Promise(ok=>{const z=c.zone||22,at=18+Math.random()*(64-z),n=h('i'),t0=performance.now(),sp=c.speed||1;let on=true,p=0;const bar=h('div',{class:'tm'},h('b',{style:`left:${at}%;width:${z}%`}),n);const go=()=>{if(!on||!bar.isConnected)return;const x=((performance.now()-t0)/900*sp)%2;p=(x<1?x:2-x)*100;n.style.left=p+'%';requestAnimationFrame(go)};
    box.append(h('p',{class:'mut'},'Stop the marker inside the bright zone.'),bar,btn('Stop',()=>{if(!on)return;on=false;ok(p>=at&&p<=at+z)},'p'));requestAnimationFrame(go)})},
  memory(box,c){return new Promise(ok=>{const ic=['star','heart','bolt','key','map','cup','flag','bed'].slice(0,c.pairs||6),d=[...ic,...ic].sort(()=>Math.random()-.5);let open=[],left=ic.length,tries=c.tries||ic.length*2+2;const info=h('p',{class:'mut'});const say=()=>info.textContent=left+' pairs left · '+tries+' tries';say();
    const g=h('div',{class:'mem'},...d.map(k=>{const b=h('button',{'aria-label':'Card',onclick:()=>{if(b._up||open.length>1)return;b._up=1;b.replaceChildren(I(k));b.classList.add('up');open.push([b,k]);if(open.length===2){tries--;if(open[0][1]===open[1][1]){left--;open=[];if(!left)setTimeout(()=>ok(true),350)}else setTimeout(()=>{for(const[x]of open){x._up=0;x.replaceChildren();x.classList.remove('up')}open=[];if(tries<=0)ok(false)},650);say();if(left&&tries<=0&&!open.length)ok(false)}}});return b}));box.append(info,g)})},
  cups(box,c){return new Promise(ok=>{const n=3;let at=Math.random()*n|0,lock=true;const el=[0,1,2].map(i=>h('button',{'aria-label':'Cup',onclick:()=>{if(lock)return;lock=true;el.forEach((e,k)=>e.classList.toggle('hit',k===at));setTimeout(()=>ok(i===at),700)}},I('cup')));const pos=[0,1,2];const put_=()=>el.forEach((e,i)=>e.style.transform=`translateX(${(pos[i]-i)*100}%)`);
    box.append(h('p',{class:'mut'},'Watch the marked cup.'),h('div',{class:'cups'},...el));el[at].classList.add('hit');let k=c.moves||7;setTimeout(()=>{el[at].classList.remove('hit');const t=setInterval(()=>{const a=Math.random()*3|0,b=(a+1+(Math.random()*2|0))%3;[pos[a],pos[b]]=[pos[b],pos[a]];put_();if(!--k){clearInterval(t);lock=false}},c.pace||330)},900)})},
  sequence(box,c){return new Promise(ok=>{const A=['l','u','d','r'],s=Array.from({length:c.length||5},()=>A[Math.random()*4|0]);let i=0,lock=true;const info=h('p',{class:'mut'},'Watch, then repeat.'),B={};const g=h('div',{class:'seqg'},...A.map(k=>B[k]=h('button',{'aria-label':k,onclick:()=>{if(lock)return;if(s[i]!==k)return ok(false);if(++i===s.length)ok(true)}},I(k))));box.append(info,g);let n=0;const t=setInterval(()=>{if(!box.isConnected)return clearInterval(t);for(const k of A)B[k].classList.remove('hit');if(n>=s.length){clearInterval(t);lock=false;info.textContent='Your turn.';return}setTimeout(()=>B[s[n-1]]?.classList.add('hit'),90);n++},c.pace||560)})},
  wheel(box,c){return new Promise(ok=>{const w=h('div',{class:'whl'},I('star')),win=Math.random()*100<(c.chance||40);box.append(w);const b=btn('Spin',()=>{b.disabled=true;w.style.transform=`rotate(${1440+(win?0:45+Math.random()*270)}deg)`;setTimeout(()=>ok(win),1700)},'p');box.append(b)})}
};
export async function openPack(g,k,close){
  const key='pk:'+g.id+':'+k.title,st=(await get('meta',key))||{room:k.start,v:{...k.vars},log:''};if(!k.rooms[st.room])st.room=k.start;for(const q in k.vars)st.v[q]??=k.vars[q];st.v.place=g._pl||st.v.place||'the corridor';const save=()=>put('meta',key,st);
  const pic=h('div',{class:'pkp'}),body=h('div',{class:'pkb'}),el=h('div',{class:'pk',role:'dialog','aria-label':k.title},h('div',{class:'ptop'},ib('back','Back to the game',()=>shut()),h('h1',{},k.title),ib('cube','3D view',()=>{cfg.v3d=!cfg.v3d;saveCfg();draw()}),ib('img','Scene picture',()=>picture()),ib('again','Start this pack over',async()=>{if(await ask('Start over','Progress in this pack is cleared. The main game is not touched.','Start over')){st.room=k.start;st.v={...k.vars};st.log='';save();draw()}})),h('div',{class:'pkg'},pic,body));
  const shut=()=>{v3?.destroy();v3=null;el.remove();close?.()};el._shut=shut;let url;
  const picKey=()=>'pkimg:'+g.id+':'+k.title+':'+st.room;
  let v3=null;const imgC=new Map(),img=async n=>{if(imgC.has(n))return imgC.get(n);const b=await get('meta','pkimg:'+g.id+':'+k.title+':'+n);let c=null;if(b){const bm=await createImageBitmap(b),q=Math.min(1,512/Math.max(bm.width,bm.height));c=h('canvas',{width:Math.max(1,bm.width*q|0),height:Math.max(1,bm.height*q|0)});c.getContext('2d').drawImage(bm,0,0,c.width,c.height)}imgC.set(n,c);return c};
  const hex=c=>{const n=parseInt((c||'#6a6a72').slice(1),16);return[n>>16,n>>8&255,n&255]};
  // one room in first person: doors are the ways out, people and things stand inside and can be tapped
  async function scene(){
    const id=st.room,r=k.rooms[id],ch=(r.c||[]).filter(c=>test(st.v,c.if)),used={},ways={};for(const c of ch)if(c.to&&c.to!==id&&!c.game&&/^[nesw]$/.test(c.dir||'')&&!used[c.dir]){used[c.dir]=c;ways[c.l]=1}
    for(const c of ch)if(c.to&&c.to!==id&&!c.game&&!ways[c.l]){const d=['n','e','w','s'].find(d=>!used[d]);if(d){used[d]=c;ways[c.l]=1}}
    const mk=async(n,open)=>{const q=k.rooms[n]||r;const t=(n+' '+q.t).toLowerCase(),sky=!!q.outdoor||/gate|midway|wheel|lake/.test(t),rg=/hall|seminar|class/.test(t)?'tile':/ghost|maze/.test(t)?'stone':sky?'grass':'board';return{floor:await img('floor-'+n)||floor(sky?'woods':rg==='tile'?'parquet library':'hotel'),wallTex:await img('wall-'+n)||wall(n,hex(q.wall),hex(q.wall)[0]&3,sky?'stripe':rg),open,wall:hex(q.wall),out:sky,rg:sky?'fair':rg}};
    const cells=new Map([['0,0',await mk(id,{n:!!used.n,e:!!used.e,s:!!used.s,w:!!used.w})]]),D={n:[0,-1,'s'],e:[1,0,'w'],s:[0,1,'n'],w:[-1,0,'e']},sprites=[];
    for(const d in used){const[x,y,b]=D[d];cells.set(x+','+y,await mk(used[d].to,{[b]:true}));sprites.push({x:x*.47,y:y*.47,b:.47,h:.13,tex:label(used[d].l),tap:()=>v3.move(d)})}
    const P=[[-.25,-.27],[.25,-.27],[.27,.1],[-.27,.1],[0,-.33],[.3,.3],[-.3,.3]];let i=0;
    for(const w of r.who||[]){const[x,z]=P[i++%7],y=Math.max(z,-.12),t=await img('npc-'+w.id);sprites.push({x,y,h:t?.52:.5,tex:t||person(w.n)||label(w.n,{fig:1,col:w.col||'#c79bff'}),tap:()=>{const c=ch.find(c=>c.who===w.id);if(c)act(c);else toast(w.say||w.n)}})}
    for(const c of ch)if(!ways[c.l]&&!c.who&&!c.exit&&i<7){const[x,y]=P[i++];const pr=propFor(c.l);sprites.push({x,y,h:pr?pr[1]:.27,tex:pr?pr[0]:await iconTex(c.icon||(c.game?'bolt':'star'),c.l),tap:()=>act(c)});if(pr)sprites.push({x,y,b:pr[1]+.01,h:.06,tex:label(c.l),far:1,tap:()=>act(c)})}
    // out of doors every way on is a tent, and the big wheel and big top stand over the whole fair
    if(cells.get('0,0').out){for(const d in used){const[x,y]=D[d];sprites.push({x:x*.66,y:y*.66,h:.6,tex:PROPS.tent(),far:1,deco:1,tap:()=>v3.move(d)})}
      for(const[tex,x,y,h,b]of[[PROPS.ferris(),1.3,-2.5,1.7,.3],[PROPS.tent(),-1.9,-2.3,1.3,.2],[PROPS.carousel(),2.6,.9,1,.25],[PROPS.ferris(),-2.4,1.7,1.5,.3]])sprites.push({x,y,h,b,tex,far:1,deco:1,big:1})}
    sprites.push(...decor(id,r.t));
    if(!v3){v3=new View3D({move:d=>{const c=used3[d];if(c)act(c);},close:()=>{cfg.v3d=false;saveCfg();draw()}})}used3=used;pic.replaceChildren(v3.el);v3.el.style.cssText='inset:0';v3.scene({key:id,cells,sprites,title:r.t})}
  let used3={};
  const picture=async()=>{const r=k.rooms[st.room],s=sheet(r.t,r.prompt&&h('p',{class:'mut'},'Prompt for your image generator:'),r.prompt&&h('div',{class:'log'},r.prompt),h('div',{class:'row'},r.prompt&&btn('Copy prompt',()=>navigator.clipboard.writeText(r.prompt).then(()=>toast('Copied'),()=>toast('Could not copy'))),btn('Choose picture',async()=>{const f=await pick('image/*');if(f){await put('meta',picKey(),f);s.close();draw()}},'p','img'),btn('Remove picture',async()=>{await del('meta',picKey());s.close();draw()})))};
  const fill=t=>t.replace(/\{(\w+)\}/g,(m,x)=>st.v[x]??0);
  async function draw(){
    const r=k.rooms[st.room];st.v['seen_'+st.room]=1;const b=await get('meta',picKey());if(url)URL.revokeObjectURL(url);url=b&&URL.createObjectURL(b);if(cfg.v3d)await scene().catch(e=>{console.error(e);cfg.v3d=false});if(!cfg.v3d){v3?.destroy();v3=null}if(!cfg.v3d)pic.replaceChildren(url?h('img',{src:url,alt:r.t}):h('div',{class:'ph'},I(r.icon||'star')));
    const say=st.log;st.log='';body.replaceChildren(h('h2',{},r.t),h('div',{class:'chipsv'},...Object.entries(k.show||{}).map(([v,l])=>h('span',{},l+' '+(st.v[v]??0)))),say&&h('p',{class:'say'},fill(say)),...fill(r.d).split('\n').filter(Boolean).map(p=>h('p',{},p)),h('div',{class:'mn'},...(r.c||[]).filter(c=>test(st.v,c.if)).map(c=>h('button',{onclick:()=>act(c)},I(c.icon||(c.game?'bolt':c.to?'r':'star')),h('span',{},c.l,c.s&&h('small',{},c.s))))));body.scrollTop=0;save();
  }
  async function act(c){
    if(c.need&&!test(st.v,c.need)){toast(c.no||'Not possible yet');return}apply(st.v,c.set);let win=true;
    if(c.game&&GAMES[c.game]){const box=h('div',{class:'gmb'});if(v3){const o=h('div',{class:'gmo'},h('h2',{},c.l.replace(/…$/,'')),box);pic.append(o);body.replaceChildren();win=0}else body.replaceChildren(h('h2',{},c.l.replace(/…$/,'')),box);win=await GAMES[c.game](box,c);pic.querySelector('.gmo')?.remove();apply(st.v,win?c.win:c.lose);st.log=win?c.won||'You win.':c.lost||'You lose.'}
    else st.log=c.say||'';
    if(c.to&&(win||!c.stay))st.room=c.to;if(c.exit){save();shut();return}draw();
  }
  $.append(el);draw();return el;
}
export async function addPack(g,f){const l=await packs(g),r=await readPack(f),at=l.findIndex(x=>x.title===r.pack.title);if(at>=0)l[at]=r.pack;else l.push(r.pack);await savePacks(g,l);for(const[id,b]of r.imgs)await put('meta','pkimg:'+g.id+':'+r.pack.title+':'+id,b);return r.pack.title+': '+Object.keys(r.pack.rooms).length+' places'}
export async function manage(g,openIt){
  const l=await packs(g);const s=sheet('Add-on packs',h('p',{class:'mut'},'Extra places with their own story, characters and mini-games. They open over the game and keep their own progress; the game file is not changed.'),...l.map((k,i)=>h('div',{class:'li tl'},h('button',{class:'tgo',onclick:()=>{s.close();openIt(k)}},I(k.icon||'star'),h('div',{},h('span',{},k.title),h('small',{},Object.keys(k.rooms).length+' places'+(k.words?' · type: '+k.words[0]:'')))),ib('pen','Edit pack',()=>{s.close();studio(g,l,i,openIt)}))),
    h('div',{class:'row'},btn('Add with an AI',async()=>{s.close();const{aiHub}=await import('./ai.js'),{source,put:P}=await import('./store.js'),{names}=await import('./names.js');const src=await source(g),nm=await names(g,async()=>await get('meta','story:'+g.id)||src.bytes(g.idx.story[0],g.idx.story[1]));aiHub({title:g.title,list:()=>[...nm].map(([n,v])=>n+' | '+v.n).join('\n'),pack:f=>addPack(g,f),pictures:async(f,onp)=>{const{importPack}=await import('./pack.js');return importPack(f,nm,()=>false,async(n,b)=>{const m=await createImageBitmap(b);await P('ov',[g.id,n],{blob:b,w:m.width,h:m.height});m.close()},false,onp)},done:()=>manage(g,openIt)})},'p','star'),btn('Import pack',async()=>{const f=await pick('');if(!f)return;try{const r=await readPack(f),at=l.findIndex(x=>x.title===r.pack.title);if(at>=0)l[at]=r.pack;else l.push(r.pack);await savePacks(g,l);for(const[id,b]of r.imgs)await put('meta','pkimg:'+g.id+':'+r.pack.title+':'+id,b);toast(r.pack.title+': '+Object.keys(r.pack.rooms).length+' places, '+r.imgs.length+' pictures');s.close();manage(g,openIt)}catch(e){toast(e.message)}},'','ul'),btn('New pack',async()=>{const n=await input('Pack name','');if(!n)return;l.push({title:n,words:[n.toLowerCase()],start:'entrance',vars:{coins:3},show:{coins:'Coins'},rooms:{entrance:{t:'Entrance',d:'Describe the place here.',prompt:'',c:[{l:'Play a game',game:'timing',win:'coins+=2',won:'You win two coins.',lost:'Missed.'},{l:'Go back',exit:1}]}}});await savePacks(g,l);s.close();edit(g,l,l.length-1,openIt)},'','plus')));
}
// Edit a pack by hand: its places, their text and their buttons, without touching JSON.
function studio(g,l,i,openIt){
  const k=JSON.parse(JSON.stringify(l[i]));
  const save=async()=>{try{l[i]=check(JSON.parse(JSON.stringify(k)));await savePacks(g,l);toast('Saved');return true}catch(e){toast(e.message);return false}};
  const F=(lab,v,o={})=>{const e=o.area?h('textarea',{class:'in',style:'min-height:'+(o.h||18)+'vh'}):h('input',{class:'in',autocomplete:'off'});e.value=v??'';if(o.ph)e.placeholder=o.ph;return[h('div',{class:'set',style:'display:block'},h('div',{},lab,o.d?h('small',{},o.d):null),e),e]};
  let list;
  const room=id=>{const r=k.rooms[id];r.c=r.c||[];
    const[tw,ti]=F('Title',r.t),[dw,di]=F('Text',r.d,{area:1,h:20}),[pw,pi]=F('Image prompt',r.prompt,{area:1,h:9,d:'For your image generator'});
    const CL=h('div',{class:'pgl'});
    const line=(c,j)=>{const[lw,li]=F('Button',c.l),[yw,yi]=F('Says',c.say,{area:1,h:8}),[iw,ii]=F('Only if',c.if,{ph:'tickets>0'}),[sw,si]=F('Changes',c.set,{ph:'tickets-=1,prizes+=1'});
      const to=h('select',{class:'in'},h('option',{value:''},'— stays here —'),...Object.keys(k.rooms).map(x=>h('option',{value:x,selected:c.to===x},k.rooms[x].t||x)));
      c._read=()=>{c.l=li.value.trim();c.say=yi.value.trim()||undefined;c.if=ii.value.trim()||undefined;c.set=si.value.trim()||undefined;c.to=to.value||undefined};
      return h('div',{class:'pgc',style:'padding:10px 12px'},h('div',{class:'pgt',style:'padding:0 0 6px'},h('b',{},'Button '+(j+1)),ib('x','Remove',()=>{r.c.splice(r.c.indexOf(c),1);draw()})),lw,h('div',{class:'set',style:'display:block'},h('div',{},'Goes to'),to),yw,iw,sw)};
    const draw=()=>CL.replaceChildren(...r.c.map(line));draw();
    const read=()=>{r.t=ti.value.trim();r.d=di.value;r.prompt=pi.value.trim()||undefined;for(const c of r.c){c._read&&c._read();delete c._read}};
    const s=sheet('Place: '+(r.t||id),tw,dw,pw,h('h2',{},'Buttons'),CL,h('div',{class:'row'},
      btn('Add button',()=>{read();r.c.push({l:'New button',to:id});draw()}),
      btn('Delete place',async()=>{if(await ask('Delete place',r.t||id,'Delete',1)){delete k.rooms[id];if(await save()){s.close();list()}}},'bad'),
      btn('Done',async()=>{read();if(await save()){s.close();list()}},'p')))};
  list=()=>{const[tw,ti]=F('Pack name',k.title);
    const st=h('select',{class:'in'},...Object.keys(k.rooms).map(x=>h('option',{value:x,selected:k.start===x},k.rooms[x].t||x)));
    const grab=()=>{k.title=ti.value.trim()||k.title;k.start=st.value||k.start};
    const s=sheet('Edit '+(k.title||'pack'),tw,h('div',{class:'set',style:'display:block'},h('div',{},'Opens at'),st),
      ...Object.entries(k.rooms).map(([id,r])=>h('button',{class:'li',onclick:()=>{grab();s.close();room(id)}},I(k.icon||'flag'),h('div',{},r.t||id,h('small',{},(r.c||[]).length+' buttons')))),
      h('div',{class:'row'},
        btn('Add place',()=>{grab();const id='r'+Date.now().toString(36);k.rooms[id]={t:'New place',d:'',c:[]};s.close();room(id)}),
        btn('Raw JSON',()=>{grab();s.close();edit(g,l,i,openIt)}),
        btn('Save',async()=>{grab();if(await save()){s.close();openIt(l[i])}},'p')))};
  list()}
function edit(g,l,i,openIt){const t=h('textarea',{class:'in',style:'min-height:46vh;font:13px/1.5 monospace',spellcheck:'false'});t.value=JSON.stringify(l[i],null,1);const s=sheet('Edit pack',h('p',{class:'mut'},'rooms: t title, d text, prompt for your image generator, c choices. Choices: l label, to room, if / need condition, set change, say answer, game timing / memory / cups / sequence / wheel with win, lose, won, lost.'),t,h('div',{class:'row'},btn('Save',async()=>{try{l[i]=check(JSON.parse(t.value));await savePacks(g,l);s.close();openIt(l[i])}catch(e){toast(e.message)}},'p'),btn('Export',async()=>{const{zip}=await import('./zip.js'),k=l[i],fs=[['pack.json',new TextEncoder().encode(t.value)]];for(const r of new Set(imgNames(k))){const b=await get('meta','pkimg:'+g.id+':'+k.title+':'+r);if(b)fs.push(['images/'+r+(b.type==='image/jpeg'?'.jpg':b.type==='image/webp'?'.webp':'.png'),new Uint8Array(await b.arrayBuffer())])}saveOut(k.title.replace(/[^\w .-]/g,'')+'.zip',[await zip(fs)])},'','dl'),btn('Delete',async()=>{if(await ask('Delete pack',l[i].title+'?','Delete',true)){l.splice(i,1);await savePacks(g,l);s.close()}},'bad','del')))}
