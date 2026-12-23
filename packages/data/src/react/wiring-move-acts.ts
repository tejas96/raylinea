import {
  type InHand,
  placeGiven,
  type StudioWiring,
  type Touched,
  thingMoved,
  thingPutBack,
  type WirePlace,
} from '@raylinea/domain';
import { type CableSurfaces, floorOfHung } from '@raylinea/domain/studio-kernel';
import { standsAt } from './use-wiring-move';
import type { WiringWorks } from './use-wiring-works';
import { carriedBy, type MoveOpened, takenBack } from './wiring-move-back';
import { type WiringActs, wiringChange } from './wiring-now';
import type { WiringMoves } from './wiring-screen-view';

const RADIANS = Math.PI / 180;
/** One press of an arrow key. */
const NUDGE_M = 0.1;
/** From a wall to the ground before it, and in from a roof's edge, for the keys that name a kind of place. */
const OUT_M = 1.5;
const IN_M = 1;

type MoveActs = Pick<
  WiringMoves,
  'holdAt' | 'putAt' | 'inside' | 'nudge' | 'placeOn' | 'putBack' | 'meterRight'
>;

/** A change of the wiring that stands when it is saved: what else changed since a finger took the thing stays. */
export type WiringMade = (now: StudioWiring) => StudioWiring;

/** A thing at its new place saved; of an offer only the meter moves, and the offer is laid anew from there. */
export const savedOf =
  (offering: boolean, offered: StudioWiring | null, acts: WiringActs) =>
  (make: WiringMade): void => {
    if (!offering) wiringChange(acts, make);
    else if (offered !== null) {
      const { meter } = make(offered);
      if (meter !== undefined) acts.dispatch({ type: 'meter', place: meter });
    }
  };

/** The places the thing in hand has in `next`, put on the wiring that stands. */
const placesOf =
  (thing: InHand, next: StudioWiring, stood: WirePlace | null): WiringMade =>
  (now) => {
    return carriedBy(thing, next).reduce((made, one) => {
      const place = placeGiven(next, one);
      return place === null ? made : thingMoved(made, one, place, stood);
    }, now);
  };

/** How high a thing hangs over the ground; a place itself says it over the floor below. */
const upOf = (surfaces: CableSurfaces, place: WirePlace): number =>
  place.on === 'wall' || place.on === 'inside'
    ? place.upM + (floorOfHung(surfaces, place)?.floorM ?? 0)
    : 0;

/** The thing in hand on a kind of place it stands near, for a person who uses the keys. */
function touchedOn(
  surfaces: CableSurfaces,
  place: WirePlace,
  on: 'wall' | 'roof' | 'ground',
): Touched {
  const face = place.faceDeg * RADIANS;
  const out = { east: Math.sin(face), north: Math.cos(face) };
  const roofId = 'roof' in place ? place.roof : null;
  const floor =
    surfaces.floors.find(({ id }) => id === roofId) ??
    [...surfaces.floors].sort((a, b) => b.topM - a.topM)[0];
  const roof = floor?.roof ?? null;
  const by = on === 'ground' ? OUT_M : on === 'roof' ? -IN_M : 0;
  const at = { east: place.at.east + out.east * by, north: place.at.north + out.north * by };
  const wall = on === 'wall';
  return { roof: on === 'ground' ? null : roof, wall, at, upM: upOf(surfaces, place) };
}

