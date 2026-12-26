import type { SteelCoat, SteelSection } from '../format/steel-facts';
import type { LeakGuard, SurgeAsked } from './device-sheets';
import type { SteelPartName } from './steel-parts';
import type { WalkPartName } from './steel-walks-count';
import type { StudioStep } from './steps';
import type { BreakerKind, CableMetal } from './wiring-cable-size';

/**
 * The bill of materials (BOM) of a design: everything to buy for it, in ten groups, with what is bought
 * more than the drawing needs. The kernel counts it (`bom-count.ts`) from what the steps before worked out;
 * only what a person changed of it is saved (`BomHand`), and it holds no money.
 */

export const BOM_GROUPS = [
  'panels',
  'inverters',
  'mms',
  'dc',
  'ac',
  'protection',
  'civil',
  'monitoring',
  'consumables',
  'services',
] as const;
export type BomGroupName = (typeof BOM_GROUPS)[number];

/** What a line is counted in. */
export type BomUnit = 'nos' | 'm' | 'bars' | 'sets' | 'pairs' | 'bags' | 'lot' | 'job';

/**
 * The parts no other step has a name for; the steel's and the walkways' keep the names they have there.
 * These are named with their size.
 */
export const BOM_SIZED_PARTS = [
  'bar',
  'bar_long',
  'dc_red',
  'dc_black',
  'dc_lug',
  'conduit',
  'saddle',
  'combiner_red',
  'combiner_black',
  'battery_red',
  'battery_black',
  'battery_fuse',
  'ac_lug',
  'earthing_cable',
  'earthing_lug',
  'gi_strip',
  'strip_conduit',
] as const;
export type BomSizedPart = (typeof BOM_SIZED_PARTS)[number];

/** And these by themselves. */
export const BOM_PLAIN_PARTS = [
  'safety_rail',
  'lifeline',
  'mc4',
  'dcdb',
  'dc_spd',
  'dc_isolator',
  'dc_gland',
  'tray',
  'combiner',
  'acdb',
  'main_acdb',
  'ac_spd',
  'ac_isolator',
  'lock_isolator',
  'generation_meter',
  'changeover',
  'export_device',
  'net_meter',
  'ac_gland',
  'earthing_kit',
  'jumper',
  'arrestor',
  'test_link',
  'labels',
  'danger_plate',
  'bonding_grout',
  'plate_grout',
  'data_logger',
  'small_things',
  'installation',
] as const;
export type BomPlainPart = (typeof BOM_PLAIN_PARTS)[number];
export type BomPartName = BomSizedPart | BomPlainPart | 'ac_cable';

/** What a line is called. */
export type BomName =
  /** As its maker writes it. */
  | { readonly of: 'model'; readonly name: string }
  | { readonly of: 'steel'; readonly part: SteelPartName }
  | { readonly of: 'walkway'; readonly part: WalkPartName }
  | { readonly of: 'part'; readonly part: BomPlainPart }
  /** `size`: as the trade writes it, never translated. */
  | { readonly of: 'part'; readonly part: BomSizedPart; readonly size: string }
  | {
      readonly of: 'part';
      readonly part: 'ac_cable';
      readonly size: string;
      readonly cores: 2 | 4;
    };

/** Breakers of one size in a box. */
export interface BomBreaker {
  readonly count: number;
  readonly kind: BreakerKind;
  readonly amps: number;
  readonly poles: 2 | 4;
}

