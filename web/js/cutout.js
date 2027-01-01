// Lifts the thing out of its picture: learns the background colours from the edge, the object's from the middle,
// removes what belongs to the background and is connected to the edge, then trims and softens the outline.
const lab=(r,g,b)=>{const f=v=>{v/=255;return v>.04045?((v+.055)/1.055)**2.4:v/12.92},R=f(r),G=f(g),B=f(b),h=t=>t>.008856?Math.cbrt(t):7.787*t+.1379,x=h((.4124*R+.3576*G+.1805*B)/.9505),y=h(.2126*R+.7152*G+.0722*B),z=h((.0193*R+.1192*G+.9505*B)/1.089);return[116*y-16,500*(x-y),200*(y-z)]};
function kmeans(P,k){ // P: flat lab list -> [l,a,b,spread,share]
  const n=P.length/3;if(!n)return[];const C=[[P[0],P[1],P[2]]];while(C.length<k){let bi=0,bd=-1;for(let i=0;i<n;i+=3){let d=1e9;for(const c of C)d=Math.min(d,(P[i*3]-c[0])**2+(P[i*3+1]-c[1])**2+(P[i*3+2]-c[2])**2);if(d>bd)bd=d,bi=i}if(bd<20)break;C.push([P[bi*3],P[bi*3+1],P[bi*3+2]])}
  let S;for(let it=0;it<8;it++){S=C.map(()=>[0,0,0,0,0]);for(let i=0;i<n;i++){let b=0,bd=1e9;for(let j=0;j<C.length;j++){const c=C[j],d=(P[i*3]-c[0])**2+(P[i*3+1]-c[1])**2+(P[i*3+2]-c[2])**2;if(d<bd)bd=d,b=j}const s=S[b];s[0]+=P[i*3];s[1]+=P[i*3+1];s[2]+=P[i*3+2];s[3]++;s[4]+=bd}S.forEach((s,j)=>{if(s[3])C[j]=[s[0]/s[3],s[1]/s[3],s[2]/s[3]]})}
  return C.map((c,j)=>[...c,Math.sqrt(S[j][4]/Math.max(1,S[j][3])),S[j][3]/n]).filter(c=>c[4]>.012)}
