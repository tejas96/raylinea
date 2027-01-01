import { useCallback, useSyncExternalStore } from 'react';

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
 * is written once. The stylesheets' `md:` and `lg:` break at the same two. `null` until the browser
 * answers, since the server cannot know.
 */
export function useWindowStep(step: WindowStep): boolean | null {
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
    () => null,
  );
}
