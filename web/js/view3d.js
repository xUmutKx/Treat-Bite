// First-person 2.5D room view (WebGL). World: one unit per room, the player stands in room (0,0).
import {h,I,ib} from './ui.js';import {emit} from './models.js';
const VS='attribute vec3 p;attribute vec2 t;attribute float s;uniform mat4 m;varying vec2 v;varying float c,d;void main(){gl_Position=m*vec4(p,1.);v=t;c=s;d=gl_Position.w;}',FS='precision mediump float;varying vec2 v;varying float c,d;uniform sampler2D x;uniform vec3 f;void main(){vec4 q=texture2D(x,v);if(q.a<.08)discard;float k=clamp(1.15-d*.3,.12,1.);gl_FragColor=vec4(mix(f,q.rgb*c,k),q.a);}';
const DX={n:0,e:1,s:0,w:-1},DY={n:-1,e:0,s:1,w:0},ORD=['n','e','s','w'],HT=.66,FOV=1.25;
const wallTex=new Map();
function brick([r,g,b],out){const k=[r>>4,g>>4,b>>4,out].join();if(wallTex.has(k))return wallTex.get(k);const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),f=(a)=>`rgb(${Math.min(255,r*a)|0},${Math.min(255,g*a)|0},${Math.min(255,b*a)|0})`;let sd=r*7+g*13+b*29;const rn=()=>(sd=(sd*16807+11)%2147483647)/2147483647;
  if(out){x.fillStyle=f(.35);x.fillRect(0,0,128,128);for(let i=0;i<420;i++){x.fillStyle=f(.35+rn()*.75);x.beginPath();x.arc(rn()*128,rn()*128,3+rn()*7,0,7);x.fill()}}
  else{x.fillStyle=f(.28);x.fillRect(0,0,128,128);for(let y=0;y<6;y++)for(let i=-1;i<4;i++){const X=i*42+(y&1?21:0),Y=y*21.300;x.fillStyle=f(.5+rn()*.22);x.fillRect(X+1.500,Y+1.500,39,18);x.fillStyle=f(.85);x.globalAlpha=.25;x.fillRect(X+1.500,Y+1.500,39,2);x.globalAlpha=1}x.fillStyle=f(1);x.fillRect(0,0,128,5);x.fillStyle=f(.75);x.fillRect(0,119,128,9)}
  wallTex.set(k,c);return c}
export function label(t,o={}){const c=document.createElement('canvas');c.width=256;c.height=o.fig?384:80;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  if(o.fig){x.fillStyle=o.col||'#d9534f';x.beginPath();x.arc(128,140,38,0,7);x.fill();x.beginPath();x.moveTo(70,376);x.quadraticCurveTo(64,196,128,190);x.quadraticCurveTo(192,196,186,376);x.fill();x.fillStyle='#0006';x.fillRect(64,300,128,76)}
  let f=34;x.font=`500 ${f}px Roboto,sans-serif`;while(x.measureText(t).width>236&&f>15)x.font=`500 ${--f}px Roboto,sans-serif`;const w=Math.min(252,x.measureText(t).width+24);x.fillStyle='#000c';x.beginPath();x.roundRect(128-w/2,10,w,58,16);x.fill();x.fillStyle='#fff';x.fillText(t,128,41);return c}
