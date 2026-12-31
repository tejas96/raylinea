import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import { sizeWithin } from './drawing-letters';
import { tablesSaid } from './drawing-loads-plan';
import { type FootLoaded, loadsSeen, type SteelAsked } from './drawing-loads-seen';
import type { DrawingSheet } from './drawing-marks';
import { furtherSheets } from './drawing-more';
import { extentsMeet, PART_SCALE, partsOf } from './drawing-part-key';
import { marksOf, type Room, wordsDrawn } from './drawing-pen';
import { type PlanAsk, planDrawn, planExtent } from './drawing-plan';
import {
  fieldFacts,
  type NotesAsk,
  pointsGrid,
  pointsOf,
  settingLegend,
  settingNotes,
} from './drawing-setting-lists';
import { kindSheets, partSheets } from './drawing-setting-parts';
import { pointsDrawn, tablesDrawn } from './drawing-setting-plan';
import { postsDrawn } from './drawing-setting-posts';
import { type FieldSeen, fieldSeen } from './drawing-setting-seen';
import type { Presses } from './drawing-steel-words';
import { type Block, gridBlock, stackHigh, stackOf } from './drawing-tables';
import {
  acrossOf,
  type Extent,
  extentOf,
  groundAt,
  northDrawn,
  scaleBar,
  scaleFor,
  viewIn,
} from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { barKindOf, barSizeKey, sizeAt } from './steel-maker';
import { steelSectionName } from './steel-section-name';

/** G-06, the setting-out plan of a ground site: the points a surveyor puts in the ground before a hole is dug. */

export interface SettingAsk extends PlanAsk, NotesAsk {
  readonly steel: SteelAsked | null;
}

/** A post may stand so far off its point. */
export const POST_OFF_MM = 20;

const EACH = 10;
const LEFT = DRAWING_BODY.x + 6;
const EDGE = DRAWING_BODY.x + DRAWING_BODY.w;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h;
/** Round the plan: names and lengths at its sides. */
const ASIDE = { left: 32, right: 32, top: 10 };
const CLOSE_H = 80;
const CLOSE_W = 158;
const planRoom = (closeUp: boolean): Room => {
  const y = DRAWING_BODY.y + HEADING_H + ASIDE.top;
  return {
    ...{ x: DRAWING_BODY.x + ASIDE.left, y, w: DRAWING_BODY.w - ASIDE.left - ASIDE.right },
    h: FOOT - y - (closeUp ? CLOSE_H + 14 : 22),
  };
};

/** What is under the posts of some feet, each kind once with its sizes. */
function underPosts(feet: readonly FootLoaded[], { steel }: DrawingWords): readonly string[] {
  const { size } = steel.loads.under;
  const kinds = new Map<Presses, Set<string>>();
  for (const foot of feet) {
    if (!foot.leg) continue;
    const sizes = kinds.get(foot.presses) ?? new Set<string>();
    kinds.set(foot.presses, sizes);
    if ('sides' in foot) sizes.add(size(...foot.sides));
  }
  return [...kinds].map(([of, sizes]) => steel.setting.posts.foot(of, [...sizes].join('; ')));
}

/** What the posts of the field are, and how near each must stand. */
function postLines(
  { steel }: Pick<SettingAsk, 'steel'>,
  { kinds }: Pick<FieldSeen, 'kinds'>,
  feet: readonly FootLoaded[],
  words: DrawingWords,
): readonly string[] {
  const { posts } = words.steel.setting;
  const bars = steel?.made.bars;
  const names = new Set<string>();
  for (const { bar } of feet) {
    if (bars === undefined || steel === null || bar === null) continue;
    if (barKindOf(bars.kind[bar] as number) === 'short_rail') continue;
    const made = sizeAt(steel.made, barSizeKey(bars, bar));
    if (made !== undefined) names.add(steelSectionName(made));
  }
  const others = kinds.slice(1).flatMap(({ tables }) => tables);
  return [
    ...(names.size === 0 ? [] : [posts.section([...names].join('; '))]),
    ...underPosts(feet, words),
    posts.near(POST_OFF_MM),
    posts.string,
    ...(others.length === 0 ? [] : [posts.others(tablesSaid(others, words))]),
  ];
}

