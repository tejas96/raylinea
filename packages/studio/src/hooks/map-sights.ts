import type { RefObject } from 'react';
import type { StudioDrive } from '../components/camera-drive';

/**
 * The line of sight through a point of the page, at each height; in the top view, where the things
 * lie flat as the roofs do, the same point of the ground at every height.
 */
export const sightThrough =
  (drive: RefObject<StudioDrive | null>, x: number, y: number) => (heightM: number) =>
    drive.current?.groundAt(x, y, drive.current.flat ? 0 : heightM) ?? null;

/** Half a finger, in CSS pixels, and how many places round a press it is read at. */
const FINGER_PX = 14;
const FINGER_PLACES = 8;

/** The sights within half a finger round a press: none of a mouse, which points at one place. */
export function sightsNear(
  drive: RefObject<StudioDrive | null>,
  x: number,
  y: number,
  touch: boolean,
) {
  if (!touch) return [];
  return Array.from({ length: FINGER_PLACES }, (_, i) => {
    const way = (i / FINGER_PLACES) * 2 * Math.PI;
    return sightThrough(drive, x + FINGER_PX * Math.cos(way), y + FINGER_PX * Math.sin(way));
  });
}
