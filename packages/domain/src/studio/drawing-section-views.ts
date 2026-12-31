import { heightsDrawn } from './drawing-house-heights';
import { sizeWithin, wordsWide } from './drawing-letters';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, roundDrawn, shapesDrawn, wordsAmid } from './drawing-pen';
import { wordsPlaced } from './drawing-room';
import type { HouseBreak, SectionPlace } from './drawing-section-break';
import { type CutSolid, cornersOfRoof } from './drawing-section-cut';
import type { SectionSeen } from './drawing-section-seen';
import { edgeHeights, insideSaid, lengthsDrawn } from './drawing-section-sizes';
import { behindCut, fromSide, sideDrawn, thingHeights } from './drawing-side';
import { steelDrawn } from './drawing-steel-looks';
import type { Across } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import type { ModelPoint } from './roof-scene';

/** The section of a building on its paper: what is cut is heavy, what stands behind is light. */

const CUT_WIDE = 0.55;
const GUARD_WIDE = 0.35;
const GROUND_WIDE = 0.7;

/** The house where it is cut. */
export const cutLooks = {
  house: { ink: 'ink', fill: 'floor', wide: CUT_WIDE },
  guard: { ink: 'ink', fill: 'thing', wide: GUARD_WIDE },
} as const;

function houseDrawn(
  { house, sloped, slabs }: SectionSeen,
  spot: SectionPlace['spot'],
): readonly SheetMark[] {
  const bodies = house.solids.filter(({ part }) => part === 'body');
  const flat = bodies.filter(({ roof }) => !sloped.has(roof));
  const guards = house.solids.filter(({ part }) => part !== 'body');
  const rings = (solids: readonly CutSolid[]) => solids.map(({ ring }) => ring.map(spot));
  // Under a sloped roof nobody knows a floor: the walls and the ground are its lines.
  const under = bodies.flatMap(({ roof, ring: [left, right, over, up] }) =>
    sloped.has(roof) ? [[up, left, right, over]] : [],
  );
  const slab = flat.flatMap(({ roof, from, to, topM }) => {
    const thick = slabs.get(roof);
    return thick === undefined ? [] : [[from, to].map((right) => ({ right, up: topM - thick }))];
  });
  const lines = [...under, ...slab, ...house.lines].map((line) => line.map(spot));
  const filled = [...rings(bodies), ...house.lofts.map((ring) => ring.map(spot))];
  const { fill } = cutLooks.house;
  return [
    ...(filled.length === 0
      ? []
      : marksOf('roof', [shapesDrawn({ ink: 'ink', fill, wide: 0 }, filled)])),
    ...(flat.length === 0 ? [] : marksOf('roof', [shapesDrawn(cutLooks.house, rings(flat))])),
    ...(lines.length === 0 ? [] : marksOf('roof', [linesDrawn('ink', CUT_WIDE, lines)])),
    ...(guards.length === 0 ? [] : marksOf('wall', [shapesDrawn(cutLooks.guard, rings(guards))])),
  ];
}

/** Half the way between the two lines of a break, how far they go past the house, and their bend. */
const BREAK = 1.3;
const BREAK_PAST = 3;
const BEND = 2.4;

/** The two lines over the house that say a piece of it is left out. */
function breaksDrawn(
  { extent: { right } }: SectionSeen,
  { spot }: SectionPlace,
  breaks: readonly HouseBreak[],
): readonly SheetMark[] {
  return breaks.flatMap(({ fromM }) => {
    const [from, y] = spot({ right: right[0], up: fromM });
    const [to] = spot({ right: right[1], up: fromM });
    const middle = (from + to) / 2;
    const line = (at: number): readonly Spot[] => [
      [from - BREAK_PAST, at],
      [middle - BEND, at],
      [middle - BEND / 3, at - BEND],
      [middle + BEND / 3, at + BEND],
      [middle + BEND, at],
      [to + BREAK_PAST, at],
    ];
    const [over, under] = [line(y - BREAK), line(y + BREAK)];
    return marksOf('note', [
      shapesDrawn({ ink: 'paper', fill: 'paper', wide: 0 }, [[...over, ...[...under].reverse()]]),
      linesDrawn('ink', 0.2, [over, under]),
    ]);
  });
}

const MAST = 1;

/** The LAs, one that stands before the cut as a broken line. */
function rodsDrawn(
  { heights, cut }: SectionSeen,
  spot: SectionPlace['spot'],
): readonly SheetMark[] {
  const see = fromSide(cut.upDeg);
  const masts = heights.rods.map(({ at, footM, topM }) => {
    const { right, farM } = see({ ...at, up: footM });
    return {
      before: farM < cut.atM,
      line: [spot({ right, up: footM }), spot({ right, up: topM })],
    };
  });
  return [true, false].flatMap((before) => {
    const lines = masts.flatMap((mast) => (mast.before === before ? [mast.line] : []));
    return lines.length === 0 ? [] : marksOf('equipment', [linesDrawn('sun', MAST, lines, before)]);
  });
}

const RING = 2.6;
const OVER = 1.6;

