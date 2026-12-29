import type { PackLabel } from './languages';

/**
 * What a market asks of the wiring: the most volts a string may stand at, what a cable
 * carries and may lose, the fuses, breakers and surge parts, the earth, the supply a site meets and
 * what its power company asks for. Every value has a default in the code (`wiring-facts-values.ts`), so
 * a pack stored before it still opens. `source` says where a number was read, or that it is the
 * product's own and waits for an engineer's yes: the list of checks shows it.
 *
 * Volts are of direct current on the panel side. Lengths are in metres, heat in °C, shares from 0 to 1.
 */

export interface Sourced {
  readonly source: string;
}

/** The most volts a string may stand at, by the kind of place; `null`: no rule is known, and none is added. */
export interface DcLimits extends Sourced {
  readonly building: number | null;
  /** Ground behind a fence, where only trained people come. */
  readonly fencedGround: number | null;
}

/** What the length of a string is worked out with where a datasheet is silent, and how hot a panel gets. */
export interface StringFacts extends Sourced {
  /** How much hotter than the air a panel gets, on a frame with air behind it, and flat on a roof. */
  readonly riseFrameC: number;
  readonly riseFlatC: number;
  /** For a panel whose datasheet gives none: its power's loss per °C, its volts and its fuse. */
  readonly tempCoeffPmaxPct: number;
  readonly panelMaxSystemV: number;
  readonly panelMaxFuseA: number;
  /** An input's short-circuit limit where the datasheet gives none, as times its current limit. */
  readonly shortCircuitTimes: number;
  /** A two-sided panel's extra current, as a share of what its back gives. */
  readonly rearShare: number;
  /**
   * An inverter of this many volts or more starts later on a cold dawn by design: where its working top
   * is under what its start asks, its strings go by its largest volts.
   */
  readonly lateStartV: number;
}

/** How the coldest and the hottest air are carried from a weather station to the site. */
export interface HeightStep extends Sourced {
  /** For each 100 m between the two, in °C. */
  readonly per100M: number;
  /** The coldest air is never taken warmer than this where only far stations are known. */
  readonly farWarmestC: number;
}

/** The most a cable may lose, in percent of its power. */
export interface LossLimits extends Sourced {
  readonly dcPercent: number;
  readonly acPercent: number;
  readonly batteryPercent: number;
}

export interface CableSize {
  readonly mm2: number;
  /** What it carries in the coolest air of its table. */
  readonly amps: number;
  /** Ohms a kilometre, one way, at the heat it works at. */
  readonly ohmKm: number;
}
/**
 * A thick cable of the grid's side or of a combiner box is aluminium, as a big site buys it: copper stops
 * at `pastMm2`. It takes the heat, and others beside it, as the copper of the same cover does.
 */
export interface AluminiumCable extends Sourced {
  readonly pastMm2: number;
  /** The thickest that an inverter's own terminal takes: two or more of a thinner size go on it instead. */
  readonly atInverterMm2: number;
  /** Thinnest first, each thicker than that. */
  readonly sizes: readonly CableSize[];
}
/** What a cable still carries where the air is up to this hot, as a share; coolest first. */
export interface CableHeat {
  readonly upToC: number;
  readonly share: number;
}
export interface CableTable extends Sourced {
  /** Thinnest first. */
  readonly sizes: readonly CableSize[];
  readonly heat: readonly CableHeat[];
  /**
   * What each still carries with others against it in one layer, as a share: of one alone, of two, and so on;
   * the last one also for more.
   */
  readonly beside: readonly number[];
  /**
   * Hotter than this, only a cable whose cover is made for 90 °C may lie there, and the shares past it
   * count on that one; `null`: the table is of such a cable already.
   */
  readonly hotKindPastC: number | null;
}

/** A string's fuse: between these times the panel's short-circuit amps, from a list of sizes. */
export interface FuseRule extends Sourced {
  readonly leastTimes: number;
  readonly mostTimes: number;
  readonly sizesA: readonly number[];
}

/** A breaker: the next size above this many times the largest amps. */
export interface BreakerRule extends Sourced {
  readonly times: number;
  readonly sizesA: readonly number[];
  /** The small kind (MCB) up to this size, a moulded case (MCCB) above it. */
  readonly smallToA: number;
  /** A moulded case up to this size, an air breaker (ACB) above it. */
  readonly mouldedToA: number;
  /** A switch stands beside the inverter where its breaker is farther than this, or out of sight. */
  readonly switchPastM: number;
}

export interface SurgeRule extends Sourced {
  /** Surge parts at both ends of a way longer than this. */
  readonly bothEndsPastM: number;
}

