import type { StudioDocument } from './document';
import { lineIn } from './drawing-cut';
import { equipmentBox, type Standing, TOGETHER_M, together } from './drawing-equipment';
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
  readonly places: Pick<WiringPlaces, 'stands' | 'combiners'>;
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

/** The things that some strings end at, those that stand nearer than `nearM` under one name. */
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
  return [
    { places: used('inverter'), say: place.inverters },
    { places: used('combiner'), say: electric.line.combiners },
    { places: used('board'), say: place.acdb },
  ].flatMap((kind) => together(kind, Math.max(TOGETHER_M, nearM)));
}

const LETTERS = 3.7;
const ON_WAY = 3.4;
/** From the middle of a box to its name. */
const OFF = 2.8;

/** Where a name may stand: right of its box, left of it, under it, over it. */
const nameWays = (says: string, [x, y]: Spot): readonly (readonly DrawingMark[])[] => [
  [wordsDrawn(says, [x + OFF, y + 1.3], LETTERS)],
  [wordsDrawn(says, [x - OFF, y + 1.3], LETTERS, { from: 'end' })],
  [wordsAmid(says, [x, y + OFF + 1.6], LETTERS)],
  [wordsAmid(says, [x, y - OFF - 1.6], LETTERS)],
];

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
  // A name stands on no edge of a roof and on no cable, where there is another place for it.
  const lines = [
    ...outlines,
    ...ways.flatMap(({ line }) => line.slice(1).map((to, i) => [line[i] as Spot, to])),
  ];
  const named = (spots: readonly (readonly DrawingMark[])[]): readonly DrawingMark[] => {
    const free = waysOffEdges(lines, spots).find(
      (way) => lieIn(window, way) && clearOf(panels, way) && taken.take(way),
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
  return standing.flatMap(({ says, at, others }): readonly SheetMark[] => {
    const spots = [at, ...others].map(place.put).filter((spot) => inRoom(spot, window));
    const [first] = spots;
    if (first !== undefined)
      return [
        ...marksOf('equipment', spots.map(equipmentBox)),
        ...marksOf('name', named(nameWays(says, first))),
      ];
    const out = leaves([at, ...others]);
    if (out === null) return [];
    const text = words.electric.strings.goesTo(says);
    const half = wordsWide(text, ON_WAY) / 2 + 1;
    const x = Math.min(Math.max(out[0], window.x + half), window.x + window.w - half);
    const y = Math.min(Math.max(out[1], window.y + 3), window.y + window.h - 3);
    const said = [wordsAmid(text, [x, y], ON_WAY, { bold: true })];
    return marksOf('name', [...behindWords(said), ...said]);
  });
}
/** Names nearer to each other than this on the paper would touch, in millimetres. */
const NAMES_APART = 9;
