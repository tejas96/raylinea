'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useMemo } from 'react';
import type { Reveal } from '../components/camera-reveal';

/** The length in hand stands outside its side, with − and +: its reach past a reveal's own margin, in CSS pixels. */
const LENGTH_REACH_PX = 40;

/** The one-line note at the foot, which the bars' room never counts (`StudioBottomBar`), in CSS pixels. */
const NOTE_PX = 34;

/**
 * The side whose length is in hand is brought out from under the length's card, by the smallest move:
 * as the side is picked, and again as the card grows to ask. While the length slides the map stays.
 */
export function useSideReveal(
  { roofStep, shown }: Pick<StudioScreen, 'roofStep' | 'shown'>,
  room: { readonly top: number; readonly bottom: number },
): Reveal | null {
  const [roof, side] = roofStep.kind === 'sizing' ? [roofStep.roof, roofStep.edge] : [null, null];
  // biome-ignore lint/correctness/useExhaustiveDependencies: another side, or more room taken at the top, asks again
  const ask = useMemo(() => (side === null ? null : {}), [roof, side, room.top]);
  const corners = roof === null ? undefined : shown?.roofs[roof]?.corners;
  const from = side === null ? undefined : corners?.[side];
  const to = side === null ? undefined : corners?.[(side + 1) % (corners.length || 1)];
  const { bottom } = room;
  return useMemo(() => {
    if (ask === null || from === undefined || to === undefined) return null;
    const box = {
      west: Math.min(from.east, to.east),
      east: Math.max(from.east, to.east),
      south: Math.min(from.north, to.north),
      north: Math.max(from.north, to.north),
    };
    // Lengths are set in the top view, where the outline lies on the ground.
    const under = bottom + NOTE_PX + LENGTH_REACH_PX;
    const clear = { left: 0, right: 0, under, over: LENGTH_REACH_PX };
    return { on: ask, box, upM: 0, room: () => clear };
  }, [ask, from, to, bottom]);
}
