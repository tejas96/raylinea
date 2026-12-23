'use client';
import type { RoofScene } from '@raylinea/domain';
import {
  type Coordinate,
  coordinateOf,
  type GroundPoint,
  groundOf,
  type History,
  historyAfter,
  ROAD_VIEW_START,
  type RoadPanel,
  type RoadPhoto,
  type RoadSide,
  roadAsks,
  roadHintShows,
  roadHouseMiddle,
  roadLinedUp,
  roadLineUpCleared,
  roadLineUpMovedM,
  roadLineUpNudged,
  roadLineUpOf,
  roadNoteOf,
  roadPhotoShown,
  roadViewAfter,
  type SiteLineUp,
  type StudioDocument,
} from '@raylinea/domain';
import { streetLevelAt } from '@raylinea/domain/studio-kernel';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { roadDrawOf } from './road-draw';
import { roadPanelsOf } from './road-panels-of';
import type { RoadPhotoFound, RoadRoofEdge, RoadScreen } from './road-screen-view';
import {
  roadAimOf,
  roadDrawnShift,
  roadEdgesOf,
  roadGroundOf,
  roadHouseOf,
  roadPhotosFound,
} from './road-view-facts';
import { useStableMoves } from './stable-moves';
import type { StudioPicture } from './studio-document-state';
import { useRoadResort } from './use-road-resort';

/** Arrow keys pressed this close together are one Undo step, as the picture's line-up joins them. */
const KEYS_JOIN_MS = 600;
const NO_EDGES: readonly RoadRoofEdge[] = [];
const NO_PANELS: readonly RoadPanel[] = [];
const ORIGIN: Coordinate = { latitude: 0, longitude: 0 };

/**
 * The road view's state and moves. The screen opens the provider's viewer and
 * tells what it found; this hook picks the photo for each side (`roadPhotosFound`), holds the
 * line-up live under a drag, and saves it once — one Undo step, joined for arrow keys pressed close
 * together. It lives where `roadViewHasPlace` says: elsewhere it closes.
 */
