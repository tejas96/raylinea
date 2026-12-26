/**
 * Google's Maps JavaScript, loaded once and only when a page first draws a map: the script is the
 * provider's own, added to the page with the browser key, and the few parts of its API this app
 * uses are named here — the map under a pin, its centre and its listeners, the street viewer and
 * its photo search — so no screen reaches for the global.
 */
export interface MapPoint {
  readonly lat: number;
  readonly lng: number;
}

interface LatLng {
  lat(): number;
  lng(): number;
}

export interface LiveMap {
  getCenter(): LatLng | undefined;
  setCenter(point: MapPoint): void;
  panTo(point: MapPoint): void;
  addListener(
    name: 'idle' | 'click',
    heard: (event?: { readonly latLng?: LatLng | null }) => void,
  ): { remove(): void };
}

/** Where a street photo looks: its heading clockwise from north, its pitch up from level. */
export interface StreetPov {
  readonly heading: number;
  readonly pitch: number;
}

/** The provider's street viewer, live in its holder: the photo it shows and how it is looked at. */
export interface StreetPanorama {
  getPano(): string;
  getPosition(): LatLng | null | undefined;
  getPov(): StreetPov;
  getZoom(): number;
  setPano(id: string): void;
  setPov(pov: StreetPov): void;
  addListener(
    name: 'pano_changed' | 'position_changed' | 'pov_changed' | 'zoom_changed',
    heard: () => void,
  ): { remove(): void };
}

/** The provider's answer to an ask for a street photo near a point. */
export interface StreetPhotoAnswer {
  readonly data: {
    readonly location?: { readonly pano?: string; readonly latLng?: LatLng | null } | null;
  };
}

export interface StreetService {
  getPanorama(request: Record<string, unknown>): Promise<StreetPhotoAnswer>;
}

export interface MapsApi {
  readonly Map: new (holder: HTMLElement, options: Record<string, unknown>) => LiveMap;
  readonly StreetViewPanorama: new (
    holder: HTMLElement,
    options: Record<string, unknown>,
  ) => StreetPanorama;
  readonly StreetViewService: new () => StreetService;
  /** The provider's own photos alone: never a passer-by's upload. */
  readonly StreetViewSource: { readonly GOOGLE: string };
  readonly StreetViewPreference: { readonly NEAREST: string };
  readonly event: { trigger(target: unknown, name: string): void };
}

/** The phone's motion sensors, as a page asks leave to read them (iOS alone asks). */
interface MotionAsk {
  requestPermission?: () => Promise<string>;
}

/**
 * The street viewer asks the phone for its motion sensors as it is made, whatever its options say:
 * on an iPhone that is a system question — "Access Motion and Orientation" — for a photo that never
 * follows the phone's motion here. While a viewer lives, the page answers that ask "denied" itself,
 * so the phone asks the person nothing. Returns the way to give the phone's own answer back.
 */
export function withoutMotionAsk(): () => void {
  const holder = window as unknown as Record<string, MotionAsk | undefined>;
  const given: (() => void)[] = [];
  for (const name of ['DeviceOrientationEvent', 'DeviceMotionEvent']) {
    const sensor = holder[name];
    const ask = sensor?.requestPermission;
    if (sensor === undefined || ask === undefined) continue;
    sensor.requestPermission = () => Promise.resolve('denied');
    given.push(() => {
      sensor.requestPermission = ask;
    });
  }
  return () => {
    for (const back of given) back();
  };
}

const SCRIPT = 'https://maps.googleapis.com/maps/api/js';
const READY = '__raylineaMapsReady';

let loading: Promise<MapsApi> | null = null;
const refusedHeard = new Set<() => void>();

/**
 * Hears the provider refuse the key (wrong, or not allowed on this address): its script loads and
 * a map is made, then it draws its own error tile and calls `gm_authFailure`. Each live map is
 * told, so it can say it did not load; the load is forgotten, so a retry asks again.
 */
export function onMapsRefused(heard: () => void): () => void {
  refusedHeard.add(heard);
  return () => {
    refusedHeard.delete(heard);
  };
}

/** The maps API, loading it on the first ask; a failed load is forgotten, so a retry asks again. */
export function loadGoogleMaps(key: string): Promise<MapsApi> {
  loading ??= new Promise<MapsApi>((resolve, reject) => {
    const holder = window as unknown as Record<string, unknown>;
    const failed = () => {
      loading = null;
      reject(new Error('the map script did not load'));
    };
    holder.gm_authFailure = () => {
      loading = null;
      for (const heard of refusedHeard) heard();
    };
    holder[READY] = () => {
      const maps = (holder.google as { maps?: MapsApi } | undefined)?.maps;
      if (maps === undefined) failed();
      else resolve(maps);
    };
    const query = new URLSearchParams({ key, v: 'weekly', loading: 'async', callback: READY });
    const script = document.createElement('script');
    script.src = `${SCRIPT}?${query.toString()}`;
    script.async = true;
    script.onerror = failed;
    document.head.append(script);
  });
  return loading;
}
