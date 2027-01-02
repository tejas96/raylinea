import type { FrameSetup } from '@raylinea/contracts';

/** Less than this between the page and what is seen is the browser's own bars, not a keyboard. */
const KEYBOARD_MIN_PX = 120;

/** The part of `frame` above the phone's keyboard, in the frame's own pixels; `null` while no keyboard is up. */
export function seenPartOf(frame: HTMLElement): FrameSetup['seen'] {
  const seen = window.visualViewport;
  if (seen === null) return null;
  if (document.documentElement.clientHeight - seen.height <= KEYBOARD_MIN_PX) return null;
  // Both on the whole page: an iPhone moves the page under the keyboard and counts that move twice.
  const { top: inWindow, height } = frame.getBoundingClientRect();
  const top = inWindow + window.scrollY;
  const from = Math.max(top, seen.pageTop);
  const to = Math.min(top + height, seen.pageTop + seen.height);
  return to <= from ? null : { top: from - top, height: to - from };
}

/** Runs `onChange` as the keyboard comes, goes or moves the page, or `frame` gets another size. Returns the way to stop. */
export function followSeenPart(frame: HTMLElement, onChange: () => void): () => void {
  const size = new ResizeObserver(onChange);
  size.observe(frame);
  const seen = window.visualViewport;
  const events = ['resize', 'scroll'] as const;
  for (const event of events) seen?.addEventListener(event, onChange);
  window.addEventListener('scroll', onChange, { capture: true, passive: true });
  return () => {
    size.disconnect();
    for (const event of events) seen?.removeEventListener(event, onChange);
    window.removeEventListener('scroll', onChange, { capture: true });
  };
}
