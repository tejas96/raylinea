'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { createContext, useContext, useLayoutEffect } from 'react';

export interface PageAbove {
  readonly label: TranslatedText;
  readonly href: string;
}

/** What the bar over the page says: this page's name, and the pages above it. */
export interface PagePlace {
  readonly here: string;
  readonly above: readonly PageAbove[];
  /** It saves what is typed on it, so nothing floats over it. */
  readonly isForm: boolean;
}

export const PagePlaceContext = createContext<(place: PagePlace) => void>(() => undefined);

const NONE_ABOVE: readonly PageAbove[] = [];

/** Names the page in the bar. Whatever stands in place of a page does it too, or the last name stays. */
export function usePlace(
  here: string,
  above: readonly PageAbove[] = NONE_ABOVE,
  isForm = false,
): void {
  const place = useContext(PagePlaceContext);
  // A page makes its list anew each time it is drawn, and the bar is told only of another one.
  const key = JSON.stringify([here, above, isForm]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` holds both
  useLayoutEffect(() => place({ here, above, isForm }), [place, key]);
}
