// Marks lines. Builder: node .qa/clone/tools/mark.mjs built --where "apps/web/features/leads" --ids LEAD-4-001,LEAD-4-002
// Checker: node .qa/clone/tools/mark.mjs checked --proof "opened /leads, dragged a card, reload kept it" --ids LEAD-4-026
// A links line (L-…) takes the same two words. Undo: add --undo. Only mark what you really built or really saw working.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const word = process.argv[2];
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + 1]; };
const ids = new Set((arg('ids') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
const undo = process.argv.includes('--undo');
const text = arg(word === 'built' ? 'where' : 'proof');
if (!['built', 'checked'].includes(word) || !ids.size || (!undo && !text)) { console.error('wrong use: read the top of this file'); process.exit(2); }
const now = new Date().toISOString().slice(0, 16);
const files = [...readdirSync(`${root}features`).map((f) => `features/${f}`), 'links.jsonl'];
const met = new Set();
for (const file of files) {
  const rows = readFileSync(root + file, 'utf8').split('\n').filter((l) => l.trim());
  let hit = false;
  const out = rows.map((l) => {
    const f = JSON.parse(l);
    if (!ids.has(f.id)) return l;
    met.add(f.id); hit = true;
    f[word] = undo ? null : word === 'built' ? { at: now, where: text } : { at: now, proof: text };
    if (word === 'checked' && !undo && file === 'links.jsonl') { f.tried = text; f.when = 'at once'; }
    return JSON.stringify(f);
  });
  if (hit) writeFileSync(root + file, out.join('\n') + '\n');
}
const lost = [...ids].filter((i) => !met.has(i));
console.log(`${met.size} marked ${word}${lost.length ? `; NOT FOUND: ${lost.join(', ')}` : ''}`);
