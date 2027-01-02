/**
 * @raylinea/i18n — every word the product says. This entry has no React, so a server takes it; `./react`
 * has the provider and the hooks. The words are in `words/`, and the list of languages in
 * `@raylinea/domain` (`LANGUAGES`).
 */
export {
  boardText,
  channelText,
  customerTypeText,
  type DealReader,
  financingText,
  lostReasonText,
  paperText,
  roofTypeText,
  sourceText,
  stageText,
  talkResultText,
} from './deal-text';
export { type DocumentLanguage, documentLanguageOf } from './document-language';
export {
  type ImportReader,
  type ImportReason,
  importFieldText,
  importReasonText,
} from './import-text';
export type { Pack } from './load-words';
export { changesText, type SaidChange } from './log/change-text';
export { detailText } from './log/detail-text';
export {
  actionText,
  areaText,
  deviceText,
  eventText,
  kindText,
  nobodyText,
  recordText,
  storyText,
} from './log/event-text';
export { fieldsNamed } from './log/field-text';
export { lineText } from './log/line-text';
export type { LogReader } from './log/reader';
export { pageText, regionText, rightText, roleText } from './log/value-text';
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
