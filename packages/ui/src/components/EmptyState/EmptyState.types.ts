import type { TranslatedText } from '@raylinea/contracts';
import type { ReadFailure } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { FocusAfter } from '../../primitives/FocusAfter';
import type { EmptySceneName } from '../EmptyScene/EmptyScene.types';

/**
 * Centred empty/error state — a calm line drawing (`scene`) for a place with nothing in it, or an
 * icon tile for an error or a status; a headline, an encouraging
 * description and a primary action. Never leave a screen blank.
 *
 * A read that failed is `FailedRead`; another failure takes the `failed` scene and a "Try again".
 */
export interface EmptyStateProps {
  /** line-drawing icon or large glyph */
  icon?: ReactNode;
  /**
   * A calm grey line drawing (`EmptyScene`) as the art instead of the icon tile, for a place with
   * nothing in it. It draws in once and rests.
   */
  scene?: EmptySceneName;
  title: TranslatedText;
  /** centred, text-secondary, max ~2 lines */
  description?: TranslatedText;
  /** primary button */
  action?: ReactNode;
}

/**
 * **A read that failed**, in place of what it could not read: the warning mark, what happened and
 * the one *Try again* (`RetryButton`). The retry leaves with the failure, so focus moves to
 * `focusAfter` — the frame that stays while the read is out again.
 */
export interface FailedReadProps {
  title: TranslatedText;
  /** Why: it decides whether the internet of the person is to be looked at, or the fault is ours. */
  failure: ReadFailure;
  onRetry: () => void;
  focusAfter: FocusAfter;
}
