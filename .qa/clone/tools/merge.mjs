// node merge.mjs <scratch> : brings the helpers' lines into pages.jsonl and claims.jsonl
import { readFileSync, writeFileSync, existsSync, readdirSync, appendFileSync } from 'node:fs';
const S=process.argv[2], O='.qa/clone/';
const MODS=new Set('platform todo lead quote proposal ci project schedule subsidy survey stock money accounts partner plan hr service monitoring portal inbox automation approval settings catalog integration ai design'.split(' '));
const KIND=new Set(['page','tab','dialog','panel','menu','paper','portal']);
const START={sell:1001,papers:2001,work:3001,money:4001,after:5001,hr:6001,general:7001};
const rd=f=>readFileSync(O+f,'utf8').trim().split('\n').map(l=>JSON.parse(l));
const wr=(f,r)=>writeFileSync(O+f,r.map(x=>JSON.stringify(x)).join('\n')+'\n');
const bad=[];
const claims=rd('claims.jsonl');const ids=new Set(claims.map(c=>c.id));
for(const [name,start] of Object.entries(START)){const f=`${S}/out/${name}.tsv`;if(!existsSync(f)){console.log('missing',name);continue;}
  if(ids.has(`T-${start}`)){console.log('already in',name);continue;}
  let n=start;const seen=new Set();
  for(const l of readFileSync(f,'utf8').split('\n')){if(!l.trim())continue;const p=l.split('|').map(x=>x.trim());
    if(p.length!==3||!MODS.has(p[0])||!p[2]){bad.push(`${name}: ${l.slice(0,140)}`);continue;}
    const k=p[0]+p[2].toLowerCase();if(seen.has(k))continue;seen.add(k);
    claims.push({id:`T-${n++}`,module:p[0],source:'words',where:p[1],says:p[2],features:[],...(p[0]==='design'?{ours:'studio'}:{})});}
  console.log(name,n-start);}
wr('claims.jsonl',claims);
const pf=S+'/out/pages.tsv';
if(process.argv[3]==='pages'&&existsSync(pf)){const pages=rd('pages.jsonl');const KEY=m=>m.toUpperCase();const max={};
  for(const p of pages){const m=p.id.match(/^P-([A-Z]+)-0-(\d+)$/);if(m)max[m[1]]=Math.max(max[m[1]]??0,+m[2]);}
  const have=new Set(pages.map(p=>p.url+'|'+p.name.toLowerCase()));const pageAt=new Map(pages.filter(p=>p.kind==='page').map(p=>[p.url.replace(/<[^>]*>/g,':id'),p]));let n=0,u=0;
  for(const l of readFileSync(pf,'utf8').split('\n')){if(!l.trim())continue;const [m,url,name,kind,from,note='']=l.split('|').map(x=>x.trim());
    if(!MODS.has(m)||!KIND.has(kind)||!name){bad.push('pages: '+l.slice(0,140));continue;}
    if(kind==='page'&&pageAt.has(url)){const t=pageAt.get(url);if(note&&!t.note){t.note=note;u++;}continue;}
    if(have.has(url+'|'+name.toLowerCase()))continue;have.add(url+'|'+name.toLowerCase());
    max[KEY(m)]=(max[KEY(m)]??0)+1;n++;
    pages.push({id:`P-${KEY(m)}-0-${String(max[KEY(m)]).padStart(2,'0')}`,module:m,url,name,kind,from,walks:[],blocked:null,...(note?{note}:{})});}
  wr('pages.jsonl',pages);console.log('new pages',n,'notes',u);}
console.log('bad lines',bad.length);console.log(bad.slice(0,30).join('\n'));