/** The facts under a line's name; `null` for one that is not known. */
export type BomSpec =
  /** Never translated: `150 × 150 × 5`. */
  | { readonly kind: 'size'; readonly size: string }
  | { readonly kind: 'maker'; readonly brand: string }
  | {
      readonly kind: 'panel';
      readonly watt: number | null;
      readonly bifacial: boolean;
      readonly lengthMm: number | null;
      readonly widthMm: number | null;
      readonly vocV: number | null;
      readonly iscA: number | null;
    }
  | {
      readonly kind: 'inverter';
      readonly acKw: number | null;
      readonly phases: 1 | 3 | null;
      readonly mppts: number | null;
      readonly ip: number | null;
      readonly maxAcA: number | null;
    }
  | { readonly kind: 'small'; readonly acW: number | null; readonly panels: number }
  | { readonly kind: 'optimiser'; readonly inputW: number | null; readonly panels: number }
  | { readonly kind: 'battery'; readonly kwh: number | null; readonly kw: number | null }
  /** `uses`: the parts cut from it; `kg`: of all its bars. */
  | {
      readonly kind: 'bar';
      readonly section: SteelSection;
      readonly uses: readonly SteelPartName[];
      readonly coat: SteelCoat | null;
      readonly barM: number;
      readonly kg: number;
    }
  | { readonly kind: 'cable'; readonly metal: CableMetal; readonly xlpe: boolean }
  | {
      readonly kind: 'dcdb';
      /** `null`: the inverter's datasheet names no input. */
      readonly isolators: number | null;
      readonly surge: SurgeAsked;
      readonly fuseA: number | null;
    }
  | {
      readonly kind: 'combiner';
      readonly strings: number;
      readonly surge: SurgeAsked;
      readonly switchA: number | null;
    }
  | {
      readonly kind: 'acdb';
      readonly breakers: readonly BomBreaker[];
      /** The one its power leaves by. */
      readonly out: BomBreaker | null;
      /** For an inverter with no such protection inside; `null`: the market asks for none. */
      readonly leak: LeakGuard | null;
      readonly surge: SurgeAsked;
    }
  | { readonly kind: 'switch'; readonly amps: number | null; readonly poles: 2 | 4 }
  /** An SPD by itself, at the end of a cable where no box holds one. */
  | {
      readonly kind: 'surge';
      readonly surge: SurgeAsked;
      readonly at: 'panels' | 'inverter' | 'meter';
    }
  | { readonly kind: 'bag'; readonly kg: number }
  /** Every weight block of a maker's table is asked against the wind by an engineer. */
  | { readonly kind: 'weight'; readonly kgEach: number };

/** What is bought more: a share of it, and at least so many. */
export interface Spare {
  readonly share: number;
  readonly least: number;
}

export interface BomLine {
  /** What it is, by every fact that makes it another thing to buy: the same from count to count. */
  readonly key: string;
  /** Its part, whatever its size: `dc/dc_red`. */
  readonly part: string;
  readonly name: BomName;
  /** The maker, where the design names one. */
  readonly make: string | null;
  /** The catalog item it is, by its id; `null` for what comes from no catalog, or was typed in the design. */
  readonly item: string | null;
  readonly spec: BomSpec | null;
  /** What the drawing needs before it is rounded up, and what is bought more of that. */
  readonly amount: number;
  readonly spare: Spare;
  /** What the drawing needs. */
  readonly qty: number;
  /** Bought more: what is cut off, dropped or lost. */
  readonly wastage: number;
  /** What the design asks for: the two together. */
  readonly order: number;
  readonly unit: BomUnit;
}

/** The steps whose work a BOM counts, and that may be left out of it. */
export const COUNTED_STEPS = ['structure', 'wiring'] as const satisfies readonly StudioStep[];
export type CountedStep = (typeof COUNTED_STEPS)[number];

/** What the design has and no line counts, and the step it is made right in. */
export const BOM_LEFT_STEP = {
  no_steel: 'structure',
  by_engineer: 'structure',
  no_weight: 'structure',
  no_fixing: 'structure',
  rain_sheet: 'structure',
  no_sea: 'structure',
  no_size: 'wiring',
  no_way: 'wiring',
  no_earth: 'wiring',
  no_breaker: 'wiring',
  in_room: 'wiring',
} as const satisfies Readonly<Record<string, CountedStep>>;
export type BomLeftKind = keyof typeof BOM_LEFT_STEP;

export interface BomLeft {
  readonly kind: BomLeftKind;
  readonly count: number;
}

export interface BomGroup {
  readonly group: BomGroupName;
  readonly lines: readonly BomLine[];
}

export interface Bom {
  /** Only the groups that have a line. */
  readonly groups: readonly BomGroup[];
  readonly items: number;
  readonly left: readonly BomLeft[];
}
