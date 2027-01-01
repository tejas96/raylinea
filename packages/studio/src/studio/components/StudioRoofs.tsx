'use client';
import { roofsTopM, type SteelPartsDrawn } from '@raylinea/data/react';
import type { GroundPoint, RoofScene, SceneMotion, StudioView } from '@raylinea/domain';
import { type ThemePalette, theme } from '@raylinea/theme';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import type { Texture } from 'three';
import type { RoofTopPicture } from './photo-reader';
import { StudioRoofLooks, useRoofMeshes } from './StudioRoofLooks';
import { quietKind, RoofMove } from './StudioRoofMotion';
import { sceneParts } from './scene-parts';
import { type SceneScreen, screenOfFrame } from './scene-screen';
import { type SteelBoxes, steelBoxesOf } from './steel-see-through';

/** A roof in the top view lies flat on its picture: the marks over it sit where the picture is. */
const FLAT = 0;
/** In 3D every roof stands at its whole height. */
const STANDING = 1;
/** Below this height a rising roof is not drawn: in the top view the picture is the roof. */
const SHOWN_FROM_M = 0.02;
/**
 * How much of the way to its height a roof rises each second: nineteen-twentieths of the way in
 * the emphasised duration — the walls rising from the ground the first time in 3D.
 */
/** A rise that closes its gap at a steady rate is nineteen-twentieths there after three time constants. */
const TIME_CONSTANTS_TO_RISEN = 3;
const MS_PER_SECOND = 1000;
const RISE_PER_SECOND =
  (TIME_CONSTANTS_TO_RISEN * MS_PER_SECOND) / theme.motion.durations.emphasised;
/** A rise this near its end has arrived: a thousandth of the way. */
const SETTLED_M = 1e-3;

/** Where a point of the model lands on the screen, in CSS pixels; `null` behind the camera. */
export type ScreenOf = (point: GroundPoint, heightM: number) => { x: number; y: number } | null;

/** The page's marks on the model: told each drawn frame where the model now lands on the screen. */
export interface RoofMarksHandle {
  place(screenOf: ScreenOf): void;
  /** A tap on the map, at a point on the page: a length that gave way on an edge there shows. */
  revealAt(x: number, y: number): void;
}

/**
 * How far the roofs have risen, as a share of each one's own height: 0 in the top view, 1 in 3D,
 * rising between them. The marks read it, so a mark sits on the roof's top as the roof rises.
 */
export interface RoofRise {
  current: number;
}

/**
 * The picture a roof's top wears: the ground's own texture, laid by ground metres. A cap's corners
 * carry their east and north as their texture places, so one stretch and shift lay the picture on
 * the roof exactly where it lies on the ground.
 */
function topOf(picture: RoofTopPicture): Texture {
  const top = picture.texture.clone();
  if (picture.uv !== undefined) {
    top.matrixAutoUpdate = false;
    top.matrix.copy(picture.uv);
    top.needsUpdate = true;
    return top;
  }
  const across = picture.east - picture.west;
  const along = picture.north - picture.south;
  top.repeat.set(1 / across, 1 / along);
  top.offset.set(-picture.west / across, -picture.south / along);
  top.needsUpdate = true;
  return top;
}

/** The model's height at the rise now: one stretch for every roof; below a hair it is not drawn. */
function standAt(
  node: { scale: { y: number }; visible: boolean; userData: { metres?: number } },
  rise: number,
) {
  const risen = (node.userData.metres ?? 0) * rise;
  node.scale.y = Math.max(rise, SHOWN_FROM_M);
  node.visible = risen >= SHOWN_FROM_M;
}

/**
 * Every roof of the design (part e, roof looks): the walls, parapets and posts in
 * plaster, the tops the photo shows true wearing it, and every other top and face its material's
 * look. Each height is counted from the ground, so one stretch of the group raises the whole model
 * and nothing on a roof is stretched.
 */
function RoofModel({
  scene,
  top,
  pictureComing,
  map,
  palette,
  rise,
  highest,
  steel,
  children,
}: {
  scene: RoofScene;
  /** The whole model's highest point: while parts move on their own, the group still stands. */
  highest: number;
  /** The Structure step's steel on each roof, which a parapet before it lets through; `null` elsewhere. */
  steel: SteelBoxes | null;
  top: RoofTopPicture | null;
  pictureComing: boolean;
  /** The picture the photo's tops wear; `null` while it comes. */
  map: Texture | null;
  palette: ThemePalette;
  rise: RoofRise;
  /** The parts moving into a change, drawn in the same risen group. */
  children?: ReactNode;
}) {
  const model = useRoofMeshes(scene, top, pictureComing, palette);
  return (
    <group
      ref={(group) => {
        if (group !== null) standAt(group, rise.current);
      }}
      name={sceneParts.roofs}
      userData={{ rises: true, metres: Math.max(model.topM, highest) }}
    >
      <StudioRoofLooks model={model} palette={palette} photo={map} steel={steel} />
      {children}
    </group>
  );
}

/** A motion and the model it moves into, with its id: the screen plays each id once. */
type RoofSceneMotion = SceneMotion & { readonly id: number };