/**
 * The switch that opens on a leak to earth, on the AC side, where the inverter has none inside; `null` where
 * the market asks for none.
 */
export interface LeakSwitchRule extends Sourced {
  /** Only for releases that still print it: the inverter's manual gives the real one. */
  readonly mA: number;
}

export interface EarthRule extends Sourced {
  /** Pits, each of its own: for the panels and frames, the inverter, and a lightning rod. */
  readonly pits: number;
  readonly mostOhm: number;
  /** The earth wire of panels and frames, with no lightning rod on the roof and with one. */
  readonly wireMm2: number;
  readonly wireWithRodMm2: number;
  /** A box's own earth wire is as thick as its AC wire, up to this. */
  readonly boxWireMostMm2: number;
  /** The electrode in a pit: how wide, and how long it goes down. Two pits keep that length apart. */
  readonly electrodeMm: number;
  readonly electrodeLongM: number;
  /** The test link of a lightning rod's strip, this high over the ground. */
  readonly testLinkM: number;
}

/** A supply a site may meet: how many phases, and the volts an inverter gives into it. */
export interface SupplyShape {
  readonly phases: 1 | 3;
  readonly volts: number;
}

export interface SupplyRules extends Sourced {
  readonly shapes: readonly SupplyShape[];
  /** A 1-phase supply takes less than this many kW; `null`: no limit is known. */
  readonly onePhaseUnderKw: number | null;
  /** A 3-phase supply takes 1-phase inverters only under this many kW of load; `null`: no limit is known. */
  readonly onePhaseBoxesUnderKw: number | null;
  /** The most two phases may differ. */
  readonly phaseGapMostKw: number;
  /** The most that joins the street's low-voltage line; past it, a transformer of its own. */
  readonly lowVoltageMostKw: number | null;
  /** The most that meets at one main board. */
  readonly transformerMostKva: number;
}

/** What a power company counts against the load a site is allowed. */
export const LOAD_COUNTED = ['inverter', 'panels', 'both'] as const;
export type LoadCounted = (typeof LOAD_COUNTED)[number];

export interface PowerCompanyRules extends Sourced {
  /** What a person calls it. */
  readonly name: PackLabel;
  readonly counts: LoadCounted;
  /** The last panel may take the panels just past the allowed load. */
  readonly lastPanelMayPass: boolean;
  /** It asks for a meter of its own for the solar power, and for a switch it can lock open. */
  readonly solarMeter: boolean;
  readonly lockSwitch: boolean;
  /** Above this it asks for a relay that cuts the plant off; `null`: it asks for none. */
  readonly relayAboveKva: number | null;
}

/** A pipe for cables: the thickest cable it takes, its own size, and how many go in it. */
export interface ConduitSize {
  readonly toMm2: number;
  readonly mm: number;
  readonly holds: number;
}

/**
 * The pipes a cable goes in off the frames, the smallest first. A cable thicker than the last of them lies
 * in a tray with a cover.
 */
export interface ConduitRule extends Sourced {
  /** The panels' side: plus and minus lie together, so a pipe holds two or more. */
  readonly dc: readonly ConduitSize[];
  /** The grid's side: one cable with all its cores in a pipe. */
  readonly ac: readonly ConduitSize[];
  /** The pipe of the strip that brings the lightning down, mm. */
  readonly strapMm: number;
  /** A saddle holds a pipe each so many metres. */
  readonly heldEveryM: number;
}

/** What the trade calls its boxes: names of a thing, shown as they are in every language. */
export interface BoxNames {
  /** Of the panels' side, before an inverter. */
  readonly dc: PackLabel;
  /** Of the grid's side, after one. */
  readonly ac: PackLabel;
}

export interface WiringMarketFacts {
  readonly dcLimitV: DcLimits;
  /** Each panel needs a part that shuts it off. */
  readonly shutOff: { readonly eachPanel: boolean } & Sourced;
  readonly strings: StringFacts;
  readonly height: HeightStep;
  readonly loss: LossLimits;
  readonly dcCable: CableTable;
  /** Copper: the grid's side up to where aluminium starts, and a battery with its hybrid. */
  readonly acCable: CableTable;
  readonly aluminium: AluminiumCable;
  readonly fuse: FuseRule;
  readonly breaker: BreakerRule;
  readonly surge: SurgeRule;
  readonly leakSwitch: LeakSwitchRule | null;
  readonly earth: EarthRule;
  readonly supply: SupplyRules;
  readonly powerCompany: PowerCompanyRules;
  readonly conduit: ConduitRule;
  readonly boxNames: BoxNames;
}
