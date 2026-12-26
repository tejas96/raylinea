import type { MeasureDrawn, StudioScreen } from '@raylinea/data/react';
import type { MeasurePoint } from '@raylinea/domain';
import { useFormat } from '@raylinea/ui';
import { type RefObject, useMemo } from 'react';

/** A point of the scene: east, up, and north turned the scene's way. */
export type ScenePoint = readonly [number, number, number];

/**
 * Measure as the scene draws it (owner 2026-12-11, board B): its points, its path and, closed, its
 * shape; each side's length written at its middle; while a mouse aims, the live line to the
 * pointer with the length so far; and between two points at different heights the rise and the
 * flat run as a square corner. The top view's points already lie on the plan (`MeasureDrawn`).
 */
export interface MeasureInScene {
  /** The page's layer over the roof's own lines, which the points and the figures stand in. */
  readonly layer: RefObject<HTMLDivElement | null>;
  readonly dots: readonly ScenePoint[];
  /** The point a press holds, by its place in `dots`; `null` with none. */
  readonly held: number | null;
  /** The first point, larger, once a tap on it can close the shape. */
  readonly closable: boolean;
  readonly path: readonly ScenePoint[];
  readonly closed: boolean;
  readonly sides: readonly { readonly at: ScenePoint; readonly text: string }[];
  readonly live: {
    readonly from: ScenePoint;
    readonly to: ScenePoint;
    readonly text: string;
    readonly snap: MeasureDrawn['snap'];
  } | null;
  readonly rise: {
    readonly top: ScenePoint;
    readonly corner: ScenePoint;
    readonly low: ScenePoint;
    readonly riseText: string;
    readonly flatText: string;
  } | null;
}

/** How far over its points Measure's marks are drawn, so a roof's own face never covers them. */
const LIFT_M = 0.05;

const at = (p: MeasurePoint): ScenePoint => [p.east, p.upM + LIFT_M, -p.north];
export const middle = (a: ScenePoint, b: ScenePoint): ScenePoint => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
  (a[2] + b[2]) / 2,
];

type Length = (metres: number) => string;

/** The live line from the last point to where a mouse aims, and the length with it. */
function liveOf(drawn: MeasureDrawn, length: Length): MeasureInScene['live'] {
  const last = drawn.points[drawn.points.length - 1];
  if (drawn.hover === null || drawn.liveM === null || last === undefined) return null;
  return { from: at(last), to: at(drawn.hover), text: length(drawn.liveM), snap: drawn.snap };
}

/** Two points at different heights: the rise up from the lower, and the flat run to the higher. */
function riseOf(drawn: MeasureDrawn, rise: MeasureDrawn['figures']['rise'], length: Length) {
  const [a, b] = drawn.points;
  if (rise === null || a === undefined || b === undefined) return null;
  const [top, low] = a.upM >= b.upM ? [a, b] : [b, a];
  return {
    top: at(top),
    corner: at({ ...top, upM: low.upM }),
    low: at(low),
    riseText: length(rise.riseM),
    flatText: length(rise.flatM),
  };
}

export function useMeasureInScene(
  studio: Pick<StudioScreen, 'measure' | 'measureDrawn' | 'units'>,
  layer: MeasureInScene['layer'],
): MeasureInScene | null {
  const format = useFormat();
  const { measure, measureDrawn: drawn, units } = studio;
  return useMemo(() => {
    if (!measure.on) return null;
    const length: Length = (m) => format.roofLength(m, units, false);
    const dots = drawn.points.map(at);
    const rise = riseOf(drawn, drawn.figures.rise, length);
    // A height shows its rise and run in place of the one slanted side.
    const sides =
      rise !== null
        ? []
        : drawn.figures.sides.map((side) => ({
            at: middle(dots[side.from] as ScenePoint, dots[side.to] as ScenePoint),
            text: length(side.alongM),
          }));
    const first = dots[0];
    return {
      layer,
      dots,
      held: drawn.held,
      closable: drawn.closable,
      path: drawn.closed && first !== undefined ? [...dots, first] : dots,
      closed: drawn.closed,
      sides,
      live: liveOf(drawn, length),
      rise,
    };
  }, [measure, drawn, units, format, layer]);
}
