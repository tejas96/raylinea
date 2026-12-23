import type {
  BatterySpec,
  DeviceSpec,
  InverterSpec,
  MicroInverterSpec,
  OptimiserSpec,
} from './device-sheets';
import type { GroundPoint } from './ground';
import type { PicturePlace } from './pictures';
import type { Stored, ValueSetter } from './roof-parts';
import type { BoxId, CableName, ModelId, StringId } from './wiring-ids';

/**
 * The wiring of a design (`T-M05-006`): which panels make a string, on which input of which inverter
 * each string ends, and where the inverters, the batteries and the meter stand. One optional key of
 * the design document; a design without it has no wiring.
 *
 * Only what is a choice is kept. A cable's way, its length, its size and its loss, the volts, the fuses
 * and what is wrong are worked out each time. A string is kept because it is a decision: worked out
 * again, one panel less could change every string on the roof.
 *
 * Every point is a place of its roof on the picture on screen, as the roof's own corners are, so a box
 * on a wall rides with its roof (`wiring-places.ts`).
 */

/** The wiring maker's method: raised when the same design would be cut another way. */
export const WIRING_MAKER = 1;

/** What a reader takes and a studio writes: the same limit, so nothing is saved that cannot be read. */
export const WIRING_MODELS_MAX = 8;
export const WIRING_BOXES_MAX = 2_000;
export const WIRING_STRINGS_MAX = 20_000;
/** Bent points of one cable. */
export const WIRING_CABLE_POINTS_MAX = 60;
/** Stretches of panels in one string: one panel each, on the longest AC line of small inverters. */
export const WIRING_STRING_RUNS_MAX = 200;
/** Stretches of panels in any other list of them. */
export const WIRING_RUNS_MAX = 50_000;
/** Cables bent by hand, and earth pits moved by hand. */
export const WIRING_BENDS_MAX = 25_000;
export const WIRING_PITS_MAX = 2_000;
/** Boards moved by hand: a big box may have several combiners. */
export const WIRING_BOARDS_MAX = 5_000;
/** Units of one battery that stand together. */
export const WIRING_BATTERY_UNITS_MAX = 1_000;
/** The highest a box stands on a wall, and the most cable inside a room, in metres. */
export const WIRING_UP_MAX_M = 200;
export const WIRING_INSIDE_MAX_M = 1_000;
/** The most a power company is said to let out, in kW. */
export const WIRING_EXPORT_MAX_KW = 1_000_000;
/** The coldest and the hottest air a design is laid for, in °C: past every record on earth. */
export const WIRING_AIR_LEAST_C = -90;
export const WIRING_AIR_MOST_C = 60;
export const WIRING_CABLE_MAX_MM2 = 1_000;
/** The least and the most any fact of an inverter, a battery or an optimiser reads as. */
export const WIRING_FACT_MIN = -1_000;
export const WIRING_FACT_MAX = 1_000_000;
/** The most inputs of one box, and the most strings on one input: a central box takes hundreds. */
export const WIRING_INPUTS_MAX = 1_000;
/** The facts one model may have, each a dotted path a person may have typed. */
export const WIRING_FILLED_IN_MAX = 80;
/** Notes answered, each one word of `WiringNote`. */
export const WIRING_SETTLED_MAX = 40;

/** The three wires of a 3-phase supply. */
export const WIRING_PHASES = [1, 2, 3] as const;
export type WiringPhase = (typeof WIRING_PHASES)[number];

/** A choice may be one a later catalog adds, so it is read open; a number or a group is as it is there. */
type CopiedFact<Value> = Value extends string ? Stored<Value> : Value;
/**
 * A device's sheet copied in, as a panel's is: each fact is `null` where the catalog lacks it, and is
 * missing where it was added to the spec after the design was saved. Both read as "not known". Its
 * `kind` is the one thing that tells a small inverter from a box.
 */
export type CopiedFacts<S extends DeviceSpec> = { readonly kind: S['kind'] } & {
  readonly [K in Exclude<keyof S, 'kind' | 'warrantyYears'>]?: CopiedFact<Required<S>[K]> | null;
};
export type InverterFacts = CopiedFacts<InverterSpec> | CopiedFacts<MicroInverterSpec>;
export type BatteryFacts = CopiedFacts<BatterySpec>;
export type OptimiserFacts = CopiedFacts<OptimiserSpec>;

