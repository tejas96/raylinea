'use client';
import type { ModelPoint } from '@raylinea/domain';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import type { PerspectiveCamera, Vector3 } from 'three';
import { inLayer } from './row-marks-layer';
import { sceneVectorAt } from './scene-point';
import { steelEyeOf } from './steel-detail';
import type { SteelInScene } from './steel-in-scene';

/**
 * The legs marked by themselves (`T-M05-005`, `E02`, `E25`): an orange ring where each stands, the same
 * size on the screen from near and far, and the names of the things they stand on. Marks that would
 * stand on one another are one: rings with their count, names as the first of them.
 */

/** Two rings nearer than this on the screen are one, and two names. */
const RING_PX = 32;
const NAME_PX = 88;
/** At most this many rings: past it, rings farther apart join too. */
const RINGS_MOST = 24;
/** How far off the eye is counted in steps this big, so the marks join again only now and then. */
const FAR_STEP = 1.25;
/** Over the floor and over a thing's top, so a mark never sinks into it. */
const OVER_M = 0.03;

/** Marks with none nearer than `apartM` to one before it; each counts those it stands for. */
function joinedOf<Mark extends { readonly at: Vector3 }>(marks: readonly Mark[], apartM: number) {
  const joined: { mark: Mark; count: number }[] = [];
  for (const mark of marks) {
    const near = joined.find((one) => one.mark.at.distanceTo(mark.at) < apartM);
    if (near === undefined) joined.push({ mark, count: 1 });
    else near.count += 1;
  }
  return joined;
}

function ringsOf(marks: readonly { readonly at: Vector3 }[], apartM: number) {
  let apart = apartM;
  let rings = joinedOf(marks, apart);
  while (rings.length > RINGS_MOST) {
    apart *= FAR_STEP;
    rings = joinedOf(marks, apart);
  }
  return rings;
}

const placed = ({ east, north, up }: ModelPoint) => sceneVectorAt(east, north, up + OVER_M);
const keyOf = ({ x, y, z }: Vector3) => `${x},${y},${z}`;

export const StudioSteelFeetMarks = memo(function StudioSteelFeetMarks({
  feet,
  things,
  layer,
}: {
  feet: readonly ModelPoint[];
  things: SteelInScene['things'];
  /** The page's own layer, which stands from the start: no mark is made twice as the view starts up. */
  layer: RefObject<HTMLDivElement | null>;
}) {
  const height = useThree((three) => three.size.height);
  const invalidate = useThree((three) => three.invalidate);
  const rings = useMemo(() => feet.map((foot) => ({ at: placed(foot) })), [feet]);
  const names = useMemo(() => things.map(({ at, name }) => ({ at: placed(at), name })), [things]);
  const first = names[0]?.at ?? rings[0]?.at;
  // Only a frame says how far the marks are seen from, so one is drawn as they come.
  useEffect(() => {
    if (first !== undefined) invalidate();
  }, [first, invalidate]);
  /** How many metres a pixel holds at the first mark, in steps; 0 before the first frame: no mark yet. */
  const [metresPerPx, setMetresPerPx] = useState(0);
  const held = useRef(0);
  useFrame(({ camera }) => {
    if (first === undefined) return;
    const eye = steelEyeOf(camera as PerspectiveCamera, height);
    const now = (2 * first.distanceTo(eye.at)) / eye.pxPerUnit;
    const step = FAR_STEP ** Math.round(Math.log(now) / Math.log(FAR_STEP));
    if (step === held.current) return;
    held.current = step;
    setMetresPerPx(step);
  });
  const ringed = useMemo(
    () => (metresPerPx > 0 ? ringsOf(rings, RING_PX * metresPerPx) : []),
    [rings, metresPerPx],
  );
  const named = useMemo(
    () => (metresPerPx > 0 ? joinedOf(names, NAME_PX * metresPerPx) : []),
    [names, metresPerPx],
  );
  const look = { center: true, className: 'hg-steel-tap-mark', ...inLayer(layer) };
  return (
    <>
      {ringed.map(({ mark, count }) => (
        <Html key={keyOf(mark.at)} position={mark.at} {...look}>
          <span className="hg-steel-foot-ring" aria-hidden>
            {count === 1 ? null : count}
          </span>
        </Html>
      ))}
      {named.map(({ mark }) => (
        <Html key={keyOf(mark.at)} position={mark.at} {...look}>
          <span className="hg-steel-tap-name">{mark.name}</span>
        </Html>
      ))}
    </>
  );
});
