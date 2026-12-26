import type { CardLine, SteelHoldsCounted } from '@raylinea/domain';
import { holdsCountedOf, tableKgOf } from '@raylinea/domain/studio-kernel';
import type { SteelFigures } from './steel-shown';
import type { SteelGot } from './use-steel-reads';

/** What a tile of the two leads weighs. */
export type LeadFigures = SteelHoldsCounted & Pick<SteelFigures, 'kg'>;

/**
 * A line's own share of a made steel: the tables of its rows, their kilos as they are — never each
 * rounded among every roof's tables (`tablesKgOf`), so another roof's change never moves this roof's
 * figure by a kilo, and a roof's share reads as its own steel alone does.
 */
export function lineShareOf(got: SteelGot | undefined, line: CardLine): LeadFigures | null {
  if (got === undefined || got === 'failed') return null;
  const rows = new Set(line.rows);
  const own = got.made.rows.filter((table) => table.rows.some((row) => rows.has(row)));
  const kg = own.reduce((sum, table) => sum + tableKgOf(got.made, table), 0);
  return { kg, ...holdsCountedOf(got.made, own) };
}
