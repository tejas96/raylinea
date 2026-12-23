import type { CableLegs } from './cable-panels';
import { wiringCablesOf } from './cable-router';
import { outBy } from './cable-surfaces';
import type { StudioDocument } from './document';
import type { StudioWiring, WirePlace } from './wiring';
import { choicesOf, countOf, documentOf, offersOf } from './wiring-answer-make';
import { companyCasesOf } from './wiring-board-stands';
import { placeGone, placeReadOf } from './wiring-box-place';
import type { WiringGround } from './wiring-ground';
import { homesOf } from './wiring-homes';
import type { BoxId } from './wiring-ids';
import type { BoxPlaceRead } from './wiring-place-read';
import type { WallHours } from './wiring-shapes';
import { standSizeOf } from './wiring-stand-size';
import { floorOfHung, wallFootAt } from './wiring-wall-spots';
import type { WiringAskOf, WiringRouted, WiringWant, WiringWants } from './wiring-wants';

/** What the wiring's worker answers (`T-M05-006`), over a design made ready once (`wiringGroundOf`). */

/** How high a thing on its own stand is looked at. */
const STAND_EYE_M = 1;

/** The hours of sun a place gets a day; none inside a room. */
function hoursAt({ surfaces, sunOn, openSun }: WiringGround, place: WirePlace): number {
  if (place.on === 'inside' || (place.on === 'ground' && place.room === true)) return 0;
  if (place.on === 'wall') {
    const hung = floorOfHung(surfaces, place);
    return hung === null ? 0 : sunOn(hung.wall, hung.alongM, hung.floorM).hours;
  }
  const floor = place.on === 'roof' ? surfaces.floors.find(({ id }) => id === place.roof) : null;
  return openSun(place.at, (floor?.upAt(place.at) ?? 0) + STAND_EYE_M, floor?.roof ?? null);
}

function cablesOf(ground: WiringGround, ask: WiringAskOf<'cables'>): WiringRouted {
  const { wiring, legs, rules } = ask;
  const steel: CableLegs = new Map(Object.entries(legs));
  const document = documentOf(ground, ask);
  return {
    cables: wiringCablesOf({
      ...{ document, wiring, scene: ground.scene, legs: steel },
      company: companyCasesOf(rules.facts, wiring),
    }),
    places: placesOf(ground, document, wiring),
  };
}

function placesOf(ground: WiringGround, document: StudioDocument, wiring: StudioWiring) {
  const { surfaces } = ground;
  const all = wiring.boxes.flatMap(({ id, model, place }) => {
    const spec = wiring.models.find((each) => each.id === model)?.spec;
    return spec === undefined ? [] : [{ id, place, size: standSizeOf(spec) }];
  });
  return new Map(
    all.map((box): readonly [BoxId, BoxPlaceRead] => {
      const others = all.filter(({ id }) => id !== box.id);
      const read = placeReadOf(document, surfaces, box, others);
      const gone = placeGone(surfaces, box.place);
      // The hours are of the open roof: under panels their shade is what counts.
      const hours = read.tip === 'under_panels' ? 0 : hoursAt(ground, box.place);
      return [box.id, { ...read, gone, hours }];
    }),
  );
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