/**
 * The motion playing now: a new one starts in 3D (in the top view the roofs lie flat, and
 * nothing moves), runs its time from the frame it is first drawn, and ends — the model whole
 * again — once played.
 */
function usePlayed(
  motion: RoofSceneMotion | null,
  model: RoofScene,
  view: StudioView,
  still: boolean,
  invalidate: () => void,
) {
  // The motion with the model it moves into: a later model, with no motion of its own, is drawn
  // whole at once, in the same render.
  const [playing, setPlaying] = useState<{ motion: RoofSceneMotion; into: RoofScene } | null>(null);
  const started = useRef<number | null>(null);
  const seconds =
    (still ? theme.motion.durations.fade : theme.motion.durations.emphasised) / MS_PER_SECOND;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new motion is its id
  useEffect(() => {
    if (motion === null || view === 'top') return;
    started.current = null;
    setPlaying({ motion, into: model });
    invalidate();
  }, [motion?.id]);
  const now = playing !== null && playing.into === model ? playing.motion : null;
  useFrame(({ clock }) => {
    if (now === null) return;
    if (started.current === null) started.current = clock.elapsedTime;
    // Played: one state change takes the moving parts back into the model. Until then each frame
    // asks for the next: the scene draws only when asked.
    if (clock.elapsedTime - started.current >= seconds) setPlaying(null);
    else invalidate();
  });
  return { motion: now, started, seconds };
}

/**
 * The design's roofs in the scene: in the top view they lie flat, so the
 * picture shows and the page's marks draw them; in 3D they rise to their heights, with walls and
 * the picture on their tops — their shadow on the ground is the sun view's (`StudioShadeCatcher`).
 * Each drawn frame tells the marks where the model lands. Nothing draws unless something changes.
 */
export const StudioRoofs = memo(function StudioRoofs({
  scene: model,
  view,
  still,
  palette,
  top,
  rise,
  sizing,
  marks,
  screen,
  motion,
  pictureComing,
  steel,
}: {
  /** The 3D model of the design drawn: the kernel's solids and faces. */
  scene: RoofScene;
  view: StudioView;
  still: boolean;
  palette: ThemePalette;
  /** The picture the roofs' tops wear; `null` on the grid, or while it comes. */
  top: RoofTopPicture | null;
  /** A picture is on its way: the roofs that will wear it stay plain until it comes. */
  pictureComing: boolean;
  rise: RoofRise;
  /** The share of its new size the model stands at while the first length grows it. */
  sizing: RefObject<number>;
  marks: RefObject<RoofMarksHandle | null>;
  /** Where a scene point lands on the screen, for the camera as it stands in this frame. */
  screen: SceneScreen;
  /** How the model moves into the last change; each is played once, in 3D. */
  motion: RoofSceneMotion | null;
  /** The Structure step's steel: a parapet that stands before it lets it through; `null` elsewhere. */
  steel: SteelPartsDrawn | null;
}) {
  const scene = useThree((three) => three.scene);
  const camera = useThree((three) => three.camera);
  const size = useThree((three) => three.size);
  const invalidate = useThree((three) => three.invalidate);
  const goal = view === 'top' ? FLAT : STANDING;
  // A view picked starts the rise or the fall; the frames carry it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new goal asks for one more frame
  useEffect(() => invalidate(), [goal, invalidate]);

  useFrame((_, delta) => {
    const now = rise.current;
    if (now !== goal) {
      const step = still ? 1 : Math.min(1, delta * RISE_PER_SECOND);
      const next = now + (goal - now) * step;
      rise.current = Math.abs(goal - next) < SETTLED_M ? goal : next;
      scene.traverse((node) => {
        if (node.userData.rises === true) standAt(node, rise.current);
      });
      invalidate();
    }
    // The marks land where this frame draws the model: the camera as its controls just left it.
    const project = screenOfFrame(screen, camera, size);
    marks.current?.place((point, heightM) => {
      // A mark on a roof's top stands at that roof's height, as far risen as the roof.
      const grown = sizing.current;
      return project(point.east * grown, rise.current * heightM, -point.north * grown);
    });
  });

  const map = useMemo(() => (top === null ? null : topOf(top)), [top]);
  useEffect(() => () => map?.dispose(), [map]);
  const playing = usePlayed(motion, model, view, still, invalidate);
  const highest = roofsTopM(model);
  const boxes = useMemo(() => {
    const found = steel === null ? null : steelBoxesOf(steel, model);
    return found === null || found.size === 0 ? null : found;
  }, [steel, model]);
  return (
    <RoofModel
      scene={playing.motion?.still ?? model}
      highest={highest}
      steel={boxes}
      top={top}
      pictureComing={pictureComing}
      map={map}
      palette={palette}
      rise={rise}
    >
      {playing.motion?.moves.map((move, index) => (
        <RoofMove
          // biome-ignore lint/suspicious/noArrayIndexKey: a motion's moves are fixed while it plays
          key={`${playing.motion?.id}-${index}`}
          move={still ? { ...move, kind: quietKind(move.kind) } : move}
          started={playing.started}
          seconds={playing.seconds}
          palette={palette}
          top={top}
          pictureComing={pictureComing}
          map={map}
        />
      ))}
    </RoofModel>
  );
});
