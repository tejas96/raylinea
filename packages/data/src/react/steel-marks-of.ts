import type { StudioDocument } from '@raylinea/domain';
import {
  BAR_PAST_M,
  barCodeOf,
  dot3,
  flat3,
  minus3,
  plus3,
  pointOf,
  raised3,
  type SteelAnswer,
  type SteelFootLoad,
  type SteelMade,
  type SteelRowMade,
  times3,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { blockOf, frontOf, legsOf, type MarkedLeg } from './steel-legs-of';
import { steelPickOfBar, steelPickOfSpot } from './steel-pick';
import { mostOf, roofTableMarks } from './steel-roof-marks';
import type { SteelApart, SteelSizeMark } from './steel-sizes-view';

/**
 * Every size a person may read off the steel, at its points in the world: from far
 * one mark a row; closer its spacing, its ends, its free height, its tilt, each leg and the weight on
 * each foot. Made once for each steel the maker answers; the page shows what its screen has room for.
 */

const RAFTER = barCodeOf('rafter');
const SHORT_RAIL = barCodeOf('short_rail');
const PURLIN = barCodeOf('purlin');
/** A span the maker gave is one of these lengths, to the mm. */
const SAME_M = 1e-3;
/** An end shorter than this hangs nothing worth a mark. */
const END_LEAST_M = 0.01;
/** A size line sits this far over the floor, so it is not lost in it. */
const OVER_FLOOR_M = 0.02;
/** A tilt under this is a row lying flat: no mark. */
const TILT_LEAST_DEG = 0.5;

/** The spacing most of the row's bays have, to the cm; `null` with one line. */
export const apartOf = (row: SteelRowMade): number | null => mostOf(row.spans);

/** The least and the most the row's bays have, to the cm; `null` with one line. */
export function apartRangeOf(row: SteelRowMade): SteelApart | null {
  if (row.spans.length === 0) return null;
  const toCm = (metres: number) => Math.round(metres * 100) / 100;
  return { fromM: toCm(Math.min(...row.spans)), toM: toCm(Math.max(...row.spans)) };
}

const middleOf = (points: readonly V3[]): V3 =>
  times3(
    points.reduce((sum, point) => plus3(sum, point), [0, 0, 0] as V3),
    1 / Math.max(1, points.length),
  );

/**
 * How far side 0's panels stand past the first and the last leg line, along the row, at the legs' tops: a
 * tent's side 1 stands on the same lines. Its bars run on past the panels by `BAR_PAST_M`, which is no
 * part of an end as the row's sheet and the check count it.
 */
function endsOf(made: SteelMade, row: SteelRowMade, front: readonly MarkedLeg[]) {
  const first = front[0];
  const last = front.at(-1);
  if (first === undefined || last === undefined || first === last) return [];
  const way = flat3(minus3(last.top, first.top));
  const long = dot3(minus3(last.top, first.top), way);
  let least = Infinity;
  let most = -Infinity;
  const { bars } = made;
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (bars.kind[i] !== PURLIN || bars.tentSide[i] !== 0) continue;
    for (const point of [pointOf(bars.from, i), pointOf(bars.to, i)]) {
      const along = dot3(minus3(point, first.top), way);
      least = Math.min(least, along);
      most = Math.max(most, along);
    }
  }
  least += BAR_PAST_M;
  most -= BAR_PAST_M;
  const ends: { readonly a: V3; readonly b: V3; readonly m: number }[] = [];
  if (-least > END_LEAST_M)
    ends.push({ a: plus3(first.top, times3(way, least)), b: first.top, m: -least });
  if (most - long > END_LEAST_M)
    ends.push({ a: last.top, b: plus3(first.top, times3(way, most)), m: most - long });
  return ends;
}

/** How far a table's panels stand past its first and its last leg line; empty with one line. */
export function rowEndsOf(made: SteelMade, t: number): readonly number[] {
  const row = made.rows[t];
  return row === undefined ? [] : endsOf(made, row, frontOf(legsOf(made, row))).map((end) => end.m);
}

/** Each panel row's tilt in degrees, and the roof it stands on, by its id. */
interface RowsSaid {
  readonly tilts: ReadonlyMap<string, number>;
  readonly roofs: ReadonlyMap<string, string>;
}

