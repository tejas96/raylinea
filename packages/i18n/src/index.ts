/**
 * @raylinea/i18n — every word the product says. This entry has no React, so a server takes it; `./react`
 * has the provider and the hooks. The words are in `words/`, and the list of languages in
 * `@raylinea/domain` (`LANGUAGES`).
 */
export { type DocumentLanguage, documentLanguageOf } from './document-language';
export { loadWords } from './load-words';
export {
  changesText,
  fieldsNamed,
  pageText,
  regionText,
  rightText,
  roleText,
  type SaidChange,
} from './log/change-text';
export {
  actionText,
  areaText,
  detailText,
  deviceText,
  eventText,
  kindText,
  lineText,
  nobodyText,
  recordText,
  storyText,
} from './log/event-text';
export type { LogReader } from './log/reader';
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
