import { type GroundPoint, savedPoint } from './ground';
import { type PanelsMove, savedTurnDeg, turned } from './panel-places';
import { PICTURE_PLACES, type PicturePlace } from './pictures';
import type {
  CableHand,
  CablePoint,
  EarthPit,
  GroundShifts,
  StudioWiring,
  WirePlace,
} from './wiring';

/**
 * The places a design's wiring holds, in one walk: a box on a wall, inside or on a roof
 * goes with its roof, as the panels do (`panel-places.ts`), and one on the ground goes as the ground does,
 * with its own place on each picture. A string names panels and never a place, so it rides with its rows.
 * A field with a new place is added to `wiringPlaced`, and to `wiringToCentimetre` where it faces a way;
 * no other caller lists them.
 */

/** A place on the ground, on the picture on screen and on each other one it was seen on. */
export interface GroundSpot {
  readonly at: GroundPoint;
  readonly shiftBy?: GroundShifts | undefined;
}

/** How the places go: each on a roof by that roof's move, and each on the ground by its own; none stays. */
interface WiringMoves {
  readonly roof: (id: string) => PanelsMove | undefined;
  readonly ground?: (spot: GroundSpot) => GroundSpot;
}

export const plus = (a: GroundPoint, b: GroundPoint): GroundPoint => ({
  east: a.east + b.east,
  north: a.north + b.north,
});
export const minus = (a: GroundPoint, b: GroundPoint): GroundPoint => ({
  east: a.east - b.east,
  north: a.north - b.north,
});

/** The shifts as a thing holds them: the field left out where none is kept. */
const shiftsHeld = (shiftBy: GroundShifts | undefined): { readonly shiftBy?: GroundShifts } =>
  shiftBy === undefined || Object.keys(shiftBy).length === 0 ? {} : { shiftBy };

/** Each shift by its picture as `now` says it. */
export function shiftsBy(
  shiftBy: GroundShifts | undefined,
  now: (place: PicturePlace, shift: GroundPoint | undefined) => GroundPoint | undefined,
): GroundShifts {
  const kept: { -readonly [Place in keyof GroundShifts]: GroundShifts[Place] } = {};
  for (const place of PICTURE_PLACES) {
    const shift = now(place, shiftBy?.[place]);
    if (shift !== undefined) kept[place] = shift;
  }
  return kept;
}

/** The shifts once the thing moved on screen, each picture by its own step: the places they point at stay. */
export const shiftsAfterSteps = (
  shiftBy: GroundShifts | undefined,
  stepOf: (place: PicturePlace) => GroundPoint,
): GroundShifts =>
  shiftsBy(shiftBy, (place, shift) => (shift === undefined ? shift : minus(shift, stepOf(place))));

/** Where one thing of the wiring stands once its roof, or the ground, has moved. */
export function placeMoved(place: WirePlace, { roof, ground }: WiringMoves): WirePlace {
  if (place.on === 'ground') {
    if (ground === undefined) return place;
    const { shiftBy: _was, ...rest } = place;
    const { at, shiftBy } = ground(place);
    return { ...rest, at, ...shiftsHeld(shiftBy) };
  }
  const move = roof(place.roof);
  if (move === undefined) return place;
  return { ...place, at: move.place(place.at), faceDeg: turned(place.faceDeg, move.turnDeg) };
}

const placed = <Item extends { readonly place: WirePlace }>(moves: WiringMoves) => {
  return (item: Item): Item => ({ ...item, place: placeMoved(item.place, moves) });
};

/** A bent cable: its points on the ground go together, so they keep one shift for a picture. */
function bendMoved(bend: CableHand, { roof, ground }: WiringMoves): CableHand {
  const { shiftBy, ...rest } = bend;
  const spots: GroundSpot[] = [];
  const points = bend.points.map((point): CablePoint => {
    if (point.roof !== null) return { ...point, at: roof(point.roof)?.place(point.at) ?? point.at };
    const spot = { at: point.at, shiftBy };
    const now = ground?.(spot) ?? spot;
    spots.push(now);
    return { ...point, at: now.at };
  });
  return { ...rest, points, ...shiftsHeld(spots[0]?.shiftBy) };
}

function pitMoved(pit: EarthPit, { ground }: WiringMoves): EarthPit {
  if (ground === undefined) return pit;
  const { shiftBy: _was, ...rest } = pit;
  const { at, shiftBy } = ground(pit);
  return { ...rest, at, ...shiftsHeld(shiftBy) };
}

/** The wiring with each place moved as `moves` says. */
export function wiringPlaced(wiring: StudioWiring, moves: WiringMoves): StudioWiring {
  const { meter, joins, batteries, boards, bends, pits } = wiring;
  return {
    ...wiring,
    boxes: wiring.boxes.map(placed(moves)),
    ...(meter === undefined ? {} : { meter: placeMoved(meter, moves) }),
    ...(joins === undefined ? {} : { joins: placeMoved(joins, moves) }),
    ...(batteries === undefined ? {} : { batteries: batteries.map(placed(moves)) }),
    ...(boards === undefined ? {} : { boards: boards.map(placed(moves)) }),
    ...(bends === undefined ? {} : { bends: bends.map((bend) => bendMoved(bend, moves)) }),
    ...(pits === undefined ? {} : { pits: pits.map((pit) => pitMoved(pit, moves)) }),
  };
}

/** Every point the wiring keeps, read off the one walk above. */
export function wiringPoints(wiring: StudioWiring): readonly GroundPoint[] {
  const points: GroundPoint[] = [];
  const keep = (point: GroundPoint) => {
    points.push(point);
    return point;
  };
  wiringPlaced(wiring, {
    roof: () => ({ place: keep, turnDeg: 0 }),
    ground: (spot) => ({ ...spot, at: keep(spot.at) }),
  });
  return points;
}

/** The wiring as the save keeps it: places to the centimetre (E032), a way to a hundredth of a degree. */
export function wiringToCentimetre(wiring: StudioWiring): StudioWiring {
  const kept = wiringPlaced(wiring, {
    roof: () => ({ place: savedPoint, turnDeg: 0 }),
    ground: ({ at, shiftBy }) => ({
      at: savedPoint(at),
      shiftBy: shiftsBy(shiftBy, (_, shift) => (shift === undefined ? shift : savedPoint(shift))),
    }),
  });
  const wayKept = <Item extends { readonly place: WirePlace }>(item: Item): Item => ({
    ...item,
    place: { ...item.place, faceDeg: savedTurnDeg(item.place.faceDeg) },
  });
  const { meter, joins, batteries, boards } = kept;
  return {
    ...kept,
    boxes: kept.boxes.map(wayKept),
    ...(meter === undefined ? {} : { meter: { ...meter, faceDeg: savedTurnDeg(meter.faceDeg) } }),
    ...(joins === undefined ? {} : { joins: { ...joins, faceDeg: savedTurnDeg(joins.faceDeg) } }),
    ...(batteries === undefined ? {} : { batteries: batteries.map(wayKept) }),
    ...(boards === undefined ? {} : { boards: boards.map(wayKept) }),
  };
}
