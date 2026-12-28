import type { TranslatedText } from '@raylinea/contracts';
/**
 * `sheet` and `modal` centre the button on the title's first line and end its glyph at the
 * header's padding. Under a handle `handle` pulls only sideways.
 */
export type OverlayCloseOffset = 'sheet' | 'modal' | 'handle';

export interface OverlayCloseProps {
  onClick?: () => void;
  offset?: OverlayCloseOffset;
  /** The accessible name, from `packages/i18n`: the caller's `closeLabel`, never an English default. */
  label: TranslatedText;
}

/** The words every overlay that draws this close takes from its caller. */
export interface OverlayCloseWords {
  /**
   * The close button's name, from `packages/i18n`. Required even where no close draws, so no
   * overlay ever speaks an English one.
   */
  closeLabel: TranslatedText;
}
