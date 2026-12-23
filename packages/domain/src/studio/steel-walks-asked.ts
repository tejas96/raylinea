import type { SteelMarketFacts } from '../format/steel-facts';
import type { SteelUse, SteelWalk } from './steel-ground';
import { type WalkDraft, type WalkOffersLook, walkLookOf } from './steel-walks-drafts';
import type { WalkKindName } from './steel-walks-kinds';
import type { WalkWhy } from './steel-walks-lanes';
import type { WalkLookSite, WalkSite } from './steel-walks-site';

/**
 * What the walkways offered are asked with, and what comes back (`T-M05-005`): the index reads these;
 * the offers themselves are worked out in the studio's Web Worker (`walkOffersOf`, on the kernel).
 */

export interface WalkOffer {
  /** Stays the same while the roof and its rows do: a tick follows it. */
  readonly key: string;
  readonly why: WalkWhy;
  readonly rows: readonly number[];
  readonly lengthM: number;
  /** Between two rows: the free width there. */
  readonly freeM: number | null;
  /** The panels it brings in reach that the ones before it leave out. */
  readonly brings: number;
  /** The market's way in from the roof door, with its own width and rails (CEA 2023 in India). */
  readonly wayIn: boolean;
  readonly draft: WalkDraft;
}

/** How the offers are said: a path that builds nothing is one of the free paths; any other, by its kind. */
export type WalkOfferGroup = 'free' | WalkKindName;

export interface WalkOffers {
  /** Only as many as the design can still take: those that build something first, then free paths. */
  readonly offers: readonly WalkOffer[];
  /** The paths found that the design has no room for, by group. */
  readonly out: Readonly<Partial<Record<WalkOfferGroup, number>>>;
  readonly look: WalkOffersLook;
}

/** The site's panels, and those that lie in reach of walkways or of the floor round their own row. */
export interface WalksReach {
  readonly panels: number;
  readonly inReach: number;
}

export interface WalkAsk {
  readonly site: WalkSite;
  readonly walkway: SteelMarketFacts['walkway'];
  readonly reachM: number;
  readonly headRoomM: number;
  /** A person's room round a tank or a hatch. */
  readonly clearM: number;
  readonly use: SteelUse | undefined;
  /** The walkways the design has: what they cover is not offered again. */
  readonly walks: readonly SteelWalk[];
}

/** A walkway that builds nothing: on the floor itself, no rail, no toe board, no lifeline. */
export function walkOfferGroupOf(walk: WalkDraft): WalkOfferGroup {
  const { left, right, start, end, toe } = walk.edges;
  const railed = [left, right, start, end].some((edge) => edge === 'rail') || toe.left || toe.right;
  const free = walk.kind === 'path' && !railed && walk.wires === undefined;
  return free ? 'free' : (walk.kind as WalkKindName);
}

/** How the walkways of a site are offered: by its first roof with rows, and whether any row is tall. */
export function walkOffersLookOf(site: WalkLookSite): WalkOffersLook {
  const lead = site.roofs.find((roof) => site.rows.some((row) => row.on === roof.id));
  return lead === undefined
    ? 'floor'
    : walkLookOf(
        lead,
        site.rows.some((row) => row.tall),
      );
}
