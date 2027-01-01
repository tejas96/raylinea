import { z } from 'zod';
import { originSchema, STUDIO_API_PORT_DEFAULT } from './fragments';
import { webEnvSchema } from './web';

/** What the separate studio's pages are given. All of it reaches the browser, so nothing here is a secret. */
export const studioWebEnvSchema = z.object({
  NEXT_PUBLIC_STUDIO_API_URL: originSchema.default(`http://localhost:${STUDIO_API_PORT_DEFAULT}`),
  NEXT_PUBLIC_GOOGLE_MAPS_KEY: webEnvSchema.shape.NEXT_PUBLIC_GOOGLE_MAPS_KEY,
});
export type StudioWebEnv = z.infer<typeof studioWebEnvSchema>;

/**
 * The test page's own: it acts as a product, so it holds a product's secret key. Read on the server
 * alone, and the page does not exist without it or in production.
 */
export const studioTestEnvSchema = z.object({
  STUDIO_TEST_PRODUCT_KEY: z.string().min(1).optional(),
});
export type StudioTestEnv = z.infer<typeof studioTestEnvSchema>;
