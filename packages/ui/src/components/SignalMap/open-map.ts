import 'maplibre-gl/dist/maplibre-gl.css';
import { AttributionControl, type Map as LandMap, MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import type { MapPoint } from './SignalMap.types';

setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

const TILE_SIZE = 256;
const ZOOM_MAX = 19;
const ZOOM_MIN = 1;
/** They ask to be named wherever their land is drawn. */
const LAND_BY =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';

interface OpenedMap {
  readonly map: LandMap;
  readonly close: () => void;
}

interface OpenMapInput {
  readonly host: HTMLElement;
  readonly tiles: string;
  readonly center: MapPoint;
  readonly zoom: number;
  /** Nothing of it came: the network, or a rule of the network, keeps the pictures away. */
  /** A map that is the page comes nearer by the wheel; a small one on a page lets the page go on. */
  readonly hasWheel: boolean;
  readonly onBroken: () => void;
}

/** The land from plain pictures. Throws where the browser cannot draw one. */
export function openMap({
  host,
  tiles,
  center,
  zoom,
  hasWheel,
  onBroken,
}: OpenMapInput): OpenedMap {
  const map = new MapLibreMap({
    container: host,
    center: [center.longitude, center.latitude],
    zoom,
    minZoom: ZOOM_MIN,
    maxZoom: ZOOM_MAX,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    scrollZoom: hasWheel,
    style: {
      version: 8,
      sources: {
        land: {
          type: 'raster',
          tiles: [tiles],
          tileSize: TILE_SIZE,
          maxzoom: ZOOM_MAX,
          attribution: LAND_BY,
        },
      },
      layers: [{ id: 'land', type: 'raster', source: 'land' }],
    },
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new AttributionControl({ compact: false }), 'bottom-right');
  let hasLand = false;
  map.on('data', (event) => {
    if (event.dataType === 'source' && 'tile' in event && event.tile !== undefined) hasLand = true;
  });
  map.on('error', () => {
    if (!hasLand) onBroken();
  });
  return { map, close: () => map.remove() };
}
