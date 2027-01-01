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

/** One language, as text that JSON reads: quicker for a browser and for the type check than code. */
function writeLanguage(code: string, words: PreparedWords): void {
  const text = quoted(JSON.stringify(words));
  writeIfNew(
    join(MADE, 'languages', `${code}.ts`),
    `${HEAD}import type { PreparedWords } from '../../prepared';\n\nexport const words: PreparedWords = JSON.parse(\n  ${text},\n);\n`,
  );
}

/** The files of languages that are in the list no more. Another run's draft beside them is left alone. */
function removeOthers(codes: readonly string[]): void {
  const folder = join(MADE, 'languages');
  if (!existsSync(folder)) return;
  for (const file of readdirSync(folder)) {
    const isOther = file.endsWith('.ts') && !codes.includes(file.slice(0, -'.ts'.length));
    if (isOther) rmSync(join(folder, file), { force: true });
  }
}

/** Each path is a plain text, so a bundler can put each language into a file of its own. */
function writeLoaders(codes: readonly string[]): void {
  const lines = codes.map((code) => `  ${quoted(code)}: () => import('./languages/${code}.js'),\n`);
  writeIfNew(
    join(MADE, 'loaders.ts'),
    `${HEAD}import type { UiLanguage } from '@raylinea/contracts';\nimport type { WordModule } from '../prepared';\n\nexport const LOADERS: Readonly<Record<UiLanguage, () => Promise<WordModule>>> = {\n${lines.join('')}};\n`,
  );
}

function typeOf(kind: Kind): string {
  if (kind === 'text') return 'string';
  if (kind === 'number') return 'number';
  if (kind === 'tag') return "'tag'";
  return [...kind.map(quoted), '(string & {})'].join(' | ');
}

/** Every name with its English over it, and the values it needs. */
function writeTypes(english: Lines): void {
  const plain: string[] = [];
  const rich: string[] = [];
  for (const name of askable(english)) {
    const text = english[name] ?? '';
    const values = Object.entries(valuesOf(text));
    const shape = values.map(([value, kind]) => `${quoted(value)}: ${typeOf(kind)}`).join('; ');
    const list = values.some(([, kind]) => kind === 'tag') ? rich : plain;
    list.push(
      `  /** ${text.replaceAll('*/', '* /')} */\n  ${quoted(name)}: ${shape === '' ? 'undefined' : `{ ${shape} }`};\n`,
    );
  }
  const body = (name: string, about: string, lines: string[]) =>
    `\n/** ${about} */\nexport interface ${name} {\n${lines.join('')}}\n`;
  writeIfNew(
    join(MADE, 'words.ts'),
    `${HEAD}${body('Words', 'Every word, and the values it needs.', plain)}${body('RichWords', 'Words with a tag in them, for bold or a link: `t.rich`.', rich)}`,
  );
}

export function writeMade(
  english: Lines,
  languages: Readonly<Record<string, PreparedWords>>,
): void {
  for (const [code, words] of Object.entries(languages)) writeLanguage(code, words);
  removeOthers(Object.keys(languages));
  writeLoaders(Object.keys(languages));
  writeTypes(english);
}
