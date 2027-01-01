// Takes links-*.jsonl and uses-*.jsonl into links.jsonl and the feature lines, and adds the shared rows.
import { existsSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const rows = (f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const save = (f, r) => writeFileSync(f, r.map((x) => JSON.stringify(x)).join('\n') + '\n');
const base = { when: 'not tried', tried: '', built: null, checked: null };
const shared = [
  { id: 'L-ALL-LOG', does: 'SETTINGS-4-001', changes: 'APPROVAL-4-016', how: 'the change stands in the log and on the record’s history, with old and new value' },
  { id: 'L-ALL-TIMELINE', does: 'LEAD-4-001', changes: 'LEAD-4-042', how: 'the action stands on the timeline of the customer' },
  { id: 'L-ALL-NOTICE', does: 'TODO-4-008', changes: 'PLATFORM-4-008', how: 'the right person gets a line under the bell, and nobody else' },
  { id: 'L-ALL-HOME', does: 'LEAD-4-026', changes: 'PLATFORM-4-022', how: 'home and its figures show the change at once' },
  { id: 'L-ALL-AUTO', does: 'LEAD-4-001', changes: 'AUTOMATION-4-015', how: 'an automation or a task rule can start on it' },
  { id: 'L-ALL-RIGHT', does: 'SETTINGS-4-017', changes: 'PLATFORM-4-009', how: 'menu, page, search, export and server all obey the right' },
].map((r) => ({ ...r, ...base }));
const links = rows(`${root}links.jsonl`);
const have = new Set(links.map((l) => l.id));
for (const r of shared) if (!have.has(r.id)) { links.push(r); have.add(r.id); }
const uses = new Map();
const used = [];
for (const f of readdirSync(root)) {
  if (/^links-.*\.jsonl$/.test(f)) { for (const r of rows(root + f)) if (!have.has(r.id)) { links.push(r); have.add(r.id); } used.push(f); }
  if (/^uses-.*\.jsonl$/.test(f)) { for (const r of rows(root + f)) uses.set(r.id, r.links); used.push(f); }
}
save(`${root}links.jsonl`, links);
let n = 0; const lost = new Set();
for (const f of readdirSync(`${root}features`)) {
  const list = rows(`${root}features/${f}`);
  for (const x of list) {
    const u = uses.get(x.id);
    if (!u) continue;
    for (const l of u) if (l !== 'none' && !have.has(l)) lost.add(l);
    x.links = [...new Set([...(x.links ?? []), ...u])]; n++;
  }
  save(`${root}features/${f}`, list);
}
for (const f of used) if (existsSync(root + f)) rmSync(root + f);
console.log({ links: links.length, lines: n, lost: [...lost] });
