import type {
  SteelUse,
  WalkFix,
  WalkId,
  WalkKindName,
  WalkMadeName,
  WalkOfferGroup,
  WalkOffersLook,
  WalkStart,
  WalksReach,
  WalkToRight,
  WalkWhere,
  WalkWhy,
} from '@raylinea/domain';

/**
 * What the walkways' list shows: each path offered, the free paths and a big
 * site's kinds as one line each, and the walkways the design has, each by what it is.
 */

export interface WalkOfferView {
  readonly key: string;
  readonly why: WalkWhy;
  readonly rows: readonly number[];
  readonly lengthM: number;
  readonly freeM: number | null;
  /** The gap is narrower than a busy walkway: "Only 0.78 m free here". */
  readonly narrow: boolean;
  readonly brings: number;
  readonly ticked: boolean;
  /** The market's way in from the roof door: its width and the rule's source (CEA 2023 in India). */
  readonly wayIn: {
    readonly widthM: number;
    readonly rails: boolean;
    readonly source: string;
  } | null;
  /** A way in out of a door or a hatch: "From the roof door"; any other starts at a way up. */
  readonly door: boolean;
  readonly kind: WalkKindName;
  readonly made: WalkMadeName | 'own';
  readonly widthM: number;
  readonly heightM: number | null;
  readonly fix: WalkFix;
  /** Seen beside a two-sided roof's ridge: the top path. */
  readonly ridge: boolean;
  /** Stairs were asked and have no room at either end: a ladder is offered. */
  readonly noStairs: boolean;
}

/**
 * Offers said together on one line with one tick: the free paths, which build nothing and are drawn on
 * the roof; on a big site, or where some are left out, the walkways of one kind.
 */
export interface WalkOfferGroupView {
  readonly group: WalkOfferGroup;
  /** The offers it holds that the design can take, each by its key. */
  readonly keys: readonly string[];
  /** Those found that the design has no room for. */
  readonly out: number;
  /** The length of those it holds. */
  readonly lengthM: number;
  /** Each one it holds runs between two rows. */
  readonly between: boolean;
  /** The narrowest free width between rows, where it is under a busy walkway's width. */
  readonly narrowM: number | null;
  /** How many of them get a ladder where stairs were asked: no room at either end. */
  readonly noStairs: number;
  /** Each one it holds is ticked. */
  readonly ticked: boolean;
  /** Its first offer, whose kind's line it says; `null` where none fits. */
  readonly first: WalkOfferView | null;
}

/** One line of the offers: a path by itself, or a group of them. */
export type WalkOfferLine =
  | { readonly kind: 'one'; readonly offer: WalkOfferView }
  | { readonly kind: 'group'; readonly group: WalkOfferGroupView };

export interface WalksOffersView {
  readonly look: WalkOffersLook;
  /** Offered by itself with the first steel: *Not now* stands in place of *Draw your own*. */
  readonly first: boolean;
  /** The paths that build something, each by itself (by kind on a big site), then the free paths as one. */
  readonly lines: readonly WalkOfferLine[];
  /** Every path found, those left out for room among them; and whether the way in is one. */
  readonly found: number;
  readonly wayIn: boolean;
  /** The offers ticked: what *Add these* adds. */
  readonly ticked: number;
  /** The most walkways a design keeps: what the line of those left out says. */
  readonly most: number;
  /**
   * The rows' panels and those in reach of the walkways laid and ticked, or of the floor, where the sheet
   * says it (a tall roof), else `null`; the reach, a start value.
   */
  readonly reach: WalksReach | null;
  readonly reachM: number;
  /** How often people come; `null` until asked. */
  readonly use: SteelUse | null;
  readonly start: WalkStart;
  /** Raised walkways offered: their rails both sides with closed ends, and stairs or a ladder up. */
  readonly raised: { readonly rails: boolean; readonly up: 'stairs' | 'ladder' } | null;
  /** The market names no walkway rule: "Check your country's rule". */
  readonly noRule: boolean;
  /** No walkway left to offer; how many panels are in reach is `reach`'s to say. */
  readonly none: boolean;
  /** The design takes no more walkways: none can be drawn. */
  readonly full: boolean;
  /** Worked out again for the walkways as they stand now: the old list stands, *Add* waits. */
  readonly refreshing: boolean;
  /** The newer list could not be worked out: said over the old one, with *Try again*; `null` otherwise. */
  readonly failed: (() => void) | null;
  /** The walkways the design has, listed from More over what is still offered: each opens its sheet. */
  readonly walks: readonly WalkListed[];
}

/** A walkway the design has, as the list from More names it. */
export interface WalkListed {
  readonly id: WalkId;
  readonly number: number;
  /** What it is, as its line names it: a path on the floor by what is built on it. */
  readonly said: WalkSaidAs;
  /** Where it runs, as it was offered. */
  readonly where: WalkWhere;
  /** What is to put right on it: its line says the first, and how many more. */
  readonly faults: readonly WalkToRight[];
}

/** A walkway's kind as it is named: a path on the floor by what is built on it, rails or a lifeline. */
export type WalkSaidAs = WalkKindName | 'path_rails' | 'path_lifeline';

/** What a walkway on the floor builds, as its sheet's foot names it; `null` where nothing is. */
export interface WalkBuilt {
  /** Its own rails: on both sides, one, or only at its ends. */
  readonly rails: 'both' | 'one' | 'ends' | null;
  /** Its toe boards, on the sides that have its own rail. */
  readonly toe: 'both' | 'one' | null;
  readonly posts: number;
  readonly lifeline: boolean;
}
