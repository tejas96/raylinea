'use client';
import type { PanelRowShown } from '@raylinea/data/react';
import { PANEL_THICK_M } from '@raylinea/domain/studio-kernel';
import { useThree } from '@react-three/fiber';
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { BufferGeometry, InstancedMesh, Material, Matrix4 } from 'three';
import { usePanelDepth, type usePanelMaterials, type usePanelShapes } from './panel-materials';
import { footMatricesOf, frameMatricesOf, panelMatricesOf } from './panel-meshes';
import { slabGeometryOf } from './panel-slabs';

/**
 * Some rows of panels in the scene (plan §10): each panel with its frame and its legs, the
 * legs left out where no eye sees them, and on a very big site each run of panels as one slab.
 */

/** How high a flat panel lies over the picture, in metres. */
const FLAT_M = 0.045;
/** An offered panel is its face alone: thin, never of no thickness, which has no right way up. */
const THIN_M = 0.001;
/** An offered panel lies this much over a placed one it may stand on. */
const OFFER_OVER_M = 0.005;
/** The mark on a panel that no longer fits lies this much over its glass. */
const CUT_OVER_M = 0.01;
const CUT_ORDER = 7;
/**
 * In the top view a row that fits covers the thing it stands over, and one that does not lies under what
 * is in its way; an offered panel lies over everything placed.
 */
const FLAT_ORDER = 4;
const BLOCKED_ORDER = 1;
const OFFER_ORDER = 8;
/** A mesh holds this many more than it needs, so a panel added seldom makes a new one. */
const SPARE = 64;

const untouched = () => null;

