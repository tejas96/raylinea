import type { StudioDocument } from './document';
import { roofKindOf } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import {
  heightFromFloors,
  type SiteDataGap,
  type SiteDataSource,
  type SiteDataStamp,
} from './site-data';
import type { SiteFit, SiteReads } from './site-heights';

/**
 * What the bar says of the site's data, one thing at a time, in a short line
 * that never holds the person up: the data the heights came from, however old, said once; that a
 * drawn roof has no building under it, so its height is theirs to set; how many floors, where there
 * is no data at all; or which source did not answer. Nothing before a roof is drawn. Nothing is
 * asked: the data's heights stand, and a person changes any of them.
 */
export type SiteSay =
  /** "Heights from Google's data of Oct 2025": nothing to press, it goes by itself. */
  | { readonly kind: 'from_data'; readonly dataOn: string | null }
  /** A drawn roof has no building under it in the data: its height is set in its sheet. */
  | { readonly kind: 'no_building' }
  /** The floors chips: G, G+1, G+2, G+3+. */
  | { readonly kind: 'floors' }
  /** "Google's height data did not answer. Heights are estimates." — with Try again. */
  | { readonly kind: 'not_answered' }
  /** "Heights updated from Google's newer data. Your own values are kept." */
  | { readonly kind: 'updated' };

/** The roofs a floors tap sets: on the ground, neither a hole nor a dormer. */
const floorsRoofs = (document: StudioDocument) =>
  document.roofs.flatMap((roof, index) => {
    const kind = roofKindOf(roof);
    return roof.on === undefined && kind !== 'hole' && kind !== 'dormer' ? [index] : [];
  });

export interface SiteSayFacts {
  readonly document: StudioDocument;
  readonly source: SiteDataSource;
  readonly gaps: readonly SiteDataGap[];
  readonly reads: SiteReads | null;
  /** The data the design's heights were made from, as it was saved before this opening. */
  readonly stampBefore?: SiteDataStamp;
}

export function siteSayOf(input: SiteSayFacts): SiteSay | null {
  const { document } = input;
  if (document.roofs.length === 0) return null;
  // A person who set the floors, or every roof's height, has answered what the bar would ask.
  const floorsAsked =
    document.site?.floors === undefined &&
    floorsRoofs(document).some((index) => document.roofs[index]?.height?.setBy !== 'person');
  return input.source === 'google_solar' ? googleSay(input) : noGoogleSay(input, floorsAsked);
}

/** Google may have heights here and did not say: asked again later, it may answer. */
export const heightsUnanswered = (gaps: readonly string[]): boolean =>
  gaps.includes('heights_not_answered' satisfies SiteDataGap) ||
  gaps.includes('capped' satisfies SiteDataGap);

/** Where Google has no heights: which source did not answer, else the floors. */
function noGoogleSay(input: SiteSayFacts, floorsAsked: boolean): SiteSay | null {
  if (heightsUnanswered(input.gaps)) {
    return { kind: 'not_answered' };
  }
  return floorsAsked ? { kind: 'floors' } : null;
}

/** With Google's heights: a roof with no building under it, newer data, else the data's date. */
function googleSay(input: SiteSayFacts): SiteSay | null {
  // What the heights on the screen are made from: newer data may be read and not laid in.
  const laid = input.document.site?.dataStamp;
  const noBuilding = Object.values(input.reads?.roofs ?? {}).some(
    (read) => read.kind === 'no_building',
  );
  if (noBuilding) return { kind: 'no_building' };
  if (laid === undefined) return null;
  const { dataOn } = laid;
  const before = input.stampBefore?.dataOn ?? null;
  if (before !== null && dataOn !== null && dataOn > before) return { kind: 'updated' };
  return { kind: 'from_data', dataOn };
}

/**
 * A floors tap (G, G+1, G+2, G+3): every roof on the ground stands at the plinth and its storeys,
 * the person's value — the data never replaces it; a reset hands the roof back.
 */
export function floorsSet(
  document: StudioDocument,
  floorsAbove: number,
  facts: RoofFacts,
): StudioDocument {
  const metres = heightFromFloors(floorsAbove, {
    plinthHeightM: facts.plinthHeightM,
    storeyHeightM: facts.storeyHeightM,
  });
  const set = new Set(floorsRoofs(document));
  return {
    ...document,
    roofs: document.roofs.map((roof, index) =>
      set.has(index) ? { ...roof, height: { metres, setBy: 'person', tier: 'estimated' } } : roof,
    ),
    site: { ...document.site, floors: floorsAbove },
  };
}

/**
 * A roof this far from the map's height stands at a wrong height, or its building changed: the
 * shade worked for it is in doubt. Under it the shade at a roof's middle does not move; at twice
 * it, a winter morning's shade is 40 minutes off.
 */
export const FAR_FROM_MAP_M = 1.5;

/**
 * The one line the roof's sheet says of the map: the roof off the map's building, its
 * read unclear, or the map far above or below the roof.
 */
export type SiteFitLine = 'off' | 'unclear' | 'above' | 'below';

/** The line, with the fit it is said of. */
export type SiteFitSaid =
  | { readonly off: true; readonly line: 'off' }
  | (Extract<SiteFit, { readonly off: false }> & { readonly line: Exclude<SiteFitLine, 'off'> });

/**
 * A roof off the map's building is said first, with the way to line the picture up: the map's
 * height there is not the roof's, so it is never offered. Then the map far above or below the roof,
 * with the map's height to use — where that height is one to trust: a clear read, or a flat deck's
 * level. Else an unclear read is said. How far the scan sits from a roof near it is LiDAR's to
 * show, where the two stand together.
 */
export function siteFitSaidOf(fit: SiteFit | null): SiteFitSaid | null {
  if (fit === null) return null;
  if (fit.off) return { off: true, line: 'off' };
  if ((fit.clear || fit.level) && Math.abs(fit.byM) >= FAR_FROM_MAP_M) {
    return { ...fit, line: fit.byM > 0 ? 'above' : 'below' };
  }
  return fit.clear ? null : { ...fit, line: 'unclear' };
}

/** That line alone. */
export const siteFitLineOf = (fit: SiteFit | null): SiteFitLine | null =>
  siteFitSaidOf(fit)?.line ?? null;

/** The lines that say the map stands far from the roof: the roof's shade is in doubt. */
export type SiteFarLine = Exclude<SiteFitLine, 'off' | 'unclear'>;
export const siteFarLineOf = (fit: SiteFit | null): SiteFarLine | null => {
  const line = siteFitLineOf(fit);
  return line === 'above' || line === 'below' ? line : null;
};
