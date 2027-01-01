import { readFileSync } from 'node:fs';
const S=process.argv[2];const w=JSON.parse(readFileSync(S+'/raw/words.json','utf8'));
const count=v=>typeof v==='object'?Object.values(v).reduce((n,x)=>n+count(x),0):1;
for(const name of process.argv.slice(3)){
  const where=readFileSync(`${S}/out/${name}.tsv`,'utf8').split('\n').map(l=>(l.split('|')[1]??'').trim().toLowerCase());
  const text=readFileSync(`${S}/words/${name}.txt`,'utf8');const groups=[...text.matchAll(/^## (.+)$/gm)].map(m=>m[1]);
  const none=[];
  for(const g of groups){
    if(!where.some(x=>x.split(/[.,\s/]/)[0]===g.toLowerCase())){none.push(`${g}:${count(w[g])} (whole group)`);continue;}
    for(const [k,v] of Object.entries(w[g]))if(typeof v==='object'&&count(v)>=5&&!where.some(x=>x.includes(g.toLowerCase())&&x.includes(k.toLowerCase())))none.push(`${g}.${k}:${count(v)}`);}
  console.log(`== ${name}: sub-groups with 5+ texts and no claim of that name: ${none.length}\n  ${none.join('  ')}`);}
