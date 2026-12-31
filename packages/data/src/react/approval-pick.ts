import { panelKey, roofNameOf, type StepInHand } from '@raylinea/domain';
import { touchedBy } from '@raylinea/domain/studio-kernel';
import { caseNameOf, type HouseDrawn } from './approval-points';
import type { SignAbout, ThingPicked } from './approval-view';
import { objectMet } from './objects-hits';
import { panelSpotsOf } from './panel-spots';
import type { WiringDrawn } from './wiring-drawn';
import type { WiringPress } from './wiring-pressing';
import { wiringTouchOf } from './wiring-touch';

function boxPicked(box: string, { boxes }: WiringDrawn): ThingPicked | null {
  const met = boxes.find(({ id }) => id === box);
  return met === undefined ? null : { of: 'inverter', id: met.id, nth: met.nth };
}

function casePicked(met: WiringDrawn['things'][number] | undefined): ThingPicked | null {
  if (met === undefined) return null;
  const id = caseNameOf(met.key);
  if (met.what === 'battery') return { of: 'battery', id };
  const metered = met.what === 'meter' || met.what === 'joins';
  return metered ? { of: 'meter', id } : { of: 'board', id, called: met.what };
}

function rowPicked(row: string, rows: HouseDrawn['rows'], tables: SteelTables): ThingPicked {
  const table = tables.findIndex((own) => own.includes(row));
  const nth = table < 0 ? rows.findIndex(({ id }) => id === row) : table;
  return { of: 'row', id: row, nth: nth + 1 };
}

/** A thing met as high as what lies behind it is still met before it. */
const LEVEL_M = 0.01;

/** The thing on a roof or on the ground that a tap meets before the house and the panels, met at `up`. */
function objectPicked(
  { sight }: WiringPress,
  objects: HouseDrawn['objects'],
  up: number,
): ThingPicked | null {
  const met = objectMet(objects, sight);
  if (met === null || met.pick.kind !== 'placed' || met.up < up - LEVEL_M) return null;
  const { id } = met.pick;
  const thing = objects.find((each) => each.id === id);
  return thing === undefined ? null : { of: 'object', id, kind: thing.kind };
}

function roofPicked(at: number | null, document: HouseDrawn['document']): ThingPicked | null {
  if (at === null) return null;
  const [roof, name] = [document.roofs[at], roofNameOf(document, at)];
  return roof === undefined || name === null ? null : { of: 'roof', id: roof.id, name };
}

/** The panel rows of each row of steel: a row has its number there. */
export type SteelTables = readonly (readonly string[])[];

/** What a tap on the house names for a note: a case, a thing on the roof, a row of panels, or the roof under it. */
export function thingAt(
  press: WiringPress,
  { document, scene, rows, objects, wiring: drawn }: HouseDrawn,
  tables: SteelTables,
): ThingPicked | null {
  const met = press.flat ? null : touchedBy(document, scene, press.sight);
  const touch = wiringTouchOf(press, drawn, rows, met);
  switch (touch?.of) {
    case 'box':
      return boxPicked(touch.box, drawn);
    case 'thing':
      return casePicked(drawn.things.find(({ thing }) => thing === touch.thing));
    case 'panel': {
      const { up } = panelSpotsOf(rows).get(panelKey(touch.panel))?.at ?? { up: 0 };
      return objectPicked(press, objects, up) ?? rowPicked(touch.panel.row, rows, tables);
    }
    default:
      return objectPicked(press, objects, met?.upM ?? 0) ?? roofPicked(met?.roof ?? null, document);
  }
}

/**
 * A thing that a note names by its id, as the house has it now, so each reader has its name in their own language.
 * `null`: it is gone since, or it is a thing with no name of its own.
 */
export function thingOf(
  id: string,
  { document, rows, objects, wiring: drawn }: HouseDrawn,
  tables: SteelTables,
): ThingPicked | null {
  const string = (document.wiring?.strings ?? []).findIndex((each) => each.id === id);
  if (string >= 0) return { of: 'string', id, nth: string + 1 };
  const object = objects.find((each) => each.id === id);
  if (object !== undefined) return { of: 'object', id, kind: object.kind };
  if (rows.some((row) => row.id === id)) return rowPicked(id, rows, tables);
  const roof = document.roofs.findIndex((each) => each.id === id);
  if (roof >= 0) return roofPicked(roof, document);
  return boxPicked(id, drawn) ?? casePicked(drawn.things.find(({ key }) => caseNameOf(key) === id));
}

/** The step where a thing picked on the house is changed. */
const STEP_OF_THING = {
  ...{ row: 'panels', roof: 'roof', object: 'objects' },
  ...{ string: 'wiring', inverter: 'wiring', battery: 'wiring', board: 'wiring', meter: 'wiring' },
} as const satisfies Record<ThingPicked['of'], StepInHand>;

export const aboutThing = (what: ThingPicked): SignAbout => ({
  ...{ what, step: STEP_OF_THING[what.of], things: [what.id] },
});
