import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { FocusAfter } from '../../primitives/FocusAfter';
import type { MessageTone } from '../AppShell/tone-glyph';

/** A person may put it away: the cross's name, and where the keyboard goes once it has left. */
export interface BannerDismiss {
  readonly label: TranslatedText;
  readonly onPress: () => void;
  readonly focusAfter: FocusAfter;
}

/**
 * **What stands until it is settled**, over the page or the part it is about. What was just done is a
 * toast, and a field's own fault stands under the field. It makes its own room as it comes and goes,
 * so its holder leaves it mounted and says `open`.
 */
export interface BannerProps {
  readonly open?: boolean;
  readonly tone: MessageTone;
  readonly title: TranslatedText;
  /** What to do about it, or what it means. One sentence. */
  readonly message?: TranslatedText;
  /** The act that settles it: a small `Button`. */
  readonly act?: ReactNode;
  /** Only for what may be left as it is. */
  readonly dismiss?: BannerDismiss;
}
