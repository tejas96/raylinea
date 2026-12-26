import { z } from 'zod';
import { API_PORT_DEFAULT, googleClientIdSchema, originSchema } from './fragments';

/**
 * Browser-visible configuration ONLY. Every value here is shipped to the client and is public
 * by construction — a secret in this schema is a leaked secret, which is why nothing from
 * `secretSchema` may appear.
 *
 * The default lives HERE, not behind a `??` at the call site. That was the defect in the old
 * apps/studio/lib/env.ts: the real default was invisible to .env.example and to anyone reading
 * the schema, and a second call site could pick a different one.
 *
 * The web dev-server PORT is not here: `next dev`/`next start` take it only as a `--port` CLI
 * flag (Next has no env-var equivalent), so it is a literal in apps/studio/package.json, same as
 * almost every Next app — not a value this schema could actually drive.
 */
export const webEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: originSchema.default(`http://localhost:${API_PORT_DEFAULT}`),
  /** The web's Google client. Absent, the door draws no Google control — never a dead one. */
  NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID: googleClientIdSchema.optional(),
  /**
   * The browser key for the map under the pin on the studio's Site details (Maps JavaScript API).
   * Public by construction, so it is restricted to this site's addresses in the provider's console,
   * and it is never the server's key. Absent, the map draws its neutral grid and the pin is set by
   * the address or the typed coordinates alone.
   */
  NEXT_PUBLIC_GOOGLE_MAPS_KEY: z.string().min(1).optional(),
});

export type WebEnv = z.infer<typeof webEnvSchema>;
