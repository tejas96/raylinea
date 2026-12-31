import type { StudioScreen } from '@raylinea/data/react';
import type { StudioPointing } from '@raylinea/data/react/studio';
import type { StudioView, ZoomEnds } from '@raylinea/domain';
import type { RefObject } from 'react';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import type { OwnView } from '../hooks/use-own-view';
import type { StudioDrive } from './camera-drive';
import type { ClearGround, Sharpness } from './camera-limits';
import type { SceneFit, SunFrame } from './camera-poses';
import type { CameraFrame } from './camera-reveal';
import type { SceneRoom } from './scene-room';

/** What the studio's camera is given (`StudioCameraRig.tsx`). */
export interface CameraRigProps {
  view: StudioView;
  free: ChromeRoom;
  still: boolean;
  /** The view stays still as the bars change (drawing, Roofs, the picker) while `clear` is in sight. */
  heldView: StudioScreen['heldView'];
  /** The roofs' ground: the view frames them when it opens. */
  fit: SceneFit | null;
  /** The ask the camera answers: each new one once, with the box from this same render. */
  asked: CameraFrame;
  /** Whether the view is the person's own: then only they, and what they ask to see, change its zoom. */
  ownView: OwnView;
  /** What the person points at, and where our house stands. */
  pointing: StudioPointing;
  /** The picture's sharp ground: the camera never shows past it. `null`: the grid, or no picture yet. */
  clear: ClearGround | null;
  /** The picture's ground per pixel: how close the camera comes, and what the first view opens on. */
  sharpness: Sharpness;
  /** How big the scene is: the far plane grows with it (`sceneRoomOf`). */
  room: SceneRoom;
  /** Filled with what the page's own controls ask of the camera. */
  drive: RefObject<StudioDrive | null>;
  /** Told the view's turn from north up, in radians, each time it changes. */
  onTurn: (turn: number) => void;
  /** Told when the camera reaches or leaves the nearest or the farthest it may stand (A8). */
  onZoomEnds: (ends: ZoomEnds) => void;
  /** LiDAR is on: the camera may stand out over the scan's whole ground and look anywhere on it. */
  lidar: boolean;
  /** The time strip is open: its view frames the day's path over the roofs; `null` while closed. */
  sun: SunFrame | null;
}
