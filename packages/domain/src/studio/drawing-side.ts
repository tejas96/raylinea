import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, shapesDrawn } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import type { Stood } from './drawing-standing';
import { type Across, acrossOf } from './drawing-view';
import type { GroundPoint } from './ground';
import { insideRings } from './panel-quads';
import { floorUpAt } from './panel-stand';
import { rowCornersUp } from './rod-stand';
import type { ModelPoint } from './roof-scene';
import { hullOf } from './roof-zones';

/** The house from one side, in its true heights: the walls, the roofs, what stands on them, and the panels. */

/** A point from the side: how far right, how high, and how far away. */
export interface FromSide extends Across {
  readonly farM: number;
}

/** What a person sees who stands before the house and looks up the sheet. */
export const fromSide = (upDeg: number): ((point: ModelPoint) => FromSide) => {
  const across = acrossOf(upDeg);
  return ({ up, ...ground }) => {
    const at = across(ground);
    return { right: at.right, up, farM: at.up };
  };
};

/** One outline of the picture. */
export interface SidePart {
  readonly look: 'house' | 'guard' | 'thing' | 'panel';
  readonly ring: readonly Across[];
  /** Its nearest point: what lies nearer is drawn over it. */
  readonly farM: number;
}

/** Less than this is a side seen along its edge, in square metres. */
const EDGE_ON = 0.01;

function partOf(
  look: SidePart['look'],
  points: readonly ModelPoint[],
  see: (point: ModelPoint) => FromSide,
): readonly SidePart[] {
  const seen = points.map(see);
  const ring = hullOf(seen.map(({ right, up }) => [right, up])).map(([right, up]) => ({
    ...{ right, up },
  }));
  const twice = ring.reduce((sum, from, i) => {
    const to = ring[(i + 1) % ring.length] as Across;
    return sum + from.right * to.up - to.right * from.up;
  }, 0);
  if (Math.abs(twice) / 2 < EDGE_ON) return [];
  let farM = Number.POSITIVE_INFINITY;
  for (const at of seen) farM = Math.min(farM, at.farM);
  return [{ look, ring, farM }];
}

const raised = (points: readonly GroundPoint[], up: number): readonly ModelPoint[] =>
  points.map(({ east, north }) => ({ east, north, up }));

/** How high the floor lies that something stands on. */
export function floorUpOf(
  { document, scene }: Pick<PlanAsk, 'document' | 'scene'>,
  on: string | null,
  at: GroundPoint,
): number {
  const roof = on === null ? -1 : document.roofs.findIndex(({ id }) => id === on);
  return roof === -1 ? 0 : floorUpAt(scene, roof, at);
}

const middleOf = (ring: readonly GroundPoint[]): GroundPoint => ({
  east: ring.reduce((sum, { east }) => sum + east, 0) / ring.length,
  north: ring.reduce((sum, { north }) => sum + north, 0) / ring.length,
});

/** How high a thing stands over the ground: its foot and its top. */
export function thingHeights(
  ask: Pick<PlanAsk, 'document' | 'scene'>,
  { on, ring, highM }: Pick<Stood, 'on' | 'ring' | 'highM'>,
): readonly [footM: number, topM: number] {
  const footM = floorUpOf(ask, on, middleOf(ring));
  return [footM, footM + highM];
}

/** All of a design from the side, what lies farthest first. */
export function sideParts(
  { document, scene, tables }: PlanAsk,
  things: readonly Pick<Stood, 'on' | 'ring' | 'highM'>[],
  upDeg: number,
): readonly SidePart[] {
  const see = fromSide(upDeg);
  const { prisms, faces, walls } = scene;
  return [
    ...prisms.flatMap(({ part, outer, footM, topM, rise }) =>
      partOf(
        part === 'body' ? 'house' : 'guard',
        [footM, topM].flatMap((up) =>
          outer.map(({ east, north }, i) => ({ east, north, up: up + (rise?.[i] ?? 0) })),
        ),
        see,
      ),
    ),
    ...faces.flatMap(({ corners }) => partOf('house', corners, see)),
    ...walls.flatMap(({ from, to, footM, fromTopM, toTopM }) =>
      partOf(
        'house',
        [...raised([from, to], footM), { ...to, up: toTopM }, { ...from, up: fromTopM }],
        see,
      ),
    ),
    ...things.flatMap((thing) => {
      const [footM, topM] = thingHeights({ document, scene }, thing);
      return partOf('thing', [...raised(thing.ring, footM), ...raised(thing.ring, topM)], see);
    }),
    ...tables.flatMap(({ row, roof }) =>
      partOf('panel', rowCornersUp(document, scene, roof, row) ?? [], see),
    ),
  ].sort((a, b) => b.farM - a.farM);
}

const LOOKS = {
  house: { ink: 'ink', fill: 'floor', wide: 0.35 },
  guard: { ink: 'soft', fill: 'floor', wide: 0.18 },
  thing: { ink: 'soft', fill: 'thing', wide: 0.25 },
  panel: { ink: 'panel', fill: 'glass', wide: 0.2 },
} as const;
const PARTS = { house: 'roof', guard: 'wall', thing: 'thing', panel: 'panel' } as const;

/** The picture, its outlines in their places on the paper. */
export const sideDrawn = (
  parts: readonly SidePart[],
  spot: (at: Across) => Spot,
): readonly SheetMark[] =>
  parts.flatMap(({ look, ring }) =>
    marksOf(PARTS[look], [shapesDrawn(LOOKS[look], [ring.map(spot)])]),
  );

/** Something this much nearer hides a line. */
const BEFORE_M = 0.2;

/** Ways as they are seen from the side, what lies behind the house apart. */
export function sideWays(
  ways: readonly (readonly ModelPoint[])[],
  parts: readonly SidePart[],
  { upDeg, spot }: { readonly upDeg: number; readonly spot: (at: Across) => Spot },
): Readonly<Record<'seen' | 'behind', readonly (readonly Spot[])[]>> {
  const see = fromSide(upDeg);
  const flat = ({ right, up }: Across): GroundPoint => ({ east: right, north: up });
  const hides = parts.map(({ ring, farM }) => ({ ring: ring.map(flat), farM }));
  const seen: Spot[][] = [];
  const behind: Spot[][] = [];
  for (const way of ways)
    way.slice(1).forEach((point, i) => {
      const [from, to] = [see(way[i] as ModelPoint), see(point)];
      const line = [spot(from), spot(to)];
      const middle = { right: (from.right + to.right) / 2, up: (from.up + to.up) / 2 };
      const farM = Math.min(from.farM, to.farM);
      const hidden = hides.some(
        (part) => part.farM < farM - BEFORE_M && insideRings(flat(middle), [part.ring]),
      );
      (hidden ? behind : seen).push(line);
    });
  return { seen, behind };
}

const BEHIND = 0.7;

/** LAs or their strips from the side: dashed where the house stands before them. */
export const sideLines = (
  { seen, behind }: ReturnType<typeof sideWays>,
  wide: number,
): readonly DrawingMark[] => [
  ...(behind.length === 0 ? [] : [linesDrawn('sun', wide * BEHIND, behind, true)]),
  ...(seen.length === 0 ? [] : [linesDrawn('sun', wide, seen)]),
];
