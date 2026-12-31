import { sizeWithin } from './drawing-letters';
import type { DrawingInk, DrawingMark, SheetMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  marksOf,
  mm,
  type Room,
  roundDrawn,
  shapesDrawn,
  wordsAmid,
  wordsDrawn,
} from './drawing-pen';
import { behindWords, roomOf } from './drawing-room';
import type { PanelSpot, StringEnd, StringPlaced } from './drawing-string-places';
import { ringOn, type ViewPlace } from './drawing-view';
import type { GroundPoint } from './ground';
import { simplifiedRun } from './outline-corners';

/** The strings on a plan: each through its panels, its two ends with their marks, and its cables. */

const STRING_INKS = [
  ...['string_1', 'string_2', 'string_3', 'string_4', 'string_5', 'string_6'],
] as const satisfies readonly DrawingInk[];

/** The number of a string is its key: colours come again after the sixth, and every second one is dashed. */
export const inkOf = (nth: number): DrawingInk =>
  STRING_INKS[(nth - 1) % STRING_INKS.length] ?? 'ink';
export const dashedOf = (nth: number): boolean => nth % 2 === 0;

/** How thick a string is, and its cables. */
export const STRING_WIDE = 1.1;
const WAY_WIDE = 0.35;
/** Between two cables that lie together, and the most that all of a sheet take. */
const LANE = 0.7;
const LANES_MOST = 4.4;
/** A turn of a cable smaller than this on the paper is drawn straight. */
const STRAIGHT = 0.35;
/** Two lines that turn back more sharply than this have a corner each. */
const BACK = -0.5;

/** How large the marks of the panels are, by the paper their panels take. */
export interface PanelMarks {
  /** The short side of a panel on the paper. */
  readonly short: number;
  readonly discR: number;
  readonly wide: number;
}

const DISC = { least: 1.7, most: 4.2, share: 0.42 };
export function panelMarks(spots: readonly PanelSpot[], { k }: Pick<ViewPlace, 'k'>): PanelMarks {
  const shorts = spots.map(({ ring: [a, b, c] }) => {
    if (a === undefined || b === undefined || c === undefined) return 0;
    const long = (p: GroundPoint, q: GroundPoint) => Math.hypot(p.east - q.east, p.north - q.north);
    return Math.min(long(a, b), long(b, c)) * k;
  });
  const short = shorts.reduce((least, each) => Math.min(least, each), Number.POSITIVE_INFINITY);
  return {
    short,
    discR: Math.max(DISC.least, Math.min(DISC.most, short * DISC.share)),
    wide: Math.max(0.35, Math.min(STRING_WIDE, short * 0.14)),
  };
}

/** A line beside another one, `off` to its right as it goes. Its first and its last place stay. */
function beside(line: readonly Spot[], off: number): readonly Spot[] {
  const ways = line.slice(1).map((to, i): Spot => {
    const from = line[i] as Spot;
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  });
  const at = ([x, y]: Spot, [right, down]: Spot, by: number): Spot => [
    x - down * by,
    y + right * by,
  ];
  return line.flatMap((spot, i): readonly Spot[] => {
    const [before, after] = [ways[i - 1], ways[i]];
    if (before === undefined || after === undefined) return [spot];
    const alike = before[0] * after[0] + before[1] * after[1];
    if (alike < BACK) return [at(spot, before, off), at(spot, after, off)];
    return [at(spot, [before[0] + after[0], before[1] + after[1]], off / (1 + alike))];
  });
}

const laneOf = (many: number): number => Math.min(LANE, LANES_MOST / Math.max(1, many));

/** The cables of the strings from their panels to what they end at: plus and minus side by side, no two on each other. */
export function waysDrawn(
  strings: readonly StringPlaced[],
  place: ViewPlace,
): readonly { readonly string: StringPlaced; readonly line: readonly Spot[] }[] {
  const all = strings.flatMap((string) => string.ends.map(({ way }) => ({ string, way })));
  const lane = laneOf(all.length);
  return all.flatMap(({ string, way }, i) => {
    if (way.length < 2) return [];
    const line = ringOn(place, simplifiedRun(way, STRAIGHT / place.k));
    return [{ string, line: beside(line, (i - (all.length - 1) / 2) * lane) }];
  });
}

export const waysMarks = (ways: ReturnType<typeof waysDrawn>): readonly SheetMark[] => {
  // Many together keep a little paper between them.
  const wide = Math.max(0.12, Math.min(WAY_WIDE, laneOf(ways.length) * 0.7));
  return marksOf(
    'cable',
    ways.map(({ string, line }) => linesDrawn(inkOf(string.read.nth), wide, [line])),
  );
};

/** The line of each string through its panels. */
export const pathsMarks = (
  strings: readonly StringPlaced[],
  { wide }: PanelMarks,
  place: ViewPlace,
): readonly SheetMark[] =>
  marksOf(
    'string',
    strings.flatMap(({ read: { nth }, path }) =>
      path.length < 2 ? [] : [linesDrawn(inkOf(nth), wide, [ringOn(place, path)], dashedOf(nth))],
    ),
  );

const SIGN: Readonly<Record<StringEnd, string>> = { plus: '+', minus: '−', line: '' };

/** The least letters in a round, and those over it. */
const IN_ROUND = 1.9;
const OVER_ROUND = 2.1;

