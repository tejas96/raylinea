import { LANGUAGES, type TranslatedText, UI_LANGUAGES, type UiLanguage } from '@raylinea/contracts';
import { namedInItself } from '../copy/assembled';
import { SIGN_IN } from '../copy/sign-in';
import { useI18n } from './provider';

/** What a language control draws and raises: its name, the mount's language, each language's own name, and the choice. */
export interface LanguageChoice {
  label: TranslatedText;
  current: UiLanguage;
  /** Never translated: you read a language's name in itself. */
  names: Readonly<Record<UiLanguage, TranslatedText>>;
  onChoose: (language: UiLanguage) => void;
}

const NAMES = Object.fromEntries(
  UI_LANGUAGES.map((code) => [code, namedInItself(LANGUAGES[code].endonym)]),
) as Record<UiLanguage, TranslatedText>;

/**
 * The language control's facts for the mount: a signed-out person switches language before anyone
 * signs in, and the choice moves the mount at once.
 */
export function useLanguageChoice(): LanguageChoice {
  const { locale, setLocale, t } = useI18n();
  return {
    label: t(SIGN_IN.changeLanguage),
    current: locale,
    names: NAMES,
    onChoose: (language) => void setLocale(language),
  };
}
