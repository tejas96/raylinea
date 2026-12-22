import type { ResolvedCatalogItemWire } from '@raylinea/contracts';
import { type InverterFacts, WIRING_FACT_MAX, WIRING_FACT_MIN } from '@raylinea/domain';
import type { CatalogInverter } from '@raylinea/domain/studio-kernel';
import type { PanelOffered } from './panel-kind-of';

/**
 * An inverter of the company's catalog as the studio keeps it (`T-M05-006`), as `panel-kind-of.ts` reads a
 * panel: its numbers are copied, so a design never changes when the catalog does.
 */
export interface InverterOffered
  extends CatalogInverter,
    Pick<PanelOffered, 'stock' | 'preferred'> {}

/** A fact as a design holds it: a number no inverter has, or a group with one in it, reads as not known. */
function held(fact: unknown): unknown {
  if (typeof fact === 'number')
    return fact >= WIRING_FACT_MIN && fact <= WIRING_FACT_MAX ? fact : null;
  if (typeof fact !== 'object' || fact === null) return fact ?? null;
  const group = Object.entries(fact).map(([name, value]) => [name, held(value)] as const);
  return group.some(([, value]) => value === null) ? null : Object.fromEntries(group);
}

/** A catalog item as an inverter to pick; `null` for any other kind, and for one nobody may buy any more. */
export function inverterOfferedOf(item: ResolvedCatalogItemWire): InverterOffered | null {
  const { spec, availability } = item;
  if (spec.kind !== 'inverter' || availability === 'discontinued') return null;
  const { warrantyYears: _warranty, ...sheet } = spec;
  return {
    key: item.id,
    item: item.id,
    brand: item.brand,
    model: item.model,
    // Every fact of the sheet by its own name, each held within what a design may keep.
    spec: held(sheet) as InverterFacts,
    filledIn: [],
    stock: availability === null || availability === 'available' ? null : availability,
    preferred: item.preferred,
  };
}
