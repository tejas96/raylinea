import { z } from 'zod';
import { API_PORT_DEFAULT, originSchema } from './fragments';

/**
 * Browser-visible configuration ONLY. Every value here is shipped to the client and is public
 * by construction — a secret in this schema is a leaked secret.
 *
 * The default lives HERE, not behind a `??` at the call site: a default there is invisible to
 * .env.example and to anyone reading the schema, and a second call site can pick a different one.
 *
 * The web dev-server PORT is not here: `next dev`/`next start` take it only as a `--port` CLI
 * flag (Next has no env-var equivalent), so it is a literal in the app's package.json, same as
 * almost every Next app — not a value this schema could actually drive.
 *
 * The api's address is where the web server sends `/api/*`, read as `next build` runs. The browser asks
 * the web app's own origin and never this one.
 */
export const webEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: originSchema.default(`http://localhost:${API_PORT_DEFAULT}`),
});

export type WebEnv = z.infer<typeof webEnvSchema>;
