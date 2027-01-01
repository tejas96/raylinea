import { type RefObject, useEffect, useRef, useState } from 'react';
import { type PhotoAt, settledAt } from './PhotoGallery.logic';
import type { Photo } from './PhotoGallery.types';

/** On a tile's press: the key of its photo. */
const TILE = 'data-photo';
export const tileOf = (photo: Photo) => ({ [TILE]: photo.key });

/** Opens the window from a tile, and brings the keyboard back to the tile of the last photo in it. */
export function usePhotoWindow(photos: readonly Photo[], frame: RefObject<HTMLElement | null>) {
  const [held, setHeld] = useState<PhotoAt | null>(null);
  const [from, setFrom] = useState<DOMRect | null>(null);
  // The list may change under the window. Settled at once, a window that lost its last photo stays shut.
  const at = held === null ? null : settledAt(photos, held);
  if (at !== held) setHeld(at);

  const last = useRef<string | null>(null);
  useEffect(() => {
    if (at !== null) last.current = at.key;
  }, [at]);

  const open = (index: number, tile: HTMLElement) => {
    const photo = photos[index];
    if (photo === undefined) return;
    setFrom(tile.getBoundingClientRect());
    setHeld({ key: photo.key, index, way: 0, near: false });
  };
  const onLeft = () => {
    const tiles = frame.current?.querySelectorAll<HTMLElement>(`[${TILE}]`) ?? [];
    return [...tiles].find((tile) => tile.getAttribute(TILE) === last.current) ?? frame.current;
  };
  return { open, shown: { photos, at, from, onAt: setHeld, onLeft } };
}
