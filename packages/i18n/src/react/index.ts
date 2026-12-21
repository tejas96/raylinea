/**
 * @raylinea/i18n/react — the ONE provider and hook surface both platforms use.
 *
 * `@lingui/react` is re-exported from HERE so neither app declares it: one package owns the
 * dependency, and swapping the message library touches this directory and nothing else.
 */
export type { TransProps } from '@lingui/react';
export { Trans, useLingui } from '@lingui/react';
export type { LanguageFollowsUserProps } from './follows-user';
export { LanguageFollowsUser } from './follows-user';
export type { LanguageChoice } from './language-choice';
export { useLanguageChoice } from './language-choice';
export type {
  I18nControls,
  LocaleChange,
  LocaleChangeSource,
  RaylineaI18nProviderProps,
} from './provider';
export { RaylineaI18nProvider, useI18n, useTranslate } from './provider';
