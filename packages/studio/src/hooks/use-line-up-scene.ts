'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useReducedMotion } from '@raylinea/ui';
import { useMemo } from 'react';
import type { MatchCorner } from '../components/StudioLineUpMarks';

/**
 * What the scene draws of Line up the picture: the straight-down picture's move, Compare's sky
 * picture under it with the photo's share, and Match a corner's marks — the same object while
 * none of them changes, so a slider elsewhere never lays the ground again.
 */
export function useLineUpScene(studio: StudioScreen) {
  const { shift, under, sheet } = studio.lineUp;
  const match = sheet.open ? sheet.match : null;
  const photo = match?.step === 'lines' ? match.onPhoto : null;
  const { document } = studio;
  // A corner two roofs share is one target.
  const corners = useMemo<readonly MatchCorner[]>(() => {
    if (photo === null) return [];
    const all = (document?.roofs ?? []).flatMap((roof) => roof.corners);
    const one = new Map(all.map((corner) => [`${corner.east}:${corner.north}`, corner]));
    return [...one.values()].map((corner) => ({ east: corner.east, north: corner.north }));
  }, [photo, document]);
  // A drag is followed with no lag; under reduced motion every move lands at once.
  const still = useReducedMotion();
  const glide = !still && !studio.lineUp.dragging;
  return useMemo(
    () => ({ shift, under, see: sheet.compare, glide, marks: { photo, corners } }),
    [shift, under, sheet.compare, glide, photo, corners],
  );
}
