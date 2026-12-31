import type { StudioDocument } from './document';
import { ENDS_APART_M, ENDS_LEAST_M } from './frame-ends';
import { NEARER_M } from './panel-faults';
import { rowMovedTo } from './panel-row-edit';
import { panelsOf, rowsMoved } from './panels-edit';
import type { RoofScene } from './roof-scene';
import { steelRelaid } from './steel-edit';
import type { SplitBy } from './steel-edit-split';
import { dot3, minus3, plus3, times3, type V3 } from './steel-maker';
import { steelAsksOf, steelTablesLaid } from './steel-maker-asks';
import type { SteelRowAsk } from './steel-maker-input';
import { clampWayOf, gapsTo, liesAlone, type TablePanels, tablesNear } from './steel-maker-near';

/**
 * Tables whose ends stand too near for an end clamp on each (`ends_near`), moved apart along the way they
 * meet: every table past the narrow place goes on by what it lacks, and pushes the ones past it only where
 * their own gap is used up. A table goes whole, the rows it joins with it.
 */

/** Two ways this alike are one: tables a person turned a few degrees apart still stand in one line. */
const ONE_WAY = 0.97;
const SAME_M = 1e-6;

/** Of two tables that meet, how much farther `after` must go on than `before`, level: below 0, how much less far it may. */
interface Pair {
  readonly before: TablePanels;
  readonly after: TablePanels;
  readonly needM: number;
}

/** A pair as one of its two reads it: the level way they meet along. */
interface PairOn extends Pair {
  readonly way: V3;
}

/** How far each table went, by the row that leads it. */
type Gone = ReadonlyMap<string, V3>;
const NOT_GONE: V3 = [0, 0, 0];

/** What a gap may give: two tables come no nearer than `ENDS_APART_M`, nor nearer than they stand. */
const givesOf = (gapM: number): number => Math.min(gapM, ENDS_APART_M) - gapM;
/** What a gap between two end clamps lacks: nothing from `ENDS_LEAST_M` on, nor where the panels lie on each other. */
const lackOf = (gapM: number): number =>
  gapM < ENDS_LEAST_M && gapM >= -NEARER_M ? ENDS_APART_M - gapM : givesOf(gapM);

/** The pairs of one table: every table near it, along it and up it, as they stand once gone so far. */
function pairsOf(ask: SteelRowAsk, panels: ReadonlyMap<string, TablePanels>, gone: Gone): PairOn[] {
  const own = panels.get(ask.rows[0] ?? '');
  if (own === undefined) return [];
  const clamped = clampWayOf(ask);
  const at = ({ lead }: TablePanels) => gone.get(lead) ?? NOT_GONE;
  return tablesNear(own, [...panels.values()]).flatMap((other) => {
    const off = minus3(at(other), at(own));
    const beside = { ...other, rings: other.rings.map((ring) => ring.map((p) => plus3(p, off))) };
    return ask.sides.flatMap(({ table, bands }) => {
      const gaps = gapsTo(table, bands, beside);
      return (['along', 'up'] as const).flatMap((key) => {
        const [east, north] = key === 'along' ? table.a : table.u;
        const levelM = Math.hypot(east, north);
        // A table goes level. One that lies on its roof goes along its own plane with that, the others do not.
        const level = (needM: number) => (ask.hold === 'flat_on' ? needM * levelM : needM / levelM);
        // Up the tilt only panels that lie the same way meet its clamps, as the note counts them (`clearOf`).
        const meets = key === 'along' || other.sideways === liesAlone(bands);
        const needOf = clamped === key && meets ? lackOf : givesOf;
        const way: V3 = [east / levelM, north / levelM, 0];
        const [low, high] = gaps[key];
        return [
          { way, before: other, after: own, needM: level(needOf(low)) },
          { way, before: own, after: other, needM: level(needOf(high)) },
        ].filter(({ needM }) => needM > -Infinity);
      });
    });
  });
}

/** Those of the pairs that meet along one way, whichever way round each reads it. */
const alongWay = (pairs: readonly PairOn[], way: V3): readonly Pair[] =>
  pairs.flatMap(({ way: own, before, after, needM }) => {
    const alike = dot3(own, way);
    if (Math.abs(alike) < ONE_WAY) return [];
    return [alike > 0 ? { before, after, needM } : { before: after, after: before, needM }];
  });

/** How far each table goes, by the row that leads it; one not named stays. */
type Far = Map<string, number>;
const farOf = (far: ReadonlyMap<string, number>, { lead }: TablePanels) => far.get(lead) ?? 0;
/** What a pair still lacks once its tables went so far. */
const lacksAfter = (far: ReadonlyMap<string, number>, { before, after, needM }: Pair) =>
  farOf(far, before) + needM - farOf(far, after);

