import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { type GaShown, gaNotes, materialsBlock, membersGrid, tableFacts } from './drawing-ga-lists';
import { type TablesSeen, tablesSeen } from './drawing-ga-seen';
import { sideDrawn, sideExtent } from './drawing-ga-side';
import { solidDrawn } from './drawing-ga-solid';
import {
  FIRST,
  FLOOR_M,
  fromAbove,
  fromBefore,
  frontDrawn,
  NEXT,
  seenExtent,
  topDrawn,
} from './drawing-ga-views';
import { sizeWithin } from './drawing-letters';
import type { LoadsAsk } from './drawing-loads-facts';
import { tablesSaid } from './drawing-loads-plan';
import type { DrawingSheet, SheetMark } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { marksOf, type Room, wordsDrawn } from './drawing-pen';
import { type Block, gridBlock, stackHigh, stackOf } from './drawing-tables';
import { type Extent, scaleFor, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/**
 * S-01, the MMS GA drawing: one sheet for each kind of table, drawn from the bars that its steel is made of, and
 * its list of parts on a further one where that is long.
 */

type GaAsk = Omit<LoadsAsk, 'upDeg'>;

const LEFT = DRAWING_BODY.x + 6;
const EDGE = DRAWING_BODY.x + DRAWING_BODY.w;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h;
/** The name of a view, with its scale under it. */
const HEAD_H = 13;
/** For the lengths at the left of a view and at its right. */
const LEFT_W = 16;
const RIGHT_W = 14;
const VIEW_W = EDGE - LEFT - LEFT_W - RIGHT_W;
const VIEW_X = LEFT + LEFT_W;
/** Under the view from above: two lines of lengths. */
const UNDER_TOP = FIRST + NEXT + 5;
const UNDER_FRONT = 5;
/** The least room of the side view, with its name and its lengths. */
const SIDE_H = 88;
const SOLID_W = 92;

/** A view this low has no room for its heights beside it. */
const LOW = 9;

const headed = (title: string, under: string, x: number, y: number, w: number) =>
  marksOf('title', [
    wordsDrawn(title, [x, y + 5], sizeWithin(title, 4.6, w), { bold: true }),
    wordsDrawn(under, [x, y + 9.8], sizeWithin(under, 3.4, w), { ink: 'soft' }),
  ]);

const heightOf = ({ up }: Extent): number => up[1] - up[0];

/** The table from above and from before it, one under the other on one scale; where the rest of the sheet begins. */
function overViews({ kind }: GaShown, words: DrawingWords) {
  const { ga } = words.steel;
  const over = seenExtent(fromAbove(kind.boxes), []);
  const before = seenExtent(fromBefore(kind.boxes), [
    { right: over.right[0] - FLOOR_M, up: 0 },
    { right: over.right[1] + FLOOR_M, up: 0 },
  ]);
  const free = DRAWING_BODY.h - SIDE_H - 2 * HEAD_H - UNDER_TOP - UNDER_FRONT;
  const both: Extent = { right: before.right, up: [0, heightOf(over) + heightOf(before)] };
  const scale = scaleFor(both, { w: VIEW_W, h: free });
  const high = (extent: Extent) => (heightOf(extent) * 1000) / scale;
  const top: Room = {
    ...{ x: VIEW_X, y: DRAWING_BODY.y + 1 + HEAD_H },
    ...{ w: VIEW_W, h: high(over) },
  };
  // A low table's heights stand over it, for they are too long for their lines.
  const lifted = high(before) < LOW ? LOW : 0;
  const front: Room = {
    ...{ x: VIEW_X, y: top.y + top.h + UNDER_TOP + HEAD_H + lifted },
    ...{ w: VIEW_W, h: high(before) },
  };
  const [above, ahead] = [
    viewIn({ ...over, right: before.right }, 0, scale, top),
    viewIn(before, 0, scale, front),
  ];
  const wide = VIEW_W + LEFT_W;
  const ratio = words.ratio(scale);
  return {
    foot: front.y + front.h + UNDER_FRONT,
    page: [
      ...headed(
        ga.top(tablesSaid(kind.numbers, words)),
        `${ratio}. ${ga.through}`,
        ...([LEFT, top.y - HEAD_H, wide] as const),
      ),
      ...headed(
        ga.front,
        kind.sloped ? `${ratio}. ${ga.along}` : ratio,
        ...([LEFT, front.y - lifted - HEAD_H, wide] as const),
      ),
    ],
    views: [above.view(topDrawn(kind, above, words)), ahead.view(frontDrawn(kind, ahead, words))],
  };
}

/** Over the side view: the numbers of the parts. */
const BALLS_H = 12;
const UNDER_SIDE = FIRST + 6;

/** The table from its side and in 3D, in what is left of the sheet. */
function sideViews({ kind }: GaShown, from: number, words: DrawingWords) {
  const { ga } = words.steel;
  const y = from + 2;
  const whole: Room = {
    ...{ x: LEFT + LEFT_W + 8, y: y + HEAD_H },
    ...{ w: EDGE - LEFT - LEFT_W - SOLID_W - RIGHT_W - 16, h: FOOT - y - HEAD_H - 3 },
  };
  const room: Room = { ...whole, y: whole.y + BALLS_H, h: whole.h - BALLS_H - UNDER_SIDE };
  const extent = sideExtent(kind);
  const place = viewIn(extent, 0, scaleFor(extent, room), room);
  const solidX = EDGE - SOLID_W - 4;
  const solid = solidDrawn(kind, {
    ...{ x: solidX, y: y + HEAD_H + 2 },
    ...{ w: SOLID_W, h: FOOT - y - HEAD_H - 8 },
  });
  return {
    page: [
      ...headed(ga.side, words.ratio(place.scale), LEFT, y, whole.w),
      ...headed(ga.solid, ga.solidUnder(!solid.whole), solidX, y, SOLID_W),
      ...solid.marks,
    ],
    views: [place.view(sideDrawn(kind, [place, whole], words))],
  };
}

function kindSheets(
  ask: GaAsk,
  seen: TablesSeen,
  shown: GaShown,
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { kind } = shown;
  const over = overViews(shown, words);
  const under = sideViews(shown, over.foot, words);
  const grid = membersGrid(kind.members, words);
  const rest: readonly Block[] = [
    materialsBlock(ask, kind, words),
    tableFacts(ask, kind, words),
    gaNotes(seen, shown, words),
  ];
  const listed = stackHigh([gridBlock(grid), ...rest]) <= DRAWING_COLUMN.h;
  const page: readonly SheetMark[] = [
    ...over.page,
    ...under.page,
    ...stackOf(listed ? [gridBlock(grid), ...rest] : rest, DRAWING_COLUMN),
  ];
  return [
    { code: 'S-01', page, views: [...over.views, ...under.views] },
    ...(listed ? [] : furtherSheets('S-01', [grid], 2)),
  ];
}

/** The MMS GA drawing; none before a table has steel of the app's own. */
export function gaDrawing(ask: GaAsk, words: DrawingWords): readonly DrawingSheet[] {
  const seen = tablesSeen(ask);
  return seen.kinds.flatMap((kind, i) => kindSheets(ask, seen, { kind, first: i === 0 }, words));
}
