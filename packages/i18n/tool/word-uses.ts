import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const REPO = join(__dirname, '..', '..', '..');

/** Every source file of the product that `git` knows or will know, under these folders. */
function filesIn(folders: readonly string[]): readonly string[] {
  const listed = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...folders],
    { cwd: REPO, encoding: 'utf8' },
  );
  return listed
    .split('\n')
    .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('apps/site/'))
    .map((file) => join(REPO, file))
    .filter((file) => existsSync(file));
}
const textOf = (file: string) => readFileSync(file, 'utf8');

/** The names no source file holds as a whole text. A name put together in code reads as unused. */
export function unusedIn(names: readonly string[]): string[] {
  const sources = filesIn(['apps', 'packages/ui/src', 'packages/i18n/src']).map(textOf).join('\n');
  return names.filter((name) => !sources.includes(`'${name}'`));
}

/** What is drawn round or in every page. */
const ON_EVERY_PAGE = [
  'packages/ui/src',
  'apps/web/app',
  'apps/web/features/shared',
  'apps/web/features/shell',
];
const ASKED = /(?:areaWords\(|Translate<)([^)>]*)[)>]/g;
const QUOTED = /'([\w.-]+)'/g;
const WORDS_OF = /from '(\.[\w./-]*words)'/g;

/** The areas that a file asks for, by itself or through the `words.ts` that it takes its hooks from. */
function areasOf(file: string): ReadonlySet<string | undefined> {
  const own = textOf(file);
  const hooks = [...own.matchAll(WORDS_OF)]
    .map(([, path = '']) => `${join(dirname(file), path)}.ts`)
    .filter((path) => existsSync(path))
    .map(textOf);
  return new Set(
    [own, ...hooks].flatMap((text) =>
      [...text.matchAll(ASKED)].flatMap(([, packs = '']) =>
        [...packs.matchAll(QUOTED)].map(([, pack]) => pack),
      ),
    ),
  );
}

/**
 * Single words of an area that the frame or a shared part says: they are on every page, and the rest of
 * their area is not. A file that asks for the area (`areaWords('log')`) brings it along by itself.
 */
export function everywhereIn(
  names: readonly string[],
  packOf: (name: string) => string | null,
): string[] {
  const known = new Map(names.map((name) => [name, packOf(name)]));
  const said = filesIn(ON_EVERY_PAGE).flatMap((file) => {
    const asked = areasOf(file);
    return [...textOf(file).matchAll(QUOTED)].flatMap(([, name = '']) => {
      const pack = known.get(name);
      return typeof pack !== 'string' || asked.has(pack) ? [] : [name];
    });
  });
  return [...new Set(said)].sort();
}
