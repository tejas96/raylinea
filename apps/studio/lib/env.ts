import { loadWebEnv } from '@raylinea/env/web';

/**
 * apps/studio's single configuration decision point. The SCHEMA and the VALIDATION live in
 * `@raylinea/env`; this file supplies the raw value, and that split is required rather than
 * stylistic.
 *
 * `NEXT_PUBLIC_*` inlining is a build-time textual substitution over code NEXT COMPILES.
 * `@raylinea/env` ships pre-built CJS into node_modules, so Next never transforms it — the
 * read has to be written out literally HERE. Written inside the package instead, it survived
 * into the client bundle verbatim, evaluated to `undefined` in the browser, and silently fell
 * back to the schema default: a production URL would have been ignored with nothing failing.
 *
 * The old `?? 'http://localhost:8080'` is gone: the default now lives in `webEnvSchema`, where
 * `.env.example` and any reader can see it, and a malformed value fails naming the key instead
 * of producing a mystery network error.
 */
const ENV = loadWebEnv({
  // One key per line, written out. Do NOT rewrite as process.env[k] or a spread — neither is substituted.
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  NEXT_PUBLIC_GOOGLE_MAPS_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY,
});

export const API_URL = ENV.NEXT_PUBLIC_API_URL;
/** The web's Google client; `undefined` means the door draws no Google control. */
export const GOOGLE_WEB_CLIENT_ID = ENV.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID;
/** The browser key for the studio's pin map; `undefined` means the map draws its neutral grid. */
export const GOOGLE_MAPS_KEY = ENV.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
