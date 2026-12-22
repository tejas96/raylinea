import { type BoxLoad, FULL_SUN_HOURS, madeForOutside, type WirePlace } from '@raylinea/domain';
import { type InHand, standsAt, type useWiringMove } from './use-wiring-move';
import type { WiringWorks } from './use-wiring-works';
import type { MoveView } from './wiring-parts-shown';

type Held = ReturnType<typeof useWiringMove>;

type CablesOfIt = Pick<MoveView, 'metres' | 'lossPercent' | 'loses'>;
const NO_CABLES: CablesOfIt = { metres: null, lossPercent: null, loses: false };

/** The metres of the cables that hang on the thing in hand, and the most any of them loses. */
function cablesOf({ wiring, cables, worked }: WiringWorks, thing: InHand): CablesOfIt {
  if (cables === null || worked === null) return NO_CABLES;
  if (thing.of === 'box' || thing.of === 'all') {
    const mine = cables.strings.filter(({ box }) => thing.of === 'all' || box === thing.box);
    const ids = new Set(mine.map(({ string }) => string));
    const works = worked.strings.filter(({ string }) => ids.has(string));
    return {
      metres: mine.reduce((sum, { metres }) => sum + metres, 0),
      lossPercent: works.length === 0 ? null : Math.max(...works.map((each) => each.lossPercent)),
      loses: works.some(({ state }) => state === 'loses'),
    };
  }
  const last = worked.grid.find(({ goes }) => goes === 'to_meter');
  return wiring.boxes.length === 0 || last === undefined
    ? NO_CABLES
    : { metres: last.metres, lossPercent: last.lossPercent, loses: last.state === 'loses' };
}

const loadOf = ({ read }: WiringWorks, thing: InHand): BoxLoad | undefined =>
  thing.of === 'box' ? read.boxes.find(({ box }) => box.id === thing.box) : read.boxes[0];

/** What the place of an inverter does to it: nothing to say of the meter or a board. */
function standsWell(
  works: WiringWorks,
  load: BoxLoad | undefined,
  place: WirePlace | null,
  held: Held,
): Pick<MoveView, 'room' | 'warns' | 'gone' | 'rain' | 'hours' | 'full'> {
  const room = place?.on === 'inside' || (place?.on === 'ground' && place.room === true);
  if (load === undefined) {
    return { room, warns: [], gone: null, rain: false, hours: null, full: false };
  }
  const read = works.places.get(load.box.id);
  const lost = place?.on === 'roof' ? 'roof' : 'wall';
  const hours = room ? 0 : (held.hoursAt(place) ?? read?.hours ?? null);
  return {
    room,
    warns: read?.warns ?? [],
    gone: read?.gone === true ? lost : null,
    rain: !room && !madeForOutside(load.spec),
    ...{ hours, full: hours !== null && Math.round(hours) > FULL_SUN_HOURS },
  };
}

/** What *Move* says of the thing in hand where it stands now. */
export function moveViewOf(works: WiringWorks, thing: InHand, held: Held): MoveView {
  const place = standsAt(works, thing);
  const load = thing.of === 'box' || thing.of === 'all' ? loadOf(works, thing) : undefined;
  return {
    thing,
    nth: thing.of === 'box' && works.read.boxes.length > 1 ? (load?.nth ?? null) : null,
    count: works.read.boxes.length,
    on: place?.on ?? null,
    refused: held.no?.why ?? null,
    ...standsWell(works, load, place, held),
    ...cablesOf(works, thing),
    back: held.homes !== null,
    guess: thing.of === 'meter' && works.wiring.meter?.setBy !== 'person',
  };
}
