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
export { bootLabel } from './copy/boot';
export * from './copy/charts';
export { connectionWords } from './copy/connection';
export { boardWords, dataTableWords } from './copy/data-table';
export * from './copy/date-picker';
export { doorGreeting } from './copy/door-greeting';
export { doorStoryWords } from './copy/door-story';
export * from './copy/dropzone';
export { inviteDeclinedNotice, reinviteRequestedNotice } from './copy/invite-answer';
export { joinRequestNotice } from './copy/join-request';
export * from './copy/map-surface';
export * from './copy/number-field';
export * from './copy/operation-progress';
export * from './copy/search-field';
export * from './copy/select';
export { SHELL } from './copy/shell';
export { SIGN_IN } from './copy/sign-in';
export { signInWords } from './copy/sign-in-frames';
export { googleLinkWords } from './copy/sign-in-google';
export { numberStepWords } from './copy/sign-in-number';
export * from './copy/slider';
export * from './copy/stepper';
export { loadCatalog } from './languages';
export type { I18nRuntime, Translator } from './runtime';
export { createI18nRuntime, createTranslator, packWords } from './runtime';
