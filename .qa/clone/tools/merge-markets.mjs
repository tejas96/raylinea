// node tools/merge-markets.mjs facts/markets-x.jsonl   (run in .qa/clone)
// New ideas are added once. A line with "for" adds its facts to an old idea and never removes text.
import fs from 'node:fs';
const read = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const all = read('markets.jsonl');
const byId = new Map(all.map((x) => [x.id, x]));
let added = 0, filled = 0, skipped = 0;
for (const line of read(process.argv[2])) {
  if (!line.for) {
    if (byId.has(line.id)) { skipped++; continue; }
    all.push(line); byId.set(line.id, line); added++; continue;
  }
  const old = byId.get(line.for);
  if (!old) throw new Error(`no idea ${line.for}`);
  if ((old.merged ?? []).includes(process.argv[2])) { skipped++; continue; }
  old.tried ??= {};
  for (const [market, text] of Object.entries(line.tried ?? {})) {
    const before = old.tried[market];
    // A question that is answered now stays readable, but no longer counts as open.
    const kept = before && !/question/i.test(text) ? before.replace(/question\s*:?/gi, 'asked before:') : before;
    old.tried[market] = kept ? `${kept} | ${text}` : text;
  }
  old.sources = [...new Set([...(old.sources ?? []), ...(line.sources ?? [])])];
  old.merged = [...(old.merged ?? []), process.argv[2]];
  filled++;
}
fs.writeFileSync('markets.jsonl', all.map((x) => JSON.stringify(x)).join('\n') + '\n');
console.log({ added, filled, skipped, total: all.length });
