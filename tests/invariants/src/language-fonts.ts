import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LANGUAGES, UI_LANGUAGES, type UiLanguage } from '@raylinea/domain';

/**
 * Every language whose script we ship a face for is drawn by that face, to its last character.
 *
 * The language's own name tells the script: when the sans stack draws it, each character of its words
 * must be covered by the sans stack AND by the display stack (titles and large figures), or one letter
 * in a line falls back and looks broken. A language of another script is drawn by the device's own
 * face, whole, so it is listed and never refused: a face of ours is not needed to add a language.
 *
 * It reads the word files, and the BUILT theme package by path, since that is no dependency of this
 * package: `pnpm check:all` builds before anything.
 */
const WORDS = 'packages/i18n/words';
const THEME = 'packages/theme/dist/theme.js';
/** Drawn by no face: a line break, a joiner, a direction mark. */
const UNSEEN = /[\n\p{Default_Ignorable_Code_Point}]/u;

interface Face {
  readonly family: string;
  readonly ranges: readonly (readonly [number, number])[];
}

type Loose = Record<string, unknown>;
const isLoose = (value: unknown): value is Loose => typeof value === 'object' && value !== null;
const isFaceList = (value: unknown): value is readonly Face[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every(
    (face) => isLoose(face) && typeof face.family === 'string' && Array.isArray(face.ranges),
  );

/** The faces of one stack, or a refusal: with none to read, every check below would pass. */
function facesOf(theme: unknown, stack: string): readonly Face[] {
  let value = theme;
  for (const key of ['theme', 'type', stack]) value = isLoose(value) ? value[key] : undefined;
  if (!isFaceList(value)) {
    throw new Error(
      `language-fonts: ${THEME} has no ${stack} of the shape this reads — build the packages ` +
        'first (`pnpm turbo build`), or the shape it reads has changed',
    );
  }
  return value;
}

const textsIn = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  return isLoose(value) ? Object.values(value).flatMap(textsIn) : [];
};

/** Every character a language is written with. `from` holds marks of the tool, never words. */
function charactersOf(repo: string, language: UiLanguage): ReadonlySet<string> {
  const file = JSON.parse(readFileSync(join(repo, WORDS, `${language}.json`), 'utf8')) as Loose;
  const texts = Object.entries(file).flatMap(([area, lines]) =>
    area === 'from' ? [] : textsIn(lines),
  );
  return new Set([LANGUAGES[language].name, ...texts].join(''));
}

function undrawn(characters: Iterable<string>, faces: readonly Face[]): string[] {
  return [...characters].filter((character) => {
    const point = character.codePointAt(0) ?? 0;
    const drawn = faces.some(({ ranges }) =>
      ranges.some(([low, high]) => point >= low && point <= high),
    );
    return !drawn && !UNSEEN.test(character);
  });
}

const named = (character: string) =>
  `U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')} "${character}"`;

export async function runLanguageFonts(repo: string): Promise<void> {
  if (!existsSync(join(repo, THEME))) {
    throw new Error(`language-fonts: ${THEME} is not built — run \`pnpm turbo build\` first`);
  }
  const theme: unknown = await import(pathToFileURL(join(repo, THEME)).href);
  const stacks = {
    sans: facesOf(theme, 'scriptStack'),
    display: facesOf(theme, 'displayScriptStack'),
  };
  const ours = UI_LANGUAGES.filter(
    (language) => undrawn(LANGUAGES[language].name, stacks.sans).length === 0,
  );
  if (charactersOf(repo, 'en').size <= LANGUAGES.en.name.length) {
    throw new Error(`language-fonts: ${WORDS}/en.json holds no word — nothing to cover`);
  }
  const findings = ours.flatMap((language) => {
    const characters = charactersOf(repo, language);
    return Object.entries(stacks).flatMap(([stack, faces]) =>
      undrawn(characters, faces).map(
        (character) => `${language}: ${named(character)} is in no face of the ${stack} stack`,
      ),
    );
  });
  if (findings.length > 0) {
    throw new Error(
      `language-fonts: our face draws the language, but not all of it:\n  ${findings.join('\n  ')}`,
    );
  }
  const others = UI_LANGUAGES.filter((language) => !ours.includes(language));
  const device = others.length === 0 ? '' : ` — by the device's own face: ${others.join(', ')}`;
  console.log(`language-fonts OK — drawn whole by our faces: ${ours.join(', ')}${device}`);
}
