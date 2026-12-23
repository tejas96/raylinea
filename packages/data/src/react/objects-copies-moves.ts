import {
  type GroundPoint,
  type GuideSpan,
  type MirrorRefusal,
  mirroredOf,
  mirrorLinesOf,
  mirrorRefusalOf,
  mirrorRoofAt,
  type ObjectRows,
  type ObjectsStepEvent,
  type ObjectsStepState,
  objectKeepClearOf,
  objectKindsListed,
  objectMoved,
  objectReseated,
  objectSpotAt,
  objectsAdded,
  objectsOf,
  objectTypesOf,
  type Roof,
  type RoofScene,
  rowsCount,
  rowsOf,
  rowsUntaken,
  type SightAt,
  type SiteObject,
  type StudioDocument,
} from '@raylinea/domain';
import { bestSpotOf, objectShadeOf, sunTakenMostOf } from '@raylinea/domain/studio-kernel';
import { useDeferredValue, useMemo } from 'react';
import { aKey } from '../client/creation-key';
import type { ObjectShadeCut } from './site-layer';

/**
 * Rows, Mirror and Best spot (chunk 5): each shows its glass copies first; one act
 * places them, one Undo takes them back.
 */
export interface CopiesContext {
  readonly present: () => StudioDocument | null;
  readonly picked: () => SiteObject | null;
  readonly commit: (next: StudioDocument | null) => boolean;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  readonly rows: ObjectRows;
  readonly setRows: (rows: ObjectRows) => void;
  readonly preview: readonly SiteObject[];
  readonly setPreview: (preview: readonly SiteObject[]) => void;
  /** Mirror's tap refused, and why; `null` lets go of it. */
  readonly setRefused: (refused: MirrorRefusal | null) => void;
  readonly scene: RoofScene;
  readonly place: { readonly latitude: number; readonly longitude: number } | null;
}

/** The copies rows would make now, as glass: none where a thing of its kind already stands. */
export function rowsPreview(
  object: SiteObject,
  rows: ObjectRows,
  document: StudioDocument | null,
): SiteObject[] {
  const ids = Array.from({ length: rowsCount(rows) }, (_, i) => `ghost:${i}`);
  return rowsUntaken(rowsOf(object, rows, ids), document === null ? [] : objectsOf(document));
}

export function copiesMoves(context: CopiesContext) {
  const { present, picked, commit, dispatch, setPreview } = context;
  const roofOf = (object: SiteObject): readonly GroundPoint[] | null =>
    present()?.roofs.find((roof) => roof.id === object.on)?.corners ?? null;
  return {
    openRows: () => {
      const object = picked();
      if (object === null) return;
      dispatch({ type: 'open_rows' });
      setPreview(rowsPreview(object, context.rows, present()));
    },
    setRows: (rows: ObjectRows) => {
      const object = picked();
      context.setRows(rows);
      if (object !== null) setPreview(rowsPreview(object, rows, present()));
    },
    placeRows: () => {
      const doc = present();
      const object = picked();
      if (doc === null || object === null) return;
      const ids = Array.from({ length: rowsCount(context.rows) }, () => aKey());
      const copies = rowsUntaken(rowsOf(object, context.rows, ids), objectsOf(doc)).map((copy) =>
        objectReseated(doc, copy),
      );
      if (copies.length === 0) return;
      if (commit(objectsAdded(doc, copies))) {
        setPreview([]);
        dispatch({ type: 'close_panel' });
      }
    },
    mirror: () => {
      setPreview([]);
      context.setRefused(null);
      dispatch({ type: 'start', job: 'mirror' });
    },
    /**
     * While Mirror waits: a tap on a roof side or a middle line shows the glass copy — across the
     * thing's own roof, or for a thing on the ground the roof tapped or nearest. A copy that would
     * not stand where the thing does is refused, and the pill says why.
     */
    mirrorAt: (sight: SightAt) => {
      const doc = present();
      const object = picked();
      const spot = objectSpotAt(context.scene, sight);
      if (doc === null || object === null || spot === null) return;
      const own = roofOf(object);
      const roofs = doc.roofs.map((roof) => roof.corners);
      const across = own ?? roofs[mirrorRoofAt(roofs, spot.at) ?? -1] ?? null;
      if (across === null) return;
      const copy = mirroredOf(object, across, spot.at, 'ghost:mirror');
      const refused = mirrorRefusalOf(copy, own, roofs);
      context.setRefused(refused);
      setPreview(refused === null ? [copy] : []);
    },
    bestSpot: () => {
      const object = picked();
      const corners = object === null ? null : roofOf(object);
      if (object === null || corners === null || context.place === null) return;
      dispatch({ type: 'start', job: 'best' });
      const best = bestSpotOf({
        at: object.at,
        halfWidth: object.width.metres / 2,
        halfDepth: object.depth.metres / 2,
        heightM: object.height.metres,
        keepClearM: objectKeepClearOf(object),
        roof: corners,
        place: context.place,
        year: new Date().getUTCFullYear(),
      });
      setPreview(best === null ? [] : [{ ...object, id: 'ghost:best', at: best }]);
    },
    /** The glass copies of Mirror or Best spot become real: one Undo step. */
    placePreview: () => {
      const doc = present();
      const object = picked();
      const [first] = context.preview;
      if (doc === null || object === null || first === undefined) return;
      const next =
        first.id === 'ghost:best'
          ? objectMoved(doc, object.id, { at: first.at, on: object.on ?? null })
          : objectsAdded(doc, [objectReseated(doc, { ...first, id: aKey() })]);
      if (commit(next)) {
        setPreview([]);
        context.setRefused(null);
        dispatch({ type: 'stop' });
      }
    },
  };
}

