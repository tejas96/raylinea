// Reads the saved words file as TEXT (never runs it) into a plain object.
import { readFileSync, writeFileSync } from 'node:fs';
const [,, src, out] = process.argv;
const t = JSON.parse(readFileSync(src,'utf8'))[0].text; 
let i = t.indexOf('var e={') + 6;
const ws=()=>{while(/\s/.test(t[i]))i++;};
function str(){const q=t[i++];let s='';while(t[i]!==q){if(t[i]==='\\'){s+=t[i+1]==='n'?'\n':t[i+1];i+=2;}else s+=t[i++];if(i>t.length)throw Error('end');}i++;return s;}
function val(){ws();const c=t[i];if(c==='{')return obj();if(c==='[')return arr();if('`"\''.includes(c))return str();if(t.startsWith('JSON.parse(',i)){i+=11;ws();const q=str();ws();i++;return JSON.parse(q);}let s='';while(!',}]'.includes(t[i]))s+=t[i++];return s;}
function obj(){i++;const o={};for(;;){ws();if(t[i]==='}'){i++;return o;}if(t[i]===','){i++;continue;}let k;if('`"\''.includes(t[i]))k=str();else{k='';while(t[i]!==':')k+=t[i++];}ws();if(t[i]!==':')throw Error('at '+i+' '+t.slice(i-50,i+50));i++;o[k]=val();}}
function arr(){i++;const a=[];for(;;){ws();if(t[i]===']'){i++;return a;}if(t[i]===','){i++;continue;}a.push(val());}}
const o=obj();writeFileSync(out,JSON.stringify(o));
const count=v=>typeof v==='object'?Object.values(v).reduce((n,x)=>n+count(x),0):1;
const len=v=>JSON.stringify(v).length;
const rows=Object.entries(o).map(([k,v])=>[k,count(v),len(v)]).sort((a,b)=>b[2]-a[2]);
console.log('groups',rows.length,'texts',rows.reduce((n,r)=>n+r[1],0),'rest',JSON.stringify(t.slice(i,i+80)));
console.log(rows.map(r=>r.join(':')).join('  '));
