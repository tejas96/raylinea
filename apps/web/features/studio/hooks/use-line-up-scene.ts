'use client';
import type { StudioPicture, StudioScreen } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import { useReducedMotion } from '@raylinea/ui';
import { useMemo } from 'react';
import type { MatchCorner } from '../components/StudioLineUpMarks';
import type { GroundShift } from '../components/scene-pictures';

/**
 * Line up the picture: the straight-down picture's move, laid at its true size (`null`: the
 * picture lies at its own place), and Compare's sky picture under it with the photo's share.
 */
export interface LineUpInScene {
  readonly shift: GroundShift | null;
  readonly under: StudioPicture | null;
  readonly see: number;
  /** A move made at once glides the photo; a drag, or reduced motion, lands at once. */
  readonly glide: boolean;
  /** Match a corner's marks: the photo's corner tapped, and the lines' corners to aim at. */
  readonly marks: {
    readonly photo: GroundPoint | null;
    readonly corners: readonly MatchCorner[];
  };
}

/**
 * What the scene draws of Line up the picture: the straight-down picture's move, Compare's sky
 * picture under it with the photo's share, and Match a corner's marks — the same object while
 * none of them changes, so a slider elsewhere never lays the ground again.
 */
export function useLineUpScene(studio: StudioScreen): LineUpInScene {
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
