'use client';
import type { SceneMove, SceneMoveKind } from '@raylinea/domain';
import { type ThemePalette, theme } from '@raylinea/theme';
import { useFrame } from '@react-three/fiber';
import { type RefObject, useRef } from 'react';
import type { Group, Material, Texture } from 'three';
import type { RoofTopPicture } from './photo-reader';
import { StudioRoofLooks, useRoofMeshes } from './StudioRoofLooks';

/**
 * The 3D model moving into a change (part e, plan step S18): each part that moves is
 * drawn on its own while the move plays — rising from the roof it stands on, growing from the
 * ground, shrinking away, folding up, turning, sinking, lifting or fading — then the model is
 * whole again. Under reduced motion each move is a short fade. The scene animates in its own code,
 * from the motion tokens.
 */

/** OneOhm's `enter` curve: a cubic bezier from (0, 0) to (1, 1), sampled by its time. */
const [X1, Y1, X2, Y2] = theme.motion.easings.enter;
const BEZIER_STEPS = 12;

/** A cubic's middle weights: three ways to pick one of the two middle points. */
const MIDDLE_WEIGHT = 3;
/** A part is never drawn flat to nothing: three.js cannot turn a zero scale back. */
const SMALLEST_SCALE = 1e-3;

function bezier(a: number, b: number, t: number): number {
  const u = 1 - t;
  return MIDDLE_WEIGHT * u * u * t * a + MIDDLE_WEIGHT * u * t * t * b + t * t * t;
}

/** The eased share at a share of the time: the curve's x solved for t, then its y. */
export function eased(time: number): number {
  if (time <= 0) return 0;
  if (time >= 1) return 1;
  let low = 0;
  let high = 1;
  for (let step = 0; step < BEZIER_STEPS; step += 1) {
    const mid = (low + high) / 2;
    if (bezier(X1, X2, mid) < time) low = mid;
    else high = mid;
  }
  return bezier(Y1, Y2, (low + high) / 2);
}

/** Under reduced motion a move only fades: in where a part arrives, out where it leaves. */
const LEAVING: ReadonlySet<SceneMoveKind> = new Set(['shrink', 'sink', 'fade_out']);
export const quietKind = (kind: SceneMoveKind): SceneMoveKind =>
  LEAVING.has(kind) ? 'fade_out' : 'fade_in';

/** One move's group, at a share `s` of the way: scaled or faded about its pivot. */
function placeAt(group: Group, move: SceneMove, s: number, materials: readonly Material[]) {
  // In the scene east is x, up is y and north is −z.
  const pivot = { x: move.pivot.east, y: move.pivot.up, z: -move.pivot.north };
  const leaving = LEAVING.has(move.kind);
  const at = leaving ? 1 - s : s;
  const lift = Math.max(at, SMALLEST_SCALE);
  group.scale.set(1, 1, 1);
  group.position.set(0, 0, 0);
  let opacity = 1;
  switch (move.kind) {
    case 'rise':
    case 'fold':
    case 'sink':
    case 'lift':
      group.scale.y = lift;
      group.position.y = pivot.y * (1 - lift);
      break;
    case 'grow':
    case 'shrink':
      group.scale.setScalar(lift);
      group.position.set(pivot.x * (1 - lift), pivot.y * (1 - lift), pivot.z * (1 - lift));
      break;
    default:
      opacity = at;
  }
  // A see-through material — glass — keeps its own share of the light: the move scales it.
  for (const material of materials) material.opacity = (material.userData.opacity ?? 1) * opacity;
}

/**
 * One moving part of the model, played from `started` (the frame clock, in seconds) over
 * `seconds`. It stays at its end once played: the model takes it back on the next render.
 */
export function RoofMove({
  move,
  started,
  seconds,
  palette,
  top,
  pictureComing,
  map,
}: {
  move: SceneMove;
  started: RefObject<number | null>;
  seconds: number;
  palette: ThemePalette;
  top: RoofTopPicture | null;
  pictureComing: boolean;
  /** The picture the photo's tops wear; `null` while it comes. */
  map: Texture | null;
}) {
  const group = useRef<Group>(null);
  const model = useRoofMeshes(move.parts, top, pictureComing, palette);
  const materials = useRef<Material[]>([]);
  const fades = move.kind === 'fade_in' || move.kind === 'fade_out';
  useFrame(({ clock, invalidate }) => {
    const node = group.current;
    if (node === null) return;
    // The first frame, before the clock is read, draws the move at its start.
    const from = started.current ?? clock.elapsedTime;
    const s = eased((clock.elapsedTime - from) / seconds);
    placeAt(node, move, s, materials.current);
    if (s < 1) invalidate();
  });
  const keep = (material: Material | null) => {
    if (material === null || materials.current.includes(material)) return;
    material.userData.opacity = material.opacity;
    materials.current.push(material);
  };
  return (
    <group ref={group}>
      <StudioRoofLooks model={model} palette={palette} photo={map} keep={keep} fades={fades} />
    </group>
  );
}
