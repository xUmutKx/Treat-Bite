// Headless test runner: node tools/run.mjs game.ulx|gblorb [script.txt]
import fs from 'fs';import {VM} from '../web/js/vm.js';import {Glk} from '../web/js/glk.js';
let f=new Uint8Array(fs.readFileSync(process.argv[2]));const dv=new DataView(f.buffer,f.byteOffset,f.length);
if(dv.getUint32(0)===0x464F524D){let p=12;while(p<f.length){const t=dv.getUint32(p),l=dv.getUint32(p+4);if(t===0x474C554C){f=f.slice(p+8,p+8+l);break}p+=8+l+(l&1)}}
const cmds=process.argv[3]?fs.readFileSync(process.argv[3],'utf8').split('\n').filter(x=>x):[];
const files=new Map();let out='';const q=!!process.env.QUIET;
const host={files,persist(){},timer(){},image:()=>({w:100,h:100}),resource:()=>null,ui(m){if(m.c)for(const c of m.c)for(const o of c.ops||[])if(o.t!==undefined)out+=o.t}};
const glk=new Glk(host,{w:800,h:600,cw:8,ch:16,bw:8,bh:16});const vm=new VM(new WebAssembly.Module(fs.readFileSync(new URL('../web/js/rt.wasm',import.meta.url))),f,glk);glk.attach(vm);
const T=performance.now();let t=T;const times=[];let r=vm.run();let n=0;
while(r==='wait'&&!glk.exited){
  times.push(performance.now()-t);if(!q)process.stdout.write(out);out='';
  let ev=null,v=0;if(glk.prompt){v=glk.prompted('save');}
  else{for(const w of glk.win.values()){if(w.line){if(n>=cmds.length){r='x';break}ev=glk.input({k:'line',id:w.id,text:cmds[n++]});break}if(w.char){ev=glk.input({k:'char',id:w.id,key:' '});break}}if(r==='x'||!ev)break;glk.deliver(ev)}
  t=performance.now();vm.resume(v);r=vm.run();
}
glk.update();if(!q)process.stdout.write(out);
times.sort((a,b)=>a-b);console.error('\n',n,'komut, toplam',(performance.now()-T).toFixed(0),'ms; medyan',times[times.length>>1]?.toFixed(2),'max',times.at(-1)?.toFixed(1),JSON.stringify(vm.stat));
