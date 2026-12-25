import type { CardLine } from '@raylinea/domain';
import { tableKgOf, tableRailsOf } from '@raylinea/domain/studio-kernel';
import type { SteelFigures } from './steel-shown';
import type { SteelGot } from './use-steel-reads';

/** What a tile of the two leads weighs. */
export type LeadFigures = Pick<SteelFigures, 'kg' | 'legs' | 'rails'>;

/**
 * A line's own share of a made steel: the tables of its rows, their kilos as they are — never each
 * rounded among every roof's tables (`tablesKgOf`), so another roof's change never moves this roof's
 * figure by a kilo, and a roof's share reads as its own steel alone does.
 */
export function lineShareOf(got: SteelGot | undefined, line: CardLine): LeadFigures | null {
  if (got === undefined || got === 'failed') return null;
  const rows = new Set(line.rows);
  const share = { kg: 0, legs: 0, rails: 0 };
  for (const table of got.made.rows) {
    if (!table.rows.some((row) => rows.has(row))) continue;
    share.kg += tableKgOf(got.made, table);
    share.legs += table.legs;
    share.rails += tableRailsOf(got.made, table);
  }
  return share;
}
