'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { RefObject } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import { lidarShown } from '../components/StudioLidar';
import type { RoofMarksHandle } from '../components/StudioRoofs';
import { livesIn3d } from '../constants';

/**
 * A tap on the map that no mark took: the plan's, or a length's, in the top view; in 3D the roof
 * it lands on. In a step that lives in 3D a tap that nothing of the step took is the step's still, as the
 * Panels and Objects steps keep theirs: a roof's sheet is the Roof step's, and one opened here would hold the
 * foot with nothing of the step to show or close it. The Result step takes none here: a tap
 * that picks a thing for a note of the signs is read before (`useWiringDrag`).
 */
export function useMapTap(
  studio: StudioScreen,
  drive: RefObject<StudioDrive | null>,
  besideAt: (x: number, y: number, heightM: number) => ReturnType<StudioDrive['groundAt']>,
  roofMarks: RefObject<RoofMarksHandle | null>,
) {
  const { moves, view } = studio;
  return (x: number, y: number) => {
    studio.lidar.moves.why(false);
    if (livesIn3d(studio.step)) {
      blurField();
      return;
    }
    if (view !== 'top') {
      const at = (heightM: number) => drive.current?.groundAt(x, y, heightM) ?? null;
      const beside = (h: number) => besideAt(x, y, h);
      // With LiDAR on, a tap picks the roof's building for Move; else it opens the roof's sheet.
      (lidarShown(studio) ? studio.lidar.moves.tapAt : moves.tapRoof)(at, beside);
      blurField();
      return;
    }
    const spot = drive.current?.groundAt(x, y, 0) ?? null;
    // Placing the stairs: the tap on an edge is theirs.
    const beside = besideAt(x, y, 0);
    if (spot !== null && moves.tapStairs(spot, beside)) return;
    // The plan takes the tap next: an outline makes its roof.
    if (spot !== null && studio.ownMoves.tapPlan(spot, beside)) return;
    roofMarks.current?.revealAt(x, y);
  };
}

/**
 * A finger's tap leaves the focus in a box. It goes now, before a new sheet is drawn, so a number
 * typed there is kept where it was typed; and only after the tap was read, as the keyboard going
 * moves the scene under the finger.
 */
function blurField() {
  const field = document.activeElement;
  if (field instanceof HTMLInputElement) field.blur();
}
