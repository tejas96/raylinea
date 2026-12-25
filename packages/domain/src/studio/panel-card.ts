import type { LoadRaiseRule, PanelMarketFacts } from '../format/panel-facts';
import {
  type CountedLayout,
  type PanelNeed,
  type PanelStartFrom,
  panelsCovering,
  yearlyNeedOf,
} from './panel-need';
import { kwOfPanels, panelsOfKwp, panelsReaching, panelsWithin } from './panel-size';
import type { PanelSetup } from './panels';
import type { RoofMaterial } from './roof-material';

/**
 * The card that offers a layout: how many panels it shows, the points on
 * its slider a person cares about, and the lines it says, the most serious first.
 */

/** A roof's choices made on the card, over what its setup holds. */
export type RoofChoice = Partial<
  Pick<PanelSetup, 'hold' | 'lie' | 'shady' | 'closer' | 'over' | 'levelWith' | 'sidesOff' | 'none'>
> & {
  /** `undefined`: whichever way fits the most again, where the design keeps a choice. */
  readonly way?: PanelSetup['way'] | undefined;
};

/** How many panels are wanted, and what the number came from: that says what a new panel does to it. */
export type PanelWant =
  /** Worked out from the bill, the load, the incentive's size or the whole roof. */
  | { readonly from: PanelStartFrom; readonly count: number; readonly most?: number }
  /** The slider, − or +, or a typed number of panels. */
  | { readonly from: 'person'; readonly count: number }
  /** A typed size: it stays that size when the panel changes. */
  | { readonly from: 'typed'; readonly kwp: number };

/** The number of panels a want comes to on a layout: at least one, and never more than fit. */
export function countWanted(
  want: PanelWant,
  { fits, watt }: Pick<CountedLayout, 'fits' | 'watt'>,
  standingKw = 0,
  /** Rows that stay hold so many: never fewer. */
  least = 0,
): number {
  const asked =
    want.from === 'typed'
      ? panelsOfKwp(want.kwp, watt, standingKw)
      : want.from === 'roof'
        ? fits
        : want.count;
  return Math.min(fits, Math.max(fits > 0 ? 1 : 0, least, asked));
}

/**
 * A want once the panel changes: a size typed and a number a person set stay theirs; a number worked
 * out from the need is worked out again (`null`).
 */
export const wantKept = (want: PanelWant | null): PanelWant | null =>
  want !== null && (want.from === 'typed' || want.from === 'person') ? want : null;

/** A point on the slider a person cares about. */
export interface PanelTick {
  readonly count: number;
  readonly what: 'incentive' | 'bill' | 'load' | 'raise';
  /** The size it stands for, in kW; the bill has none. */
  readonly kw: number | null;
}

/**
 * The slider's points: where the incentive stops growing, what covers the bill, the sanctioned load,
 * and what the power company raises a load to by itself. One past the last panel is left out.
 */
export function panelTicksOf(
  need: PanelNeed,
  layout: CountedLayout,
  raise: LoadRaiseRule | null,
  /** The incentive's point stands on the first count that reaches it: the offer opened there. */
  reaches: boolean,
): readonly PanelTick[] {
  const { watt, fits, standingKw } = layout;
  const within = (kw: number) => panelsWithin(kw - standingKw, watt);
  const yearly = yearlyNeedOf(need);
  const { incentiveCapKw: cap, loadKw } = need;
  const ticks: PanelTick[] = [];
  if (need.isHome === true && cap !== null) {
    const count = reaches ? panelsReaching(cap - standingKw, watt) : within(cap);
    ticks.push({ what: 'incentive', kw: cap, count });
  }
  if (yearly !== null && layout.kwhAfter !== null) {
    const covers = panelsCovering(yearly, layout);
    // Past the last panel the bill is not covered: no point on the slider stands for it.
    if ((layout.kwhAfter[covers] ?? 0) >= yearly)
      ticks.push({ what: 'bill', kw: null, count: covers });
  }
  if (loadKw !== null && loadKw !== cap) {
    ticks.push({ what: 'load', kw: loadKw, count: within(loadKw) });
  }
  if (raise !== null && raise.upToKw !== loadKw) {
    ticks.push({ what: 'raise', kw: raise.upToKw, count: within(raise.upToKw) });
  }
  return ticks.filter(({ count }) => count >= 1 && count < fits).sort((a, b) => a.count - b.count);
}

