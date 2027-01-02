import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const DEVELOPMENT = 'development';
let known: Promise<string> | null = null;

/** The build this server runs. In development there is none, and every page is as new as the server. */
export function release(): Promise<string> {
  known ??= readFile(join(process.cwd(), '.next', 'BUILD_ID'), 'utf8').then(
    (id) => id.trim(),
    () => DEVELOPMENT,
  );
  return known;
}
