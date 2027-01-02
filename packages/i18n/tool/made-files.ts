import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { PreparedWords } from '../src/prepared';
import { type Kind, valuesOf } from './message';
import { askable } from './prepare';
import { type Lines, writeIfNew } from './word-files';

/** What the tool makes from the word files: `src/made/`, never committed and never edited. */
const MADE = join(__dirname, '..', 'src', 'made');
const HEAD = '// Made by `pnpm words` from `words/`. Do not edit.\n';
const quoted = (text: string) => `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;

/** One pack of one language, as text that JSON reads: quicker for a browser and the type check than code. */
function writePack(folder: string, file: string, words: PreparedWords): void {
  const text = quoted(JSON.stringify(words));
  const up = folder === 'languages' ? '../../' : '../../../';
  writeIfNew(
    join(MADE, folder, `${file}.ts`),
    `${HEAD}import type { PreparedWords } from '${up}prepared';\n\nexport const words: PreparedWords = JSON.parse(\n  ${text},\n);\n`,
  );
}

/** What is in a folder and was not made this time. Another run's draft beside it is left alone. */
function removeOthers(folder: string, names: readonly string[]): void {
  const path = join(MADE, folder);
  if (!existsSync(path)) return;
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const isMade = entry.isDirectory() || entry.name.endsWith('.ts');
    if (isMade && !names.includes(entry.name.replace(/\.ts$/, ''))) {
      rmSync(join(path, entry.name), { recursive: true, force: true });
    }
  }
}

const loaderOf = (path: string) => `() => import('${path}.js')`;

/** Each path is a plain text, so a bundler can put each pack of each language into a file of its own. */
function writeLoaders(codes: readonly string[], packs: readonly string[]): void {
  const languages = codes.map((code) => `  ${quoted(code)}: ${loaderOf(`./languages/${code}`)},\n`);
  const areas = codes.map((code) => {
    const lines = packs.map((pack) => `    ${pack}: ${loaderOf(`./areas/${code}/${pack}`)},\n`);
    return `  ${quoted(code)}: {\n${lines.join('')}  },\n`;
  });
  writeIfNew(
    join(MADE, 'loaders.ts'),
    `${HEAD}import type { UiLanguage } from '@raylinea/contracts';\nimport type { WordModule } from '../prepared';\nimport type { Packs } from './words';\n\ntype Load = () => Promise<WordModule>;\n\n/** What every page has with it. */\nexport const LOADERS: Readonly<Record<UiLanguage, Load>> = {\n${languages.join('')}};\n\n/** What a part of the product asks for. */\nexport const AREA_LOADERS: Readonly<Record<UiLanguage, Readonly<Record<keyof Packs, Load>>>> = {\n${areas.join('')}};\n`,
  );
}

function typeOf(kind: Kind): string {
  if (kind === 'text') return 'string';
  if (kind === 'number') return 'number';
  if (kind === 'tag') return "'tag'";
  return [...kind.map(quoted), '(string & {})'].join(' | ');
}

const interfaceOf = (pack: string) => `${pack.charAt(0).toUpperCase()}${pack.slice(1)}`;

interface Lists {
  readonly plain: string[];
  readonly rich: string[];
}

/** Every name with its English over it, and the values it needs: by pack, and all together. */
function writeTypes(english: Lines, packs: readonly string[], packed: PackOf): void {
  const lists = new Map<string, Lists>(
    ['common', ...packs].map((pack) => [pack, { plain: [], rich: [] }]),
  );
  for (const name of askable(english)) {
    const text = english[name] ?? '';
    const values = Object.entries(valuesOf(text));
    const shape = values.map(([value, kind]) => `${quoted(value)}: ${typeOf(kind)}`).join('; ');
    const list = lists.get(packed(name) ?? 'common');
    const isRich = values.some(([, kind]) => kind === 'tag');
    (isRich ? list?.rich : list?.plain)?.push(
      `  /** ${text.replaceAll('*/', '* /')} */\n  ${quoted(name)}: ${shape === '' ? 'undefined' : `{ ${shape} }`};\n`,
    );
  }
  const own = [...lists].map(
    ([pack, { plain, rich }]) =>
      `\nexport interface ${interfaceOf(pack)}Words {\n${plain.join('')}}\n\nexport interface ${interfaceOf(pack)}Rich {\n${rich.join('')}}\n`,
  );
  const all = (kind: string) =>
    [...lists.keys()].map((pack) => `    ${interfaceOf(pack)}${kind}`).join(',\n');
  const named = (kind: string) =>
    packs.map((pack) => `  ${pack}: ${interfaceOf(pack)}${kind};\n`).join('');
  writeIfNew(
    join(MADE, 'words.ts'),
    `${HEAD}${own.join('')}\n/** Every word, and the values it needs. */\nexport interface Words\n  extends\n${all('Words')} {}\n\n/** Words with a tag in them, for bold or a link: \`t.rich\`. */\nexport interface RichWords\n  extends\n${all('Rich')} {}\n\n/** What a part of the product asks for by name. */\nexport interface Packs {\n${named('Words')}}\n\nexport interface RichPacks {\n${named('Rich')}}\n`,
  );
}

type PackOf = (name: string) => string | null;

export function writeMade(
  english: Lines,
  languages: Readonly<Record<string, PreparedWords>>,
  packed: PackOf,
): void {
  const packs = [...new Set(Object.keys(english).flatMap((name) => packed(name) ?? []))].sort();
  const partOf = (words: PreparedWords, pack: string | null) =>
    Object.fromEntries(Object.entries(words).filter(([name]) => packed(name) === pack));
  for (const [code, words] of Object.entries(languages)) {
    writePack('languages', code, partOf(words, null));
    for (const pack of packs) writePack(join('areas', code), pack, partOf(words, pack));
    removeOthers(join('areas', code), packs);
  }
  removeOthers('languages', Object.keys(languages));
  removeOthers('areas', Object.keys(languages));
  writeLoaders(Object.keys(languages), packs);
  writeTypes(english, packs, packed);
}
