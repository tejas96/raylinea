import {
  type LidarGap,
  type LidarStatus,
  levelAsDrawn,
  lidarGapOf,
  lidarStatusOf,
  type RoofFacts,
  type RoofName,
  readFitOf,
  roofNameOf,
  type StudioDocument,
  siteFarLineOf,
  truePlaceByOf,
} from '@raylinea/domain';
import {
  type BuildingScanFit,
  type DrawnBuilding,
  roofIsFlat,
  SCAN_REACH_M,
} from '@raylinea/domain/studio-kernel';
import type { LidarSheet } from './lidar-view';

/**
 * The roof whose sheet is open in LiDAR (LiDAR made simple) and where it stands
 * against the scan: its building, which Move and a drag take whole, and the facts its sheet says.
 */

/** The scan's level for a flat roof, as the fit read it clearly; `null` where it reads no roof, or unclearly. */
export function scanTopOf(fit: BuildingScanFit | null, id: string | undefined): number | null {
  const read = id === undefined ? undefined : fit?.reads[id];
  return read?.kind === 'roof' && read.clear ? levelAsDrawn(read, false) : null;
}

export interface LidarPicks {
  /** The roofs lit, by index: the sheet's building for an editor, its one roof for a reader. */
  readonly picked: readonly number[];
  /** The sheet's building, which Move takes whole; `undefined` with no sheet open. */
  readonly one: DrawnBuilding | undefined;
  readonly oneFit: BuildingScanFit | null;
  /** The roof whose sheet is open, against the scan, but its sunlight; `null` with none. */
  readonly sheet: Omit<LidarSheet, 'sun'> | null;
  /**
   * The roofs on the ground the system could not place, by index: an unclear read, no scan roof
   * under it, or its building past the reach. Each carries the warning mark.
   */
  readonly warned: readonly number[];
  /** Each roof's height against the scan, by index (L7); `null` with nothing to say or no reads yet. */
  readonly gaps: readonly (LidarGap | null)[];
}

/**
 * The roofs on the ground that ask a look: one the system could not place —
 * an unclear read, no scan roof under it, its building past the reach — or one standing far above
 * or below the scan's height, whose shade and sunlight are in doubt.
 */
function warnedOf(
  roofs: StudioDocument['roofs'],
  buildings: readonly DrawnBuilding[],
  fits: readonly BuildingScanFit[] | null,
  facts: RoofFacts,
  heightOf: (index: number) => number,
): number[] {
  if (fits === null) return [];
  return buildings.flatMap((building, i) => {
    const fit = fits[i];
    if (fit === undefined) return [];
    return building.roofs.filter((index) => {
      const roof = roofs[index];
      const read = fit.reads[roof?.id ?? ''];
      if (fit.beyondReach || read?.kind !== 'roof' || !read.clear) return true;
      // A height the system set from this read is the read's own: never far. Else the sheets' own
      // rule (`siteFarLineOf`), so the pin's mark and the sheet's line never disagree.
      return (
        roof?.height?.setBy === 'person' &&
        siteFarLineOf(readFitOf(read, heightOf(index), !roofIsFlat(roof, facts))) !== null
      );
    });
  });
}

/** Where the sheet's roof stands against the scan. */
function statusOf(
  index: number,
  fit: BuildingScanFit | null,
  fitsIn: boolean,
  roofs: StudioDocument['roofs'],
  flat: boolean,
  heightM: number,
): LidarStatus | null {
  const id = roofs[index]?.id ?? '';
  const read = fit?.reads[id] ?? null;
  const scanM = flat ? scanTopOf(fit, id) : null;
  // The one rule for the pin and the sheet (L7): a height the system set is the read's own.
  const systemHeight = roofs[index]?.height?.setBy === 'system';
  const heightOff = lidarGapOf({ flat, heightM, scanM, systemHeight })?.kind === 'gap';
  return lidarStatusOf({
    picked: 1,
    fitsIn,
    away: fit?.shift != null,
    heightOff,
    beyondM: fit?.beyondReach === true ? SCAN_REACH_M : null,
    shift: fit?.shift ?? null,
    scanHeightM: scanM,
    unclear: read?.kind === 'roof' && !read.clear,
    noScanRoof: read?.kind !== 'roof',
  });
}

/** Every roof's gap to the scan, by index (L7): the same rule the sheet's status reads. */
function gapsOf(
  roofs: StudioDocument['roofs'],
  buildings: readonly DrawnBuilding[],
  fits: readonly BuildingScanFit[] | null,
  facts: RoofFacts,
  heightOf: (index: number) => number,
): (LidarGap | null)[] {
  const gaps: (LidarGap | null)[] = roofs.map(() => null);
  if (fits === null) return gaps;
  buildings.forEach((building, i) => {
    const fit = fits[i] ?? null;
    for (const index of building.members) {
      const roof = roofs[index];
      if (roof === undefined || fit?.beyondReach === true) continue;
      gaps[index] = lidarGapOf({
        flat: roofIsFlat(roof, facts),
        heightM: heightOf(index),
        scanM: scanTopOf(fit, roof.id),
        systemHeight: roof.height?.setBy === 'system',
      });
    }
  });
  return gaps;
}

export function lidarPicksOf(input: {
  readonly document: StudioDocument | null;
  /** The design as kept, its places on every picture in: whose each place is reads it. */
  readonly places?: StudioDocument | null;
  /** The roof whose sheet is open; `null` with none. */
  readonly sheetRoof: number | null;
  readonly editable: boolean;
  readonly buildings: readonly DrawnBuilding[];
  readonly fits: readonly BuildingScanFit[] | null;
  readonly facts: RoofFacts;
  readonly heightOf: (index: number) => number;
}): LidarPicks {
  const { document, buildings, fits, sheetRoof: index } = input;
  const roofs = document?.roofs ?? [];
  const warned = warnedOf(roofs, buildings, fits, input.facts, input.heightOf);
  const gaps = gapsOf(roofs, buildings, fits, input.facts, input.heightOf);
  const one =
    index === null ? undefined : buildings.find((building) => building.members.includes(index));
  if (index === null || one === undefined || roofs[index] === undefined) {
    return { picked: [], one: undefined, oneFit: null, sheet: null, warned, gaps };
  }
  const oneFit = fits?.[buildings.indexOf(one)] ?? null;
  const roof = roofs[index];
  const flat = roofIsFlat(roof, input.facts);
  const heightM = input.heightOf(index);
  const name: RoofName = (document === null ? null : roofNameOf(document, index)) ?? {
    kind: 'roof',
    number: index + 1,
  };
  // A building past the scan's reach was read where it stands, not on its own roof: no range.
  const range = oneFit?.beyondReach === true ? null : (oneFit?.ranges[roof.id] ?? null);
  const read = oneFit?.reads[roof.id];
  // A place or a height of the person's: Back to automatic hands both back to the system.
  const ids = one.members.flatMap((at) => (roofs[at] === undefined ? [] : [roofs[at].id]));
  const kept = input.places ?? document;
  const mine =
    roof.height?.setBy === 'person' ||
    (kept !== null && ids.some((id) => truePlaceByOf(kept, id) === 'person'));
  return {
    picked: input.editable ? one.members : [index],
    one,
    oneFit,
    warned,
    gaps,
    sheet: {
      index,
      name,
      moves: one.members.length > 1 ? 'building' : 'roof',
      flat,
      heightM,
      range,
      scanM: read?.kind === 'roof' ? levelAsDrawn(read, !flat) : null,
      status: statusOf(index, oneFit, fits !== null, roofs, flat, heightM),
      mine,
    },
  };
}
