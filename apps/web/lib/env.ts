import { loadWebEnv } from '@raylinea/env/web';

/** The one place that reads the environment. Next puts the value in as text, so it is named in full. */
export const webEnv = loadWebEnv({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
});
