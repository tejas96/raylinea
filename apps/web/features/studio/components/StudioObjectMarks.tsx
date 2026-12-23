'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ObjectShown } from '@raylinea/data/react';
import type { GuideSpan } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Html, Line } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import { type Camera, DoubleSide, type Object3D, Path, Shape, ShapeGeometry, Vector3 } from 'three';
import { clearOf, clearOfKnob, figureOf, outFrom } from './object-gap-figures';
import type { ObjectLengthInScene } from './objects-bar-note';
import { StudioLengthLabel } from './StudioLengthLabel';

/** The marks on the things in 3D: rings, the keep-clear band, the Sun label. */

const RING_GAP_M = 0.25;
const RING_LIFT_M = 0.05;
const RING_SIDES = 48;
const RING_WIDTH_PX = 2;
const DASH_M = 0.35;
const DASH_GAP_M = 0.25;
const HALF = 0.5;
const DEGREES = 180;
const RING_ORDER = 4;
const BAND_ORDER = 3;
const BAND_OPACITY = 0.32;
/** The Sun label stands this far over the thing's top. */
const LABEL_LIFT_M = 0.6;

/** A ring round a thing's foot: white when sure, amber dashes to check, blue when picked. */
export function Ring({ thing, palette }: { thing: ObjectShown; palette: ThemePalette }) {
  const points = useMemo(() => {
    const radius = Math.max(thing.width, thing.depth) * HALF + RING_GAP_M;
    return Array.from({ length: RING_SIDES + 1 }, (_, i) => {
      const a = (2 * Math.PI * i) / RING_SIDES;
      return [
        thing.at.east + radius * Math.cos(a),
        thing.footM + RING_LIFT_M,
        -(thing.at.north + radius * Math.sin(a)),
      ] as [number, number, number];
    });
  }, [thing.at, thing.width, thing.depth, thing.footM]);
  const tone =
    thing.ring === 'picked'
      ? palette['scene-line']
      : thing.ring === 'check'
        ? palette['scene-sun-gold']
        : palette['scene-mark'];
  return (
    <Line
      points={points}
      color={tone}
      lineWidth={RING_WIDTH_PX}
      dashed={thing.ring === 'check'}
      dashSize={DASH_M}
      gapSize={DASH_GAP_M}
      depthTest={false}
      renderOrder={RING_ORDER}
    />
  );
}

