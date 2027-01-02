'use client';

/**
 * A page the product does not draw — a chat, the gateway's, a map — in a new tab with no handle
 * back to this one; a stored file is saved by `saveFile` instead. A tab opened after an answer (the
 * gateway's address) may be refused by the browser's popup blocker — Safari refuses one opened after an `await` — so `window.open` then
 * gives nothing, and the page opens in this tab instead: the act is never silently lost.
 *
 * `false`: nothing opened. Inside another website's frame this tab is that website's, and the page would
 * take the place of ours in the frame, where it refuses to show → the caller offers one more press.
 */
export function openExternal(url: string): boolean {
  const opened = window.open(url, '_blank');
  if (opened !== null) opened.opener = null;
  else if (window.parent === window) window.location.assign(url);
  else return false;
  return true;
}

/** The maps a browser opens, asked for a place by its words. */
export function openDirections(place: string): void {
  openExternal(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`);
}
