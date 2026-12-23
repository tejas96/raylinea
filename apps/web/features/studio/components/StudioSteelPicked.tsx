'use client';
import type { SpotFamily, SteelMarkedDrawn, SteelPartsDrawn } from '@raylinea/data/react';
import { MM_PER_M } from '@raylinea/domain';
import { pointOf } from '@raylinea/domain/studio-kernel';
import type { ThemePalette } from '@raylinea/theme';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type PerspectiveCamera,
  type Vector3,
} from 'three';
import { sceneVectorAt } from './scene-point';
import { cameraPoseOf, type SceneScreen, screenOfFrame } from './scene-screen';
import { boxLeastMOf, type SteelEye, steelEyeOf } from './steel-detail';
import type { SteelMarksHandle } from './steel-marks-tap';
import {
  barMatrixOf,
  boxDropOf,
  plainBarOf,
  rowMiddlesOf,
  spotMatrixOf,
  spotShapesOf,
} from './steel-meshes';

/**
 * The picked part in the studio blue (`T-M05-005`, `M06`), a little wider than its own bar so it shows
 * over the zinc, and what the step marks in orange under it (`E02`, `E25`); and each frame the scene
 * draws, where the world falls on the screen, handed to the sizes over the 3D (`StudioSteelMarks`) so
 * they keep to the steel. Every lit bar of one colour is one instance of one mesh: All steel lighting
 * every row of a factory roof is one draw, not thousands.
 */

/** The blue stands this much wider than the bar, and at least this far round it, in metres. */
const GROW = 1.3;
const ROUND_M = 0.008;
/** A bar with no section of its own is drawn this thick. */
const THIN_MM = 30;
/** Over the steel and the glass panels; the picked blue over the orange. */
const PICKED_ORDER = 8;
const MARKED_ORDER = 7;
const untouched = () => null;

/**
 * A bar drawn in the studio blue: a little wider than its own section, so it shows over the zinc —
 * and than `leastM`, the width a far table's plain box is drawn at, or the blue sinks inside it.
 */
export function pickedBarMatrix(made: SteelPartsDrawn, bar: number, leastM = 0): Matrix4 {
  const section = made.sizes[made.bars.size[bar] as number];
  const across = (millimetres: number) => Math.max(millimetres / MM_PER_M, leastM) * GROW + ROUND_M;
  const { b, h } = section ?? { b: THIN_MM, h: THIN_MM };
  const dropM = boxDropOf(h / MM_PER_M, leastM);
  return barMatrixOf(made, bar, across(b), across(h), new Matrix4(), dropM);
}

/** A table's least width from this eye: its plain box's. */
export function tableLeastOf(middles: readonly Vector3[], table: number, eye: SteelEye): number {
  const middle = middles[table];
  return middle === undefined ? 0 : boxLeastMOf(middle.distanceTo(eye.at), eye);
}

/**
 * Each lit bar's least width from this eye: its table's plain box's, worked out once a table and kept
 * in `byTable`, so a caller can tell later whether the eye has moved a table's width on.
 */
export function barLeastOf(
  made: SteelPartsDrawn,
  middles: readonly Vector3[],
  eye: SteelEye,
  byTable: Map<number, number>,
): (bar: number) => number {
  return (bar) => {
    const table = made.bars.row[bar] as number;
    let least = byTable.get(table);
    if (least === undefined) {
      least = tableLeastOf(middles, table, eye);
      byTable.set(table, least);
    }
    return least;
  };
}

const leastsOf = (
  made: SteelPartsDrawn,
  shown: readonly number[],
  middles: readonly Vector3[],
  eye: SteelEye,
): Float32Array => Float32Array.from(shown, barLeastOf(made, middles, eye, new Map()));

const sameLeasts = (a: Float32Array | null, b: Float32Array): boolean =>
  a !== null && a.length === b.length && a.every((least, i) => least === b[i]);

/** A picked small part is drawn as a block this wide round it, so it shows over its own part. */
const SPOT_M = 0.09;
/** A marked block or plate is drawn at its own size, a little bigger, so it shows over the concrete. */
const FOOT_GROW = 1.06;
const FOOT_FAMILIES: ReadonlySet<SpotFamily> = new Set(['block', 'plate']);

/** A foot drawn at its own size, grown from its base; `null` for a small part drawn as a block. */
function footMatrix(made: SteelPartsDrawn, spot: number, family: SpotFamily): Matrix4 | null {
  if (!FOOT_FAMILIES.has(family)) return null;
  return spotMatrixOf(made, spot, family).multiply(
    new Matrix4().makeScale(FOOT_GROW, FOOT_GROW, FOOT_GROW),
  );
}

