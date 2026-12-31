import {
  type BeamOf,
  type BraceWay,
  handOnSide,
  type LineAt,
  type PanelRow,
  PURLINS_APART_LEAST_M,
  type PurlinsAt,
  type SteelFrame,
  type SteelHand,
  type SteelPick,
  type TentSide,
  tentSideOf,
} from '@raylinea/domain';
import {
  barCodeOf,
  barKindOf,
  dot3,
  flat3,
  frontOf,
  type JoinDrop,
  joinDropOf,
  legEndOf,
  legsOf,
  minus3,
  namesEnd,
  panelLinesOf,
  plus3,
  pointOf,
  purlinPlacesOf,
  rafterUpOf,
  type SteelMade,
  spotCodeOf,
  times3,
  unit3,
  type V3,
} from '@raylinea/domain/studio-kernel';
import { steelRowAt } from './steel-number-of';
import { steelPartAt } from './steel-pick';
import { type RowsSource, tableAsksOf } from './steel-rows-of';

/**
 * What a picked part that is no leg offers, and what its acts change: a purlin's place up the panels, a brace's bay or line, a long bar's join along the
 * row, a beam's two lines. Each is read off the steel the maker made, so it names the part on screen.
 */

const RAFTER = barCodeOf('rafter');
const PURLIN = barCodeOf('purlin');
const SPLICE = spotCodeOf('splice');
/** Pieces of one bar stand this near one line up the rafters, and a join this near its place along the row. */
const SAME_M = 0.01;
/** A join this near a purlin's place up the rafters is that purlin's. */
const JOIN_ON_M = 0.1;

const middleOf = (made: SteelMade, i: number): V3 =>
  times3(plus3(pointOf(made.bars.from, i), pointOf(made.bars.to, i)), 1 / 2);

/**
 * A table's ways: up one side's rafters, and along side 0's front legs, with where a point stands along
 * the row as the table's lines measure it. A tent's side 1 runs up its own slope, on the same lines.
 */
function waysOf(made: SteelMade, table: number, side = 0) {
  const row = made.rows[table];
  if (row === undefined) return null;
  let up: { readonly from: V3; readonly u: V3 } | null = null;
  for (let i = row.bars[0]; i < row.bars[1] && up === null; i++) {
    if (made.bars.kind[i] !== RAFTER || made.bars.tentSide[i] !== side) continue;
    const [low, high] = rafterUpOf(made, i);
    up = { from: low, u: unit3(minus3(high, low)) };
  }
  const front = frontOf(legsOf(made, row));
  const first = front[0];
  const last = front.at(-1);
  if (first === undefined || last === undefined || first === last) return null;
  const way = flat3(minus3(last.top, first.top));
  const startM = row.lines[first.line] ?? 0;
  /** Where a point stands along the row, metres, as its leg lines are measured. */
  const alongOf = (at: V3) => startM + dot3(minus3(at, first.top), way);
  return { row, up, way, alongOf };
}

/**
 * One side's purlins, each place up its rafters and its pieces in the maker's list, lowest first; `apartM`:
 * bars nearer than this up the rafters are pieces of one purlin.
 */
function purlinGroupsOf(made: SteelMade, table: number, side: number, apartM: number) {
  const ways = waysOf(made, table, side);
  if (ways?.up === null || ways === null) return null;
  const { up } = ways;
  const groups: { readonly d: number; readonly bars: number[] }[] = [];
  for (let i = ways.row.bars[0]; i < ways.row.bars[1]; i++) {
    if (made.bars.kind[i] !== PURLIN || made.bars.tentSide[i] !== side) continue;
    const d = dot3(minus3(middleOf(made, i), up.from), up.u);
    const near = groups.find((group) => Math.abs(group.d - d) < apartM);
    if (near === undefined) groups.push({ d, bars: [i] });
    else near.bars.push(i);
  }
  return { ways, groups: groups.sort((p, q) => p.d - q.d) };
}

/** What an act on a picked part changes, and where. */
export type PartTarget =
  | {
      readonly kind: 'purlin';
      readonly at: PurlinsAt;
      readonly index: number;
      readonly frame: SteelFrame;
      readonly row: PanelRow;
      readonly lengths: readonly number[];
      /** Its pieces in the maker's list, and the way up the rafters it moves by. */
      readonly bars: readonly number[];
      readonly up: V3;
    }
  | { readonly kind: 'brace'; readonly at: LineAt; readonly way: BraceWay; readonly bays: number }
  | {
      readonly kind: 'join';
      readonly at: PurlinsAt;
      readonly purlin: number;
      readonly joins: readonly number[];
      readonly index: number;
      readonly lines: readonly number[];
      readonly run: { readonly from: number; readonly to: number };
      readonly frame: SteelFrame;
      /** The join in the maker's list, and the way along the row it moves by. */
      readonly spot: number;
      readonly way: V3;
    }
  | {
      readonly kind: 'beam';
      readonly row: string;
      readonly beam: BeamOf;
      readonly ids: readonly string[];
    };

