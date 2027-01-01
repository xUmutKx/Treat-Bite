// Treat-Bite Glulx runtime helpers (wasm32, freestanding).
// The accelerated veneer functions follow the behaviour of Glulxe's accel.c
// (Copyright (c) Andrew Plotkin, MIT licence).
typedef unsigned int u32; typedef int i32; typedef unsigned char u8; typedef unsigned short u16; typedef unsigned long long u64;
#define CELL(a) (*(u32*)(a))
#define SP CELL(1024)
#define PC CELL(1028)
#define FP CELL(1032)
#define RV CELL(1036)
#define RV2 CELL(1040)
#define ARGC CELL(1044)
#define CALLEE CELL(1048)
#define XOP CELL(1052)
#define XA ((u32*)1056)
#define OUTN CELL(1076)
#define IOSYS CELL(1080)
#define STRTBL CELL(1088)
#define ENDMEM CELL(1096)
#define RAMSTART CELL(1100)
#define OVR CELL(1108)
#define TREEIND CELL(1112)
#define RNG ((u32*)1120)
#define ARGS ((u32*)2048)
#define OUTBUF ((u32*)0x2000)
#define OUTMAX 8192
#define CACHE ((u32*)0xA000)
#define CMASK 8191
#define SBASE 0xC00000
#define GB ((u8*)0x1000000)
#define X(n) __attribute__((export_name(n)))
#define I(n) __attribute__((import_module("js"),import_name(n)))
I("flush") void js_flush(void);
I("compile") u32 js_compile(u32 addr);
I("resolve") u32 js_resolve(u32 addr);
I("ovr") u32 js_ovr(u32 addr);
I("fatal") void js_fatal(u32 code,u32 a);
I("math") double js_math(u32 op,double a,double b);
I("tick") void js_tick(void);
// every few thousand helper calls: has this slice of time run out?
static u32 tk=1000;
#define TICK if(!--tk){tk=1500;js_tick();}
static inline u32 m4(u32 a){return __builtin_bswap32(*(u32*)(GB+a));}
static inline u32 m2(u32 a){return __builtin_bswap16(*(u16*)(GB+a));}
static inline u32 m1(u32 a){return GB[a];}
#define S(a) (*(u32*)(SBASE+(a)))
typedef u32 (*fn)(u32,u32,u32);

X("enter") u32 enter(u32 idx,u32 entry,u32 fp,u32 sp){return ((fn)idx)(entry,fp,sp);}
X("lazy") u32 lazy(u32 e,u32 fp,u32 sp){u32 i=js_compile(CALLEE);return ((fn)i)(0,fp,sp);}
X("res") u32 res(u32 a){TICK u32*c=CACHE+((a^(a>>13))&CMASK)*2; if(c[0]==a&&c[1])return c[1]; u32 i=js_resolve(a); c[0]=a;c[1]=i; return i;}
// huge routines are compiled in regions; jumping between regions goes through here
I("entry") u32 js_entry(u32 pc);
static u32 cc_[2048*3],cdep;
X("chcl") void chcl(void){__builtin_memset(cc_,0,sizeof cc_);cdep=0;}
X("chain") u32 chain(u32 pc,u32 fp,u32 sp){TICK  if(cdep>400||sp>CELL(1092)){PC=pc;FP=fp;SP=sp;return 1;}
  u32*c=cc_+((pc^(pc>>11))&2047)*3; if(c[0]!=pc){u32 i=js_entry(pc);c[0]=pc;c[1]=i;c[2]=CELL(1116);}
  cdep++; u32 r=((fn)c[1])(c[2],fp,sp); cdep--; return r;}
X("rescl") void rescl(void){for(u32 i=0;i<(CMASK+1)*2;i++)CACHE[i]=0;}

