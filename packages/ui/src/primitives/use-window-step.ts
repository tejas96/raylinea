import { createContext, use, useCallback, useSyncExternalStore } from 'react';

/**
 * What the server takes the window for while nobody has measured it, so that the first page has the
 * arrangement of most phones or most desktops at once. Without one it cannot know.
 */
export const FirstWindow = createContext<'narrow' | 'wide' | null>(null);

/** The theme's two window steps, by the names of their tokens. */
type WindowStep = '--bp-tablet' | '--bp-desktop';

/** One query per step: the token cannot change while the page lives. */
const queries = new Map<WindowStep, MediaQueryList>();

function queryOf(step: WindowStep): MediaQueryList {
  const known = queries.get(step);
  if (known !== undefined) return known;
  const width = getComputedStyle(document.documentElement).getPropertyValue(step);
  const query = window.matchMedia(`(min-width: ${width.trim()})`);
  queries.set(step, query);
  return query;
}

/**
 * Whether the window is at least as wide as one of the theme's steps, read from the page so the number
 * is written once. The stylesheets' `md:` and `lg:` break at the same two. Until the browser answers it
 * is what `FirstWindow` says, `null` where nothing does.
 */
export function useWindowStep(step: WindowStep): boolean | null {
  const first = use(FirstWindow);
  const subscribe = useCallback(
    (onChange: () => void) => {
      const query = queryOf(step);
      query.addEventListener('change', onChange);
      return () => query.removeEventListener('change', onChange);
    },
    [step],
  );
  return useSyncExternalStore(
    subscribe,
    () => queryOf(step).matches,
    () => (first === null ? null : first === 'wide'),
  );
}