function rowsSaidOf(document: StudioDocument | null): RowsSaid {
  const rows = document?.panels?.rows ?? [];
  return {
    tilts: new Map(rows.map((row) => [row.id, row.tilt.degrees])),
    roofs: new Map(rows.map((row) => [row.id, row.on])),
  };
}

/** A leg's line, end and side of a tent, as one key. */
const legKey = (line: number, end: number, side: number) => `${line}|${end}|${side}`;

/** The legs a note says have no free place: their marks are orange. */
const stuckOf = (row: SteelRowMade): ReadonlySet<string> =>
  new Set(
    row.notes.flatMap((note) =>
      note.kind === 'stuck'
        ? note.feet.map(({ end }) => legKey(note.line, end, note.side ?? 0))
        : [],
    ),
  );

/** The rafter of a line's middle on side 0, where the tilt is said. */
function rafterMiddle(made: SteelMade, row: SteelRowMade, line: number): V3 | null {
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    const own = made.bars.line[i] === line && made.bars.tentSide[i] === 0;
    if (made.bars.kind[i] === RAFTER && own)
      return times3(plus3(pointOf(made.bars.from, i), pointOf(made.bars.to, i)), 1 / 2);
  }
  return null;
}

/** The marks of one table. */
function tableMarks(answer: SteelAnswer, t: number, { tilts, roofs }: RowsSaid) {
  const { made } = answer;
  const row = made.rows[t];
  if (row === undefined) return [];
  const legs = legsOf(made, row);
  const front = frontOf(legs);
  const marks: SteelSizeMark[] = [];
  // A row whose legs a hand wrote down has no spacing or ends of its own to set: its sheet moves legs. A
  // frame that places its own legs (weights, a pergola) reads neither number.
  const free = row.handLines && row.ids.every((id) => id === null);
  const number = (of: 'span' | 'end') => (free ? { number: of, row: t } : null);
  if (legs.length > 0) {
    const said = { kind: 'row', legs: row.legs, apart: apartRangeOf(row) } as const;
    marks.push({
      id: `r${t}`,
      kind: 'row',
      table: t,
      a: middleOf(legs.map((leg) => leg.top)),
      said,
      opens: number('span'),
    });
  }
  front.slice(1).forEach((leg, i) => {
    const before = front[i] as MarkedLeg;
    const m = Math.abs((row.lines[leg.line] ?? 0) - (row.lines[before.line] ?? 0));
    if (!row.spans.some((span) => Math.abs(span - m) < SAME_M)) return;
    const [a, b] = [raised3(before.floor, OVER_FLOOR_M), raised3(leg.floor, OVER_FLOOR_M)];
    marks.push({
      id: `s${t}.${i}`,
      kind: 'span',
      table: t,
      a,
      b,
      said: { kind: 'length', m },
      // Equal bays of a row join into one mark that counts them: "2.18 m × 5".
      group: `s${t}`,
      opens: number('span'),
    });
    if (i === 0 && row.lowestM !== null) {
      const at = times3(plus3(before.floor, leg.floor), 1 / 2);
      marks.push({
        id: `c${t}`,
        kind: 'free',
        table: t,
        a: at,
        b: raised3(at, row.lowestM),
        said: { kind: 'free', m: row.lowestM },
        // Equal free heights of a roof's rows join into one mark that counts them: "2.44 m free × 8".
        group: `c${roofs.get(row.rows[0] ?? '') ?? ''}`,
        opens: null,
      });
    }
  });
  endsOf(made, row, front).forEach((end, i) => {
    marks.push({
      id: `e${t}.${i}`,
      kind: 'end',
      table: t,
      a: end.a,
      b: end.b,
      said: { kind: 'length', m: end.m },
      group: `e${t}`,
      opens: number('end'),
    });
  });
  const tilt = tilts.get(row.rows[0] ?? '') ?? 0;
  const lastLine = front.at(-1)?.line;
  const tiltAt = lastLine === undefined ? null : rafterMiddle(made, row, lastLine);
  if (tilt >= TILT_LEAST_DEG && tiltAt !== null)
    marks.push({
      id: `t${t}`,
      kind: 'tilt',
      table: t,
      a: tiltAt,
      said: { kind: 'tilt', degrees: tilt },
      opens: null,
    });
  const stuck = stuckOf(row);
  for (const leg of legs) {
    const look = stuck.has(legKey(leg.line, leg.end, leg.side));
    const m = made.bars.long[leg.bar] as number;
    marks.push({
      id: `h${leg.bar}`,
      kind: 'leg',
      table: t,
      a: leg.base,
      b: leg.top,
      said: { kind: 'length', m },
      group: `h${t}|${leg.end}`,
      leg: leg.bar,
      opens: { pick: steelPickOfBar(made, leg.bar) },
      ...(look && { look }),
    });
  }
  return marks;
}

