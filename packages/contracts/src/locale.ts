import {
  isUiLanguage,
  LANGUAGES,
  type LanguageFacts,
  UI_LANGUAGES,
  UI_SOURCE_LOCALE,
  type UiLanguage,
} from '@raylinea/domain';
import { z } from 'zod';

export type { UiLanguage };
/**
 * UI language identity. The set is authored in `packages/domain` (`format/languages.ts`) and re-exported
 * here, so the apps keep one import site.
 *
 * Per-USER, not per-tenant. Distinct from the tenant's MARKET, which decides currency
 * grouping and tax scheme — a Marathi-reading user in an Indian tenant still
 * sees INR in lakh/crore grouping. Never derive one from the other.
 */
export { isUiLanguage, LANGUAGES, type LanguageFacts, UI_LANGUAGES, UI_SOURCE_LOCALE };

/**
 * A language in a REQUEST. On the wire it is text, so a new language changes no API file and no column;
 * the server refuses a code that is not in the set. An ANSWER holds plain `z.string()`: an older app can
 * meet a language it does not know, and asks `isUiLanguage`.
 */
export const uiLanguageSchema = z
  .string()
  .refine(isUiLanguage, { message: 'not a language of the product' });