// ---- output
static inline void out(u32 c){OUTBUF[OUTN++]=c; if(OUTN>=OUTMAX)js_flush();}
static u32 slow(u32 op,u32 a,u32 pc,u32 fp,u32 sp){S(sp)=0;S(sp+4)=0;S(sp+8)=pc;S(sp+12)=fp;SP=sp+16;FP=fp;XOP=op;XA[0]=a;return 2;}
X("putch") u32 putch(u32 c,u32 pc,u32 fp,u32 sp){if(IOSYS==2){out(c);return 0;} if(IOSYS==0)return 0; return slow(0x73,c,pc,fp,sp);}
static void onum(i32 v){char b[12];int n=0;u32 u=v<0?-(u32)v:(u32)v; if(v<0)out('-'); do{b[n++]='0'+u%10;u/=10;}while(u); while(n)out(b[--n]);}
X("putnum") u32 putnum(u32 v,u32 pc,u32 fp,u32 sp){if(IOSYS==2){onum(v);return 0;} if(IOSYS==0)return 0; return slow(0x71,v,pc,fp,sp);}
X("putstr") u32 putstr(u32 a,u32 pc,u32 fp,u32 sp){
  if(IOSYS==0&&!TREEIND)return 0;
  if(OVR&&IOSYS==2&&js_ovr(a))return 0;
  u32 t=m1(a);
  if(IOSYS==0&&t!=0xE1)return 0;
  if(IOSYS==1||(t==0xE1&&TREEIND))return slow(0x72,a,pc,fp,sp);
  if(t==0xE0){a++;u32 c;while((c=m1(a++)))out(c);return 0;}
  if(t==0xE2){a+=4;u32 c;while((c=m4(a))){out(c);a+=4;}return 0;}
  if(t!=0xE1){js_fatal(1,a);return 0;}
  a++; u32 root=m4(STRTBL+8),node=root,by=m1(a),bit=0;
  for(;;){
    u32 ty=m1(node);
    if(ty==0){ node=m4(node+1+((by>>bit)&1)*4); if(++bit==8){bit=0;by=m1(++a);} continue; }
    if(ty==1)return 0;
    if(ty==2)out(m1(node+1));
    else if(ty==3){u32 p=node+1,c;while((c=m1(p++)))out(c);}
    else if(ty==4)out(m4(node+1));
    else if(ty==5){u32 p=node+1,c;while((c=m4(p))){out(c);p+=4;}}
    else {js_fatal(2,ty);return 0;}
    node=root;
  }
}
// ---- misc
static inline u32 rotl(u32 x,int k){return (x<<k)|(x>>(32-k));}
static u32 rnext(void){u32*s=RNG;u32 r=rotl(s[1]*5,7)*9,t=s[1]<<9;s[2]^=s[0];s[3]^=s[1];s[1]^=s[2];s[0]^=s[3];s[2]^=t;s[3]=rotl(s[3],11);return r;}
X("rnd") u32 rnd(i32 r){u32 v=rnext(); if(r==0)return v; if(r>0)return v%(u32)r; return -(v%(-(u32)r));}
X("mcopy") void mcopy(u32 n,u32 s,u32 d){__builtin_memmove(GB+d,GB+s,n);}
X("mzero") void mzero(u32 n,u32 d){__builtin_memset(GB+d,0,n);}
X("popn") u32 popn(u32 n,u32 sp){for(u32 i=0;i<n;i++){sp-=4;ARGS[i]=S(sp);}return sp;}
X("roll") void roll(i32 n,i32 k,u32 sp){
  if(n<=0)return; u32 r; if(k>0)r=n-(k%n); else r=(-(u32)k)%(u32)n; if(r==0||r==(u32)n)return;
  u32 a=sp-n*4; for(u32 i=0;i<r;i++)S(sp+i*4)=S(a+i*4); for(i32 i=0;i<n;i++)S(a+i*4)=S(a+(r+i)*4);
}
X("bitaddr") u32 bitget(u32 a,i32 b){return (m1(a+(b>>3))>>(b&7))&1;}
X("bitset") void bitset(u32 a,i32 b,u32 v){u8*p=GB+(u32)(a+(b>>3)); if(v)*p|=1<<(b&7); else *p&=~(1<<(b&7));}
X("stkcopy") u32 stkcopy(u32 n,u32 sp){for(u32 i=0;i<n;i++)S(sp+i*4)=S(sp+i*4-n*4);return sp+n*4;}
X("xst") u32 xst(u32 ty,u32 ad,u32 pc,u32 fp,u32 sp,u32 op){S(sp)=ty;S(sp+4)=ad;S(sp+8)=pc;S(sp+12)=fp;SP=sp+16;FP=fp;XOP=op;return 2;}
// ---- searches
static u8 kb[4];
static u8* key(u32 k,u32 sz,u32 o){ if(o&1)return GB+k; if(sz==4){kb[0]=k>>24;kb[1]=k>>16;kb[2]=k>>8;kb[3]=k;}else if(sz==2){kb[0]=k>>8;kb[1]=k;}else if(sz==1)kb[0]=k; else {if(sz==3){kb[0]=k>>16;kb[1]=k>>8;kb[2]=k;} else js_fatal(3,sz);} return kb;}
static inline i32 cmp(u8*a,u8*b,u32 n){for(u32 i=0;i<n;i++)if(a[i]!=b[i])return a[i]<b[i]?-1:1;return 0;}
static inline int iszero(u8*a,u32 n){for(u32 i=0;i<n;i++)if(a[i])return 0;return 1;}
static u32 lsearch(u32 k,u32 sz,u32 st,u32 ss,u32 n,u32 ko,u32 o){
  if(sz==4&&!(o&1)){u32 kk=__builtin_bswap32(k);u8*p=GB+st+ko;for(u32 i=0;i<n;i++,p+=ss){u32 v=*(u32*)p;if(v==kk)return o&4?i:st+i*ss;if((o&2)&&!v)break;}return o&4?-1:0;}
  if(sz==2&&!(o&1)){u16 kk=__builtin_bswap16((u16)k);u8*p=GB+st+ko;for(u32 i=0;i<n;i++,p+=ss){u16 v=*(u16*)p;if(v==kk)return o&4?i:st+i*ss;if((o&2)&&!v)break;}return o&4?-1:0;}
  u8*q=key(k,sz,o); for(u32 i=0;i<n;i++){u8*p=GB+st+i*ss+ko; if(!cmp(p,q,sz))return o&4?i:st+i*ss; if((o&2)&&iszero(p,sz))break;} return o&4?-1:0;}
