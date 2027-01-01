import { loadStudioWebEnv } from '@raylinea/env/studio-web';

/** One key per line, written out: Next puts the value in place of exactly this text (`apps/web/lib/env.ts`). */
const ENV = loadStudioWebEnv({
  NEXT_PUBLIC_STUDIO_API_URL: process.env.NEXT_PUBLIC_STUDIO_API_URL,
  NEXT_PUBLIC_GOOGLE_MAPS_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY,
});

/** The studio's own server. */
export const API_URL = ENV.NEXT_PUBLIC_STUDIO_API_URL;
/** The browser key of the live maps; `undefined` means the maps draw their neutral grid. */
export const GOOGLE_MAPS_KEY = ENV.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
