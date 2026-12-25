import {
  type RoofFacts,
  type StructureFoot,
  type StudioDocument,
  steelLooksOf,
  type WalkLookSite,
  type WalkOffers,
  walkLookAsks,
  walkLookOf,
  walkOffersLookOf,
} from '@raylinea/domain';
import type { WalksPage } from './steel-walks-page';

/**
 * When the Structure step's walkways are read, offered and shown: their foot
 * open, the step at rest, the first offer asked — never again once put off with *Not now*, on this visit
 * or kept in the design from an earlier one — and All steel, where a put-off offer waits, said once.
 */

/** Where the walkways stand in the step, as their gates read it. */
export interface WalksAt {
  readonly here: boolean;
  /** Another step draws the walkways that stand: Wiring, where an inverter may be in the way of one. */
  readonly shown: boolean;
  readonly editable: boolean;
  readonly foot: StructureFoot | null;
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  /** The card stands: nothing else is offered over it. */
  readonly cardShown: boolean;
}

/** The offer holds the foot by itself: paths to offer, on a roof no one may walk without one. */
export const offersOwnFoot = (offers: WalkOffers | null): boolean =>
  offers !== null && offers.offers.length > 0 && walkLookAsks(offers.look);

/**
 * The first offer stands by itself: asked, with its paths in, or — on a site whose look asks for one —
 * saying it could not work them out, and waiting there while *Try again* asks.
 */
export const firstOfferShown = (
  asked: boolean,
  read: {
    readonly offers: WalkOffers | null;
    readonly failed: unknown;
    readonly retrying: boolean;
  },
  look: WalkLookSite | null,
): boolean =>
  asked &&
  (offersOwnFoot(read.offers) ||
    (read.offers === null && (read.failed !== null || read.retrying) && firstOfferStands(look)));

/** The first offer may stand by itself on this site: its look asks a walkway to every row. */
export const firstOfferStands = (site: WalkLookSite | null): boolean =>
  site !== null && walkLookAsks(walkOffersLookOf(site));

/** A put-off offer still waits in All steel: some row stands tall, or on a floor no one stands on. */
export function walksWaitOn(site: WalkLookSite | null): boolean {
  const roofs = new Map((site?.roofs ?? []).map((roof) => [roof.id, roof]));
  return (site?.rows ?? []).some((row) => {
    const roof = roofs.get(row.on);
    return roof !== undefined && walkLookAsks(walkLookOf(roof, row.tall));
  });
}

/** The gates: the first offer is asked at rest, to a person who may change it, over steel its roofs hold, with no walkway. */
export function walksGatesOf(at: WalksAt, page: WalksPage) {
  const { here, editable, document, facts } = at;
  const steel = document?.steel;
  const footOpen = here && at.foot?.kind === 'walks';
  const atRest = here && at.foot === null && !at.cardShown;
  const putOff = page.declined || steel?.walkLater === true;
  const anyWalk = (steel?.walks.length ?? 0) > 0;
  // Rows their roof does not hold get another frame first, where it takes one: the offer would lay paths by
  // legs that go, and a walkway's own line would stand over the frames. Its fault still counts in More.
  const held =
    document === null ||
    !steelLooksOf(document, facts).some((note) => note.kind === 'hold' && note.fits);
  const firstAsked = atRest && editable && steel !== undefined && !anyWalk && !putOff && held;
  const later = putOff && !anyWalk;
  // The roofs are read for the rows a put-off offer waits at only while All steel stands open.
  const rowsOpen = here && at.foot?.kind === 'rows';
  return {
    footOpen,
    atRest,
    firstAsked,
    held,
    // The whole site, panels and legs with it, while the walkways' foot is open, and in every step while
    // a walkway stands, so a rod or a row moved into it there counts at once; to ask the first offer or
    // keep a put-off one, only how the roofs ask for walkways.
    needed: footOpen ? steel !== undefined : anyWalk,
    looked: here && steel !== undefined && (firstAsked || (later && rowsOpen)),
    sheetOffers: footOpen && page.sheet?.kind === 'offers',
    later,
  };
}
