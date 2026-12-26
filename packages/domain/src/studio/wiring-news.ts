import type { StudioDocument } from './document';
import {
  endsOnBox,
  type InverterFacts,
  type InverterModel,
  type StudioWiring,
  type WiringAir,
} from './wiring';
import { factOf, factSet } from './wiring-facts-edit';
import type { WiringRules } from './wiring-lengths';
import { wiringRecut } from './wiring-rejoin';

/**
 * A wiring beside what the weather station and the catalog say now: it never changes by itself
 * when they do, so the difference is told, and one yes takes the newer numbers over.
 */

/** The numbers there are now; `null` for the air while no station says it. */
export interface WiringNow {
  readonly air: WiringAir | null;
  /** The catalog's inverters by the id of their item. */
  readonly sheets: ReadonlyMap<string, InverterModel['spec']>;
}

export interface WiringNews {
  /** The coldest dawn as the station has it now; `null`: the same. */
  readonly coldC: number | null;
  /** The same of the hottest day. */
  readonly hotC: number | null;
  /** So many of the inverters' datasheets have other numbers. */
  readonly sheets: number;
}

/** A station's new record moves a string's length only from about this much on. */
const DEGREES_MOVED = 0.5;

/** The air to take over; `null` where a person typed it, or it is the same. */
function airNow({ air }: StudioWiring, now: WiringAir | null): WiringAir | null {
  if (now === null || air.from === 'typed') return null;
  return movedC(air.coldC, now.coldC) === null && movedC(air.hotC, now.hotC) === null ? null : now;
}

/** The newer of two temperatures; `null` where they are the same to a string. */
const movedC = (was: number, now: number): number | null =>
  Math.abs(now - was) >= DEGREES_MOVED ? now : null;

/** The datasheet of a model that stands, with the numbers a person filled in for it here. */
export const sheetFilled = (
  sheet: InverterFacts,
  { spec, filledIn }: Pick<InverterModel, 'spec' | 'filledIn'>,
): InverterFacts => filledIn.reduce((made, path) => factSet(made, path, factOf(spec, path)), sheet);

/** A model with the datasheet's numbers of now, what a person filled in here kept; `null` where they are the same. */
function modelNow(model: InverterModel, { sheets }: WiringNow): InverterModel | null {
  const sheet = model.item === null ? undefined : sheets.get(model.item);
  if (sheet === undefined) return null;
  const spec = sheetFilled(sheet, model);
  const [is, was] = [spec, model.spec].map((facts) => new Map(Object.entries(facts)));
  // A fact that the copy does not have at all came to the catalog later: nothing a person sees is new.
  const other = [...(was ?? [])].some(
    ([fact, value]) =>
      value !== undefined && JSON.stringify(is?.get(fact) ?? null) !== JSON.stringify(value),
  );
  return other ? { ...model, spec } : null;
}

/** What is newer than the wiring; `null` with nothing. */
export function wiringNewsOf(wiring: StudioWiring, now: WiringNow): WiringNews | null {
  const air = airNow(wiring, now.air);
  const sheets = wiring.models.filter((model) => modelNow(model, now) !== null).length;
  if (air === null) return sheets === 0 ? null : { coldC: null, hotC: null, sheets };
  const { coldC, hotC } = wiring.air;
  return { coldC: movedC(coldC, air.coldC), hotC: movedC(hotC, air.hotC), sheets };
}

/** The design with the newer numbers in its wiring: strings that no longer fit are cut again. */
export function wiringRenewed(
  document: StudioDocument,
  now: WiringNow,
  rules: WiringRules,
): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined) return document;
  const renewed: StudioWiring = {
    ...wiring,
    air: airNow(wiring, now.air) ?? wiring.air,
    models: wiring.models.map((model) => modelNow(model, now) ?? model),
  };
  const inputs = wiring.strings.flatMap(({ to }) => (endsOnBox(to) ? [to] : []));
  return wiringRecut({ ...document, wiring: renewed }, inputs, rules);
}
