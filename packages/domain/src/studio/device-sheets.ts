/**
 * What the datasheet of each device the wiring uses says: an inverter, a battery, a small
 * inverter and an optimiser. The host's catalog holds its items in these shapes, and the studio copies
 * one in (`CopiedFacts`), so the studio reads no catalog. A fact added later is optional, or every stored
 * item stops parsing; one that is missing reads as "not known", never as zero.
 */

/** `custom` carries the person's own words beside it: a chemistry no member names. */
export const BATTERY_CHEMISTRIES = ['lfp', 'nmc', 'lead_acid', 'custom'] as const;
export type BatteryChemistry = (typeof BATTERY_CHEMISTRIES)[number];

/**
 * A string inverter, one with a battery port, one big box that DC combiners feed, or one that runs a site
 * with no grid.
 */
export const INVERTER_SORTS = ['string', 'hybrid', 'central', 'off_grid'] as const;
export type InverterSort = (typeof INVERTER_SORTS)[number];

/** The surge part inside a box: type 1+2 also takes a part of a lightning strike. */
export const SURGE_TYPES = ['type_1_2', 'type_2', 'type_3', 'none'] as const;
export type SurgeType = (typeof SURGE_TYPES)[number];
/** What opens on a leak to earth: an RCCB, or past the largest of those a relay that an engineer sets. */
export const LEAK_GUARDS = ['rccb', 'relay'] as const;
export type LeakGuard = (typeof LEAK_GUARDS)[number];

/** The type of SPD that a design asks for: an LA on a roof brings the strike itself down beside the cables. */
export type SurgeAsked = Extract<SurgeType, 'type_1_2' | 'type_2'>;

/** Where a battery joins: on a hybrid's port, or on the house's AC side with its own inverter. */
export const BATTERY_SIDES = ['dc', 'ac'] as const;
export type BatterySide = (typeof BATTERY_SIDES)[number];

/** The switch that cuts the house off from the street line in a power cut. */
export const BACKUP_SWITCHES = ['inside', 'separate', 'none'] as const;
export type BackupSwitch = (typeof BACKUP_SWITCHES)[number];

/** What a part under a panel does: raise its power, or only shut it off (USA, NEC 690.12). */
export const OPTIMISER_JOBS = ['optimise', 'shut_off'] as const;
export type OptimiserJob = (typeof OPTIMISER_JOBS)[number];

/** A yes or a no, as a choice: not told is neither. */
export const YES_NO = ['yes', 'no'] as const;
export type YesNo = (typeof YES_NO)[number];

/**
 * The inputs of an inverter that follow the sun's best point: how many there are in all, and what one
 * of the big ones takes. `smallInputs` says which of them take less.
 */
export interface MpptWindow {
  readonly count: number;
  readonly minV: number;
  readonly maxV: number;
  readonly maxCurrentA: number;
  readonly stringsPerMppt: number;
  readonly maxShortCircuitA?: number;
}

/** The inputs that take less than the big ones: `count` of the `mppt.count`, always fewer than all. */
export interface SmallInputs {
  readonly count: number;
  readonly stringsPerMppt: number;
  readonly maxCurrentA: number;
  readonly maxShortCircuitA?: number;
}

/** What a hybrid's battery port takes. */
export interface BatteryPort {
  readonly minV: number;
  readonly maxV: number;
  readonly maxA?: number;
  readonly maxKw?: number;
}

/** The free space the maker asks round a box. */
export interface Clearance {
  readonly aboveMm?: number;
  readonly belowMm?: number;
  readonly sideMm?: number;
  readonly frontMm?: number;
}

export interface InverterSpec {
  readonly kind: 'inverter';
  readonly acKw: number;
  readonly phases: 1 | 3;
  readonly mppt: MpptWindow;
  readonly maxDcV: number;
  readonly efficiencyPct: number;
  readonly warrantyYears?: number;
  readonly sort?: InverterSort;
  readonly smallInputs?: SmallInputs;
  /** The volts it needs before it starts in the morning. */
  readonly startV?: number;
  /** Between these it gives its full power. */
  readonly fullPowerMinV?: number;
  readonly fullPowerMaxV?: number;
  /** The most panel power the datasheet allows. */
  readonly maxPanelKw?: number;
  readonly maxAcA?: number;
  readonly acV?: number;
  readonly dcSwitch?: YesNo;
  readonly surgeDc?: SurgeType;
  readonly surgeAc?: SurgeType;
  readonly battery?: BatteryPort;
  /** What it gives in a power cut. */
  readonly backupKw?: number;
  /** Two of them may feed the same house in a power cut. */
  readonly sideBySideBackup?: YesNo;
  readonly clearance?: Clearance;
  readonly widthMm?: number;
  readonly heightMm?: number;
  readonly depthMm?: number;
  readonly weightKg?: number;
  /** How well the case keeps water and dust out: 65 for IP65. */
  readonly ip?: number;
  readonly outdoor?: YesNo;
}

export interface BatterySpec {
  readonly kind: 'battery';
  /** The energy a customer can cycle — never the nameplate, which lead-acid sells at twice this. */
  readonly usableKwh: number;
  readonly nominalV: number;
  readonly chemistry: BatteryChemistry;
  /** Continuous charge and discharge power. */
  readonly powerKw: number;
  readonly cycleLife: number;
  readonly warrantyYears?: number;
  readonly widthMm: number;
  readonly depthMm: number;
  readonly heightMm: number;
  readonly weightKg: number;
  /** Its volts from empty to full. */
  readonly minV?: number;
  readonly maxV?: number;
  readonly maxModules?: number;
  readonly side?: BatterySide;
  /** Of a battery on the AC side. */
  readonly phases?: 1 | 3;
  /** The inverter brands it works with, with a comma between them. */
  readonly worksWith?: string;
  readonly backupSwitch?: BackupSwitch;
  /** The largest solar inverter it can hold in a power cut. */
  readonly maxSolarKw?: number;
  readonly maxA?: number;
  /** A fuse or a breaker is inside. */
  readonly dcBreaker?: YesNo;
  readonly ip?: number;
  readonly outdoor?: YesNo;
  readonly clearance?: Clearance;
}

/** A small inverter under the panels: `panels` of them on one unit, one where it is not told. */
export interface MicroInverterSpec {
  readonly kind: 'micro_inverter';
  readonly ratedAcW: number;
  readonly warrantyYears?: number;
  readonly phases?: 1 | 3;
  readonly panels?: number;
  readonly minPanelW?: number;
  readonly maxPanelW?: number;
  readonly minV?: number;
  readonly maxV?: number;
  readonly maxDcV?: number;
  readonly maxDcA?: number;
  readonly maxShortCircuitA?: number;
  readonly maxAcA?: number;
  readonly acV?: number;
  /** The most units on one AC line. */
  readonly maxOnLine?: number;
}

/** A part under a panel, or under two. */
export interface OptimiserSpec {
  readonly kind: 'optimiser';
  readonly ratedInputW: number;
  readonly warrantyYears?: number;
  readonly does?: OptimiserJob;
  readonly panels?: number;
  readonly minV?: number;
  readonly maxV?: number;
  readonly maxA?: number;
  /** The inverter brands it works with, with a comma between them. */
  readonly worksWith?: string;
  /** Every panel of the string must have one. */
  readonly everyPanel?: YesNo;
  /** A brand that holds its strings at one voltage has its own length rule. */
  readonly fixedV?: number;
  readonly minInString?: number;
  readonly maxInString?: number;
  readonly maxStringKw?: number;
}

export type DeviceSpec = InverterSpec | BatterySpec | MicroInverterSpec | OptimiserSpec;
