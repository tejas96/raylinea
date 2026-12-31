import {
  BOX_FRONT_M,
  type BoxId,
  type BoxLoad,
  batteryAt,
  boardCalled,
  cableNameOf,
  FULL_SUN_HOURS,
  type InHand,
  isDcdb,
  madeForOutside,
  placeGiven,
  type StudioWiring,
  thingPutBack,
  type WirePlace,
} from '@raylinea/domain';
import { standsAt, type useWiringMove } from './use-wiring-move';
import type { WiringWorks } from './use-wiring-works';
import { takenBack, unmoved } from './wiring-move-back';
import type { MoveView } from './wiring-move-shown';

type Held = ReturnType<typeof useWiringMove>;

type CablesOfIt = Pick<MoveView, 'metres' | 'lossPercent' | 'loses' | 'thickest'>;
const NO_CABLES: CablesOfIt = { metres: null, lossPercent: null, loses: false, thickest: false };

/** The inverter whose strings go to the thing in hand: itself, or the one of a DCDB. */
function stringsTo(thing: InHand): BoxId | 'all' | null {
  if (thing.of === 'all') return 'all';
  if (thing.of === 'box') return thing.box;
  return thing.of === 'board' && isDcdb(thing.board) ? (thing.board.boxes[0] ?? null) : null;
}

/** The metres of the cables that hang on the thing in hand, and the most any of them loses. */
function cablesOf({ cables, worked, faults }: WiringWorks, thing: InHand): CablesOfIt {
  if (cables === null || worked === null) return NO_CABLES;
  const most = new Set(
    faults.flatMap((each) => (each.kind === 'loses' && each.thickest ? [each.cable] : [])),
  );
  const own = stringsTo(thing);
  if (own !== null) {
    const mine = cables.strings.filter(({ box }) => own === 'all' || box === own);
    const ids = new Set(mine.map(({ string }) => string));
    const works = worked.strings.filter(({ string }) => ids.has(string));
    return {
      metres: mine.reduce((sum, { metres }) => sum + metres, 0),
      lossPercent: works.length === 0 ? null : Math.max(...works.map((each) => each.lossPercent)),
      loses: works.some(({ state }) => state === 'loses'),
      thickest: works.some(({ string }) => most.has(cableNameOf({ of: 'string', string }))),
    };
  }
  if (thing.of === 'battery') {
    const its =
      thing.joins === 'ac'
        ? worked.grid.find(({ cable }) => cable === 'battery:ac')
        : worked.batteries.find(({ box }) => box === thing.joins);
    if (its === undefined) return NO_CABLES;
    const { metres, lossPercent, state } = its;
    return { metres, lossPercent, loses: state === 'loses', thickest: false };
  }
  // From the inverters to the meter, and what is lost on the longest of the ways there.
  const { grid } = worked;
  if (grid.length === 0) return NO_CABLES;
  const sources = grid.flatMap(({ goes, from }) => (goes === 'to_meter' ? from : []));
  const lost = [...new Set(sources)].map((id) =>
    grid
      .filter(({ from }) => from.includes(id))
      .reduce((sum, { lossPercent }) => sum + lossPercent, 0),
  );
  return {
    metres: grid.reduce((sum, { metres }) => sum + metres, 0),
    lossPercent: lost.length === 0 ? null : Math.max(...lost),
    loses: grid.some(({ state }) => state === 'loses'),
    thickest: grid.some(({ cable }) => most.has(cable)),
  };
}

const loadOf = ({ read }: WiringWorks, thing: InHand): BoxLoad | undefined =>
  thing.of === 'box' ? read.boxes.find(({ box }) => box.id === thing.box) : read.boxes[0];

/** Where the meter, or the panel where solar joins, hung before its wall or its roof went. */
function goneOf({ faults }: WiringWorks, { of }: InHand): MoveView['gone'] {
  const gone = faults.find((fault) => fault.kind === 'meter_gone');
  return gone?.kind === 'meter_gone' && gone.of === of ? gone.from : null;
}

/** Whether it left the place it had as *Move* opened, or a person moved it from the studio's own. */
function goesBack({ wiring }: WiringWorks, thing: InHand, held: Held): boolean {
  const { homes, anew, opened } = held;
  if (!anew && takenBack(opened, wiring) !== null) return true;
  if (thing.of === 'board' || thing.of === 'joins') return thingPutBack(wiring, thing) !== null;
  const places =
    thing.of === 'meter' || thing.of === 'battery'
      ? [placeGiven(wiring, thing)]
      : wiring.boxes
          .filter(({ id }) => thing.of === 'all' || id === thing.box)
          .map(({ place }) => place);
  return (anew || homes !== null) && places.some((place) => place?.setBy === 'person');
}

