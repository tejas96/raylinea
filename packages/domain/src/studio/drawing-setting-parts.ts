import { marksCut } from './drawing-cut';
import { DRAWING_BODY, DRAWING_COLUMN, DRAWING_WHOLE } from './drawing-frame';
import { headingDrawn } from './drawing-heading';
import type { DrawingSheet, Spot } from './drawing-marks';
import { keyDrawn, PART_ROOM, PART_WINDOW } from './drawing-part-key';
import { marksOf } from './drawing-pen';
import { type PlanAsk, planDrawn } from './drawing-plan';
import { roomOf, roomsMeet } from './drawing-room';
import {
  type NotesAsk,
  type SettingPoint,
  settingLegend,
  settingNotes,
} from './drawing-setting-lists';
import { fieldLine, pointNames, pointSigns, tablesDrawn } from './drawing-setting-plan';
import { postsDrawn } from './drawing-setting-posts';
import type { FieldSeen } from './drawing-setting-seen';
import { stackOf } from './drawing-tables';
import { type Extent, northDrawn, ringOn, scaleBar, scaleFor, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** The further sheets of a setting-out plan: each part of a large field, and each further kind of table. */

const LEFT = DRAWING_BODY.x + 6;
const EDGE = DRAWING_BODY.x + DRAWING_BODY.w;
const FOOT = DRAWING_BODY.y + DRAWING_BODY.h;

type PartsAsk = PlanAsk & NotesAsk;

/** The posts of each further kind of table, six to a sheet. */
export function kindSheets(
  { kinds }: Pick<FieldSeen, 'kinds'>,
  words: DrawingWords,
): readonly DrawingSheet[] {
  const [beside, over] = [3, 2];
  const w = DRAWING_WHOLE.w / beside;
  const h = DRAWING_WHOLE.h / over;
  const more = kinds.slice(1);
  return Array.from({ length: Math.ceil(more.length / (beside * over)) }, (_, sheet) => ({
    ...{ code: 'G-06' as const, views: [] },
    page: more.slice(sheet * beside * over, (sheet + 1) * beside * over).flatMap((kind, i) =>
      postsDrawn(
        kind,
        {
          ...{ x: DRAWING_WHOLE.x + (i % beside) * w + 6, w: w - 10 },
          ...{ y: DRAWING_WHOLE.y + Math.floor(i / beside) * h + 5, h: h - 8 },
        },
        words,
      ),
    ),
  }));
}

/** One sheet for each part of a field too large to read on one. */
export function partSheets(
  ask: PartsAsk,
  seen: FieldSeen,
  [points, parts]: readonly [readonly SettingPoint[], readonly Extent[]],
  words: DrawingWords,
): readonly DrawingSheet[] {
  const { upDeg, document } = ask;
  const roofs = document.roofs.map((_, i) => i);
  const { setting } = words.steel;
  return parts.map((part) => {
    const place = viewIn(part, upDeg, scaleFor(part, PART_ROOM), PART_ROOM);
    const shown = (spots: readonly Spot[]) => roomsMeet(roomOf(spots), PART_WINDOW);
    const inside = ([x, y]: Spot) =>
      x > PART_WINDOW.x &&
      x < PART_WINDOW.x + PART_WINDOW.w &&
      y > PART_WINDOW.y &&
      y < PART_WINDOW.y + PART_WINDOW.h;
    const own = {
      tables: ask.tables.filter(({ ring }) => shown(ringOn(place, ring))),
      posts: seen.posts.filter((at) => inside(place.put(at))),
      points: points.filter(({ at }) => inside(place.spot(at))),
    };
    const drawn = tablesDrawn(own, own, place);
    return {
      code: 'G-06',
      page: [
        ...headingDrawn(words.title('G-06'), setting.part, {
          ...{ x: LEFT, y: DRAWING_BODY.y + 2, w: DRAWING_BODY.w - 60 },
        }),
        ...marksOf('north', northDrawn(upDeg, [EDGE - 18, DRAWING_BODY.y + 20], words.north)),
        ...marksOf('scale', scaleBar(place, [EDGE - 6, FOOT - 12], words)),
        ...keyDrawn(ask, roofs, { upDeg, shown: part }, words),
        ...stackOf(
          [settingLegend(seen.posts.length > 0, words), settingNotes(seen, ask, words)],
          DRAWING_COLUMN,
        ),
      ],
      views: [
        place.view(
          marksCut(
            [
              ...planDrawn({ ...ask, tables: [] }, roofs, place),
              ...drawn.marks,
              ...marksOf('point', [fieldLine(seen, place)]),
              ...marksOf('point', pointSigns(own.points, place)),
              ...marksOf('name', pointNames(own.points, seen, [place, drawn.stands])),
            ],
            PART_WINDOW,
          ),
        ),
      ],
    };
  });
}
