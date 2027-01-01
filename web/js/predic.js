// What each extra-credit scenario ("predicament") asks of you, with the picture from the player's own game file.
import {h,sheet,btn,toast} from './ui.js';import {cfg} from './store.js';
// id | T: two people | words from the game's opening text | figure name | English | Turkish
const P=`simple-sneak||EARN THIS TROPHY, YOU MUST SIMPLY|simple sneak|Get home from the small starting room in the outfit chosen for you. No extra task.|Başlangıç odasından, sana seçilen kıyafetle eve dön. Ek görev yok.
vibe-photo|||vibe pose|Choose: pose for a photo to earn decent clothes, or go home as you are.|Seç: düzgün kıyafet için fotoğrafa poz ver ya da olduğun gibi eve git.
triple-dildo|||triple dildo|A race against a timer: get home as fast as you can, still unseen.|Süreye karşı yarış: görünmeden olabildiğince hızlı eve git.
painted-cutoffs|||painted cutoffs predicament|Choose between looking more revealing and being distracted by your outfit, then get home.|Daha açık görünmekle kıyafetinin seni zorlaması arasında seç, sonra eve git.
serving-tray|||serving tray|Serve cupcakes, either in a revealing outfit or with a tray that distracts you, then get home.|Kek servisi yap: ya açık kıyafetle ya da seni zorlayan tepsiyle. Sonra eve git.
maths-sex||MATHEMATICS-THEMED|maths predicament 1|You are stuck in a wall. Pick numbers 1 to 5 over several rounds; each number is an instruction that gets carried out.|Duvarda sıkışmışsın. Birkaç turda 1-5 arası sayı seç; her sayı uygulanan bir talimat.
team-enema|T|very small room, with|team enema|Your partner is tied under you. Hold on for five minutes until the door and the bonds open, then get home.|Eşin altında bağlı. Kapı ve bağlar açılana kadar beş dakika dayan, sonra eve git.
team-quiz|T|screens on all sides|quiz predicament|Answer the questions correctly to get both of you free before you lose control, then get home.|Kontrolünü kaybetmeden soruları doğru cevapla, ikiniz de kurtulun, sonra eve git.
smoothie||smoothie|smoothie van opaque|Serve smoothies quickly to get out of the van while drinking as little as possible yourself, then get home.|Kendin az içerek hızlıca smoothie servis et, araçtan çık, sonra eve git.
photo-display||small glass cage|photo display predicament|You are on show in a glass cage in a bar. Get through the event, then go home.|Barda cam kafeste sergileniyorsun. Etkinliği atlat, sonra eve git.
sex-toy|||predicament warehouse|Find two items, one at the angel statue and one in the men's restroom. Drop both in the starting room to get your house key.|İki eşya bul: biri melek heykelinde, biri erkekler tuvaletinde. İkisini başlangıç odasına bırak, ev anahtarını al.
team-face-crotch|T|WHICH OF YOU IS THE BIGGER BABY|face crotch|You both answer one question at the same time. The two answers decide who ends up in which position.|İkiniz aynı anda tek soruyu cevaplıyorsunuz. Cevaplar kimin hangi duruma düşeceğini belirler.
diaper-grope|||diaper grope|Choose whether to keep your hands behind your head on the way home; letting go has a cost.|Eve giderken ellerini başının arkasında tutup tutmamayı seç; bırakmanın bedeli var.
team-football|T||football predicament|Stay near the ball and get it far from your opponent, but do not hold it too long. Then get home.|Topa yakın kal ve rakibinden uzaklaştır, ama uzun süre tutma. Sonra eve git.
water-fountain|||water fountain|Each time someone uses the fountain, decide when to stand up. Waiting costs you, standing exposes you.|Çeşme her kullanıldığında ne zaman kalkacağına karar ver. Beklemek zorlar, kalkmak seni gösterir.
gloryhole|||predicament toilet womens|Serve at least five people in the women's restroom without letting anyone leave early. Then take your key from the men's restroom and go home.|Kadınlar tuvaletinde en az beş kişiyle ilgilen, kimse erken gitmesin. Sonra erkekler tuvaletinden anahtarını alıp eve git.
nun-walk|||nun dress|Get home unseen with everything the instructions ask for, or the locked nun outfit stays on.|Talimatta istenenlerle görünmeden eve var, yoksa kilitli rahibe kıyafeti çıkmaz.
team-snowball|T|fishbowl, half-full|team snowball predicament female|You and your partner start at opposite walls. Move what is in your bowl to the other bowl together.|Eşinle karşılıklı duvarlardasınız. Kendi kâsendekini birlikte diğer kâseye taşıyın.
team-girlfriends|T||both girlfriends|Walk home together with your partner while as few people as possible notice.|Eşinle birlikte, olabildiğince az kişi fark ederken eve yürü.
team-diaper-vibe|T|LAX 5000|team diaper weights predicament|Your partner hangs above you from pulleys. Spread your knees to press the two red buttons and decide how the strain is shared.|Eşin üstünde makarada asılı. Dizlerini açıp iki kırmızı düğmeye bas, yükün nasıl paylaşılacağına karar ver.
team-scissor-lift|T|scissor lift|team scissor lift|You are both stuck on a raised lift and must follow the rules until it comes down.|İkiniz yükseltilmiş platformda mahsursunuz, inene kadar kurallara uyun.
gloryhole-key|||predicament toilet womens|Earn keys in the women's restroom until one opens the bike lock, then go home.|Kadınlar tuvaletinde anahtar kazan, biri bisiklet kilidini açana kadar. Sonra eve git.
team-blowjob-race|T||blowjob race|A race between you and your opponent. Winning shortens your time there; then get home.|Rakibinle yarış. Kazanırsan orada kalma süren kısalır, sonra eve git.
teddy-walk|||giant teddy|Get home unseen while tied to a giant teddy bear that distracts you.|Seni zorlayan dev oyuncak ayıya bağlı hâlde görünmeden eve git.
ddr-diaper||dance mat|ddr diaper|Score points on the dance machine until the counter lets you go, while a crowd gathers.|Kalabalık toplanırken dans makinesinde puan topla, sayaç bitince serbest kalırsın.
train||on rails|train predicament cutscene|You are strapped to a cart on rails. Get through the stops along the track.|Raylı bir arabaya bağlısın. Yol boyunca durakları atlat.
bottle-jog||behind a large statue|bottle jog|Get home in running gear with a heavy bottle attached. Your poster hangs in the men's restroom; going there is a risk you choose.|Ağır bir şişe bağlı, koşu kıyafetiyle eve git. Posterin erkekler tuvaletinde; oraya gitmek senin seçimin.
pong|T|beer pong table|pong predicament table|Beer pong against the other person. Each cup hit has a result for the one who was hit.|Diğer kişiyle beer pong. Vurulan her bardak karşıdakine bir sonuç getirir.
toilets-dildos|||toilets dildos|Open the boxes in the women's restroom within 60 seconds, before the glass turns clear. Then go home.|Cam saydamlaşmadan, 60 saniyede kadınlar tuvaletindeki kutuları aç. Sonra eve git.
snitch|||snitch predicament|Find and catch the golden drone. That unlocks your broomstick and your front door.|Altın dronu bul ve yakala. Süpürgen ve ev kapın öyle açılır.
anal-beads-swimsuit|||anal beads swimsuit|Keep your hands behind your neck to stay covered. Walking on your heels makes the swimsuit worse, so choose how you walk.|Örtülü kalmak için ellerin ensende dursun. Topukta yürümek mayoyu zorlaştırır, yürüyüşünü seç.
joint-fuckhole|T|GIVEN A SERIES OF IDENTICAL CHOICES|joint fuckhole|You both get the same choices at once: kind or cruel. What happens depends on both answers.|İkinize aynı anda aynı seçim sunulur: iyi ya da acımasız. Sonuç iki cevaba bağlı.
diaper-maze|T|giant perspex cube|diaper maze predicament start|Race your rival through a maze on fixed rails.|Sabit raylardaki labirentte rakibinle yarış.
business-briefcase|||business briefcase|Get home while your briefcase drops cards that could expose you. You cannot bend your knees to pick them up without a shock.|Çantan seni ifşa edebilecek kartlar düşürürken eve git. Almak için dizini bükersen çarpılırsın.
balloon-kart||Three water balloons|balloon kart predicament 3 balloons female|Kart battle in an arena: pop the other balloons and protect your own three.|Arenada kart savaşı: rakiplerin balonlarını patlat, kendi üç balonunu koru.
free-use-fuckhole|||free use fuckhole predicament|Wait for the ice to melt to get free, then go home. The key for your wrist bar is in the warehouse to the west, if you want it.|Kurtulmak için buzun erimesini bekle, sonra eve git. İstersen bilek çubuğunun anahtarı batıdaki depoda.
porno|T|PORN CHICKEN||A points contest with the person in the other room. Each round you decide how far to go; the lead gets you out first.|Diğer odadaki kişiyle puan yarışı. Her tur ne kadar ileri gideceğine karar ver; önde olan önce çıkar.
horizontal-pole||horizontal metal bar|horizontal pole|You are tied over a bar between two kinds of machines. Shuffle along it to reach the green buttons at the ends, then go home.|İki tür makine arasında bir çubuğa bağlısın. Uçlardaki yeşil düğmelere ulaş, sonra eve git.
tug-of-war|T|furious tug of war|tug of war clean clean|Tug of war: the loser falls into the pit. Then go home.|Halat çekme: kaybeden çukura düşer. Sonra eve git.
breastfeeding|||breastfeeding predicament hidden|Get home with a fake baby doll. While it is unsettled you get shocked going east; rock it or sit on a bench to calm it.|Oyuncak bebekle eve git. Huzursuzken doğuya gidersen çarpılırsın; salla ya da banka oturup sakinleştir.
team-three-leg|T||three legged race nobody|Three-legged walk home with your partner. It gets harder the further north you go.|Eşinle üç bacaklı yürüyüşle eve git. Kuzeye gittikçe zorlaşır.
team-lake|T|water of a park lake|lake predicament|You are both in the park lake with a beachball. Follow the ball game's rules to get out, then go home.|İkiniz parktaki göldesiniz, elinizde plaj topu. Çıkmak için oyunun kurallarına uy, sonra eve git.
incontinence-awareness||INCONTINENCE AWARENESS|incontinence awareness predicament|Collect as many donations as you can before you enter the other restroom for your key. The total decides punishment or reward.|Anahtar için diğer tuvalete girmeden olabildiğince bağış topla. Toplam, ceza mı ödül mü alacağını belirler.
flag-wave|||flag wave predicament|Get home with a flag. Standing makes it harder, crawling draws attention.|Bayrakla eve git. Ayakta durmak zorlaştırır, emeklemek dikkat çeker.
segway|||segway predicament|Get home on a segway that is hard to turn around.|Geri dönmesi zor bir segway üstünde eve git.
chores|||predicament home|Help at least three strangers before you are released, then go home.|Serbest kalmak için en az üç yabancıya yardım et, sonra eve git.`.split('\n').map(l=>{const[id,t,sig,pic,en,tr]=l.split('|');return{id,t:!!t,sig,pic,en,tr}});
export const NAMES='Tiana Minnie Stacey Bree Pebbles Winnie Nell Abbi Katya Darla Hiroko Rain Ferrari Jennifer Lottie Rachel Emily Belinda Lucy Rosie Holly Jill Laci Misty Candy Hailey Anya Christi Calamity'.split(' ');
const nice=s=>s.replace(/^team-/,'').replace(/-/g,' ').replace(/^\w/,c=>c.toUpperCase()),norm=s=>String(s).toLowerCase().replace(/\.\w+$/,'').replace(/[-_ ]+/g,' ');
const hit=(x,q)=>{const w=norm(q).trim().split(' ').filter(Boolean),t=norm(x.id+' '+x.en+' '+x.tr+(x.t?' 2 two iki people kişi':' solo tek'));return w.every(a=>t.includes(a))};
// pictures load only when they scroll into view
function pics(p){const N=[...(p.nm||[])].map(([n,v])=>[n,norm(v?.n??v)]).sort((a,b)=>a[1].length-b[1].length),io=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting||e.target._d)return;const im=e.target;im._d=1;const u=await p.url(im._n).catch(()=>null);if(u)im.src=u}));
  return{io,img(x,c){const n=x.pic&&N.find(a=>a[1].includes(x.pic));if(!n)return null;const im=h('img',{class:c,alt:nice(x.id)});im._n=n[0];io.observe(im);return im}}}
