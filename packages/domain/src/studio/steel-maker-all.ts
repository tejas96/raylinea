import {
  cross3,
  NO_KEY,
  OVERHEAD_BARS,
  pointOf,
  type SteelMade,
  type SteelNote,
  type SteelPieces,
  type SteelRowMade,
  sizeB,
  sizeH,
  spotCodeOf,
  unit3,
  type V3,
} from './steel-maker';
import { blocksJoined, type RowFall } from './steel-maker-blocks';
import { floorAt } from './steel-maker-floor';
import { frameSteel, NOTHING, type TableMade } from './steel-maker-frame';
import {
  MAKER_FRAMES,
  readyIn,
  type SteelMakerSite,
  type SteelRowAsk,
  type SteelSite,
} from './steel-maker-input';
import { lowSteel } from './steel-maker-low';
import { pergolaSteel } from './steel-maker-pergola';
import { steelPiecesOf } from './steel-maker-pieces';
import { roofSteel } from './steel-maker-roof';
import { type RoofPlans, roofPlansOf } from './steel-maker-roof-plans';

/**
 * The steel of every table asked (`T-M05-005`), each by the maker of its hold: a tilted frame on legs,
 * a low frame held by weight, a pergola, or a sloped roof's own frame. What spans rows — a pergola's
 * posts, a cable frame's anchors, an in-roof kit's block — is planned once before, over every row of
 * the roof, so asking only the rows in sight moves no post. A maker that fails leaves no part of its
 * table and says why; the other tables stand. Blocks that would touch join last, across rows, and each
 * table learns the lowest steel over its floor, to the steel's underside (the free height under a
 * walk-under frame, knees counted).
 */

/** A table no maker of this build makes. */
const NOT_MADE: TableMade = { ...NOTHING, notes: [{ kind: 'not_made' }] };

/** The maker of a table, by its frame where that decides, else by how its row is held. */
function tableSteel(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  plans: RoofPlans,
): TableMade {
  if (ask.hold === 'walk_under' && ask.frame.ready === 'pergola')
    return pergolaSteel(pieces, site, ask, plans.pergolas);
  // A cable frame holds a low frame on a cover as well as a row lying on a sloped roof; rail-less and
  // in-roof say so themselves where a row does not lie on a roof they take.
  if (readyIn(MAKER_FRAMES, ask.frame.ready)) return roofSteel(pieces, site, ask, plans);
  switch (ask.hold) {
    case 'blocks':
    case 'bolted':
    case 'walk_under':
      return frameSteel(pieces, site, ask);
    case 'weights':
      return lowSteel(pieces, site, ask);
    case 'flat_on':
      return roofSteel(pieces, site, ask, plans);
    default:
      return NOT_MADE;
  }
}

/**
 * How far a bar's section reaches below its middle line: half its height along `up` and half its
 * width square to that, each as far as it points down. A bar with no section reaches nowhere.
 */
