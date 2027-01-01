/** The separate studio's pages. They hand in the raw values, for the reason `web.ts` gives. */
import { parseEnv } from './parse';
import {
  type StudioTestEnv,
  type StudioWebEnv,
  studioTestEnvSchema,
  studioWebEnvSchema,
} from './schema/studio-web';

export const loadStudioWebEnv = (source: Record<string, string | undefined>): StudioWebEnv =>
  parseEnv(studioWebEnvSchema, source, 'apps/studio-web');

export const loadStudioTestEnv = (source: Record<string, string | undefined>): StudioTestEnv =>
  parseEnv(studioTestEnvSchema, source, 'apps/studio-web');
