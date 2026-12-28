'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useState } from 'react';
import { placeFrame, type WiringFrame } from '../components/wiring-framing';

type Place = StudioScreen['result']['approval']['place'];

const framed = (place: Place): WiringFrame | null => {
  const frame = place && placeFrame(place.points, place.faceDeg);
  return frame && { ...frame, ask: {} };
};

/**
 * A line of the signs pressed flies the camera to what it is about; the frame goes as the window closes. A phone's
 * window makes room for the place, and stands tall again after: the place is framed in the room as it is now.
 */
export function useApprovalFrame(
  { result }: Pick<StudioScreen, 'result'>,
  bottom: number,
): WiringFrame | null {
  const { place } = result.approval;
  const [kept, setKept] = useState(() => ({ place, bottom, frame: framed(place) }));
  if (kept.place !== place || (place !== null && kept.bottom !== bottom)) {
    setKept({ place, bottom, frame: framed(place) });
  }
  return kept.frame;
}

/**
 * The window beside the house takes its end: the whole house is framed in the room that is left, as the window
 * opens and as it closes. While a line's place is looked at the house is not framed over it.
 */
export function useApprovalRoom({ result }: Pick<StudioScreen, 'result'>, end: number) {
  const [kept, setKept] = useState<{ readonly end: number; readonly framing: object | null }>({
    ...{ end, framing: null },
  });
  if (kept.end !== end) setKept({ end, framing: {} });
  return result.here && result.approval.place === null ? kept.framing : null;
}