static u32 bsearch_(u32 k,u32 sz,u32 st,u32 ss,u32 n,u32 ko,u32 o){
  u32 lo=0,hi=n;
  if(sz==2&&!(o&1)){k&=0xffff;while(lo<hi){u32 m=(lo+hi)>>1,a=st+m*ss,v=m2(a+ko);if(v==k)return o&4?m:a;if(v<k)lo=m+1;else hi=m;}return o&4?-1:0;}
  if(sz==4&&!(o&1)){while(lo<hi){u32 m=(lo+hi)>>1,a=st+m*ss,v=m4(a+ko);if(v==k)return o&4?m:a;if(v<k)lo=m+1;else hi=m;}return o&4?-1:0;}
  u8*q=key(k,sz,o); while(lo<hi){u32 m=(lo+hi)>>1,a=st+m*ss;i32 c=cmp(GB+a+ko,q,sz);if(!c)return o&4?m:a;if(c<0)lo=m+1;else hi=m;} return o&4?-1:0;}
static u32 ksearch(u32 k,u32 sz,u32 st,u32 ko,u32 no,u32 o){u8*q=key(k,sz,o);while(st){u8*p=GB+st+ko;if(!cmp(p,q,sz))return st;if((o&2)&&iszero(p,sz))break;st=m4(st+no);}return 0;}
X("search") u32 search(u32 op){u32*a=ARGS; if(op==0x150)return lsearch(a[0],a[1],a[2],a[3],a[4],a[5],a[6]); if(op==0x151)return bsearch_(a[0],a[1],a[2],a[3],a[4],a[5],a[6]); return ksearch(a[0],a[1],a[2],a[3],a[4],a[5]);}
// ---- float
typedef union{u32 u;float f;}F; typedef union{u64 u;double d;}D;
static inline float tf(u32 u){F x;x.u=u;return x.f;} static inline u32 fu(float f){F x;x.f=f;return x.u;}
static double rnd0(double v){return v<0?-__builtin_floor(-v+0.5):__builtin_floor(v+0.5);}
static u32 toint(double v,u32 neg,int z){ if(v!=v)return neg?0x80000000:0x7fffffff; if(!neg){if(v>2147483647.0)return 0x7fffffff;}else if(v<-2147483647.0)return 0x80000000; double r=z?__builtin_trunc(v):rnd0(v); if(r>=2147483647.0)return 0x7fffffff; if(r<=-2147483648.0)return 0x80000000; return (u32)(i32)r;}
X("f2") u32 f2(u32 op,u32 a,u32 b){
  float x=tf(a),y=tf(b);
  switch(op){
  case 0x190:return fu((float)(i32)a); case 0x191:return toint(x,a>>31,1); case 0x192:return toint(x,a>>31,0);
  case 0x198:return fu(__builtin_ceilf(x)); case 0x199:return fu(__builtin_floorf(x));
  case 0x1A0:return fu(x+y); case 0x1A1:return fu(x-y); case 0x1A2:return fu(x*y); case 0x1A3:return fu(x/y);
  case 0x1A4:{float r=(float)js_math(0,x,y);u32 q=fu((x-r)/y);if((q<<1)==0)q=(a^b)&0x80000000;RV2=q;return fu(r);}
  case 0x1A8:return fu(__builtin_sqrtf(x)); default:return fu((float)js_math(op-0x1A0,x,y)); }
}
X("fj") u32 fj(u32 op,u32 a,u32 b,u32 d){
  float x=tf(a),y=tf(b);
  switch(op){ case 0x1C0:case 0x1C1:{u32 r; if((d&0x7fffffff)>0x7f800000)r=0; else if((a&0x7fffffff)==0x7f800000&&(b&0x7fffffff)==0x7f800000)r=a==b; else {float e=y-x,g=__builtin_fabsf(tf(d));r=e<=g&&e>=-g;} return op==0x1C0?r:!r;}
  case 0x1C2:return x<y;case 0x1C3:return x<=y;case 0x1C4:return x>y;case 0x1C5:return x>=y;
  case 0x1C8:return (a&0x7fffffff)>0x7f800000; case 0x1C9:return (a&0x7fffffff)==0x7f800000;} return 0;}
