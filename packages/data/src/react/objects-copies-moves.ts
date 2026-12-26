import {
  type GroundPoint,
  type GuideSpan,
  mirrorLinesOf,
  type ObjectRows,
  type ObjectsStepEvent,
  type ObjectsStepState,
  objectKindsListed,
  objectMoved,
  objectReseated,
  objectsAdded,
  objectsOf,
  objectTypesOf,
  type Roof,
  type RoofFacts,
  type RoofScene,
  type SightAt,
  type SiteObject,
  type StudioDocument,
  sideSpotAt,
} from '@raylinea/domain';
import { objectShadeOf, sunTakenMostOf } from '@raylinea/domain/studio-kernel';
import { useDeferredValue, useMemo } from 'react';
import { aKey } from '../client/creation-key';
import type { BestRests, ObjectsPreview } from './objects-preview';
import type { ObjectShadeCut } from './site-layer';

/**
 * Rows, Mirror and Best spot: each shows its glass copies first (`previewFor`); one act places them, one
 * Undo takes them back.
 */
export interface CopiesContext {
  readonly present: () => StudioDocument | null;
  readonly picked: () => SiteObject | null;
  readonly commit: (next: StudioDocument | null) => boolean;
  readonly dispatch: (event: ObjectsStepEvent) => void;
  readonly setRows: (rows: ObjectRows) => void;
  readonly preview: ObjectsPreview;
  readonly bestRests: BestRests | null;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
}

export function copiesMoves(context: CopiesContext) {
  const { present, picked, commit, dispatch, preview } = context;
  /** The glass copies made real: one Undo step. */
  const placed = (doc: StudioDocument, copies: readonly SiteObject[]) =>
    commit(
      objectsAdded(
        doc,
        copies.map((copy) => objectReseated(doc, { ...copy, id: aKey() }, context.facts)),
      ),
    );
  return {
    openRows: () => dispatch({ type: 'open_rows' }),
    setRows: context.setRows,
    placeRows: () => {
      const doc = present();
      if (doc === null || preview.job !== 'rows' || !preview.canPlace) return;
      if (placed(doc, preview.things)) dispatch({ type: 'close_panel' });
    },
    mirror: () => dispatch({ type: 'start', job: 'mirror' }),
    /** While Mirror waits: a tap on a roof side, the wall under it or a middle line shows the glass copy. */
    mirrorAt: (sight: SightAt) =>
      dispatch({ type: 'mirror_tap', at: sideSpotAt(context.scene, sight) }),
    bestSpot: () => {
      if (context.bestRests === null) dispatch({ type: 'start', job: 'best' });
    },
    /** The glass copy of Mirror or Best spot becomes real: one Undo step. */
    placePreview: () => {
      const doc = present();
      const object = picked();
      const [first] = preview.things;
      if (doc === null || object === null || first === undefined) return;
      const done =
        preview.job === 'best'
          ? commit(objectMoved(doc, object.id, { at: first.at, on: object.on ?? null }))
          : placed(doc, [first]);
      if (done) dispatch({ type: 'stop' });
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

/** A thing as the scene shows it: where it stands, its height, its foot above the datum, its roof. */
interface ThingStanding {
  readonly id: string;
  readonly at: GroundPoint;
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
  const footM = thing?.footM ?? 0;
  const heightM = thing?.height ?? 0;
  const on = thing?.roof ?? null;
  const id = found ? pickedId : null;
  const standing = useMemo(
    () => (id === null ? null : { id, at: { east, north }, footM, heightM, on }),
    [id, east, north, footM, heightM, on],
  );
  const later = useDeferredValue(standing);
  const { shown: drawn, levels } = roofs;
  const share = useMemo(() => {
    if (later === null || place === null) return null;
    const { id: _, ...rest } = later;
    return sunTakenMostOf({
      ...rest,
      ...{ roofs: drawn, levels, place },
      year: new Date().getUTCFullYear(),
    });
  }, [later, drawn, levels, place]);
  // Only the thing picked now: a share still worked for the one before is never shown on it.
  return standing === null || later?.id !== standing.id ? null : share;
}

/** No cut: one list for every render. */
export const NO_CUTS: readonly ObjectShadeCut[] = [];

/** What the step reads off the design each change: the + list's kinds, the shade cuts, the bar's Sun line. */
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
