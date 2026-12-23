import {
  type SteelStepState,
  type StudioDocument,
  steelBraceSet,
  steelTableSplitAt,
  type WiringRules,
} from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import type { PanelsCommit } from './panels-commit';
import { partTargetOf } from './steel-acts-of';
import type { SteelRowsMoves } from './steel-rows-moves-view';
import type { RowsSource } from './steel-rows-of';

/**
 * Two acts on the steel a tap or a picked join makes (`T-M05-005`, `M15`): a brace put in an empty
 * bay, and a heat gap at a long bar's join — the table as two at the panel gaps nearest the join, the
 * market's heat gap between them, each half with its own steel. Each is one Undo step. One with nothing
 * to act on writes nothing; `null` is kept for a change past a limit of the design, which the bar says.
 */
export function steelPartExtraMoves(context: {
  readonly state: SteelStepState;
  readonly commit: PanelsCommit;
  readonly editable: boolean;
  readonly source: () => RowsSource;
}): Pick<SteelRowsMoves, 'braceAt' | 'heatGap'> {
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
        const target = foot?.kind === 'part' ? partTargetOf(source, foot.pick) : null;
        if (target?.kind !== 'join') return now;
        const gapM = source.facts.heatGap.gapMm / 1_000;
        return steelTableSplitAt(
          now,
          { lead: target.at.row, atM: target.joins[target.index] ?? 0 },
          { newId: aKey, apartM: gapM },
          rules,
        );
      }),
  };
}
