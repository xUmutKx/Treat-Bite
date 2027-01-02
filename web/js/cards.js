// The game's text option lists ("Clumsy ... (never)") as picture cards, using the option pictures the game carries.
const S={never:['never','Never'],'not now':['not_now','Not now'],'not this time':['not_this_time','Not this time'],'not chosen':['not_this_time','Not chosen'],'yes this time':['this_time','This time'],'this time':['this_time','This time'],chosen:['this_time','Chosen'],always:['always','Always']};
const flat=s=>s.toLowerCase().replace(/[^a-z0-9]/g,''),ALIAS=[[/bag gets hungry/i,'baghunger'],[/male-to-female/i,'tg'],[/gender preference/i,'npcgender1']];
let src=null,idx=null;
function index(nm){if(src===nm)return idx;src=nm;idx={base:new Map(),st:new Map()};for(const[n,v]of nm){const m=/^(.+?)_(not_this_time|not_now|this_time|never|always)$/.exec(v.n);if(m){const k=flat(m[1]);(idx.st.get(k)||idx.st.set(k,{}).get(k))[m[2]]=n}else idx.base.set(flat(v.n),n)}return idx}
export function state(t){const m=/\b(not this time|yes this time|this time|not now|not chosen|chosen|never|always)\b[)\s]*$/i.exec(t);return m?S[m[1].toLowerCase()]:null}
// -> {n: picture number, label: state shown on the card, key} or null
export function card(nm,t){const st=state(t);if(!nm||!nm.size)return st&&{n:0,label:st[1],key:st[0]};const X=index(nm),f=flat(t.split(/ - | \(|:\s/)[0]);let k=(ALIAS.find(a=>a[0].test(t))||[])[1];
  if(!k)for(const b of X.st.keys())if(b.length>4&&f.startsWith(b)&&b.length>(k||'').length)k=b;
  const s=k&&X.st.get(k);const n=s?(st&&(s[st[0]]||(/^not/.test(st[0])?s.not_now||s.not_this_time:0)))||s.this_time||s.never||Object.values(s)[0]:0;
  return n||st?{n:n||0,label:st?.[1]||'',key:st?.[0]||''}:null}
// the wide picture that belongs to an option, if the game has one
export function banner(nm,t){if(!nm||!nm.size)return 0;const X=index(nm),f=flat(t.split(/ - | \(|:\s/)[0]);const k=(ALIAS.find(a=>a[0].test(t))||[])[1];if(k&&X.base.has(k))return X.base.get(k);let b='';for(const q of X.base.keys())if(q.length>3&&f.startsWith(q)&&q.length>b.length)b=q;return b?X.base.get(b):0}
