import type { CableLegs } from './cable-panels';
import { wiringCablesOf } from './cable-router';
import { outBy } from './cable-surfaces';
import type { StudioDocument } from './document';
import type { StudioWiring } from './wiring';
import { choicesOf, countOf, documentOf, offersOf } from './wiring-answer-make';
import { batterySizeOf } from './wiring-battery';
import { placeGone, placeReadOf } from './wiring-box-place';
import { sunHoursOf, type WiringGround } from './wiring-ground';
import { homesOf } from './wiring-homes';
import type { BoxId } from './wiring-ids';
import { linesLaidOf } from './wiring-maker-lines';
import type { BoxPlaceRead } from './wiring-place-read';
import type { WallHours } from './wiring-shapes';
import { type PlacedThing, standSizeOf } from './wiring-stand-size';
import { wallFootAt } from './wiring-wall-spots';
import type { WiringAskOf, WiringRouted, WiringWant, WiringWants } from './wiring-wants';

/** What the wiring's worker answers, over a design made ready once (`wiringGroundOf`). */

function cablesOf(ground: WiringGround, ask: WiringAskOf<'cables'>): WiringRouted {
  const { wiring, legs, frames, rules } = ask;
  const steel: CableLegs = new Map(Object.entries(legs));
  const document = documentOf(ground, ask);
  return {
    cables: wiringCablesOf({
      ...{ document, wiring, scene: ground.scene, legs: steel, frames, facts: rules.facts },
    }),
    ...placesOf(ground, document, wiring),
  };
}

/** What the place of each inverter and of each battery is like, each beside all the others. */
function placesOf(
  ground: WiringGround,
  document: StudioDocument,
  { boxes, models, batteries = [] }: StudioWiring,
): Pick<WiringRouted, 'places' | 'batteries'> {
  const { surfaces } = ground;
  const inverters = boxes.flatMap(({ id, model, place }) => {
    const spec = models.find((each) => each.id === model)?.spec;
    return spec === undefined ? [] : [{ id, place, size: standSizeOf(spec) }];
  });
  const stores = batteries.map((battery) => {
    const { joins, place } = battery;
    const id: BoxId | 'ac' = joins === 'ac' ? joins : joins.box;
    return { id, place, size: batterySizeOf(battery) };
  });
  const all: readonly PlacedThing[] = [...inverters, ...stores];
  const readOf = (thing: PlacedThing): BoxPlaceRead => {
    const others = all.filter((each) => each !== thing);
    const read = placeReadOf(document, surfaces, thing, others);
    const gone = placeGone(surfaces, thing.place);
    const hours = sunHoursOf(ground, document, thing);
    return { ...read, gone, hours };
  };
  return {
    places: new Map(inverters.map((each) => [each.id, readOf(each)])),
    batteries: new Map(stores.map((each) => [each.id, readOf(each)])),
  };
}

/** The sun on every wall, at each metre along it, over the ground or the roof it stands on. */
const wallsOf = ({ surfaces, sunOn }: WiringGround): readonly WallHours[] =>
  surfaces.walls.map((wall) => {
    const top = surfaces.floors.find(({ roof }) => roof === wall.roof);
    return {
      wall,
      metres: Array.from({ length: Math.max(1, Math.round(wall.lengthM)) }, (_, metre) => {
        const at = outBy(wall.from, wall.along, metre);
        const { floorM } = wallFootAt(surfaces, wall, at);
        return {
          ...{ floorM, topM: top?.upAt(at) ?? floorM },
          hours: sunOn(wall, metre, floorM).hours,
        };
      }),
    };
  });

type Answers = {
  [Want in WiringWant]: (
    ground: WiringGround,
    ask: WiringAskOf<Want>,
  ) => WiringWants[Want]['answer'];
};
const ANSWERS: Answers = {
  offers: offersOf,
  count: countOf,
  choices: choicesOf,
  lines: (ground, { model, ...ask }) =>
    linesLaidOf(ground, { ...ask, document: documentOf(ground, ask) }, model),
  cables: cablesOf,
  walls: wallsOf,
  homes: (ground, ask) => homesOf(ground, documentOf(ground, ask), ask.wiring, ask.of),
};

/** The answer of one ask. */
export const wiringAnswerOf = <Want extends WiringWant>(
  ground: WiringGround,
  want: Want,
  ask: WiringAskOf<Want>,
): WiringWants[Want]['answer'] => ANSWERS[want](ground, ask);