/** A fact's dotted path, as the catalog names it (`SPEC_FIELDS`): `mppt.maxShortCircuitA`. */
export type FactPath = string;

/** An inverter model the design uses. Its facts are copied in: a design never changes with the catalog. */
export interface InverterModel {
  readonly id: ModelId;
  /** The catalog item it came from, by its id; `null` for one a person typed here. */
  readonly item: string | null;
  readonly brand: string;
  readonly model: string;
  readonly spec: InverterFacts;
  /** The facts a person typed here. */
  readonly filledIn: readonly FactPath[];
}

/**
 * How far a thing on the ground stands from its `at` on each other picture the person opened, as a thing
 * put on the ground does (`objectShiftBy`). Absent for a picture: where the roofs say its ground lies.
 */
export type GroundShifts = Readonly<Partial<Record<PicturePlace, GroundPoint>>>;

/**
 * Where something of the wiring stands. It names its roof and rides with it, or stands on the ground.
 * `faceDeg` is the compass way it looks. A wall has no name: the box is drawn on the nearest one.
 */
export type WirePlace =
  | {
      readonly on: 'wall' | 'inside';
      readonly roof: string;
      readonly at: GroundPoint;
      /** Its middle, in metres above the ground right below it, or above the floor of its room. */
      readonly upM: number;
      readonly faceDeg: number;
      /** Metres of cable inside the room, typed. Absent: not told, and not counted. */
      readonly insideM?: number;
      readonly setBy: ValueSetter;
    }
  | {
      readonly on: 'roof';
      readonly roof: string;
      readonly at: GroundPoint;
      readonly faceDeg: number;
      readonly setBy: ValueSetter;
    }
  | {
      readonly on: 'ground';
      readonly at: GroundPoint;
      readonly shiftBy?: GroundShifts;
      readonly faceDeg: number;
      /** It stands in a small room or hut that nobody traced. */
      readonly room?: true;
      readonly setBy: ValueSetter;
    };

/** One inverter on a wall, a roof or the ground: a string inverter, a hybrid or a central. A small inverter is never a box. */
export interface WiredBox {
  readonly id: BoxId;
  readonly model: ModelId;
  /** Only for a 1-phase box on a 3-phase meter. */
  readonly phase?: WiringPhase;
  readonly place: WirePlace;
  readonly setBy: ValueSetter;
}

/** On which input of which box a string ends; the big inputs count first, from 0, then the small ones. */
export interface StringOnBox {
  readonly box: BoxId;
  readonly input: number;
}
/** An AC line of small inverters of one model. No phase: they are 3-phase ones. */
export interface StringOnLine {
  readonly line: ModelId;
  readonly phase?: WiringPhase;
}

/**
 * Neighbours in a row, first to last, in the order the current walks them: `from` 9, `to` 3 walks
 * backwards. A number is a place of the row, as `PanelRow.out` counts them. A run stays in one tier of
 * one side, and ends at a place that is out.
 */
export interface PanelRun {
  /** `PanelRow.id`. */
  readonly row: string;
  readonly from: number;
  readonly to: number;
}

/** A string of panels on a box's input, or one AC line of small inverters. */
export interface WiredString {
  readonly id: StringId;
  readonly to: StringOnBox | StringOnLine;
  readonly runs: readonly PanelRun[];
  /** Its plus and minus ends are swapped. */
  readonly flip?: true;
  /** A person's once a hand changed it: the studio then never cuts it again by itself. */
  readonly setBy: ValueSetter;
}

/** A battery on a hybrid's port, or on the AC side beside the inverters. */
export interface WiredBattery {
  readonly item: string | null;
  readonly brand: string;
  readonly model: string;
  readonly spec: BatteryFacts;
  /** Units that stand together. */
  readonly count: number;
  readonly joins: { readonly box: BoxId } | 'ac';
  /** Only for a 1-phase battery in a 3-phase house. */
  readonly phase?: WiringPhase;
  readonly place: WirePlace;
  readonly setBy: ValueSetter;
}

