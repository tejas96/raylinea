'use client';
import type { MenuLook } from '@raylinea/domain';
import { createContext, useContext } from 'react';

/** The small panel of to-dos that opens over any page. The frame holds whether it is open. */
export interface Corner {
  readonly isOpen: boolean;
  /** The page saves what is typed on it: a button that floats there looks like its save button. */
  readonly isOnForm: boolean;
  readonly open: () => void;
  readonly close: () => void;
}

const NO_CORNER: Corner = {
  ...{ isOpen: false, isOnForm: false },
  ...{ open: () => undefined, close: () => undefined },
};

export const CornerContext = createContext<Corner>(NO_CORNER);

export const useCorner = () => useContext(CornerContext);

/** The invite opens over any page too, so that nobody loses the page they are on. */
export interface InviteStart {
  readonly isOpen: boolean;
  readonly open: () => void;
  readonly close: () => void;
}

const NO_INVITE: InviteStart = {
  ...{ isOpen: false },
  ...{ open: () => undefined, close: () => undefined },
};

export const InviteContext = createContext<InviteStart>(NO_INVITE);

export const useInvite = () => useContext(InviteContext);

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
