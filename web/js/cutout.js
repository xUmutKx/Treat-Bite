// Lifts the thing out of its picture: learns the background colours from the edge, the object's from the middle,
// removes what belongs to the background and is connected to the edge, then trims and softens the outline.
const lab=(r,g,b)=>{const f=v=>{v/=255;return v>.04045?((v+.055)/1.055)**2.4:v/12.92},R=f(r),G=f(g),B=f(b),h=t=>t>.008856?Math.cbrt(t):7.787*t+.1379,x=h((.4124*R+.3576*G+.1805*B)/.9505),y=h(.2126*R+.7152*G+.0722*B),z=h((.0193*R+.1192*G+.9505*B)/1.089);return[116*y-16,500*(x-y),200*(y-z)]};
function kmeans(P,k){ // P: flat lab list -> [l,a,b,spread,share]
  const n=P.length/3;if(!n)return[];const C=[[P[0],P[1],P[2]]];while(C.length<k){let bi=0,bd=-1;for(let i=0;i<n;i+=3){let d=1e9;for(const c of C)d=Math.min(d,(P[i*3]-c[0])**2+(P[i*3+1]-c[1])**2+(P[i*3+2]-c[2])**2);if(d>bd)bd=d,bi=i}if(bd<20)break;C.push([P[bi*3],P[bi*3+1],P[bi*3+2]])}
  let S;for(let it=0;it<8;it++){S=C.map(()=>[0,0,0,0,0]);for(let i=0;i<n;i++){let b=0,bd=1e9;for(let j=0;j<C.length;j++){const c=C[j],d=(P[i*3]-c[0])**2+(P[i*3+1]-c[1])**2+(P[i*3+2]-c[2])**2;if(d<bd)bd=d,b=j}const s=S[b];s[0]+=P[i*3];s[1]+=P[i*3+1];s[2]+=P[i*3+2];s[3]++;s[4]+=bd}S.forEach((s,j)=>{if(s[3])C[j]=[s[0]/s[3],s[1]/s[3],s[2]/s[3]]})}
  return C.map((c,j)=>[...c,Math.sqrt(S[j][4]/Math.max(1,S[j][3])),S[j][3]/n]).filter(c=>c[4]>.012)}