export function useRoadView(input: {
  readonly document: StudioDocument | null;
  readonly latest: { current: History<StudioDocument> | null };
  readonly change: (next: History<StudioDocument>) => void;
  readonly editable: boolean;
  /** The view in hand is one the road view lives in (`roadViewHasPlace`). */
  readonly here: boolean;
  readonly picture: StudioPicture;
  readonly pin: Coordinate | null;
  /** The model as drawn: its roofs' top edges are what the photo shows. */
  readonly model: { readonly scene: RoofScene };
  readonly site: {
    readonly grids: Parameters<typeof roadGroundOf>[0];
    /** How far the height map is moved onto the picture. */
    readonly lineUp: SiteLineUp;
  };
}): RoadScreen {
  const { document, latest, change, editable, here, picture, pin, site } = input;
  const { scene } = input.model;
  const [road, act] = useReducer(roadViewAfter, ROAD_VIEW_START);
  const [preview, setPreview] = useState<SiteLineUp | null>(null);
  const [walked, setWalked] = useState<RoadPhoto | null>(null);
  const open = road.open !== 'closed';
  // Read only while the road view is open: closed, a roof dragged or a height slid draws nothing
  // of it again.
  const edges = useMemo(
    () => (open && document !== null ? roadEdgesOf(document, scene) : NO_EDGES),
    [open, document, scene],
  );
  const panels = useMemo(
    () => (open && document !== null ? roadPanelsOf(document, scene) : NO_PANELS),
    [open, document, scene],
  );
  const roofs = useMemo(() => roadHouseOf(edges), [edges]);
  const house = useMemo(() => roadHouseMiddle(roofs), [roofs]);
  // Before a roof stands the photos are found round the site's pin (`roadHouseOf`).
  const roofless = edges.length === 0;
  const hasRoof = (document?.roofs.length ?? 0) > 0;
  // Lining up moves the design on the photo: a roof must stand for there to be one.
  const linesUp = editable && hasRoof;
  const drawnShift = useMemo(() => roadDrawnShift(open ? document : null), [open, document]);
  const offered = pin !== null;
  // Beside a map that is not the provider's own, its photo may not stand: it opens big.
  const bigOnly = picture.kind !== 'sky';
  const ground = useMemo(() => roadGroundOf(site.grids), [site.grids]);
  const origin = pin ?? ORIGIN;
  const toGround = useMemo(() => (point: Coordinate) => groundOf(origin, point), [origin]);
  const toCoordinate = useMemo(() => (point: GroundPoint) => coordinateOf(origin, point), [origin]);

  // It lives in the top view and the 3D view, on a design with a pin: anything else closes it.
  useEffect(() => {
    if (open && (!here || !offered)) act({ kind: 'close' });
  }, [open, here, offered]);
  // The design left its own picture, or took one: the view that may show follows.
  useEffect(() => {
    if (road.open === 'beside' && bigOnly) act({ kind: 'big' });
  }, [road.open, bigOnly]);
  // A reader, an editor who lost the turn, or a design whose last roof went lines nothing up: the
  // sheet closes, what moved stays.
  useEffect(() => {
    if (road.lining && !linesUp) {
      setPreview(null);
      act({ kind: 'line_up_done' });
    }
  }, [road.lining, linesUp]);

  const saved = roadLineUpOf(document?.site);
  const lineUp = preview ?? saved;
  const linedUp = document?.site?.roadLineUp !== undefined;
  const keys = useRef<{
    base: History<StudioDocument>;
    made: History<StudioDocument>;
    at: number;
  } | null>(null);
  const mapShift = site.lineUp;

  const sortedRound = (photos: readonly RoadPhotoFound[]) =>
    roadPhotosFound({ photos, roofs, edges, ground, mapShift, toGround });
  const sorting = useRoadResort({ open, roofless, photos: road.photos, sort: sortedRound, act });

  const moves = useStableMoves({
    toggle: () => {
      if (road.open !== 'closed') act({ kind: 'close' });
      else if (offered) act({ kind: 'open', big: bigOnly });
    },
    close: () => {
      setPreview(null);
      act({ kind: 'close' });
    },
    big: () => act({ kind: 'big' }),
    beside: () => {
      if (!bigOnly) act({ kind: 'beside' });
    },
    side: (side: RoadSide) => {
      setWalked(null);
      act({ kind: 'side', side });
    },
    found: (photos: readonly RoadPhotoFound[]) => {
      setWalked(null);
      sorting.found(photos);
    },
    failed: () => act({ kind: 'photos', photos: { kind: 'failed' }, first: null }),
    retry: () => act({ kind: 'retry' }),
    walked: (photo: RoadPhotoFound) => setWalked({ id: photo.id, ...toGround(photo) }),
    lineUp: () => {
      if (linesUp) act({ kind: 'line_up' });
    },
    done: () => {
      setPreview(null);
      act({ kind: 'line_up_done' });
    },
    drag: (to: SiteLineUp | null, done: boolean) => {
      const now = latest.current;
      if (!linesUp || now === null || !road.lining || to === null) {
        setPreview(null);
        return;
      }
      if (!done) {
        setPreview(to);
        return;
      }
      setPreview(null);
      const next = roadLinedUp(now.present, to);
      if (next !== now.present) change(historyAfter(now, next));
    },
    nudge: (right: number, up: number, headingDeg: number) => {
      const now = latest.current;
      if (!linesUp || now === null || !road.lining) return;
      const to = roadLineUpNudged(roadLineUpOf(now.present.site), headingDeg, { right, up });
      const next = roadLinedUp(now.present, to);
      if (next !== now.present) change(historyAfter(now, next));
    },
    key: (right: number, up: number, headingDeg: number, steps: number) => {
      const now = latest.current;
      if (!linesUp || now === null || !road.lining) return;
      const way = { right, up };
      const to = roadLineUpNudged(roadLineUpOf(now.present.site), headingDeg, way, steps);
      const next = roadLinedUp(now.present, to);
      if (next === now.present) return;
      const time = Date.now();
      const last = keys.current;
      // Joined only while nothing else changed the design since the last key: Undo, a drag.
      const joined = last !== null && last.made === now && time - last.at < KEYS_JOIN_MS;
      const made = historyAfter(joined ? last.base : now, next);
      keys.current = { base: joined ? last.base : now, made, at: time };
      change(made);
    },
    reset: () => {
      const now = latest.current;
      if (!linesUp || now === null) return;
      setPreview(null);
      const next = roadLineUpCleared(now.present);
      if (next !== now.present) change(historyAfter(now, next));
    },
    shutNote: () => act({ kind: 'shut_note' }),
    shutHint: () => act({ kind: 'shut_hint' }),
    back: () => {
      setPreview(null);
      act({ kind: 'back', besideAllowed: !bigOnly });
    },
  });

  const photo = walked ?? roadPhotoShown(road);
  const streetM = useMemo(() => {
    if (photo === null) return 0;
    const at = { east: photo.east - mapShift.east, north: photo.north - mapShift.north };
    return streetLevelAt(ground, at) + mapShift.lift;
  }, [photo, ground, mapShift]);
  const asks = useMemo(
    () => (open ? roadAsks(roofs).map(toCoordinate) : null),
    [open, roofs, toCoordinate],
  );
  // Sharp height data lays the design on the photo by itself: nothing asks for a line-up there.
  const sharp = document?.site?.dataStamp?.quality === 'high';
  const aim = useMemo(
    () => roadAimOf(photo, house, edges, streetM),
    [photo, house, edges, streetM],
  );
  const note = roadNoteOf({
    view: road,
    editor: editable,
    hasRoof,
    linedUp: linedUp || sharp,
    heightData: ground !== null,
    bigOnly,
  });
  const movedM = roadLineUpMovedM(lineUp);
  const draw = useMemo(
    () => roadDrawOf({ photo, streetM, lineUp, edges, panels }),
    [photo, streetM, lineUp, edges, panels],
  );
  return useMemo(
    () => ({
      offered,
      focus: offered ? road.open : null,
      view: road,
      bigOnly,
      editor: linesUp,
      note,
      hintShows: roadHintShows(road),
      lineUp,
      linedUp,
      movedM,
      house,
      edges,
      asks,
      photo,
      drawnShift,
      aim,
      streetM,
      draw,
      toGround,
      toCoordinate,
      moves,
    }),
    [
      offered,
      road,
      bigOnly,
      linesUp,
      note,
      lineUp,
      linedUp,
      movedM,
      house,
      edges,
      asks,
      photo,
      drawnShift,
      aim,
      streetM,
      draw,
      toGround,
      toCoordinate,
      moves,
    ],
  );
}