static inline double td(u32 h,u32 l){D x;x.u=((u64)h<<32)|l;return x.d;}
static void setd(double d){D x;x.d=d;RV=(u32)x.u;RV2=(u32)(x.u>>32);}
X("d2") void d2(u32 op){u32*a=ARGS;double x=td(a[0],a[1]),y=td(a[2],a[3]);
  switch(op){ case 0x200:setd((double)(i32)a[0]);return; case 0x201:RV=toint(x,a[0]>>31,1);return; case 0x202:RV=toint(x,a[0]>>31,0);return;
  case 0x203:setd((double)tf(a[0]));return; case 0x204:RV=fu((float)x);return; case 0x208:setd(__builtin_ceil(x));return; case 0x209:setd(__builtin_floor(x));return;
  case 0x210:setd(x+y);return;case 0x211:setd(x-y);return;case 0x212:setd(x*y);return;case 0x213:setd(x/y);return;
  case 0x214:setd(js_math(0,x,y));return; case 0x215:{double q=(x-js_math(0,x,y))/y;setd(q);if((RV2<<1)==0&&RV==0)RV2=(a[0]^a[2])&0x80000000;return;}
  case 0x218:setd(__builtin_sqrt(x));return; default:setd(js_math(op-0x210,x,y));}}
X("dj") u32 dj(u32 op){u32*a=ARGS;double x=td(a[0],a[1]),y=td(a[2],a[3]);
  switch(op){ case 0x230:case 0x231:{double d=td(a[4],a[5]);u32 r; if(d!=d)r=0; else if(__builtin_isinf(x)&&__builtin_isinf(y))r=x==y; else{double e=y-x,g=__builtin_fabs(d);r=e<=g&&e>=-g;} return op==0x230?r:!r;}
  case 0x232:return x<y;case 0x233:return x<=y;case 0x234:return x>y;case 0x235:return x>=y;case 0x238:return x!=x;case 0x239:return __builtin_isinf(x)!=0;}return 0;}
