import { createContext, type RefObject, use } from 'react';

/**
 * A native `<dialog>` stands over every other layer of the page, so a list, a bubble or a tip of a
 * control inside it is drawn in the dialog too: the dialog's screen gives its own element here.
 */
export const FloatHost = createContext<RefObject<HTMLElement | null> | undefined>(undefined);

/** What a float is drawn in: the native dialog it is opened from, else the page's root. */
export const useFloatHost = () => use(FloatHost);
