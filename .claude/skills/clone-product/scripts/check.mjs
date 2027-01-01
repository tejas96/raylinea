#!/usr/bin/env node
// Counts the lines of the clone list and names what is broken or missing.
// node check.mjs <folder> [--module stock] [--done]
// Exit 1: a broken or deleted line. With --done also: anything still open.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const args = process.argv.slice(2);
const folder = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--module');
const only = args.includes('--module') ? args[args.indexOf('--module') + 1] : null;
const mustBeDone = args.includes('--done');
if (!folder || !existsSync(folder)) {
  console.error('Give the folder of the list: node check.mjs .qa/clone');
  process.exit(2);
}

const KINDS = {
  page: ['page', 'tab', 'dialog', 'panel', 'menu', 'paper', 'portal'],
  feature: [
    'action',
    'field',
    'view',
    'status',
    'rule',
    'message',
    'paper',
    'right',
    'setting',
    'auto',
  ],
  ours: ['', 'keep', 'better', 'new', 'studio', 'later', 'drop'],
  when: ['at once', 'after reload', 'next day', 'never', 'not tried'],
  seen: ['yes', 'part', 'no'],
  walk: ['code', 'pages', 'people'],
  source: [
    'lesson',
    'app',
    'price',
    'site',
    'guide',
    'menu',
    'search',
    'help',
    'words',
    'right',
    'address',
  ],
};
const ACTS = ['action', 'status', 'auto', 'setting', 'right'];
const TEST_MARKETS = 3;

const broken = [];
const read = (file) => {
  const path = join(folder, file);
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split('\n')
    .flatMap((text, i) => {
      if (!text.trim()) return [];
      try {
        return [{ ...JSON.parse(text), at: `${file}:${i + 1}` }];
      } catch {
        broken.push(`${file}:${i + 1} is not one JSON object`);
        return [];
      }
    });
};

const featureFolder = join(folder, 'features');
const modules = existsSync(featureFolder)
  ? readdirSync(featureFolder).filter((f) => f.endsWith('.jsonl'))
  : [];
const pages = read('pages.jsonl');
const claims = read('claims.jsonl');
const links = read('links.jsonl');
const markets = read('markets.jsonl');
const features = modules.flatMap((f) =>
  read(join('features', f)).map((line) => ({ ...line, module: basename(f, '.jsonl') })),
);

const ids = new Map();
for (const line of [...pages, ...claims, ...links, ...markets, ...features]) {
  if (!line.id) broken.push(`${line.at} has no id`);
  else if (ids.has(line.id))
    broken.push(`${line.id} is used twice: ${ids.get(line.id)} and ${line.at}`);
  else ids.set(line.id, line.at);
}
const has = (set) => new Set(set.map((l) => l.id));
const known = {
  claim: has(claims),
  page: has(pages),
  feature: has(features),
  link: has(links),
  market: has(markets),
};