// ---- acceleration
#define AP ((u32*)1200)
#define classes_table AP[0]
#define indiv AP[1]
#define class_mc AP[2]
#define object_mc AP[3]
#define routine_mc AP[4]
#define string_mc AP[5]
#define selfp AP[6]
#define nattr AP[7]
#define cpv AP[8]
static void aerr(const char*s){if(IOSYS==2){out(10);while(*s)out((u8)*s++);out(10);}}
static inline u32 region(u32 a){if(a<36||a>=ENDMEM)return 0;u32 t=m1(a);if(t>=0xE0)return 3;if(t>=0xC0)return 2;if(t>=0x70&&t<=0x7F&&a>=RAMSTART)return 1;return 0;}
static inline int incls(u32 o){return m4(o+13+nattr)==class_mc;}
static u32 pc_[16384*3];
X("pccl") void pccl(void){__builtin_memset(pc_,0,sizeof pc_);}
static u32 cptab(u32 o,u32 id,u32 nw){ if(region(o)!=1){aerr("[** Programming error: tried to find the \".\" of (something) **]");return 0;} u32 t=m4(o+(nw?4*(3+(nattr>>2)):16)); if(!t)return 0;
  // property tables are laid out at compile time, so (table,id) -> entry can be memoised
  id&=0xffff; u32*c=pc_+(((t>>1)*31^id*0x9E37u)&16383)*3; if(c[0]==t&&c[1]==id)return c[2];
  u32 r=bsearch_(id,2,t+4,10,m4(t),0,0); c[0]=t;c[1]=id;c[2]=r; return r;}
static u32 occl(u32 o,u32 c,u32 nw);
// Class membership and property addresses never change at run time, so both are memoised in
// dense tables indexed by object number: scanning "every X" then walks memory in order.
#define T_CROW ((u16*)0x100000)   /* class object number -> bit row */
#define T_PROW ((u16*)0x110000)   /* property id -> address row */
#define T_BITS ((u8*)0x140000)    /* 2 bits per object and class: known, member */
#define T_ADDR ((u32*)0x440000)   /* per object and property: 0 unknown, 1 none, 2 ask, else address */
#define BITS_SZ 0x300000
#define ADDR_SZ 0x7A0000
static u32 o0,nob,stride,ncr,npr,mcr,mpr;
static u32 inv,sft;
X("memocl") void memocl(void){__builtin_memset(pc_,0,sizeof pc_);__builtin_memset((void*)0x100000,0,0xBE0000);nob=0;ncr=npr=1;}
static void census(void){ // object table: same-sized records starting at Class
  if(nob||!class_mc||!nattr)return; stride=25+nattr; o0=class_mc; u32 n=0; if(stride!=32){nob=1;o0=0xffffffff;return;}
  while(n<32768&&o0+(n+1)*32<=ENDMEM&&m1(o0+n*32)==0x70)n++; nob=n; mcr=BITS_SZ/((n+3)>>2); if(mcr>65000)mcr=65000; mpr=ADDR_SZ/(n*4); if(mpr>65000)mpr=65000; }
#define OIX(o,i) u32 i=((o)-o0)>>5; if(((o)-o0)&31||i>=nob)
static u32 getprop(u32 o,u32 id,u32 nw){u32 cla=0; if(id&0xffff0000){cla=m4(classes_table+(id&0xffff)*4); if(!occl(o,cla,nw))return 0; id>>=16;o=cla;}
  u32 p=cptab(o,id,nw); if(!p)return 0; if(incls(o)&&!cla&&(id<indiv||id>=indiv+8))return 0; if(m4(selfp)!=o&&(m1(p+9)&1))return 0; return p;}