/**
 * The weight on a foot of a table lying on its roof: at its hook, roof foot or hanger, or at the middle
 * of a short rail where the table stands on those.
 */
function roofFootMark(made: SteelMade, load: SteelFootLoad): SteelSizeMark {
  const said = { kind: 'weight', kg: Math.round(load.kg), on: 'support' } as const;
  const common = { kind: 'weight', table: load.row, said, group: `f${load.row}|roof` } as const;
  if (load.spot !== null) {
    const opens = { pick: steelPickOfSpot(made, load.spot) };
    return { ...common, id: `s${load.spot}`, a: pointOf(made.spots.at, load.spot), opens };
  }
  const { from, to } = made.bars;
  const a = times3(plus3(pointOf(from, load.bar), pointOf(to, load.bar)), 1 / 2);
  return { ...common, id: `r${load.bar}`, a, opens: { pick: steelPickOfBar(made, load.bar) } };
}

/**
 * The weight on each foot (`steelFeetOf`), at the top of the block or the plate it rests on, with the
 * kilos a raised walkway puts on the leg that carries it (`loads`, by the leg's bar); on a roof with
 * rails, at each of the roof's own feet. With `table`, that table's feet alone.
 */
function weightMarks(
  answer: SteelAnswer,
  loads: ReadonlyMap<number, number>,
  table?: number,
): SteelSizeMark[] {
  const { made } = answer;
  const legsAt = new Map<number, MarkedLeg>();
  const marks: SteelSizeMark[] = [];
  const feet = table === undefined ? answer.feet : answer.feet.filter((load) => load.row === table);
  for (const load of feet) {
    const row = made.rows[load.row];
    if (row === undefined) continue;
    if (load.bar === null || made.bars.kind[load.bar] === SHORT_RAIL) {
      marks.push(roofFootMark(made, load));
      continue;
    }
    if (!legsAt.has(load.bar)) for (const leg of legsOf(made, row)) legsAt.set(leg.bar, leg);
    const leg = legsAt.get(load.bar);
    if (leg !== undefined)
      marks.push(legFootMark(made, row, leg, load.kg + (loads.get(load.bar) ?? 0)));
  }
  return marks;
}

/** The weight on a leg's foot, at the top of the block or the plate it rests on. */
function legFootMark(
  made: SteelMade,
  row: SteelRowMade,
  leg: MarkedLeg,
  kg: number,
): SteelSizeMark {
  const block = blockOf(made, row, leg);
  const said = {
    kind: 'weight',
    kg: Math.round(kg),
    on: block === null ? 'foot' : 'block',
  } as const;
  const opens = {
    pick: block === null ? steelPickOfBar(made, leg.bar) : steelPickOfSpot(made, block),
  };
  const group = `f${row.index}|${leg.end}`;
  return { id: `f${leg.bar}`, kind: 'weight', table: row.index, a: leg.base, said, group, opens };
}

/** Every size of a steel the maker answered; with `table`, that table's alone. */
export function steelMarksOf(
  answer: SteelAnswer,
  document: StudioDocument | null,
  loads: ReadonlyMap<number, number> = new Map(),
  table?: number,
): SteelSizeMark[] {
  const said = rowsSaidOf(document);
  const tables = table === undefined ? answer.made.rows.map((_, t) => t) : [table];
  const marks = tables.flatMap((t) => [
    ...tableMarks(answer, t, said),
    ...roofTableMarks(answer, t),
  ]);
  return [...marks, ...weightMarks(answer, loads, table)];
}