/**
 * The purlins of a table as they stand, under every row it joins: a hand's, else as its frame lays them;
 * and the lines of panels they may hold.
 */
function purlinsOfTable(source: PartsSource, lead: string, hand: SteelHand | undefined) {
  const ask = tableAsksOf(source, [lead]).get(lead);
  if (ask === undefined) return null;
  const own = hand?.purlins?.map((one) => one.at).sort((a, b) => a - b);
  return { places: own ?? purlinPlacesOf(ask), lines: panelLinesOf(ask) };
}

/** What a picked part is read off: the design, its made steel, and the roofs its rows are laid on. */
type PartsSource = Omit<RowsSource, 'facts'>;

/** A picked part as its acts read it: the steel, the part's place in its list, its row and frame. */
interface Picked {
  readonly source: PartsSource;
  readonly made: SteelMade;
  readonly pick: SteelPick;
  readonly at: number;
  readonly row: PanelRow;
  readonly frame: SteelFrame;
  /** The side of a tent it stands on, and the row's hand as that side reads it. */
  readonly side: TentSide;
  readonly hand: SteelHand | undefined;
  readonly lines: readonly number[];
}

/** How far a point stands up a table's rafters. */
const upOf = (up: { readonly from: V3; readonly u: V3 } | null, point: V3) =>
  up === null ? 0 : dot3(minus3(point, up.from), up.u);

/**
 * A purlin, or a long bar's join on one: the purlin's place among its side's, and its joins.
 */
function purlinTarget(picked: Picked, join: boolean): PartTarget | null {
  const { made, pick, at, row, frame, side, hand } = picked;
  // A hand may put two purlins as near as `PURLINS_APART_LEAST_M`: they stay two.
  const apartM = hand?.purlins === undefined ? SAME_M : PURLINS_APART_LEAST_M / 2;
  const found = purlinGroupsOf(made, pick.row, side, apartM);
  const stand = purlinsOfTable(picked.source, row.id, hand);
  if (found === null || stand === null || stand.places.length !== found.groups.length) return null;
  const { ways, groups } = found;
  const point = join ? pointOf(made.spots.at, at) : middleOf(made, at);
  const d = upOf(ways.up, point);
  const index = groups.reduce(
    (best, group, i) =>
      Math.abs(group.d - d) < Math.abs((groups[best]?.d ?? Infinity) - d) ? i : best,
    0,
  );
  const bars = groups[index]?.bars ?? [];
  const purlins = { row: row.id, ...stand, side };
  if (!join) {
    const lengths = bars.map((bar) => made.bars.long[bar] as number);
    const up = ways.up?.u ?? ([0, 0, 1] as V3);
    return { kind: 'purlin', at: purlins, index, frame, row, lengths, bars, up };
  }
  return joinTarget(picked, { ways, purlins, index, d: groups[index]?.d ?? 0, bars, point });
}

/** A long bar's join on the purlin found: its place among the purlin's joins, and the run it splits. */
function joinTarget(
  picked: Picked,
  on: {
    readonly ways: NonNullable<ReturnType<typeof waysOf>>;
    readonly purlins: PurlinsAt;
    readonly index: number;
    /** The purlin's place up the rafters. */
    readonly d: number;
    readonly bars: readonly number[];
    readonly point: V3;
  },
): PartTarget | null {
  const { made, pick, at, frame, side, lines } = picked;
  const { ways, bars } = on;
  const table = made.rows[pick.row];
  const joins: number[] = [];
  for (let i = table?.spots[0] ?? 0; i < (table?.spots[1] ?? 0); i++) {
    if (made.spots.kind[i] !== SPLICE || made.spots.tentSide[i] !== side) continue;
    const spot = pointOf(made.spots.at, i);
    if (Math.abs(upOf(ways.up, spot) - on.d) < JOIN_ON_M) joins.push(ways.alongOf(spot));
  }
  joins.sort((p, q) => p - q);
  const here = ways.alongOf(on.point);
  const which = joins.findIndex((x) => Math.abs(x - here) < SAME_M);
  if (which < 0) return null;
  const along = bars.flatMap((bar) =>
    [pointOf(made.bars.from, bar), pointOf(made.bars.to, bar)].map(ways.alongOf),
  );
  const run = { from: Math.min(...along), to: Math.max(...along) };
  return {
    ...{ kind: 'join' as const, at: on.purlins, purlin: on.index, joins, index: which, lines },
    ...{ run, frame, spot: at, way: ways.way },
  };
}

