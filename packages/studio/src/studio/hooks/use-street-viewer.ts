'use client';
import type { RoadLook, RoadPhotoFound, RoadScreen } from '@raylinea/data/react';
import type { Coordinate } from '@raylinea/domain';
import { useCallback, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { useStudioHost } from '../../host/studio-host';
import {
  loadGoogleMaps,
  type MapsApi,
  onMapsRefused,
  type StreetPanorama,
  type StreetPhotoAnswer,
  withoutMotionAsk,
} from '../../lib/google-maps';

/**
 * The look as it is this frame: it changes on every move of the photo, so the parts drawn on the
 * photo hear it here and place themselves, and no part of the page renders again for it.
 */
export interface LiveLook {
  get(): RoadLook | null;
  subscribe(heard: () => void): () => void;
}

export interface StreetViewer {
  /** Whether there is a road view to open: the app has a key for the provider's maps. */
  readonly opens: boolean;
  /** The box the provider's viewer draws in. */
  readonly holder: (node: HTMLDivElement | null) => void;
  readonly look: LiveLook;
  /** Turns the photo to a heading, clockwise from north. */
  turnTo(headingDeg: number): void;
  /** Walks to the provider's own photo nearest a spot; stays where no photo is near it. */
  moveTo(spot: Coordinate): void;
}

/** A side's photo is asked for within this far of its ask point. */
const ASK_RADIUS_M = 50;
/** A photo dropped on the design goes to the nearest one within this far of the drop. */
const DROP_RADIUS_M = 30;
/** A photo that stands this near the one shown is the one shown. */
const SAME_SPOT_M = 0.5;

function liveLook() {
  let now: RoadLook | null = null;
  const hearers = new Set<() => void>();
  return {
    get: () => now,
    set(next: RoadLook | null) {
      now = next;
      for (const heard of hearers) heard();
    },
    subscribe(heard: () => void) {
      hearers.add(heard);
      return () => {
        hearers.delete(heard);
      };
    },
  };
}

/** The provider holds no photo there: an answer, not a failure. */
const isNone = (reason: unknown) => (reason as { code?: unknown } | null)?.code === 'ZERO_RESULTS';

function photoOf(answer: StreetPhotoAnswer): RoadPhotoFound | null {
  const at = answer.data.location;
  if (at?.pano === undefined || at.latLng == null) return null;
  return { id: at.pano, latitude: at.latLng.lat(), longitude: at.latLng.lng() };
}

const askFor = (maps: MapsApi, spot: Coordinate, radius: number) => ({
  location: { lat: spot.latitude, lng: spot.longitude },
  radius,
  // The provider's own photos alone: a passer-by's upload stands anywhere and looks anywhere.
  sources: [maps.StreetViewSource.GOOGLE],
  preference: maps.StreetViewPreference.NEAREST,
});

/**
 * Every photo the provider holds round the spots asked; none is an answer. `null` when it holds
 * none and an ask went unanswered: that is not "none here", and the person may try again.
 */
async function photosRound(
  maps: MapsApi,
  spots: readonly Coordinate[],
): Promise<readonly RoadPhotoFound[] | null> {
  const service = new maps.StreetViewService();
  const answers = await Promise.allSettled(
    spots.map((spot) => service.getPanorama(askFor(maps, spot, ASK_RADIUS_M))),
  );
  const photos: RoadPhotoFound[] = [];
  let unanswered = 0;
  for (const answer of answers) {
    const photo = answer.status === 'fulfilled' ? photoOf(answer.value) : null;
    if (photo !== null) photos.push(photo);
    else if (answer.status === 'rejected' && !isNone(answer.reason)) unanswered += 1;
  }
  return photos.length === 0 && unanswered > 0 ? null : photos;
}

/**
 * The map provider's street viewer for the road view. It asks the provider
 * which photos stand round the house — once per opening of the design, and the asks cost nothing —
 * and tells the road view's hook, which picks the photo for each side. It opens ONE viewer while
 * the road view is open, beside the design or big, and tells where the person walks in it. Every
 * rule is the hook's (`useRoadView`); this holds only the provider's API.
 */
export function useStreetViewer(road: RoadScreen): StreetViewer {
  const { mapsKey: mapKey } = useStudioHost();
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const look = useMemo(liveLook, []);
  const viewer = useRef<{ maps: MapsApi; pano: StreetPanorama } | null>(null);
  const [made, setMade] = useState(0);
  // The road view as it is now, read by the viewer's listeners when they fire.
  const latest = useRef(road);
  useInsertionEffect(() => {
    latest.current = road;
  });

  const { asks } = road;
  const finding = road.view.open !== 'closed' && road.view.photos.kind === 'finding';
  useEffect(() => {
    if (!finding || mapKey === undefined || asks === null) return;
    let gone = false;
    const failed = () => {
      if (!gone) latest.current.moves.failed();
    };
    const unhear = onMapsRefused(failed);
    void loadGoogleMaps(mapKey).then(async (maps) => {
      const photos = await photosRound(maps, asks);
      if (gone) return;
      if (photos === null) failed();
      else latest.current.moves.found(photos);
    }, failed);
    return () => {
      gone = true;
      unhear();
    };
  }, [finding, mapKey, asks]);

  const hasPhoto = road.photo !== null;
  useEffect(() => {
    if (node === null || !hasPhoto || mapKey === undefined) return;
    let gone = false;
    const heard: { remove(): void }[] = [];
    let sized: ResizeObserver | null = null;
    // An iPhone is asked nothing of its motion sensors while this viewer lives.
    let motionAsk: (() => void) | null = null;
    const failed = () => {
      if (!gone) latest.current.moves.failed();
    };
    const unhear = onMapsRefused(failed);
    void loadGoogleMaps(mapKey).then((maps) => {
      const first = latest.current;
      if (gone || first.photo === null) return;
      motionAsk = withoutMotionAsk();
      const pano = new maps.StreetViewPanorama(node, {
        pano: first.photo.id,
        pov: { heading: first.aim?.headingDeg ?? 0, pitch: first.aim?.pitchDeg ?? 0 },
        zoom: 1,
        disableDefaultUI: true,
        linksControl: true,
        showRoadLabels: false,
        motionTracking: false,
      });
      viewer.current = { maps, pano };
      const tell = () => {
        const pov = pano.getPov();
        look.set({
          headingDeg: pov.heading,
          pitchDeg: pov.pitch,
          zoom: pano.getZoom(),
          width: node.clientWidth,
          height: node.clientHeight,
        });
      };
      const walked = () => {
        const at = pano.getPosition();
        const { photo, toGround, moves } = latest.current;
        if (at == null || photo === null) return;
        const spot = { latitude: at.lat(), longitude: at.lng() };
        const ground = toGround(spot);
        const same = Math.hypot(ground.east - photo.east, ground.north - photo.north) < SAME_SPOT_M;
        if (!same || pano.getPano() !== photo.id) moves.walked({ id: pano.getPano(), ...spot });
      };
      heard.push(
        pano.addListener('pov_changed', tell),
        pano.addListener('zoom_changed', tell),
        pano.addListener('position_changed', walked),
      );
      // The box changes size between the views; the viewer draws to its box only when told.
      sized = new ResizeObserver(() => {
        maps.event.trigger(pano, 'resize');
        tell();
      });
      sized.observe(node);
      tell();
      setMade((count) => count + 1);
    }, failed);
    return () => {
      gone = true;
      unhear();
      for (const one of heard) one.remove();
      sized?.disconnect();
      motionAsk?.();
      viewer.current = null;
      look.set(null);
    };
  }, [node, hasPhoto, mapKey, look]);

  // A side picked: the viewer goes to that side's photo and looks at the house. A photo the
  // person walked to is the viewer's own already.
  const photoId = road.photo?.id ?? null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a viewer just made shows the photo it was made with; the photo's own heading is read as it is when the photo changes
  useEffect(() => {
    const pano = viewer.current?.pano;
    if (pano === undefined || photoId === null || pano.getPano() === photoId) return;
    pano.setPano(photoId);
    const { aim } = latest.current;
    if (aim !== null) pano.setPov({ heading: aim.headingDeg, pitch: aim.pitchDeg });
  }, [photoId, made]);

  const turnTo = useCallback((headingDeg: number) => {
    const pano = viewer.current?.pano;
    if (pano !== undefined) pano.setPov({ heading: headingDeg, pitch: pano.getPov().pitch });
  }, []);
  const moveTo = useCallback((spot: Coordinate) => {
    const live = viewer.current;
    if (live === null) return;
    const service = new live.maps.StreetViewService();
    void service.getPanorama(askFor(live.maps, spot, DROP_RADIUS_M)).then(
      (answer) => {
        const photo = photoOf(answer);
        // The viewer tells the walk itself, once it stands at the new photo.
        if (photo !== null && viewer.current === live) live.pano.setPano(photo.id);
      },
      // No photo near the drop: the camera stays where it stands.
      () => undefined,
    );
  }, []);
  const opens = mapKey !== undefined;
  return useMemo(
    () => ({ opens, holder: setNode, look, turnTo, moveTo }),
    [opens, look, turnTo, moveTo],
  );
}