static u32 rapr_(u32 o,u32 id,u32 nw){u32 p=getprop(o,id,nw);return p?m4(p+4):0;}
static u32 raprm(u32 o,u32 id,u32 nw,u32 i){
  u32 w=T_PROW[id]; if(!w){if(npr>=mpr)return rapr_(o,id,nw); T_PROW[id]=w=npr++;}
  u32*e=T_ADDR+w*nob+i,v=*e; if(v>2)return v; if(v==1)return 0; u32 r=rapr_(o,id,nw);
  if(v==0){u32 cp=cptab(o,id,nw); *e=cp&&(m1(cp+9)&1)?2:r?r:1;} return r;}
static inline u32 rapr(u32 o,u32 id,u32 nw){ if(!(id>>16)){ if(!nob)census(); OIX(o,i); else {u32 w=T_PROW[id]; if(w){u32 v=T_ADDR[w*nob+i]; if(v>2)return v;} return raprm(o,id,nw,i);} } return rapr_(o,id,nw);}
static u32 occl_(u32 o,u32 c,u32 nw){u32 z=region(o); if(z==3)return c==string_mc; if(z==2)return c==routine_mc; if(z!=1)return 0;
  int meta=incls(o)||o==class_mc||o==string_mc||o==routine_mc||o==object_mc;
  if(c==class_mc)return meta; if(c==object_mc)return !meta; if(c==string_mc||c==routine_mc)return 0;
  if(!incls(c)){aerr("[** Programming error: tried to apply 'ofclass' with non-class **]");return 0;}
  u32 p=getprop(o,2,nw); if(!p)return 0; u32 l=m4(p+4); if(!l)return 0; u32 n=m2(p+2); for(u32 i=0;i<n;i++)if(m4(l+4*i)==c)return 1; return 0;}
static u32 occlm(u32 o,u32 c,u32 nw,u32 i,u32 k){
  u32 r=occl_(o,c,nw); if(!T_CROW[k]){ if(!incls(c)||c==class_mc||c==object_mc||ncr>=mcr)return r; T_CROW[k]=ncr++; }
  T_BITS[T_CROW[k]*((nob+3)>>2)+(i>>2)]|=(1|r<<1)<<((i&3)*2); return r;}
static inline u32 occl(u32 o,u32 c,u32 nw){ if(!nob)census(); OIX(o,i)return occl_(o,c,nw); OIX(c,k)return occl_(o,c,nw);
  u32 w=T_CROW[k]; if(w){u32 v=T_BITS[w*((nob+3)>>2)+(i>>2)]>>((i&3)*2); if(v&1)return (v>>1)&1;} return occlm(o,c,nw,i,k);}
