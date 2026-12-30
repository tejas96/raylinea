import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, shapesDrawn } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import type { Stood } from './drawing-standing';
import { type Across, acrossOf, outlineOf } from './drawing-view';
import type { GroundPoint } from './ground';
import { insideRings } from './panel-quads';
import { floorUpAt } from './panel-stand';
import { rowCornersUp } from './rod-stand';
import type { ModelPoint, SceneWall } from './roof-scene';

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

/** What of a ring lies farther than a cut through it. */
export function behindCut(ring: readonly FromSide[], fromM: number): readonly FromSide[] {
  return ring.flatMap((to, i): readonly FromSide[] => {
    const from = ring[(i || ring.length) - 1] as FromSide;
    const [before, now] = [from.farM - fromM, to.farM - fromM];
    const kept = now >= 0 ? [to] : [];
    return before >= 0 === now >= 0 ? kept : [between(from, to, before / (before - now)), ...kept];
  });
}

/** The place so far from one point to another, as a share of the way. */
export const between = (from: FromSide, to: FromSide, share: number): FromSide => ({
  right: from.right + (to.right - from.right) * share,
  up: from.up + (to.up - from.up) * share,
  farM: from.farM + (to.farM - from.farM) * share,
});

interface Seeing {
  readonly see: (point: ModelPoint) => FromSide;
  /** Nothing nearer than this is seen. */
  readonly fromM: number;
}

function partOf(
  look: SidePart['look'],
  rings: readonly (readonly ModelPoint[])[],
  { see, fromM }: Seeing,
): readonly SidePart[] {
  const seen = rings.flatMap((ring) => behindCut(ring.map(see), fromM));
  const ring = outlineOf(seen);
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

/** Two ends of walls this near are one. */
const JOINT_M = 0.001;

/** Whether a wall goes on in the line of the one before it, and its top bends down there or not at all. */
function goesOn(before: SceneWall, wall: SceneWall): boolean {
  const wayOf = ({ from, to, fromTopM, toTopM }: SceneWall) => {
    const [east, north] = [to.east - from.east, to.north - from.north];
    const long = Math.hypot(east, north) || 1;
    return { east: east / long, north: north / long, rise: (toTopM - fromTopM) / long };
  };
  const [was, now] = [wayOf(before), wayOf(wall)];
  return (
    before.roof === wall.roof &&
    before.footM === wall.footM &&
    Math.hypot(before.to.east - wall.from.east, before.to.north - wall.from.north) < JOINT_M &&
    Math.abs(before.toTopM - wall.fromTopM) < JOINT_M &&
    was.east * now.east + was.north * now.north > 1 - JOINT_M &&
    was.rise > now.rise - JOINT_M
  );
}

/** Each wall whole: a gable's end is one wall, though its top has two sides. */
function wallsWhole(walls: readonly SceneWall[]): readonly (readonly ModelPoint[])[] {
  const whole: { last: SceneWall; readonly ring: ModelPoint[] }[] = [];
  for (const wall of walls) {
    const { from, to, footM, fromTopM, toTopM } = wall;
    const tops = [
      { ...from, up: fromTopM },
      { ...to, up: toTopM },
    ];
    const before = whole.at(-1);
    if (before !== undefined && goesOn(before.last, wall)) {
      before.ring.push(...raised([to], footM), ...tops);
      before.last = wall;
    } else whole.push({ last: wall, ring: [...raised([from, to], footM), ...tops] });
  }
  return whole.map(({ ring }) => ring);
}

/** All of a design from the side, what lies farthest first; with `fromM`, only what stands behind a cut there. */
export function sideParts(
  { document, scene, tables }: Pick<PlanAsk, 'document' | 'scene' | 'tables'>,
  things: readonly Pick<Stood, 'on' | 'ring' | 'highM'>[],
  upDeg: number,
  fromM = Number.NEGATIVE_INFINITY,
): readonly SidePart[] {
  const seeing: Seeing = { see: fromSide(upDeg), fromM };
  const { prisms, faces, walls } = scene;
  return [
    ...prisms.flatMap(({ part, outer, footM, topM, rise }) =>
      partOf(
        part === 'body' ? 'house' : 'guard',
        [footM, topM].map((up) =>
          outer.map(({ east, north }, i) => ({ east, north, up: up + (rise?.[i] ?? 0) })),
        ),
        seeing,
      ),
    ),
    ...faces.flatMap(({ corners }) => partOf('house', [corners], seeing)),
    ...wallsWhole(walls).flatMap((ring) => partOf('house', [ring], seeing)),
    ...things.flatMap((thing) => {
      const [footM, topM] = thingHeights({ document, scene }, thing);
      return partOf('thing', [raised(thing.ring, footM), raised(thing.ring, topM)], seeing);
    }),
    ...tables.flatMap(({ row, roof }) =>
      partOf('panel', [rowCornersUp(document, scene, roof, row) ?? []], seeing),
    ),
  ].sort((a, b) => b.farM - a.farM);
}

const LOOKS = {
  house: { ink: 'ink', fill: 'floor', wide: 0.35 },
  guard: { ink: 'soft', fill: 'floor', wide: 0.18 },
  thing: { ink: 'soft', fill: 'thing', wide: 0.25 },
  panel: { ink: 'panel', fill: 'glass', wide: 0.2 },
} as const;
/** What only stands behind the thing that a picture is of. */
export const FAINT = { ink: 'soft', fill: 'paper', wide: 0.18 } as const;
const PARTS = { house: 'roof', guard: 'wall', thing: 'thing', panel: 'panel' } as const;

/** The picture, its outlines in their places on the paper; `behind`: the house is not what it is of. */
export const sideDrawn = (
  parts: readonly SidePart[],
  spot: (at: Across) => Spot,
  behind = false,
): readonly SheetMark[] =>
  parts.flatMap(({ look, ring }) => {
    const light = behind && (look === 'house' || look === 'guard');
    return marksOf(PARTS[look], [shapesDrawn(light ? FAINT : LOOKS[look], [ring.map(spot)])]);
  });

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
