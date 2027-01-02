import type { DocumentBasis } from '../format/disclosure';
import { MONTHS_PER_YEAR } from '../format/month';
import { STATED_FIGURE_TIER } from '../format/qualified';
import type { BasisPoints } from '../money/basis-points';
import type { MinorUnits } from '../money/minor-units';
import type { BatteryChemistry } from '../studio/device-sheets';
import type { BomOption, StoredBomName } from '../studio/hand-bom';
import type { Stored } from '../studio/roof-parts';
import type { DesignLosses } from '../studio/year-loss';
import type { PrintedLosses } from './design-losses';
import type { ComponentLine, MonthlyFigures, ProposalFieldSet } from './field-set';
import type { PrintedHouse, PrintedHouse3d, PrintedSun } from './house-pictures';
import type { SystemType } from './system-type';

/**
 * What a proposal took from a design: the facts of one version of it. They stand beside the eleven steps and
 * not among them: an app that saves a step sends it whole, and one of before designs would drop them.
 */
export interface ProposalDesign {
  readonly designId: string;
  /** The N of "Design N", as it was. */
  readonly ordinal: number;
  /** The version of the design, by its own number. */
  readonly version: number;
  readonly capacityKw: number;
  readonly panels: number;
  /** What the whole of it makes, January first, its losses and its shade taken; `null` where the design knew no months. */
  readonly monthlyKwh: MonthlyFigures | null;
  /** How much less it makes each year than in the year before; `null` where its year is not known, or an app of before counted it. */
  readonly yearlyFall: BasisPoints | null;
  /** How its year came to be; `null` where the year before its losses is not known, or an app of before counted it. */
  readonly losses: DesignLosses | null;
  /** `null` until it is wired: nothing else says how it meets the grid. */
  readonly systemType: SystemType | null;
  /** `null`: it has none. */
  readonly battery: DesignBattery | BatteryApart | null;
  /** What a person ticked for the customer to read. */
  readonly extras: readonly ProposalExtra[];
  readonly price: DesignPrice;
}

/**
 * A battery of the design that step 3 does not state. `in_system`: of a size no proposal states, so it is a part of
 * the system, and of its price. `not_sold`: its tick is off in the BOM, so the customer has it from somebody else.
 */
export type BatteryApart = 'in_system' | 'not_sold';

export const hasBatteryApart = (design: Pick<ProposalDesign, 'battery'> | null): boolean =>
  typeof design?.battery === 'string';

export interface DesignBattery {
  readonly capacityKwh: number;
  readonly chemistry: BatteryChemistry;
}

/** The battery of a design as step 3 states it; `null` where there is none to state. */
export const statedBattery = ({
  battery,
}: Pick<ProposalDesign, 'battery'>): DesignBattery | null =>
  typeof battery === 'string' ? null : battery;

/** An item of a person's own on the BOM: by the name they typed, or by the one our list or the design gave it. */
export type ProposalExtra =
  | { readonly of: 'typed'; readonly name: string }
  | { readonly of: 'option'; readonly option: Stored<BomOption> }
  | { readonly of: 'named'; readonly name: StoredBomName };

/** Why a design has no price: a sum with a part of it unknown would be too low, and one past what an amount can be is none. */
export const DESIGN_PRICE_WAITS = ['rates_missing', 'unfinished', 'too_large'] as const;
export type DesignPriceWait = (typeof DESIGN_PRICE_WAITS)[number];

/** What the BOM and the company's margin make the price, before the tax of the sale. */
export type DesignPrice =
  | {
      readonly state: 'known';
      /**
       * Whether the company had a tax registration when this was worked out: the tax it paid is in the price of
       * one that had none, and the sale then has none on it, though the company registers the day after.
       */
      readonly taxRegistered: boolean;
      readonly system: MinorUnits;
      /** `null`: it states no battery. */
      readonly battery: MinorUnits | null;
      /** What its BOM costs the company to buy: for who may see cost, and for the margin. */
      readonly cost: MinorUnits;
    }
  /** So many lines of the BOM have no rate, or none of their tax where the company pays that for good. */
  | { readonly state: 'rates_missing'; readonly lines: number }
  /** `unfinished`: it has no inverter or no steel yet, or some of it that no line counts. */
  | { readonly state: Exclude<DesignPriceWait, 'rates_missing'> };

export type KnownDesignPrice = Extract<DesignPrice, { state: 'known' }>;
export type WaitingDesignPrice = Exclude<DesignPrice, KnownDesignPrice>;

/** What a document prints of the design behind it. */
export interface PrintedDesign {
  /** Which design it is; `null`: the document was made before its design was kept with it. */
  readonly designId: string | null;
  /** The version of the design its figures are of. */
  readonly version: number;
  /** *Also for you*: the names, in the document's language. */
  readonly extras: readonly string[];
  /** `null`: none were taken. */
  readonly house: PrintedHouse | null;
  /** `null`: none was worked out, and its page does not print. */
  readonly sun: PrintedSun | null;
  /** `null`: none was made, and the customer has pictures alone. */
  readonly house3d: PrintedHouse3d | null;
}

/** What a document says of its basis: a design's figures are modelled on it, though nobody measured its roof. */
export const proposalBasisOf = (design: PrintedDesign | null): DocumentBasis => ({
  designed: design !== null,
  roofTier: null,
});

/** The tier of a part the design counts; every other line a person picked. */
export const DESIGN_PART_TIER = 'derived' as const;
export const isDesignPart = ({ tier }: Pick<ComponentLine, 'tier'>): boolean =>
  tier === DESIGN_PART_TIER;

/** The parts for a proposal with no design: the same ones, as a person's own pick. */
export const partsWithoutDesign = (lines: readonly ComponentLine[]): readonly ComponentLine[] =>
  lines.map((line) => (isDesignPart(line) ? { ...line, tier: STATED_FIGURE_TIER } : line));

/** What the BOM of a design costs the company to buy; `null` with no price. */
export const designCostOf = ({ price }: Pick<ProposalDesign, 'price'>): MinorUnits | null =>
  price.state === 'known' ? price.cost : null;

export type DesignMonths = Pick<ProposalDesign, 'capacityKw' | 'monthlyKwh'>;
/** What the steps and the checks of a proposal read of the design behind it. */
export type DesignBehind = DesignMonths & Pick<ProposalDesign, 'battery'>;

/**
 * The design's own months, while the proposal is of that design's size: at another size they are of something
 * else, and the place's yield counts again.
 */
export function designMonthsAt(
  design: DesignMonths | null,
  capacityKw: number | null,
): MonthlyFigures | null {
  if (design === null || design.monthlyKwh?.length !== MONTHS_PER_YEAR) return null;
  return design.capacityKw === capacityKw ? design.monthlyKwh : null;
}

/** The months a document states, where they are its design's own: at its size, and nobody typed over them. */
export const designMonthsStated = (
  { performance, system }: Pick<ProposalFieldSet, 'performance' | 'system'>,
  design: DesignMonths | null,
): MonthlyFigures | null =>
  performance.editedMonthlyKwh === null ? designMonthsAt(design, system.capacityKw) : null;

/** Where the sun's energy goes, for a document that states its design's months (`designMonthsStated`). */
export function designLossesPrinted(
  design: Pick<ProposalDesign, 'losses' | 'panels'> | null,
): PrintedLosses | null {
  if (design === null || design.losses === null) return null;
  const { fromSun, ...list } = design.losses;
  return { ...list, sunOnPanels: fromSun ? design.panels : null };
}
