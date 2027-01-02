import { STEP_URGENCIES } from '@raylinea/domain';
import type { MapPin, MapPoint, MapSignal } from './SignalMap.types';

/** The loudest first, as the catalogue has them. */
const loudnessOf = (signal: MapSignal) => STEP_URGENCIES.indexOf(signal);

/** One mark on the map: a house, or several that stand too near each other at this distance. */
export interface MapMark extends MapPoint {
  readonly key: string;
  readonly pins: readonly MapPin[];
  readonly signal: MapSignal;
}

/** Pins nearer than this to each other, in pixels, are one mark. */
const NEAR = 48;
const TILE = 512;
const TURN = 360;
const HALF_TURN = 180;
const QUARTER = 4;

/** Where a point stands on the whole world drawn at this distance, in pixels. */
function spotOf({ latitude, longitude }: MapPoint, zoom: number): { x: number; y: number } {
  const size = TILE * 2 ** zoom;
  const rise = Math.sin((latitude * Math.PI) / HALF_TURN);
  const north = Math.log((1 + rise) / (1 - rise)) / (QUARTER * Math.PI);
  const half = 1 / 2;
  return { x: ((longitude + HALF_TURN) / TURN) * size, y: (half - north) * size };
}

const middleOf = (pins: readonly MapPin[], of: 'latitude' | 'longitude') =>
  pins.reduce((sum, pin) => sum + pin[of], 0) / pins.length;

const loudestOf = (pins: readonly MapPin[]): MapSignal =>
  STEP_URGENCIES[Math.min(...pins.map(({ signal }) => loudnessOf(signal)))] ?? 'done';

/**
 * Puts the pins into squares of the land and makes one mark of each square, with the loudest signal of
 * its pins: a late one is never hidden in a crowd. The squares lie on the land, so a push of the map
 * changes no mark.
 */
export function marksOf(pins: readonly MapPin[], zoom: number): readonly MapMark[] {
  const squares = new Map<string, MapPin[]>();
  for (const pin of pins) {
    const { x, y } = spotOf(pin, Math.floor(zoom * 2) / 2);
    const square = `${Math.floor(x / NEAR)}:${Math.floor(y / NEAR)}`;
    const there = squares.get(square);
    if (there === undefined) squares.set(square, [pin]);
    else there.push(pin);
  }
  return [...squares.values()].map((group) => ({
    key: group.map(({ key }) => key).join(' '),
    latitude: middleOf(group, 'latitude'),
    longitude: middleOf(group, 'longitude'),
    pins: group,
    signal: loudestOf(group),
  }));
}

/** The corners of the smallest piece of land that holds them all, as the map asks for it: west-south, east-north. */
export function cornersOf(
  points: readonly MapPoint[],
): [[number, number], [number, number]] | null {
  if (points.length === 0) return null;
  const latitudes = points.map(({ latitude }) => latitude);
  const longitudes = points.map(({ longitude }) => longitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}
