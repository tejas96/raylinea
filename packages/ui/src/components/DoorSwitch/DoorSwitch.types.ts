import type { TranslatedText } from '@raylinea/contracts';
/** Every word the switch decision draws; `@raylinea/i18n`'s `doorSwitchWords` writes them. */
export interface DoorSwitchWords {
  /** Who is signing in, and how much held work the switch discards. */
  title: TranslatedText;
  /** When the work was taken, and that the switch cannot be undone. */
  subtitle: TranslatedText;
  upload: TranslatedText;
  /** Why the upload road cannot be taken yet. */
  uploadReason: TranslatedText;
  confirm: TranslatedText;
}

/**
 * The one deliberately unrecoverable act in the product: what will be lost is named BEFORE the switch, upload is
 * offered first, and the words say it cannot be undone. It is a panel that stands in the
 * number step's form.
 */
export interface DoorSwitchProps {
  words: DoorSwitchWords;
  onConfirm: () => void;
}
