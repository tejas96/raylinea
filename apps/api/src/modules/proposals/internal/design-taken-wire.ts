import type { DesignPriceWaitWire, DesignTakenWire, StandsOnDesign } from '@raylinea/contracts';
import {
  basisPoints,
  basisPointsToPercent,
  hasBatteryApart,
  type MarketPack,
  type MinorUnits,
  type ProposalDesign,
  type ProposalExtra,
  type ProposalFieldSet,
  type WaitingDesignPrice,
} from '@raylinea/domain';
import {
  type DesignFill,
  type DesignTaken,
  knownPriceFor,
  minorUnitsToDecimal,
} from '@raylinea/domain/server';
import { extraNamed } from '@raylinea/domain/studio-kernel';
import type { ProposalDesignWords } from '@raylinea/i18n';

type Sale = Pick<DesignFill, 'batteryTaxRate' | 'minorUnitDigits'>;

/** How the market sells: what turns a design's price into the one step 3 holds. */
export function saleOf({ pack }: { readonly pack: MarketPack }): Sale {
  return {
    batteryTaxRate: pack.tax.systemSupplyRates?.battery ?? basisPoints(0),
    minorUnitDigits: pack.formats.minorUnitDigits,
  };
}

const textAt =
  (digits: number) =>
  (amount: MinorUnits | null): string | null =>
    amount === null ? null : minorUnitsToDecimal(amount, digits);

const waitWire = (price: WaitingDesignPrice): DesignPriceWaitWire => ({
  why: price.state,
  lines: price.state === 'rates_missing' ? price.lines : null,
});

/** Why a design gives its proposal no price; `null` where it gives one. */
export const priceWaitsOf = ({
  price,
}: Pick<ProposalDesign, 'price'>): DesignPriceWaitWire | null =>
  price.state === 'known' ? null : waitWire(price);

/** *Also for you*, by the names the customer reads. */
export const extrasSaid = (
  extras: readonly ProposalExtra[],
  words: ProposalDesignWords,
): string[] => extras.map((extra) => words.extra(extraNamed(extra)));

/** What a proposal says of a design, on the wire: amounts as decimals, extras by the names the customer reads. */
export function takenWire(
  { yearlyFall, ...taken }: DesignTaken,
  words: ProposalDesignWords,
  digits: number,
): DesignTakenWire {
  const text = textAt(digits);
  return {
    ...taken,
    panels: taken.panels.map((part) => ({ ...part })),
    inverters: taken.inverters.map((part) => ({ ...part })),
    yearlyFallPercent: yearlyFall === null ? null : Number(basisPointsToPercent(yearlyFall)),
    extras: extrasSaid(taken.extras, words),
    price: text(taken.price),
    batteryPrice: text(taken.batteryPrice),
  };
}

function priceWire(
  { price }: Pick<ProposalDesign, 'price'>,
  fields: Pick<ProposalFieldSet, 'system'>,
  sale: Sale,
): StandsOnDesign['price'] {
  if (price.state !== 'known') return { state: 'waits', ...waitWire(price) };
  const { system, battery } = knownPriceFor(price, fields, sale);
  const digits = sale.minorUnitDigits;
  return {
    state: 'known',
    system: minorUnitsToDecimal(system, digits),
    battery: textAt(digits)(battery),
  };
}

/** The design a proposal stands on, for the company's own people: never what it costs. */
export function standsOnWire(
  design: ProposalDesign,
  fields: Pick<ProposalFieldSet, 'system'>,
  { sale, changed }: { readonly sale: Sale; readonly changed: boolean },
): StandsOnDesign {
  const { designId, ordinal, version, capacityKw, panels, monthlyKwh } = design;
  return {
    ...{ id: designId, ordinal, version, changed, capacityKw, panels },
    monthlyKwh: monthlyKwh && [...monthlyKwh],
    batteryApart: hasBatteryApart(design),
    price: priceWire(design, fields, sale),
  };
}
