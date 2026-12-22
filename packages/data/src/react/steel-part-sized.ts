import {
  type LegAt,
  type PartScope,
  type SteelMarketFacts,
  type SteelPick,
  type SteelSize,
  type StudioDocument,
  steelBeamSized,
  steelBeamsSized,
  steelPartSizedAll,
  steelPartSizedHere,
  steelPartSizedRow,
} from '@raylinea/domain';
import type { SteelMade } from '@raylinea/domain/studio-kernel';
import { partTargetOf } from './steel-acts-of';
import { tableAxisOf } from './steel-leg-of';
import { sizedPartOf, sizedScopeOf } from './steel-leg-sheets-of';
import { pickSideOf } from './steel-pick';

/**
 * A section for the picked part, as far as the sheet's switch reaches (`T-M05-005`, `M08`): a leg, a
 * rafter or a brace on its line, its row or every row on its frame; a purlin on its row or every row;
 * a beam by itself or every beam of its row. The same document where the pick names no such part.
 */
export function steelPartSized(
  document: StudioDocument,
  input: {
    readonly made: SteelMade;
    readonly pick: SteelPick;
    readonly scope: PartScope;
    readonly size: SteelSize;
    readonly facts: SteelMarketFacts;
  },
): StudioDocument {
  const { made, pick, size } = input;
  const part = sizedPartOf(pick);
  const axis = tableAxisOf(made, pick.row);
  if (part === null || axis === null) return document;
  const scope = sizedScopeOf(part, input.scope);
  const row = axis.laid.row;
  if (part === 'beam') {
    const target = partTargetOf({ document, made, facts: input.facts }, pick);
    if (scope === 'row') return steelBeamsSized(document, row, size);
    return target?.kind === 'beam'
      ? steelBeamSized(document, target.row, target.beam, size)
      : document;
  }
  if (scope === 'all') return steelPartSizedAll(document, row, part, size);
  if (scope === 'row' || part === 'purlin' || made.rows[pick.row]?.handLines !== true)
    return steelPartSizedRow(document, row, part, size);
  const line = lineOfPick(document, made, pick, input.facts);
  if (line === null) return document;
  const side = pickSideOf(made, pick);
  const at: LegAt = { line, end: pick.end ?? 'front', mid: pick.mid, side };
  return steelPartSizedHere(document, axis.laid, part, at, size);
}

/** The line a picked part stands on: its own, or for a brace in a bay, the bay's first line. */
function lineOfPick(
  document: StudioDocument,
  made: SteelMade,
  pick: SteelPick,
  facts: SteelMarketFacts,
): number | null {
  if (pick.line !== null) return pick.line;
  const target = partTargetOf({ document, made, facts }, pick);
  return target?.kind === 'brace' ? target.at.line : null;
}
