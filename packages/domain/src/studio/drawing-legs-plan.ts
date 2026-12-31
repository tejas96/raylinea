import type { BarOver, FootStood, TableStood } from './drawing-legs-seen';
import { wordsWide } from './drawing-letters';
import { tagsOf } from './drawing-loads-plan';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  marksOf,
  roundDrawn,
  shapesDrawn,
  wordsAmid,
  wordsDrawn,
} from './drawing-pen';
import type { TablePlaced } from './drawing-placed';
import { linesNumbered, type PlanAsk, planDrawn } from './drawing-plan';
import { behindWords, type WordsPlaced, wordsPlaced } from './drawing-room';
import { lengthWays } from './drawing-sizes';
import { ringOn, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';

/** The plan of the feet: every table light, a crossed square for each leg, and where the tape starts. */

const FINE = 0.15;
const BAR_WIDE = 0.35;
/** The side of a leg's square: as large as a common block, but always seen and never large on the paper; a dot under `dot`. */
const SIDE = { least: 1.4, most: 4, dot: 0.5 };
const BLOCK_M = 0.4;
const HOLDER_R = 0.7;
/** More bars than this are only a grey field. */
const BARS_MAX = 600;

const sideOf = (place: ViewPlace): number =>
  Math.min(SIDE.most, Math.max(SIDE.least, BLOCK_M * place.k));

const squareAt = ([x, y]: Spot, side: number): readonly Spot[] => {
  const half = side / 2;
  return [
    [x - half, y - half],
    [x + half, y - half],
    [x + half, y + half],
    [x - half, y + half],
  ];
};

/** The sign of a leg: a square with its two diagonals. */
export function legSigns(spots: readonly Spot[], side: number): readonly DrawingMark[] {
  if (spots.length === 0) return [];
  const squares = spots.map((spot) => squareAt(spot, side));
  return [
    shapesDrawn({ ink: 'ink', fill: 'paper', wide: 0.3 }, squares),
    linesDrawn(
      'ink',
      FINE,
      squares.flatMap(([a, b, c, d]) => [
        [a as Spot, c as Spot],
        [b as Spot, d as Spot],
      ]),
    ),
  ];
}

/** A leg on a plan that is too small for its square. */
export const legDot = (spot: Spot): DrawingMark =>
  roundDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, spot, 0.25);

export const holderSign = (spot: Spot): DrawingMark =>
  roundDrawn({ ink: 'sun', fill: 'sun', wide: 0 }, spot, HOLDER_R);

const BALL_R = 3;
const LETTER = 3.6;
/** The corner a tape starts at: a full ball, or an open one where the roof only ends. */
export const cornerBall = (
  letter: string,
  at: Spot,
  full: boolean,
  r = BALL_R,
): readonly DrawingMark[] => [
  roundDrawn({ ink: 'size', fill: full ? 'size' : 'paper', wide: 0.4 }, at, r),
  wordsAmid(letter, at, Math.min(LETTER, (r * 2 * LETTER) / wordsWide(letter, LETTER / 0.8)), {
    ...{ ink: full ? 'paper' : 'size', bold: true },
  }),
];

const NAME = 2.9;
const OFF = 0.8;

/** The first leg of each line of a table: a tent has a front line on both sides. */
function firstsOf({ feet }: TableStood): readonly FootStood[] {
  const firsts = new Map<string, FootStood>();
  for (const foot of feet) {
    const line = `${foot.side} ${foot.end}`;
    if (!firsts.has(line)) firsts.set(line, foot);
  }
  return [...firsts.values()];
}

/** Where the name of a line may stand round its first leg, the best place first. */
function waysRound(says: string, [x, y]: Spot, out: number, isTaped: boolean) {
  const look = { bold: true } as const;
  const over = [wordsAmid(says, [x, y - out - NAME / 3], NAME, look)];
  const round = [
    [wordsDrawn(says, [x - out, y + NAME / 3], NAME, { ...look, from: 'end' })],
    [wordsAmid(says, [x, y + out + NAME / 3], NAME, look)],
    [wordsDrawn(says, [x + out, y + NAME / 3], NAME, look)],
  ];
  // A tape that comes down on the leg has the place over it.
  return isTaped ? [...round, over] : [over, ...round];
}

/** The name of each line of legs beside its first leg, `1F`; `null` where one has no place. */
function rowNames(
  tables: readonly TableStood[],
  place: ViewPlace,
  taken: WordsPlaced,
  { steel }: DrawingWords,
): readonly DrawingMark[] | null {
  const out = sideOf(place) / 2 + OFF;
  const marks: DrawingMark[] = [];
  for (const table of tables) {
    const cornerY = place.put(table.from.at)[1];
    for (const foot of firstsOf(table)) {
      const at = place.put(foot.at);
      const isTaped = foot === table.feet[0] && cornerY < at[1];
      const ways = waysRound(steel.legs.row(table.number, foot.end), at, out, isTaped);
      const way = ways.find((each) => taken.take(each));
      if (way === undefined) return null;
      marks.push(...behindWords(way), ...way);
    }
  }
  return marks;
}

