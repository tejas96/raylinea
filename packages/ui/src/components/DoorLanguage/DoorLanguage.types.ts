import type { TranslatedText } from '@raylinea/contracts';
import type { UiLanguage } from '@raylinea/domain';

/**
 * The door's language control: one ghost control that reads the mount's
 * language under its own name and opens the set, so a shared desk or field phone switches before
 * anyone signs in. `@raylinea/i18n/react`'s `useLanguageChoice` hands out exactly these props.
 */
export interface DoorLanguageProps {
  /** The menu's accessible name. */
  label: TranslatedText;
  current: UiLanguage;
  /** Each language's own name; the set and its order are `domain`'s. */
  names: Readonly<Record<UiLanguage, TranslatedText>>;
  onChoose: (language: UiLanguage) => void;
}
