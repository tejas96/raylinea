import type { SteelMarketFacts } from '../format/steel-facts';
import type { StudioDocument } from './document';
import { roofHoldsNow } from './panel-held';
import type { RoofFacts } from './roof-levels';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';
import type { StudioSteel } from './steel';
import { type SteelCutPlan, steelCutsOf } from './steel-cuts';
import { type SteelFault, steelFaultsOf } from './steel-faults';
import { type SteelFootLoad, type SteelTableLoad, steelFeetOf } from './steel-feet';
import { type SteelList, steelListOf } from './steel-list';
import { type KnownReady, readyIn } from './steel-made-by';
import type { SteelMade } from './steel-maker';
import { steelMadeOf } from './steel-maker-all';
import { steelAsksOf } from './steel-maker-asks';
import { makerSiteOf, type SteelRowAsk } from './steel-maker-input';
import { SPAN_SLACK_M } from './steel-maker-lines';
import { steelSiteOf } from './steel-maker-site';

/**
 * One ask of the steel, as the studio's worker lane answers it: the steel of the
 * design's rows — every row, or only the rows in sight — the weight on each foot and the checker's
 * marks; for every row, the cut plan and the parts list too, the makers' own kits in it. Steel is
 * worked out, never stored.
 */

export interface SteelAsk {
  /** The design: the maker never reads its stored steel, only `steel` beside it. */
  readonly document: Omit<StudioDocument, 'steel'>;
  readonly facts: RoofFacts;
  /** The site's latitude: which way a slope that faces nowhere yet looks. */
  readonly latitude: number;
  /** The steel to make: the design's own, or a frame on offer before its yes. */
  readonly steel: StudioSteel;
  /** Only these rows, in this order: the rows in sight. Absent: every row, with the list. */
  readonly rows?: readonly string[];
  /** The free height the market asks under a walk-under frame (its pack's `walkUnderFreeM`); `null`: none. */
  readonly walkUnderFreeM: number | null;
  /** The longest piece a person can carry up, where a person said. */
  readonly carryM?: number;
  /**
   * The market's steel facts (`pack.steel`): its edge strip, its sheet rail, how deep a bolt may reach
   * into a slab, a clamp's slack. Each is read from here, never assumed.
   */
  readonly pack: SteelMarketFacts;
}

interface SteelAnswered {
  readonly made: SteelMade;
  readonly feet: readonly SteelFootLoad[];
  readonly tables: readonly SteelTableLoad[];
  readonly faults: readonly SteelFault[];
}

/**
 * The steel of the rows asked. Only an ask of every row has the cut plan and the parts list: the parts
 * of some rows are not what to buy.
 */
export type SteelAnswer =
  | (SteelAnswered & { readonly scope: 'sight'; readonly cuts: null; readonly list: null })
  | (SteelAnswered & {
      readonly scope: 'all';
      readonly cuts: readonly SteelCutPlan[];
      readonly list: SteelList;
    });

/** The frames whose tables are laid out among other rows: a pergola's posts, a cable frame's anchors, an in-roof block. */
const PLANNED: ReadonlySet<KnownReady> = new Set(['pergola', 'cable', 'in_roof']);
const planned = (ask: SteelRowAsk) => readyIn(PLANNED, ask.frame.ready);

/** The steel of one ask; an ask of no rows by name is of every row, and has the lists. */
export function steelAnswerOf(
  ask: Omit<SteelAsk, 'rows'> & { readonly rows?: never },
): Extract<SteelAnswer, { scope: 'all' }>;
export function steelAnswerOf(ask: SteelAsk): SteelAnswer;
export function steelAnswerOf(ask: SteelAsk): SteelAnswer {
  const { document, facts, steel } = ask;
  const scene = roofSceneOf(document, facts, roofsWorked(document, facts, ask.latitude));
  const site = makerSiteOf(
    steelSiteOf(document, facts, steel, ask.carryM),
    ask.pack,
    ask.walkUnderFreeM,
  );
  const asks = steelAsksOf(document, scene, steel, ask.rows);
  // Rows in sight that share a pergola, a cable frame or an in-roof block with rows out of sight are
  // laid out among every row, so nothing jumps when the answer of every row lands.
  const among =
    ask.rows !== undefined && asks.some(planned) ? steelAsksOf(document, scene, steel) : asks;
  const made = steelMadeOf(site, asks, among);
  const { feet, tables } = steelFeetOf(made, asks);
  const holdsOf = (roof: number) => {
    const own = document.roofs[roof];
    return own === undefined ? [] : roofHoldsNow(own, facts, steel.floors);
  };
  const faults = steelFaultsOf({ made, site, asks, spanSlackM: SPAN_SLACK_M, holdsOf });
  if (ask.rows !== undefined)
    return { scope: 'sight', made, feet, tables, faults, cuts: null, list: null };
  const cuts = steelCutsOf(made, steel.frames);
  const list = steelListOf(made, steel.frames, cuts, asks, site);
  return { scope: 'all', made, feet, tables, faults, cuts, list };
}
