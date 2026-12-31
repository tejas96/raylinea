import type { StudioDocument } from './document';
import { lineIn } from './drawing-cut';
import {
  dcdbPlaces,
  equipmentBox,
  equipmentRoom,
  type Standing,
  TOGETHER_M,
  together,
} from './drawing-equipment';
import { wordsWide } from './drawing-letters';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { marksOf, type Room, wordsAmid, wordsDrawn } from './drawing-pen';
import type { WiringPlaces } from './drawing-read';
import { behindWords, clearOf, lieIn, type WordsPlaced, waysOffEdges } from './drawing-room';
import type { waysDrawn } from './drawing-string-marks';
import type { StringGoes, StringPlaced } from './drawing-string-places';
import type { ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';

/** What the strings of a sheet end at, with its name: on the plan, or beside a cable that goes on past it. */

export interface EndsAsk {
  readonly document: Pick<StudioDocument, 'wiring'>;
  readonly places: Pick<WiringPlaces, 'stands' | 'combiners' | 'dcdbs'>;
}

type Placed = { readonly at: GroundPoint } | null;

/** The place of each inverter, combiner and ACDB, in the order of their numbers. */
const placesOf = ({
  document: { wiring },
  places: { stands, combiners },
}: EndsAsk): Readonly<Record<StringGoes['to'], readonly Placed[]>> => ({
  inverter: (wiring?.boxes ?? []).map(({ place }) => place),
  combiner: combiners.map(({ place }) => place),
  board: stands.boards.map(({ place }) => place),
});

/** The things that some strings end at, with the DCDBs they go through, those that stand nearer than `nearM` under one name. */
export function stringEndsOf(
  ask: EndsAsk,
  strings: readonly StringPlaced[],
  nearM: number,
  { place, electric }: DrawingWords,
): readonly Standing[] {
  const places = placesOf(ask);
  const used = (to: StringGoes['to']) => {
    const mine = new Set(strings.flatMap(({ goes }) => (goes.to === to ? [goes.at ?? 1] : [])));
    return places[to].map((each, i) => (mine.has(i + 1) ? each : null));
  };
  const inverters = used('inverter');
  const dcdbs = dcdbPlaces(ask.document.wiring, ask.places.dcdbs);
  return [
    { places: inverters, say: place.inverters },
    { places: dcdbs.map((each, i) => (inverters[i] ? each : null)), say: place.dcdb },
    { places: used('combiner'), say: electric.line.combiners },
    { places: used('board'), say: place.acdb },
  ].flatMap((kind) => together(kind, Math.max(TOGETHER_M, nearM)));
}

const LETTERS = 3.7;
const ON_WAY = 3.4;
/** From the middle of a box to its name. */
const OFF = 2.8;

/** The rows under a box and over it where its name may stand. */
const ROWS = [0, 1] as const;
const ROW_H = 4.8;
/** The rows where the name of a thing past the window may stand. */
const ASIDE = [0, 1, -1, 2, -2] as const;

/** Where a name may stand: right of its boxes, left of them, or under or over the first, there also one row further. */
const nameWays = (
  says: string,
  first: Spot,
  others: readonly Spot[],
): readonly (readonly DrawingMark[])[] => {
  const [x, y] = first;
  const all = [first, ...others];
  const [left, right] = [Math.min(...all.map(([at]) => at)), Math.max(...all.map(([at]) => at))];
  return [
    [wordsDrawn(says, [right + OFF, y + 1.3], LETTERS)],
    [wordsDrawn(says, [left - OFF, y + 1.3], LETTERS, { from: 'end' })],
    ...ROWS.flatMap((row) => [
      [wordsAmid(says, [x, y + OFF + 1.6 + row * ROW_H], LETTERS)],
      [wordsAmid(says, [x, y - OFF - 1.6 - row * ROW_H], LETTERS)],
    ]),
  ];
};

const inRoom = ([x, y]: Spot, room: Room): boolean =>
  x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h;

export interface EndsDrawn {
  readonly place: ViewPlace;
  readonly window: Room;
  readonly ways: ReturnType<typeof waysDrawn>;
  readonly outlines: readonly (readonly Spot[])[];
  /** The panels, which no name stands on. */
  readonly panels: readonly Room[];
  readonly taken: WordsPlaced;
}

/** The boxes with their names, and the name of each that lies past the window where its cables leave it. */
export function stringEndsMarks(
  ask: EndsAsk,
  strings: readonly StringPlaced[],
  { place, window, ways, outlines, panels, taken }: EndsDrawn,
  words: DrawingWords,
): readonly SheetMark[] {
  const standing = stringEndsOf(ask, strings, NAMES_APART / place.k, words);
  const places = placesOf(ask);
  // A name stands on no box, panel, edge of a roof or cable where there is another place for it.
  const lines = [
    ...outlines,
    ...ways.flatMap(({ line }) => line.slice(1).map((to, i) => [line[i] as Spot, to])),
  ];
  const boxes = standing.map(({ at, others }) =>
    [at, ...others].map(place.put).filter((spot) => inRoom(spot, window)),
  );
  const boxRooms = boxes.flat().map(equipmentRoom);
  const named = (spots: readonly (readonly DrawingMark[])[]): readonly DrawingMark[] => {
    const free = waysOffEdges(lines, spots).find(
      (way) => lieIn(window, way) && clearOf([...panels, ...boxRooms], way) && taken.take(way),
    );
    const [first = []] = spots;
    return free ?? [...behindWords(first), ...first];
  };
  /** Where the cables to a thing leave the window. */
  const leaves = (all: readonly GroundPoint[]): Spot | null => {
    const way = ways.find(({ string: { goes } }) => {
      const at = places[goes.to][(goes.at ?? 1) - 1]?.at;
      return at !== undefined && all.includes(at);
    });
    return way === undefined ? null : (lineIn(way.line, window).at(-1)?.at(-1) ?? null);
  };
  return standing.flatMap(({ says, at, others }, i): readonly SheetMark[] => {
    const [box, ...more] = boxes[i] ?? [];
    if (box !== undefined)
      return [
        ...marksOf('equipment', [box, ...more].map(equipmentBox)),
        ...marksOf('name', named(nameWays(says, box, more))),
      ];
    const out = leaves([at, ...others]);
    if (out === null) return [];
    const text = words.electric.strings.goesTo(says);
    const half = wordsWide(text, ON_WAY) / 2 + 1;
    const x = Math.min(Math.max(out[0], window.x + half), window.x + window.w - half);
    const y = Math.min(Math.max(out[1], window.y + 3), window.y + window.h - 3);
    // Over its cables, or in the next row where a box or a name stands there.
    const rows = ASIDE.map((row) => [
      wordsAmid(text, [x, y + row * ROW_H], ON_WAY, { bold: true }),
    ]);
    const [first = []] = rows;
    const said =
      rows.find((way) => lieIn(window, way) && clearOf(boxRooms, way) && taken.take(way)) ?? first;
    return marksOf('name', [...behindWords(said), ...said]);
  });
}
/** Names nearer to each other than this on the paper would touch, in millimetres. */
const NAMES_APART = 9;