/** Parts drawn in one colour over the steel: one instanced mesh for the bars, a block for each small part. */
function LitParts({
  made,
  bars,
  spots,
  colour,
  order,
  families = null,
}: {
  made: SteelPartsDrawn;
  bars: readonly number[];
  spots: readonly number[];
  colour: string;
  order: number;
  /** How each kind of small part is drawn: given, a block or a plate is lit at its own size. */
  families?: readonly SpotFamily[] | null;
}) {
  const camera = useThree((three) => three.camera);
  const size = useThree((three) => three.size);
  const invalidate = useThree((three) => three.invalidate);
  const middles = useMemo(() => rowMiddlesOf(made), [made]);
  const shown = useMemo(() => bars.filter((bar) => bar < made.bars.count), [made, bars]);
  const mesh = useRef<InstancedMesh>(null);
  const laid = useRef<Float32Array | null>(null);
  /** Lay each lit bar round the width its table is drawn at from where the camera stands now. */
  const lay = (always: boolean) => {
    const held = mesh.current;
    if (held === null) return;
    const eye = steelEyeOf(camera as PerspectiveCamera, size.height);
    const leasts = leastsOf(made, shown, middles, eye);
    if (!always && sameLeasts(laid.current, leasts)) return;
    laid.current = leasts;
    shown.forEach((bar, i) => {
      held.setMatrixAt(i, pickedBarMatrix(made, bar, leasts[i]));
    });
    held.instanceMatrix.needsUpdate = true;
    invalidate();
  };
  // A far table's boxes widen in steps as the camera goes out: the colour widens with them.
  useFrame(() => lay(false));
  // biome-ignore lint/correctness/useExhaustiveDependencies: new parts or new steel ask for one frame
  useEffect(() => invalidate(), [bars, spots, made, invalidate]);
  const shape = useMemo(() => plainBarOf(), []);
  const block = useMemo(() => new BoxGeometry(1, 1, 1), []);
  useEffect(() => () => block.dispose(), [block]);
  const based = useMemo(() => spotShapesOf().block, []);
  useEffect(() => () => based.dispose(), [based]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.92, depthWrite: false }),
    [colour],
  );
  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => material.dispose(), [material]);
  // The room is the count alone: a new count is a new mesh, its matrices laid again with the new list.
  const room = shown.length;
  // biome-ignore lint/correctness/useExhaustiveDependencies: new parts or new steel lay the colour again
  useLayoutEffect(() => lay(true), [made, shown]);
  const blocks = spots.filter((spot) => spot < made.spots.count);
  if (room === 0 && blocks.length === 0) return null;
  return (
    <>
      {blocks.map((spot) => {
        const family = families?.[made.spots.kind[spot] as number] ?? 'small';
        const foot = families === null ? null : footMatrix(made, spot, family);
        return foot === null ? (
          <mesh
            key={spot}
            geometry={block}
            material={material}
            position={sceneVectorAt(...pointOf(made.spots.at, spot))}
            scale={[SPOT_M, SPOT_M, SPOT_M]}
            renderOrder={order}
            raycast={untouched}
          />
        ) : (
          <mesh
            key={spot}
            geometry={based}
            material={material}
            matrix={foot}
            matrixAutoUpdate={false}
            renderOrder={order}
            raycast={untouched}
          />
        );
      })}
      {room === 0 ? null : (
        <instancedMesh
          key={room}
          ref={mesh}
          args={[undefined, undefined, room]}
          geometry={shape}
          material={material}
          renderOrder={order}
          raycast={untouched}
          frustumCulled={false}
        />
      )}
    </>
  );
}

/**
 * The picked part in the studio blue, over what the step marks orange (`E02`, `E25`); and each frame the
 * scene draws, where the world falls on the screen, handed to the sizes over the 3D.
 */
export const StudioSteelPicked = memo(function StudioSteelPicked({
  handle,
  made,
  bars,
  spots,
  marked,
  families,
  screen,
  palette,
}: {
  /** The studio's maths for where a scene point falls on the screen. */
  screen: SceneScreen;
  handle: RefObject<SteelMarksHandle | null>;
  made: SteelPartsDrawn | null;
  /** The picked bars, and a picked small part, by their place in the maker's lists. */
  bars: readonly number[];
  spots: readonly number[];
  /** What the step draws orange: the checker's marks, or legs with no free place and their feet. */
  marked: SteelMarkedDrawn;
  /** How each kind of small part is drawn: a marked foot is lit at its own size. */
  families: readonly SpotFamily[];
  palette: ThemePalette;
}) {
  const camera = useThree((three) => three.camera);
  const size = useThree((three) => three.size);
  useFrame(() => {
    handle.current?.frame(screenOfFrame(screen, camera, size), size, cameraPoseOf(camera));
  });
  if (made === null) return null;
  return (
    <>
      <LitParts
        made={made}
        bars={marked.bars}
        spots={marked.spots}
        colour={palette.warning}
        order={MARKED_ORDER}
        families={families}
      />
      <LitParts
        made={made}
        bars={bars}
        spots={spots}
        colour={palette['scene-line']}
        order={PICKED_ORDER}
      />
    </>
  );
});