function underOf(made: SteelMade, i: number, from: V3, to: V3): number {
  const size = made.sizes[made.bars.size[i] as number];
  if ((made.bars.size[i] as number) === NO_KEY || size === undefined) return 0;
  const up = unit3(pointOf(made.bars.up, i));
  const way = unit3([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  const side = unit3(cross3(way, up));
  return (Math.abs(up[2]) * sizeH(size) + Math.abs(side[2]) * sizeB(size)) / 2;
}

/** An end of a bar overhead, on the bar's underside, and the floor's height under it. */
export interface SteelOverEnd {
  readonly at: V3;
  readonly floorM: number;
}

/** Each end of a table's bars overhead. */
function overheadEnds(made: SteelMade, site: SteelSite, ask: SteelRowAsk, row: SteelRowMade) {
  const { bars } = made;
  const deck = ask.sides[0]?.table.deck;
  const ends: SteelOverEnd[] = [];
  if (deck === undefined) return ends;
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (!OVERHEAD_BARS.has(bars.kind[i] as number)) continue;
    const [from, to] = [pointOf(bars.from, i), pointOf(bars.to, i)];
    const under = underOf(made, i, from, to);
    for (const p of [from, to]) {
      const floorM = floorAt(site.roofs[ask.roof], deck, p[0], p[1]);
      ends.push({ at: [p[0], p[1], p[2] - under], floorM });
    }
  }
  return ends;
}

const overOf = ({ at, floorM }: SteelOverEnd) => at[2] - floorM;

/** The least height of steel over the floor of some ends; `null` with none. */
function leastOver(ends: readonly SteelOverEnd[]): number | null {
  let lowest: number | null = null;
  for (const end of ends) if (lowest === null || overOf(end) < lowest) lowest = overOf(end);
  return lowest;
}

/** The lowest steel over the floor under it, of one table's bars: to each bar's underside. */
const lowestOf = (made: SteelMade, site: SteelSite, ask: SteelRowAsk, row: SteelRowMade) =>
  leastOver(overheadEnds(made, site, ask, row));

/** Two ends this near in height are both the lowest steel. */
const LOWEST_SAME_M = 0.01;

/**
 * Where a table's lowest steel is: each end of a bar overhead whose underside stands at the table's
 * free height (`lowestM`), with the floor's height under it — where the walk under the panels measures
 * the free height from the floor up.
 */
export function steelLowestEndsOf(
  made: SteelMade,
  site: SteelSite,
  ask: SteelRowAsk,
  row: SteelRowMade,
): readonly SteelOverEnd[] {
  const ends = overheadEnds(made, site, ask, row);
  const lowest = leastOver(ends);
  return lowest === null ? [] : ends.filter((end) => overOf(end) <= lowest + LOWEST_SAME_M);
}

/** How each table's floor falls, for the blocks that would join. */
function fallsOf(site: SteelSite, asks: readonly SteelRowAsk[]) {
  const byIndex = new Map(asks.map((ask) => [ask.index, ask]));
  return (index: number): RowFall => {
    const ask = byIndex.get(index);
    const fall = ask === undefined ? null : site.roofs[ask.roof]?.fall;
    if (!fall) return 'level';
    return fall.down ?? 'drains';
  };
}

/**
 * One table by its maker, with what its ask says before any maker (`SteelRowAsk.notes`). A maker that
 * throws leaves no part of the table behind and says why: the other tables stand.
 */
function tableSafely(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  plans: RoofPlans,
): TableMade {
  const start = pieces.counts();
  const said = ask.notes ?? [];
  try {
    const made = tableSteel(pieces, site, ask, plans);
    return said.length === 0 ? made : { ...made, notes: [...said, ...made.notes] };
  } catch (error) {
    pieces.backTo(start);
    const why = error instanceof Error ? error.message : String(error);
    return { ...NOTHING, notes: [...said, { kind: 'failed', why }] };
  }
}

/**
 * Every table's steel, in the order asked: the rows in sight first, where the asker put them first.
 * `planned` are every table of the roofs, where only some are asked: what spans rows is planned over
 * them all.
 */
export function steelMadeOf(
  site: SteelMakerSite,
  asks: readonly SteelRowAsk[],
  planned: readonly SteelRowAsk[] = asks,
): SteelMade {
  const pieces = steelPiecesOf();
  const plans = roofPlansOf(site, planned);
  const rows: SteelRowMade[] = [];
  for (const ask of asks) {
    pieces.row(ask.index);
    const start = pieces.counts();
    const table = tableSafely(pieces, site, ask, plans);
    const end = pieces.counts();
    rows.push({
      rows: ask.rows,
      index: ask.index,
      frame: ask.frame.id,
      bars: [start.bars, end.bars],
      spots: [start.spots, end.spots],
      lines: table.lines,
      ids: table.ids,
      stubbed: table.stubbed,
      spans: table.spans,
      legs: table.legs,
      handLines: table.handLines,
      lowestM: null,
      notes: table.notes,
    });
  }
  const made = blocksJoined(pieces.made(rows), fallsOf(site, asks));
  return {
    ...made,
    rows: made.rows.map((row, k) => {
      const ask = asks[k];
      if (ask === undefined) return row;
      const notes = frameAsked(made, row) ? [...row.notes, FRAME_ASKED] : row.notes;
      return { ...row, lowestM: lowestOf(made, site, ask, row), notes };
    }),
  };
}

/** "How tall is the panel's frame?": asked where an end clamp holds a panel that does not say it. */
const FRAME_ASKED: SteelNote = { kind: 'asks', fact: 'frame_mm' };
const END = spotCodeOf('end');

/** Whether an end clamp of a table holds a panel whose frame height is not known (`jointClamp`). */
function frameAsked(made: SteelMade, row: SteelRowMade): boolean {
  for (let i = row.spots[0]; i < row.spots[1]; i++)
    if (made.spots.kind[i] === END && made.spots.key[i] === NO_KEY) return true;
  return false;
}
