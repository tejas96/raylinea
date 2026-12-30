import { buildingsWithTables } from './drawing-buildings';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { numbersIn, panelsOnRoofs, powerOf } from './drawing-layout-lists';
import {
  type DrawingSheet,
  type DrawnPicture,
  type HouseParts,
  type HouseView,
  type PictureName,
  VIEW_CORNERS,
  VIEWS_SHEET,
  type ViewCorner,
} from './drawing-marks';
import { marksOf, mm, type Room, wordsDrawn } from './drawing-pen';
import type { TablePlaced } from './drawing-placed';
import type { PlanAsk } from './drawing-plan';
import { invertersOf, kindsRows } from './drawing-system';
import { type Fact, factsBlock, notesBlock, stackOf } from './drawing-tables';
import type { DrawingWords, LegsMade } from './drawing-words';
import { rodsOf } from './panels-safety';
import { VIEW_TILT_3D } from './view-moves';
import type { DrawingCode } from './vocabulary';
import type { WiredAsk } from './wiring-parts';

/**
 * G-05: the plant in 3D from its four corners, its steel without the panels, and one table close up. The sheet has only
 * the rooms of its pictures: a device that draws 3D takes them, each of what `HouseView` says.
 */

/** The size of a picture in pixels: at its place on the sheet, some 250 of them to an inch. */
export const HOUSE_VIEW_PX = { wide: 1490, high: 715 } as const;
/** The shape of every room for a picture: that of the pictures, so none is cropped. */
const RATIO = HOUSE_VIEW_PX.wide / HOUSE_VIEW_PX.high;

const QUARTER = Math.PI / 2;
const CORNER_TURNS: Readonly<Record<ViewCorner, number>> = {
  ...{ se: QUARTER / 2, sw: -QUARTER / 2 },
  ...{ ne: QUARTER * 1.5, nw: -QUARTER * 1.5 },
};
const STEEL_TILT = (38 * Math.PI) / 180;
const CLOSE_TILT = (58 * Math.PI) / 180;
/** The steel and the close one are seen from this far round from the way the panels look. */
const CLOSE_TURN = Math.PI / 6;
/** Under this a table looks up more than to any side. */
const LEVEL_DEG = 2;

/** A building past this many has no sheet of its own: a site with a hundred sheds is not pictured shed by shed. */
const BUILDINGS_MAX = 6;

/** The picture of the cover: the whole plant from the south-east. */
export const COVER_VIEW = 'se' satisfies PictureName;

/** What one sheet shows: the whole plant, or one of its buildings. */
interface Shown {
  /** `null`: the whole plant. */
  readonly building: number | null;
  readonly roofs: readonly number[];
  readonly tables: readonly TablePlaced[];
  readonly views: readonly HouseView[];
}

/** The table with the most panels; of some alike the first. */
const largestOf = (tables: readonly TablePlaced[]): TablePlaced | undefined =>
  tables.reduce<TablePlaced | undefined>(
    (most, table) =>
      most === undefined || table.panels.length > most.panels.length ? table : most,
    undefined,
  );

const rowsOf = (tables: readonly TablePlaced[]): readonly string[] =>
  tables.map(({ row }) => row.id);

/** The pictures of one sheet are of these parts; where they are one building of several, of it alone. */
interface Seen {
  readonly parts: HouseParts;
  readonly tables: readonly TablePlaced[];
  readonly alone: HouseParts | null;
  /** In front of the name of each picture of this sheet: the number of its building. */
  readonly name: '' | `${number}-`;
}

const cornersSeen = ({ parts, alone, name }: Seen): readonly HouseView[] =>
  VIEW_CORNERS.map((from) => ({
    key: `${name}${from}`,
    ...{ turn: CORNER_TURNS[from], tilt: VIEW_TILT_3D, holds: parts, alone },
    shows: { is: 'corner', from },
  }));

/** The steel where there is any, and the largest table close up. */
function closeSeen({ tables, alone, name }: Seen, steel: boolean): readonly HouseView[] {
  const table = largestOf(tables);
  if (table === undefined) return [];
  const { row, number, tiltDeg, facingDeg } = table;
  const south = tiltDeg < LEVEL_DEG ? 0 : ((180 - facingDeg) * Math.PI) / 180;
  const turn = south + CLOSE_TURN;
  const frames: HouseView = {
    key: `${name}steel`,
    ...{ turn, tilt: STEEL_TILT, holds: { roofs: [], rows: rowsOf(tables) }, alone },
    shows: { is: 'steel' },
  };
  const close: HouseView = {
    key: `${name}close`,
    ...{ turn, tilt: CLOSE_TILT, holds: { roofs: [], rows: [row.id] }, alone },
    shows: { is: 'close', table: number },
  };
  return steel ? [frames, close] : [close];
}

interface ViewsSeen extends Pick<PlanAsk, 'document' | 'tables'> {
  readonly legs: LegsMade | null;
}

