'use client';
import { createContext, useContext } from 'react';

/** The small panel of to-dos that opens over any page. The frame holds whether it is open. */
export interface Corner {
  readonly isOpen: boolean;
  readonly open: () => void;
  readonly close: () => void;
}

const NO_CORNER: Corner = { isOpen: false, open: () => undefined, close: () => undefined };

export const CornerContext = createContext<Corner>(NO_CORNER);

export const useCorner = () => useContext(CornerContext);

/** The short walk over the frame, for whoever is new here. */
export interface TourStart {
  readonly start: () => void;
}

export const TourContext = createContext<TourStart>({ start: () => undefined });

export const useTour = () => useContext(TourContext);