export async function iconTex(name,text){const s=I(name);s.setAttribute('width','128');s.setAttribute('height','128');s.setAttribute('xmlns','http://www.w3.org/2000/svg');s.setAttribute('style','fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round');const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(s.outerHTML);await im.decode().catch(()=>{});const c=label(text||''),d=document.createElement('canvas');d.width=256;d.height=256;const x=d.getContext('2d');if(text)x.drawImage(c,0,0);x.fillStyle='#000a';x.beginPath();x.arc(128,168,74,0,7);x.fill();x.lineWidth=4;x.strokeStyle='#fff8';x.stroke();try{x.drawImage(im,78,118,100,100)}catch{}return d}
export class View3D{
  constructor(o){
    this.o=o;this.yaw=0;this.ty=0;this.off=[0,0];this.cv=h('canvas');this.mm=h('canvas',{class:'mm',width:120,height:120});this.hint=h('div',{class:'vh'});
    this.el=h('div',{class:'v3'},this.cv,this.mm,this.hint,h('div',{class:'vb'},ib('tl','Turn left',()=>this.turn(-1)),ib('u','Forward',()=>this.go(0)),ib('tr','Turn right',()=>this.turn(1))),this.ed=h('div',{class:'ve',hidden:true}),h('div',{class:'vx'},o.save&&(this.eb=ib('tool','Arrange the room',()=>this.arrange())),o.size&&ib('layout','Small or full view',o.size),ib('map','Back to the map',o.close)));
    const g=this.gl=this.cv.getContext('webgl',{antialias:true,alpha:false});if(!g)throw Error('3D view is not available on this device');
    const sh=(t,s)=>{const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);return q},p=this.p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,VS));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(p);g.useProgram(p);
    this.u={m:g.getUniformLocation(p,'m'),f:g.getUniformLocation(p,'f')};this.b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.b);[['p',3,0],['t',2,12],['s',1,20]].forEach(([n,k,a])=>{const l=g.getAttribLocation(p,n);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,k,g.FLOAT,false,24,a)});g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
    this.tx=new Map();this.sc=null;let s=null,grab=null;
    this.cv.onpointerdown=e=>{s=[e.clientX,e.clientY,this.ty,0];grab=this.editing?this.at(e):null;if(this.editing){this.sel=grab;this.panel()}this.cv.setPointerCapture(e.pointerId);e.stopPropagation()};this.cv.onpointermove=e=>{if(!s)return;const dx=e.clientX-s[0];s[3]=Math.max(s[3],Math.hypot(dx,e.clientY-s[1]));if(grab&&s[3]>8&&!grab.fixed){const f=this.ground(e);if(f){grab.x=f[0];grab.y=f[1];this.draw()}return}if(s[3]>8){this.ty=this.yaw=s[2]-dx/this.cv.clientWidth*FOV*1.3;this.draw()}};
    this.cv.onpointerup=e=>{if(!s)return;const m=s[3];s=null;if(grab){if(m>8&&!grab.fixed)this.o.save({key:grab.key,at:[grab.x,grab.y]});grab=null;return}if(this.editing&&m<=8)return;if(m<=8)this.tap(e);else{this.ty=Math.round(this.ty/(Math.PI/2))*Math.PI/2;this.run()}};
    this.ro=new ResizeObserver(()=>this.draw());this.ro.observe(this.el);
  }
  destroy(){this.ro.disconnect();cancelAnimationFrame(this.raf);this.el.remove();this.gl.getExtension('WEBGL_lose_context')?.loseContext()}
  // ---- arranging: drag things, pick how they stand, swap their picture
  arrange(v=!this.editing){this.editing=v;this.sel=null;this.eb?.classList.toggle('on',v);this.el.classList.toggle('ed',v);this.ed.hidden=!v;this.panel();this.draw()}
  panel(){if(!this.editing)return;const q=this.sel,E=this.ed,o=this.o;if(!q){E.replaceChildren(h('p',{},'Drag things to move them, tap one to change it'),h('div',{class:'row'},...[['Floor picture','floor'],['Wall picture','wall']].map(([l,k])=>h('button',{onclick:()=>o.picture(k+'-'+this.sc.room)},l)),h('button',{onclick:()=>this.arrange(false)},'Done')));return}
    const S=[['stand','Stands'],['solid','Solid'],['flat','On the floor'],['wall','On the wall'],['hide','Hidden']],set=(k,v)=>{q[k]=v;o.save({key:q.key,[k]:v});this.panel();this.draw()};
    E.replaceChildren(h('b',{},q.name||'Picture '+q.num),h('div',{class:'row'},...S.map(([k,l])=>h('button',{class:q.shape===k?'on':'',onclick:()=>set('shape',k)},l))),h('div',{class:'row'},h('button',{'aria-label':'Smaller',onclick:()=>set('h',Math.max(.06,q.h*.87))},'−'),h('button',{'aria-label':'Bigger',onclick:()=>set('h',Math.min(.64,q.h*1.15))},'+'),h('button',{onclick:()=>o.picture(q.key)},'Picture'),h('button',{onclick:()=>{o.save({key:q.key,reset:1})}},'Reset'),h('button',{onclick:()=>{this.sel=null;this.panel();this.draw()}},'Done')))}
  ndc(e){const r=this.cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2]}
  at(e){const[x,y]=this.ndc(e);return(this.hits||[]).slice().reverse().find(q=>x>q.l&&x<q.r&&y<q.t&&y>q.b)?.s||null}
  ground(e){const[x,y]=this.ndc(e),c=this.cam,vy=y/c.f,vx=x*c.asp/c.f;if(vy>-.05)return null;const t=c.ey/-vy,q=v=>Math.max(-.44,Math.min(.44,v));return[q(c.ex+(c.sy+c.cy*vx)*t),q(c.ez+(-c.cy+c.sy*vx)*t)]}
  face(){return ORD[((Math.round(this.ty/(Math.PI/2))%4)+4)%4]}
  turn(d){this.ty=(Math.round(this.ty/(Math.PI/2))+d)*Math.PI/2;this.run()}
  go(rel){const d=ORD[((Math.round(this.ty/(Math.PI/2))+rel)%4+4)%4];this.move(d)}
  move(d){const c=this.sc?.cells.get('0,0');if(c&&!c.open[d]){this.off=[DX[d]*.12,DY[d]*.12];this.run();return}this.want=d;this.o.move(d)}
  lookTo(d){this.ty=ORD.indexOf(d)*Math.PI/2;while(this.ty-this.yaw>Math.PI)this.ty-=Math.PI*2;while(this.ty-this.yaw<-Math.PI)this.ty+=Math.PI*2}
  scene(sc){if(this.want&&sc.key!==this.sc?.key){this.off=[-DX[this.want],-DY[this.want]];this.lookTo(this.want)}this.want=null;this.sc=sc;this.hint.textContent=sc.title||'';if(sc.mini)this.mini(sc.mini);this.mm.hidden=!sc.mini;this.run()}
  mini({cv,x,y,s}){const c=this.mm.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,120,120);try{c.drawImage(cv,x-s,y-s,s*3,s*3,0,0,120,120)}catch{}}
  run(){cancelAnimationFrame(this.raf);const f=()=>{const a=this.ty-this.yaw,l=Math.hypot(...this.off);this.yaw+=a*.24;this.off[0]*=.8;this.off[1]*=.8;const done=Math.abs(a)<.004&&l<.01;if(done){this.yaw=this.ty;this.off=[0,0]}this.draw();if(!done)this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)}
  tex(src){if(!src)src=this.blank??=brick([60,60,64]);let t=this.tx.get(src);if(t)return t;const g=this.gl;t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);const pot=!(src.width&(src.width-1))&&!(src.height&(src.height-1));if(pot)g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,pot?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);this.tx.set(src,t);if(this.tx.size>220){const[k,v]=this.tx.entries().next().value;g.deleteTexture(v);this.tx.delete(k)}return t}
  quad(src,v,s){(this.q.get(src)||this.q.set(src,[]).get(src)).push(v,s)}
  draw(){
    const g=this.gl,w=this.cv.clientWidth,hh=this.cv.clientHeight;if(!w||!hh||!this.sc)return;const r=Math.min(2,devicePixelRatio);if(this.cv.width!==(w*r|0)||this.cv.height!==(hh*r|0)){this.cv.width=w*r;this.cv.height=hh*r}g.viewport(0,0,this.cv.width,this.cv.height);
    const sc=this.sc,out=sc.cells.get('0,0')?.out,bg=out?[.05,.09,.13]:[0,0,0];g.clearColor(...bg,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform3f(this.u.f,...bg);
    const asp=w/hh,fy=asp>1?FOV/Math.max(1,asp*.8):FOV,f=1/Math.tan(fy/2),n=.03,F=12,cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),bk=.4;const ex=this.off[0]-sy*bk,ez=this.off[1]+cy*bk,ey=.36;this.cam={ex,ez,ey,cy,sy,f,asp};
    // view: right=(cy,0,sy) forward=(sy,0,-cy)
    const R=[cy,0,sy],D=[sy,0,-cy],a=f/asp,z1=(F+n)/(F-n),z2=-2*F*n/(F-n),e=[ex,ey,ez],dot=(p)=>p[0]*e[0]+p[1]*e[1]+p[2]*e[2];
    const m=new Float32Array([a*R[0],0,z1*D[0],D[0],0,f,0,0,a*R[2],0,z1*D[2],D[2],-a*dot(R),-f*ey,-z1*dot(D)+z2,-dot(D)]);g.uniformMatrix4fv(this.u.m,false,m);
    this.q=new Map();
    const Q=(t,A,B,C,E,s,u0=0,u1=1,v0=0,v1=1)=>this.quad(t,[[...A,u0,v1],[...B,u1,v1],[...C,u1,v0],[...E,u0,v0]],s);
    for(const[k,c]of sc.cells){const[x,y]=k.split(',').map(Number);if(Math.abs(x)+Math.abs(y)>5)continue;const x0=x-.5,x1=x+.5,z0=y-.5,z3=y+.5;
      Q(c.floor,[x0,0,z3],[x1,0,z3],[x1,0,z0],[x0,0,z0],.92);const W=c.wallTex||brick(c.wall,c.out);if(!c.out)Q(W,[x0,HT,z3],[x1,HT,z3],[x1,HT,z0],[x0,HT,z0],.3);
      const i=.012,S={n:[[x0,z0+i],[x1,z0+i]],e:[[x1-i,z0],[x1-i,z3]],s:[[x1,z3-i],[x0,z3-i]],w:[[x0+i,z3],[x0+i,z0]]},sh={n:1,e:.82,s:.95,w:.76};
      for(const d of ORD){const[A,B]=S[d],P=u=>[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u],seg=(a,b,lo,hi)=>{const p=P(a),q=P(b);Q(W,[p[0],lo,p[1]],[q[0],lo,q[1]],[q[0],hi,q[1]],[p[0],hi,p[1]],sh[d],a,b,1-hi/HT,1-lo/HT)};const H=c.out?HT*.72:HT;if(!c.open[d])seg(0,1,0,H);else{seg(0,.33,0,H);seg(.67,1,0,H);if(!c.out)seg(.33,.67,.5,H)}}}
    for(const[t,v]of this.q)this.flush(t,v);
    const fx=sy,fz=-cy;this.hits=[];const sp=sc.sprites.filter(s=>s.shape!=='hide'||this.editing).map(s=>({s,d:(s.x-ex)*fx+(s.y-ez)*fz})).filter(o=>o.d>.1).sort((p,q)=>q.d-p.d);
    for(const{s,d}of sp){const H=s.h||.3,W=Math.min(.7,H*s.tex.width/s.tex.height),b=s.b||0,X=s.x,Z=s.y,sel=s===this.sel?1.6:1;this.q=new Map();
      if(s.shape!=='hide'||this.editing)this.shade(X,Z,Math.min(.34,(s.model&&s.shape==='solid'?H*1.1:W)*.62));this.q=new Map();
      if(s.model&&s.shape==='solid'){let nx=-X,nz=-Z;if(Math.abs(nx)>Math.abs(nz)*.8)nx=Math.sign(nx),nz=0;else nx=0,nz=Math.sign(nz)||1;emit(s.model,s.pal,X,Z,H,nx,nz,(t,[A,B,C,E],k)=>Q(t,A,B,C,E,k*sel));let last=null;for(const[t,v]of this.q)this.flush(t,v);const W2=H*1.05,px=((s.x-ex)*cy+(s.y-ez)*sy)*a/d,k=f/d;this.hits.push({s,l:px-W2/2*a/d,r:px+W2/2*a/d,t:(H*1.05-ey)*k,b:-ey*k});continue}
      if(s.shape==='flat')Q(s.tex,[X-cy*W/2-fx*H/2,.006,Z-sy*W/2-fz*H/2],[X+cy*W/2-fx*H/2,.006,Z+sy*W/2-fz*H/2],[X+cy*W/2+fx*H/2,.006,Z+sy*W/2+fz*H/2],[X-cy*W/2+fx*H/2,.006,Z-sy*W/2+fz*H/2],sel);
      else if(s.shape==='solid'||s.shape==='wall'){ // the cut-out picture stacked in depth, so it has real sides
        let nx=-X,nz=-Z;if(Math.abs(nx)>Math.abs(nz)*1.25)nx=Math.sign(nx),nz=0;else if(Math.abs(nz)>Math.abs(nx)*1.25)nz=Math.sign(nz),nx=0;const l=Math.hypot(nx,nz)||1;nx=nx/l||0;nz=nz/l||(l===1&&!nx?1:0);const rx=nz,rz=-nx,N=s.shape==='wall'?2:12,T=s.shape==='wall'?.015:Math.min(.13,W*.45);let cx=X,cz=Z,lo=b;if(s.shape==='wall'){lo=.22;if(nx)cx=-nx*.47;if(nz&&!nx)cz=-nz*.47}
        for(let i=0;i<=N;i++){const o=(i/N-.5)*T,px=cx+nx*o,pz=cz+nz*o;Q(s.tex,[px-rx*W/2,lo,pz-rz*W/2],[px+rx*W/2,lo,pz+rz*W/2],[px+rx*W/2,lo+H,pz+rz*W/2],[px-rx*W/2,lo+H,pz-rz*W/2],(i===N?1.05:.38+.22*i/N)*sel)}}
      else Q(s.tex,[X-cy*W/2,b,Z-sy*W/2],[X+cy*W/2,b,Z+sy*W/2],[X+cy*W/2,b+H,Z+sy*W/2],[X-cy*W/2,b+H,Z-sy*W/2],1.05*sel);
      this.flush(s.tex,this.q.get(s.tex));const px=((s.x-ex)*cy+(s.y-ez)*sy)*a/d,k=f/d,y0=s.shape==='wall'?.22:b,y1=s.shape==='flat'?.06:y0+H;this.hits.push({s,l:px-W/2*a/d,r:px+W/2*a/d,t:(y1-ey)*k,b:(y0-ey)*k-(s.shape==='flat'?.06:0)})}
  }
  // soft contact shadow
  shade(x,z,r){if(!this.sh){const c=this.sh=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,4,32,32,32);q.addColorStop(0,'rgba(0,0,0,.6)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}this.q=new Map();this.quad(this.sh,[[x-r,.004,z+r,0,1],[x+r,.004,z+r,1,1],[x+r,.004,z-r,1,0],[x-r,.004,z-r,0,0]],1);this.gl.depthMask(false);this.flush(this.sh,this.q.get(this.sh));this.gl.depthMask(true)}
  flush(t,v){const g=this.gl,n=v.length/2,d=new Float32Array(n*36);let o=0;for(let i=0;i<n;i++){const q=v[i*2],s=v[i*2+1];for(const j of[0,1,2,0,2,3]){const p=q[j];d[o++]=p[0];d[o++]=p[1];d[o++]=p[2];d[o++]=p[3];d[o++]=p[4];d[o++]=s}}g.bindTexture(g.TEXTURE_2D,this.tex(t));g.bindBuffer(g.ARRAY_BUFFER,this.b);g.bufferData(g.ARRAY_BUFFER,d,g.STREAM_DRAW);g.drawArrays(g.TRIANGLES,0,n*6)}
  tap(e){const r=this.cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2;for(const q of(this.hits||[]).slice().reverse())if(q.s.tap&&x>q.l&&x<q.r&&y<q.t&&y>q.b){q.s.tap();return}
    const c=this.cam,a=Math.atan(x*c.asp/c.f),yw=this.yaw+a,dx=Math.sin(yw),dz=-Math.cos(yw);// where does this line of sight leave the room?
    const tx=dx>0?(.5-c.ex)/dx:dx<0?(-.5-c.ex)/dx:9,tz=dz>0?(.5-c.ez)/dz:dz<0?(-.5-c.ez)/dz:9;const d=tx<tz?(dx>0?'e':'w'):(dz>0?'s':'n');if(d!==this.face()){this.lookTo(d);this.run()}else this.move(d)}
}