/** The parts under some of the panels: one model a design, a panel at most once. */
export interface WiredOptimisers {
  readonly item: string | null;
  readonly brand: string;
  readonly model: string;
  readonly spec: OptimiserFacts;
  readonly under: readonly PanelRun[];
}

/**
 * A board a person moved, named by the boxes it serves, so it keeps its name when a string is added.
 * `backup` is the switch that cuts the house off the street in a power cut.
 */
export interface WiredBoard {
  readonly kind: Stored<'ac' | 'main' | 'dc' | 'backup' | 'solar_meter' | 'lock_switch'>;
  /** Empty where only small inverters feed it. */
  readonly boxes: readonly BoxId[];
  /** Which one, from 0: of the combiners of one central box, or of the AC boards of small inverters. */
  readonly nth?: number;
  readonly place: WirePlace;
}

/** A point a person bent a cable to. */
export interface CablePoint {
  /** The roof it lies on, by id; `null` on the ground. */
  readonly roof: string | null;
  readonly at: GroundPoint;
  /** Metres above that roof, or above the ground where it lies on none. */
  readonly upM: number;
}

/** A cable a person changed: where it goes, and its size when they picked one. */
export interface CableHand {
  readonly cable: CableName;
  readonly points: readonly CablePoint[];
  /** Of its points on the ground. */
  readonly shiftBy?: GroundShifts;
  readonly mm2?: number;
}

/** An earth pit a person moved. */
export interface EarthPit {
  readonly of: Stored<'panels' | 'inverter' | 'lightning'>;
  /** The inverter whose own pit it is. Absent: a pit that several share. */
  readonly box?: BoxId;
  readonly at: GroundPoint;
  readonly shiftBy?: GroundShifts;
}

/**
 * The weather station the coldest air came from (of far stations, the hottest may be another's): kept, so
 * the card shows its numbers with no internet.
 */
export interface WiringStation {
  readonly name: string;
  readonly km: number;
  readonly lowC: number;
  readonly highC: number;
  /** How much higher the site stands, in metres; `null` where one of the two heights is not known. */
  readonly higherM: number | null;
  readonly source: string;
}

/** The coldest and the hottest air the strings are cut for. */
export interface WiringAir {
  readonly coldC: number;
  readonly hotC: number;
  readonly from: Stored<'station' | 'far_station' | 'typed' | 'guess'>;
  /** `null` where a person typed the numbers. */
  readonly station: WiringStation | null;
}

/** A note a person answered once: it is not said again. */
export type WiringNote =
  | 'over_load'
  | 'box_in_sun'
  | 'cold_guess'
  | 'catalog_changed'
  | 'box_too_big';

export interface StudioWiring {
  /** The maker's method (`WIRING_MAKER`). */
  readonly maker: number;
  /** `none`: the site is off the grid. */
  readonly grid: Stored<'meter' | 'none'>;
  readonly models: readonly InverterModel[];
  /** In the order a person reads them: the first is inverter 1. */
  readonly boxes: readonly WiredBox[];
  readonly strings: readonly WiredString[];
  /** The numbers of the last string id and the last box id given. */
  readonly lastString: number;
  readonly lastBox: number;
  /** Absent: not told, and a guess is drawn. */
  readonly meter?: WirePlace;
  /** The main electrical panel where solar joins, in a shop or a factory. Absent: at the meter. */
  readonly joins?: WirePlace;
  /** The most the power company lets out, in kW. Absent: all of it. 0: none. */
  readonly exportKw?: number;
  /** Whether a diesel set stands on the site. Absent: not told. */
  readonly diesel?: boolean;
  /** One a box at most, and one on the AC side. */
  readonly batteries?: readonly WiredBattery[];
  readonly optimisers?: WiredOptimisers;
  /** Only the boards a person moved. */
  readonly boards?: readonly WiredBoard[];
  /** Only the cables a person changed. */
  readonly bends?: readonly CableHand[];
  /** Only the pits a person moved. */
  readonly pits?: readonly EarthPit[];
  /** Panels a person chose to leave on no string. */
  readonly leftOut?: readonly PanelRun[];
  readonly air: WiringAir;
  readonly settled?: readonly Stored<WiringNote>[];
}

/** Whether a string ends on a box, and not on a line of small inverters. */
export const endsOnBox = (to: WiredString['to']): to is StringOnBox => 'box' in to;
