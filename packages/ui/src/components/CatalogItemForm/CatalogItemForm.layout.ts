import type { ComponentKind, SpecField, SpecPath } from '@raylinea/domain';

/** One field of the spec block: a figure, a choice, a line of words, or the inverter's MPPT window. */
export type SpecCell =
  | { readonly path: SpecPath; readonly as: 'number'; readonly precision?: number }
  /** `optional`: it can go back to *Not known*. */
  | { readonly path: SpecPath; readonly as: 'choice'; readonly optional: boolean }
  | { readonly path: SpecPath; readonly as: 'text' }
  /** `mppt.minV` and `mppt.maxV` as one `RangeField`. */
  | { readonly path: 'mppt.window'; readonly as: 'window' };

/** One row of the grid: its column count and the cells it holds (a row may leave columns empty). */
export interface SpecRow {
  readonly columns: number;
  readonly cells: readonly SpecCell[];
}

export interface SpecLayout {
  /** The rows on a wide panel. */
  readonly wide: readonly SpecRow[];
  /** The rows on a narrow one: pairs, a lone field full width. */
  readonly narrow: readonly SpecRow[];
}

/** The optional fields stand three across, two on a narrow panel (`optionalGroupsOf` orders them). */
export const OPTIONAL_COLUMNS = { wide: 3, narrow: 2 } as const;

/** The field an optional fact takes. */
export function optionalCellOf({ path, values, text }: SpecField): SpecCell {
  if (values !== null) return { path, as: 'choice', optional: true };
  return text ? { path, as: 'text' } : { path, as: 'number' };
}

const n = (path: SpecPath, precision?: number): SpecCell =>
  precision === undefined ? { path, as: 'number' } : { path, as: 'number', precision };
const row = (columns: number, ...cells: SpecCell[]): SpecRow => ({ columns, cells });
const TECHNOLOGY: SpecCell = { path: 'technology', as: 'choice', optional: false };
const PHASES: SpecCell = { path: 'phases', as: 'choice', optional: false };
const CHEMISTRY: SpecCell = { path: 'chemistry', as: 'choice', optional: false };
const WINDOW: SpecCell = { path: 'mppt.window', as: 'window' };

/**
 * Each kind's spec block as the Add catalog item screen lays it out: the panel,
 * inverter and battery each their own; the micro-inverter and the optimiser, which have no layout of
 * their own, one rated figure.
 */
export const SPEC_LAYOUT: Readonly<Record<ComponentKind, SpecLayout>> = {
  panel: {
    wide: [
      row(2, n('watt'), TECHNOLOGY),
      row(2, n('lengthMm'), n('widthMm')),
      row(4, n('vocV', 1), n('vmpV', 1), n('iscA', 2), n('impA', 2)),
      row(2, n('tempCoeffVocPct', 2)),
    ],
    narrow: [
      row(2, n('watt'), TECHNOLOGY),
      row(2, n('lengthMm'), n('widthMm')),
      row(2, n('vocV', 1), n('vmpV', 1)),
      row(2, n('iscA', 2), n('impA', 2)),
      row(1, n('tempCoeffVocPct', 2)),
    ],
  },
  inverter: {
    wide: [
      row(2, n('acKw', 1), PHASES),
      row(2, n('maxDcV'), n('efficiencyPct', 1)),
      row(3, n('mppt.count'), n('mppt.stringsPerMppt'), n('mppt.maxCurrentA')),
      row(2, WINDOW),
    ],
    narrow: [
      row(2, n('acKw', 1), PHASES),
      row(2, n('maxDcV'), n('efficiencyPct', 1)),
      row(2, n('mppt.count'), n('mppt.stringsPerMppt')),
      row(1, n('mppt.maxCurrentA')),
      row(1, WINDOW),
    ],
  },
  battery: {
    wide: [
      row(2, n('usableKwh', 1), n('nominalV', 1)),
      row(2, CHEMISTRY, n('powerKw', 1)),
      row(2, n('cycleLife'), n('weightKg')),
      row(3, n('widthMm'), n('depthMm'), n('heightMm')),
    ],
    narrow: [
      row(2, n('usableKwh', 1), n('nominalV', 1)),
      row(2, CHEMISTRY, n('powerKw', 1)),
      row(2, n('cycleLife'), n('weightKg')),
      row(2, n('widthMm'), n('depthMm')),
      row(1, n('heightMm')),
    ],
  },
  micro_inverter: {
    wide: [row(2, n('ratedAcW'))],
    narrow: [row(1, n('ratedAcW'))],
  },
  optimiser: {
    wide: [row(2, n('ratedInputW'))],
    narrow: [row(1, n('ratedInputW'))],
  },
};