/** One line of the card. None of them turns *Place* off. */
export type PanelLineSaid =
  | { readonly kind: 'open_edge' }
  /** The roofs whose wall nobody confirmed, by id. */
  | { readonly kind: 'check_wall'; readonly roofs: readonly string[] }
  /** The roofs to put right, by id: the panels stand on them, or over them, at a height in doubt. */
  | { readonly kind: 'check_height'; readonly roofs: readonly string[] }
  | { readonly kind: 'shut'; readonly count: number }
  /** Panels on a tall frame: how many, and how high the highest stands. */
  | { readonly kind: 'engineer'; readonly count: number; readonly lowM: number }
  | { readonly kind: 'fragile'; readonly material: RoofMaterial }
  /** A size the power company checks first; `over`: the size and the smaller connection it goes on. */
  | {
      readonly kind: 'power_check';
      readonly upToKw: number;
      readonly days: number;
      readonly over: { readonly kw: number; readonly loadKw: number } | null;
    }
  /** A mark net metering asks for; `nowhere`: not one panel of the catalog carries it. */
  | { readonly kind: 'no_mark'; readonly mark: string; readonly nowhere: boolean }
  | { readonly kind: 'no_incentive_mark'; readonly mark: string }
  | { readonly kind: 'load_goes_up'; readonly fromKw: number; readonly toKw: number }
  | { readonly kind: 'side_sun'; readonly percent: number }
  /** Strings of the rows that this layout takes the place of; `all`: none is left, so new ones are offered. */
  | { readonly kind: 'strings_go'; readonly count: number; readonly all: boolean }
  | { readonly kind: 'ladder' }
  /** A sloped roof has no wall at its edge. */
  | { readonly kind: 'lifeline' }
  /** Blocks and weights hold by their own mass: wind and the roof's load are for a person to check. */
  | { readonly kind: 'wind' }
  /** Bolts go through the roof's cover: each hole is sealed, and the same two are checked. */
  | { readonly kind: 'bolts' }
  /** Panels lie on a sheet or a tile roof: it, what carries it and the wind are for a person to check. */
  | { readonly kind: 'sheet' }
  | { readonly kind: 'flat_rain' }
  /** Nobody knows where people come up onto these roofs. */
  | { readonly kind: 'way_up'; readonly roofs: readonly string[] };

/** What the lines are read from: the roofs the offered panels stand on, and the panel. */
export interface PanelLineFacts {
  readonly kw: number;
  readonly need: PanelNeed;
  readonly panel: PanelMarketFacts;
  readonly openEdge: boolean;
  readonly wallUnchecked: readonly string[];
  readonly heightInDoubt: readonly string[];
  readonly shut: number;
  /** What stands on a tall frame: an engineer signs it, and cleaning it needs a ladder. */
  readonly tall: { readonly count: number; readonly lowM: number } | null;
  /** Panels on sloped sides with no lifeline drawn. */
  readonly lifeline: boolean;
  /** Rows held by their weight or on blocks, by bolts, and on a sheet or a tile roof. */
  readonly wind: boolean;
  readonly bolts: boolean;
  readonly sheet: boolean;
  readonly flatOnLevel: boolean;
  readonly fragile: RoofMaterial | null;
  /** The marks the panel lacks: those net metering asks for, and the incentive's. */
  readonly lacks: readonly { readonly mark: string; readonly nowhere: boolean }[];
  readonly lacksIncentive: string | null;
  /** The one side the panels lie on, as a share of the best plane's year; `null` with more. */
  readonly oneSide: number | null;
  readonly noWayUp: readonly string[];
  /** So many strings lose their rows, and whether not one keeps any. */
  readonly stringsGo: { readonly count: number; readonly all: boolean };
}

