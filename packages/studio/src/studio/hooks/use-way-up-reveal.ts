'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useEffect, useState } from 'react';
import { type Reveal, revealRoomPx } from '../components/camera-reveal';

/** Half of the mark that stands on the place where people come up, in CSS pixels. */
const MARK_PX = 16;

/**
 * The place a person shows where people come up stays in view as the line at the foot grows under it:
 * the map moves only where the line would cover it, and then by the smallest move. It stays
 * so once the line closes.
 */
export function useWayUpReveal(
  { here, wayUp }: StudioScreen['panels'],
  upM: number,
  roomBottom: number,
): Reveal | null {
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const place = wayUp?.places.at(-1)?.at ?? null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: another place, or more room taken at the foot, asks again
  useEffect(() => {
    if (!here) setReveal(null);
    if (!here || place === null) return;
    const { east, north } = place;
    const round = MARK_PX - revealRoomPx();
    setReveal({
      ...{ on: {}, upM, box: { west: east, east, south: north, north } },
      room: () => ({ left: round, right: round, under: 0, over: round }),
    });
  }, [here, place?.east, place?.north, roomBottom]);
  return reveal;
}