/** The keep-clear gap round the picked thing, in its true shape: panels stay out of it. */
export function KeepClearBand({ thing, palette }: { thing: ObjectShown; palette: ThemePalette }) {
  const gap = thing.keepClearM ?? 0;
  // A pole keeps its gap round its base: its depth is its wires' span.
  const { plan } = thing;
  const geometry = useMemo(() => {
    const w = plan.width * HALF;
    const d = plan.depth * HALF;
    const outer = new Shape();
    outer
      .moveTo(-w - gap, -d - gap)
      .lineTo(w + gap, -d - gap)
      .lineTo(w + gap, d + gap)
      .lineTo(-w - gap, d + gap);
    const inner = new Path();
    inner.moveTo(-w, -d).lineTo(-w, d).lineTo(w, d).lineTo(w, -d);
    outer.holes.push(inner);
    return new ShapeGeometry(outer);
  }, [plan.width, plan.depth, gap]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  if (gap <= 0) return null;
  return (
    <mesh
      geometry={geometry}
      position={[thing.at.east, thing.footM + RING_LIFT_M * HALF, -thing.at.north]}
      rotation={[-Math.PI / 2, 0, (-thing.turnDeg * Math.PI) / DEGREES]}
      renderOrder={BAND_ORDER}
    >
      <meshBasicMaterial
        color={palette['scene-setback']}
        transparent
        opacity={BAND_OPACITY}
        depthWrite={false}
        side={DoubleSide}
      />
    </mesh>
  );
}

/** The Sun label on the picked thing, over its top. */
export function SunLabel({
  things,
  label,
}: {
  things: readonly ObjectShown[];
  label: TranslatedText | null;
}) {
  const picked = things.find((thing) => thing.ring === 'picked');
  if (label === null || picked === undefined) return null;
  return (
    <Html
      position={[picked.at.east, picked.footM + picked.height + LABEL_LIFT_M, -picked.at.north]}
      zIndexRange={[2, 0]}
    >
      {/* Its foot over the thing's top, a step up the screen: clear of the lengths at its foot. */}
      <span className="hg-studio-glass hg-studio-object-sun">{label}</span>
    </Html>
  );
}

/** A length's line stands this far over the thing's foot, clear of the roof's top. */
const LENGTH_LIFT_M = 0.08;
const LENGTH_WIDTH_PX = 2;
const LENGTH_ORDER = 5;
const projected = new Vector3();
/** Where a point of the scene falls on the screen, in the canvas's pixels. */
function screenOf(el: Object3D, camera: Camera, size: { width: number; height: number }) {
  projected.setFromMatrixPosition(el.matrixWorld).project(camera);
  return [(projected.x + 1) * (size.width / 2), (1 - projected.y) * (size.height / 2)] as const;
}

/** Where a point of the figure's own group (a thing's edge) falls on the screen. */
function screenOfPoint(
  el: Object3D,
  point: readonly [number, number, number],
  camera: Camera,
  size: { width: number; height: number },
) {
  projected.set(...point);
  if (el.parent !== null) projected.applyMatrix4(el.parent.matrixWorld);
  projected.project(camera);
  return [(projected.x + 1) * (size.width / 2), (1 - projected.y) * (size.height / 2)] as const;
}

/** A length's figure sits over the Sun label's (2), under the page's own parts. */
const LENGTH_ABOVE = 3;
const LENGTH_Z: [number, number] = [LENGTH_ABOVE, 0];

/** How a length is drawn, for Measure's line to be drawn the same (`StudioMeasureMark`). */
export const lengthLook = {
  liftM: LENGTH_LIFT_M,
  widthPx: LENGTH_WIDTH_PX,
  order: LENGTH_ORDER,
  z: LENGTH_Z,
} as const;

/**
 * The lengths from the thing in hand to the two nearest sides (frames 7 and 10): a thin line from
 * its edge to the side, its figure at the line's middle, as the roof's own lengths are written.
 */
export function SideLengths({
  lengths,
  palette,
  onOpen,
  knobAt,
}: {
  lengths: readonly ObjectLengthInScene[];
  palette: ThemePalette;
  /** A tap on a length opens its box to type the gap; `null` for a reader. */
  onOpen: ((side: number) => void) | null;
  /** Where the turn knob stands on the screen this frame, in the top view. */
  knobAt?: () => { readonly x: number; readonly y: number } | null;
}) {
  // Where the first figure stood on the frame being drawn: the second keeps clear of it.
  const first = useRef<readonly [number, number] | null>(null);
  return lengths.map((length, index) => {
    const up = length.upM + LENGTH_LIFT_M;
    const from: [number, number, number] = [length.from.east, up, -length.from.north];
    const to: [number, number, number] = [length.to.east, up, -length.to.north];
    const middle = figureOf(length, up);
    return (
      <group key={length.side}>
        <Line
          points={[from, to]}
          color={palette['scene-line']}
          lineWidth={LENGTH_WIDTH_PX}
          depthTest={false}
          renderOrder={LENGTH_ORDER}
        />
        <Html
          position={middle}
          center
          zIndexRange={LENGTH_Z}
          calculatePosition={(el, camera, size) => {
            const out = outFrom(screenOfPoint(el, from, camera, size), screenOf(el, camera, size));
            const beside =
              index === 0 || first.current === null ? out : clearOf(first.current, out);
            // The turn knob stands past the thing's side: a figure there moves out from under it.
            const knob = knobAt?.() ?? null;
            const at = knob === null ? beside : clearOfKnob(knob, beside);
            if (index === 0) first.current = at;
            return [at[0], at[1]];
          }}
        >
          {/* A press on a length is its own: the map under it never takes it (`onObjectMark`). */}
          <span data-object-mark>
            <StudioLengthLabel
              text={length.text}
              kind="traced"
              live
              label={length.label}
              onOpen={onOpen === null ? null : () => onOpen(length.side)}
            />
          </span>
        </Html>
      </group>
    );
  });
}

const GUIDE_DASH_M = 0.6;
const GUIDE_GAP_M = 0.4;
const GUIDE_WIDTH_PX = 1.5;

/**
 * The walls and edges the thing in hand is pulled flush to (frame 7): each a dashed line right
 * across the map, the roof step's guides, so the thing lines up with what is far.
 */
export function PullGuides({
  guides,
  upM,
  palette,
}: {
  guides: readonly GuideSpan[];
  upM: number;
  palette: ThemePalette;
}) {
  const up = upM + LENGTH_LIFT_M;
  return guides.map((guide) => (
    <Line
      key={`${guide.from.east}:${guide.from.north}:${guide.to.east}:${guide.to.north}`}
      points={[
        [guide.from.east, up, -guide.from.north],
        [guide.to.east, up, -guide.to.north],
      ]}
      color={palette['scene-line']}
      lineWidth={GUIDE_WIDTH_PX}
      dashed
      dashSize={GUIDE_DASH_M}
      gapSize={GUIDE_GAP_M}
      depthTest={false}
      renderOrder={LENGTH_ORDER}
    />
  ));
}

/** The marks round the thing in hand, in 3D and flat alike: its band, its Sun label, its lengths and guides. */
export function ThingMarks({
  things,
  palette,
  sunLabel,
  lengths,
  openLength,
  guides,
  guidesUpM,
  knobAt,
}: {
  things: readonly ObjectShown[];
  palette: ThemePalette;
  sunLabel: TranslatedText | null;
  lengths: readonly ObjectLengthInScene[];
  openLength: ((side: number) => void) | null;
  guides: readonly GuideSpan[];
  guidesUpM: number;
  /** Where the turn knob stands on the screen this frame, in the top view. */
  knobAt?: () => { readonly x: number; readonly y: number } | null;
}) {
  return (
    <>
      {things.map((thing) =>
        thing.keepClearM === null ? null : (
          <KeepClearBand key={`band:${thing.id}`} thing={thing} palette={palette} />
        ),
      )}
      <SunLabel things={things} label={sunLabel} />
      <SideLengths lengths={lengths} palette={palette} onOpen={openLength} knobAt={knobAt} />
      <PullGuides guides={guides} upM={guidesUpM} palette={palette} />
    </>
  );
}
