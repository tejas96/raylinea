/**
 * The browser entry. Unlike ./server, it takes the raw source as a parameter instead of reading one.
 *
 * Next.js forces it: `NEXT_PUBLIC_*` is replaced as TEXT, at build time, in code Next COMPILES. This
 * package ships pre-built, so a `process.env.NEXT_PUBLIC_API_URL` written HERE reaches the browser
 * as it stands, reads `undefined` and falls through to the schema default — a production URL
 * ignored with no error anywhere. So the web app reads the literal in its own code, and this function
 * owns the schema and the validation.
 */
import { parseEnv } from './parse';
import { type WebEnv, webEnvSchema } from './schema/web';

let cache: WebEnv | undefined;

export function loadWebEnv(source: Record<string, string | undefined>): WebEnv {
  if (!cache) cache = parseEnv(webEnvSchema, source, 'the web app');
  return cache;
}

export type { WebEnv } from './schema/web';