/** The setting-out plan, on as many sheets as the field takes; none before a table stands on the ground. */
export function settingDrawing(ask: SettingAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { tables, document, steel, upDeg, pin } = ask;
  if (tables.length === 0) return [];
  const feet = steel === null ? [] : loadsSeen(ask, steel).feet;
  const seen = fieldSeen(tables, feet, upDeg);
  const points = pointsOf(seen);
  const { setting } = words.steel;
  const [kind] = seen.kinds;
  const roofs = document.roofs.map((_, i) => i);
  const room = planRoom(kind !== undefined);
  const extent = joined(planExtent(document, roofs, upDeg), seen.field);
  const place = viewIn(extent, upDeg, scaleFor(extent, room), room);
  const across = acrossOf(upDeg);
  const parts =
    place.scale <= PART_SCALE
      ? []
      : partsOf(seen.field).filter((part) =>
          tables.some(({ ring }) => extentsMeet(extentOf(ring.map(across)), part)),
        );
  const split = parts.length > 1;
  const drawn = tablesDrawn(ask, split ? { posts: [] } : seen, place);
  // Where each part has a sheet, the whole has the first row, the last, and one in ten between.
  const shown = split
    ? points.filter(
        ({ end }) =>
          end === null || end.row % EACH === 0 || end.row === 1 || end.row === seen.rows.length,
      )
    : points;
  const grid = pointsGrid(points, { pin, groundAt: groundAt(upDeg) }, words);
  const many = new Set(tables.map(({ number }) => number)).size;
  const rest: readonly Block[] = [
    fieldFacts(ask, seen, { pin, many }, words),
    settingLegend(seen.posts.length > 0, words),
    settingNotes(seen, ask, words),
  ];
  const whole = [gridBlock(grid), ...rest];
  const listed = stackHigh(whole) <= DRAWING_COLUMN.h;
  const corners = { ...grid, title: setting.points.next, rows: grid.rows.slice(0, 4) };
  const wordsX = LEFT + CLOSE_W + 14;
  return [
    {
      code: 'G-06',
      page: [
        ...headingDrawn(words.title('G-06'), setting.under(pin !== null), {
          ...{ x: LEFT, y: DRAWING_BODY.y + 2, w: DRAWING_BODY.w - 60 },
        }),
        ...marksOf('north', northDrawn(upDeg, [EDGE - 16, DRAWING_BODY.y + 20], words.north)),
        ...marksOf('scale', scaleBar(place, [EDGE - 6, room.y + room.h + 14], words)),
        ...(kind === undefined
          ? []
          : [
              ...postsDrawn(
                kind,
                { x: LEFT, y: FOOT - CLOSE_H, w: CLOSE_W, h: CLOSE_H - 4 },
                words,
              ),
              ...marksOf(
                'note',
                postLines(ask, seen, feet, words).map((line, i) =>
                  wordsDrawn(
                    line,
                    [wordsX, FOOT - CLOSE_H + 22 + i * 6.4],
                    sizeWithin(line, 3.7, EDGE - 6 - wordsX),
                  ),
                ),
              ),
            ]),
        ...stackOf(listed ? whole : [gridBlock(corners), ...rest], DRAWING_COLUMN),
      ],
      views: [
        place.view([
          ...planDrawn({ ...ask, tables: [] }, roofs, place),
          ...drawn.marks,
          ...pointsDrawn(shown, seen, [place, drawn.stands], words),
        ]),
      ],
    },
    ...(split ? partSheets(ask, seen, [points, parts], words) : []),
    ...kindSheets(seen, words),
    ...(listed ? [] : furtherSheets('G-06', [grid])),
  ];
}

const joined = (a: Extent, b: Extent): Extent => ({
  right: [Math.min(a.right[0], b.right[0]), Math.max(a.right[1], b.right[1])],
  up: [Math.min(a.up[0], b.up[0]), Math.max(a.up[1], b.up[1])],
});
