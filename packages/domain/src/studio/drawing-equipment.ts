import type { StudioDocument } from './document';
import { DRAWING_BODY } from './drawing-frame';
import { sizeWithin } from './drawing-letters';
import type { DrawingMark, Spot } from './drawing-marks';
import { boxDrawn, linesDrawn, type Room, wordsDrawn } from './drawing-pen';
import type { WiringPlaces } from './drawing-read';
import type { ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import { numbersSaid } from './numbers-said';
import type { WirePlace } from './wiring';

/** The equipment of the wiring on a plan, each with its name beside the plan. */

/** Something of the wiring with its place, or some of one kind that share a name. */
export interface Standing {
  readonly says: string;
  /** Where its name leads to. */
  readonly at: GroundPoint;
  /** Those that share the name with it. */
  readonly others: readonly GroundPoint[];
}

/** Two of one kind nearer than this stand together: one name says both. */
export const TOGETHER_M = 2.5;
/** More names than these take the plan's room: those that share one then stand further and further apart. */
const NAMES_MAX = 12;
/** No site is wider. */
const SITE_M = 10_000;

export interface StandingKind {
  readonly places: readonly ({ readonly at: GroundPoint } | null)[];
  readonly say: (numbers: string | null) => string;
}

/** Some of one kind, numbered in their order: those that stand together have one name. */
export function together({ places, say }: StandingKind, nearM: number): readonly Standing[] {
  const groups: { readonly numbers: number[]; readonly at: GroundPoint[] }[] = [];
  places.forEach((place, i) => {
    if (place === null) return;
    const { at } = place;
    const near = groups.find((group) =>
      group.at.some(({ east, north }) => Math.hypot(east - at.east, north - at.north) < nearM),
    );
    if (near === undefined) groups.push({ numbers: [i + 1], at: [at] });
    else {
      near.numbers.push(i + 1);
      near.at.push(at);
    }
  });
  return groups.flatMap(({ numbers, at: [at, ...others] }) =>
    at === undefined
      ? []
      : [{ says: say(places.length === 1 ? null : numbersSaid(numbers)), at, others }],
  );
}

/** The place of the DCDB of each inverter, in the order of the inverters: it has the number of its own. */
export const dcdbPlaces = (
  wiring: StudioDocument['wiring'],
  dcdbs: WiringPlaces['dcdbs'],
): readonly (WirePlace | null)[] =>
  (wiring?.boxes ?? []).map(({ id }) => dcdbs.find(({ box }) => box === id)?.place ?? null);

/** The inverters with their DCDBs and the batteries, then the boards, the company's own cases and the meter. */
export function equipmentOf(
  { wiring }: Pick<StudioDocument, 'wiring'>,
  places: Pick<WiringPlaces, 'stands' | 'dcdbs'> | null,
  { battery, place }: DrawingWords,
): readonly Standing[] {
  const {
    boards = [],
    mains = [],
    company = [],
    meter = null,
  }: Partial<WiringPlaces['stands']> = places?.stands ?? {};
  const cases = [...new Set(company.map(({ kind }) => kind))];
  const kinds: readonly StandingKind[] = [
    { places: (wiring?.boxes ?? []).map((box) => box.place), say: place.inverters },
    { places: dcdbPlaces(wiring, places?.dcdbs ?? []), say: place.dcdb },
    { places: (wiring?.batteries ?? []).map((each) => each.place), say: () => battery },
    { places: boards.map((board) => board.place), say: place.acdb },
    { places: mains.map((board) => board.place), say: place.main },
    ...cases.map((kind) => ({
      places: company.filter((each) => each.kind === kind).map((each) => each.place),
      say: () => place.company(kind),
    })),
    { places: [meter], say: () => place.meter },
  ];
  let nearM = TOGETHER_M;
  const named = () => kinds.flatMap((kind) => together(kind, nearM));
  while (named().length > NAMES_MAX && nearM < SITE_M) nearM *= 2;
  return named();
}

const BOX = 3;
const LETTERS = 3.7;
const NAMES_APART = 5.6;
/** From the plan to the first name over it or under it, and at its sides. */
const OUT = 13;
const ASIDE = 14;
const BODY_RIGHT = DRAWING_BODY.x + DRAWING_BODY.w;

/** The room of one box of the equipment, the same size at every scale. */
export const equipmentRoom = ([x, y]: Spot): Room => ({
  x: x - BOX / 2,
  y: y - BOX / 2,
  w: BOX,
  h: BOX,
});

export const equipmentBox = (at: Spot): DrawingMark =>
  boxDrawn({ ink: 'ink', fill: 'paper', wide: 0.45 }, equipmentRoom(at));

export type PlanSide = 'left' | 'right' | 'over' | 'under';

interface Aside {
  readonly says: string;
  readonly at: Spot;
  readonly others: readonly Spot[];
}

/** The boxes by the side of the plan that each stands nearest to: its name stands out there. */
export function asidesOf(
  standing: readonly Standing[],
  place: Pick<ViewPlace, 'put'>,
  { x, y, w, h }: Room,
): Readonly<Record<PlanSide, readonly Aside[]>> {
  const sides: Record<PlanSide, Aside[]> = { left: [], right: [], over: [], under: [] };
  for (const { says, at: ground, others } of standing) {
    const at = place.put(ground);
    const far: readonly (readonly [PlanSide, number])[] = [
      ['left', at[0] - x],
      ['right', x + w - at[0]],
      ['over', at[1] - y],
      ['under', y + h - at[1]],
    ];
    const [side] = far.reduce((a, b) => (b[1] < a[1] ? b : a));
    sides[side].push({ says, at, others: others.map(place.put) });
  }
  return sides;
}

/** How high the names over a plan stand, or those under it. */
export const namesHigh = (many: number): number =>
  many === 0 ? 0 : OUT + (many - 1) * NAMES_APART + 3;

/** The lowest a name stands beside the plan: over the bar of the scale. */
const LOWEST = DRAWING_BODY.y + DRAWING_BODY.h - 26;

/** Heights one under the other, each as asked or as near under the last; the lowest push the ones over them up. */
function heightsApart(asked: readonly number[]): readonly number[] {
  const down = [...asked];
  down.forEach((y, i) => {
    down[i] = Math.max(y, (down[i - 1] ?? Number.NEGATIVE_INFINITY) + NAMES_APART);
  });
  let next = Math.max(LOWEST, asked.at(-1) ?? LOWEST) + NAMES_APART;
  for (let i = down.length - 1; i >= 0; i -= 1) {
    next = Math.min(down[i] as number, next - NAMES_APART);
    down[i] = next;
  }
  return down;
}

/** Names at a side of the plan, one under the other, each at its box's height or as near as it has room. */
function namesBeside(
  side: 'left' | 'right',
  names: readonly Aside[],
  { x, w }: Room,
  rightX: number,
) {
  const left = side === 'left';
  const at = left ? x - ASIDE : x + w + ASIDE;
  const room = left ? at - DRAWING_BODY.x - 3 : rightX - 3 - at;
  const sorted = [...names].sort((a, b) => a.at[1] - b.at[1]);
  const heights = heightsApart(sorted.map(({ at: [, boxY] }) => boxY));
  return sorted.flatMap(({ says, at: [boxX, boxY] }, i): DrawingMark[] => {
    const y = heights[i] ?? boxY;
    return [
      linesDrawn('ink', 0.2, [
        [
          [boxX + (left ? -BOX / 2 : BOX / 2), boxY],
          [at, y],
        ],
      ]),
      wordsDrawn(says, [at + (left ? -1.2 : 1.2), y + 1.2], sizeWithin(says, LETTERS, room), {
        from: left ? 'end' : 'start',
      }),
    ];
  });
}

/**
 * Names over a plan or under it: a line straight out of each box, its name at the line's end. The box furthest
 * right has the nearest name, so no line runs through another's name.
 */
function namesAcross(
  side: 'over' | 'under',
  names: readonly Aside[],
  { y, h }: Room,
  rightX: number,
) {
  const out = side === 'over' ? -1 : 1;
  const edge = side === 'over' ? y : y + h;
  const right = Math.min(rightX - 3, side === 'over' ? BODY_RIGHT - 34 : BODY_RIGHT);
  let last = Number.POSITIVE_INFINITY;
  return [...names]
    .sort((a, b) => b.at[0] - a.at[0])
    .flatMap(({ says, at: [boxX, boxY] }, i): DrawingMark[] => {
      const end = edge + out * (OUT + i * NAMES_APART);
      // Two boxes at one place have lines side by side.
      const x = Math.min(boxX, last - 1);
      last = x;
      return [
        linesDrawn('ink', 0.2, [
          [
            [x, boxY + (out * BOX) / 2],
            [x, end],
          ],
        ]),
        wordsDrawn(
          says,
          [x + 1.2, end + (side === 'over' ? 2.6 : 0)],
          sizeWithin(says, LETTERS, right - x),
        ),
      ];
    });
}

/** The boxes with their names round the plan, none further right than `rightX`. */
export const equipmentDrawn = (
  sides: ReturnType<typeof asidesOf>,
  plan: Room,
  rightX = BODY_RIGHT,
): readonly DrawingMark[] => [
  ...namesBeside('left', sides.left, plan, rightX),
  ...namesBeside('right', sides.right, plan, rightX),
  ...namesAcross('over', sides.over, plan, rightX),
  ...namesAcross('under', sides.under, plan, rightX),
  ...Object.values(sides)
    .flat()
    .flatMap(({ at, others }) => [...others, at].map(equipmentBox)),
];