/** No line to draw: one list for every render. */
const NO_LINES: readonly GuideSpan[] = [];

/**
 * What Mirror can be tapped on while it waits: the middle lines of the thing's own roof, or of every
 * roof for a thing on the ground.
 */
export function mirrorGuidesOf(
  document: StudioDocument | null,
  state: ObjectsStepState,
): readonly GuideSpan[] {
  const pick = state.picked;
  if (document === null || state.job?.kind !== 'mirror' || pick?.kind !== 'placed') return NO_LINES;
  const object = objectsOf(document).find((each) => each.id === pick.id);
  if (object === undefined) return NO_LINES;
  const roofs = document.roofs.filter((roof) => object.on === undefined || roof.id === object.on);
  return roofs.flatMap((roof) => mirrorLinesOf(roof.corners));
}

/** A thing as the scene shows it: where it stands, its size, its foot above the datum, its roof. */
interface ThingStanding {
  readonly id: string;
  readonly at: GroundPoint;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly footM: number;
  readonly roof: number | null;
}

/**
 * The most of one roof's yearly sun the picked thing takes, wherever it stands — on a roof, on the
 * ground beside one, found by the scan (frames 14, 15). Worked out behind the frames a drag or a
 * slide draws (`useDeferredValue`), so the thing in hand never waits for the year's sun.
 */
export function useSunTaken(
  pickedId: string | null,
  shown: readonly ThingStanding[],
  roofs: { readonly shown: readonly Roof[]; readonly levels: RoofScene['levels'] },
  place: { readonly latitude: number; readonly longitude: number } | null,
): number | null {
  const thing = pickedId === null ? undefined : shown.find((each) => each.id === pickedId);
  const found = thing !== undefined;
  const east = thing?.at.east ?? 0;
  const north = thing?.at.north ?? 0;
  const width = thing?.width ?? 0;
  const depth = thing?.depth ?? 0;
  const footM = thing?.footM ?? 0;
  const heightM = thing?.height ?? 0;
  const on = thing?.roof ?? null;
  const id = found ? pickedId : null;
  const standing = useMemo(
    () => (id === null ? null : { id, at: { east, north }, width, depth, footM, heightM, on }),
    [id, east, north, width, depth, footM, heightM, on],
  );
  const later = useDeferredValue(standing);
  const { shown: drawn, levels } = roofs;
  const share = useMemo(() => {
    if (later === null || place === null) return null;
    const { id: _, width: w, depth: d, ...rest } = later;
    return sunTakenMostOf({
      ...rest,
      ...{ halfWidth: w / 2, halfDepth: d / 2, roofs: drawn, levels, place },
      year: new Date().getUTCFullYear(),
    });
  }, [later, drawn, levels, place]);
  // Only the thing picked now: a share still worked for the one before is never shown on it.
  return standing === null || later?.id !== standing.id ? null : share;
}

/** No cut: one list for every render. */
export const NO_CUTS: readonly ObjectShadeCut[] = [];

/** What the step reads off the design each change: the + list's kinds, the shade cuts, the Sun label. */
export function useObjectsReads(
  state: ObjectsStepState,
  document: StudioDocument | null,
  scene: RoofScene,
  input: {
    readonly sunOpen: boolean;
    readonly place: { readonly latitude: number; readonly longitude: number } | null;
    readonly shownRoofs: readonly Roof[];
    /** The things as the scene shows them, and the picked one's id. */
    readonly shown: readonly ThingStanding[];
    readonly pickedId: string | null;
  },
) {
  // The + list's tiles, or the types of the kind it asks about (a water tank's).
  const kinds = useMemo(
    () =>
      state.types === null
        ? objectKindsListed(state.tab, state.recent)
        : (objectTypesOf(state.types) ?? []),
    [state.tab, state.recent, state.types],
  );
  const objects = document?.objects;
  const shadeCuts = useMemo(
    () =>
      document === null || (objects?.length ?? 0) === 0
        ? NO_CUTS
        : objectShadeOf(document, scene).cuts,
    [document, objects, scene],
  );
  const roofs = useMemo(
    () => ({ shown: input.shownRoofs, levels: scene.levels }),
    [input.shownRoofs, scene.levels],
  );
  const sunShare = useSunTaken(
    input.sunOpen ? input.pickedId : null,
    input.shown,
    roofs,
    input.place,
  );
  return { kinds, shadeCuts, sunShare };
}
