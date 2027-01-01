import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';

export interface ReadFrameWords {
  readonly failed: TranslatedText;
  readonly failedHint: TranslatedText;
  readonly retry: TranslatedText;
}

/**
 * **What a list or a chart draws of its read**: the parts while there is something, the caller's words
 * for none, or what failed with *Try again*. A later read keeps the last value, so nothing jumps to a
 * wait and back.
 */
export interface ReadFrameProps<Value> {
  readonly read: Read<Value>;
  /** Whether a value that came has nothing to draw. */
  readonly isNone: (value: Value) => boolean;
  readonly empty: ReactNode;
  readonly words: ReadFrameWords;
  readonly className?: string;
  /** `null` before the first value came. `waiting` while the next one is out. */
  readonly children: (value: Value | null, waiting: boolean) => ReactNode;
}
