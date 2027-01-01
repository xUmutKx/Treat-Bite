// Game page: play, browse/replace every image, edit text, files, export.
import {tr,h,I,ib,btn,toast,sheet,ask,input,prog,pick,size} from './ui.js';
import {get,put,del,entries,delAll,source,removeGame,saveOut,importBytes} from './store.js';import {mime,ext,buildBlorb,imgDims,indexBlorb} from './blorb.js';import {play} from './play.js';
const safe=s=>s.replace(/[^\p{L}\d ._-]/gu,'').trim()||'oyun';
export function gamePage(g){
  let tab='img',sw=null,swid=0,pend=new Map(),io;const C={ov:null,texts:null,story:null};
  const call=(m,tr)=>new Promise((ok,no)=>{const id=++swid;pend.set(id,d=>d.err?no(Error(d.err)):ok(d));sw.postMessage({...m,id},tr||[])});
  const load=async()=>{C.ov??=new Map(await entries('ov',g.id));C.texts??=(await get('meta','txt:'+g.id))||new Map();C.story??=(await get('meta','story:'+g.id))||false;C.src??=await source(g)};
  const story=async()=>C.story||await C.src.bytes(g.idx.story[0],g.idx.story[1]);
  const strings=async()=>{if(sw)return;sw=new Worker(new URL('./strings.js',import.meta.url));sw.onmessage=e=>{const f=pend.get(e.data.id);pend.delete(e.data.id);f?.(e.data)};C.n=(await call({t:'load',story:(await story()).slice()})).n};
  const page=(app)=>{
    const body=h('div',{class:'page'});const T=[['img','Görseller'],['txt','Metinler'],['res','Dosyalar'],['tool','Araçlar']];
    const tabs=h('div',{class:'tabs',role:'tablist'},...T.map(([k,l])=>h('button',{role:'tab','aria-selected':String(k===tab),class:k===tab?'on':'',onclick:()=>{tab=k;page(app)}},l)));
    app.replaceChildren(h('div',{class:'top'},ib('back','Geri',()=>history.back()),h('h1',{},g.title),btn('Oyna',()=>play(g),'p','play')),tabs,body);io?.disconnect();
    load().then(()=>({img,txt,res,tool})[tab](body,()=>page(app))).catch(e=>{console.error(e);body.append(h('p',{class:'mut'},e.message))});
  };
  page.leave=()=>{sw?.terminate();sw=null;io?.disconnect()};
  // ---- images
  const pics=()=>{const m=new Map(g.idx.res.filter(r=>r[0]==='Pict').map(r=>[r[1],r]));for(const n of C.ov.keys())if(!m.has(n))m.set(n,null);return[...m].sort((a,b)=>a[0]-b[0])};
  const blob=async n=>{const o=C.ov.get(n);if(o)return o.blob;const e=g.idx.res.find(r=>r[0]==='Pict'&&r[1]===n);return e&&C.src.blob(e[3],e[4],mime(e[2]))};
  async function img(b,re){
    const q=h('input',{class:'in',type:'search',inputmode:'numeric',placeholder:'Görsel numarası','aria-label':'Görsel numarası',style:'flex:1;width:auto'}),f=h('select',{class:'in','aria-label':'Süzgeç',style:'width:auto'},...[['','Hepsi'],['c','Değişenler'],['b','Büyükten küçüğe']].map(([v,l])=>h('option',{value:v},l))),info=h('p',{class:'mut'}),grid=h('div',{class:'grid'}),end=h('div',{style:'height:40px'});
    b.append(h('div',{class:'row',style:'flex-wrap:nowrap'},q,f),h('div',{class:'row',style:'margin-top:8px'},btn('Yeni görsel ekle',()=>add(re),'','plus'),btn('Toplu değiştir',()=>bulk(re),'','ul')),info,grid,end);let list=[],at=0;const urls=[];
    const more=()=>{for(const[n,e]of list.slice(at,at+48)){const im=h('img',{alt:'',loading:'lazy',decoding:'async'}),c=h('button',{class:'th'+(C.ov.has(n)?' ch':''),'aria-label':'Görsel '+n,onclick:()=>one(n,e,re)},im,h('i',{},String(n)));im._n=n;vis.observe(im);grid.append(c)}at+=48};
    const vis=io=new IntersectionObserver(es=>{for(const x of es){const im=x.target;if(x.isIntersecting&&!im._u){im._u=1;blob(im._n).then(z=>z&&createImageBitmap(z,{resizeWidth:220,resizeQuality:'medium'}).then(bm=>{const cv=h('canvas',{width:bm.width,height:bm.height});cv.getContext('2d').drawImage(bm,0,0);bm.close();cv.toBlob(y=>{im.src=URL.createObjectURL(y);im.onload=()=>URL.revokeObjectURL(im.src)},'image/webp',.8)})).catch(()=>{})}}},{root:b,rootMargin:'300px'});
    const endO=new IntersectionObserver(e=>{if(e[0].isIntersecting&&at<list.length)more()},{root:b,rootMargin:'600px'});endO.observe(end);
    const fb=h('div',{class:'fastbar','aria-hidden':'true'},h('i'),h('b'));b.append(fb);let base=0;const pos=()=>{if(!b.isConnected)return;const r=b.getBoundingClientRect();fb.style.top=r.top+4+'px';fb.style.height=r.height-8+'px';const first=[...grid.children].find(x=>x.getBoundingClientRect().bottom>r.top),n=first?base+[...grid.children].indexOf(first):0;if(!fb.classList.contains('on'))fb.firstChild.style.top=(r.height-60)*(n/Math.max(1,list.length))+'px';fb.hidden=list.length<60};b.addEventListener('scroll',pos,{passive:true});
    const jump=y=>{const r=fb.getBoundingClientRect(),f=Math.max(0,Math.min(1,(y-r.top-26)/(r.height-52))),n=Math.min(list.length-1,Math.floor(f*list.length));fb.firstChild.style.top=f*(r.height-52)+'px';fb.lastChild.style.top=f*(r.height-52)+12+'px';fb.lastChild.textContent='#'+(list[n]?.[0]??'');return n};let to=0;fb.onpointerdown=e=>{fb.setPointerCapture(e.pointerId);fb.classList.add('on');to=jump(e.clientY);e.preventDefault()};fb.onpointermove=e=>{if(fb.classList.contains('on'))to=jump(e.clientY)};fb.onpointerup=()=>{fb.classList.remove('on');base=Math.max(0,to-to%3);at=base;grid.replaceChildren();more();b.scrollTop=base?grid.offsetTop-b.offsetTop-60:0};
    const draw=()=>{base=0;requestAnimationFrame(pos);list=pics().filter(([n])=>(!q.value||String(n).includes(q.value))&&(f.value!=='c'||C.ov.has(n)));if(f.value==='b')list.sort((x,y)=>(y[1]?.[4]||0)-(x[1]?.[4]||0));info.textContent=tr(list.length+' görsel · '+C.ov.size+' değişiklik');grid.replaceChildren();at=0;more()};q.oninput=f.onchange=draw;draw();
  }
  const setImg=async(n,file)=>{
    let B=file instanceof Blob?file:new Blob([file]);const bm=await createImageBitmap(B).catch(()=>{throw Error('Bu dosya görsel olarak açılamadı')});const w=bm.width,hh=bm.height;
    if(!/image\/(png|jpeg)/.test(B.type)){const c=h('canvas',{width:w,height:hh});c.getContext('2d').drawImage(bm,0,0);B=await new Promise(r=>c.toBlob(r,'image/png'))}bm.close();
    const o={blob:B,w,h:hh};await put('ov',[g.id,n],o);C.ov.set(n,o)};
  async function one(n,e,re){
    const B=await blob(n);if(!B)return;const u=URL.createObjectURL(B),im=h('img',{class:'big',src:u,alt:'Görsel '+n}),d=h('p',{class:'mut'},size(B.size));im.onload=()=>{d.textContent=`${im.naturalWidth} × ${im.naturalHeight} · ${size(B.size)} · ${B.type.replace('image/','').toUpperCase()}${C.ov.has(n)?' · '+tr('Değişti').toLowerCase():''}`};
    const s=sheet('Görsel '+n,im,d,h('div',{class:'path'},'/gorseller/'+n+(B.type==='image/jpeg'?'.jpg':'.png')),h('div',{class:'row'},
      btn('Değiştir',async()=>{const f=await pick('image/*');if(!f)return;try{const old=e&&!C.ov.has(n)?[im.naturalWidth,im.naturalHeight]:null;let F=f;if(old){const bm=await createImageBitmap(f);if(bm.width!==old[0]||bm.height!==old[1]){if(await ask('Boyut farklı',`Oyundaki görsel ${old.join(' × ')}, seninki ${bm.width} × ${bm.height}. Aynı ölçüye sığdırılırsa ekran düzeni bozulmaz.`,'Ölçüye sığdır')){const c=h('canvas',{width:old[0],height:old[1]}),k=Math.min(old[0]/bm.width,old[1]/bm.height),w=bm.width*k,hh=bm.height*k;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bm,(old[0]-w)/2,(old[1]-hh)/2,w,hh);F=await new Promise(r=>c.toBlob(r,'image/png'))}}bm.close()}await setImg(n,F);s.close();toast('Görsel '+n+' değişti, oyunda hemen görünür');re()}catch(x){toast(x.message)}},'p','ul'),
      btn('Kaydet',()=>saveOut('gorsel-'+n+(B.type==='image/jpeg'?'.jpg':'.png'),[B]).catch(x=>toast(x.message)),'','dl'),C.ov.has(n)&&btn(e?'Özgüne dön':'Sil',async()=>{await del('ov',[g.id,n]);C.ov.delete(n);s.close();re()},'bad')));s.done.then(()=>URL.revokeObjectURL(u));
  }
  async function add(re){const f=await pick('image/*',true);if(!f||!f.length)return;let n=Math.max(0,...pics().map(x=>x[0]));const first=n+1;try{for(const x of f)await setImg(++n,x);toast(f.length>1?`Görseller ${first}–${n} numarayla eklendi`:`Görsel ${n} numarayla eklendi`);re()}catch(x){toast(x.message)}}
  async function bulk(re){if(!await ask('Toplu değiştir','Dosya adlarında görsel numarası olmalı: 12.png, gorsel-345.jpg gibi. Zip de olur.','Dosyaları seç'))return;let f=await pick('',true);if(!f)return;if(f.length===1&&/\.zip$/i.test(f[0].name)){try{const{unzip}=await import('./zip.js');f=(await unzip(f[0])).filter(([n])=>/\.(png|jpe?g|webp)$/i.test(n)).map(([n,d])=>new File([d],n.split('/').pop(),{type:/png$/i.test(n)?'image/png':/webp$/i.test(n)?'image/webp':'image/jpeg'}))}catch(e){return toast(e.message)}}let k=0,miss=0;const has=new Set(pics().map(x=>x[0]));for(const x of f){const m=/(\d+)(?!.*\d)/.exec(x.name.replace(/\.\w+$/,''));if(m&&has.has(+m[1])){await setImg(+m[1],x).then(()=>k++,()=>miss++)}else miss++}toast(k+' görsel değişti'+(miss?', '+miss+' dosya eşleşmedi':''));re()}
  // ---- text
  async function txt(b){
    const q=h('input',{class:'in',type:'search',placeholder:'Oyun metninde ara','aria-label':'Ara'}),only=h('input',{type:'checkbox',style:'width:20px;height:20px;accent-color:#fff'}),info=h('p',{class:'mut'},'Metinler çözülüyor…'),L=h('div'),mo=btn('Daha fazla',()=>draw(false));b.append(q,h('label',{class:'row',style:'margin-top:10px;min-height:40px'},only,'Yalnız değiştirdiklerim'),info,L,mo);mo.hidden=true;
    await strings();let from=0,tick=0;
    const draw=async reset=>{if(reset){from=0;L.replaceChildren()}const my=++tick,r=await call({t:'find',q:q.value,from,n:50,only:only.checked?[...C.texts.keys()]:null,texts:C.texts});if(my!==tick)return;from+=r.out.length;info.textContent=tr(`${r.total.toLocaleString()} metin parçası · ${C.texts.size} değişiklik`);mo.hidden=from>=r.total;
      for(const[a,s]of r.out){const el=h('button',{class:'li'+(C.texts.has(a)?' ch':''),onclick:()=>edit(a,s,()=>{const v=C.texts.get(a);el.classList.toggle('ch',v!==undefined);el.firstChild.firstChild.textContent=cut(v??s);info.textContent=tr(`${r.total.toLocaleString()} metin parçası · ${C.texts.size} değişiklik`)})},h('div',{},h('span',{},cut(C.texts.get(a)??s)),h('small',{class:'path',style:'margin:2px 0 0'},'0x'+a.toString(16))));L.append(el)}};
    const cut=s=>s.length>260?s.slice(0,260)+'…':s;let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>draw(true),220)};only.onchange=()=>draw(true);await draw(true);
  }
  function edit(a,orig,cb){const t=h('textarea',{class:'in',style:'min-height:200px'});t.value=C.texts.get(a)??orig;const saveT=()=>put('meta','txt:'+g.id,C.texts);const s=sheet('Metni düzenle',h('p',{class:'mut'},'İstediğin kadar uzatabilirsin. Değişken kısımlar (isim, renk) ayrı parçalardır.'),t,h('div',{class:'row'},btn('Kaydet',async()=>{if(t.value===orig)C.texts.delete(a);else C.texts.set(a,t.value);await saveT();cb();s.close();toast('Kaydedildi. Oyunu yeniden açınca görünür')},'p'),btn('Özgüne dön',async()=>{C.texts.delete(a);await saveT();cb();s.close()}),btn('Vazgeç',()=>s.close())))}
  // ---- every resource as a path
  async function res(b,re){
    const q=h('input',{class:'in',type:'search',placeholder:'Yol veya numara ara','aria-label':'Ara'}),L=h('div'),mo=btn('Daha fazla',()=>more());let list,at;
    const rows=[['hikaye.ulx',g.idx.story[1],async()=>[await story()],'Exec'],...g.idx.res.map(r=>[({Pict:'gorseller/',['Snd ']:'sesler/',Data:'veri/'}[r[0]]||r[0].trim()+'/')+r[1]+ext(r[2]),r[4],async()=>[await C.src.blob(r[3],r[4],mime(r[2]))],r]),...g.idx.other.map(o=>['ust-veri/'+o[0].trim()+(o[0]==='IFmd'?'.xml':'.bin'),o[2],async()=>[await C.src.bytes(o[1],o[2])],null])];
    const more=()=>{for(const[p,l,f,r]of list.slice(at,at+80))L.append(h('button',{class:'li',onclick:()=>{if(r&&r[0]==='Pict')return one(r[1],r,re);const s=sheet(p.split('/').pop(),h('div',{class:'path'},'/'+p),h('p',{class:'mut'},size(l)),r&&r[0]==='Snd '&&h('audio',{controls:true,id:'au'}),h('div',{class:'row'},btn('Kaydet',async()=>saveOut(p.split('/').pop(),await f()).catch(x=>toast(x.message)),'p','dl')));if(r&&r[0]==='Snd ')f().then(([z])=>{s.el.querySelector('audio').src=URL.createObjectURL(z)})}},I(r==='Exec'?'file':r&&r[0]==='Pict'?'img':r&&r[0]==='Snd '?'snd':'file'),h('div',{},p,h('small',{},size(l)))));at+=80;mo.hidden=at>=list.length};
    const draw=()=>{list=rows.filter(r=>r[0].includes(q.value.toLowerCase()));L.replaceChildren();at=0;more()};q.oninput=draw;b.append(h('div',{class:'path'},'/'+g.name),q,L,mo);draw();
  }
  // ---- tools
  async function compose(onp,{slim,opt}={}){
    onp(0,'Metinler işleniyor…');let st=await story(),rest=[];if(C.texts.size){await strings();const r=await call({t:'patch',texts:[...C.texts]});st=r.story;rest=r.rest}
    const list=[],seen=new Set();let i=0,saved=0;const R=g.idx.res;
    for(const r of R){i++;if(slim&&(r[0]==='Pict'||r[0]==='Snd '))continue;let d=null,t=r[2];const o=r[0]==='Pict'&&C.ov.get(r[1]);if(r[0]==='Pict')seen.add(r[1]);if(o){d=o.blob;t=o.blob.type==='image/jpeg'?'JPEG':'PNG '}
      if(opt&&r[0]==='Pict'){const B=d||await C.src.blob(r[3],r[4],mime(t)),z=await shrink(B,t);if(z){saved+=B.size-z.size;d=z;t='JPEG'}if(!(i&7)){onp(i/R.length*.9,`Görsel ${i}/${R.length} · ${size(saved)} azaldı`);await new Promise(r=>setTimeout(r))}}
      list.push([r[0],r[1],t,d||{off:r[3],len:r[4]}])}
    if(!slim)for(const[n,o]of C.ov)if(!seen.has(n))list.push(['Pict',n,o.blob.type==='image/jpeg'?'JPEG':'PNG ',o.blob]);
    const other=g.idx.other.filter(o=>o[0]!=='TBpt'&&!(slim&&o[0]==='Fspc')).map(o=>[o[0],{off:o[1],len:o[2]}]);if(rest.length)other.push(['TBpt',new TextEncoder().encode(JSON.stringify(rest))]);
    return{...buildBlorb(st,list,other),saved};
  }
  async function shrink(B,t){ // lossless for the game: same pixel size, opaque pictures only
    if(B.size<20000)return null;const bm=await createImageBitmap(B).catch(()=>null);if(!bm)return null;const c=new OffscreenCanvas(bm.width,bm.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0);bm.close();
    if(t==='PNG '){const d=new Uint32Array(x.getImageData(0,0,c.width,c.height).data.buffer);for(let i=0;i<d.length;i++)if(d[i]>>>24!==255)return null}
    const z=await c.convertToBlob({type:'image/jpeg',quality:.86});return z.size<B.size*.85?z:null;
  }
  async function tool(b,re){
    const out=async(name,o)=>{const p=prog('Dosya hazırlanıyor');try{const r=await compose((x,m)=>p.set(x,m),o);p.set(.92,'Yazılıyor…');const ok=await saveOut(name,r.parts,C.src,x=>p.set(.92+x*.08,'Yazılıyor…'));if(ok)toast(size(r.size)+' hazır'+(r.saved?' · '+size(r.saved)+' küçüldü':''))}catch(e){console.error(e);toast(e.message)}finally{p.close()}};
    const T=(i,t,d,f,bad)=>h('button',{class:'li',onclick:f},I(i),h('div',{style:bad?'color:var(--bad)':''},t,h('small',{},d)));const N=safe(g.title);
    b.append(...[h('p',{class:'mut'},`${C.ov.size} görsel ve ${C.texts.size} metin değişikliğin var. Oyun dosyan hiç bozulmaz, değişiklikler üstüne eklenir.`),
      T('dl','Değişikliklerle dışa aktar','Yeni bir .gblorb üretir',()=>out(N+'.gblorb')),
      T('tool','Küçülterek dışa aktar','Saydam olmayan görselleri JPEG yapar, ölçüler aynı kalır. Büyük oyunda uzun sürer',()=>out(N+' kucuk.gblorb',{opt:true})),
      T('file','Resimsiz dışa aktar','Yalnız oyunun kodu ve metni kalır. Birine gönderip düzelttirmek için',()=>out(N+' resimsiz.gblorb',{slim:true})),
      T('ul','Hikâye dosyasını değiştir','Düzeltilmiş .ulx veya resimsiz .gblorb seç, resimler bu oyundan gelir',async()=>{const f=await pick('');if(!f)return;try{const x=await indexBlorb(async(o,n)=>new Uint8Array(await f.slice(o,o+n).arrayBuffer()),f.size);const s=new Uint8Array(await f.slice(x.story[0],x.story[0]+x.story[1]).arrayBuffer());const pt=x.other.find(o=>o[0]==='TBpt');
        if(C.texts.size&&!await ask('Metin düzenlemeleri','Metin değişikliklerin eski dosyanın adreslerine bağlı, yeni hikâyede silinir.','Değiştir'))return;C.texts=pt?new Map(JSON.parse(await f.slice(pt[1],pt[1]+pt[2]).text())):new Map();await put('meta','txt:'+g.id,C.texts);await put('meta','story:'+g.id,s);C.story=s;sw?.terminate();sw=null;toast('Hikâye değişti, resimler korundu');re()}catch(e){toast(e.message)}}),
      C.story&&T('undo','Özgün hikâyeye dön','Değiştirdiğin hikâye dosyası kaldırılır',async()=>{await del('meta','story:'+g.id);await del('meta','txt:'+g.id);C.story=false;C.texts=new Map();sw?.terminate();sw=null;re()}),
      T('text','Adını değiştir',g.title,async()=>{const v=await input('Oyunun adı',g.title);if(v){g.title=v;await put('games',g.id,g);re()}}),
      (C.ov.size||C.texts.size)&&T('undo','Tüm değişiklikleri geri al','Özgün görseller ve metinler geri gelir',async()=>{if(await ask('Değişiklikleri geri al','Bütün görsel ve metin düzenlemelerin silinir.','Geri al',true)){await delAll('ov',g.id);await del('meta','txt:'+g.id);C.ov=new Map();C.texts=new Map();re()}},true),
      T('del','Oyunu sil','Kayıtların da silinir',async()=>{if(await ask('Oyunu sil',g.title+' ve bütün kayıtları silinir.','Sil',true)){await removeGame(g);history.back()}},true)].filter(Boolean));
  }
  return page;
}
