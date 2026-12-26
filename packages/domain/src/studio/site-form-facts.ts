import type { AreaRef, Coordinate } from '../format/areas';
import type { SupplyPhase } from '../format/supply-phase';
import type { CoordinateFault } from './coordinates';
import type { DesignMount } from './vocabulary';

/** What the Site details form holds, and every step it takes; `siteFormStep` decides what each one does. */

/** The two ways a place is given: an address searched for, or two typed numbers. */
export const SITE_LOCATION_MODES = ['address', 'coordinates'] as const;
export type SiteLocationMode = (typeof SITE_LOCATION_MODES)[number];

/** Why the location is not set: the typed numbers are not a place, or the place is not in the market. */
export type SiteLocationFault = CoordinateFault | 'outside_market';

/** A place a search found, as the company's market reads it. */
export interface FoundPlace {
  readonly address: string | null;
  readonly pin: Coordinate;
  /** The market's area the place lies in, or `null` when its region matched none. */
  readonly area: string | null;
  /** The area's own district the place lies in, or `null` when the map named none the market lists. */
  readonly district: string | null;
  /** `false`: outside the company's market. `null`: the search did not say. */
  readonly inMarket: boolean | null;
}

/** The district last said for the pin: by the map for the place it found, or by the person. */
export interface DistrictSaid {
  readonly district: string;
  /** The pin it was said for; `null` while the site had none. */
  readonly at: Coordinate | null;
  readonly fromPlace: boolean;
}

export interface SiteForm {
  readonly name: string;
  readonly mount: DesignMount;
  readonly mode: SiteLocationMode;
  readonly address: string;
  readonly latitude: string;
  readonly longitude: string;
  /** The place's own point, before the person moved the pin: where *Put it back* returns to. */
  readonly placed: Coordinate | null;
  /** The exact point of the roof or the land — the one fact a design cannot start without. */
  readonly pin: Coordinate | null;
  readonly fault: SiteLocationFault | null;
  /** Its district stands only while the pin is near the point it was said for (`districtSaid`). */
  readonly area: AreaRef | null;
  /** The area was filled from the found place: its field says so until the person changes it. */
  readonly areaFromPlace: boolean;
  readonly districtSaid: DistrictSaid | null;
  readonly utilityOperator: string | null;
  /** `null` until the person says it: the Wiring step works from it, so it is never guessed. */
  readonly supplyPhase: SupplyPhase | null;
  /** The sanctioned load as typed, in kW. */
  readonly sanctionedLoad: string;
  /**
   * How many saves have read it and found no load a site can have: its field says so from the first until
   * it is typed again, and takes the focus at each. 0 with nothing wrong.
   */
  readonly loadFaults: number;
}

export type SiteFormEvent =
  | { readonly kind: 'name-typed'; readonly name: string }
  | { readonly kind: 'mount-picked'; readonly mount: DesignMount }
  | { readonly kind: 'mode-picked'; readonly mode: SiteLocationMode }
  | { readonly kind: 'address-typed'; readonly address: string }
  | { readonly kind: 'place-found'; readonly place: FoundPlace }
  /** What a search says of the point the person typed or pasted: the pin stays theirs. */
  | { readonly kind: 'point-located'; readonly place: FoundPlace }
  | { readonly kind: 'coordinates-typed'; readonly latitude?: string; readonly longitude?: string }
  /** The two fields are read together: on Enter, or when the caret leaves the pair. */
  | { readonly kind: 'coordinates-read' }
  | { readonly kind: 'coordinates-pasted'; readonly point: Coordinate }
  | { readonly kind: 'pin-moved'; readonly point: Coordinate }
  | { readonly kind: 'pin-reset' }
  | { readonly kind: 'area-picked'; readonly area: string | null }
  /** One of the picked area's districts. */
  | { readonly kind: 'district-picked'; readonly district: string }
  | { readonly kind: 'operator-picked'; readonly operator: string | null }
  | { readonly kind: 'phase-picked'; readonly phase: SupplyPhase }
  | { readonly kind: 'load-typed'; readonly load: string }
  /** The load is read as the site is saved: one that is no load keeps the save back. */
  | { readonly kind: 'load-read' };