// Every id that was ever committed must still have its line.
{
  let past = '';
  try {
    // Only the files that hold lines: a fact file (`facts/library.jsonl`) has ids of its own.
    const own = ['pages', 'claims', 'links', 'markets'].map((f) => `${f}.jsonl`);
    const where = [...own, 'features/*.jsonl'];
    past = execFileSync('git', ['-C', folder, 'log', '-p', '--format=', '--', ...where], {
      encoding: 'utf8',
      maxBuffer: 1 << 30,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    // No commit yet.
  }
  const were = new Set([...past.matchAll(/^\+\{.*?"id":\s*"([^"]+)"/gm)].map((m) => m[1]));
  for (const id of were) if (!ids.has(id)) broken.push(`${id} was deleted: bring the line back`);
}

const marketsOf = (f) =>
  Array.isArray(f.market) ? f.market : f.market && f.market !== 'all' ? [f.market] : [];
const need = (line, ok, text) => ok || broken.push(`${line.id ?? line.at}: ${text}`);

for (const p of pages) {
  need(p, KINDS.page.includes(p.kind), `kind "${p.kind}" is not known`);
  need(p, p.module && p.name, 'needs module and name');
  for (const w of p.walks ?? []) need(p, KINDS.walk.includes(w), `walk "${w}" is not known`);
}
for (const c of claims) {
  need(c, KINDS.source.includes(c.source), `source "${c.source}" is not known`);
  for (const f of c.features ?? [])
    need(c, known.feature.has(f), `points to ${f}, which has no line`);
}
for (const f of features) {
  need(f, KINDS.feature.includes(f.kind), `kind "${f.kind}" is not known`);
  need(f, f.what && f.detail, 'needs what and detail');
  need(f, KINDS.ours.includes(f.ours ?? ''), `ours "${f.ours}" is not known`);
  need(f, f.ours === 'new' || known.page.has(f.page), `page ${f.page} has no line`);
  need(f, !['better', 'later', 'drop', 'new'].includes(f.ours) || f.why, `${f.ours} needs a why`);
  need(f, KINDS.seen.includes(f.seen) || f.ours === 'new', `seen "${f.seen}" is not known`);
  need(
    f,
    !['keep', 'better'].includes(f.ours) || f.seen === 'yes' || f.accepted,
    'is judged, and nobody saw it working',
  );
  for (const by of f.found ?? [])
    need(f, KINDS.walk.includes(by) || known.claim.has(by), `found by "${by}", which is not known`);
  const twin = /^same as (\S+)/i.exec(f.why ?? '')?.[1];
  need(f, !twin || known.feature.has(twin), `same as ${twin}, which has no line`);
  for (const m of marketsOf(f)) need(f, known.market.has(m), `market ${m} has no line`);
  need(f, !f.checked || f.checked.proof, 'checked needs a proof');
  for (const l of f.links ?? [])
    need(f, l === 'none' || known.link.has(l), `link ${l} has no line`);
}
for (const l of links) {
  need(l, known.feature.has(l.does), `does ${l.does}, which has no line`);
  need(l, known.feature.has(l.changes), `changes ${l.changes}, which has no line`);
  need(l, KINDS.when.includes(l.when), `when "${l.when}" is not known`);
  need(l, !l.checked || l.checked.proof, 'checked needs a proof');
}

const studio = (line) => line.ours === 'studio';
const mine = (line) => (!only || line.module === only) && !studio(line);
const counted = features.filter((f) => !only || f.module === only);
const ours = counted.filter((f) => !['studio', 'later', 'drop'].includes(f.ours));
const ourIds = has(ours);
const ourLinks = links.filter((l) => ourIds.has(l.does) || ourIds.has(l.changes));
const myClaims = claims.filter(mine);
const sure = new Set(
  features.filter((f) => f.seen === 'yes' || f.ours === 'new' || f.accepted).map((f) => f.id),
);
const left = counted.filter((f) => ['later', 'drop'].includes(f.ours));
const withFeature = new Set(features.map((f) => f.page));
const metPeople = new Set(pages.filter((p) => p.walks?.includes('people')).map((p) => p.module));

const open = {
  'parts of the map that are empty': [
    ...(pages.length ? [] : [{ id: 'pages' }]),
    ...(claims.length ? [] : [{ id: 'claims' }]),
  ],
  'modules with no walk by people': [...new Set(pages.filter(mine).map((p) => p.module))]
    .filter((m) => !metPeople.has(m))
    .map((id) => ({ id })),
  'pages walked, and no feature written': pages.filter(
    (p) => mine(p) && p.walks?.length && !withFeature.has(p.id),
  ),
  'pages not opened by the page walk and one more': pages.filter(
    (p) => mine(p) && !p.blocked && !((p.walks ?? []).includes('pages') && p.walks.length > 1),
  ),
  'pages blocked': pages.filter((p) => mine(p) && p.blocked && !p.accepted),
  'claims with no feature': myClaims.filter((c) => !(c.features ?? []).length),
  'claims whose feature nobody saw working': myClaims.filter(
    (c) => (c.features ?? []).length && !c.features.some((f) => sure.has(f)),
  ),
  'features nobody saw working': ours.filter((f) => !sure.has(f.id)),
  'links only read about, not tried': ourLinks.filter((l) => !l.tried),
  'actions whose links nobody looked at': ours.filter(
    (f) => ACTS.includes(f.kind) && !(f.links ?? []).length,
  ),
  'features not judged': counted.filter((f) => !f.ours),
  'later or drop without the yes of the owner': left.filter(
    (f) => !/^(owner|wrong:|same as )/i.test(f.why ?? ''),
  ),
  'features with no market answer': ours.filter((f) => f.market !== 'all' && !marketsOf(f).length),
  'market ideas tried on fewer than three markets': markets.filter(
    (m) => Object.keys(m.tried ?? {}).length < TEST_MARKETS,
  ),
  'market facts still a question': markets.filter((m) =>
    Object.values(m.tried ?? {}).some((t) => /question/i.test(t)),
  ),
  'features not built': ours.filter((f) => !f.built),
  'features not checked': ours.filter((f) => !f.checked),
  'links not checked': ourLinks.filter((l) => !l.checked),
};

const say = (name, n) => console.log(`${String(n).padStart(6)}  ${name}`);
console.log(only ? `Module: ${only}` : 'All modules');
say('pages', pages.filter(mine).length);
say('claims', myClaims.length);
say('features', counted.length);
say('links', ourLinks.length);
say('market ideas', markets.length);
say('left to our own studio', [...pages, ...claims, ...features].filter(studio).length);
if (!only)
  for (const m of modules) {
    const name = basename(m, '.jsonl');
    const all = features.filter((f) => f.module === name);
    console.log(
      `        ${name}: ${all.length} features, ${all.filter((f) => f.checked).length} checked`,
    );
  }
console.log('\nStill open');
for (const [name, lines] of Object.entries(open)) {
  say(name, lines.length);
  if (lines.length && lines.length <= 12)
    console.log(`        ${lines.map((l) => l.id).join(', ')}`);
}
if (left.length) {
  console.log(`\nLeft out: ${left.length}`);
  for (const f of left) console.log(`        ${f.id} ${f.ours}: ${f.what} (${f.why})`);
}
if (broken.length) console.log(`\nBroken lines: ${broken.length}\n  ${broken.join('\n  ')}`);

const isOpen = Object.values(open).some((lines) => lines.length);
process.exit(broken.length || (mustBeDone && isOpen) ? 1 : 0);
