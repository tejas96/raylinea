import { type StudioWiring, thingMoved, type WirePlace } from '@raylinea/domain';
import type { CableSurfaces, Touched } from '@raylinea/domain/studio-kernel';
import { type InHand, standsAt } from './use-wiring-move';
import type { WiringWorks } from './use-wiring-works';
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
  const upM = 'upM' in place ? place.upM : 0;
  return { roof: on === 'ground' ? null : roof, wall: on === 'wall', at, upM };
}

/** A thing of the wiring dragged, tapped to a place, moved by the keys, or put back. */
export function wiringMoveActs(input: {
  readonly thing: InHand | null;
  readonly works: WiringWorks | null;
  readonly surfaces: CableSurfaces | null;
  /** The wiring with the thing under the finger; `null` where it cannot be there. */
  readonly under: (at: Touched) => StudioWiring | null;
  readonly letGo: () => void;
  readonly homes: readonly WirePlace[] | null;
  /** The wiring a finger still changes: shown, and saved when it lets go. */
  readonly hold: (wiring: StudioWiring | null) => void;
  readonly held: StudioWiring | null;
  /** One change saved; of an offer's own meter, kept with the step. */
  readonly save: (wiring: StudioWiring) => void;
}): MoveActs {
  const { thing, works, surfaces, under, homes, hold, held, save } = input;
  const place = thing === null || works === null ? null : standsAt(works, thing);
  const put = (at: Touched) => {
    // Where it cannot be, it stays at the last good place the finger passed.
    const next = under(at) ?? held;
    hold(null);
    if (next !== null) save(next);
  };
  const moved = (next: WirePlace) => {
    if (works === null || thing === null || thing.of === 'all') return;
    input.letGo();
    save(thingMoved(works.wiring, thing, next));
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
      put({ roof, wall: onWall, at, upM: 'upM' in place ? place.upM + ahead : 0 });
    },
    placeOn: (on) => {
      if (place === null || surfaces === null) return;
      if (on !== 'inside') put(touchedOn(surfaces, place, on));
      else if (place.on === 'wall') moved({ ...place, on: 'inside', setBy: 'person' });
    },
    putBack: () => {
      if (homes === null || works === null || thing === null) return;
      input.letGo();
      const { wiring } = works;
      if (thing.of !== 'all') {
        const [home] = homes;
        if (home !== undefined) save(thingMoved(wiring, thing, home));
        return;
      }
      save(
        homes.reduce((now, home, i) => {
          const box = wiring.boxes[i]?.id;
          return box === undefined ? now : thingMoved(now, { of: 'box', box }, home);
        }, wiring),
      );
    },
    meterRight: () => {
      if (place !== null) moved({ ...place, setBy: 'person' });
    },
  };
}