/** How high the parts of a table reach at one place along the cut. */
function topAt(parts: SectionSeen['tables'][number]['parts'], right: number): number {
  let topM = Number.NEGATIVE_INFINITY;
  let mostM = Number.NEGATIVE_INFINITY;
  for (const { ring } of parts)
    ring.forEach((to, i) => {
      mostM = Math.max(mostM, to.up);
      const from = ring[(i || ring.length) - 1] as Across;
      const [before, now] = [from.right - right, to.right - right];
      if (before >= 0 !== now >= 0)
        topM = Math.max(topM, from.up + ((to.up - from.up) * before) / (before - now));
    });
  return Number.isFinite(topM) ? topM : mostM;
}

/** The number of a table over it, as every step says it. */
const numberDrawn = (
  { table: { number }, from, to, parts }: SectionSeen['tables'][number],
  spot: SectionPlace['spot'],
): readonly DrawingMark[] => {
  const right = (from + to) / 2;
  const [x, top] = spot({ right, up: topAt(parts, right) });
  const at: Spot = [x, top - RING - OVER];
  const says = `${number}`;
  return [
    roundDrawn({ ink: 'panel', fill: 'paper', wide: 0.25 }, at, RING),
    wordsAmid(says, at, sizeWithin(says, 3, RING * 1.6), { bold: true, ink: 'panel' }),
  ];
};

const NAME = 3;

/** The numbers of the tables: where they have no room side by side, that of every second one, or third. */
function numbersDrawn(
  { tables }: SectionSeen,
  spot: SectionPlace['spot'],
): readonly (readonly DrawingMark[])[] {
  const all = tables.map((table) => numberDrawn(table, spot));
  for (let nth = 1; nth < all.length; nth++) {
    const some = all.filter((_, i) => i % nth === 0);
    const taken = wordsPlaced();
    if (some.every(taken.take)) return some;
  }
  return all.slice(0, 1);
}

/** The names of the rooms and of the things that stand behind the cut, each in its own outline. */
function namesDrawn(
  { plan, roofs, heights, cut }: SectionSeen,
  { spot, k }: SectionPlace,
): readonly (readonly DrawingMark[])[] {
  const see = fromSide(cut.upDeg);
  const { document, scene } = plan;
  const level = (up: number) => (at: Omit<ModelPoint, 'up'>) => see({ ...at, up });
  const rooms = heights.parts.flatMap(({ says, index }) => {
    const { footM, topM } = scene.levels[index] ?? { footM: 0, topM: 0 };
    return roofs.includes(index)
      ? [{ says, ring: cornersOfRoof(document, index), footM, topM }]
      : [];
  });
  const things = heights.things.map((thing) => {
    const [footM, topM] = thingHeights(plan, thing);
    return { says: thing.says, ring: thing.ring, footM, topM };
  });
  return [...things, ...rooms].flatMap(({ says, ring, footM, topM }) => {
    const seen = behindCut(ring.map(level(topM)), cut.atM);
    if (seen.length === 0) return [];
    const rights = seen.map(({ right }) => right);
    const [from, to] = [Math.min(...rights), Math.max(...rights)];
    const wide = (to - from) * k;
    if (wordsWide(says, NAME) > wide - 1 || (topM - footM) * k < NAME * 1.6) return [];
    const [x, y] = spot({ right: (from + to) / 2, up: topM });
    return [[wordsAmid(says, [x, y + NAME], NAME, { ink: 'soft' })]];
  });
}

/** From the house to its heights at the right. */
const TO_HEIGHTS = 5;
const GROUND_PAST = 3;

export function sectionDrawn(
  seen: SectionSeen,
  place: SectionPlace,
  { breaks, heightsWide }: { readonly breaks: readonly HouseBreak[]; readonly heightsWide: number },
  words: DrawingWords,
): { readonly marks: readonly SheetMark[]; readonly numbered: boolean } {
  const { spot } = place;
  const { right } = seen.extent;
  const taken = wordsPlaced();
  const lengths = lengthsDrawn(seen, place, words).marks;
  const edges = edgeHeights(seen, place, words);
  const inside = insideSaid(seen, place, words);
  taken.keep([...lengths, ...edges, ...inside]);
  const free = (all: readonly (readonly DrawingMark[])[]) => all.filter(taken.take);
  const numbers = free(numbersDrawn(seen, spot));
  const names = free(namesDrawn(seen, place));
  const [start, ground] = spot({ right: right[0], up: 0 });
  const [end] = spot({ right: right[1], up: 0 });
  const marks = [
    ...sideDrawn(seen.behind, spot, true),
    ...houseDrawn(seen, spot),
    ...marksOf('wall', [
      linesDrawn('ink', GROUND_WIDE, [
        [
          [start - GROUND_PAST, ground],
          [end + GROUND_PAST, ground],
        ],
      ]),
    ]),
    ...rodsDrawn(seen, spot),
    ...breaksDrawn(seen, place, breaks),
    ...marksOf('name', names.flat()),
    ...seen.tables.flatMap(({ parts }) => steelDrawn(parts, spot)),
    ...marksOf('size', [...lengths, ...edges]),
    ...marksOf('note', inside),
    ...marksOf('number', numbers.flat()),
    ...heightsDrawn(
      seen.heights.listed,
      { x: end + TO_HEIGHTS, y: (up) => spot({ right: 0, up })[1], wide: heightsWide - TO_HEIGHTS },
      words,
    ),
  ];
  return { marks, numbered: numbers.length === seen.tables.length };
}
