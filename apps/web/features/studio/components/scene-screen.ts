import type { StudioScreen } from '@raylinea/data/react';
import type { CameraPose, ScreenProjector } from '@raylinea/domain';
import type { Camera } from 'three';

/** The studio's maths for where a scene point lands on the screen, handed down by its hook. */
export type SceneScreen = StudioScreen['screenProjector'];

/**
 * The camera as it stands for the frame being drawn: its place, its turn, and its lens — the lens too,
 * for the view's middle glides by the lens alone (`useGlidingMiddle`) while the camera stands still.
 */
export const cameraPoseOf = (camera: Camera): CameraPose => ({
  position: camera.position,
  quaternion: camera.quaternion,
  projection: camera.projectionMatrix.elements,
});

/**
 * Where the scene's points land on the screen in the frame being drawn.
 * Every mark the page keeps on the model is placed through here. The camera's controls move it
 * before each frame, but its view matrix is refreshed only when the frame is drawn, so a mark
 * placed with `Vector3.project` before the draw trails the model by a frame; this reads where the
 * camera stands and how it is turned now.
 */
export function screenOfFrame(
  screen: SceneScreen,
  camera: Camera,
  size: { readonly width: number; readonly height: number },
): ScreenProjector {
  return screen(cameraPoseOf(camera), size);
}
