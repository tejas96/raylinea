'use client';
import type { SteelDrawn } from '@raylinea/data/react';
import type { MeasurementSystem, ModelPoint } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useFormat } from '@raylinea/ui';
import { Html, Line } from '@react-three/drei';
import { memo, type ReactNode, useMemo } from 'react';
import { lengthLook } from './StudioObjectMarks';
import { sceneAt } from './scene-point';

/**
 * What the floor keeps of the kind being tapped (`T-M05-005`, `R02`, `R09`, `R13`, `R15`, `E32`), drawn
 * over everything as marks on the picture are, and the same size on the screen however far the camera
 * stands: a dot for each drain, beam, rib or lap tapped, a line for each slab joint or house end, the
 * first tap of a line hollow until its second; the purlins a line of screws gives and the ribs or laps
 * beside one tapped, white, the one the finger gave in blue dots — the screws — with a ring on it,
 * "You tapped here", and the spacing to the next line. While a split is asked (`E04`), the slab joint
 * it asks about, named on the floor, and the gap the halves will stand apart across it.
 */

/** Over the floor by this much, so a mark never sinks into it. */
const OVER_M = 0.03;
/** A line's white, its dark edge round it so it reads on a light sheet, and the line tapped. */
const LINE_PX = 2;
const EDGE_PX = 5;
const EDGE_OPACITY = 0.5;
const TAPPED_PX = 5;
/** The screws of the line tapped: short dashes a little apart, read as dots. */
const SCREW_M = 0.04;
const SCREW_GAP_M = 0.2;
/** Over the steel and the glass. */
const MARK_ORDER = 9;

type At = readonly [number, number, number];
const placed = ({ east, north, up }: ModelPoint): At => sceneAt(east, north, up + OVER_M);
/** A point's key, to the mm: the finger's point and the same point tapped are one mark. */
const MM_DIGITS = 3;
const keyOf = ({ east, north }: ModelPoint) =>
  `${east.toFixed(MM_DIGITS)},${north.toFixed(MM_DIGITS)}`;
const middleOf = (a: ModelPoint, b: ModelPoint): ModelPoint => ({
  east: (a.east + b.east) / 2,
  north: (a.north + b.north) / 2,
  up: (a.up + b.up) / 2,
});

/** Lines of two as one draw: a dark edge under a white line, so each reads on any roof. */
function Lines({ points, palette }: { points: readonly At[]; palette: ThemePalette }) {
  if (points.length === 0) return null;
  const look = { segments: true, depthTest: false, transparent: true } as const;
  return (
    <>
      <Line
        points={[...points]}
        color={palette['scene-shade']}
        lineWidth={EDGE_PX}
        opacity={EDGE_OPACITY}
        renderOrder={MARK_ORDER}
        {...look}
      />
      <Line
        points={[...points]}
        color={palette['scene-mark']}
        lineWidth={LINE_PX}
        renderOrder={MARK_ORDER}
        {...look}
      />
    </>
  );
}

/** A mark of the page over a point of the roof: it keeps its size on the screen. */
function Spot({ at, children }: { at: ModelPoint; children: ReactNode }) {
  return (
    <Html
      position={[...placed(at)]}
      center
      zIndexRange={[...lengthLook.z]}
      className="hg-steel-tap-mark"
    >
      {children}
    </Html>
  );
}

export const StudioSteelTapMarks = memo(function StudioSteelTapMarks({
  taps,
  palette,
  words,
  units,
}: {
  taps: SteelDrawn['taps'];
  palette: ThemePalette;
  /** "You tapped here", and the name of a slab joint a split asks about. */
  words: { readonly here: string; readonly joint: string };
  units: MeasurementSystem;
}) {
  const format = useFormat();
  const drawn = useMemo(() => {
    if (taps === null) return null;
    const pair = ([a, b]: readonly [ModelPoint, ModelPoint]): At[] => [placed(a), placed(b)];
    const others = taps.grid
      .filter((line) => !line.tapped)
      .flatMap((line) => pair([line.a, line.b]));
    const tapped = taps.grid
      .filter((line) => line.tapped)
      .flatMap((line) => pair([line.a, line.b]));
    const apart = taps.apart === null ? [] : pair([taps.apart.a, taps.apart.b]);
    return { lines: [...taps.lines.flatMap(pair), ...others, ...apart], tapped };
  }, [taps]);
  if (taps === null || drawn === null) return null;
  const finger = taps.tapped;
  const fingerKey = finger === null ? null : keyOf(finger);
  return (
    <group name="steel-taps" renderOrder={MARK_ORDER}>
      <Lines points={drawn.lines} palette={palette} />
      {drawn.tapped.length === 0 ? null : (
        <Line
          points={drawn.tapped}
          segments
          color={palette['scene-line']}
          lineWidth={TAPPED_PX}
          dashed
          dashSize={SCREW_M}
          gapSize={SCREW_GAP_M}
          depthTest={false}
          renderOrder={MARK_ORDER}
        />
      )}
      {taps.points.map((point) =>
        keyOf(point) === fingerKey ? null : (
          <Spot key={keyOf(point)} at={point}>
            <span className="hg-steel-tap-dot" aria-hidden />
          </Spot>
        ),
      )}
      {taps.waits === null ? null : (
        <Spot at={taps.waits}>
          <span className="hg-steel-tap-dot" data-waits="true" aria-hidden />
        </Spot>
      )}
      {finger === null ? null : (
        <Spot at={finger}>
          <span className="hg-steel-tap-finger" aria-hidden />
          <span className="hg-steel-tap-here">{words.here}</span>
        </Spot>
      )}
      {taps.joint === null ? null : (
        <Spot at={taps.joint}>
          <span className="hg-steel-tap-name">{words.joint}</span>
        </Spot>
      )}
      {taps.apart === null ? null : (
        <Spot at={middleOf(taps.apart.a, taps.apart.b)}>
          <span className="hg-steel-tap-apart">{format.steelLength(taps.apart.metres, units)}</span>
        </Spot>
      )}
    </group>
  );
});
