import { openDrawn, type SolidView, solidView } from './drawing-ga-solid';
import { FLOOR_M, panelsReach } from './drawing-ga-views';
import type { DrawingInk, DrawingPart, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, type Room, roundDrawn, shapesDrawn } from './drawing-pen';
import { lengthWays } from './drawing-sizes';
import type { SteelBox } from './drawing-steel-boxes';
import { fromFloorUp, lookOf, type PartLook, steelDrawn } from './drawing-steel-looks';
import type { TableBuilt } from './drawing-steps-seen';
import type { CrewStep } from './drawing-steps-words';
import { STEEL_BUILD_STEPS } from './steel-build';
import { barStepOf, spotStepOf } from './steel-build-order';
import type { V3 } from './steel-maker';
import { STEEL_BAR_KINDS, type SteelBarKind } from './steel-parts';

/** A table in 3D as it stands after each step: what the step puts up in the colour of the new, the rest in grey. */

const LATER = Number.POSITIVE_INFINITY;
const PLACES: ReadonlyMap<CrewStep, number> = new Map(
  ([...STEEL_BUILD_STEPS, 'earth', 'check'] as const).map((step, i) => [step, i]),
);
const placeOf = (step: CrewStep | null): number =>
  step === null ? LATER : (PLACES.get(step) ?? LATER);

const BARS: readonly string[] = STEEL_BAR_KINDS;
const isBar = (of: SteelBox['of']): of is SteelBarKind => BARS.includes(of);
/** The step that puts up a box. */
function stepOf(of: SteelBox['of']): CrewStep | null {
  if (of === 'panel') return 'panels';
  return isBar(of) ? barStepOf(of) : spotStepOf(of);
}

const NEW: DrawingInk = 'sun';
const partOf = (of: SteelBox['of']): DrawingPart => lookOf(of).of;
const isFoot = (of: SteelBox['of']): boolean => partOf(of) === 'block';
/** What the step puts up. One look a kind, so parts of one depth are one mark. */
const looksOf = (look: (of: SteelBox['of']) => Omit<PartLook, 'of'>) => {
  const known = new Map<SteelBox['of'], PartLook>();
  return (of: SteelBox['of']): PartLook => {
    const had = known.get(of) ?? { ...look(of), of: partOf(of) };
    known.set(of, had);
    return had;
  };
};
const newLook = looksOf((of) => ({
  ink: of === 'panel' || isFoot(of) ? 'ink' : NEW,
  fill: NEW,
  wide: isFoot(of) || of === 'panel' ? 0.25 : 0.35,
}));
const doneLook = looksOf((of) => {
  if (of === 'panel') return lookOf(of);
  return { ink: 'soft', fill: isFoot(of) ? 'thing' : 'thin', wide: 0.2 };
});

/** A clamp, an earth point and the way from it, on the paper. */
const CLAMP = 0.75;
const EARTH = 0.95;
/** How far the lengths of the last step stand beside the table, in metres. */
const BESIDE_M = 0.35;

/** The floor under a table, a little past it. */
function floorOf(kind: TableBuilt['kind'], from: number): readonly V3[] {
  const { right, deep } = panelsReach(kind);
  const [left, wide] = [from - FLOOR_M, right[1] + FLOOR_M];
  const [low, high] = [deep[0] - FLOOR_M, deep[1] + FLOOR_M];
  return [
    [left, low, 0],
    [wide, low, 0],
    [wide, high, 0],
    [left, high, 0],
  ];
}

/**
 * How high the two edges of the panels stand, each at the end where the picture leaves room beside it: the low
 * one at its left, the high one at its right.
 */
function edgesDrawn(kind: TableBuilt['kind'], view: SolidView, exact: (m: number) => string) {
  const { right, deep, high, ridge } = panelsReach(kind);
  const edge = (x: number, along: number, up: number, way: number) => {
    const ways = lengthWays({
      from: view.put([x, along, 0]),
      to: view.put([x, along, up]),
      says: exact(up),
    });
    return ways[way] ?? ways[0] ?? [];
  };
  return marksOf('size', [
    ...edge(view.from - BESIDE_M, deep[0], high[0], 0),
    ...edge(right[1] + BESIDE_M, ridge, high[1], 1),
  ]);
}

/** The wire of the earth: from each earth point down to the floor, and away along it. */
function earthDrawn({ earths, kind }: TableBuilt, view: SolidView) {
  const own = earths.filter(([along]) => along >= view.from);
  if (own.length === 0) return [];
  const { right } = panelsReach(kind);
  const away = right[1] + FLOOR_M;
  return marksOf('earth', [
    linesDrawn(
      'earth',
      0.5,
      own.map(([along, deep, up]) =>
        (
          [
            [along, deep, up],
            [along, deep, 0],
            [away, deep, 0],
          ] as const
        ).map(view.put),
      ),
    ),
    ...own.map((at) => roundDrawn({ ink: 'earth', fill: 'earth', wide: 0.1 }, view.put(at), EARTH)),
  ]);
}

const squareAt = ([x, y]: Spot): readonly Spot[] => [
  [x - CLAMP, y - CLAMP],
  [x + CLAMP, y - CLAMP],
  [x + CLAMP, y + CLAMP],
  [x - CLAMP, y + CLAMP],
];

/** Where a table stands in a room, with the floor under it. */
export const stepView = ({ kind }: Pick<TableBuilt, 'kind'>, room: Room): SolidView =>
  solidView(kind.boxes, room, (from) => floorOf(kind, from));

/** The table as it stands after a step; `exact`: a length to the millimetre. */
export function stepDrawn(
  built: TableBuilt,
  step: CrewStep,
  view: SolidView,
  exact: (metres: number) => string,
): readonly SheetMark[] {
  const { kind, clamps } = built;
  const now = placeOf(step);
  const at = (is: (place: number) => boolean) =>
    view.shown.filter(({ of }) => is(placeOf(stepOf(of))));
  const isOpen = (box: SteelBox) => view.isOpen(box);
  const boxes = at((place) => place <= now);
  const looks = (of: SteelBox['of']) => (placeOf(stepOf(of)) === now ? newLook(of) : doneLook(of));
  const seen = view.seen(boxes);
  const clampsAt = placeOf('clamps');
  const shownClamps = now < clampsAt ? [] : clamps.filter(([along]) => along >= view.from);
  return [
    ...marksOf('roof', [
      shapesDrawn({ ink: 'thin', fill: 'paper', wide: 0.25 }, [
        floorOf(kind, view.from).map(view.put),
      ]),
    ]),
    ...steelDrawn(fromFloorUp(seen.filter(({ box }) => !isOpen(box))), view.spot, looks),
    ...openDrawn(
      view,
      seen.filter(({ box }) => isOpen(box)),
      {
        ink: now === placeOf('panels') ? NEW : 'panel',
        wide: now === placeOf('panels') ? 0.5 : 0.2,
      },
    ),
    ...marksOf(
      'steel',
      shownClamps.length === 0
        ? []
        : [
            shapesDrawn(
              { ink: 'ink', fill: now === clampsAt ? NEW : 'ink', wide: 0.15 },
              shownClamps.map((clamp) => squareAt(view.put(clamp))),
            ),
          ],
    ),
    ...(now >= placeOf('earth') ? earthDrawn(built, view) : []),
    ...(step === 'check' && !kind.sloped ? edgesDrawn(kind, view, exact) : []),
  ];
}
