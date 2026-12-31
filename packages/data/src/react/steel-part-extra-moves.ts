import {
  type HeatGapHow,
  MM_PER_M,
  type SteelPick,
  type SteelStepState,
  type StructureFoot,
  type StudioDocument,
  steelBraceSet,
  steelRunsSplit,
  steelTableSplitAt,
  type WiringRules,
} from '@raylinea/domain';
import { rowSurfaceOf, splitRoomed, steelEndsApart } from '@raylinea/domain/studio-kernel';
import { aKey } from '../client/creation-key';
import type { PanelsCommit } from './panels-commit';
import { partTargetOf } from './steel-acts-of';
import type { SteelRowsMoves, SteelTablesTo } from './steel-rows-moves-view';
import { longRunsOf, type RowsSource } from './steel-rows-of';
import type { SteelRowsScreen } from './steel-rows-view';
import type { SplitRoom } from './steel-split-of';

/** What a heat gap is made on: the design and its steel, the room its halves have, and the strings' rules. */
interface GapAsked {
  readonly source: RowsSource;
  readonly room: SplitRoom;
  readonly rules: WiringRules;
}

/** How a heat gap is made on the design as `source` has it. */
const gapHow = ({ facts, scene, document }: RowsSource, newId: () => string): HeatGapHow => ({
  newId,
  apartM: facts.heatGap.gapMm / MM_PER_M,
  groundUnder: (row) =>
    rowSurfaceOf(scene, document?.roofs.findIndex(({ id }) => id === row.on) ?? -1, row.at).ground,
});

/**
 * The design with a heat gap at the picked long bar's join, or with every row of `to` cut where one is due,
 * each half giving way where there is room; `undefined` where nothing is due, `null` past a limit.
 */
function gapped(
  now: StudioDocument,
  { source, room, rules }: GapAsked,
  on: { readonly pick: SteelPick } | { readonly to: SteelTablesTo },
  newId: () => string,
) {
  const how = gapHow(source, newId);
  if ('to' in on) {
    const runs = longRunsOf(source, on.to);
    if (runs.length === 0) return undefined;
    return splitRoomed(now, room, (by) => steelRunsSplit(now, runs, how, rules, by));
  }
  const target = partTargetOf(source, on.pick);
  if (target?.kind !== 'join') return undefined;
  const at = { lead: target.at.row, atM: target.joins[target.index] ?? 0 };
  return splitRoomed(now, room, (by) => steelTableSplitAt(now, at, how, rules, by));
}

/** The design with every two tables too near end to end moved apart, each giving way where there is room. */
const movedApart = (now: StudioDocument, { scene }: RowsSource, room: SplitRoom) =>
  splitRoomed(now, room, (by) => steelEndsApart(now, scene, by));

/** How many panels no longer fit once the tables the open notes name stand apart; `null` where none would move. */
export function apartOffOf(
  { source, room }: Pick<GapAsked, 'source' | 'room'>,
  foot: StructureFoot | null,
): number | null {
  const { document, made } = source;
  const near = made?.rows.some(({ notes }) => notes.some(({ kind }) => kind === 'ends_near'));
  if (document === null || foot?.kind !== 'notes' || near !== true) return null;
  const apart = movedApart(document, source, room);
  return apart === null || apart.document === document ? null : apart.off;
}

/** How many panels no longer fit after the heat gap the foot offers now; 0 where it offers none. */
export function gapOffOf(
  asked: GapAsked,
  foot: StructureFoot | null,
  { row, acts, cuts }: Pick<SteelRowsScreen, 'row' | 'acts' | 'cuts'>,
): number {
  const { document } = asked.source;
  if (document === null || foot === null) return 0;
  let n = 0;
  const newId = () => `gap:${n++}`;
  const off = (on: Parameters<typeof gapped>[2]) => gapped(document, asked, on, newId)?.off ?? 0;
  if (foot.kind === 'notes') return cuts ? off({ to: 'all' }) : 0;
  if (foot.kind === 'part') {
    const due = acts?.kind === 'join' && acts.heat?.due === true;
    return due ? off({ pick: foot.pick }) : 0;
  }
  return row?.shows.kind === 'numbers' && row.shows.long.rows > 0
    ? off({ to: row.shows.long.to })
    : 0;
}

/**
 * Acts on the steel a tap, a picked join, a row's sheet or a note makes: a brace put in an empty
 * bay; a heat gap at a long bar's join — the table as two at the panel gaps nearest the join, the
 * market's heat gap between their bars' ends, each half with its own steel; every row past its longest run cut
 * so at once; and tables too near end to end moved apart. Each is one Undo step. One with nothing
 * to act on writes nothing; `null` is kept for a change past a limit of the design, which the bar says.
 */
export function steelPartExtraMoves(context: {
  readonly state: SteelStepState;
  readonly commit: PanelsCommit;
  readonly editable: boolean;
  readonly source: () => RowsSource;
  /** What says whether a panel still fits: a table's halves give way where there is room. */
  readonly room: () => SplitRoom;
}): Pick<SteelRowsMoves, 'braceAt' | 'heatGap' | 'splitLong' | 'moveApart'> {
  const change = (
    make: (now: StudioDocument, source: RowsSource, rules: WiringRules) => StudioDocument | null,
  ) => {
    if (!context.editable) return;
    const source = context.source();
    context.commit((now, rules) => make(now, source, rules));
  };
  return {
    braceAt: ({ table, line, side }) =>
      change((now, { made }) => {
        const row = made?.rows[table];
        const lead = row?.rows[0];
        if (row === undefined || lead === undefined || line + 1 >= row.lines.length) return now;
        return steelBraceSet(
          now,
          { row: lead, lines: row.lines, line, end: null, mid: 0, side },
          'along',
          true,
        );
      }),
    heatGap: () =>
      change((now, source, rules) => {
        const foot = context.state.foot;
        if (foot?.kind !== 'part') return now;
        const split = gapped(now, { source, room: context.room(), rules }, foot, aKey);
        return split === undefined ? now : (split?.document ?? null);
      }),
    splitLong: (to) =>
      change((now, source, rules) => {
        const split = gapped(now, { source, room: context.room(), rules }, { to }, aKey);
        return split === undefined ? now : (split?.document ?? null);
      }),
    moveApart: () =>
      change((now, source) => movedApart(now, source, context.room())?.document ?? null),
  };
}