/** A brace: along its bay, or front to back on its line; `null` where the frame's own plan places it. */
function braceTarget(picked: Picked, kind: 'cross' | 'brace' | 'knee'): PartTarget | null {
  const { made, pick, at, lines } = picked;
  if (made.rows[pick.row]?.handLines !== true) return null;
  const ways = waysOf(made, pick.row);
  const dir = flat3(minus3(pointOf(made.bars.to, at), pointOf(made.bars.from, at)));
  const runsAlong = ways !== null && Math.abs(dot3(dir, ways.way)) > Math.SQRT1_2;
  const way: BraceWay = kind === 'brace' || (kind === 'knee' && runsAlong) ? 'along' : 'across';
  const x = ways === null ? null : ways.alongOf(middleOf(made, at));
  const before = lines.findLastIndex((each) => x !== null && each <= x);
  const line = pick.line ?? (x === null ? null : Math.max(0, before));
  if (line === null) return null;
  const place = { row: picked.row.id, lines, line, end: null, mid: 0, side: picked.side };
  return { kind: 'brace', at: place, way, bays: Math.max(0, lines.length - 1) };
}

/** The line of a table nearest a place along the row. */
const lineNear = (lines: readonly number[], x: number): number =>
  lines.reduce(
    (best, one, i) => (Math.abs(one - x) < Math.abs((lines[best] ?? 0) - x) ? i : best),
    0,
  );

/**
 * A beam: the hand's beam it is, by the two lines its ends stand at and the leg end it hangs from.
 */
function beamTarget(picked: Picked): PartTarget | null {
  const { made, pick, at } = picked;
  const table = made.rows[pick.row];
  const ways = waysOf(made, pick.row);
  if (table === undefined || ways === null) return null;
  const from = pointOf(made.bars.from, at);
  const [a, b] = [from, pointOf(made.bars.to, at)].map((p) =>
    lineNear(table.lines, ways.alongOf(p)),
  );
  const far = (p: V3) => Math.hypot(p[0] - from[0], p[1] - from[1]);
  const leg = legsOf(made, table)
    .filter((one) => one.line === a && one.side === picked.side)
    .sort((p, q) => far(p.top) - far(q.top))[0];
  const end = leg === undefined ? null : legEndOf(leg.end);
  const pair = [a, b].map((line) => (line === undefined ? null : table.ids[line]));
  const beam = (picked.hand?.beams ?? []).find(
    (one) =>
      one.from !== one.to &&
      pair.includes(one.from) &&
      pair.includes(one.to) &&
      end !== null &&
      namesEnd(one.end, end.end) &&
      (one.end !== 'middle' || (one.mid ?? 0) === end.mid),
  );
  const ids = table.ids.filter((id) => id !== null);
  if (beam === undefined) return null;
  return { kind: 'beam', row: picked.row.id, beam: { ...beam, side: picked.side }, ids };
}

/** What a picked part's acts change; `null` for a part with no act of these. */
export function partTargetOf(source: PartsSource, pick: SteelPick): PartTarget | null {
  const { document, made } = source;
  if (made === null || document === null) return null;
  const at = steelPartAt(made, pick);
  const own = steelRowAt(document, made, pick.row);
  const row = document.panels?.rows.find((one) => one.id === own?.own.row);
  const lines = made.rows[pick.row]?.lines;
  if (at === null || own === null || row === undefined || lines === undefined) return null;
  const side = tentSideOf((pick.part === 'bar' ? made.bars : made.spots).tentSide[at]);
  const hand = own.own.hand && handOnSide(own.own.hand, side);
  const picked = { source, made, pick, at, row, frame: own.frame, side, hand, lines };
  if (pick.part === 'spot')
    return made.spots.kind[at] === SPLICE ? purlinTarget(picked, true) : null;
  const kind = barKindOf(made.bars.kind[at] as number);
  if (kind === 'purlin') return purlinTarget(picked, false);
  if (kind === 'cross' || kind === 'brace' || kind === 'knee') return braceTarget(picked, kind);
  return kind === 'beam' ? beamTarget(picked) : null;
}

/** What *Delete* on a join does, as the maker's own join places say. */
export function joinDropFor(target: Extract<PartTarget, { kind: 'join' }>): JoinDrop | null {
  const { frame } = target;
  const barM = Math.min(frame.barM.metres, frame.carryM?.metres ?? Infinity);
  const least = frame.rules.pieceLeastM ?? 0;
  return joinDropOf(target.lines, target.joins, target.index, target.run, barM, least);
}
