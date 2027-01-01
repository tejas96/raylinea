/**
 * @raylinea/i18n — ONE Lingui catalog (EN/HI/MR) for Next.js.
 *
 * This entry is REACT-FREE. Two entries, and the split is the point:
 *   `.`      identity-adjacent metadata, catalog loading, and `createTranslator` for
 *            isolated server and background work.
 *   `./react` the provider, the hooks, and the Lingui component API.
 *
 * The language SET is not re-exported: it lives in `@raylinea/contracts`
 * (`UI_LANGUAGES` / `UiLanguage`), and restating it here would be the second list this
 * package exists to prevent.
 */

export { appFrameWords, searchPaletteWords } from './copy/app-frame';
export * from './copy/charts';
export { comboboxWords } from './copy/combobox';
export { boardWords, dataTableWords, paginationWords } from './copy/data-table';
export * from './copy/date-picker';
export { dropzoneWords } from './copy/dropzone';
export { explainerPagerWords } from './copy/explainer';
export { filterBarWords } from './copy/filter-bar';
export * from './copy/number-field';
export { photoWords } from './copy/photos';
export * from './copy/search-field';
export * from './copy/select';
export { signaturePadWords } from './copy/signature-pad';
export * from './copy/slider';
export { stepperWords } from './copy/stepper';
export { timeFieldWords } from './copy/time-field';
export { timelineWords } from './copy/timeline';
export { toastWords } from './copy/toast';
export { loadCatalog } from './languages';
export type { I18nRuntime, Translator } from './runtime';
export { createI18nRuntime, createTranslator, packWords } from './runtime';
