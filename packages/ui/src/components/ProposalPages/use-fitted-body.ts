import { type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { bodyFit } from './ProposalPages.logic';

/** A body with pictures grows with its width: the fit is then read again, until it changes by less than an eye sees. */
const FIT_READS = 10;
const SAME_FIT = 0.001;

/** The fit a body needs in the room, read off the body at the width it will have. */
function fitOf(room: HTMLElement, body: HTMLElement): number {
  const held = body.style.width;
  let fit = 1;
  for (let read = 0; read < FIT_READS; read += 1) {
    body.style.width = `${100 / fit}%`;
    // Words measure shorter at the wider width: the fit is never opened again, or it would swing between the two.
    const next = Math.min(fit, bodyFit(room.clientHeight, body.offsetHeight));
    const settled = fit - next < SAME_FIT;
    fit = next;
    if (settled) break;
  }
  body.style.width = held;
  return fit;
}

/**
 * A page is one sheet of paper, so a body that runs longer than its page — a plan of many parts
 * with the EMI example on — is fitted to it whole rather than cut off or run over the foot: the
 * body is measured at the width it has once it is scaled, again until the fit settles, and scaled down
 * just enough. `1` while it fits, before the first measure, and where `ResizeObserver` is missing.
 */
export function useFittedBody(): readonly [
  RefObject<HTMLDivElement | null>,
  RefObject<HTMLDivElement | null>,
  number,
] {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const room = frame.current;
    const body = content.current;
    if (room === null || body === null || typeof ResizeObserver === 'undefined') return;
    const read = () => setScale(fitOf(room, body));
    const observer = new ResizeObserver(read);
    observer.observe(room);
    observer.observe(body);
    read();
    return () => observer.disconnect();
  }, []);
  return [frame, content, scale] as const;
}