function sheetsShown({ document, tables, legs }: ViewsSeen): readonly Shown[] {
  const buildings = buildingsWithTables({ document, tables });
  const roofs = buildings.flat();
  if (roofs.length === 0) return [];
  const steel = legs !== null;
  const site: Seen = { parts: { roofs, rows: rowsOf(tables) }, tables, alone: null, name: '' };
  const whole = { building: null, roofs, tables };
  if (buildings.length === 1)
    return [{ ...whole, views: [...cornersSeen(site), ...closeSeen(site, steel)] }];
  return [
    { ...whole, views: cornersSeen(site) },
    ...buildings.slice(0, BUILDINGS_MAX).map((members, i): Shown => {
      const own = tables.filter(({ roof }) => members.includes(roof));
      const parts = { roofs: members, rows: rowsOf(own) };
      const seen: Seen = { parts, tables: own, alone: parts, name: `${i + 1}-` };
      const views = [...cornersSeen(seen), ...closeSeen(seen, steel)];
      return { building: i + 1, roofs: members, tables: own, views };
    }),
  ];
}

/** Every picture that the sheets of a design need; none where no panel stands. */
export const houseViewsOf = (seen: ViewsSeen): readonly HouseView[] =>
  sheetsShown(seen).flatMap(({ views }) => views);

export interface ViewsAsk extends PlanAsk, ViewsSeen {
  readonly wired: WiredAsk | null;
  /** The sheets of this set that give the sizes. */
  readonly sizesOn: readonly DrawingCode[];
}

const EDGE = 4;
const BETWEEN = 3;
const CAPTION = 4;
/** Under a picture, with its caption. */
const UNDER = 8.4;
/** Past this many the roofs are only counted. */
const ROOFS_MAX = 14;

/** The plant, or the part of it on this sheet, in some lines. */
function plantFacts(
  { document, wired, legs, tables: all }: ViewsAsk,
  { building, roofs, tables }: Shown,
  words: DrawingWords,
): readonly Fact[] {
  const { count, cover, layout, views } = words;
  const { panels, kw } = powerOf(document, tables);
  const on = panelsOnRoofs({ document, roofs, tables }, words);
  const facts: readonly Fact[] = [
    [layout.panels, count(panels)],
    // The legs are counted for the whole design: a sheet of one building does not say them.
    building === null
      ? [layout.tablesLegs, layout.legs(numbersIn(all), legs)]
      : [layout.tables, count(numbersIn(tables))],
    [cover.facts.power, kw === null ? words.noPower : words.kwp(kw)],
    ...(on.length > ROOFS_MAX ? [[views.roofs, count(on.length)] as const] : on),
  ];
  if (building !== null) return facts;
  const rods = rodsOf(document).length;
  return [
    ...facts,
    ...kindsRows(cover.facts.inverter, wired === null ? [] : invertersOf(wired), cover),
    ...(rods === 0 ? [] : [[views.rods, count(rods)] as const]),
  ];
}

/** Every picture of G-05 in its room, two in a row, with its number and what it shows. */
function picturesOn(views: readonly HouseView[], words: DrawingWords) {
  const wide = (DRAWING_BODY.w - EDGE * 2 - BETWEEN) / 2;
  const high = wide / RATIO;
  const rooms = views.map(({ key, shows }, i) => ({
    ...{ key, shows },
    x: DRAWING_BODY.x + EDGE + (i % 2) * (wide + BETWEEN),
    y: DRAWING_BODY.y + EDGE + Math.floor(i / 2) * (high + UNDER),
  }));
  return {
    pictures: rooms.map(({ key, x, y }) => pictureIn(key, { x, y, w: wide, h: high })),
    captions: rooms.map(({ shows, x, y }, i) =>
      wordsDrawn(
        words.views.caption(i + 1, shows),
        [x, y + high + UNDER - CAPTION + 0.8],
        CAPTION,
        {
          bold: true,
        },
      ),
    ),
  };
}

const pictureIn = (key: string, { x, y, w, h }: Room): DrawnPicture => ({
  ...{ key, at: [mm(x), mm(y)], wide: mm(w), high: mm(h) },
});

export function viewsDrawing(ask: ViewsAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { views: said } = words;
  const left = buildingsWithTables(ask).length - BUILDINGS_MAX;
  return sheetsShown(ask).map((shown) => {
    const { pictures, captions } = picturesOn(shown.views, words);
    const notes = [
      said.itself,
      ...(ask.sizesOn.length === 0 ? [] : [said.noSize(ask.sizesOn)]),
      ...(shown.building === null && left > 0 ? [said.buildingsLeft(BUILDINGS_MAX, left)] : []),
    ];
    return {
      code: VIEWS_SHEET,
      page: [
        ...marksOf('name', captions),
        ...stackOf(
          [
            factsBlock(
              shown.building === null ? said.plant : words.place.building(shown.building),
              plantFacts(ask, shown, words),
            ),
            notesBlock(words.notes, notes, DRAWING_COLUMN.w),
          ],
          DRAWING_COLUMN,
        ),
      ],
      views: [],
      pictures,
    };
  });
}

/** Lower than this a picture on the cover shows next to nothing. */
const COVER_LEAST = 45;

/** The picture of the cover, amid the free room that shows it largest; `null`: none of them holds it well. */
export function coverPictureIn(rooms: readonly Room[]): DrawnPicture | null {
  const fits = rooms.map(({ x, y, ...room }) => {
    const w = Math.min(room.w, room.h * RATIO);
    return { x: x + (room.w - w) / 2, y, w, h: w / RATIO };
  });
  const [most] = fits.sort((a, b) => b.w - a.w);
  return most === undefined || most.h < COVER_LEAST ? null : pictureIn(COVER_VIEW, most);
}
