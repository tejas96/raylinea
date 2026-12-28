import type { ComponentLineWire, ProposalDetail, ProposalFieldSetWire } from '@raylinea/contracts';
import {
  type ComponentCategory,
  type DesignPartShown,
  designMonthsAt,
  isDesignPart,
  minorUnitsOfDecimal,
  yearlyKwh,
} from '@raylinea/domain';
import type { StepContext } from './proposal-builder-context';
import type { DesignCardModel, DesignPriceModel } from './proposal-design-model';

type Fields = Pick<ProposalFieldSetWire, 'system'>;

/** The months of the proposal are the design's: they know its losses and its shade. */
export const designCounts = (
  { design }: Pick<ProposalDetail, 'design'>,
  { system }: Fields,
): boolean => designMonthsAt(design ?? null, system.capacityKw) !== null;

function sizeOf(line: ComponentLineWire): number | null {
  switch (line.category) {
    case 'panel':
      return line.wattPeak;
    case 'inverter':
      return line.capacityKw;
    case 'battery':
      return line.capacityKwh;
    default:
      return null;
  }
}

const partsOf = (
  lines: readonly ComponentLineWire[],
  of: ComponentCategory,
): readonly DesignPartShown[] =>
  lines
    .filter((line) => line.category === of && isDesignPart(line))
    .map((line) => ({ brand: line.brand, count: line.count, size: sizeOf(line) }));

/**
 * The design the proposal stands on, for step 3's card; `null` for none. `use`: puts a price of the BOM in the
 * place of the one that stands.
 */
export function designCardOf(
  { detail, fields, formats, acts, house }: StepContext,
  use: { readonly price: (text: string) => void; readonly battery: (text: string) => void },
): DesignCardModel | null {
  const design = detail.design ?? null;
  if (design === null) return null;
  const { system, components } = fields;
  const { version, changed, capacityKw, monthlyKwh, price } = design;
  const beside = (
    stands: string | null,
    of: 'system' | 'battery',
    take: (text: string) => void,
  ): DesignPriceModel | null => {
    if (price.state === 'waits') return stands === null ? { kind: 'waits', waits: price } : null;
    const made = price[of];
    if (made === null) return null;
    if (stands !== null && Number(stands) === Number(made)) return { kind: 'same' };
    const amount = minorUnitsOfDecimal(made, formats.minorUnitDigits);
    return { kind: 'other', amount, onUse: () => take(made) };
  };
  const batteries = partsOf(components, 'battery');
  return {
    ...{ version, changed, capacityKw, standsKw: system.capacityKw },
    house: house && { url: house.whole, googleMap: house.googleMap },
    panels: partsOf(components, 'panel'),
    inverters: partsOf(components, 'inverter'),
    batteries,
    yearlyKwh: monthlyKwh && Math.round(yearlyKwh(monthlyKwh)),
    extras: detail.document.fromDesign?.extras ?? [],
    price: beside(system.priceInclusive, 'system', use.price),
    batteryPrice:
      system.battery === null || batteries.length === 0
        ? null
        : beside(system.battery.costInclusive, 'battery', use.battery),
    onOpen: () => acts.openDesign(design.id),
  };
}