export function mask(d,W,H){ // d: rgba. Returns {a: Uint8Array alpha, box, ok}
  const N=W*H,A=new Uint8Array(N).fill(255);let clear=0;for(let i=0;i<N;i++)if(d[i*4+3]<128)clear++;
  const trim=()=>{let x0=W,y0=H,x1=0,y1=0;for(let i=0;i<N;i++)if(A[i]>60){const x=i%W,y=i/W|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return x1>x0&&y1>y0?[x0,y0,x1+1,y1+1]:[0,0,W,H]};
  if(clear>N*.04){for(let i=0;i<N;i++)A[i]=d[i*4+3];return{a:A,box:trim(),ok:true}}
  const L=new Float32Array(N*3);for(let i=0;i<N;i++){const c=lab(d[i*4],d[i*4+1],d[i*4+2]);L[i*3]=c[0];L[i*3+1]=c[1];L[i*3+2]=c[2]}
  // plain bars or frames around the picture go first
  let b=[0,0,W,H];const flat=(x0,y0,x1,y1)=>{let n=0,m=[0,0,0],v=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*3;for(let k=0;k<3;k++)m[k]+=L[i+k];n++}m=m.map(q=>q/n);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*W+x)*3;if(Math.hypot(L[i]-m[0],L[i+1]-m[1],L[i+2]-m[2])>9)v++}return v<=n*.04};
  for(let g=0;g<Math.max(W,H);g++){const[x0,y0,x1,y1]=b;let ch=0;if(y1-y0>H*.3){if(flat(x0,y0,x1,y0+1)){b[1]++;ch=1}if(flat(x0,y1-1,x1,y1)&&b[3]-b[1]>H*.3){b[3]--;ch=1}}if(x1-x0>W*.3){if(flat(x0,b[1],x0+1,b[3])){b[0]++;ch=1}if(flat(x1-1,b[1],x1,b[3])&&b[2]-b[0]>W*.3){b[2]--;ch=1}}if(!ch)break}
  const plain=b[0]+b[1]+(W-b[2])+(H-b[3])>3,w=b[2]-b[0],h=b[3]-b[1],ring=Math.max(2,Math.round(Math.min(w,h)*.045));
  const E=[],M=[];for(let y=b[1];y<b[3];y++)for(let x=b[0];x<b[2];x++){const i=(y*W+x)*3;const e=Math.min(x-b[0],b[2]-1-x,y-b[1],b[3]-1-y);if(e<ring)E.push(L[i],L[i+1],L[i+2])}
  if(plain)for(let i=0;i<N;i+=3){const x=i%W,y=i/W|0;if(x<b[0]||x>=b[2]||y<b[1]||y>=b[3])E.push(L[i*3],L[i*3+1],L[i*3+2])}
  const all=kmeans(E,6).sort((p,q)=>q[4]-p[4]);let cum=0;const B=all.filter(c=>{const k=cum<.72&&c[4]>.07;cum+=c[4];return k});if(!B.length)B.push(...all);const plainBg=B.length<=2&&B.every(c=>c[3]<7)&&B.reduce((n,c)=>n+c[4],0)>.55;const db=new Float32Array(N),df=new Float32Array(N);const near=(C,i,s)=>{let m=1e9;for(const c of C){const q=Math.hypot((L[i*3]-c[0])*.8,L[i*3+1]-c[1],L[i*3+2]-c[2])/(c[3]+s)*(1+.25*(1-c[4]));if(q<m)m=q}return m};
  for(let i=0;i<N;i++)db[i]=near(B,i,5);
  for(let y=b[1]+h*.2|0;y<b[3]-h*.15;y++)for(let x=b[0]+w*.2|0;x<b[2]-w*.2;x++){const i=y*W+x,ex=(x-b[0]-w/2)/(w*.33),ey=(y-b[1]-h*.53)/(h*.36);if(ex*ex+ey*ey<1&&db[i]>1.6)M.push(L[i*3],L[i*3+1],L[i*3+2])}
  const F=M.length>90?kmeans(M,7):[];for(let i=0;i<N;i++)df[i]=F.length?near(F,i,5):2.2;
  let S=new Float32Array(N);for(let i=0;i<N;i++){const x=i%W,y=i/W|0,out=x<b[0]||x>=b[2]||y<b[1]||y>=b[3];S[i]=out?-3:plainBg?(db[i]-1.15)*1.6:Math.max(-3,Math.min(3,Math.log((db[i]+.25)/(df[i]+.25))+(db[i]<.9?-1:db[i]>3?.6:0)))}
  for(let r=0;r<2;r++){const T=new Float32Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0,n=0;for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const X=x+k,Y=y+j;if(X<0||Y<0||X>=W||Y>=H)continue;const i=Y*W+X;s+=S[i];n++}T[y*W+x]=s/n}S=T}
  // background reached from the edge
  const bg=new Uint8Array(N),st=[];const push=i=>{if(!bg[i]&&S[i]<.05){bg[i]=1;st.push(i)}};for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}for(let y=b[1];y<b[3];y++)for(const x of[b[0],b[2]-1])push(y*W+x);for(let x=b[0];x<b[2];x++)for(const y of[b[1],b[3]-1])push(y*W+x);
  while(st.length){const i=st.pop(),x=i%W;if(x)push(i-1);if(x<W-1)push(i+1);if(i>=W)push(i-W);if(i<N-W)push(i+W)}
  // enclosed holes of plain background, such as between legs
  const seen=new Uint8Array(N);for(let i=0;i<N;i++)if(!bg[i]&&!seen[i]&&db[i]<.8){const q=[i],c=[];seen[i]=1;while(q.length){const j=q.pop();c.push(j);for(const k of[j-1,j+1,j-W,j+W])if(k>=0&&k<N&&!bg[k]&&!seen[k]&&db[k]<.9&&Math.abs(k%W-j%W)<2){seen[k]=1;q.push(k)}}if(c.length>N*.006)for(const j of c)bg[j]=1}
  // keep the big pieces
  const id=new Int32Array(N),sz=[0];for(let i=0;i<N;i++)if(!bg[i]&&!id[i]){const k=sz.length,q=[i];let n=0;id[i]=k;while(q.length){const j=q.pop();n++;for(const m of[j-1,j+1,j-W,j+W])if(m>=0&&m<N&&!bg[m]&&!id[m]&&Math.abs(m%W-j%W)<2){id[m]=k;q.push(m)}}sz.push(n)}
  const top=Math.max(...sz);let keep=0;for(let i=0;i<N;i++){const on=id[i]&&sz[id[i]]>=top*.12;A[i]=on?255:0;if(on)keep++}
  const bx=trim(),fill=keep/((bx[2]-bx[0])*(bx[3]-bx[1])),ok=keep>N*.02&&keep<w*h*.92&&(plainBg||keep>N*.07&&fill>.34);
  if(!ok){ // nothing to separate: a soft oval instead of a hard rectangle
    for(let i=0;i<N;i++){const x=i%W,y=i/W|0,q=Math.hypot((x-b[0]-w/2)/(w/2),(y-b[1]-h/2)/(h/2));A[i]=x<b[0]||x>=b[2]||y<b[1]||y>=b[3]?0:Math.max(0,Math.min(255,(1.02-q)*900))}return{a:A,box:[b[0],b[1],b[2],b[3]],ok:false}}
  // pull the outline in a little and soften it
  const T=new Uint8Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const X=x+k,Y=y+j;s+=X<0||Y<0||X>=W||Y>=H?0:A[Y*W+X]}T[y*W+x]=Math.max(0,Math.min(255,(s/9-110)*2.2))}A.set(T);return{a:A,box:trim(),ok:true}}
export async function cutout(blob){
  const bm=await createImageBitmap(blob),k=Math.min(1,512/Math.max(bm.width,bm.height)),W=Math.max(1,bm.width*k|0),H=Math.max(1,bm.height*k|0),q=Math.min(1,170/Math.max(W,H)),w=Math.max(8,W*q|0),h=Math.max(8,H*q|0);
  const mk=(W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;return[c,c.getContext('2d',{willReadFrequently:true})]};const[c,x]=mk(W,H),[s,y]=mk(w,h),[a,z]=mk(w,h);x.drawImage(bm,0,0,W,H);y.drawImage(bm,0,0,w,h);bm.close();
  const m=mask(y.getImageData(0,0,w,h).data,w,h),im=z.createImageData(w,h);for(let i=0;i<w*h;i++)im.data[i*4+3]=m.a[i];z.putImageData(im,0,0);x.globalCompositeOperation='destination-in';x.imageSmoothingQuality='high';x.drawImage(a,0,0,W,H);
  const X=Math.floor(m.box[0]*W/w),Y=Math.floor(m.box[1]*H/h),CW=Math.max(4,Math.ceil((m.box[2]-m.box[0])*W/w)),CH=Math.max(4,Math.ceil((m.box[3]-m.box[1])*H/h)),[o,p]=mk(CW,CH);p.drawImage(c,-X,-Y);o.cutOk=m.ok;return o}
