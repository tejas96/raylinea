import type {
  CompassWay,
  GroundBox,
  GroundPoint,
  KnownHold,
  PanelLie,
  PanelLineSaid,
  PanelTick,
  RoofMaterial,
  RoofName,
  RoofShape,
  RoofTakesNone,
  RoofTight,
} from '@raylinea/domain';
import type { CardChange } from './panel-change-view';
import type { PanelOffered } from './panel-kind-of';
import type { MoreRoomView } from './panel-place-view';

/**
 * The card that offers a layout, as the screen draws it: every number it
 * shows is worked out here, from a layout the panel maths made.
 */

export type Quad = readonly GroundPoint[];

/** The site seen from above, small: what every picture of the card is drawn on. */
export interface PanelPlan {
  readonly box: GroundBox;
  readonly roofs: readonly { readonly corners: Quad; readonly raised: boolean }[];
  /** The sides of the sloped roofs. */
  readonly faces: readonly Quad[];
  readonly things: readonly { readonly corners: Quad; readonly opens: boolean }[];
}

/** One way the rows may lie on a flat roof, with the number of panels the card shows now. */
export interface LiePicture {
  readonly lie: PanelLie;
  readonly picked: boolean;
  /** `null` while it is worked out. */
  readonly laid: {
    readonly count: number;
    readonly fits: number;
    /** A year's energy as it is shown; `null` where the place's is not known. */
    readonly kwh: number | null;
    readonly panels: readonly Quad[];
  } | null;
  /** It makes the most in a year, and more than another. */
  readonly best: boolean;
}

/** One side of a sloped roof: every face that looks the same way. */
export interface SideTile {
  readonly key: string;
  readonly roof: string;
  /** The roof's name, where the card lays more than one sloped roof. */
  readonly name: RoofName | null;
  /** The way it looks; `null` for a top that hardly slopes. */
  readonly way: CompassWay | null;
  readonly fits: number;
  /** What its direction and slope make of the best, in whole percent. */
  readonly sunPercent: number;
  readonly on: boolean;
  readonly faces: readonly Quad[];
  /** The panels the card shows now, and the places past them. */
  readonly panels: readonly Quad[];
  readonly free: readonly Quad[];
}

/** What the number of panels does for the customer. */
export type PanelsCover =
  | {
      readonly kind: 'bill';
      readonly percent: number;
      readonly bill: { readonly amount: string; readonly currencyCode: string };
      /** The usual tariff the bill was read at; `null` where its own price steps were. */
      readonly tariff: string | null;
    }
  | { readonly kind: 'load'; readonly kw: number; readonly over: boolean }
  | { readonly kind: 'roof' };

/** One line under the title: what the roofs are made of and how that holds the panels. */
export interface PanelsMade {
  readonly material: RoofMaterial;
  /** The material's own name where a person typed one. */
  readonly named: string | null;
  readonly shape: RoofShape;
  readonly hold: KnownHold;
  /** In degrees, of a roof whose every side slopes alike; `null` for a flat one. */
  readonly slopeDeg: number | null;
}

/** A roof of the design that takes no panel, and why. */
export interface RoofWithNone {
  readonly roof: string;
  readonly name: RoofName;
  readonly why: RoofTakesNone;
  readonly material: RoofMaterial;
  readonly named: string | null;
}

/** Not one panel fits on the roofs that could hold them: the first reason, with its numbers. */
export interface NothingFits extends RoofTight {
  readonly roof: string;
  /** Its name where the design has others. */
  readonly name: RoofName | null;
  /** Its height is in doubt, and with it the shade read there; said only where shade leaves no panel. */
  readonly heightInDoubt: boolean;
}

/** Not one panel fits the way the card lies now. */
export type NoneFits =
  /** The card has nothing that helps: the reason stands in its place. */
  | { readonly kind: 'no_card'; readonly why: NothingFits }
  /** The card stays with its choices; `null` where another of its pictures holds some, or may still. */
  | { readonly kind: 'this_way'; readonly why: NothingFits | null };

/** How the panels lie on a sloped roof, as its switch offers it; `best`: nobody chose, so the layout may mix both. */
export type PanelWayPick = 'best' | 'upright' | 'sideways';

export interface PanelCardView {
  readonly page: 'offer' | 'more';
  /** Every line of the page stands in its pictures' place. */
  readonly linesOpen: boolean;
  /** The ways to make more room, once the slider is at its end and one of them is known to give some. */
  readonly more: MoreRoomView | null;
  /** The layout picked: on its way, there, or it could not be worked out. */
  readonly status: 'placing' | 'laid' | 'failed';
  readonly panel: PanelOffered | null;
  readonly made: PanelsMade | null;
  readonly none: readonly RoofWithNone[];
  /** No roof of the design can hold a panel. */
  readonly noRoof: boolean;
  readonly noneFits: NoneFits | null;
  readonly plan: PanelPlan;
  /** South of the equator: the sun stands in the north. */
  readonly sunNorth: boolean;
  /** A flat roof's four ways; none where every roof slopes. */
  readonly pictures: readonly LiePicture[];
  /**
   * The roofs every panel on offer lies flat on, whichever picture is picked: another roof of the card,
   * which holds none of them yet, gives that choice. `null` with a choice to make.
   */
  readonly lieFlat: readonly RoofName[] | null;
  /** A sloped roof's sides, where there is a choice between them. */
  readonly sides: readonly SideTile[];
  /**
   * How a flat roof holds its panels; `null` where its material gives no choice to show. `flat`: every
   * panel on offer lies flat on another roof, so none of these holds one now.
   */
  readonly holds: {
    readonly now: KnownHold;
    readonly options: readonly KnownHold[];
    readonly flat: boolean;
  } | null;
  /**
   * Upright, along the roof, or whichever fits the most, on sloped roofs; `null` on flat ones, and before a
   * layout. `now`: `null` where the roofs differ: a way was chosen for one and not the same for the next.
   */
  readonly ways: { readonly now: PanelWayPick | null } | null;
  /** The rows that stand there and what the card changes of them; `null` for the first ones. */
  readonly change: CardChange | null;
  readonly count: number;
  /** The low end of the slider and of both boxes: what the rows that stay hold, and at least one. */
  readonly least: number;
  readonly leastKwp: number;
  readonly fits: number;
  readonly ticks: readonly PanelTick[];
  /** How many is typed, in two boxes. */
  readonly typing: boolean;
  /** The largest size the roofs hold. */
  readonly fitsKwp: number;
  readonly kwp: number;
  /** A year's energy as it is shown; `null` where it is not known. */
  readonly kwh: number | null;
  /** The energy source still answers for this place. */
  readonly energyComing: boolean;
  readonly covers: PanelsCover | null;
  /** The size with the panels of the roofs this card does not lay, which `covers` counts too; `null` with none. */
  readonly togetherKwp: number | null;
  readonly lines: readonly PanelLineSaid[];
  /** The roofs on which nobody knows where people come up, named for that line. */
  readonly noWayUp: readonly RoofName[];
}
