import type { WiringMarkSaid } from '@raylinea/data/react';
import type { CameraPose, ScreenPoint, ScreenProjector } from '@raylinea/domain';

/** What the scene hands the marks of the wiring each frame, and what a press asks them back (`T-M05-006`). */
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