/** One shape at each of the matrices: a mesh of its own only when many more come. */
const Instances = memo(function Instances({
  geometry,
  material,
  matrices,
  order = 0,
  shadows = false,
  depth,
}: {
  geometry: BufferGeometry;
  material: Material | Material[];
  matrices: readonly Matrix4[];
  order?: number;
  shadows?: boolean;
  /** Its own shadow pass; three.js's when left out. */
  depth?: Material;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const invalidate = useThree((state) => state.invalidate);
  const room = Math.ceil(matrices.length / SPARE) * SPARE;
  useLayoutEffect(() => {
    const at = mesh.current;
    if (at === null) return;
    for (const [i, matrix] of matrices.entries()) at.setMatrixAt(i, matrix);
    at.count = matrices.length;
    at.instanceMatrix.needsUpdate = true;
    at.computeBoundingSphere();
    invalidate();
  }, [matrices, invalidate]);
  if (matrices.length === 0) return null;
  return (
    <instancedMesh
      key={room}
      ref={mesh}
      args={[undefined, undefined, room]}
      geometry={geometry}
      material={material}
      renderOrder={order}
      customDepthMaterial={depth}
      castShadow={shadows}
      receiveShadow={shadows}
      raycast={untouched}
    />
  );
});

/**
 * A panel with its frame and feet is up to 45 triangles, and a picture holds 100,000: past so many panels
 * the legs go, which no eye sees there; past the second number each run of panels is one slab.
 */
const LEGS_UP_TO = 2_200;
const EACH_UP_TO = 10_000;

const panelsIn = (rows: readonly PanelRowShown[]): number =>
  rows.reduce((sum, { model }) => sum + model.panels.length, 0);

/** Runs of panels as slabs, all in one draw. */
function Slabs({
  rows,
  flat,
  material,
  order,
  shadows = false,
}: {
  rows: readonly PanelRowShown[];
  flat: boolean;
  material: Material;
  order: number;
  shadows?: boolean;
}) {
  const geometry = useMemo(() => slabGeometryOf(rows, flat ? FLAT_M : null), [rows, flat]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const depth = usePanelDepth(rows, 'slab');
  return (
    <mesh
      geometry={geometry}
      material={material}
      renderOrder={order}
      customDepthMaterial={depth}
      castShadow={shadows}
      receiveShadow={shadows}
      raycast={untouched}
    />
  );
}

interface RowsLook {
  readonly rows: readonly PanelRowShown[];
  readonly flat: boolean;
  readonly materials: ReturnType<typeof usePanelMaterials>;
  readonly shapes: ReturnType<typeof usePanelShapes>;
  /** The Structure step: the panels are glass over the steel. */
  readonly glass?: boolean;
  /** Rows with steel under them: their plain legs step aside for it. */
  readonly bare?: ReadonlySet<string>;
  /** The plain legs stand at all: the Panels step's; the Structure step draws only its own steel. */
  readonly legs?: boolean;
}

const lookedAs = (rows: readonly PanelRowShown[], look: PanelRowShown['look']) =>
  rows.filter((row) => row.look === look);

/** Red over the panels that no longer fit or are to be taken out; amber over those nobody can reach, and
 * those that only go with a red one. */
function Marks({ rows, flat, materials, shapes }: RowsLook) {
  const [cut, shut] = useMemo(
    () =>
      (
        [
          ['cut', 'goes'],
          ['shut', 'mates'],
        ] as const
      ).map((kinds) => {
        const isMarked = (row: PanelRowShown, cell: number) =>
          kinds.some((kind) => row[kind].has(cell));
        const some = rows.filter((row) => kinds.some((kind) => row[kind].size > 0));
        return panelMatricesOf(some, -CUT_OVER_M, flat ? FLAT_M : null, isMarked);
      }) as [Matrix4[], Matrix4[]],
    [rows, flat],
  );
  return (
    <>
      <Instances geometry={shapes.face} material={materials.cut} matrices={cut} order={CUT_ORDER} />
      <Instances
        geometry={shapes.face}
        material={materials.shut}
        matrices={shut}
        order={CUT_ORDER}
      />
    </>
  );
}

/** Each panel by itself, with its frame and its feet. */
function Each({
  rows,
  flat,
  materials,
  shapes,
  glass = false,
  bare,
  legs: legsOn = true,
}: RowsLook) {
  const laid = useMemo(() => {
    const real = lookedAs(rows, 'real');
    const isCut = ({ cut }: PanelRowShown) => cut.size > 0;
    const legs = legsOn && !flat && panelsIn(rows) <= LEGS_UP_TO;
    const legged = bare === undefined ? rows : rows.filter((row) => !bare.has(row.id));
    const flatM = flat ? FLAT_M : null;
    const overM = flat ? FLAT_M + OFFER_OVER_M : null;
    return {
      placed: panelMatricesOf(
        flat ? real.filter((row) => !isCut(row)) : real,
        PANEL_THICK_M,
        flatM,
      ),
      blocked: flat ? panelMatricesOf(real.filter(isCut), PANEL_THICK_M, flatM) : [],
      offered: panelMatricesOf(lookedAs(rows, 'offer'), THIN_M, overM),
      frames: legs ? frameMatricesOf(legged) : [],
      feet: legs ? footMatricesOf(legged) : [],
    };
  }, [rows, flat, bare, legsOn]);
  const depth = usePanelDepth(rows, 'each');
  return (
    <>
      <Instances
        geometry={flat ? shapes.face : shapes.box}
        material={flat ? materials.flat : glass ? materials.glass : materials.real}
        matrices={laid.placed}
        order={flat ? FLAT_ORDER : 0}
        shadows={!flat && !glass}
        depth={depth}
      />
      <Instances
        geometry={shapes.face}
        material={materials.flat}
        matrices={laid.blocked}
        order={BLOCKED_ORDER}
      />
      <Instances
        geometry={shapes.face}
        material={materials.offer}
        matrices={laid.offered}
        order={OFFER_ORDER}
      />
      <Instances
        geometry={shapes.plain}
        material={materials.frame}
        matrices={laid.frames}
        shadows
      />
      <Instances geometry={shapes.plain} material={materials.foot} matrices={laid.feet} shadows />
    </>
  );
}

/** Some rows with their frames and feet: a few draws for them all, however many there are. */
export const PanelRows = memo(function PanelRows(look: RowsLook) {
  const { rows, flat, materials, glass = false } = look;
  const slabs = useMemo(() => panelsIn(rows) > EACH_UP_TO, [rows]);
  const real = useMemo(() => lookedAs(rows, 'real'), [rows]);
  const offered = useMemo(() => lookedAs(rows, 'offer'), [rows]);
  return (
    <>
      {slabs ? (
        <>
          <Slabs
            rows={real}
            flat={flat}
            material={flat ? materials.flatSlab : glass ? materials.glassSlab : materials.realSlab}
            order={flat ? FLAT_ORDER : 0}
            shadows={!flat && !glass}
          />
          <Slabs rows={offered} flat={flat} material={materials.offerSlab} order={OFFER_ORDER} />
        </>
      ) : (
        <Each {...look} />
      )}
      <Marks {...look} />
    </>
  );
});
