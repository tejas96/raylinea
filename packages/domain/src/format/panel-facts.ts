import type { CalendarDate } from './holidays';

/**
 * How a market's panels stand, how far a person is kept from them, and what its power
 * company and its rules ask. The Panels step starts each value here, `assumed`, until a person sets
 * it. Every value has a default in the code (`PANEL_FACTS_DEFAULT`), so a pack stored before it still
 * opens. Lengths are in metres, angles in degrees, shares in percent.
 */

/** What net metering asks of a panel. */
export interface NetMeteringMarks {
  /** Scheme keys of `pack.certification-schemes` a panel carries; empty where the market asks none. */
  readonly marks: readonly string[];
  /**
   * A system commissioned on or after this day needs the marks on its cells too, whatever day it was
   * designed; `null` where none is set.
   */
  readonly cellsFrom: CalendarDate | null;
}

/**
 * A load the power company raises by itself, and what it does above it; `null` where the market has
 * no such rule, and the sanctioned load is then the limit.
 */
export interface LoadRaiseRule {
  readonly upToKw: number;
  readonly checkDays: number;
}

export interface PanelMarketFacts {
  /**
   * The panels' low edge over a flat roof, over one that carries weights, and over a sloped one. The
   * steel that carries them hangs lower, so a rule that measures the structure leaves less room.
   */
  readonly lowFlatM: number;
  readonly lowWeightsM: number;
  readonly lowSlopedM: number;
  /** The low edge of a frame people walk under, and the highest one that needs no special design. */
  readonly walkUnderM: number;
  readonly walkUnderMaxM: number;
  /** Between two panels, along and up. */
  readonly gapM: number;
  /** The tilt rows, an east–west pair and one flat block start at. */
  readonly tiltDeg: { readonly rows: number; readonly tents: number; readonly block: number };
  readonly loadRaise: LoadRaiseRule | null;
  readonly netMetering: NetMeteringMarks;
  /** The hours of the winter solstice, sun time, when no row shades the next. */
  readonly winterHours: { readonly from: number; readonly to: number };
  /** The gap that shade asks for is never more than this many times the row's rise. */
  readonly winterGapRises: number;
  /** A place with less of its own sun than this, for shade alone, stays empty until a person asks. */
  readonly shadeLimitPercent: number;
  /** A side with less sun than this, beside the roof's best side, starts off: its direction alone. */
  readonly sideLimitPercent: number;
  /** Kept spare along a side traced from a photo, until it is measured. */
  readonly photoSpareM: number;
  /** Kept from a stair room's and an upper roof's walls. */
  readonly wallGapM: number;
  /** The least way a layout keeps: between rows, to a tank and across. */
  readonly wayM: number;
  /** A way across stands at least this often along a row, and up a slope: a brush reaches half of that. */
  readonly crossWayM: { readonly along: number; readonly up: number };
  /** The width of a person on the way: what can be reached, and the floor drawn for it, are read on it. */
  readonly personM: number;
  /** The least wall or rail that stops a fall. */
  readonly fallWallM: number;
  /** Free above a tank's lid under a raised row. */
  readonly overLidM: number;
  /** Kept from a ridge or a hip, whose cap covers most of it, and from a valley, where the roof facts name no setback of their own. */
  readonly ridgeM: number;
  readonly valleyM: number;
  /** A mix of ways, or a stagger, is used only when it holds this much more. */
  readonly mixGainPercent: number;
}

/** What a pack stored before these facts reads, and any market with none of its own. */
export const PANEL_FACTS_DEFAULT: PanelMarketFacts = {
  lowFlatM: 0.6,
  lowWeightsM: 0.1,
  lowSlopedM: 0.11,
  walkUnderM: 2.74,
  walkUnderMaxM: 3,
  gapM: 0.03,
  tiltDeg: { rows: 15, tents: 10, block: 10 },
  loadRaise: null,
  netMetering: { marks: [], cellsFrom: null },
  winterHours: { from: 9, to: 15 },
  winterGapRises: 3,
  shadeLimitPercent: 85,
  sideLimitPercent: 75,
  photoSpareM: 0.2,
  wallGapM: 0.3,
  wayM: 0.6,
  crossWayM: { along: 40, up: 10 },
  personM: 0.45,
  fallWallM: 1,
  overLidM: 0.6,
  ridgeM: 0.3,
  valleyM: 0.3,
  mixGainPercent: 3,
};

/**
 * India. MNRE's guidelines for a home that takes the subsidy (318/17/2024), used here for every
 * roof: the structure's lowest point at least 600 mm over the roof (0.75 m at the panels' low edge
 * leaves room for the steel that hangs 60 to 130 mm under them), 70 to 150 mm for a frame on weights,
 * more than 100 mm over a tin sheet, 30 mm between panels, and at least 8 ft (2.44 m) at the lowest point of a frame people walk under —
 * 2.74 m at the panels leaves room for its beams; above 3 m it is a design of its own. The Rights
 * of Consumers Rules 2024 raise a load up to 10 kW by themselves and give 15 days for the check
 * above it. Net metering asks for an ALMM panel, and for ALMM cells in a system commissioned from 1
 * January 2027 (MNRE). A wall of 1 m is the least Maharashtra's building rules ask at a terrace's
 * edge (UDCPR 9.22). The rest are the defaults: common practice and the product's own working
 * values, which no rule is cited for.
 */
export const IN_PANEL_FACTS: PanelMarketFacts = {
  ...PANEL_FACTS_DEFAULT,
  lowFlatM: 0.75,
  loadRaise: { upToKw: 10, checkDays: 15 },
  netMetering: { marks: ['ALMM'], cellsFrom: '2027-01-01' },
};
