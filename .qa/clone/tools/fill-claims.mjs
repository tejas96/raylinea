// Fills claims.features from each line's `found`. Usage: node .qa/clone/tools/fill-claims.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const rows = (f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const claims = rows(`${root}claims.jsonl`);
const byId = new Map(claims.map((c) => [c.id, new Set()]));
const unknown = new Set();
for (const file of readdirSync(`${root}features`)) {
  for (const line of rows(`${root}features/${file}`)) {
    for (const id of [].concat(line.found ?? [])) {
      for (const m of String(id).match(/T-\d+/g) ?? []) {
        if (byId.has(m)) byId.get(m).add(line.id);
        else unknown.add(m);
      }
    }
  }
}
let open = 0;
for (const c of claims) {
  const set = new Set([...(c.features ?? []), ...byId.get(c.id)]);
  c.features = [...set];
  if (!c.features.length && !c.studio) { open++; console.log('no line:', c.id, c.module, c.says.slice(0, 90)); }
}
writeFileSync(`${root}claims.jsonl`, claims.map((c) => JSON.stringify(c)).join('\n') + '\n');
console.log({ claims: claims.length, without: open, unknown: [...unknown] });
