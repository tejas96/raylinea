import { loadStudioTestEnv } from '@raylinea/env/studio-web';

/**
 * The secret key that the test page plays a product with. `null` in production, and where no key is
 * set: the page and its actions do not exist then.
 */
export function testProductKey(): string | null {
  if (process.env.NODE_ENV === 'production') return null;
  const { STUDIO_TEST_PRODUCT_KEY } = loadStudioTestEnv({
    STUDIO_TEST_PRODUCT_KEY: process.env.STUDIO_TEST_PRODUCT_KEY,
  });
  return STUDIO_TEST_PRODUCT_KEY ?? null;
}