/** A thing of the wiring dragged, tapped to a place, moved by the keys, or put back. */
export function wiringMoveActs(input: {
  readonly thing: InHand | null;
  readonly works: WiringWorks | null;
  readonly surfaces: CableSurfaces | null;
  /** The wiring with the thing under the finger; `null` where it cannot be there. */
  readonly under: (at: Touched) => StudioWiring | null;
  readonly letGo: () => void;
  /** Where a board stood that nobody had moved before. */
  readonly stood: WirePlace | null;
  /** Where the board in hand stands in a wiring. */
  readonly homeOf: (wiring: StudioWiring) => WirePlace | null;
  readonly homes: readonly WirePlace[] | null;
  readonly opened: MoveOpened | null;
  /** Puts an offer's meter back: the offer is laid as it was before a person moved it. */
  readonly layAnew: (() => void) | null;
  /** The wiring a finger still changes: shown, and saved when it lets go. */
  readonly hold: (wiring: StudioWiring | null) => void;
  readonly held: StudioWiring | null;
  /** The wiring that stands at this moment, which the screen may be a step behind; `undefined` in an offer. */
  readonly now: () => StudioWiring | undefined;
  /** One change saved; of an offer's own meter, kept with the step. */
  readonly save: (make: WiringMade) => void;
}): MoveActs {
  const { thing, works, surfaces, under, stood, homes, hold, held, save } = input;
  const place = thing === null || works === null ? null : standsAt(works, thing);
  /** Where the thing stands now: a held arrow key steps faster than the screen draws. */
  const placeNow = (): WirePlace | null => {
    const wiring = input.now();
    if (thing === null || wiring === undefined) return place;
    return (thing.of === 'all' ? wiring.boxes[0]?.place : placeGiven(wiring, thing)) ?? place;
  };
  const put = (at: Touched) => {
    // Where it cannot be, it stays at the last good place the finger passed.
    const next = under(at) ?? held;
    hold(null);
    if (next !== null && thing !== null) save(placesOf(thing, next, stood));
  };
  const moved = (next: WirePlace) => {
    if (thing === null || thing.of === 'all') return;
    input.letGo();
    save((now) => thingMoved(now, thing, next, stood));
  };
  return {
    holdAt: (at) => {
      if (at === null) {
        input.letGo();
        hold(null);
        return;
      }
      const next = under(at);
      if (next !== null) hold(next);
    },
    putAt: put,
    inside: (inside) => {
      if (place === null) return;
      if (place.on === 'wall' || place.on === 'inside') {
        moved({ ...place, on: inside ? 'inside' : 'wall', setBy: 'person' });
      } else if (place.on === 'ground') {
        const { room: _room, ...open } = place;
        moved({ ...open, ...(inside ? { room: true } : {}), setBy: 'person' });
      }
    },
    nudge: (right, up) => {
      const place = placeNow();
      if (place === null || surfaces === null) return;
      const face = place.faceDeg * RADIANS;
      const [side, ahead] = [right * NUDGE_M, up * NUDGE_M];
      const onWall = place.on === 'wall' || place.on === 'inside';
      // To the right of a person before it; up a wall, or away from them on a floor.
      const east = -Math.cos(face) * side - (onWall ? 0 : Math.sin(face) * ahead);
      const north = Math.sin(face) * side - (onWall ? 0 : Math.cos(face) * ahead);
      const roof =
        'roof' in place
          ? (surfaces.floors.find(({ id }) => id === place.roof)?.roof ?? null)
          : null;
      const at = { east: place.at.east + east, north: place.at.north + north };
      put({ roof, wall: onWall, at, upM: upOf(surfaces, place) + (onWall ? ahead : 0) });
    },
    placeOn: (on) => {
      if (place === null || surfaces === null) return;
      if (on !== 'inside') put(touchedOn(surfaces, place, on));
      else if (place.on === 'wall') moved({ ...place, on: 'inside', setBy: 'person' });
    },
    putBack: () => {
      if (works === null || thing === null) return;
      input.letGo();
      if (input.layAnew !== null) {
        input.layAnew();
        return;
      }
      const { boxes } = works.wiring;
      const ownPlace = (now: StudioWiring): StudioWiring => {
        if (thing.of === 'board' || thing.of === 'joins') {
          return thingPutBack(now, thing, input.homeOf) ?? now;
        }
        return (homes ?? []).reduce((made, home, i) => {
          const box = boxes[i]?.id;
          if (thing.of !== 'all') return i === 0 ? thingMoved(made, thing, home) : made;
          return box === undefined ? made : thingMoved(made, { of: 'box', box }, home);
        }, now);
      };
      // Where it stood as *Move* opened comes first; from there, the place the studio gives it.
      save((now) => takenBack(input.opened, now) ?? ownPlace(now));
    },
    meterRight: () => {
      if (place !== null) moved({ ...place, setBy: 'person' });
    },
  };
}
