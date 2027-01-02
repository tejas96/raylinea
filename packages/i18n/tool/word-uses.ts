import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = join(__dirname, '..', '..', '..');

/** The names no source file holds as a whole text. A name put together in code reads as unused. */
export function unusedIn(names: readonly string[]): string[] {
  const listed = execFileSync(
    'git',
    [
      'ls-files',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      'apps',
      'packages/ui/src',
      'packages/i18n/src',
    ],
    { cwd: REPO, encoding: 'utf8' },
  );
  const sources = listed
    .split('\n')
    .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('apps/site/'))
    .map((file) => join(REPO, file))
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
  return names.filter((name) => !sources.includes(`'${name}'`));
}
