import {h,I,ib,btn,toast,sheet,ask,input,prog,pick,size,date,LOGO,closeTop} from './ui.js';
import {TB,cfg,saveCfg,all,get,put,del,entries,keys,delAll,putMany,uid,source,importFile,importNative,adoptNative,removeGame,saveOut,on} from './store.js';
import {tr} from './i18n.js';import {play,playBack} from './play.js';import {gamePage} from './edit.js';import {projectPage,newProject,importZip} from './proj.js';
const app=document.getElementById('app');let tab='games';const stack=[];
export function open(page){stack.push(page);history.pushState({n:stack.length},'');render()}
function render(){const p=stack[stack.length-1];if(p){app.replaceChildren();p(app,render)}else root()}
addEventListener('popstate',()=>{if(playBack())return;if(closeTop()){history.pushState({n:stack.length},'');return}if(stack.length){const p=stack.pop();p.leave?.();render()}});
window.tbBack=()=>{if(document.getElementById('play').hidden&&!stack.length&&!document.getElementById('sheets').childElementCount)return'0';history.back();return'1'};
addEventListener('tb-refresh',()=>render());
const THEMES=[['amoled','AMOLED siyah'],['dark','Koyu gri'],['light','Açık']],ACC=['#ffffff','#8ab4f8','#81c995','#ffb74d','#f28b82','#d7aefb','#78d9ec'];
export function theme(){const r=document.documentElement,lt=cfg.theme==='light';r.dataset.theme=cfg.theme;r.lang=cfg.lang;let a=cfg.accent;if(lt&&a==='#ffffff')a='#000000';r.style.setProperty('--acc',a);const n=parseInt(a.slice(1),16),l=(n>>16)*.3+(n>>8&255)*.59+(n&255)*.11;r.style.setProperty('--on',l>140?'#000':'#fff');document.querySelector('meta[name=theme-color]').content=lt?'#ffffff':cfg.theme==='dark'?'#121212':'#000000';TB?.bars?.(lt)}
const TABS=[['games','Oyunlar','game'],['projects','Projeler','code'],['files','Dosyalar','dir'],['settings','Ayarlar','gear']];
function root(){
  const page=h('div',{class:'page'});app.replaceChildren(h('div',{class:'top'},h('h1',{},TABS.find(t=>t[0]===tab)[1]),tab==='games'&&ib('plus','Oyun ekle',addGame),tab==='projects'&&ib('plus','Proje ekle',addProject)),page,
    h('nav',{class:'nav'},...TABS.map(([k,l,i])=>h('button',{class:tab===k?'on':'','aria-current':tab===k?'page':null,onclick:()=>{tab=k;root()}},h('span',{},I(i)),l))));
  ({games,projects,files,settings})[tab](page).catch(e=>{console.error(e);page.append(h('p',{class:'mut'},e.message))});
}
const covers=new Map();
async function cover(g){if(covers.has(g.id))return covers.get(g.id);const n=g.cover,e=g.idx.res.find(r=>r[0]==='Pict'&&(n===undefined||r[1]===n));if(!e)return null;const s=await source(g);const u=URL.createObjectURL(await s.blob(e[3],e[4],e[2]==='JPEG'?'image/jpeg':'image/png'));covers.set(g.id,u);return u}
async function games(page){
  const l=(await all('games')).sort((a,b)=>(b.last||b.added)-(a.last||a.added));
  if(!l.length){page.append(h('div',{class:'empty'},h('div',{html:LOGO}),h('h2',{},'Oyununu ekle'),h('p',{},'.gblorb veya .ulx dosyanı seç. 1 GB ve üstü dosyalar belleğe yüklenmez, parça parça okunur.'),h('div',{class:'row'},btn('Dosya seç',addGame,'p','ul'))));return}
  const q=h('input',{class:'in sr',type:'search',placeholder:'Search games','aria-label':'Ara',oninput:()=>{const t=q.value.toLowerCase();page.querySelectorAll('.card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(t))}});page.append(q);
  for(const g of l){const cv=h('div',{class:'cv'},I('game'));cover(g).then(u=>{if(u){cv.style.backgroundImage=`url(${u})`;cv.replaceChildren()}}).catch(()=>{});
    page.append(h('div',{class:'card'},h('button',{class:'game',onclick:()=>open(gamePage(g))},cv,h('div',{},h('b',{},g.title),h('small',{},[g.author,size(g.size),g.idx.res.filter(r=>r[0]==='Pict').length+' görsel'].filter(Boolean).join(' · ')))),h('div',{class:'row',style:'margin-top:12px'},btn('Oyna',()=>play(g),'p','play'),btn('Düzenle',()=>open(gamePage(g)),'','tool'))))}
}
async function withProg(t,f){const p=prog(t);try{return await f(x=>p.set(x))}catch(e){console.error(e);toast(e.message||String(e));return null}finally{p.close()}}
async function addGame(){
  let g;
  if(TB){const s=sheet('Oyun ekle',h('p',{class:'mut'},'Kopyalanan oyun uygulamanın gizli klasöründe durur, galeride ve dosya yöneticisinde görünmez.'),h('button',{class:'li',onclick:()=>s.close(1)},I('save'),h('div',{},'Uygulamaya kopyala',h('small',{},'Özgün dosyayı sonra silebilirsin'))),h('button',{class:'li',onclick:()=>s.close(2)},I('file'),h('div',{},'Olduğu yerden oku',h('small',{},'Ek yer kaplamaz, dosyayı taşırsan açılmaz'))));const m=await s.done;if(!m)return;g=await withProg('Oyun ekleniyor',p=>importNative(m===1,p))}
  else{const f=await pick('');if(!f)return;if(/\.zip$/i.test(f.name)){tab='projects';return addZip(f)}g=await withProg('Oyun ekleniyor',p=>importFile(f,p))}
  if(g){toast(g.title+' eklendi');render()}
}
on('opened',async r=>{if(r.ok){const g=await withProg('Oyun ekleniyor',()=>adoptNative(r));if(g){tab='games';stack.length=0;render();toast(g.title+' eklendi')}}else toast(r.msg||'Dosya açılamadı')});
async function projects(page){
  const l=(await all('projects')).sort((a,b)=>b.t-a.t);
  if(!l.length){page.append(h('div',{class:'empty'},h('div',{html:LOGO}),h('h2',{},'Kendi oyununu yap'),h('p',{},'Inform 7 projesini burada yaz, görsel ekle, internetsiz derle ve hemen oyna. Kaynak zip’i de açılır.'),h('div',{class:'row'},btn('Yeni proje',()=>mkProject(),'p','plus'),btn('Zip aç',()=>addZip(),'','ul'))));return}
  const q=h('input',{class:'in sr',type:'search',placeholder:'Search projects','aria-label':'Ara',oninput:()=>{const t=q.value.toLowerCase();page.querySelectorAll('.li').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(t))}});page.append(q);
  for(const p of l)page.append(h('button',{class:'li',onclick:()=>open(projectPage(p,open))},I('code'),h('div',{},p.name,h('small',{},p.n+' dosya · '+date(p.t)))));
}
function addProject(){const s=sheet('Proje ekle',h('button',{class:'li',onclick:()=>{s.close();mkProject()}},I('plus'),h('div',{},'Yeni proje',h('small',{},'Boş bir Inform 7 oyunu'))),h('button',{class:'li',onclick:()=>{s.close();addZip()}},I('ul'),h('div',{},'Zip aç',h('small',{},'GitHub’dan indirdiğin kaynak dahil'))))}
async function mkProject(){const n=await input('Projenin adı','','Yeni Oyun');if(!n)return;const p=await newProject(n);open(projectPage(p,open))}
async function addZip(f){f??=await pick('');if(!f)return;const p=await withProg('Zip açılıyor',x=>importZip(f,x));if(p)open(projectPage(p,open))}
async function files(page){ // every file as a path
  const q=h('input',{class:'in sr',type:'search',placeholder:'Search files','aria-label':'Ara',oninput:()=>{const t=q.value.toLowerCase();page.querySelectorAll('.li').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(t))}});page.append(q);
  const gs=await all('games');page.append(h('p',{class:'mut'},'Kayıtlar ve oyun verileri yalnız bu uygulamanın içinde durur.'));if(!gs.length)page.append(h('p',{class:'mut'},'Henüz oyun yok.'));
  for(const g of gs){const f=await entries('files',g.id),root='/Treat-Bite/'+g.title+'/';page.append(h('div',{class:'path',style:'margin-top:20px;color:#fff'},root));
    page.append(h('button',{class:'li',onclick:()=>open(gamePage(g))},I('file'),h('div',{},g.name,h('small',{},size(g.size)+(g.linked?' · yerinden okunuyor':'')))));
    for(const[n,d]of f)page.append(h('button',{class:'li',onclick:()=>fileSheet(g,n,d)},I('save'),h('div',{},(n.endsWith('.glksave')?'kayitlar/':'veri/')+n,h('small',{},size(d.d.length)+' · '+date(d.t)))));
    page.append(h('div',{class:'row',style:'margin-top:10px'},btn('Kayıt ekle',async()=>{const x=await pick('',true);if(!x||!x.length)return;for(const y of x)await put('files',[g.id,y.name.replace(/\.sav$/i,'.glksave')],{d:new Uint8Array(await y.arrayBuffer()),t:Date.now()});toast(x.length+' dosya eklendi');render()},'','ul'),f.length>1&&btn('Hepsini yedekle',async()=>{const{zip}=await import('./zip.js');await saveOut(g.title.replace(/[^\p{L}\d ._-]/gu,'')+' yedek.zip',[await zip(f.map(([n,d])=>[n,d.d]))])},'','dl')))}
}
function fileSheet(g,n,d){const txt=/\.(txt|glkdata)$/.test(n)&&d.d.length<200000&&!d.d.some(b=>b===0);const s=sheet(n,h('div',{class:'path'},'/Treat-Bite/'+g.title+'/'+n),txt&&h('div',{class:'log'},new TextDecoder().decode(d.d)),h('div',{class:'row'},btn('Dışa aktar',()=>saveOut(n,[d.d]).catch(e=>toast(e.message)),'p','dl'),btn('Yeniden adlandır',async()=>{s.close();const v=await input('Yeni ad',n);if(v&&v!==n){await put('files',[g.id,v],d);await del('files',[g.id,n]);render()}}),btn('Sil',async()=>{s.close();if(await ask('Dosyayı sil',n+' kalıcı olarak silinir.','Sil',true)){await del('files',[g.id,n]);render()}},'bad','del')))}
async function settings(page){
  const sw=(k,t,d,f)=>{const b=h('button',{class:'sw',role:'switch','aria-checked':String(!!cfg[k]),'aria-label':t,onclick:()=>{cfg[k]=!cfg[k];saveCfg();b.setAttribute('aria-checked',String(cfg[k]));f&&f()}});return h('div',{class:'set'},h('div',{},t,h('small',{},d)),b)};
  const sel=(k,t,d,o)=>h('div',{class:'set'},h('div',{},t,h('small',{},d)),h('select',{class:'in','aria-label':t,onchange:e=>{const v=e.target.value;cfg[k]=isNaN(+v)?v:+v;saveCfg()}},...o.map(([v,l])=>h('option',{value:String(v),selected:String(cfg[k])===String(v)},l))));
  const seg=(k,o,f)=>h('div',{class:'seg'},...o.map(([v,l])=>h('button',{class:cfg[k]===v?'on':'',onclick:()=>{cfg[k]=v;saveCfg();f()}},l)));const re=()=>{theme();root()};
  const row=(t,d,c)=>h('div',{class:'set'},h('div',{},t,d&&h('small',{},d)),c);
  page.append(...[row('Dil','',seg('lang',[['en','English'],['tr','Türkçe']],re)),row('Tema','',seg('theme',THEMES,re)),
    row('Vurgu rengi','Düğmeler, seçimler',h('div',{class:'dots'},...ACC.map(c=>h('button',{class:cfg.accent===c?'on':'',style:'background:'+c,'aria-label':c,onclick:()=>{cfg.accent=c;saveCfg();re()}})),h('input',{type:'color',value:cfg.accent,'aria-label':'Vurgu rengi',oninput:e=>{cfg.accent=e.target.value;saveCfg();theme()}}))),
    sel('kbType','Klavye','Uygulamanınki ekranda yüzer, Android’inki kendi klavyendir',[['app','Uygulama klavyesi'],['system','Android klavyem']]),sel('kbLayout','Klavye dili','',[['en','English'],['tr','Türkçe Q']]),
    sel('font','Yazı boyutu','Oyun metni',[11,12,13,14,15,16,17,18,20,22,24].map(x=>[x,String(x)])),sw('serif','Tırnaklı yazı tipi','Kitap gibi okumak için'),sw('colors','Oyunun yazı renkleri','Koyu renkler siyah üstünde okunacak kadar açılır'),sw('black','Black game panels','Dark grey in the game’s own interface becomes pure black'),sw('tr','Türkçe harfleri düzelt','Komuttaki ı, ş, ğ gibi harfler i, s, g olarak gider'),
    sel('cache','Görsel önbelleği','Az RAM’li telefonda düşür',[[64,'64 MB'],[96,'96 MB'],[160,'160 MB'],[256,'256 MB'],[384,'384 MB']]),TB&&sw('secure','Gizli ekran','Ekran görüntüsünü ve son uygulamalardaki önizlemeyi kapatır',()=>TB.secure(cfg.secure))].filter(Boolean));
  const e=await navigator.storage?.estimate?.().catch(()=>null);if(e)page.append(h('p',{class:'mut'},'Kullanılan alan: '+size(e.usage||0)));page.append(h('p',{class:'mut'},'Treat-Bite 2.0'));
}
if(TB&&cfg.secure)TB.secure(true);
if(!TB&&'serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
theme();history.replaceState({n:0},'');root();TB?.ready?.();