/** What the place of a battery does to it: the inside of a house has no sun and no rain. */
function batteryStands(
  { wiring, batteries }: WiringWorks,
  joins: BoxId | 'ac',
  place: WirePlace | null,
  room: boolean,
  held: Held,
) {
  const read = batteries.get(joins);
  const hours = room ? 0 : (held.hoursAt(place) ?? read?.hours ?? null);
  const lost = place?.on === 'roof' ? 'roof' : 'wall';
  return {
    warns: read?.warns ?? [],
    tip: read?.tip ?? null,
    gone: read?.gone === true ? lost : null,
    rain: !room && !madeForOutside(batteryAt(wiring, joins)?.spec ?? null),
    ...{ hours, full: hours !== null && Math.round(hours) > FULL_SUN_HOURS },
  } as const;
}

/** What the place of an inverter does to it: of the meter or a board only whether it is gone. */
function standsWell(
  works: WiringWorks,
  thing: InHand,
  load: BoxLoad | undefined,
  place: WirePlace | null,
  held: Held,
): Pick<MoveView, 'room' | 'warns' | 'tip' | 'gone' | 'rain' | 'hours' | 'full'> {
  const room = place?.on === 'inside' || (place?.on === 'ground' && place.room === true);
  if (thing.of === 'battery') {
    return { room, ...batteryStands(works, thing.joins, place, room, held) };
  }
  if (load === undefined) {
    const none = { warns: [], tip: null, rain: false, hours: null, full: false };
    return { room, ...none, gone: goneOf(works, thing) };
  }
  const read = works.places.get(load.box.id);
  const lost = place?.on === 'roof' ? 'roof' : 'wall';
  const hours = room ? 0 : (held.hoursAt(place) ?? read?.hours ?? null);
  return {
    room,
    warns: read?.warns ?? [],
    tip: read?.tip ?? null,
    gone: read?.gone === true ? lost : null,
    rain: !room && !madeForOutside(load.spec),
    ...{ hours, full: hours !== null && Math.round(hours) > FULL_SUN_HOURS },
  };
}

/** Whether a cable went by a person's bend as *Move* opened, and does not now. */
function leftBends(before: StudioWiring | null, now: StudioWiring): boolean {
  const bent = new Map((now.bends ?? []).map(({ cable, points }) => [cable, points.length]));
  return (before?.bends ?? []).some(({ cable, points }) => points.length > (bent.get(cable) ?? 0));
}

/** What stands where the thing in hand stands already; of all the inverters, where any of them does. */
function blockedBy(
  { faults, batteries }: WiringWorks,
  thing: InHand,
  load: BoxLoad | undefined,
): MoveView['blocked'] {
  if (thing.of === 'battery') {
    const { joins } = thing;
    const over = faults.some(
      (each) => each.kind === 'battery' && each.joins === joins && each.fault === 'blocked',
    );
    return batteries.get(joins)?.refused ?? (over ? 'walkway' : null);
  }
  const all = thing.of === 'all';
  const fault = faults.find((each) => each.kind === 'blocked' && (all || each.box === load?.nth));
  return fault?.kind === 'blocked' ? fault.why : null;
}

/** What *Move* says of the thing in hand where it stands now. */
export function moveViewOf(
  works: WiringWorks,
  thing: InHand,
  held: Held,
  /** The wiring as *Move* opened. */
  before: StudioWiring | null,
): Omit<MoveView, 'dragged'> {
  const place = standsAt(works, thing);
  const load = thing.of === 'box' || thing.of === 'all' ? loadOf(works, thing) : undefined;
  const well = standsWell(works, thing, load, place, held);
  return {
    thing,
    board: thing.of === 'board' ? boardCalled(thing.board) : null,
    nth: thing.of === 'box' && works.read.boxes.length > 1 ? (load?.nth ?? null) : null,
    count: works.read.boxes.length,
    on: place?.on ?? null,
    refused: held.no?.why ?? null,
    ...{ blocked: blockedBy(works, thing, load), walkM: BOX_FRONT_M },
    ...well,
    blue: well.gone !== null && held.homes !== null && thing.of !== 'all',
    ...cablesOf(works, thing),
    ...{ back: goesBack(works, thing, held), unbent: leftBends(before, works.wiring) },
    still: held.opened !== null && unmoved(held.opened, works.wiring),
    guess: thing.of === 'meter' && works.wiring.meter?.setBy !== 'person',
  };
}
