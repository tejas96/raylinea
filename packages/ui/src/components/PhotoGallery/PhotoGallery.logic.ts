import type { CSSProperties } from 'react';
import type { Photo } from './PhotoGallery.types';

/** The side a photo comes from: 1 from the next one's, -1 from the last one's, 0 from its tile. */
export type PhotoWay = 1 | -1 | 0;

/** The photo in the window, and how it stands there. The next photo starts at rest. */
export interface PhotoAt {
  readonly key: string;
  readonly index: number;
  readonly way: PhotoWay;
  readonly near: boolean;
}

/** After the list changed: the same photo, or the one that came to its place, or none. */
export function settledAt(photos: readonly Photo[], at: PhotoAt): PhotoAt | null {
  const index = photos.findIndex((photo) => photo.key === at.key);
  if (index === at.index) return at;
  if (index >= 0) return { ...at, index };
  const place = Math.min(at.index, photos.length - 1);
  const photo = photos[place];
  return photo === undefined ? null : { key: photo.key, index: place, way: 1, near: false };
}

/** The most photos a row draws; where there are more, its last place says how many. */
const ROW_MOST = 5;

export function rowOf(photos: readonly Photo[]): { shown: readonly Photo[]; left: number } {
  const shown = photos.length > ROW_MOST ? photos.slice(0, ROW_MOST - 1) : photos;
  return { shown, left: photos.length - shown.length };
}

/**
 * As big as its room lets it be and never over its own pixels, before the picture itself is there.
 * One whose size is not known takes the whole room.
 */
export function fitOf({ width, height }: Photo): CSSProperties {
  if (!(width > 0 && height > 0)) return { width: '100cqw', height: '100cqh' };
  return {
    width: `min(100cqw, 100cqh * ${width / height}, ${width}px)`,
    aspectRatio: `${width} / ${height}`,
  };
}

/** How much nearer a press brings a photo. */
export const NEAR = 2.5;

interface Box {
  readonly width: number;
  readonly height: number;
}

export interface Shift {
  readonly x: number;
  readonly y: number;
}

/** How far a near photo moves each way before its edge comes into the room. */
export const reachOf = (photo: Box, room: Box): Shift => ({
  x: Math.max(0, (photo.width * NEAR - room.width) / 2),
  y: Math.max(0, (photo.height * NEAR - room.height) / 2),
});

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

export const heldIn = (shift: Shift, reach: Shift): Shift => ({
  x: within(shift.x, reach.x),
  y: within(shift.y, reach.y),
});

/** A swipe counts from this share of the room, or from this speed in px a second. */
const SWIPE = { share: 0.15, speed: 500 } as const;

/** Where a swipe goes: on, back, or nowhere. A finger pulls the next photo in against its way. */
export function swipeOf(moved: number, speed: number, room: number, rtl: boolean): 1 | -1 | 0 {
  const far = Math.abs(moved) > room * SWIPE.share;
  const fast = Math.abs(speed) > SWIPE.speed && Math.sign(speed) === Math.sign(moved);
  if (!far && !fast) return 0;
  return moved < 0 === rtl ? -1 : 1;
}
