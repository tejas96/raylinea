import type { BomGroupName, BomName, BomUnit } from './bom';
import type { Stored } from './roof-parts';
import type { SteelSize } from './steel-frame';
import type { CableMetal } from './wiring-cable-size';

/**
 * What a person changed of a BOM, as the design holds it: a change on a line that the count made, and items
 * of their own. The count itself is never stored, so a line keeps its change while the design under it moves.
 * It holds no money: every reader of a design may read it.
 */

/** The most a design holds of each, and how long a word of a person may be. */
export const BOM_CHANGES_MAX = 300;
export const BOM_OWN_MAX = 200;
export const BOM_KEY_MAX = 500;
export const BOM_NAME_MAX = 120;
export const BOM_MAKE_MAX = 60;
export const BOM_UNIT_MAX = 20;
export const BOM_TEXT_MAX = 300;
/** The most of one line: more is a typing error. */
export const BOM_ORDER_MAX = 10_000_000;
/** The heaviest bar, in kilos, and the most that one roll or box holds. */
export const BOM_BAR_KG_MAX = 10_000;
export const BOM_HOLDS_MAX = 100_000;

/** What a line may be ordered in beside its own unit; a person may type another word. */
export const BOM_PACKS = ['roll', 'box', 'bundle'] as const;
export type BomPack = (typeof BOM_PACKS)[number];

/** What an own item is counted in; a person may type another word. */
export const BOM_OWN_UNITS = [
  'nos',
  'sets',
  'pairs',
  'm',
  'm2',
  'm3',
  'kg',
  'bags',
  'litres',
  'rolls',
  'bars',
  'trips',
  'days',
  'lot',
  'job',
] as const;
export type BomOwnUnit = (typeof BOM_OWN_UNITS)[number];

interface OptionFacts {
  readonly group: BomGroupName;
  readonly unit: BomOwnUnit;
}

/** The items a job may need and a drawing cannot say, each under its own group. */
export const BOM_OPTIONS = {
  cleaning_kit: { group: 'panels', unit: 'sets' },
  spare_panel: { group: 'panels', unit: 'nos' },
  inverter_mount: { group: 'inverters', unit: 'sets' },
  inverter_shed: { group: 'inverters', unit: 'nos' },
  walkway: { group: 'mms', unit: 'm' },
  lifeline: { group: 'mms', unit: 'm' },
  dc_tray: { group: 'dc', unit: 'm' },
  ac_tray: { group: 'ac', unit: 'm' },
  fire_kit: { group: 'protection', unit: 'sets' },
  waterproofing: { group: 'civil', unit: 'm2' },
  parapet_grouting: { group: 'civil', unit: 'm' },
  scaffolding: { group: 'civil', unit: 'lot' },
  crane: { group: 'civil', unit: 'days' },
  civil_work: { group: 'civil', unit: 'lot' },
  weather_station: { group: 'monitoring', unit: 'nos' },
  scada: { group: 'monitoring', unit: 'nos' },
  spares_kit: { group: 'consumables', unit: 'sets' },
  anti_theft_bolts: { group: 'consumables', unit: 'nos' },
  transport: { group: 'services', unit: 'trips' },
  discom_charges: { group: 'services', unit: 'job' },
  more_load: { group: 'services', unit: 'job' },
  inspector: { group: 'services', unit: 'job' },
  structural_engineer: { group: 'services', unit: 'job' },
  insurance: { group: 'services', unit: 'job' },
  o_and_m: { group: 'services', unit: 'job' },
  water_point: { group: 'services', unit: 'nos' },
} as const satisfies Readonly<Record<string, OptionFacts>>;
export type BomOption = keyof typeof BOM_OPTIONS;

/** A line's name as stored: a later release may name a part this one does not know. */
export type StoredBomName =
  | Extract<BomName, { readonly of: 'model' }>
  | {
      readonly of: Stored<Exclude<BomName['of'], 'model'>>;
      readonly part: Stored<Extract<BomName, { readonly part: string }>['part']>;
      readonly size?: string;
      readonly cores?: 2 | 4;
    };

