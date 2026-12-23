import {
  type InHand,
  placeGiven,
  type StudioWiring,
  thingMoved,
  type WiredThing,
  type WirePlace,
} from '@raylinea/domain';

/** What *Move* found as it opened. */
export interface MoveOpened {
  readonly thing: InHand;
  readonly wiring: StudioWiring;
  /** Whether it stood well there: a wall that is gone, or a place in the way, is none to go back to. */
  readonly well: boolean;
}

/** Less than an arrow key moves a thing. */
const STILL_M = 0.01;

const roomOf = (place: WirePlace): boolean => place.on === 'ground' && place.room === true;
const upOf = (place: WirePlace): number => ('upM' in place ? place.upM : 0);

const stillThere = (a: WirePlace, b: WirePlace): boolean =>
  a.on === b.on &&
  roomOf(a) === roomOf(b) &&
  Math.hypot(a.at.east - b.at.east, a.at.north - b.at.north) < STILL_M &&
  Math.abs(upOf(a) - upOf(b)) < STILL_M;

/** The things of the wiring that one hold carries: every inverter, or the one thing. */
export const carriedBy = (thing: InHand, wiring: StudioWiring): readonly WiredThing[] =>
  thing.of === 'all' ? wiring.boxes.map(({ id }) => ({ of: 'box', box: id })) : [thing];

/** Whether the thing in hand has not left its place since *Move* opened. */
export const unmoved = ({ thing, wiring: before }: MoveOpened, now: StudioWiring): boolean =>
  carriedBy(thing, before).every((one) => {
    const [was, is] = [placeGiven(before, one), placeGiven(now, one)];
    return was === null || is === null ? was === is : stillThere(was, is);
  });

/**
 * The wiring with the thing in hand where it stood as *Move* opened, and the bends its cables had there;
 * `null` where it stands there still, stood in no good place, or nobody had placed it before.
 */
export function takenBack(opened: MoveOpened | null, now: StudioWiring): StudioWiring | null {
  if (opened?.well !== true || unmoved(opened, now)) return null;
  const { thing, wiring: before } = opened;
  const places = carriedBy(thing, before).flatMap((one) => {
    const place = placeGiven(before, one);
    return place === null ? [] : [{ one, place }];
  });
  if (places.length === 0) return null;
  const { bends: _bends, ...back } = places.reduce(
    (made, { one, place }) => thingMoved(made, one, place),
    now,
  );
  return before.bends === undefined ? back : { ...back, bends: before.bends };
}
