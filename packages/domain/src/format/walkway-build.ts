/**
 * What a walkway is built of and how close its supports stand: each a start a
 * person changes, its source in `source`.
 */
export interface WalkwayBuild {
  /** The grating spans at most this between two supports. */
  readonly gratingSpanM: number;
  /** A stringer spans at most this between two brackets or posts. */
  readonly stringerSpanM: number;
  /** A stock grating panel's length. */
  readonly gratingStockM: number;
  /** Kilos a square metre of each thing a walkway is made of. */
  readonly kgM2: {
    readonly frp: number;
    readonly aluminium: number;
    readonly gi: number;
    readonly rubber: number;
    readonly concrete: number;
  };
  /** The stringer's and the rail's sections, by key. */
  readonly stringer: string;
  readonly railPipe: string;
  /** Rail posts apart at most. */
  readonly postEveryM: number;
  /** Roof steps on tiles, and seam clamps, apart at most. */
  readonly stepEveryM: number;
  readonly seamClampEveryM: number;
  /** Treads take cleats past this slope, steps past this one, and a rail stands beside past this one, in degrees. */
  readonly cleatsFromDeg: number;
  readonly stepsFromDeg: number;
  readonly railBesideFromDeg: number;
  /** A walkway keeps this far from a fragile sheet or a skylight where it can. */
  readonly fragileKeepM: number;
  /** Closer to a roof edge than this, a fall is measured to the ground, where the rule names no distance. */
  readonly edgeNearM: number;
  /** A row whose low edge stands this high or higher is a tall frame. */
  readonly tallLowM: number;
  /** A ladder past the guard height takes a cage, or a fall-arrest line where the rule asks one (USA). */
  readonly guard: 'cage' | 'line';
  /** People who come this many days a year or more get stairs to start with. */
  readonly stairsFromDays: number;
  /** A grating's depth, mm: its mesh and slip resistance are the grating maker's. */
  readonly gratingMm: number;
  /** What one lifeline anchor holds for a person, kN, by its rule (or a qualified person's design). */
  readonly anchor: { readonly kn: number; readonly source: string };
  readonly source: string;
}

/**
 * A market's rule for a walkway's edges. Each number is the rule's own; a field the rule does not
 * name is `null`, and the studio then says so and assumes nothing — but for the ladder's guard, where
 * ISO 14122-4 stands, named as its source (`ladderGuardOf`).
 */
export interface WalkwayRule {
  /** The fall from which a rail is asked; 0: any fall; `null`: the rule asks by the edge alone. */
  readonly railFromM: number | null;
  /** Where the rule asks a rail by the distance to an edge instead. */
  readonly railNearEdgeM: number | null;
  readonly topRailM: { readonly least: number; readonly most: number | null };
  /** Over a fall this high, the top rail stands at least this high. */
  readonly topRailHigh: { readonly fallOverM: number; readonly leastM: number } | null;
  /** What a top rail holds at any point. */
  readonly topRailKg: number | null;
  /**
   * The loads the codes give a walkway for the engineer to use: on its floor, kN a square metre, and at a
   * point, kN; absent where the pack names none.
   */
  readonly loads?: { readonly areaKnM2: number; readonly pointKn: number; readonly source: string };
  /** The largest gap under the top rail; `halfway`: a mid rail halfway up. */
  readonly gapMostM: number | 'halfway' | null;
  readonly toeLeastM: number | null;
  /** The most a toe board stands clear of the floor. */
  readonly toeClearMostM: number | null;
  /** A ladder this high takes a cage or a fall-arrest line; `null`: the rule names no height. */
  readonly ladderGuardFromM: number | null;
  /** Closer to a roof edge than this, a fall is measured to the ground. */
  readonly edgeFallToGroundM: number | null;
  /** The way in from the roof door to the rows, where the rule asks one at any height. */
  readonly wayIn: {
    readonly widthM: number;
    readonly rails: boolean;
    readonly source: string;
  } | null;
  readonly source: string;
}