const PERCENT = 100;

/** What the power company does about the size: it checks one over its limit, and raises a smaller load. */
function powerLine({ kw, need, panel }: PanelLineFacts): PanelLineSaid | null {
  const { loadRaise } = panel;
  if (loadRaise === null) return null;
  const { upToKw, checkDays } = loadRaise;
  const { loadKw } = need;
  const over = loadKw === null || loadKw <= 0 || kw <= loadKw ? null : { kw, loadKw };
  if (kw > upToKw) return { kind: 'power_check', upToKw, days: checkDays, over };
  return over === null ? null : { kind: 'load_goes_up', fromKw: over.loadKw, toKw: kw };
}

type Lines = readonly (PanelLineSaid | null)[];

/** What may hurt a person or the roof: the first lines of the card. */
const safetyLines = ({
  openEdge,
  wallUnchecked,
  heightInDoubt,
  shut,
  tall,
  fragile,
}: PanelLineFacts): Lines => [
  openEdge ? { kind: 'open_edge' } : null,
  wallUnchecked.length > 0 ? { kind: 'check_wall', roofs: wallUnchecked } : null,
  heightInDoubt.length > 0 ? { kind: 'check_height', roofs: heightInDoubt } : null,
  shut > 0 ? { kind: 'shut', count: shut } : null,
  tall === null ? null : { kind: 'engineer', ...tall },
  fragile === null ? null : { kind: 'fragile', material: fragile },
];

/** What the fitter has to plan for: the last ones. */
const workLines = (facts: PanelLineFacts): Lines => [
  facts.lifeline ? { kind: 'lifeline' } : null,
  facts.tall === null ? null : { kind: 'ladder' },
  facts.flatOnLevel ? { kind: 'flat_rain' } : null,
  // The line of the bolts asks for what that of the blocks does.
  facts.bolts ? { kind: 'bolts' } : facts.wind ? { kind: 'wind' } : null,
  facts.sheet ? { kind: 'sheet' } : null,
  facts.noWayUp.length > 0 ? { kind: 'way_up', roofs: facts.noWayUp } : null,
];

/** The card's lines: what the layout takes away, then the most serious first. */
export function panelLinesOf(facts: PanelLineFacts): readonly PanelLineSaid[] {
  const power = powerLine(facts);
  const { oneSide, panel, lacksIncentive } = facts;
  const lowSide = oneSide !== null && oneSide * PERCENT < panel.sideLimitPercent ? oneSide : null;
  const lines: Lines = [
    // What a yes takes away stands where it is read before the yes.
    facts.stringsGo.count > 0 ? { kind: 'strings_go', ...facts.stringsGo } : null,
    ...safetyLines(facts),
    power?.kind === 'power_check' ? power : null,
    ...facts.lacks.map(({ mark, nowhere }) => ({ kind: 'no_mark', mark, nowhere }) as const),
    lacksIncentive === null ? null : { kind: 'no_incentive_mark', mark: lacksIncentive },
    power?.kind === 'load_goes_up' ? power : null,
    lowSide === null ? null : { kind: 'side_sun', percent: Math.round(lowSide * PERCENT) },
    ...workLines(facts),
  ];
  return lines.filter((line): line is PanelLineSaid => line !== null);
}

/** What share of a year's units some panels make, in whole percent, never 100 short of it. */
export function unitsCoveredPercent(need: PanelNeed, kwh: number | null): number | null {
  const yearly = yearlyNeedOf(need);
  if (yearly === null || kwh === null) return null;
  return kwh >= yearly ? PERCENT : Math.min(PERCENT - 1, Math.floor((kwh / yearly) * PERCENT));
}

/**
 * The size of a number of panels beside what stands already, in kW. `standingKw` may take away too: what
 * rows of a smaller panel that stay come short of as many new ones.
 */
export const kwBeside = (count: number, watt: number, standingKw = 0): number =>
  standingKw + kwOfPanels(count, watt);
