/**
 * @raylinea/i18n — ONE Lingui catalog (EN/HI/MR) for Next.js.
 *
 * This entry is REACT-FREE. Two entries, and the split is the point:
 *   `.`      identity-adjacent metadata, catalog loading, and `createTranslator` for
 *            isolated server/background/export work.
 *   `./react` the provider, the hooks, and the Lingui component API.
 *
 * The language SET is not re-exported: it lives in `@raylinea/contracts`
 * (`UI_LANGUAGES` / `UiLanguage`), and restating it here would be the second list this
 * package exists to prevent.
 */

export { appFrameWords, searchPaletteWords } from './copy/app-frame';
export { billingDenialOf, billingDenialWords } from './copy/billing-denial';
export { billingNoticeWords } from './copy/billing-notices';
export { bomFiguresOf } from './copy/bom-figures';
export { type BomPaperWords, bomPaperWords, type PaperSum } from './copy/bom-paper';
export { bomPaperOf } from './copy/bom-paper-rows';
export { bootLabel } from './copy/boot';
export type { AddItemCaller } from './copy/catalog-add-item';
export { catalogAddItemWords } from './copy/catalog-add-item';
export { catalogItemFailuresOf } from './copy/catalog-add-item-fields';
export { catalogImportNotes } from './copy/catalog-import-notes';
export { catalogImportWords } from './copy/catalog-import-rows';
export * from './copy/catalog-settings';
export * from './copy/charts';
export { connectionWords } from './copy/connection';
export * from './copy/crm';
export * from './copy/customer-link-notices';
export { boardWords, dataTableWords } from './copy/data-table';
export * from './copy/date-picker';
export * from './copy/design-notices';
export { documentDefaults } from './copy/document-defaults';
export { doorGreeting } from './copy/door-greeting';
export { doorStoryWords } from './copy/door-story';
export * from './copy/dropzone';
export { fileNameWords } from './copy/file-names';
export { homeTitle } from './copy/homes';
export { inviteDeclinedNotice, reinviteRequestedNotice } from './copy/invite-answer';
export * from './copy/invoice-document';
export { joinRequestNotice } from './copy/join-request';
export * from './copy/map-surface';
export * from './copy/monthly-summary-notice';
export * from './copy/number-field';
export * from './copy/operation-progress';
export { pagedDocumentWords } from './copy/paged-document';
export * from './copy/payment-messages';
export * from './copy/plan-selection';
export * from './copy/price-book';
export * from './copy/project-cancel';
export * from './copy/project-handover';
export * from './copy/project-notices';
export * from './copy/proposal-after';
export { provenanceWords } from './copy/provenance';
export * from './copy/search-field';
export * from './copy/select';
export { SHELL } from './copy/shell';
export { SIGN_IN } from './copy/sign-in';
export { signInWords } from './copy/sign-in-frames';
export { googleLinkWords } from './copy/sign-in-google';
export { doorSwitchWords, numberStepWords } from './copy/sign-in-number';
export * from './copy/slider';
export * from './copy/stepper';
export { loadCatalog } from './languages';
export type { I18nRuntime, Translator } from './runtime';
export { createI18nRuntime, createTranslator, packWords } from './runtime';
