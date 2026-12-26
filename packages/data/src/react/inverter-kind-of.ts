import type { ResolvedCatalogItemWire } from '@raylinea/contracts';
import {
  type BatteryFacts,
  type CatalogBattery,
  type CatalogInverter,
  type CatalogOptimiser,
  type InverterModel,
  type OptimiserFacts,
  sheetFilled,
  WIRING_FACT_MAX,
  WIRING_FACT_MIN,
} from '@raylinea/domain';
import type { PanelOffered } from './panel-kind-of';

/**
 * An inverter of the company's catalog as the studio keeps it, as `panel-kind-of.ts` reads a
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

/** What a design keeps of an item, whatever its kind. */
const namedOf = ({ id, brand, model }: ResolvedCatalogItemWire) => ({
  ...{ key: id, item: id, brand, model },
});

/** Its sheet, but for the years it is warranted, each fact held within what a design may keep. */
function sheetOf({ spec }: ResolvedCatalogItemWire): unknown {
  const { warrantyYears: _warranty, ...sheet } = spec;
  return held(sheet);
}

/** A battery of the catalog; `null` for any other kind, and for one nobody may buy any more. */
export const batteryOfferedOf = (item: ResolvedCatalogItemWire): CatalogBattery | null =>
  item.spec.kind !== 'battery' || item.availability === 'discontinued'
    ? null
    : { ...namedOf(item), spec: sheetOf(item) as BatteryFacts };

/** A part under a panel; `null` for any other kind, and for one nobody may buy any more. */
export const optimiserOfferedOf = (item: ResolvedCatalogItemWire): CatalogOptimiser | null =>
  item.spec.kind !== 'optimiser' || item.availability === 'discontinued'
    ? null
    : { ...namedOf(item), spec: sheetOf(item) as OptimiserFacts };

/** An inverter to pick, a small one too; `null` for any other kind, and for one nobody may buy any more. */
export function inverterOfferedOf(item: ResolvedCatalogItemWire): InverterOffered | null {
  const { spec, availability } = item;
  if (spec.kind !== 'inverter' && spec.kind !== 'micro_inverter') return null;
  if (availability === 'discontinued') return null;
  return {
    ...namedOf(item),
    // Every fact of the sheet by its own name.
    spec: sheetOf(item) as InverterOffered['spec'],
    filledIn: [],
    stock: availability === null || availability === 'available' ? null : availability,
    preferred: item.preferred,
  };
}

/** The inverters to pick as this design knows them: one that stands has the numbers a person typed for it here. */
export const inverterFilledIn = (
  offered: readonly InverterOffered[],
  standing: readonly InverterModel[],
): readonly InverterOffered[] =>
  offered.map((each) => {
    const mine = standing.find(({ item, filledIn }) => item === each.item && filledIn.length > 0);
    if (mine === undefined) return each;
    return { ...each, spec: sheetFilled(each.spec, mine), filledIn: mine.filledIn };
  });
