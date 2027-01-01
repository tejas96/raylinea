import type { ReactNode } from 'react';

/**
 * What a person may look at here and not change: every control in it rests, and its text is still
 * read. What moves the view (a switch of parts, a preview, *Try again*) stands outside it.
 */
export interface AtRestProps {
  /** False: the children stand as they are, with nothing around them. */
  readonly resting: boolean;
  readonly children: ReactNode;
}
