/**
 * @raylinea/i18n — every word the product says. This entry has no React, so a server takes it; `./react`
 * has the provider and the hooks. The words are in `words/`, and the list of languages in
 * `@raylinea/domain` (`LANGUAGES`).
 */
export { type DocumentLanguage, documentLanguageOf } from './document-language';
export { loadWords } from './load-words';
export { noticeText, type ToldNotice } from './notice-text';
export type { PreparedWords } from './prepared';
export {
  createTranslator,
  type Market,
  type Tag,
  type Translate,
  type Translator,
  translatorOf,
  type WordName,
} from './translator';