/** An end of a string: a full round for plus, an open one for minus. */
export function endDrawn(
  nth: number,
  end: StringEnd,
  at: Spot,
  r: number,
  ink = inkOf(nth),
): readonly DrawingMark[] {
  const says = `${nth}${SIGN[end]}`;
  const open = end === 'minus';
  const round = roundDrawn(
    { ink, fill: open ? 'paper' : ink, wide: Math.min(0.6, r * 0.16) },
    at,
    r,
  );
  const look = { bold: true, ink: open ? ink : 'paper' } as const;
  const size = sizeWithin(says, r * 1.2, r * 1.7);
  if (size >= IN_ROUND) return [round, wordsAmid(says, at, size, look)];
  // Too small to read in there: the round has its sign alone, and the number stands over it.
  const over = wordsAmid(says, [at[0], at[1] - r - 1.5], OVER_ROUND, { bold: true, ink });
  const sign = SIGN[end] === '' ? [] : [wordsAmid(SIGN[end], at, r * 1.7, look)];
  return [round, ...sign, ...behindWords([over]), over];
}

const OVER_UNIT = 2;
export const endsMarks = (
  strings: readonly StringPlaced[],
  { discR }: PanelMarks,
  place: ViewPlace,
): readonly SheetMark[] =>
  marksOf(
    'number',
    strings.flatMap(({ read: { nth }, ends, panels }) =>
      ends.flatMap(({ end, at }) => {
        const [x, y] = place.put(at);
        // Both ends of a string of one panel stand on it, side by side; that of a line stands over its small inverter.
        const off = panels.length > 1 ? 0 : { plus: -discR, minus: discR, line: 0 }[end];
        return endDrawn(nth, end, [x + off, end === 'line' ? y - discR - OVER_UNIT : y], discR);
      }),
    ),
  );

const NUMBER = { most: 2.9, least: 1.5, inside: 0.6, high: 0.3 };
/** A panel that stands square on the paper takes this share of the room round it. */
const SQUARE = 0.9;

const areaOf = (ring: readonly Spot[]): number =>
  Math.abs(
    ring.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = ring[(i + 1) % ring.length] as Spot;
      return sum + (x * nextY - nextX * y) / 2;
    }, 0),
  );

/** The number of a panel at its lower right, or under its middle where it stands turned on the paper. */
export function numberDrawn(says: string, ring: readonly Spot[]): readonly DrawingMark[] {
  const { x, y, w, h } = roomOf(ring);
  const square = areaOf(ring) > w * h * SQUARE;
  const [wide, high] = square ? [w, h] : [w / 2, h / 2];
  const size = mm(
    Math.min(sizeWithin(says, NUMBER.most, wide - NUMBER.inside * 2), high * NUMBER.high),
  );
  if (size < NUMBER.least) return [];
  const said = square
    ? wordsDrawn(says, [x + w - NUMBER.inside, y + h - NUMBER.inside], size, { from: 'end' })
    : wordsAmid(says, [x + w / 2, y + h * 0.68], size);
  return [...behindWords([said]), said];
}

/** The small inverters of a line: a box between the panels that share one. */
export const unitsMarks = (
  { read: { nth }, panels }: StringPlaced,
  unit: number,
  { short }: PanelMarks,
  place: ViewPlace,
): readonly SheetMark[] => {
  const w = Math.max(1.4, Math.min(4.4, short * 0.4));
  return marksOf(
    'equipment',
    Array.from({ length: Math.ceil(panels.length / unit) }, (_, i) => {
      const under = panels.slice(i * unit, (i + 1) * unit).map(({ at }) => place.put(at));
      const middle = (way: 0 | 1) => under.reduce((sum, at) => sum + at[way], 0) / under.length;
      return unitDrawn([middle(0), middle(1)], w, inkOf(nth));
    }),
  );
};

export const unitDrawn = ([x, y]: Spot, w: number, ink: DrawingInk): DrawingMark =>
  boxDrawn({ ink, fill: 'paper', wide: 0.4 }, { x: x - w / 2, y: y - w * 0.35, w, h: w * 0.7 });

const FREE = { ink: 'soft', fill: 'thing', wide: 0.2 } as const;
export const freePanelBox = ({ x, y, w, h }: Room): DrawingMark =>
  boxDrawn(FREE, { x: x + w / 2 - h / 3, y, w: (h * 2) / 3, h });

/** Panels on no string. */
export const freeMarks = (spots: readonly PanelSpot[], place: ViewPlace): readonly SheetMark[] =>
  spots.length === 0
    ? []
    : marksOf('panel', [
        shapesDrawn(
          FREE,
          spots.map(({ ring }) => ringOn(place, ring)),
        ),
      ]);

/** A dot at the upper left of a panel with an optimiser under it. */
export const DOT_R = 0.8;
export const optimiserDots = (
  spots: readonly PanelSpot[],
  { short }: PanelMarks,
  place: ViewPlace,
): readonly SheetMark[] =>
  marksOf(
    'equipment',
    spots.map(({ at }) => {
      const [x, y] = place.put(at);
      const off = short * 0.32;
      return roundDrawn(
        { ink: 'ink', fill: 'ink', wide: 0 },
        [x - off, y - off],
        Math.min(DOT_R, short * 0.12),
      );
    }),
  );
