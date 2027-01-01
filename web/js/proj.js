// Project studio: every file as a path, editor, images, offline Inform 7 compiler.
import {tr,h,I,ib,btn,toast,sheet,ask,input,prog,pick,size,date} from './ui.js';
import {get,put,del,entries,keys,delAll,putMany,uid,saveOut,importBytes,all,removeGame} from './store.js';import {unzip,zip} from './zip.js';import {play} from './play.js';
const enc=new TextEncoder(),dec=new TextDecoder(),TXT=/\.(ni|i7x|i7|inf|h|txt|md|json|xml|html|css|js|neptune|gitignore|plist|blurb|i6t|csv)$|\/\.?[^./]+$/i,IMG=/\.(png|jpe?g|webp|gif)$/i;
export async function newProject(name){
  const p={id:uid(),name,t:Date.now(),n:1},base=name.replace(/[^\p{L}\d ._-]/gu,'')||'Oyun';
  await put('pf',[p.id,base+'.inform/Source/story.ni'],enc.encode(`"${name.replace(/"/g,"'")}" by Me\n\nThe Kitchen is a room. "A small dark kitchen. There is a door to the north."\n\nThe cookie is an edible thing in the Kitchen. The description is "One bite is already missing."\n\nThe Garden is north of the Kitchen. "Cold air. Nobody is here."\n\nEvery turn when the player is in the Garden for the third turn:\n\tsay "Something moves behind the fence."\n`));
  await put('projects',p.id,p);return p;
}
export async function importZip(f,onp){const l=await unzip(f,x=>onp(x*.8));if(!l.length)throw Error('Zip boş');const p={id:uid(),name:f.name.replace(/\.zip$/i,''),t:Date.now(),n:l.length};for(let i=0;i<l.length;i+=60){await putMany('pf',l.slice(i,i+60).map(([n,d])=>[[p.id,n],d]));onp(.8+.2*i/l.length)}await put('projects',p.id,p);return p}
export function projectPage(p,open){
  let dir='',paths=null,app;const touch=async()=>{p.t=Date.now();p.n=paths.length;await put('projects',p.id,p)};
  const load=async()=>paths=(await keys('pf',p.id)).map(k=>k[1]).sort((a,b)=>a.localeCompare(b,'tr'));
  const page=async a=>{app=a;if(!paths){await load();while(true){const s=kids();if(s.files.length||s.dirs.length!==1)break;dir=s.dirs[0][0]}}draw()};
  const kids=()=>{const d=new Map(),f=[];for(const x of paths)if(x.startsWith(dir)){const r=x.slice(dir.length),i=r.indexOf('/');if(i<0){if(r)f.push(x)}else{const k=dir+r.slice(0,i+1);d.set(k,(d.get(k)||0)+1)}}return{dirs:[...d],files:f}};
  function draw(){
    const b=h('div',{class:'page'}),q=h('input',{class:'in',type:'search',placeholder:'Dosya adı veya içerikte ara','aria-label':'Ara'}),L=h('div');
    app.replaceChildren(h('div',{class:'top'},ib('back','Geri',()=>dir&&dir!==top0?(dir=dir.replace(/[^/]+\/$/,''),draw()):history.back()),h('h1',{},p.name),ib('more','Proje menüsü',menu),btn('Derle',compile,'p','play')),b);
    const show=()=>{L.replaceChildren();const k=kids();if(dir)L.append(h('button',{class:'li',onclick:()=>{dir=dir.replace(/[^/]+\/$/,'');draw()}},I('back'),h('div',{},'Üst klasör')));for(const[d,n]of k.dirs)L.append(h('button',{class:'li',onclick:()=>{dir=d;draw()}},I('dir'),h('div',{},d.slice(dir.length,-1),h('small',{},n+' dosya'))));for(const f of k.files)L.append(row(f))};
    let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>q.value.trim().length>1?find(q.value.trim(),L):show(),300)};
    b.append(h('div',{class:'path'},'/'+dir),q,h('div',{class:'row',style:'margin:10px 0'},btn('Yeni dosya',mk,'','plus'),btn('Dosya ekle',up,'','ul'),btn('Görsel ekle',fig,'','img')),L);show();
  }
  const top0='';
  const row=(f,sub)=>h('button',{class:'li',onclick:()=>view(f)},I(IMG.test(f)?'img':TXT.test(f)?'text':'file'),h('div',{},sub?f:f.slice(dir.length),sub&&h('small',{},sub)));
  let findT=0;async function find(q,L){const my=++findT;q=q.toLowerCase();L.replaceChildren(h('p',{class:'mut'},'Aranıyor…'));const hit=paths.filter(x=>x.toLowerCase().includes(q)),out=hit.slice(0,60).map(f=>row(f,'ad eşleşti'));let n=0;
    for(const f of paths){if(!TXT.test(f)||n>=100)continue;const s=dec.decode(await get('pf',[p.id,f]));if(my!==findT)return;const i=s.toLowerCase().indexOf(q);if(i>=0){n++;const ln=s.slice(0,i).split('\n').length;out.push(h('button',{class:'li',onclick:()=>view(f,i)},I('text'),h('div',{},f.split('/').pop()+' : '+ln,h('small',{},'…'+s.slice(Math.max(0,i-40),i+80).replace(/\s+/g,' ')+'…'))))}}L.replaceChildren(...(out.length?out:[h('p',{class:'mut'},'Sonuç yok.')]))}
  async function view(f,at){
    const d=await get('pf',[p.id,f]);const acts=s=>[btn('Dışa aktar',()=>saveOut(f.split('/').pop(),[d]),'','dl'),btn('Taşı veya adlandır',async()=>{s().close();const v=await input('Yeni yol',f);if(v&&v!==f){await put('pf',[p.id,v.replace(/^\/+/,'')],d);await del('pf',[p.id,f]);await load();draw()}}),btn('Sil',async()=>{s().close();if(await ask('Dosyayı sil','/'+f,'Sil',true)){await del('pf',[p.id,f]);await load();await touch();draw()}},'bad','del')];
    if(!TXT.test(f)||IMG.test(f)){const u=URL.createObjectURL(new Blob([d]));const s=sheet(f.split('/').pop(),IMG.test(f)&&h('img',{class:'big',src:u,alt:''}),h('div',{class:'path'},'/'+f),h('p',{class:'mut'},size(d.length)),h('div',{class:'row'},btn('Değiştir',async()=>{const x=await pick(IMG.test(f)?'image/*':'');if(x){await put('pf',[p.id,f],new Uint8Array(await x.arrayBuffer()));s.close();toast('Değişti')}},'p','ul'),...acts(()=>s)));return}
    const ed=a2=>{const t=h('textarea',{class:'edta',spellcheck:'false',autocapitalize:'off','aria-label':f});t.value=dec.decode(d);let tm,dirty=false;const st=h('span',{class:'ms'},'kayıtlı'),save=async()=>{clearTimeout(tm);if(!dirty)return;dirty=false;await put('pf',[p.id,f],enc.encode(t.value));await touch();st.textContent=tr('kayıtlı')};t.oninput=()=>{dirty=true;st.textContent='…';clearTimeout(tm);tm=setTimeout(save,500)};
      t.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();t.setRangeText('\t',t.selectionStart,t.selectionEnd,'end');t.oninput()}};ed.leave=save;
      a2.replaceChildren(h('div',{class:'top'},ib('back','Geri',()=>history.back()),h('h1',{style:'font-size:16px'},f.split('/').pop()),st,ib('more','Dosya menüsü',()=>{const s=sheet(f.split('/').pop(),h('div',{class:'path'},'/'+f),h('div',{class:'row'},...acts(()=>s)))}),btn('Derle',async()=>{await save();compile()},'p','play')),t);
      if(at!==undefined)setTimeout(()=>{t.focus();t.setSelectionRange(at,at);t.scrollTop=Math.max(0,t.value.slice(0,at).split('\n').length*21.7-160)},60)};
    open(ed);
  }
  async function mk(){const v=await input('Dosya yolu',dir,'klasor/dosya.i7x');if(!v||v.endsWith('/'))return;const f=v.replace(/^\/+/,'');if(paths.includes(f))return toast('Bu adda dosya var');const m=/([^/]+)\/([^/]+)\.i7x$/.exec(f);await put('pf',[p.id,f],enc.encode(m?`${m[2]} by ${m[1]} begins here.\n\n\n\n${m[2]} ends here.\n`:''));await load();await touch();view(f);draw()}
  async function up(){const l=await pick('',true);if(!l||!l.length)return;for(const x of l)await put('pf',[p.id,dir+x.name],new Uint8Array(await x.arrayBuffer()));await load();await touch();draw();toast(l.length+' dosya eklendi')}
  const main=()=>paths.find(x=>/\.inform\/Source\/story\.ni$/.test(x))||paths.find(x=>/story\.ni$/.test(x));
  async function fig(){ // copies to Materials/Figures and declares the figure in the source
    const m=main();if(!m)return toast('Projede story.ni yok');const l=await pick('image/png,image/jpeg',true);if(!l||!l.length)return;const mat=m.replace(/\.inform\/Source\/story\.ni$/,'.materials/').replace(/Source\/story\.ni$|story\.ni$/,'materials/');let s=dec.decode(await get('pf',[p.id,m])),names=[];
    for(const x of l){const n=x.name.replace(/[^\w.-]/g,'_');await put('pf',[p.id,mat+'Figures/'+n],new Uint8Array(await x.arrayBuffer()));const id=n.replace(/\.\w+$/,'').replace(/[_.-]+/g,' ').trim();if(!s.includes(`the file "${n}"`)){s+=`\nFigure of ${id} is the file "${n}".\n`;names.push(id)}}
    await put('pf',[p.id,m],enc.encode(s));await load();await touch();draw();toast('Eklendi. Göstermek için: display Figure of '+(names[0]||'…')+'.')}
  function menu(){const s=sheet(p.name,...[['dl','Zip olarak dışa aktar',async()=>{const g=prog('Zip hazırlanıyor');try{await saveOut(p.name.replace(/[^\p{L}\d ._-]/gu,'')+'.zip',[await zip(await entries('pf',p.id),x=>g.set(x))])}catch(e){toast(e.message)}finally{g.close()}}],['text','Projeyi yeniden adlandır',async()=>{const v=await input('Proje adı',p.name);if(v){p.name=v;await touch();draw()}}],['del','Projeyi sil',async()=>{if(await ask('Projeyi sil',p.name+' ve bütün dosyaları silinir.','Sil',true)){await delAll('pf',p.id);await del('projects',p.id);history.back()}}]].map(([i,t,f])=>h('button',{class:'li',onclick:()=>{s.close();f()}},I(i),h('div',{},t))))}
  async function compile(){
    await load();const m=main();if(!m)return toast('Projede story.ni yok');const P=prog('Derleniyor');P.set(.02,'Dosyalar hazırlanıyor…');
    const files={},inf=m.replace(/Source\/story\.ni$|story\.ni$/,''),mat=inf.replace(/\.inform\/$/,'.materials/');
    for(const f of paths){let t=null;const x=/Extensions\/([^/]+\/[^/]+\.i7x)$/.exec(f);if(f===m)t='/p/Game.inform/Source/story.ni';else if(x)t='/p/Game.materials/Extensions/'+x[1];else if(mat!==inf&&f.startsWith(mat))t='/p/Game.materials/'+f.slice(mat.length);else if(f.startsWith(inf)&&!/\/(Build|Index)\//.test(f))t='/p/Game.inform/'+f.slice(inf.length);if(t)files[t]=await get('pf',[p.id,f])}
    const w=new Worker(new URL('./build.js',import.meta.url),{type:'module'});let k=.05;
    const r=await new Promise(ok=>{w.onmessage=e=>{if(e.data.t==='say'){const z=/%(\d+)/.exec(e.data.s);k=z?.1+.7*z[1]/100:Math.min(.95,k+.06);P.set(k,e.data.s)}else ok(e.data)};w.onerror=e=>ok({t:'err',msg:e.message||'Derleyici açılamadı',log:[]});w.postMessage({files})});w.terminate();P.close();
    if(r.t==='err')return fail(r);
    const old=(await all('games')).find(g=>g.proj===p.id);let fs=[];if(old){fs=await entries('files',old.id);await removeGame(old)}
    try{const g=await importBytes(p.name+r.ext,r.out,{proj:p.id});if(g.title==='Untitled'||!g.title)g.title=p.name;if(fs.length)await putMany('files',fs.filter(([n])=>!n.endsWith('.glksave')).map(([n,d])=>[[g.id,n],d]));toast('Derlendi: '+size(r.out.length));play(g)}catch(e){toast(e.message)}
  }
  function fail(r){const t=r.log.join('\n'),pr=t.split(/\n(?=\s*>-->)/).filter(x=>/>-->/.test(x)).map(x=>x.replace(/\n\+\+[\s\S]*$/,'').replace(/^\s*>-->\s*/,'').replace(/\s*\n\s*/g,' '));
    const miss=/redacted|cannot find|can't find|couldn't find|don't seem to have|not installed|no such extension/i.test(t);
    sheet('Derlenemedi',h('p',{},r.msg),miss&&h('p',{class:'mut'},'Bazı eklenti dosyaları projede yok. Kaynağın herkese açık sürümünden çıkarılmış olabilir.'),h('div',{class:'log'},(pr.length?pr.slice(0,25).join('\n\n'):t.slice(-4000))||'Günlük boş'),h('div',{class:'row'},btn('Günlüğü kaydet',()=>saveOut('derleme gunlugu.txt',[enc.encode(t)]),'','dl')))}
  return page;
}
