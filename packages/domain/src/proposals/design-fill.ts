import { sameContent } from '../format/same-content';
import type { BasisPoints } from '../money/basis-points';
import type { MinorUnits } from '../money/minor-units';
import {
  type DesignBattery,
  designCostOf,
  isDesignPart,
  type KnownDesignPrice,
  type ProposalDesign,
  type ProposalExtra,
  statedBattery,
} from './design-facts';
import { type DesignPriceNow, designPriceNow } from './design-money';
import { systemMonthlyKwh, yearlyKwh } from './energy';
import type { BatteryFields, ComponentLine, ProposalFieldSet, SystemFields } from './field-set';

/**
 * A proposal filled from a design, and filled again when the design moved on. The design gives its size, its
 * parts, its months and its extras; what a person typed over any of the money, or of the months, stays theirs.
 */

export interface DesignFill {
  readonly design: ProposalDesign;
  readonly parts: readonly ComponentLine[];
  /** The market's rate for a battery sold with a system. */
  readonly batteryTaxRate: BasisPoints;
  readonly minorUnitDigits: number;
}

/** A proposal as it stands: its steps, and what it took from a design before. */
export interface Stands {
  readonly fields: ProposalFieldSet;
  readonly design: ProposalDesign | null;
}

type SaleOf = Pick<DesignFill, 'batteryTaxRate' | 'minorUnitDigits'>;

/** The price a design made, for this proposal: at the tax its step 3 has. */
export const knownPriceFor = (
  price: KnownDesignPrice,
  { system }: Pick<ProposalFieldSet, 'system'>,
  { batteryTaxRate, minorUnitDigits }: SaleOf,
): DesignPriceNow =>
  designPriceNow(price, {
    system: system.taxRate,
    battery: system.battery?.taxRate ?? batteryTaxRate,
    minorUnitDigits,
  });

const designPriceFor = (
  { price }: ProposalDesign,
  fields: Pick<ProposalFieldSet, 'system'>,
  sale: SaleOf,
): DesignPriceNow | null => (price.state === 'known' ? knownPriceFor(price, fields, sale) : null);

/** What the design makes it now, unless a person typed another one than the design had made it. */
function unlessTyped<Held>(held: Held | null, was: Held | null, now: Held | null): Held | null {
  return held === null || held === was ? now : held;
}

const sameBattery = (held: BatteryFields, of: DesignBattery): boolean =>
  held.capacityKwh === of.capacityKwh && held.chemistry === of.chemistry;

/**
 * Whether the battery that step 3 holds is a person's own, where the design states none: not one the design had
 * given it, and not beside one that is now in the price of the system.
 */
const ownBattery = (before: ProposalDesign | null, { battery }: ProposalDesign): boolean =>
  battery === 'in_system'
    ? before?.battery === 'in_system'
    : before === null || statedBattery(before) === null;

function batteryFilled(
  { fields, design: before }: Stands,
  { design, batteryTaxRate }: DesignFill,
  was: MinorUnits | null,
  now: MinorUnits | null,
): BatteryFields | null {
  const held = fields.system.battery;
  const stated = statedBattery(design);
  if (stated === null) return ownBattery(before, design) ? held : null;
  return {
    ...stated,
    taxRate: held?.taxRate ?? batteryTaxRate,
    // The words of a chemistry are of the battery they were typed for.
    chemistryCustom: held !== null && sameBattery(held, stated) ? held.chemistryCustom : null,
    costInclusive: unlessTyped(held?.costInclusive ?? null, was, now),
  };
}

function systemFilled(stands: Stands, fill: DesignFill): SystemFields {
  const { fields, design: before } = stands;
  const { system } = fields;
  const { design } = fill;
  const was = before && designPriceFor(before, fields, fill);
  const now = designPriceFor(design, fields, fill);
  // Of a design that was not wired yet the type was nobody's: what stands is what a new proposal starts with.
  const drawnType = before?.systemType ?? null;
  const typedType = drawnType !== null && system.systemType !== drawnType;
  return {
    ...system,
    capacityKw: design.capacityKw,
    systemType: typedType ? system.systemType : (design.systemType ?? system.systemType),
    battery: batteryFilled(stands, fill, was?.battery ?? null, now?.battery ?? null),
    priceInclusive: unlessTyped(system.priceInclusive, was?.system ?? null, now?.system ?? null),
    ourCost: unlessTyped(system.ourCost, before && designCostOf(before), designCostOf(design)),
  };
}

