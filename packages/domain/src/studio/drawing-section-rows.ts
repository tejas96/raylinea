import type { Coordinate } from '../format/areas';
import { MM_PER_M } from '../format/measurement';
import { FIRST, lengthDrawn } from './drawing-ga-views';
import type { SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, type Room, wordsDrawn } from './drawing-pen';
import type { SectionSeen } from './drawing-section-seen';
import type { TableCut } from './drawing-section-tables';
import { fromSide } from './drawing-side';
import { gapsDrawn } from './drawing-size-lines';
import { leadersDrawn } from './drawing-sizes';
import { steelDrawn } from './drawing-steel-looks';
import { type Across, type Extent, scaleFor, type ViewPlace, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { RADIANS } from './earth';
import { floorUpAt } from './panel-stand';
import { winterNoonOf } from './panel-winter-gap';
import { bearingsApart } from './roof-slope-way';
import { floorOn } from './steel-card';
import { SUN_YEAR } from './sun';

/** Two rows of a section close up, one behind the other, with the lowest noon sun of the year between them. */

/** Two rows with no other row between them. */
export interface RowPair {
  readonly front: TableCut;
  readonly back: TableCut;
  readonly gapM: number;
  /** In the cut, a ray steeper than this leaves the back row free of the front one's shade; `null`: each does. */
  readonly limitDeg: number | null;
}

/** The noon sun on the shortest day, as the section shows it. */
export interface NoonSun {
  /** Its height over the ground, and that of its ray in the cut: a row that is turned sees it steeper. */
  readonly highDeg: number;
  readonly rayDeg: number;
  readonly june: boolean;
  /** How high the noon sun stands when its ray in the cut is this steep. */
  readonly highAt: (rayDeg: number) => number;
}

/** Why there is no sun: the site has no place, or its noon sun does not shine on the front of the rows. */
export type NoSun = 'no_pin' | 'aside';

/** The two rows of a section that stand worst, with the noon sun on them. */
export interface RowsTold {
  readonly pair: RowPair;
  readonly noon: NoonSun | NoSun;
}

const QUARTER = 90;
/** Two ways this near are one. */
const SAME_DEG = 2;
/** Flatter panels than this throw no shade that a row feels. */
const FLAT_DEG = 3;
/** Nearer than this two rows are one table to a sun ray. */
const APART_M = 0.05;
/** A noon sun more than 60° off the way that the rows look says nothing of their gap. */
const ALONG = 0.5;

/** Every two rows of a level roof that look one way, one right behind the other. */
export function rowPairs(seen: Pick<SectionSeen, 'plan' | 'tables' | 'cut'>): readonly RowPair[] {
  const { tables, cut } = seen;
  const looks = cut.upDeg - QUARTER;
  const inLine = ({ table: { row, ground, tent, tiltDeg } }: TableCut) =>
    !tent &&
    tiltDeg >= FLAT_DEG &&
    ground.slopeDeg <= SAME_DEG &&
    bearingsApart(row.turnDeg, looks) <= SAME_DEG;
  return tables.flatMap((back, i): readonly RowPair[] => {
    const front = tables[i - 1];
    if (front === undefined || front.table.roof !== back.table.roof) return [];
    const gapM = back.from - front.to;
    if (!inLine(front) || !inLine(back) || gapM < APART_M) return [];
    const deckAt = deckUnder(seen, front, back);
    const riseM = deckAt(front.to) + front.highM - deckAt(back.from) - back.lowM;
    const limitDeg = riseM <= 0 ? null : Math.atan2(riseM, gapM) / RADIANS;
    return [{ front, back, gapM, limitDeg }];
  });
}

/** The two rows that need the highest sun: where they are free of shade all others are. */
const worstPair = (pairs: readonly RowPair[]): RowPair | null =>
  pairs.reduce<RowPair | null>(
    (worst, pair) =>
      worst === null || (pair.limitDeg ?? 0) > (worst.limitDeg ?? 0) ? pair : worst,
    null,
  );

/** The sun of that noon for rows that look to the left of the cut: `aside` along them, on their back, or not risen. */
function noonOn(place: Coordinate | null, { cut }: Pick<SectionSeen, 'cut'>): NoonSun | NoSun {
  if (place === null) return 'no_pin';
  const { azimuthDegrees, elevationDegrees, june } = winterNoonOf(place, SUN_YEAR);
  const front = Math.cos((azimuthDegrees - (cut.upDeg - QUARTER)) * RADIANS);
  if (front < ALONG || elevationDegrees <= 0) return 'aside';
  const steeper = (deg: number, by: number) => Math.atan(Math.tan(deg * RADIANS) * by) / RADIANS;
  return {
    ...{ highDeg: elevationDegrees, rayDeg: steeper(elevationDegrees, 1 / front), june },
    highAt: (rayDeg) => steeper(rayDeg, front),
  };
}

/** The rows that stand worst and the sun on them; `null`: no two rows stand one behind the other. */
export function rowsTold(
  pairs: readonly RowPair[],
  place: Coordinate | null,
  seen: Pick<SectionSeen, 'cut'>,
): RowsTold | null {
  const pair = worstPair(pairs);
  return pair && { pair, noon: noonOn(place, seen) };
}

/** How high something stands at a place along the cut. */
type UpAt = (right: number) => number;

const lineThrough = (from: Across, to: Across): UpAt => {
  const falls = (to.up - from.up) / (to.right - from.right || 1);
  return (right) => from.up + (right - from.right) * falls;
};

/** The roof that the panels of two rows are as high over as their tables say. */
function deckUnder(
  { plan: { scene }, cut }: Pick<SectionSeen, 'plan' | 'cut'>,
  front: TableCut,
  back: TableCut,
): UpAt {
  const see = fromSide(cut.upDeg);
  const at = ({ table: { roof, row } }: TableCut) =>
    see({ ...row.at, up: floorUpAt(scene, roof, row.at) });
  return lineThrough(at(front), at(back));
}

/** This near over the roof a foot stands on it. */
const ON_M = 0.005;

/** The floor that their steel stands on: under that roof where it falls to its drain. */
function floorUnder(seen: Pick<SectionSeen, 'plan' | 'cut'>, { front, back }: RowPair): UpAt {
  const { document } = seen.plan;
  const deck = deckUnder(seen, front, back);
  const falls = floorOn(document, document.roofs[front.table.roof]?.id ?? '')?.fallIn;
  // A table on another's posts has no foot of its own, and one with no steel has none yet.
  const foot = ({ parts }: TableCut): Across | null => {
    const low = parts.flatMap(({ ring }) => ring).reduce((a, b) => (b.up < a.up ? b : a));
    return low.up > deck(low.right) + ON_M ? null : low;
  };
  const [from, to] = falls === undefined ? [null, null] : [foot(front), foot(back)];
  return from === null || to === null ? deck : lineThrough(from, to);
}

/** So far before the panel's edge the ray begins, along the roof. */
const RAY_M = 0.5;

/** The ray over the high edge of the front row, down to the roof or to the panel that it shades. */
function rayOf(
  { front, back }: RowPair,
  { rayDeg }: NoonSun,
  [deckAt, floorAt]: readonly [deck: UpAt, floor: UpAt],
): readonly [start: Across, end: Across] {
  const steep = Math.tan(rayDeg * RADIANS);
  const edge = front.to;
  const topM = deckAt(edge) + front.highM;
  const lowM = deckAt(back.from) + back.lowM;
  const at = topM - (back.from - edge) * steep;
  const rise = (deckAt(back.to) + back.highM - lowM) / (back.to - back.from);
  const falls = floorAt(edge + 1) - floorAt(edge);
  // Over the low edge it meets the panel; else it goes under it, to the roof.
  const long =
    at > lowM
      ? back.from - edge + (at - lowM) / (rise + steep)
      : (topM - floorAt(edge)) / (steep + falls);
  return [
    { right: edge - RAY_M, up: topM + RAY_M * steep },
    { right: edge + long, up: topM - long * steep },
  ];
}

/** Room at the left and at the right of the two rows, and over them, in metres. */
const BESIDE_M = 0.7;
const OVER_M = 0.25;

export function rowsDrawn(
  seen: Pick<SectionSeen, 'plan' | 'cut'>,
  { pair, noon }: RowsTold,
  room: Room,
  words: DrawingWords,
): {
  readonly place: ViewPlace;
  /** How far down the paper the roof lies. */
  readonly foot: number;
  readonly marks: readonly SheetMark[];
} {
  const { front, back } = pair;
  const { length, steel } = words;
  const sun = typeof noon === 'string' ? null : noon;
  const deckAt = deckUnder(seen, front, back);
  const floorAt = floorUnder(seen, pair);
  const ray = sun === null ? null : rayOf(pair, sun, [deckAt, floorAt]);
  const [frontM, backM] = [deckAt(front.from) + front.lowM, deckAt(back.to) + back.highM];
  const right = [front.from - BESIDE_M, back.to + BESIDE_M] as const;
  const floors = right.map(floorAt);
  const lowM = Math.min(...floors);
  const topM = Math.max(
    ...[...floors, deckAt(front.to) + front.highM, backM + OVER_M, ray?.[0].up ?? lowM],
  );
  const extent: Extent = { right, up: [lowM, topM] };
  const scale = scaleFor(extent, room);
  // No higher than the rows need: the section stands right under them.
  const h = Math.min(room.h, ((topM - lowM) * MM_PER_M) / scale);
  const place = viewIn(extent, 0, scale, { ...room, h });
  const put = (right: number, up = floorAt(right)): Spot => place.spot({ right, up });
  const lit = ray?.map(place.spot);
  const foot = place.spot({ right: 0, up: lowM })[1];
  const [under, aside] = [foot + FIRST, FIRST / place.k];
  const ends = [front.from, front.to, back.from, back.to];
  const heights = [
    { x: front.from - aside, edge: front.from, upM: frontM },
    { x: back.to + aside, edge: back.to, upM: backM },
  ];
  return {
    ...{ place, foot },
    marks: [
      ...marksOf('wall', [linesDrawn('ink', 0.6, [[put(right[0]), put(right[1])]])]),
      ...[front, back].flatMap(({ parts }) => steelDrawn(parts, place.spot)),
      ...marksOf('size', [
        leadersDrawn([
          ...heights.map(({ x, edge, upM }): readonly [Spot, Spot] => [
            put(edge, upM),
            put(x, upM),
          ]),
          ...ends.map((at): readonly [Spot, Spot] => [put(at), [put(at)[0], under]]),
        ]),
        ...heights.flatMap(({ x, edge, upM }) =>
          lengthDrawn(put(x, floorAt(edge)), put(x, upM), length(upM - floorAt(edge))),
        ),
        ...gapsDrawn(ends, {
          ...{ says: length, span: steel.span },
          at: (at) => [put(at)[0], under],
          ...{ words: [put(front.from)[0], under - 1], wide: (back.to - front.from) * place.k },
        }),
      ]),
      ...(lit?.[0] === undefined || sun === null
        ? []
        : marksOf('size', [
            linesDrawn('sun', 0.45, [lit], true),
            wordsDrawn(
              steel.section.rows.sun(sun.highDeg, sun.june),
              [lit[0][0] - 1.5, lit[0][1] + 1.2],
              3.4,
              { from: 'end', ink: 'sun' },
            ),
          ])),
    ],
  };
}