// the game's own commands for it; the game decides whether they are allowed
function start(p,x){if(p.inp.disabled)return toast('The game is not ready for a command yet.');
  if(x.t){p.inp.value='joint predicament with ';p.inp.focus();return toast(cfg.lang==='tr'?'Kiminle? Adını yazıp gönder.':'With whom? Type the name and send.')}
  const n=x.id+'-predicament';p.submit('purloin '+n);let k=0;const t=setInterval(()=>{if(++k>40||!p.inp.isConnected)return clearInterval(t);if(!p.inp.disabled){clearInterval(t);if(/not a debugger|\$\d+ level|can.t see any such|not a verb|didn.t understand/i.test(p.main?.turn?.textContent||''))return toast(cfg.lang==='tr'?'Oyun bu komutu kabul etmedi.':'The game did not accept that command.');p.submit('execute '+n)}},400)}
const PROMPT=`Upscale the attached game picture to 4x its size.
- Keep the picture exactly as it is: same people, poses, clothes, objects, framing and proportions. Add nothing, remove nothing.
- Everyone shown is an adult; keep them looking like adults.
- Clean up compression noise and jagged edges. Keep outlines sharp and the original drawing style.
- Dark areas: bring out the detail that is already there (walls, folds, chains, edges) by lifting the shadows a little. Keep the black background pure black, without haze, banding or grain.
- Keep the colours and the light direction. Keep transparent areas transparent.
- Keep the same aspect ratio. No text, border or watermark.
Return one PNG.`;
function ai(){const a=h('textarea',{class:'in',style:'min-height:40vh;font:13px/1.5 monospace'});a.value=PROMPT;const T=cfg.lang==='tr';sheet(T?'Resim büyütme promptu':'Upscale prompt',h('p',{class:'mut'},T?'Resimle birlikte bir görsel AI’ye ver. Sonucu oyunun resim düzenleyicisinden geri koyabilirsin.':'Give it to an image AI together with the picture. Put the result back in the game’s picture editor.'),a,h('div',{class:'row'},btn(T?'Kopyala':'Copy',async()=>{try{await navigator.clipboard.writeText(a.value)}catch{a.select();document.execCommand('copy')}toast(T?'Kopyalandı':'Copied')},'p')))}
// "/pre …": small picture tiles over the command box
let tiles=null;
export function quick(p,q){if(!tiles||tiles.p!==p||tiles.nm!==p.nm){tiles?.io.disconnect();tiles={p,nm:p.nm,...pics(p),m:new Map()}}
  return P.filter(x=>hit(x,q)).map(x=>{let b=tiles.m.get(x.id);if(!b)tiles.m.set(x.id,b=h('button',{type:'button',class:'pgq',onpointerdown:e=>e.preventDefault(),onclick:()=>{p.inp.value='';p.inp.blur();guide(p,nice(x.id))}},tiles.img(x,'')||h('i',{}),h('b',{},nice(x.id)),h('small',{},x.t?(cfg.lang==='tr'?'2 kişi':'2 people'):(cfg.lang==='tr'?'Tek':'Solo'))));return b})}
