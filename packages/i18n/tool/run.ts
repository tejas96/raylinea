import { directionOf, UI_LANGUAGES, type UiLanguage, wholeLanguageOf } from '@raylinea/domain';
import { writeMade } from './made-files';
import { packOf } from './packs';
import { askable, type Prepared, prepare, preparedOver, prepareEnglish, sourceOf } from './prepare';
import {
  englishOf,
  hashOf,
  isTidy,
  type Lines,
  readEverywhere,
  readWords,
  strayFiles,
  type WordFile,
  writeEverywhere,
  writeWords,
} from './word-files';
import { everywhereIn, unusedIn } from './word-uses';

/**
 * `pnpm words`                          tidies the files, makes what the apps read, and reports
 * `pnpm words checked <language> <name…>` says an old translation is still right; `all` for each language
 * `pnpm words check`                    for CI: writes no word file, and refuses one that is not tidy
 * `make`                                the same with no report: what a build runs first
 */
const SOURCE = 'en' satisfies UiLanguage;
const OTHERS = UI_LANGUAGES.filter((code) => code !== SOURCE);
const SHOWN = 20;

function refuse(what: string, lines: readonly string[]): void {
  if (lines.length === 0) return;
  console.error(`words: ${what}\n  ${lines.join('\n  ')}`);
  process.exit(1);
}

/** `from` for each line that has none, and none for a line that is gone. */
function tidied(english: Lines, file: WordFile): WordFile {
  const from = Object.entries(file.words).flatMap(([name, text]) => {
    const source = sourceOf(english, name);
    if (text.trim() === '') return [];
    const made = file.from[name] ?? (source === undefined ? undefined : hashOf(source));
    return made === undefined ? [] : [[name, made]];
  });
  return { words: file.words, from: Object.fromEntries(from) };
}

function checked(english: Lines, file: WordFile, names: readonly string[]): WordFile {
  const now = names.flatMap((name) => {
    const source = sourceOf(english, name);
    return source === undefined || file.words[name] === undefined ? [] : [[name, hashOf(source)]];
  });
  return { words: file.words, from: { ...file.from, ...Object.fromEntries(now) } };
}

const listed = (what: string, names: readonly string[]) =>
  names.length === 0
    ? []
    : [
        `    ${names.length} ${what}: ${names.slice(0, SHOWN).join(', ')}${names.length > SHOWN ? ' …' : ''}`,
      ];

function report(english: Lines, languages: ReadonlyMap<UiLanguage, Prepared>): void {
  const all = Object.keys(english).length;
  const lines = OTHERS.flatMap((code) => {
    const { missing = [], old = [], unused = [] } = languages.get(code) ?? {};
    return [
      wholeLanguageOf(code) === code
        ? `  ${code}  ${Math.floor((100 * (all - missing.length)) / all)}% translated`
        : `  ${code}  over ${wholeLanguageOf(code)}`,
      ...listed('in English', missing),
      ...listed('to check again, the English changed', old),
      ...listed('for a word that is gone', unused),
    ];
  });
  console.log([`words: ${all} in English`, ...lines].join('\n'));
  for (const line of listed('that no part or screen asks for', unusedIn(askable(english)))) {
    console.log(line);
  }
}

const NOT_YET: ReadonlySet<string> = new Set();

/** The single words that are on every page now, by what the frame and the shared parts say. */
const everywhereNow = (english: Lines) =>
  everywhereIn(askable(english), (name) => packOf(name, NOT_YET));

type Files = Map<UiLanguage, WordFile>;

/** The languages a person named, or a refusal. */
function languagesNamed(language: string): readonly UiLanguage[] {
  const named = OTHERS.filter((code) => language === 'all' || code === language);
  if (named.length === 0) {
    refuse('which language? `pnpm words checked <language or all> <name…>`', [language]);
  }
  return named;
}

/** Everything a build needs, or a refusal that names each mistake. The English first: the rest is read by it. */
function readied(english: Lines, files: Files): Map<UiLanguage, Prepared> {
  const source = prepareEnglish(english);
  refuse('these lines of en.json are wrong', source.mistakes);
  const ready = new Map<UiLanguage, Prepared>([[SOURCE, source]]);
  for (const [code, file] of files) ready.set(code, prepare(english, file, directionOf(code)));
  for (const [code, file] of files) {
    const under = ready.get(wholeLanguageOf(code));
    const own = ready.get(code);
    if (under === undefined || own === undefined || under === own) continue;
    ready.set(code, preparedOver(under, own, file));
  }
  const mistakes = [...ready].flatMap(([code, each]) =>
    each.mistakes.map((mistake) => `${code}.json ${mistake}`),
  );
  refuse('these lines are wrong', mistakes);
  return ready;
}

function main([command = 'tidy', language = '', ...names]: readonly string[]): void {
  refuse('the files and the list do not agree', strayFiles());
  const source = readWords(SOURCE);
  const english = englishOf(source);
  const files: Files = new Map(OTHERS.map((code) => [code, tidied(english, readWords(code))]));
  if (command === 'checked') {
    for (const code of languagesNamed(language)) {
      const file = files.get(code);
      if (file !== undefined) files.set(code, checked(english, file, names));
    }
  }
  const ready = readied(english, files);
  const written: Files = new Map([[SOURCE, source], ...files]);
  if (command === 'tidy' || command === 'checked') {
    for (const [code, file] of written) writeWords(code, file);
    writeEverywhere(everywhereNow(english));
  }
  if (command === 'check') {
    const untidy = [...written].filter(([code, file]) => !isTidy(code, file));
    refuse(
      'run `pnpm words` and commit what it writes',
      untidy.map(([code]) => `words/${code}.json`),
    );
    const isOld = readEverywhere().join() !== everywhereNow(english).join();
    refuse('run `pnpm words` and commit what it writes', isOld ? ['everywhere.json'] : []);
  }
  const everywhere = new Set(readEverywhere());
  const languages = Object.fromEntries([...ready].map(([code, { words }]) => [code, words]));
  writeMade(english, languages, (name) => packOf(name, everywhere));
  if (command !== 'make') report(english, ready);
}

main(process.argv.slice(2));
