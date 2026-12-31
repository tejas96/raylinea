/** What the customer's page and the plates of the site say. The words are `@raylinea/i18n`'s. */

/** What a person switches off, one after the other (`shutdownOf`). */
export type ShutdownAt =
  | 'main_board'
  | 'board'
  /** The breaker of a central inverter that no board of ours takes. */
  | 'transformer'
  | 'inverter'
  | 'dc_box'
  | 'combiner'
  /** The isolator where the panels' cable enters the house. */
  | 'door'
  | 'battery';

export interface ShutdownStep {
  readonly at: ShutdownAt;
  /** How many of them there are to switch off. */
  readonly many: number;
  /** Not every datasheet says that its inverter has a switch. */
  readonly unsure?: true;
}

/** How a person switches the solar off: the same words on the customer's page, on the plan at the main switch and in the O&M manual. */
export interface SwitchOffWords {
  readonly step: (step: ShutdownStep) => string;
  /** The same step, to switch it on again. */
  readonly stepOn: (step: ShutdownStep) => string;
  /** After the last step. `dc`: the panels' cables keep their power; else the small inverters stop too. */
  readonly still: (dc: boolean) => string;
}

/** What gives a house its power beside the panels. */
export interface SuppliesSaid {
  readonly battery: boolean;
  readonly grid: boolean;
  /** `null`: nobody told whether one stands there. */
  readonly generator: boolean | null;
}

/** What a battery does when the grid is off. */
export interface BatteryRuns {
  readonly kw: number;
  /** `null`: a datasheet does not say what it holds. */
  readonly hours: number | null;
  readonly onePhase: boolean;
  /** The panels' inverters stay off beside it; `null`: its datasheet does not say. */
  readonly sunOff: boolean | null;
}

/** What the page draws beside the house. */
export interface ClientPlant extends SuppliesSaid {
  /** How much may go out to the grid, in kW; `null`: all of it. */
  readonly outKw: number | null;
  /** A device keeps the solar power out of a generator. */
  readonly heldBack: boolean;
}

export interface ClientWords {
  readonly title: string;
  readonly under: (plant: ClientPlant) => string;
  readonly panels: (many: number) => string;
  /** `90,000 kWh a year`. */
  readonly year: (kwh: number) => string;
  readonly inverters: (many: number, small: boolean) => string;
  /** The power of more than one. */
  readonly together: (kw: number) => string;
  readonly meter: string;
  readonly counts: string;
  readonly house: string;
  readonly usesFirst: string;
  readonly grid: string;
  /** `out`: solar goes there too. */
  readonly netMeter: (out: boolean) => string;
  readonly batteries: (many: number) => string;
  readonly holds: (kwh: number) => string;
  /** Where a datasheet does not say what it holds. */
  readonly noSize: string;
  readonly keeps: string;
  /** The names of the three cards; `grid`: a line comes to the house. */
  readonly offTitle: string;
  readonly darkTitle: (grid: boolean) => string;
  readonly cleanTitle: string;
  /**
   * What happens when the grid is off, or the sun is gone. `runs`: `null` where the house goes dark, `'unknown'` where
   * a datasheet does not say.
   */
  readonly dark: (plant: ClientPlant, runs: BatteryRuns | 'unknown' | null) => readonly string[];
  readonly clean: readonly string[];
  readonly system: string;
  readonly lines: Readonly<Record<'title' | 'solar' | 'grid', string>>;
  readonly notes: Readonly<Record<'full' | 'estimate', string>>;
}

/** A plate in three lines, what the list calls it, and where it goes. */
export interface PlateSaid {
  readonly listed: string;
  readonly head: string;
  readonly name: string;
  readonly says: string;
  readonly where: string;
}

/** Where a danger plate goes: on a box, or where a person goes up. */
export type PlatePlace = Exclude<ShutdownAt, 'door' | 'battery'> | 'way_up';

export interface SignWords {
  readonly down: string;
  readonly label: (nth: number) => string;
  /** With no head: that is the market's word for danger. */
  readonly cable: (eachM: number) => Omit<PlateSaid, 'head'>;
  readonly volts: Readonly<Record<'dc' | 'ac', string>>;
  readonly dangerName: Readonly<Record<'dc' | 'ac', string>>;
  readonly plateOn: (places: readonly PlatePlace[]) => string;
  readonly off: (step: ShutdownStep, nth: number, many: number) => PlateSaid;
  readonly supplies: (others: SuppliesSaid) => PlateSaid;
  /** `power`: that of the panels; `meter`: the site has one. */
  readonly solar: (of: {
    readonly ground: boolean;
    readonly power: string;
    readonly battery: boolean;
    readonly meter: boolean;
  }) => PlateSaid;
  readonly connector: PlateSaid;
  readonly count: string;
  readonly plan: Readonly<Record<'title' | 'under' | 'off' | 'dc' | 'ownBattery', string>> & {
    /** What a person does not find on the plan: the numbers of steps, and so many cables with no way yet. */
    readonly missing: (steps: readonly number[], cables: number) => string;
  };
  readonly notes: Readonly<
    Record<'sizes' | 'proof' | 'bom' | 'place' | 'print' | 'beside', string>
  > & {
    /** The size of a danger plate, by the standard that the market names. */
    readonly plate: (standard: string) => string;
    readonly addWord: string;
    readonly askVolts: string;
    readonly askGenerator: string;
    /** That the labels of so many cables with no way yet are not counted. */
    readonly notCounted: (cables: number) => string;
  };
}

/** The words for the people of the house. */
export interface SafetyWords {
  readonly switchOff: SwitchOffWords;
  readonly client: ClientWords;
  readonly signs: SignWords;
}
