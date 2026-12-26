import type { SteadyStudio } from '@raylinea/data/react';
import { useEffect } from 'react';

/**
 * Tells the studio as the browser puts its page away (the tab closed, another address, the browser quit) and
 * brings the same page back from its memory: no clean-up of the page's own runs then.
 */
export function usePageGone({ pageGone, pageBack }: SteadyStudio['moves']): void {
  useEffect(() => {
    // A page shown for the first time has its turn from the opening.
    const shown = (event: PageTransitionEvent) => {
      if (event.persisted) pageBack();
    };
    window.addEventListener('pagehide', pageGone);
    window.addEventListener('pageshow', shown);
    return () => {
      window.removeEventListener('pagehide', pageGone);
      window.removeEventListener('pageshow', shown);
    };
  }, [pageGone, pageBack]);
}