export function mask(d,W,H){
  const N=W*H,A=new Uint8Array(N);let clear=0;for(let i=0;i<N;i++){A[i]=d[i*4+3];if(d[i*4+3]<128)clear++}
  const trim=()=>{let x0=W,y0=H,x1=0,y1=0;for(let i=0;i<N;i++)if(A[i]>60){const x=i%W,y=i/W|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return x1>x0&&y1>y0?[x0,y0,x1+1,y1+1]:[0,0,W,H]};
  if(clear>N*.04)return{a:A,box:trim(),ok:true};
  {const P=[W+1,2*W-2,(H-2)*W+1,(H-1)*W-2,(H>>1)*W+1,(H>>1)*W+W-2],near=(i,r,t)=>Math.abs(d[i*4]-r[0])+Math.abs(d[i*4+1]-r[1])+Math.abs(d[i*4+2]-r[2])<t,rgb=i=>[d[i*4],d[i*4+1],d[i*4+2]],key=P.map(rgb).find(c=>Math.max(...c)-Math.min(...c)>80&&P.filter(i=>near(i,c,60)).length>=3);
    if(key){const st=[],add=i=>{if(A[i]&&near(i,key,90)){A[i]=0;st.push(i)}};for(let x=0;x<W;x++)add(x),add(N-W+x);for(let y=0;y<H;y++)add(y*W),add(y*W+W-1);while(st.length){const i=st.pop(),x=i%W;if(x)add(i-1);if(x<W-1)add(i+1);if(i>=W)add(i-W);if(i<N-W)add(i+W)}let g=0;for(let i=0;i<N;i++)if(!A[i])g++;if(g>N*.08&&g<N*.92)return{a:A,box:trim(),ok:true};for(let i=0;i<N;i++)A[i]=d[i*4+3]}}
  const dist0=(i,j)=>Math.abs(d[i*4]-d[j*4])+Math.abs(d[i*4+1]-d[j*4+1])+Math.abs(d[i*4+2]-d[j*4+2]);let x0=0,y0=0,x1=W,y1=H;
  const line=(a,step,n)=>{let c=0;for(let k=0;k<n;k++)if(dist0(a,a+k*step)<30)c++;return c>n*.96};
  for(let t=0;t<W*.12;t++){let m=0;if(line(y0*W+x0,1,x1-x0)){y0++;m=1}if(line((y1-1)*W+x0,1,x1-x0)){y1--;m=1}if(line(y0*W+x0,W,y1-y0)){x0++;m=1}if(line(y0*W+x1-1,W,y1-y0)){x1--;m=1}if(!m)break}
  if(x0+y0+(W-x1)+(H-y1)>3&&(x1-x0)>W*.5&&(y1-y0)>H*.5){const w=x1-x0,h=y1-y0,s=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)s.set(d.subarray(((y+y0)*W+x0)*4,((y+y0)*W+x1)*4),y*w*4);const r=mask(s,w,h);if(r.ok){const a=new Uint8Array(N);for(let y=0;y<h;y++)a.set(r.a.subarray(y*w,(y+1)*w),(y+y0)*W+x0);return{a,box:[r.box[0]+x0,r.box[1]+y0,r.box[2]+x0,r.box[3]+y0],ok:true}}}
  const dist=(i,j)=>Math.abs(d[i*4]-d[j*4])+Math.abs(d[i*4+1]-d[j*4+1])+Math.abs(d[i*4+2]-d[j*4+2]);
  const E=[];for(let x=1;x<W-1;x++)E.push(W+x,(H-2)*W+x);for(let y=2;y<H-2;y++)E.push(y*W+1,y*W+W-2);
  const ref=E.filter((e,k)=>k%6===0),st=[...E];for(const i of E)A[i]=0;
  const push=(i,j)=>{if(A[i]&&dist(i,j)<15&&ref.some(r=>dist(i,r)<60)){A[i]=0;st.push(i)}};
  while(st.length){const i=st.pop(),x=i%W;if(x)push(i-1,i);if(x<W-1)push(i+1,i);if(i>=W)push(i-W,i);if(i<N-W)push(i+W,i)}
  for(let x=0;x<W;x++)A[x]=A[(H-1)*W+x]=0;for(let y=0;y<H;y++)A[y*W]=A[y*W+W-1]=0;
  let gone=0;for(let i=0;i<N;i++)if(!A[i])gone++;
  if(gone<N*.18||gone>N*.9){A.fill(255);return{a:A,box:[0,0,W,H],ok:false}}
  return{a:A,box:trim(),ok:true}}
export async function cutout(blob){
  const bm=await createImageBitmap(blob),k=Math.min(1,512/Math.max(bm.width,bm.height)),W=Math.max(1,bm.width*k|0),H=Math.max(1,bm.height*k|0),q=Math.min(1,170/Math.max(W,H)),w=Math.max(8,W*q|0),h=Math.max(8,H*q|0);
  const mk=(W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;return[c,c.getContext('2d',{willReadFrequently:true})]};const[c,x]=mk(W,H),[s,y]=mk(w,h),[a,z]=mk(w,h);x.drawImage(bm,0,0,W,H);y.drawImage(bm,0,0,w,h);bm.close();
  const m=mask(y.getImageData(0,0,w,h).data,w,h),im=z.createImageData(w,h);for(let i=0;i<w*h;i++)im.data[i*4+3]=m.a[i];z.putImageData(im,0,0);x.globalCompositeOperation='destination-in';x.imageSmoothingQuality='high';x.drawImage(a,0,0,W,H);
  const X=Math.floor(m.box[0]*W/w),Y=Math.floor(m.box[1]*H/h),CW=Math.max(4,Math.ceil((m.box[2]-m.box[0])*W/w)),CH=Math.max(4,Math.ceil((m.box[3]-m.box[1])*H/h)),[o,p]=mk(CW,CH);p.drawImage(c,-X,-Y);o.cutOk=m.ok;return o}
