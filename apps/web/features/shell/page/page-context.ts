'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { createContext } from 'react';

export interface PageAbove {
  readonly label: TranslatedText;
  readonly href: string;
}

/** What the bar over the page says: this page's name, and the pages above it. */
export interface PagePlace {
  readonly here: string;
  readonly above: readonly PageAbove[];
}

export const PagePlaceContext = createContext<(place: PagePlace) => void>(() => undefined);
