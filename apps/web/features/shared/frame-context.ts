'use client';
import type { MenuLook } from '@raylinea/domain';
import { createContext, useContext, useMemo } from 'react';

/** What opens over any page, so that nobody loses the page they are on. */
export const OVER_PAGES = ['tasks', 'invite', 'address', 'recovery', 'write'] as const;
export type OverPage = (typeof OVER_PAGES)[number];

/** The frame holds which one is open: never two at once. */
export interface OverPages {
  readonly at: OverPage | null;
  readonly open: (name: OverPage) => void;
  readonly close: () => void;
}

export const OverPageContext = createContext<OverPages>({
  at: null,
  open: () => undefined,
  close: () => undefined,
});

export const useOverPages = () => useContext(OverPageContext);

/** One of them: for the panel itself, and for a button that opens it. */
export function useOverPage(name: OverPage) {
  const { at, open, close } = useOverPages();
  return useMemo(
    () => ({ isOpen: at === name, open: () => open(name), close }),
    [at, name, open, close],
  );
}

/** How the side menu looks on this device. The frame holds it, as it is drawn with it. */
export interface MenuLookChoice {
  readonly look: MenuLook;
  readonly choose: (look: MenuLook) => void;
}

export const MenuLookContext = createContext<MenuLookChoice>({
  look: 'page',
  choose: () => undefined,
});

export const useMenuLook = () => useContext(MenuLookContext);

/** The short walk over the frame, for whoever is new here. */
export interface TourStart {
  readonly start: () => void;
}

export const TourContext = createContext<TourStart>({ start: () => undefined });

export const useTour = () => useContext(TourContext);
