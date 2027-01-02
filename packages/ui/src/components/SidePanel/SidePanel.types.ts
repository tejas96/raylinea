import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/**
 * A form beside the page that opened it. On a wide window it is a card at the right and the page
 * stays in use, so a press on the page does not close it. On a narrow one it is a sheet over the
 * dimmed page, which a swipe down or a press outside closes. A part that lays its content out for
 * the two asks `useSidePanelWide`.
 */
export interface SidePanelProps {
  open: boolean;
  /** The close, Escape, a swipe or a press outside. The panel stays until `open` is false. */
  onClose: () => void;
  title: TranslatedText;
  /**
   * In place of the drawn title, which is then only spoken: the name of the record itself, changed where
   * it stands (`TitleField`).
   */
  head?: ReactNode;
  subtitle?: TranslatedText;
  /** Under the head, in view while the content scrolls: a wizard's steps. */
  meta?: ReactNode;
  /** The acts, in view at the panel's end. */
  footer?: ReactNode;
  /** `wide` for columns, a table or a wizard. A form of one column keeps the narrow one. */
  size?: 'form' | 'wide';
  children: ReactNode;
}
