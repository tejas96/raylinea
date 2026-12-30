import type { HouseShots } from '@raylinea/data/react';
import { theme } from '@raylinea/theme';
import type { RootState } from '@react-three/fiber';
import { Color, Fog, type Group, Light, PerspectiveCamera, Vector2 } from 'three';
import { type ClearGround, hazeOf } from './camera-limits';
import { type Aim, aimAt } from './house-shots';
import { stageColourOf } from './StudioSkyDome';
import { keepPlanes, nearPlaneOf, type SceneRoom } from './scene-room';

const QUALITY = 0.8;

export async function jpegOf(canvas: HTMLCanvasElement): Promise<Uint8Array<ArrayBuffer>> {
  const blob = await new Promise<Blob | null>((made) => canvas.toBlob(made, 'image/jpeg', QUALITY));
  if (blob === null) throw new Error('A picture of the house could not be made.');
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Draws what is asked, and then the scene again as the person sees it: all in one go, so no frame of it is ever on the
 * screen. `undo` puts back what was changed for it, before that.
 */
export function drawnAside(
  { gl, scene, camera }: RootState,
  draw: () => void,
  undo: () => void = () => undefined,
): void {
  const size = gl.getSize(new Vector2());
  const ratio = gl.getPixelRatio();
  try {
    gl.setPixelRatio(1);
    draw();
  } finally {
    undo();
    gl.setPixelRatio(ratio);
    gl.setSize(size.x, size.y, false);
    gl.render(scene, camera);
  }
}

/** A context that was lost on the way draws nothing, and says nothing: the pictures are empty. */
export function heldGraphics({ gl }: RootState): void {
  if (gl.getContext().isContextLost()) throw new Error('The graphics were lost.');
}

/** How the scene looks in a picture for the drawings. Without one it looks as a proposal shows it. */
export interface ShotLook {
  /** The colour of the air round the house: the far ground does not fade into it. */
  readonly air: string;
  /** What else is changed in the scene for the picture; gives the way back. Where it throws, it changed nothing. */
  readonly dress: () => () => void;
}

/** Past any camera's far plane: nothing fades. */
const NO_HAZE = { near: 1e9, far: 2e9 };

/**
 * Draws the scene once for each picture from a camera of its own. The pictures have a sun of their own in place of
 * the scene's, and what is laid over the house for them: both are in `own`.
 */
export async function shoot<Picture extends string>(
  state: RootState,
  aims: Readonly<Record<Picture, Aim>>,
  { clear, room }: { readonly clear: ClearGround | null; readonly room: SceneRoom },
  own: Group,
  look: ShotLook | null = null,
): Promise<HouseShots<Picture>['shots']> {
  const { gl, scene } = state;
  const fog = scene.fog instanceof Fog ? scene.fog : null;
  const haze = fog && { near: fog.near, far: fog.far };
  const eye = new PerspectiveCamera();
  const lights = scene.children.filter((one) => one instanceof Light);
  const air = [scene.background, fog?.color].filter((one) => one instanceof Color);
  const seen = air.map((colour) => colour.clone());
  const lit = (pictured: boolean) => {
    own.visible = pictured;
    for (const one of lights) one.visible = !pictured;
  };
  // A proposal is light whatever the person's own scheme: the far ground fades into the light one's air.
  const around = look?.air ?? stageColourOf(theme.palettes.light, false, false, null);
  let undress: (() => void) | undefined;
  const drawn: Promise<readonly [string, Uint8Array<ArrayBuffer>]>[] = [];
  const draw = () => {
    lit(true);
    if (look !== null) undress = look.dress();
    for (const colour of air) colour.set(around);
    for (const [picture, aim] of Object.entries<Aim>(aims)) {
      const { distance, tilt, looked } = aimAt(eye, aim);
      keepPlanes(eye, room, distance, nearPlaneOf(distance));
      const far = look === null ? hazeOf(eye.position, looked, tilt, distance, clear) : NO_HAZE;
      if (fog !== null) Object.assign(fog, far);
      gl.setSize(aim.frame.widthPx, aim.frame.heightPx, false);
      gl.render(scene, eye);
      drawn.push(jpegOf(gl.domElement).then((bytes) => [picture, bytes] as const));
    }
  };
  drawnAside(state, draw, () => {
    undress?.();
    lit(false);
    for (const [i, colour] of air.entries()) colour.copy(seen[i] ?? colour);
    if (fog !== null) Object.assign(fog, haze);
  });
  const shots = Object.fromEntries(await Promise.all(drawn));
  heldGraphics(state);
  return shots as HouseShots<Picture>['shots'];
}
