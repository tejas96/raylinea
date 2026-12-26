'use client';
import type { SteelPartsDrawn, SteelPlaced } from '@raylinea/data/react';
import { pointOf } from '@raylinea/domain/studio-kernel';
import type { ThemePalette } from '@raylinea/theme';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo, useState } from 'react';
import { Matrix4, MeshBasicMaterial, type PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { type LegPullHeld, legHeld, type PartPullHeld, useLegHeld } from '../hooks/steel-leg-held';
import { barLeastOf, pickedBarMatrix, tableLeastOf } from './StudioSteelPicked';
import { sceneVectorAt } from './scene-point';
import { type SceneScreen, screenOfFrame } from './scene-screen';
import { steelEyeOf } from './steel-detail';
import { plainBarOf, rowMiddlesOf } from './steel-meshes';

/**
 * A leg on the move, in the scene: while a finger pulls it, its line
 * (or its one leg) in the studio blue where it would stand, with a thin guide along the way it goes —
 * a purlin or a join dragged the same way;
 * while legs are placed, a faint copy of a line where they would go. Each frame it also hands the page
 * where the scene falls on the screen, so a press finds the picked leg by the maths.
 */

/** Over the steel, the glass panels and the picked part. */
const ORDER = 9;
/** The guide runs this far past where the leg may go, and is this thick. */
const GUIDE_PAST_M = 0.3;
const GUIDE_M = 0.012;
/** How faint the copy of a line waiting to be placed is drawn. */
const GHOST_OPACITY = 0.38;
const untouched = () => null;
/** The mark each frame drawn during a pull leaves in the page's performance timeline. */
export const PULL_FRAME = 'steel-pull-frame';
const Z = new Vector3(0, 0, 1);

/**
 * A bar in the studio blue where it stands now: round the width its table is drawn at from the camera,
 * or a far table's plain boxes swallow it.
 */
type Blue = (bar: number) => Matrix4;

/** A thin bar from one scene point to another. */
function segmentMatrix(a: Vector3, b: Vector3, thick: number): Matrix4 {
  const way = b.clone().sub(a);
  const turn = new Quaternion().setFromUnitVectors(Z, way.clone().normalize());
  return new Matrix4().compose(a, turn, new Vector3(thick, thick, way.length()));
}

/** Where a pulled line's bars, or its one leg, would stand; and the guide along the way it goes. */
function pullMatrices(blue: Blue, pull: LegPullHeld): Matrix4[] {
  const { facts, by, way } = pull;
  const [ae, an] = facts.along;
  const [ue, un, uu] = facts.up;
  if (way === 'slide') {
    // The foot slides over the floor; the top rides up the rafter, so the leg grows by the rise.
    const long = Math.hypot(
      facts.top[0] - facts.base[0],
      facts.top[1] - facts.base[1],
      facts.top[2] - facts.base[2],
    );
    const grow = (long + uu * by) / (long || 1);
    const leg = blue(facts.legBar).multiply(new Matrix4().makeScale(1, 1, grow));
    const move = new Matrix4().makeTranslation(sceneVectorAt(ue * by, un * by, 0));
    const [te, tn, tu] = facts.top;
    const upRafter = (s: number) => sceneVectorAt(te + ue * s, tn + un * s, tu + uu * s);
    const guide = segmentMatrix(
      upRafter(facts.slideMin - GUIDE_PAST_M),
      upRafter(facts.slideMax + GUIDE_PAST_M),
      GUIDE_M,
    );
    return [move.multiply(leg), guide];
  }
  const move = new Matrix4().makeTranslation(sceneVectorAt(ae * by, an * by, 0));
  const bars = facts.lineBars.map((bar) => move.clone().multiply(blue(bar)));
  const [be, bn, bu] = facts.base;
  const low = facts.alongMin - GUIDE_PAST_M;
  const high = facts.alongMax + GUIDE_PAST_M;
  const guide = segmentMatrix(
    sceneVectorAt(be + ae * low, bn + an * low, bu),
    sceneVectorAt(be + ae * high, bn + an * high, bu),
    GUIDE_M,
  );
  return way === null ? [guide] : [...bars, guide];
}

/** A join dragged is drawn as a small block this wide where it would stand. */
const JOIN_M = 0.08;
/** A rod's guide runs this far either way at most, and never into a wall or past its roof's edge (`rodRoomOf`). */
const ROD_GUIDE_M = 3;

/**
 * A purlin or a join on the move: its pieces where they would stand, and the guide along its way. The
 * rod draws itself where it would stand (`StudioSteelRods`); here only its guide.
 */
function partMatrices(made: SteelPartsDrawn, blue: Blue, part: PartPullHeld): Matrix4[] {
  const { facts, by, way } = part;
  const shown = facts.ways.filter((_, i) => way === null || way === i);
  const [ae, an, au] = facts.at;
  const most = facts.kind === 'rod' ? ROD_GUIDE_M : Number.POSITIVE_INFINITY;
  const guides = shown.map(({ way: [we, wn, wu], back, on }) => {
    const [low, high] = [Math.max(back, -most), Math.min(on, most)];
    const at = (s: number) => sceneVectorAt(ae + we * s, an + wn * s, au + wu * s);
    return segmentMatrix(at(low - GUIDE_PAST_M), at(high + GUIDE_PAST_M), GUIDE_M);
  });
  const chosen = way === null ? undefined : facts.ways[way];
  if (chosen === undefined || facts.kind === 'rod') return guides;
  const [we, wn, wu] = chosen.way;
  const move = new Matrix4().makeTranslation(sceneVectorAt(we * by, wn * by, wu * by));
  if (facts.kind === 'purlin')
    return [...facts.bars.map((bar) => move.clone().multiply(blue(bar))), ...guides];
  const [se, sn, su] = pointOf(made.spots.at, facts.spot);
  const centre = sceneVectorAt(se + we * by, sn + wn * by, su + wu * by);
  // The bar shape stands on its end: half a block back puts the block's middle on the join.
  centre.z -= JOIN_M / 2;
  return [
    ...guides,
    new Matrix4().compose(centre, new Quaternion(), new Vector3(JOIN_M, JOIN_M, JOIN_M)),
  ];
}

/** A faint copy of a line where legs would be placed. */
function ghostMatrices(made: SteelPartsDrawn, blue: Blue, placed: SteelPlaced): Matrix4[] {
  const range = made.rows[placed.table]?.bars;
  if (range === undefined) return [];
  const move = new Matrix4().makeTranslation(sceneVectorAt(...placed.by));
  const out: Matrix4[] = [];
  for (let bar = range[0]; bar < range[1]; bar++) {
    if (made.bars.line[bar] === placed.line) out.push(move.clone().multiply(blue(bar)));
  }
  return out;
}

export const StudioSteelPartPull = memo(function StudioSteelPartPull({
  made,
  screen,
  palette,
}: {
  made: SteelPartsDrawn | null;
  /** The studio's maths for where a scene point falls on the screen. */
  screen: SceneScreen;
  palette: ThemePalette;
}) {
  const camera = useThree((three) => three.camera);
  const size = useThree((three) => three.size);
  const invalidate = useThree((three) => three.invalidate);
  const { pull, ghost, part } = useLegHeld();
  const pulling = pull !== null || part !== null;
  const held = pulling || ghost !== null;
  // Worked out when something is first held, not each move: the tables do not move under a finger.
  const middles = useMemo(() => (made === null || !held ? [] : rowMiddlesOf(made)), [made, held]);
  // Goes up each time the camera moves a lit table's width on a step, to lay the blue again.
  const [eyeStep, setEyeStep] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new eye step lays the blue round the camera's new place
  const drawn = useMemo(() => {
    const laid = new Map<number, number>();
    if (made === null) return { pulled: [], placed: [], laid };
    const leastOf = barLeastOf(
      made,
      middles,
      steelEyeOf(camera as PerspectiveCamera, size.height),
      laid,
    );
    const blue: Blue = (bar) => pickedBarMatrix(made, bar, leastOf(bar));
    return {
      pulled: [
        ...(pull === null ? [] : pullMatrices(blue, pull)),
        ...(part === null ? [] : partMatrices(made, blue, part)),
      ],
      placed: ghost === null ? [] : ghostMatrices(made, blue, ghost),
      laid,
    };
  }, [made, middles, pull, part, ghost, camera, size.height, eyeStep]);
  useFrame(() => {
    legHeld.seen(screenOfFrame(screen, camera, size));
    // Each frame drawn while a finger pulls is marked, so its rate can be read off the page.
    const now = legHeld.now();
    if (now.pull !== null || now.part !== null) performance.mark(PULL_FRAME);
    // Far tables' boxes widen in steps as the camera goes out: the blue widens with them.
    if (drawn.laid.size === 0) return;
    const eye = steelEyeOf(camera as PerspectiveCamera, size.height);
    for (const [table, least] of drawn.laid) {
      if (tableLeastOf(middles, table, eye) !== least) {
        setEyeStep((step) => step + 1);
        return;
      }
    }
  });
  // A new pull counts its frames from nought.
  useEffect(() => {
    if (pulling) performance.clearMarks(PULL_FRAME);
  }, [pulling]);
  // Each move of the finger draws one frame.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new pull or ghost asks for one frame
  useEffect(() => invalidate(), [pull, ghost, part, invalidate]);
  const shape = useMemo(() => plainBarOf(), []);
  const solid = useMemo(
    () =>
      new MeshBasicMaterial({
        color: palette['scene-line'],
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    [palette],
  );
  const faint = useMemo(
    () =>
      new MeshBasicMaterial({
        color: palette['scene-line'],
        transparent: true,
        opacity: GHOST_OPACITY,
        depthWrite: false,
      }),
    [palette],
  );
  useEffect(() => () => shape.dispose(), [shape]);
  useEffect(() => () => solid.dispose(), [solid]);
  useEffect(() => () => faint.dispose(), [faint]);
  const { pulled, placed } = drawn;
  return (
    <group name="steel-pull">
      {pulled.map((matrix, i) => (
        <mesh
          // The pulled bars stand in one order while the finger moves: their place is their key.
          // biome-ignore lint/suspicious/noArrayIndexKey: the list is rebuilt whole each move
          key={i}
          geometry={shape}
          material={solid}
          matrix={matrix}
          matrixAutoUpdate={false}
          renderOrder={ORDER}
          raycast={untouched}
        />
      ))}
      {placed.map((matrix, i) => (
        <mesh
          // biome-ignore lint/suspicious/noArrayIndexKey: the list is rebuilt whole each move
          key={i}
          geometry={shape}
          material={faint}
          matrix={matrix}
          matrixAutoUpdate={false}
          renderOrder={ORDER}
          raycast={untouched}
        />
      ))}
    </group>
  );
});