/** The line a change stands on, as it was when its order was last changed or accepted. */
export interface BomSeen {
  readonly group: Stored<BomGroupName>;
  /** The part, whatever its size: `dc/dc_red`. */
  readonly part: string;
  readonly name: StoredBomName;
  readonly unit: Stored<BomUnit>;
  /** What the design needed with the wastage, the person's own where they typed one. */
  readonly order: number;
  /** It was the one line of its part: another size of it is then the same line. */
  readonly only?: true;
}

/** A size of cable, with the metal the market sells it in. */
export interface CableSizeAsked {
  readonly mm2: number;
  readonly metal: CableMetal;
}

/** Bought in this size, whatever the drawings show. */
export type BomSize = CableSizeAsked | { readonly section: SteelSize };

/** What a person said in words of a line, or of an item of their own. */
export interface BomWords {
  readonly name?: string;
  readonly spec?: string;
  readonly make?: string;
  readonly note?: string;
  /** Its tick is off: in the list, and not in the order. */
  readonly off?: true;
}

export interface BomChange extends BomWords {
  /** The line's own key (`BomLine`). */
  readonly key: string;
  readonly seen: BomSeen;
  /** More than the design needs, or fewer (under 0), in the line's own unit. */
  readonly extra?: number;
  /** `n` typed while the design needed `of`: a share, so it grows with the design. */
  readonly wastage?: { readonly n: number; readonly of: number };
  readonly size?: BomSize;
  /** A steel bar bought in aluminium. */
  readonly metal?: 'aluminium';
  /** The weight of one bar as a person gave it. */
  readonly kgEach?: number;
  /** Ordered in this: one of `BOM_PACKS` or a typed word, and how much of the line's own unit one holds. */
  readonly unit?: { readonly name: string; readonly holds: number };
  /** The group a person moved it to. */
  readonly group?: Stored<BomGroupName>;
}

/** An item that no step counts. */
export interface BomOwn extends BomWords {
  readonly id: string;
  readonly group: Stored<BomGroupName>;
  /** One of our list: its name comes from there until a person types one. */
  readonly option?: Stored<BomOption>;
  /** The name the design gave it: a line that a person kept after the design dropped it, or a spare panel. */
  readonly named?: StoredBomName;
  /** The part it was in the design's count, of a line a person kept: its tax goes by that. */
  readonly part?: string;
  /** To two decimals. */
  readonly order: number;
  /** One of `BOM_OWN_UNITS`, or a typed word. */
  readonly unit: string;
  /** The customer reads its name in the proposal, while it is in the order. */
  readonly told?: true;
}

export interface BomHand {
  readonly changes?: readonly BomChange[];
  readonly own?: readonly BomOwn[];
}

/** What a person does to one line of the BOM (`bom-acts.ts`). */
export type BomAct =
  /** The order as the screen counts it: in rolls where it is ordered in rolls. */
  | { readonly do: 'order'; readonly to: number }
  | { readonly do: 'wastage'; readonly to: number }
  | { readonly do: 'size'; readonly to: BomSize }
  | { readonly do: 'metal'; readonly to: 'steel' | 'aluminium' }
  | { readonly do: 'kg'; readonly to: number }
  /** What a line of the design is ordered in; `null`: the design's unit. */
  | { readonly do: 'unit'; readonly to: NonNullable<BomChange['unit']> | null }
  /** What an own item is counted in. */
  | { readonly do: 'own_unit'; readonly to: string }
  /** An empty word gives the design's back. */
  | { readonly do: 'words'; readonly to: Pick<BomWords, 'name' | 'spec' | 'make' | 'note'> }
  | { readonly do: 'group'; readonly to: BomGroupName }
  | { readonly do: 'off'; readonly to: boolean }
  /** Whether the customer reads of an own item. */
  | { readonly do: 'told'; readonly to: boolean }
  /** Back to what the design needs. */
  | { readonly do: 'use' }
  /** The design moved: the order stays what it was. A line the design dropped becomes an own item. */
  | { readonly do: 'keep' }
  /** The design moved: what stands there now is right. */
  | { readonly do: 'accept' }
  /** An own item goes; a line of the design stays in the list with its tick off. */
  | { readonly do: 'remove' };
