import { freshnessWarning, tierOf } from '../Provenance/Provenance.tiers';
import type { ProvenanceProps } from '../Provenance/Provenance.types';
import type { DataTableProvenanceSpec } from './DataTable.types';
import type { DataTableColumn } from './DataTableColumn.types';

/* THE TIER IS A WORD IN THE HEADER, not a dot with a tooltip. A column repeats it only
   when it differs from the table-wide statement — the one compression that is legitimate, because
   nothing is hidden: the fact is still on screen, just stated once instead of eight times.

   Decided here, once, for both platform halves: two `ColumnTier`s that each worked out the
   suppression rule for themselves is how the phone comes to state a tier the desktop suppresses. */

/**
 * **A provenance statement, in the one shape the rules are written against.** A spec object stays
 * a spec; a bare tier becomes `{tier}`.
 */
export function asProvenanceSpec(
  provenance: DataTableProvenanceSpec | null | undefined,
): ProvenanceProps | null {
  if (provenance === null || provenance === undefined) {
    return null;
  }
  return typeof provenance === 'object' ? provenance : { tier: provenance };
}

/**
 * **Which of the three things a column's provenance does**, in the design system's order:
 *
 * - `none` — its tier is the table-wide statement's, and it carries nothing else. It does not
 *   repeat it.
 * - `inline` — it says more than a tier (a standing, a freshness warning, an energy source, a
 *   source, a projection), so the whole statement renders inline. A column that differs always
 *   states its own — so the table's one statement never stands in for a column of another source.
 * - `tier` — the tier alone, as a visible word.
 */
export type ColumnTierMode = 'none' | 'inline' | 'tier';

export function columnTierMode(
  spec: ProvenanceProps | null,
  tableSpec: ProvenanceProps | null,
): ColumnTierMode {
  if (spec === null) {
    return 'none';
  }
  /* More than a tier is never suppressed: the table-wide statement cannot be standing in for a
     source, a freshness warning or a projection it does not carry. */
  const detailed = Boolean(
    spec.standing ||
      freshnessWarning(spec.freshness) ||
      spec.energySource ||
      spec.source ||
      spec.projection,
  );
  /* The tier's identity, never its word: two tiers must not merge because a language gave them
     one word. */
  const tier = tierOf(spec.tier);
  const sameAsTable = !detailed && tier !== null && tier === tierOf(tableSpec?.tier);
  if (sameAsTable) {
    return 'none';
  }
  return detailed ? 'inline' : 'tier';
}

/**
 * **What a column's header states**: its whole statement inline, or its tier alone — or null, when
 * it has none or its tier is the table-wide statement's.
 */
export function columnTierOf<Row>(
  column: DataTableColumn<Row>,
  tableSpec: ProvenanceProps | null,
): { mode: 'inline' | 'tier'; spec: ProvenanceProps } | null {
  const spec = asProvenanceSpec(column.provenance);
  const mode = columnTierMode(spec, tableSpec);
  return spec === null || mode === 'none' ? null : { mode, spec };
}
