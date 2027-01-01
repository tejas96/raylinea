import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/** Something to read or to choose over the page. An ask that must be answered is a `ConfirmDialog`. */
export interface DialogProps {
  open: boolean;
  /** The close, Escape or a press outside. The dialog stays until `open` is false. */
  onClose: () => void;
  closeLabel: TranslatedText;
  title: TranslatedText;
  overline?: TranslatedText;
  children: ReactNode;
}
