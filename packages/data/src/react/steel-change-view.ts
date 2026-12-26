import type { CardFrame, CodeSizes, SteelHoldsShown, SteelLegsAre } from '@raylinea/domain';
import type { SteelTileFigures } from './steel-figures-view';
import type { SteelLengthView } from './steel-sizes-view';

/** The card's two tiles over steel that stands (`M18`): *As now* and *Fewer legs*. */
export const STEEL_LEADS = ['now', 'fewer'] as const;
export type SteelLead = (typeof STEEL_LEADS)[number];

/** What the yes over steel that stands says, and whether it waits (`M18`). */
export type SteelChangeYes =
  /**
   * The yes would write the steel as it stands — *As now* the lead, with nothing to take back (the rows
   * changed by hand kept, or none) — so there is no yes to press: it waits.
   */
  | { readonly kind: 'same' }
  /** "Change 46 to 52 legs". */
  | { readonly kind: 'legs'; readonly from: number; readonly to: number }
  /** *As now* with *Keep the rows I changed* off: the yes takes those rows back. */
  | { readonly kind: 'back'; readonly rows: number }
  /** As many legs, or the new steel not made yet: the card's own yes. */
  | { readonly kind: 'use' };

/**
 * The steel as it stands with its legs moved apart (`M18`, *Fewer legs*): at the legs apart at most the
 * card is set to, else at the most before a sag rod.
 */
export interface SteelFewerView extends SteelTileFigures {
  readonly metres: number;
  /**
   * At the most before a sag rod it is *Fewer legs* by name; at a spacing set on the card, its legs
   * against now once both are made, before that named by its spacing alone.
   */
  readonly legsAre: SteelLegsAre;
  /**
   * Why it stands grey, never the card's `lead`: `fewest`, the most before a sag rod takes no leg away
   * ("Already the fewest legs"); `same`, the spacings set move no leg on any table and nothing else
   * changes, so the yes keeps the steel as it stands and *As now* is the lead.
   */
  readonly off: 'fewest' | 'same' | null;
}

/**
 * The card over steel that stands ("Change the steel?"): *As now* first and picked when the card opens,
 * *Fewer legs* beside it, the legs apart at most the new steel takes, and what the yes says.
 */
export interface SteelChangeView {
  /**
   * The steel as it stands: its frame, and its figures (`null` while the maker works; `failed` where it
   * could not make it, so *As now* says so and the other frames stay to pick).
   */
  readonly now: SteelTileFigures & {
    readonly frame: CardFrame | null;
    /**
     * Rows shown here lose what a hand changed on them, so the yes makes the same frame new and the tile
     * says that steel, beside what `stands` there now (`null` until it is made). `null` where no row loses
     * any.
     */
    readonly anew: {
      readonly stands: (SteelHoldsShown & Pick<SteelTileFigures, 'kg'>) | null;
    } | null;
  };
  /**
   * The lead whose steel the yes writes: `now`, the steel as it stands as the yes keeps it — picked, or
   * where only spacings are set and they move no leg on any table; `fewer`, *Fewer legs*, never while it
   * stands grey.
   * `null`: the yes writes the picks together, which are neither (`CardLeads.lead`).
   */
  readonly lead: SteelLead | null;
  /**
   * The lead the rows shown stand on, whose tile is the picked one: on a line among several that line's
   * own, so a line nobody touched stays *As now* while another takes a frame; else `lead`.
   */
  readonly shown: SteelLead | null;
  /** Each line's own lead, by its key (`CardLeads.lines`): its share of that lead is what it says. */
  readonly lines: Readonly<Record<string, SteelLead>>;
  /** `null` where the steel stands on no legs, so their spacing changes nothing. */
  readonly fewer: SteelFewerView | null;
  readonly yes: SteelChangeYes;
  /**
   * The legs apart at most the line the card acts on takes (*Now*: what its rows stand at); `hand`: set
   * on the card. `null` where a spacing moves no leg: with several roofs and none open, or where the
   * roof's frame stands on no legs.
   */
  readonly span: (SteelLengthView & { readonly now: number }) | null;
  /**
   * The lead that weighs least among the open line's tiles that may be picked, once every weight shows
   * (*Lightest*); `null`: a frame's own tile does.
   */
  readonly lightest: SteelLead | null;
  /** Each lead's sections against the market's table for their height, as a tile's (`SteelTile.sizes`). */
  readonly sizes: Readonly<Record<SteelLead, CodeSizes | null>>;
}

/** The card over steel that stands as the step works it out, before its tiles are weighed. */
export type SteelChangeMade = Omit<SteelChangeView, 'lightest' | 'sizes'>;
