import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LANGUAGES, UI_LANGUAGES } from '@raylinea/domain';

/**
 * Every language in the set renders in a face we ship.
 *
 * Every character its catalog and its endonym draw is covered by a family in the sans stack AND in
 * the display stack (the hero and large figures) — never a system fallback.
 *
 * It reads the BUILT i18n and theme packages — the compiled catalogs and the generated type
 * tokens — by path, since neither is a dependency of this package, so they must be built first:
 * `pnpm check:all` builds before anything.
 * `turbo test` alone builds only this package's own dependencies, which do not include them.
 */
const BUILT = {
  i18n: 'packages/i18n/dist/index.js',
  theme: 'packages/theme/dist/theme.js',
};
const LINE_BREAK = '\n';

interface Face {
  readonly family: string;
  readonly ranges: readonly (readonly [number, number])[];
}

type Loose = Record<string, unknown>;
const isLoose = (value: unknown): value is Loose => typeof value === 'object' && value !== null;

const isString = (value: unknown): value is string => typeof value === 'string';
const isFaceList = (value: unknown): value is readonly Face[] =>
  Array.isArray(value) &&
  value.every((face) => isLoose(face) && isString(face.family) && Array.isArray(face.ranges));
const isCatalogLoader = (value: unknown): value is (code: string) => Promise<unknown> =>
  typeof value === 'function';

/** `path` read off a built module and checked for its shape, or a refusal naming what to rebuild. */
function built<T>(
  module: unknown,
  path: readonly string[],
  from: string,
  is: (v: unknown) => v is T,
): T {
  let value: unknown = module;
  for (const key of path) value = isLoose(value) ? value[key] : undefined;
  if (!is(value)) {
    throw new Error(
      `language-fonts: ${from} has no ${path.join('.')} of the shape this reads — build the ` +
        'packages first (`pnpm turbo build`), or the shape it reads has changed',
    );
  }
  return value;
}

async function importBuilt(repo: string, file: string): Promise<unknown> {
  if (!existsSync(join(repo, file))) {
    throw new Error(`language-fonts: ${file} is not built — run \`pnpm turbo build\` first`);
  }
  return import(pathToFileURL(join(repo, file)).href);
}

/** Every literal string in a compiled Lingui message, plural and select branches included. */
function textsOf(message: unknown): string[] {
  if (typeof message === 'string') return [message];
  if (!Array.isArray(message)) return [];
  return message.flatMap((part: unknown) => {
    if (typeof part === 'string') return [part];
    if (!Array.isArray(part) || part.length !== 3 || !isLoose(part[2])) return [];
    return Object.values(part[2]).flatMap(textsOf);
  });
}

async function uncoveredCharacters(
  repo: string,
  stack: readonly Face[],
): Promise<{ findings: string[]; characters: number }> {
  const i18n = await importBuilt(repo, BUILT.i18n);
  const loadCatalog = built(i18n, ['loadCatalog'], BUILT.i18n, isCatalogLoader);
  const drawn = (codePoint: number) =>
    stack.some((face) => face.ranges.some(([low, high]) => codePoint >= low && codePoint <= high));
  const findings: string[] = [];
  let characters = 0;
  for (const language of UI_LANGUAGES) {
    const endonym = LANGUAGES[language].endonym;
    const catalog = await loadCatalog(language);
    if (!isLoose(catalog) || Object.keys(catalog).length === 0) {
      throw new Error(
        `language-fonts: the ${language} catalog holds no message — nothing to cover`,
      );
    }
    const texts = [endonym, ...Object.values(catalog).flatMap(textsOf)];
    const uncovered = new Map<number, string>();
    for (const character of texts.join('')) {
      // A line break is layout, drawn by no face: a message written for a chat keeps its lines.
      if (character === LINE_BREAK) continue;
      characters += 1;
      const codePoint = character.codePointAt(0) ?? 0;
      if (!drawn(codePoint)) uncovered.set(codePoint, character);
    }
    for (const [codePoint, character] of uncovered) {
      const hex = codePoint.toString(16).toUpperCase().padStart(4, '0');
      findings.push(`${language}: U+${hex} "${character}" is drawn by no bundled face`);
    }
  }
  return { findings, characters };
}

async function scanLanguageFonts(repo: string): Promise<{ findings: string[]; summary: string }> {
  const theme = await importBuilt(repo, BUILT.theme);
  const stack = built(theme, ['theme', 'type', 'scriptStack'], BUILT.theme, isFaceList);
  const display = built(theme, ['theme', 'type', 'displayScriptStack'], BUILT.theme, isFaceList);
  if (stack.length === 0 || display.length === 0) {
    throw new Error(
      `language-fonts: ${BUILT.theme} carries ${stack.length} + ${display.length} faces — with ` +
        'nothing to cover, every check below would pass having read nothing',
    );
  }
  const catalogs = await uncoveredCharacters(repo, stack);
  const displayCatalogs = await uncoveredCharacters(repo, display);
  const findings = [
    ...catalogs.findings,
    ...displayCatalogs.findings.map((f) => `display stack: ${f}`),
  ];
  const summary =
    `${catalogs.characters} characters in ${UI_LANGUAGES.length} catalogs drawn by the sans and ` +
    'display stacks';
  return { findings, summary };
}

export async function findLanguageFontGaps(repo: string): Promise<string[]> {
  return (await scanLanguageFonts(repo)).findings;
}

export async function runLanguageFonts(repo: string): Promise<void> {
  const { findings, summary } = await scanLanguageFonts(repo);
  if (findings.length > 0) {
    throw new Error(
      'language-fonts: a language that fails is never offered:\n  ' +
        findings.join('\n  ') +
        '\n  The steps are in packages/i18n/CLAUDE.md.',
    );
  }
  console.log(`language-fonts OK — ${summary}`);
}