/** How far each table goes along a way with some held where they stand: those past a narrow place, before it, or both. */
function goneWith(pairs: readonly Pair[], way: V3, by: SplitBy, held: ReadonlySet<string>): Far {
  const place = ({ amid }: TablePanels) => dot3(amid, way);
  // In the order they stand, so a table's own way is known before it pushes the next.
  const onward = [...pairs].sort((p, q) => place(p.before) - place(q.before));
  const backward = [...pairs].sort((p, q) => place(q.after) - place(p.after));
  const push = (far: Far, pair: Pair, to: TablePanels, sign: 1 | -1) => {
    const lacks = lacksAfter(far, pair);
    if (lacks > 0 && !held.has(to.lead)) far.set(to.lead, farOf(far, to) + sign * lacks);
  };
  const goOn = (far: Far) => {
    for (const pair of onward) push(far, pair, pair.after, 1);
    return far;
  };
  const goBack = (far: Far) => {
    for (const pair of backward) push(far, pair, pair.before, -1);
    return far;
  };
  // Where the one that gives way is held, the other does.
  const on = by === 'first' ? null : goBack(goOn(new Map()));
  const back = by === 'second' ? null : goOn(goBack(new Map()));
  if (on === null || back === null) return on ?? back ?? new Map<string, number>();
  const leads = new Set([...on.keys(), ...back.keys()]);
  return new Map(
    [...leads].map((lead) => [lead, ((on.get(lead) ?? 0) + (back.get(lead) ?? 0)) / 2]),
  );
}

/** The same with no table moved for a gap that stays too small: both its tables are held then. */
function goneAlong(pairs: readonly Pair[], way: V3, by: SplitBy, held: ReadonlySet<string>): Far {
  const far = goneWith(pairs, way, by, held);
  const stuck = pairs
    .filter((pair) => lacksAfter(far, pair) > SAME_M)
    .flatMap(({ before, after }) => [before.lead, after.lead])
    .filter((lead) => !held.has(lead));
  return stuck.length === 0 ? far : goneAlong(pairs, way, by, new Set([...held, ...stuck]));
}

/**
 * How far each table goes until none lacks its gap: one way after another, each measured anew, so a gap that two
 * tables read along two ways is made once.
 */
function goneOf(
  asks: readonly SteelRowAsk[],
  panels: ReadonlyMap<string, TablePanels>,
  by: SplitBy,
  locked: ReadonlySet<string>,
): Gone {
  const gone = new Map<string, V3>();
  const done: V3[] = [];
  for (;;) {
    const pairs = asks.flatMap((ask) => pairsOf(ask, panels, gone));
    const next = pairs.find(
      ({ needM, way }) => needM > SAME_M && done.every((one) => Math.abs(dot3(one, way)) < ONE_WAY),
    );
    if (next === undefined) return gone;
    done.push(next.way);
    for (const [lead, farM] of goneAlong(alongWay(pairs, next.way), next.way, by, locked))
      gone.set(lead, plus3(gone.get(lead) ?? NOT_GONE, times3(next.way, farM)));
  }
}

/**
 * The design with every two tables that stand too near moved apart; the same design where none do, or where
 * none may move: a row a person locked stays, and its table with it. `by`: which of the two gives way.
 */
export function steelEndsApart(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  by: SplitBy,
): StudioDocument {
  const { steel } = document;
  if (steel === undefined) return document;
  const asks = steelAsksOf(document, scene, steel);
  const placed = new Map(panelsOf(document).rows.map((row) => [row.id, row]));
  const laid = steelTablesLaid(document, scene, steel);
  const panels = new Map([...laid].map(([lead, table]) => [lead, table.panels]));
  const locked = new Set(
    asks.flatMap(({ rows }) =>
      rows.some((id) => placed.get(id)?.locked === true) ? [rows[0] ?? ''] : [],
    ),
  );
  const gone = goneOf(asks, panels, by, locked);
  const byRow = new Map(
    asks.flatMap(({ rows }) => rows.map((row) => [row, gone.get(rows[0] ?? '')])),
  );
  const moved = [...placed.values()].flatMap((row) => {
    const far = byRow.get(row.id);
    if (far === undefined || Math.hypot(far[0], far[1]) === 0) return [];
    return [rowMovedTo(row, { east: row.at.east + far[0], north: row.at.north + far[1] })];
  });
  if (moved.length === 0) return document;
  return steelRelaid(
    rowsMoved(document, moved),
    moved.map(({ id }) => id),
  );
}
