import { MM_PER_M } from '../format/measurement';
import type { BuildAsk } from './drawing-boxes';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import {
  lightningFacts,
  lightningGrid,
  lightningLegend,
  lightningNotes,
} from './drawing-lightning-lists';
import { type LightningSeen, lightningSeen } from './drawing-lightning-seen';
import type { DrawingMark, DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { linesDrawn, marksOf, type Room, wordsAmid, wordsDrawn } from './drawing-pen';
import { LA_R, laSign, pitSign } from './drawing-pit';
import { guardsOn, planDrawn, planExtent } from './drawing-plan';
import { behindWords, roomOf, wordsPlaced } from './drawing-room';
import { fromSide, type SidePart, sideDrawn, sideLines, sideParts, sideWays } from './drawing-side';
import { nameWays } from './drawing-site-marks';
import { gridBlock, stackHigh, stackOf } from './drawing-tables';
import {
  type Across,
  acrossOf,
  type Extent,
  extentOf,
  northDrawn,
  ringOn,
  scaleBar,
  scaleFor,
  startMark,
  type ViewPlace,
  viewIn,
  waysOn,
} from './drawing-view';
import { stretchesOnce } from './drawing-ways';
import type { DrawingWords } from './drawing-words';
import type { ModelPoint } from './roof-scene';

/** E-06, the LA drawing: where each LA stands and how high, and its strips down to the pit. */

const SIDE_W = 172;
const LIST_W = 132;
/** At the right of the side view, for the heights. */
const HEIGHTS_W = 44;
/** Past so many LAs their list has a sheet of its own, for the side view needs the room. */
const LISTED_MAX = 10;
const LISTS_BESIDE = 3;
const TOP = DRAWING_BODY.y + 20;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h;
const LEFT = DRAWING_BODY.x + 6;
const PLAN: Room = {
  ...{ x: DRAWING_BODY.x + SIDE_W + 10, y: TOP + 20 },
  ...{ w: DRAWING_BODY.w - SIDE_W - 18, h: DRAWING_BODY.h - 78 },
};

/** The LAs on the plan with their names, the strips and the pits, and the names of the things where they fit. */
function planMarks(
  { plan }: BuildAsk,
  { rods, ways, pits, things }: LightningSeen,
  place: ViewPlace,
): readonly SheetMark[] {
  const taken = wordsPlaced();
  const [signs, dug] = [rods.map(({ at }) => laSign(place.put(at))), pits.map(place.put)];
  taken.keep(signs);
  taken.keep(dug.flatMap((at, i) => pitSign(i + 1, at)));
  // An LA always has its name: with no free place for it, at its right.
  const named = (all: readonly (readonly DrawingMark[])[][], must: boolean) =>
    all.flatMap((spots) => {
      const way = spots.find((each) => taken.take(each)) ?? (must ? spots[0] : undefined);
      return way === undefined ? [] : [...behindWords(way), ...way];
    });
  const lines = stretchesOnce(ways);
  const names = rods.map(({ says, at }) => {
    const [x, y] = place.put(at);
    const wide = LA_R + 1.2;
    return [
      [wordsDrawn(says, [x + wide, y + 1.2], 3.6, { bold: true })],
      [wordsDrawn(says, [x - wide, y + 1.2], 3.6, { bold: true, from: 'end' })],
      [wordsAmid(says, [x, y - LA_R - 2.6], 3.6, { bold: true })],
      [wordsAmid(says, [x, y + LA_R + 2.6], 3.6, { bold: true })],
    ] as const;
  });
  const roofs = plan.document.roofs.map((_, i) => i);
  return [
    ...planDrawn(plan, roofs, place),
    ...(lines.length === 0 ? [] : marksOf('earth', [linesDrawn('sun', 0.9, waysOn(place, lines))])),
    ...marksOf('equipment', signs),
    ...marksOf(
      'earth',
      dug.flatMap((at, i) => pitSign(i + 1, at)),
    ),
    ...marksOf(
      'name',
      named(
        names.map((each) => [...each]),
        true,
      ),
    ),
    ...marksOf(
      'name',
      named(
        things.map(({ says, ring }) => [...nameWays(says, roomOf(ringOn(place, ring)))]),
        false,
      ),
    ),
  ];
}

const SAY = 3.2;
const LINE = 4.6;

/** The heights at the right of the side view, none on another. */
function heightsDrawn(
  heights: LightningSeen['heights'],
  { x, y }: { readonly x: number; readonly y: (upM: number) => number },
  { length }: DrawingWords,
): readonly SheetMark[] {
  // From the ground up: each keeps its own height, or stands over the one under it.
  let last = Number.POSITIVE_INFINITY;
  const spots = [...heights].reverse().map((height) => {
    const at = Math.min(y(height.upM), last - LINE);
    last = at;
    return { ...height, at };
  });
  return [
    ...marksOf('size', [
      linesDrawn(
        'size',
        0.15,
        spots.map(({ upM, at }) => [
          [x, y(upM)],
          [x + 3, y(upM)],
          [x + 7, at],
          [x + 9, at],
        ]),
      ),
      ...spots.map(({ upM, says, la, at }) =>
        wordsAmid(`${length(upM)} ${says}`, [x + 10, at], SAY, {
          from: 'start',
          ...(la ? { bold: true } : {}),
          ink: 'size',
        }),
      ),
    ]),
  ];
}

/** All that the side view draws, and how far it reaches: to the ends of the strips, wherever the pit is. */
interface SideSeen {
  readonly parts: readonly SidePart[];
  readonly masts: readonly (readonly ModelPoint[])[];
  readonly extent: Extent;
}

function sideSeen({ plan, upDeg }: BuildAsk, { rods, ways, things, heights }: LightningSeen) {
  const parts = sideParts(plan, things, upDeg);
  const masts = rods.map(({ at, footM, topM }) => [
    { ...at, up: footM },
    { ...at, up: topM },
  ]);
  const { right } = extentOf([
    ...parts.flatMap(({ ring }) => ring),
    ...[...masts, ...ways].flat().map(fromSide(upDeg)),
  ]);
  const extent: Extent = { right, up: [0, Math.max(...heights.map(({ upM }) => upM))] };
  return { parts, masts, extent } satisfies SideSeen;
}

/** The house from the side that the sheet has below, with its heights from the ground. */
function sideView(
  { upDeg }: BuildAsk,
  seen: LightningSeen,
  { parts, masts, extent: { right, up } }: SideSeen,
  { scale, room }: { readonly scale: number; readonly room: Room },
  words: DrawingWords,
) {
  const k = MM_PER_M / scale;
  const floor = room.y + 4 + up[1] * k;
  const spot = (at: Across): Spot => [room.x + 6 + (at.right - right[0]) * k, floor - at.up * k];
  const strips = sideWays(seen.ways, parts, { upDeg, spot });
  const rods = sideWays(masts, parts, { upDeg, spot });
  const end = room.x + 6 + (right[1] - right[0]) * k;
  const marks: readonly SheetMark[] = [
    ...sideDrawn(parts, spot),
    ...marksOf('wall', [
      linesDrawn('ink', 0.7, [
        [
          [room.x, floor],
          [end + 6, floor],
        ],
      ]),
    ]),
    ...marksOf('earth', sideLines(strips, 0.9)),
    ...marksOf('equipment', sideLines(rods, 1.3)),
    ...heightsDrawn(seen.heights, { x: end + 7, y: (upM) => floor - upM * k }, words),
  ];
  return { marks, behind: strips.behind.length + rods.behind.length > 0 };
}

/** The LA drawing, and the list of the LAs on a sheet of its own where it is long; none where the design has no LA. */
export function lightningDrawing(ask: BuildAsk, words: DrawingWords): readonly DrawingSheet[] {
  const seen = lightningSeen(ask, words);
  if (seen === null) return [];
  const { plan, upDeg } = ask;
  const { lightning } = words.electric.build;
  const across = acrossOf(upDeg);
  const roofs = plan.document.roofs.map((_, i) => i);
  const all = extentOf([
    ...plan.document.roofs.flatMap(({ corners }) => corners.map(across)),
    ...[...seen.rods.map(({ at }) => at), ...seen.pits, ...seen.ways.flat()].map(across),
  ]);
  const own = roofs.length === 0 ? all : planExtent(plan.document, roofs, upDeg);
  const corner = { right: own.right[0], up: own.up[0] };
  const listAt = (at: ViewPlace) => lightningGrid(seen, at, corner, words);
  const long = seen.rods.length > LISTED_MAX;
  const listH = long ? HEADING_H : stackHigh([gridBlock(listAt(viewIn(all, upDeg, 1, PLAN)))]);
  const side: Room = {
    ...{ x: LEFT, y: TOP + listH + 24 },
    ...{ w: SIDE_W - HEIGHTS_W, h: FOOT - TOP - listH - 40 },
  };
  const sideAll = sideSeen(ask, seen);
  // One scale for both: a CAD file goes back from a sheet to the ground by one.
  const scale = Math.max(
    scaleFor(all, PLAN),
    scaleFor(sideAll.extent, { w: side.w - 12, h: side.h - 14 }),
  );
  const place = viewIn(all, upDeg, scale, PLAN);
  const view = sideView(ask, seen, sideAll, { scale, room: side }, words);
  const listed = listAt(place);
  const edge = DRAWING_BODY.x + DRAWING_BODY.w;
  const sheet: DrawingSheet = {
    code: 'E-06',
    page: [
      ...headingDrawn(words.title('E-06'), lightning.under, {
        ...{ x: LEFT, y: DRAWING_BODY.y + 2, w: DRAWING_BODY.w - 40 },
      }),
      ...(long
        ? headingDrawn(listed.title, lightning.listed, { x: LEFT, y: TOP, w: LIST_W })
        : stackOf([gridBlock(listed)], { x: LEFT, y: TOP, w: LIST_W })),
      ...headingDrawn(lightning.side((upDeg + 180) % 360), lightning.sideUnder, {
        ...{ x: LEFT, y: side.y - 18, w: SIDE_W },
      }),
      ...marksOf('north', northDrawn(upDeg, [edge - 18, DRAWING_BODY.y + 20], words.north)),
      ...marksOf('scale', scaleBar(place, [edge - 6, FOOT - 12], words)),
      ...stackOf(
        [
          lightningFacts(ask, seen, words),
          lightningLegend(
            seen,
            { behind: view.behind, guards: guardsOn(plan.document, roofs).many > 0 },
            words,
          ),
          lightningNotes(ask, seen, words),
        ],
        DRAWING_COLUMN,
      ),
    ],
    views: [
      place.view([
        ...planMarks(ask, seen, place),
        ...marksOf('start', startMark(place.spot(corner))),
      ]),
      // From the side the house lies on no ground: the view has its scale alone.
      { scale, upDeg: 0, at: [side.x, side.y], ground: { east: 0, north: 0 }, marks: view.marks },
    ],
  };
  return [sheet, ...(long ? furtherSheets('E-06', [listed], LISTS_BESIDE) : [])];
}
