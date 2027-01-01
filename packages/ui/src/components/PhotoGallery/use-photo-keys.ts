import { type KeyboardEvent, useRef } from 'react';
import type { PhotoAt, Shift } from './PhotoGallery.logic';
import type { PhotoHold } from './use-photo-hold';

interface PhotoKeysOptions {
  at: PhotoAt | null;
  count: number;
  go: (to: number) => void;
}

/** How far a key moves a near photo, in px. */
const PAN = 96;

const PANS: Readonly<Record<string, Shift>> = {
  ArrowLeft: { x: PAN, y: 0 },
  ArrowRight: { x: -PAN, y: 0 },
  ArrowUp: { x: 0, y: PAN },
  ArrowDown: { x: 0, y: -PAN },
};

/** The arrows walk the photos, Home and End go to the ends. Near, the arrows move the photo. */
export function usePhotoKeys({ at, count, go }: PhotoKeysOptions) {
  const hold = useRef<PhotoHold | null>(null);

  const toOf = (key: string, place: number, rtl: boolean): number | null => {
    if (key === 'Home') return 0;
    if (key === 'End') return count - 1;
    if (key === 'ArrowLeft') return place + (rtl ? 1 : -1);
    if (key === 'ArrowRight') return place + (rtl ? -1 : 1);
    return null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const box = event.currentTarget;
    // A menu's list is drawn on the page's root, but React hands its keys on to the window.
    if (!box.contains(event.target as Node)) return;
    if (at === null || event.altKey || event.ctrlKey || event.metaKey) return;
    const pan = at.near ? PANS[event.key] : undefined;
    const to = toOf(event.key, at.index, getComputedStyle(box).direction === 'rtl');
    if (pan === undefined && to === null) return;
    event.preventDefault();
    if (pan !== undefined) hold.current?.pan(pan);
    else if (to !== null) go(to);
  };

  return { onKeyDown, hold };
}
