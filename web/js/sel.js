// The game's picture menus. Sideways they are shown whole; upright the same parts are put together again for a tall screen:
// the text card on top, the figure large and standing in front of it, the thin option strips side by side behind her.
import {h} from './ui.js';
const RE=/^(\u0046\u0065\u0074\u0069\u0073\u0068|Handicap|Benefit|random benefits|Gender|Tutorial|Pregnancy \w+) Selection Backdrop( Disabled)?$/i;
const P={title:[.3,0,.4,.055],text:[.034,.139,.385,.345],art:[.42,.139,.19,.345],who:[.61,.056,.347,.85],foot:[.335,.91,.33,.08]};
// makes the black around the figure see-through, starting from the edges, so outlines inside stay
function clear(c){const x=c.getContext('2d',{willReadFrequently:true}),W=c.width,H=c.height;let I;try{I=x.getImageData(0,0,W,H)}catch{return}const d=I.data,seen=new Uint8Array(W*H),st=[];const dark=i=>d[i*4]<16&&d[i*4+1]<16&&d[i*4+2]<18;
  const add=i=>{if(!seen[i]&&dark(i)){seen[i]=1;st.push(i)}};for(let i=0;i<W;i++){add(i)}for(let j=0;j<H;j++){add(j*W);add(j*W+W-1)}
  while(st.length){const i=st.pop(),X=i%W;d[i*4+3]=0;if(X)add(i-1);if(X<W-1)add(i+1);if(i>=W)add(i-W);if(i<W*(H-1))add(i+W)}
  // the card behind her goes too: pink and light pink, entered only from the sides and the card's top edge
  const top=Math.round(H*.0977),end=Math.round(H*.549),s2=new Uint8Array(W*H),pk=i=>{const r=d[i*4],g=d[i*4+1],b=d[i*4+2];return d[i*4+3]&&r>222&&b>198&&g>108&&r-b<50&&b>=g-4&&r>=g-3},ad=i=>{if(!s2[i]&&pk(i)){s2[i]=1;st.push(i)}};
  for(let j=top-2;j<end;j++){for(let k=0;k<3;k++){ad(j*W+k);ad(j*W+W-1-k)}}for(let i=0;i<W;i++){if(d[(top-5)*W*4+i*4+3]===0)for(let j=top-3;j<top+4;j++){if(pk(j*W+i)){ad(j*W+i);break}}}
  while(st.length){const i=st.pop(),X=i%W;if(i<(top-4)*W||i>(end+4)*W)continue;d[i*4+3]=0;if(X)ad(i-1);if(X<W-1)ad(i+1);ad(i-W);ad(i+W)}
  for(const[a,b]of[[top-4,top+4],[end-5,end+6]])for(let i=0;i<W;i++){if(d[(a-1)*W*4+i*4+3]===0&&d[(b+1)*W*4+i*4+3]===0)for(let j=a;j<=b;j++)d[(j*W+i)*4+3]=0}
  x.putImageData(I,0,0)}
