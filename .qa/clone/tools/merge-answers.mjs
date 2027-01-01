// Puts the answers of facts/open-questions.md into markets.jsonl.
// An answered question leaves the "tried" text; one that stays open keeps the word "question" there, so check.mjs still counts it.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('..', import.meta.url).pathname;
const rows = readFileSync(`${dir}facts/open-questions.md`, 'utf8')
  .split('\n')
  .filter((l) => l.startsWith('| M-'))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const by = new Map();
for (const [id, markets, question, state, answer, source] of rows)
  for (const m of markets.split(/,\s*/)) {
    const key = `${id} ${m}`;
    by.set(key, [...(by.get(key) ?? []), { question, state: state.replaceAll('*', ''), answer, source }]);
  }
const path = `${dir}markets.jsonl`;
let closed = 0;
const lines = readFileSync(path, 'utf8').trim().split('\n').map((l) => {
  const m = JSON.parse(l);
  for (const market of Object.keys(m.tried ?? {})) {
    const answers = by.get(`${m.id} ${market}`);
    if (!answers) continue;
    m.answers = { ...m.answers, [market]: answers };
    if (answers.every((a) => a.state.startsWith('answered'))) {
      m.tried[market] = m.tried[market].replace(/questions?/gi, 'asked, answered below');
      closed += 1;
    }
  }
  return JSON.stringify(m);
});
writeFileSync(path, `${lines.join('\n')}\n`);
console.log(`${by.size} questions read, ${closed} markets closed`);
