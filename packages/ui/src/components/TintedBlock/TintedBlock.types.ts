import type { TranslatedText } from '@raylinea/contracts';
import type { BlockAnnouncement, BlockTone } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { ExplainerProps } from '../Explainer/Explainer.types';

/**
 * The tinted block above a locked code field or under a finding: the words carry the reason, the
 * tint is the second channel — never colour alone.
 */
export interface TintedBlockProps {
  /** A reason's tone, or a calm note's: `success` an answer given, `neutral` what happened. */
  tone: BlockTone | 'success' | 'neutral';
  title: TranslatedText;
  /** What to do next, when the controls under the block do not already say it; omitted, the title stands alone. */
  body?: TranslatedText;
  /**
   * How the block is spoken when it appears. `alert` — it answers a press, so it says itself at
   * once, title then body: a region that mounts already holding its words is not reliably spoken.
   * Web: `role="alert"`; phone: an announcement on arrival. `status` — a fact the page opens on,
   * read in its place. Web: `role="status"`; Android: a polite live region; iOS: read in place.
   * `Text`'s `live` is not reused: on the phone it is a live region, which iOS never speaks.
   */
  announce?: BlockAnnouncement;
  /**
   * The title is the page's heading: a failure that takes the heading's place holds what went
   * wrong and what fixes it as one message (`m-error`). Drawn in the `h3` role in the
   * tone's ink; on the web it is the document's `h1`, so the screen that sets it draws no other.
   */
  heading?: boolean;
  /** The one ask about the block, at the far end of the title's row, inset so the row keeps the title's height. */
  explainer?: ExplainerProps;
  /**
   * The title's face: `sans` (default) the tone's ink at the small bold size; `display` a note's
   * serif card title in the primary ink, as `CardHeader`'s `display` face (a page a customer reads).
   */
  face?: 'sans' | 'display';
  /** What the note holds under its words — a list, a moment; drawn after `body`. */
  children?: ReactNode;
  /** The block rises into place once, as an answer just given does; under reduced motion it stands. */
  rise?: boolean;
}