/**
 * The parts of the design first in each section it has any for. A brand picked beside a design's parts stays
 * beside them; one picked before there was a design gives its place to them.
 */
function partsFilled(
  { fields, design: before }: Stands,
  parts: readonly ComponentLine[],
): readonly ComponentLine[] {
  const drawn = new Set(parts.map(({ category }) => category));
  const picked = fields.components.filter(
    (line) => !isDesignPart(line) && (before !== null || !drawn.has(line.category)),
  );
  return [...parts, ...picked];
}

export function filledFromDesign(stands: Stands, fill: DesignFill): ProposalFieldSet {
  return {
    ...stands.fields,
    system: systemFilled(stands, fill),
    components: partsFilled(stands, fill.parts),
  };
}

/** What a design gives a proposal, as a person compares it before they take it. */
export interface DesignTaken {
  readonly capacityKw: number | null;
  readonly systemType: SystemFields['systemType'];
  readonly panels: readonly PartTaken[];
  readonly inverters: readonly PartTaken[];
  readonly batteryKwh: number | null;
  readonly yearlyKwh: number | null;
  /** How much less the panels make each year; `null` where the savings count none. */
  readonly yearlyFall: BasisPoints | null;
  readonly extras: readonly ProposalExtra[];
  /** With the tax of the sale, as step 3 has them. */
  readonly price: MinorUnits | null;
  readonly batteryPrice: MinorUnits | null;
}
export type PartTaken = Pick<ComponentLine, 'brand' | 'count'>;

const partsTaken = (
  { components }: ProposalFieldSet,
  of: ComponentLine['category'],
): readonly PartTaken[] =>
  components
    .filter(({ category }) => category === of)
    .map(({ brand, count }) => ({ brand, count }));

export function designTaken({ fields, design }: Stands): DesignTaken {
  const { system, performance } = fields;
  const months = systemMonthlyKwh(performance, system.capacityKw, design);
  return {
    capacityKw: system.capacityKw,
    systemType: system.systemType,
    panels: partsTaken(fields, 'panel'),
    inverters: partsTaken(fields, 'inverter'),
    batteryKwh: system.battery?.capacityKwh ?? null,
    yearlyKwh: months && Math.round(yearlyKwh(months)),
    yearlyFall: design?.yearlyFall ?? null,
    extras: design?.extras ?? [],
    price: system.priceInclusive,
    batteryPrice: system.battery?.costInclusive ?? null,
  };
}

/**
 * Whether anything that stands gives way: what was empty is filled, and nobody is asked. Two that come are asked
 * for all the same: a battery, where a person may have taken it off or its price adds to one that stands, and a
 * yearly fall, where the savings stand on a year that had none.
 */
export function replacesAnything(
  was: ProposalDesign | null,
  before: DesignTaken,
  after: DesignTaken,
): boolean {
  const comes = before.batteryKwh === null && after.batteryKwh !== null;
  if (comes && (was !== null || before.price !== null)) return true;
  if (before.yearlyFall === null && after.yearlyFall !== null && before.yearlyKwh !== null)
    return true;
  return (Object.keys(after) as (keyof DesignTaken)[]).some((key) => {
    const held = before[key];
    const stood = held !== null && !(Array.isArray(held) && held.length === 0);
    return stood && !sameContent(held, after[key]);
  });
}

/** What a person typed that the design's own does not take the place of. */
export interface TypedStays {
  readonly price: boolean;
  readonly batteryPrice: boolean;
  readonly months: boolean;
}

export function typedStays(stands: Stands, fill: DesignFill): TypedStays {
  const now = designPriceFor(fill.design, stands.fields, fill);
  const { priceInclusive, battery } = systemFilled(stands, fill);
  const typed = (filled: MinorUnits | null, made: MinorUnits | null) =>
    filled !== null && filled !== made;
  return {
    price: typed(priceInclusive, now?.system ?? null),
    batteryPrice:
      statedBattery(fill.design) !== null &&
      typed(battery?.costInclusive ?? null, now?.battery ?? null),
    months: stands.fields.performance.editedMonthlyKwh !== null,
  };
}
