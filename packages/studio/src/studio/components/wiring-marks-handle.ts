import type { StudioScreen, WiringMarkSaid } from '@raylinea/data/react';
import type { CameraPose, ScreenPoint, ScreenProjector } from '@raylinea/domain';

/** What the scene hands the marks of the wiring each frame, and what a press asks them back. */
export interface WiringMarksHandle {
  /** Where the world falls on the screen now, the screen's size, and the camera as it stands. */
  frame(
    screen: ScreenProjector,
    size: { readonly width: number; readonly height: number },
    pose: CameraPose,
  ): void;
  /** Where the world falls on the screen as it was drawn last, and where the map starts on the page. */
  now(): { readonly screen: ScreenProjector; readonly left: number; readonly top: number } | null;
  /** What the tag at a point of the map says, or half a finger beside it for a finger. */
  tagAt(at: ScreenPoint, touch: boolean): WiringMarkSaid | null;
}

/**
 * The marks stand over the house in the Wiring step, in another step for an inverter in the way, and in the
 * Result step while the signs point at a thing or a tap picks one: the press is read off their layer.
 */
export const wiringMarksStand = ({
  wiringDrawn: { here, no },
  result: {
    approval: { pin, shown },
  },
}: Pick<StudioScreen, 'wiringDrawn' | 'result'>): boolean =>
  here || no !== null || pin !== null || shown?.picking === true;
