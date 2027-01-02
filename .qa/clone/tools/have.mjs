import { readFileSync } from 'node:fs';
const m=new Set(process.argv.slice(2));
for(const l of readFileSync('.qa/clone/claims.jsonl','utf8').trim().split('\n')){const c=JSON.parse(l);if(m.has(c.module)&&c.ours!=='studio')console.log(`${c.module} | ${c.says}`);}
