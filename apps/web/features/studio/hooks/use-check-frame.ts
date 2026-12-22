'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useMemo } from 'react';
import type { GroundBox } from '../components/camera-poses';

/** The least ground round a checked thing the camera frames, each way from its middle. */
const CHECK_ROOM_M = 6;

/**
 * Check one by one goes to each thing (`T-M05-003`, frame 3): a new ask for each thing in hand,
 * its box with room round it, looked at its middle height, so a tree on the ground stands in the
 * middle of the view; `null` while nothing is checked. Once checking ends, the look glides back
 * to the roofs' top, unless the view is the person's own.
 */
export function useCheckFrame(
  studio: StudioScreen,
): { ask: object; box: GroundBox; upM: number } | null {
  const { note, picked } = studio.objects;
  const id = note?.kind === 'checking' ? (picked?.id ?? null) : null;
  const thing = id === null ? undefined : studio.objectsDrawn.shown.find((each) => each.id === id);
  const ask = useMemo(() => (id === null ? null : {}), [id]);
  const east = thing?.at.east ?? 0;
  const north = thing?.at.north ?? 0;
  const half = Math.max(CHECK_ROOM_M, (thing?.width ?? 0) / 2, (thing?.depth ?? 0) / 2);
  const upM = (thing?.footM ?? 0) + (thing?.height ?? 0) / 2;
  const box = useMemo(
    () => ({ west: east - half, east: east + half, south: north - half, north: north + half }),
    [east, north, half],
  );
  const found = thing !== undefined;
  return useMemo(() => (ask === null || !found ? null : { ask, box, upM }), [ask, found, box, upM]);
}
