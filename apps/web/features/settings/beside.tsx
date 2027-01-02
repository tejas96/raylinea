'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { createPortal } from 'react-dom';

/** The place beside the form, once it is drawn. */
export const BesideContext = createContext<HTMLElement | null>(null);

/** What a part draws beside its own form, from the same state: the paper that the form changes. */
export function Beside({ children }: { children: ReactNode }) {
  const place = useContext(BesideContext);
  return place === null ? null : createPortal(children, place);
}
