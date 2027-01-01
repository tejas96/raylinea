import type { z } from 'zod';
import { originSchema, portSchema, studioTemporalNamespaceSchema } from './fragments';
import { refuseHalfStore, serverEnvObject } from './server';

const STUDIO_API_PORT_DEFAULT = 8085;

/**
 * Everything apps/studio-api reads. Its two addresses and its job space have no default: Raylinea's
 * would fit without an error, and then a paper opens the wrong web app. On a developer's machine
 * `.env.local` is read first, so there `.env.studio.local` must name them all (`.env.example`).
 */
export const studioApiEnvSchema = serverEnvObject
  .extend({
    API_PORT: portSchema.default(STUDIO_API_PORT_DEFAULT),
    WEB_ORIGIN: originSchema,
    API_PUBLIC_ORIGIN: originSchema,
    TEMPORAL_NAMESPACE: studioTemporalNamespaceSchema,
  })
  .superRefine(refuseHalfStore);
export type StudioApiEnv = z.infer<typeof studioApiEnvSchema>;
