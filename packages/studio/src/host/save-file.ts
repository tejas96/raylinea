'use client';

/** The store answers with its headers long before; the browser has the file in hand by then. */
const ANSWERED_MS = 60_000;

/**
 * Saves a file that stands at an address which always answers `attachment`, as each file we made does. A frame
 * nobody sees asks for it: the page stays, so no question about unsaved work comes, and no tab opens, which a
 * browser refuses after a wait.
 *
 * `refused`: no file came from there. A download never loads the frame; the page of an error does.
 */
export function saveFile(url: string, refused: () => void): void {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.src = url;
  const away = setTimeout(() => frame.remove(), ANSWERED_MS);
  frame.addEventListener('load', () => {
    clearTimeout(away);
    frame.remove();
    refused();
  });
  document.body.append(frame);
}
