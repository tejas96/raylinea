import { type CableSurfaces, dot, times } from './cable-surfaces';
import type { GridStands } from './cables';
import type { GroundPoint } from './ground';
import type { StudioWiring, WiredBoard, WiredBox, WirePlace } from './wiring';
import { boardsOf } from './wiring-boards';
import { minus, plus } from './wiring-places';
import { BOARD_ROOM_M, standSizeOf } from './wiring-stand-size';
import { wallOfPlace } from './wiring-wall-spots';

/**
 * Where the boards of the grid's side stand (`T-M05-006`). One AC board alone stands beside the meter.
 * With more, each stands beside the middle one of its boxes, and a main board beside the meter. A board
 * a person moved stays where they put it.
 */

const RADIANS = Math.PI / 180;
/** The middle of a board beside the meter is this far from the meter's. */
const BESIDE_METER_M = 0.55;
/** The least of a wall a board needs on each side of its middle. */
const HALF_BOARD_M = 0.2;

/** One metre to the left of a thing, as a person who stands before it sees it. */
export function leftOf(faceDeg: number): GroundPoint {
  const face = faceDeg * RADIANS;
  return { east: Math.cos(face), north: -Math.sin(face) };
}

/** A place `byM` metres beside another, on the same wall, roof or ground. */
const besideOf = (place: WirePlace, byM: number): WirePlace => ({
  ...place,
  at: plus(place.at, times(leftOf(place.faceDeg), byM)),
});

/** Whether a place on a wall has that wall behind it. */
function onItsWall(surfaces: CableSurfaces, place: WirePlace): boolean {
  if (place.on === 'ground' || place.on === 'roof') return true;
  const found = wallOfPlace(surfaces, place);
  if (found === null) return false;
  const { wall, alongM } = found;
  return alongM >= HALF_BOARD_M && alongM <= wall.lengthM - HALF_BOARD_M;
}

/** The first of some places that has its wall. */
const firstOn = (surfaces: CableSurfaces, places: readonly WirePlace[]): WirePlace | null =>
  places.find((place) => onItsWall(surfaces, place)) ?? places[0] ?? null;

/** Beside the meter, on the side the inverters stand. */
function besideMeter(
  surfaces: CableSurfaces,
  meter: WirePlace,
  towards: GroundPoint,
): WirePlace | null {
  const left = dot(minus(towards, meter.at), leftOf(meter.faceDeg)) > 0;
  const byM = left ? BESIDE_METER_M : -BESIDE_METER_M;
  return firstOn(surfaces, [besideOf(meter, byM), besideOf(meter, -byM)]);
}

/** Beside a box, clear of the free space it needs. */
function besideBox(
  { models }: StudioWiring,
  surfaces: CableSurfaces,
  box: WiredBox,
): WirePlace | null {
  const spec = models.find(({ id }) => id === box.model)?.spec;
  if (spec === undefined) return null;
  const { wideM, sideM } = standSizeOf(spec);
  const byM = (wideM + sideM + BOARD_ROOM_M) / 2;
  return firstOn(surfaces, [besideOf(box.place, byM), besideOf(box.place, -byM)]);
}

/** Where a person put a board, if they moved it. */
const movedTo = (
  { boards }: StudioWiring,
  kind: WiredBoard['kind'],
  first: WiredBox | undefined,
): WirePlace | undefined =>
  boards?.find((board) => board.kind === kind && (kind === 'main' || board.boxes[0] === first?.id))
    ?.place;

/** Every board of the grid's side, and the place where the solar power joins the house. */
export function gridStandsOf(wiring: StudioWiring, surfaces: CableSurfaces): GridStands {
  const meter = wiring.grid === 'none' ? null : (wiring.joins ?? wiring.meter ?? null);
  const groups = boardsOf(wiring.boxes);
  const [first] = wiring.boxes;
  if (first === undefined) return { boards: [], main: null, meter };
  const nearMeter = meter === null ? null : besideMeter(surfaces, meter, first.place.at);
  const alone = groups.length === 1 && nearMeter !== null;
  const boards = groups.flatMap((boxes) => {
    const middle = boxes[Math.floor((boxes.length - 1) / 2)] ?? first;
    const own = alone ? nearMeter : besideBox(wiring, surfaces, middle);
    return movedTo(wiring, 'ac', boxes[0]) ?? own ?? middle.place;
  });
  return {
    boards,
    main: groups.length > 1 ? (movedTo(wiring, 'main', undefined) ?? nearMeter) : null,
    meter,
  };
}
