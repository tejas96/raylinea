import type { CableWay, GridStands, WiringCables } from './cables';
import { placeRead } from './design-drawn';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { groundGuessOn } from './object-places';
import { insideRings } from './panel-quads';
import { placesShownOf } from './picture-places';
import type { RoofFacts } from './roof-levels';
import type { ModelPoint } from './roof-scene';
import { distanceToRing } from './site-grid';
import type { WirePlace } from './wiring';
import { minus, placeMoved, plus } from './wiring-places';
import { movesOnto } from './wiring-ride';

/** What the Wiring step worked out on the picture on screen, where the drawings read the design. */
export interface WiringPlaces {
  readonly stands: GridStands;
  readonly combiners: WiringCables['combinerStands'];
  readonly dcdbs: WiringCables['dcdbs'];
  /** The places a cable goes through. */
  readonly pathOf: (way: CableWay) => readonly ModelPoint[];
  /** Any place of the wiring: an end of a frame, a pit in the ground. */
  readonly placeOf: (at: ModelPoint) => ModelPoint;
}

const pointsOf = ({ from, pieces }: CableWay): readonly ModelPoint[] => [
  from,
  ...pieces.map(({ to }) => to),
];
type Move = (at: ModelPoint) => GroundPoint;

/** A cable down a wall, or along its foot, is nearer to it than this. */
const BY_WALL_M = 1;

/**
 * How far a point of a cable goes: as the roof under it did, or the one whose wall it is on; else as the ground did.
 * Of the roofs over each other there, its own is the one that went nearest to what the pictures lie apart at its
 * height.
 */
function moveOf(
  { roofs }: StudioDocument,
  steps: ReadonlyMap<string, GroundPoint>,
  guess: (heightM: number) => GroundPoint,
): Move {
  const far = (a: GroundPoint, b: GroundPoint) => Math.hypot(a.east - b.east, a.north - b.north);
  return (at) => {
    const on = roofs.filter(({ corners }) => insideRings(at, [corners]));
    const beside = () => roofs.filter(({ corners }) => distanceToRing(at, corners) < BY_WALL_M);
    const thought = guess(at.up);
    const [first = guess(0), ...others] = (on.length > 0 ? on : beside()).flatMap(
      ({ id }) => steps.get(id) ?? [],
    );
    return others.reduce((a, b) => (far(b, thought) < far(a, thought) ? b : a), first);
  };
}

/** Each thing where the design is read: it went there with its roof, and one on the ground as the ground did. */
export function readOn(
  { stands, combinerStands: combiners, dcdbs }: WiringCables,
  { shown, read }: { readonly shown: StudioDocument; readonly read: StudioDocument },
  facts: RoofFacts,
): WiringPlaces {
  const place = placeRead(shown);
  if (place === placesShownOf(shown))
    return { stands, combiners, dcdbs, pathOf: pointsOf, placeOf: (at) => at };
  const steps = new Map<string, GroundPoint>();
  shown.roofs.forEach(({ id, corners: [from] }, i) => {
    const to = read.roofs[i]?.corners[0];
    if (from !== undefined && to !== undefined) steps.set(id, minus(to, from));
  });
  const guess = groundGuessOn(shown, place, facts);
  const moves = movesOnto(shown, place, steps, guess(0));
  const moved = <Board extends { readonly place: WirePlace | null }>(board: Board): Board => ({
    ...board,
    place: board.place && placeMoved(board.place, moves),
  });
  const moveBy = moveOf(shown, steps, guess);
  const placeOf = (at: ModelPoint): ModelPoint => ({ ...plus(at, moveBy(at)), up: at.up });
  return {
    stands: {
      boards: stands.boards.map(moved),
      mains: stands.mains.map(moved),
      company: stands.company.map(({ kind, place }) => ({ kind, place: placeMoved(place, moves) })),
      meter: stands.meter && placeMoved(stands.meter, moves),
    },
    combiners: combiners.map(moved),
    dcdbs: dcdbs.map(moved),
    placeOf,
    pathOf: (way) => pointsOf(way).map(placeOf),
  };
}
