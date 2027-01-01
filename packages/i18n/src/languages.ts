import type { Messages } from '@lingui/core';
import type { UI_SOURCE_LOCALE, UiLanguage } from '@raylinea/contracts';
import { messages as sourceMessages } from './locales/en/messages';

export { loadCatalog } from './catalog-loader';

/**
 * The SOURCE catalog, statically imported so a runtime can be built synchronously with real
 * messages in it. Two things need that, and neither is cosmetic:
 *  - `i18n.activate()` with no catalog logs "Messages for locale … not loaded." on every boot;
 *  - a message with no catalog entry falls through Lingui's UNCOMPILED path, which in a
 *    PRODUCTION build (where the dev message compiler is absent) `console.warn`s once per
 *    message rendered.
 * It is the fallback catalog whatever language is active.
 *
 * The path must be a literal — no bundler can follow `./locales/${UI_SOURCE_LOCALE}/…`. The
 * `satisfies` below is what keeps the literal and the contract in step: change the source
 * locale and this stops compiling.
 */
const SOURCE_CATALOG_LOCALE = 'en' satisfies typeof UI_SOURCE_LOCALE;
export const SOURCE_CATALOG: { locale: UiLanguage; messages: Messages } = {
  locale: SOURCE_CATALOG_LOCALE,
  messages: sourceMessages,
};