export function guide(p,q=''){const T=cfg.lang==='tr',text=[...p.log,p.main?.el.innerText||''].join('\n').slice(-60000);let cur=null,at=-1,kind='all';for(const x of P)if(x.sig){const i=text.lastIndexOf(x.sig);if(i>at){at=i;cur=x}}
  const G=pics(p),L=h('div',{class:'pgl'}),inp=h('input',{class:'in',type:'search',value:q,placeholder:T?'Ara':'Search','aria-label':T?'Ara':'Search',autocomplete:'off',oninput:()=>draw()});
  const card=x=>{const im=G.img(x,'pgi');if(im)im.onclick=()=>im.classList.toggle('full');
    return h('div',{class:'pgc'+(x===cur?' on':'')},im,h('div',{class:'pgt'},h('b',{},nice(x.id)),h('small',{},x.t?(T?'2 kişi':'2 people'):(T?'Tek':'Solo')),x===cur&&h('small',{class:'now'},T?'Son girdiğin':'Last entered')),h('p',{},T?x.tr:x.en),h('div',{class:'row pgb'},btn(T?'Gir':'Enter',()=>{s.close();start(p,x)},'p'),im&&btn(T?'AI ile büyüt':'AI upscale',ai)))};
  const K=['all','two','solo'],B=(T?['Hepsi','2 kişi','Tek']:['All','2 people','Solo']).map((l,i)=>btn(l,()=>{kind=K[i];draw()}));
  function draw(){B.forEach((b,i)=>b.classList.toggle('p',K[i]===kind));const l=[cur,...P.filter(x=>x!==cur)].filter(x=>x&&(kind==='all'||x.t===(kind==='two'))&&hit(x,inp.value));L.replaceChildren(...(l.length?l.map(card):[h('p',{class:'mut'},T?'Bulunamadı.':'Nothing found.')]))}
  const s=sheet('Predicaments',inp,h('div',{class:'row'},...B),h('p',{class:'mut'},T?'Gir düğmesi oyunun Debug komutunu gönderir, Debug modu açık olmalı.':'Enter sends the game’s Debug command, so Debug mode has to be on.'),L);draw();s.done.then(()=>G.io.disconnect())}
