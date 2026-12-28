import type { MouseEvent } from 'react';

/** A plain press of a link, which the app answers itself; any other (a new tab, a copy) is the browser's. */
export function isPlainPress(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