#define A0 (ARGC>0?ARGS[0]:0)
#define A1 (ARGC>1?ARGS[1]:0)
#define DEF(n,e) X("acc" #n) u32 acc##n(u32 en,u32 fp,u32 sp){RV=(e);return 0;}
static u32 rvpr(u32 nw){u32 id=A1,a=rapr(A0,id,nw); if(!a){if(id>0&&id<indiv)return m4(cpv+4*id); aerr("[** Programming error: tried to read (something) **]");return 0;} return m4(a);}
static u32 oppr(u32 o,u32 id,u32 nw){u32 z=region(o); if(z==3)return id==indiv+6||id==indiv+7; if(z==2)return id==indiv+5; if(z!=1)return 0; if(id>=indiv&&id<indiv+8&&incls(o))return 1; return rapr(o,id,nw)!=0;}
static u32 rlpr(u32 nw){u32 p=getprop(A0,A1,nw);return p?4*m2(p+2):0;}
DEF(1,region(A0)) DEF(2,cptab(A0,A1,0)) DEF(3,rapr(A0,A1,0)) DEF(4,rlpr(0)) DEF(5,occl(A0,A1,0)) DEF(6,rvpr(0)) DEF(7,oppr(A0,A1,0))
DEF(8,cptab(A0,A1,1)) DEF(9,rapr(A0,A1,1)) DEF(10,rlpr(1)) DEF(11,occl(A0,A1,1)) DEF(12,rvpr(1)) DEF(13,oppr(A0,A1,1))
// table rows for constant property ids / classes, so compiled code can look them up inline
X("prow") u32 prow(u32 id){if(!nob)census(); if(nob<2||id>>16)return 0; if(!T_PROW[id]){if(npr>=mpr)return 0;T_PROW[id]=npr++;} return (u32)(T_ADDR+T_PROW[id]*nob);}
X("crow") u32 crow(u32 c){if(!nob)census(); if(nob<2)return 0; u32 k=(c-o0)>>5; if(((c-o0)&31)||k>=nob||!incls(c)||c==class_mc||c==object_mc)return 0; if(!T_CROW[k]){if(ncr>=mcr)return 0;T_CROW[k]=ncr++;} return (u32)(T_BITS+T_CROW[k]*((nob+3)>>2));}
X("nobj") u32 nobj(void){return nob;} X("obj0") u32 obj0(void){return o0;} X("indv") u32 indv(void){return indiv;}
// direct entry points used by the compiler when the callee is known at compile time
X("d1") u32 d1_(u32 a,u32 b){return region(a);} X("d3") u32 d3_(u32 a,u32 b){TICK return rapr(a,b,0);} X("d5") u32 d5_(u32 a,u32 b){TICK return occl(a,b,0);} 
static u32 rv(u32 o,u32 id,u32 nw){u32 a=rapr(o,id,nw); if(a)return m4(a); if(id>0&&id<indiv)return m4(cpv+4*id); aerr("[** Programming error: tried to read (something) **]");return 0;}
X("d6") u32 d6_(u32 a,u32 b){TICK return rv(a,b,0);} X("d7") u32 d7_(u32 a,u32 b){TICK return oppr(a,b,0);} X("d2_") u32 d2__(u32 a,u32 b){return cptab(a,b,0);} X("d4") u32 d4_(u32 a,u32 b){u32 p=getprop(a,b,0);return p?4*m2(p+2):0;}
X("d9") u32 d9_(u32 a,u32 b){return rapr(a,b,1);} X("d11") u32 d11_(u32 a,u32 b){return occl(a,b,1);} X("d12") u32 d12_(u32 a,u32 b){return rv(a,b,1);} X("d13") u32 d13_(u32 a,u32 b){return oppr(a,b,1);} X("d8") u32 d8_(u32 a,u32 b){return cptab(a,b,1);} X("d10") u32 d10_(u32 a,u32 b){u32 p=getprop(a,b,1);return p?4*m2(p+2):0;}
// ---- save support: page diff (undo) and XOR-RLE (Quetzal CMem)
#include <wasm_simd128.h>
// compare n bytes at a with the shadow at b page by page; changed pages are listed in out and copied to the shadow
X("pdiff") u32 pdiff(u32 a,u32 b,u32 n,u32 page,u32*out_){ u32 k=0; for(u32 p=0,o=0;o<n;p++,o+=page){ u32 len=n-o<page?n-o:page,i=0; v128_t*x=(v128_t*)(a+o),*y=(v128_t*)(b+o); u32 m=len>>6;
    for(;i<m;i++,x+=4,y+=4){ v128_t d=wasm_v128_or(wasm_v128_or(wasm_v128_xor(wasm_v128_load(x),wasm_v128_load(y)),wasm_v128_xor(wasm_v128_load(x+1),wasm_v128_load(y+1))),wasm_v128_or(wasm_v128_xor(wasm_v128_load(x+2),wasm_v128_load(y+2)),wasm_v128_xor(wasm_v128_load(x+3),wasm_v128_load(y+3)))); if(wasm_v128_any_true(d))break; }
    if(i<m||len&63){ __builtin_memcpy((void*)(b+o),(void*)(a+o),len); out_[k++]=p; } } return k;}
// table rows handed out to compiled code, so that code can be kept between sessions
X("getrows") u32 getrows(u32 w){return w?npr:ncr;} X("setrows") void setrows(u32 c,u32 p){ncr=c;npr=p;}
X("same") u32 same(u32 a,u32 b,u32 n){u64*x=(u64*)a,*y=(u64*)b;for(n>>=3;n--;)if(*x++!=*y++)return 0;return 1;}
