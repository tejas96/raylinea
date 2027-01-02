import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { LANGUAGES, packLabels, type UiLanguage } from '@raylinea/domain';
import { ALL_PACKS } from '@raylinea/domain/packs';

/** The word files, `words/<code>.json`: an area, then a name, then its text; and `from` at the end. */

const WORDS = join(__dirname, '..', 'words');
const FROM = 'from';
/** Full names (`timeline.today`) and what stands behind each. */
export type Lines = Readonly<Record<string, string>>;

export interface WordFile {
  readonly words: Lines;
  /** For each word, the English it was made from, as a short hash. Only this tool writes it. */
  readonly from: Lines;
}

export const hashOf = (english: string) =>
  createHash('sha256').update(english).digest('base64url').slice(0, 6);

/** Words of an area that are on every page. The tool finds them, and a build only reads the list. */
const EVERYWHERE = join(__dirname, '..', 'everywhere.json');

export const readEverywhere = (): readonly string[] =>
  existsSync(EVERYWHERE) ? (JSON.parse(readFileSync(EVERYWHERE, 'utf8')) as string[]) : [];

export function writeEverywhere(names: readonly string[]): void {
  writeIfNew(EVERYWHERE, `${JSON.stringify(names, null, 2)}\n`);
}

const pathOf = (code: string) => join(WORDS, `${code}.json`);

/** One file for each language of the list, and no other. */
export function strayFiles(): string[] {
  // A computer can leave a file of its own here, which git never shows.
  const files = readdirSync(WORDS)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -'.json'.length));
  return [
    ...files
      .filter((code) => !Object.hasOwn(LANGUAGES, code))
      .map((code) => `words/${code}.json has no line in LANGUAGES`),
    ...Object.keys(LANGUAGES)
      .filter((code) => !files.includes(code))
      .map((code) => `LANGUAGES has ${code}, and there is no words/${code}.json`),
  ];
}

export function readWords(code: UiLanguage): WordFile {
  const { [FROM]: from = {}, ...areas } = JSON.parse(readFileSync(pathOf(code), 'utf8')) as Record<
    string,
    Lines
  >;
  const words = Object.entries(areas).flatMap(([area, lines]) =>
    Object.entries(lines).map(([name, text]) => [`${area}.${name}`, text]),
  );
  return { words: Object.fromEntries(words), from };
}

/** The English of every word: what `en.json` says, and the labels the market packs declare. */
export function englishOf(source: WordFile): Lines {
  const labels = ALL_PACKS.flatMap((pack) => Object.entries(packLabels(pack)));
  return {
    ...source.words,
    ...Object.fromEntries(labels.map(([name, label]) => [name, label.en])),
  };
}

const sorted = (lines: Lines): Lines =>
  Object.fromEntries(Object.entries(lines).sort(([a], [b]) => (a < b ? -1 : 1)));

/** The file as the tool writes it: names in order, `from` last. */
function textOf({ words, from }: WordFile): string {
  const areas: Record<string, Record<string, string>> = {};
  for (const [name, text] of Object.entries(sorted(words))) {
    const dot = name.indexOf('.');
    const area = name.slice(0, dot);
    areas[area] = { ...areas[area], [name.slice(dot + 1)]: text };
  }
  const kept = Object.keys(from).length === 0 ? areas : { ...areas, [FROM]: sorted(from) };
  return `${JSON.stringify(kept, null, 2)}\n`;
}

export function isTidy(code: UiLanguage, file: WordFile): boolean {
  return readFileSync(pathOf(code), 'utf8') === textOf(file);
}

export function writeWords(code: UiLanguage, file: WordFile): void {
  writeIfNew(pathOf(code), textOf(file));
}

/** Two tasks can run the tool at once, so a file is never seen half written. */
export function writeIfNew(path: string, text: string): void {
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return;
  mkdirSync(dirname(path), { recursive: true });
  const draft = `${path}.${process.pid}`;
  writeFileSync(draft, text);
  renameSync(draft, path);
}