export class Sel{
  constructor(p){this.p=p;this.el=h('div',{class:'sel',hidden:true});this.key=''}
  hide(){this.el.hidden=true;this.key='';this.s=null;return false}
  // the game's own window
  show(w,N){const back=w&&w.frame.length&&[...w.frame].reverse().find(o=>o[0]==='i'&&o[4]>=w.x.w*.9&&RE.test(N(o[1])));if(!back)return this.hide();
    const nm=N(back[1]),cols=/^gender/i.test(nm)?3:/^tutorial/i.test(nm)?2:0,at=w.frame.lastIndexOf(back),W=w.x.w,H=w.x.h;
    const T=cols?[]:[...new Map(w.frame.slice(at).filter(o=>o[0]==='i'&&o[3]>H*.53&&o[3]+o[5]<H*.9&&o[4]<W*.12&&o[5]>o[4]*1.4).map(o=>[Math.round(o[2]),o.slice(2,6)])).values()].sort((a,b)=>a[0]-b[0]);if(!cols&&T.length<3)return this.hide();
    const l=[...w.frame].reverse().find(o=>o[0]==='f'&&o[5]<=4&&o[4]>8&&o[4]<W*.1&&o[3]>H*.5);
    return this.render({cv:w.cv,W,H,cols,T,name:nm,on:l?T.findIndex(o=>Math.abs(o[0]-l[2])<o[2]*.5):-1,tap:(x,y)=>{const r=this.p.req.find(r=>r.id===w.id&&r.mouse);if(!r)return;this.p.mark();this.p.send({k:'mouse',id:w.id,x:x|0,y:y|0})}})}
  // s: {cv, W, H, cols, T: [[x,y,w,h]], on, name, tap(x,y)}
  render(s){const land=this.el.closest('#play')?.classList.contains('land')||innerWidth>innerHeight*1.05;this.s=s;const key=s.name+s.T.length+s.W+land;this.el.hidden=false;if(key!==this.key){this.key=key;this.build(s,land);this.on=-2}this.paint();clearTimeout(this.t);this.t=setTimeout(()=>this.paint(),320);return true}
  crop(r,cls){const c=h('canvas',{class:cls||''});c._r=r;c.onclick=e=>{const b=c.getBoundingClientRect(),q=c._r;this.s?.tap(q[0]+(e.clientX-b.left)/b.width*q[2],q[1]+(e.clientY-b.top)/b.height*q[3])};return c}
  build(s,land){const W=s.W,H=s.H,R=a=>this.crop([a[0]*W,a[1]*H,a[2]*W,a[3]*H],arguments[1]);const C=(a,k)=>this.crop([a[0]*W,a[1]*H,a[2]*W,a[3]*H],k);this.tl=[];this.strip=null;
    if(land){this.el.className='sel whole'+(s.cols?' plain':'');this.cs=[this.crop([0,0,W,H])];this.el.replaceChildren(...this.cs);return}
    if(s.cols){this.el.className='sel cols';this.cs=Array.from({length:s.cols},(_,i)=>this.crop([i*W/s.cols,0,W/s.cols,H]));this.el.replaceChildren(...this.cs);return}
    this.el.className='sel tall';const ti=C(P.title,'ti'),tx=C(P.text,'tx'),art=C(P.art,'art'),wh=C(P.who,'wh'),fo=C(P.foot,'fo');wh.onclick=null;this.tl=s.T.map(o=>this.crop(o));this.strip=h('div',{class:'ts'},...this.tl);
    this.cs=[ti,tx,art,wh,fo,...this.tl];this.el.replaceChildren(h('div',{class:'tb'},ti),tx,h('div',{class:'sg'},art,this.strip,wh),h('div',{class:'tb'},fo))}
  paint(){const s=this.s;if(!s||this.el.hidden)return;const q=s.cv.width/s.W;s.T.forEach((o,i)=>{if(this.tl[i])this.tl[i]._r=o});
    for(const c of this.cs){const[x,y,a,b]=c._r,W=Math.max(1,a*q|0),H=Math.max(1,b*q|0);if(c.width!==W||c.height!==H){c.width=W;c.height=H;c.style.aspectRatio=W+'/'+H}const g=c.getContext('2d');g.clearRect(0,0,W,H);if(c.className==='wh'&&s.fig===false)continue;try{g.drawImage(s.cv,x*q,y*q,a*q,b*q,0,0,W,H)}catch{continue}
      if(c.className==='wh'){const l=s.T[s.T.length-1],r=l?(l[0]+l[2]+3-x)*q:0;if(r>0){g.fillStyle='#000';g.fillRect(0,(l[1]-20-y)*q,r,(l[3]+28)*q)}clear(c)}}
    if(this.strip&&s.on!==this.on){this.on=s.on;this.tl.forEach((c,k)=>c.classList.toggle('on',k===s.on));const c=this.tl[s.on];if(c){const a=this.strip;a.scrollTo({left:c.offsetLeft-a.clientWidth*.2,behavior:'smooth'})}}}
}
// the same screen for a game that only prints its options as a list, drawn from the parts that game carries
const PINK='#f783e0',BAR='#221f24';
export class Options{
  constructor(blob){this.blob=blob;this.im=new Map();this.cv=document.createElement('canvas');this.cv.width=1920;this.cv.height=1080}
  img(n,done){if(!n)return null;if(this.im.has(n))return this.im.get(n);this.im.set(n,null);this.blob(n).then(b=>b&&createImageBitmap(b)).then(b=>{if(b){this.im.set(n,b);clearTimeout(this.t);this.t=setTimeout(done,20)}}).catch(()=>{});return null}
  wrap(x,t,w){const o=[];let l='';for(const k of t.split(/\s+/)){if(l&&x.measureText(l+' '+k).width>w){o.push(l);l=k}else l=l?l+' '+k:k}if(l)o.push(l);return o}
  // d: {nm: name -> number, title, options: [{name, pts, text, state, tile, banner}], at, more, back}
  draw(d,done){const x=this.cv.getContext('2d'),I=n=>this.img(n,done),F=(c,a,b,w,hh,r=0)=>{x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,hh,r);x.fill()};x.textBaseline='alphabetic';const bg=I(d.nm('Handicap Selection Backdrop'));if(bg)x.drawImage(bg,0,0,1920,1080);else F('#000',0,0,1920,1080);
    F(BAR,0,0,1920,58);F('#5a5660',0,57,1920,2);x.fillStyle=PINK;x.font='bold 32px Arial,Roboto,sans-serif';x.textAlign='center';x.fillText(d.title,960,40);F('#000',0,60,1920,917);
    const o=d.options[d.at],bn=o&&I(o.banner);if(bn)x.drawImage(bn,0,60,1920,917);else{F(PINK,65,150,1790,410,24)}
    if(o&&!bn){x.fillStyle='#1a171c';x.font='bold 42px Arial,Roboto,sans-serif';x.textAlign='center';let y=226;const ns=this.wrap(x,o.name,500).slice(0,2);for(const l of ns){x.fillText(l,355,y);y+=46}if(o.pts){x.beginPath();x.arc(700,216,33,0,7);x.fill();x.fillStyle=PINK;x.font='42px Arial,Roboto,sans-serif';x.fillText(o.pts,700,231)}x.fillStyle='#1a171c';x.font='27px Arial,Roboto,sans-serif';for(const l of this.wrap(x,o.text,590).slice(0,ns.length>1?3:4)){x.fillText(l,382,y+2);y+=33}}
    if(o)if(o.state){[['never','NEVER'],['not_now','NOT NOW'],['this_time','YES THIS TIME'],['always','ALWAYS']].forEach(([k,l],i)=>{const on=o.state===k,b=I(d.nm((k==='this_time'?'yes_this_time':k)+(on?'_on':'_off')+'_buttons')),X=115+101*i;if(b)x.drawImage(b,X,385,81,128);else{F('#1a171c',X,385,81,128,10);if(!on)F(PINK,X+2,387,77,124,9);x.fillStyle=on?'#fff':'#1a171c';x.font='bold 15px Arial,Roboto,sans-serif';this.wrap(x,l,70).forEach((t,j)=>x.fillText(t,X+40,420+j*18))}})}else{F('#1a171c',115,430,300,70,12);x.fillStyle='#fff';x.font='bold 26px Arial,Roboto,sans-serif';x.fillText('CHANGE',265,475)}
    // strips: 1 to 3, side by side over two thirds of the width, as the game does it
    const n=d.options.length,N=Math.min(112,1280/n|0),w=N-2,hh=w*3,Y=614+(330-hh)/2;this.T=d.options.map((p,i)=>{const X=2+N*i,b=I(p.tile);if(b)x.drawImage(b,X,Y,w,hh);else{const g=x.createLinearGradient(0,Y,0,Y+hh);g.addColorStop(0,'#1d1420');g.addColorStop(1,'#35101f');x.fillStyle=g;x.fillRect(X,Y,w,hh);x.strokeStyle=p.state==='never'?'#ff4560':p.state==='not_now'?'#ffb04d':'#3fe0a0';x.strokeRect(X+1,Y+1,w-2,hh-2);x.fillStyle='#fff';x.font=Math.max(11,w*.15)+'px Arial,Roboto,sans-serif';const L=this.wrap(x,p.name,w-8).slice(0,4);L.forEach((t,j)=>x.fillText(t,X+w/2,Y+hh*.72+(j-L.length)*w*.18));const ic=I(d.nm({never:'never_icon',not_now:'not_now_icon',this_time:'yes_this_time_icon',always:'always_icon'}[p.state]||''));if(ic)x.drawImage(ic,X+w*.3,Y+hh*.78,w*.4,w*.4*ic.height/ic.width)}return[X,Y,w,hh]});
    if(this.T[d.at])F('#f497e9',this.T[d.at][0],Y-14,w,2);
    F(BAR,0,977,1920,103);F('#5a5660',0,977,1920,2);const B=(t,a,ww,st)=>{if(st===2)F('#2fd6d0',a,1000,ww,55);else if(st)F(PINK,a,1000,ww,55);else{F('#b06ab0',a,1000,ww,55);F('#0d0b0f',a+2,1002,ww-4,51)}x.fillStyle=st===1?'#111':'#fff';x.font='bold 23px Arial,Roboto,sans-serif';x.textAlign='center';x.fillText(t,a+ww/2,1036)};
    if(d.more)B('MORE',679,146,1);B('BACK',846,230,0);B('CONFIRM',1097,146,2);return this.cv}
  hit(x,y){if(y>995&&y<1060)return x>670&&x<830?['more']:x>840&&x<1082?['back']:x>1090&&x<1250?['confirm']:null;if(y>380&&y<518&&x>110&&x<518){const i=(x-115)/101|0;return['state',['never','not_now','this_time','always'][i]]}const i=(this.T||[]).findIndex(t=>x>=t[0]-1&&x<=t[0]+t[2]+1&&y>=t[1]-8&&y<=t[1]+t[3]+8);return i>=0?['tile',i]:null}
}
