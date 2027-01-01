// Prints feature lines. node .qa/clone/tools/lines.mjs --part 2 --module lead,partner [--open built|checked] [--ids LEAD-4-001,LEAD-4-002] [--short]
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + 1]; };
const mods = arg('module')?.split(','), ids = arg('ids')?.split(','), part = arg('part'), open = arg('open');
let n = 0;
for (const file of readdirSync(`${root}features`)) {
  const mod = file.replace('.jsonl', '');
  if (mods && !mods.includes(mod)) continue;
  for (const l of readFileSync(`${root}features/${file}`, 'utf8').split('\n').filter((x) => x.trim())) {
    const f = JSON.parse(l);
    if (['drop', 'later', 'studio'].includes(f.ours)) continue;
    if (part && String(f.part) !== part) continue;
    if (ids && !ids.includes(f.id)) continue;
    if (open && f[open]) continue;
    n++;
    console.log(process.argv.includes('--short') ? `${f.id} ${f.what}` : `${f.id} [${f.kind}] ${f.what}\n   ${f.detail}${f.why ? `\n   why: ${f.why}` : ''}`);
  }
}
console.error(`${n} lines`);