/** From a corner along its wall, then square from it to the first leg of the table that stands nearest. */
function firstSizes(
  tables: readonly TableStood[],
  place: ViewPlace,
  taken: WordsPlaced,
  words: DrawingWords,
): readonly DrawingMark[] {
  const nearest = new Map<string, TableStood>();
  const farOf = ({ feet: [first] }: TableStood) =>
    first === undefined ? Number.POSITIVE_INFINITY : Math.abs(first.along) + Math.abs(first.up);
  for (const table of tables) {
    const had = nearest.get(table.from.letter);
    if (had === undefined || farOf(table) < farOf(had)) nearest.set(table.from.letter, table);
  }
  return [...nearest.values()].flatMap(({ from, feet: [first] }) => {
    if (first === undefined) return [];
    const turn: GroundPoint = {
      east: from.at.east + from.along[0] * first.along,
      north: from.at.north + from.along[1] * first.along,
    };
    const [start, corner, end] = [from.at, turn, first.at].map(place.put) as [Spot, Spot, Spot];
    return (
      [
        [start, corner, first.along],
        [corner, end, first.up],
      ] as const
    ).flatMap(([a, b, long]) => {
      const ways = lengthWays({ from: a, to: b, says: words.length(Math.abs(long)) }, [0.5, 0.65]);
      const way = ways.find((each) => taken.take(each));
      // With no room for its number the line alone shows the way: the list has the number.
      if (way === undefined) return (ways[0] ?? []).filter(({ is }) => is !== 'words');
      return [...behindWords(way), ...way];
    });
  });
}

export interface LegsPlan {
  readonly marks: readonly SheetMark[];
  /** What the plan has no room to show: a large plant is drawn too small for its bars, or for more than a dot a leg. */
  readonly bars: boolean;
  readonly dots: boolean;
}

/** What a plan is drawn from: the tables with feet, every table the design has there, and the bars over the feet. */
export interface LegsShown {
  readonly stood: readonly TableStood[];
  readonly placed: readonly TablePlaced[];
  readonly bars: readonly BarOver[];
}

/** The names on a plan: of each line of legs, else the number of each table, else of each line of tables. */
function namesDrawn(
  { document }: PlanAsk,
  roofs: readonly number[],
  { stood, placed }: LegsShown,
  { place, taken }: { place: ViewPlace; taken: () => WordsPlaced },
  words: DrawingWords,
): { readonly names: readonly DrawingMark[]; readonly room: WordsPlaced } {
  const [byRow, room] = [taken(), taken()];
  const rows = stood.every(({ on }) => on === 'legs') ? rowNames(stood, place, byRow, words) : null;
  if (rows !== null) return { names: rows, room: byRow };
  const numbered = placed.filter(({ number }) => stood.some((table) => table.number === number));
  const { tags, all } = tagsOf(numbered, legSigns([[0, 0]], sideOf(place)), place);
  const corners = roofs.flatMap((i) => ringOn(place, document.roofs[i]?.corners ?? []));
  const left = Math.min(...corners.map(([x]) => x));
  const names = all ? tags : linesNumbered(numbered, place, left - 1.5).marks;
  room.keep(names);
  return { names, room };
}

export function legsPlan(
  ask: PlanAsk,
  roofs: readonly number[],
  shown: LegsShown,
  place: ViewPlace,
  words: DrawingWords,
): LegsPlan {
  const { stood, placed } = shown;
  const on = (kind: TableStood['on']) =>
    stood
      .filter((table) => table.on === kind)
      .flatMap(({ feet }) => feet.map(({ at }) => place.put(at)));
  const [legs, holders] = [on('legs'), on('holders')];
  const [side, dots] = [sideOf(place), BLOCK_M * place.k < SIDE.dot];
  const bars = shown.bars.length > BARS_MAX ? [] : shown.bars;
  const balls = [...new Map(stood.map(({ from }) => [from.letter, from])).values()].flatMap(
    ({ letter, at, of }) => cornerBall(letter, place.put(at), of !== 'edge'),
  );
  const signs = [...(dots ? legs.map(legDot) : legSigns(legs, side)), ...holders.map(holderSign)];
  const taken = () => {
    const room = wordsPlaced();
    room.keep([...balls, ...holders.map(holderSign)]);
    room.keep(legs.map((spot) => boxDrawn({ ink: 'ink', wide: 0 }, boxRound(spot, side))));
    return room;
  };
  const { names, room } = namesDrawn(ask, roofs, shown, { place, taken }, words);
  return {
    ...{ bars: bars.length > 0, dots },
    marks: [
      ...planDrawn({ ...ask, tables: [] }, roofs, place),
      ...marksOf('panel', [
        shapesDrawn(
          { ink: 'thin', fill: 'glass', wide: FINE },
          placed.map(({ ring }) => ringOn(place, ring)),
        ),
      ]),
      ...marksOf(
        'steel',
        bars.length === 0
          ? []
          : [
              linesDrawn(
                'panel',
                BAR_WIDE,
                bars.map((ends) => ends.map(place.put)),
              ),
            ],
      ),
      ...marksOf('leg', signs),
      ...marksOf('size', firstSizes(stood, place, room, words)),
      ...marksOf('number', [...names, ...balls]),
    ],
  };
}

const boxRound = ([x, y]: Spot, side: number) => ({
  ...{ x: x - side / 2, y: y - side / 2, w: side, h: side },
});
