import type { StudioDocument } from './document';
import {
  endsOnBox,
  type InverterModel,
  type StudioWiring,
  WIRING_BOXES_MAX,
  WIRING_MAKER,
  WIRING_MODELS_MAX,
  WIRING_STRINGS_MAX,
  type WiredBox,
  type WiredString,
  type WirePlace,
  type WiringAir,
  type WiringPhase,
} from './wiring';
import {
  type BoxId,
  boxIdOf,
  type ModelId,
  modelIdOf,
  type StringId,
  stringIdOf,
} from './wiring-ids';
import { isSmall, unitsUnder } from './wiring-lines';
import { lineKw, onOneWire, phasesShared, sunOn } from './wiring-phases';
import { type PanelAt, type RowsRead, rowsRead, runsOfPanels } from './wiring-runs';

/**
 * A laid wiring as the design keeps it once a person says yes (`T-M05-006`). What they told before stays:
 * the meter, the limit on what goes out, a diesel set. What names an inverter that
 * is gone goes in the same change (`wiringTidied`).
 */

/** A string as the maker laid it: on which box, on which of its inputs, and its panels in order. */
export interface LaidString {
  readonly box: number;
  readonly input: number;
  readonly panels: readonly PanelAt[];
}

/** An AC line as it was laid: the model of the small inverters under its panels, by its place in `models`. */
export interface LaidLine {
  readonly model: number;
  readonly panels: readonly PanelAt[];
}

/** An inverter as it was laid: `was` where it stands in the design already, and keeps its name. */
export interface TakenBox {
  /** Its place in `models`. */
  readonly model: number;
  readonly was?: BoxId;
  readonly place: WirePlace;
  readonly setBy: WiredBox['setBy'];
  /** It stays where it stands, on its phase. */
  readonly stays?: boolean;
}

export interface TakenOffer {
  readonly boxes: readonly TakenBox[];
  readonly models: readonly Omit<InverterModel, 'id'>[];
  readonly strings: readonly LaidString[];
  /** The lines of small inverters, after the strings. */
  readonly lines: readonly LaidLine[];
  /** The strings of the wiring before that stay as they are, on boxes that stay. */
  readonly stays: readonly WiredString[];
  readonly air: WiringAir;
  /** Where the studio guesses the meter, while nobody told. */
  readonly meter: WirePlace | null;
  readonly offGrid: boolean;
  /** What the site's meter has. */
  readonly phases: 1 | 3;
}

/** The kW of an inverter or of a line on the one phase it takes; `null` for one of 3 phases. */
const onePhaseKw = (spec: InverterModel['spec'] | undefined, units: number): number | null => {
  if (spec === undefined || (spec.phases ?? 1) !== 1) return null;
  return isSmall(spec) ? lineKw(spec, units) : (spec.acKw ?? 0);
};

/**
 * The phase of each box, then of each line. What stays keeps its own: its cable is on it, and the rest is
 * shared round it.
 */
function phasesOf(
  { boxes, models, lines, stays, phases, offGrid }: TakenOffer,
  before: StudioWiring | undefined,
): readonly (WiringPhase | undefined)[] {
  if (offGrid || phases !== 3) return [];
  const kept = new Map(
    boxes.flatMap(({ was, stays: here }) => {
      const box = here === true ? before?.boxes.find(({ id }) => id === was) : undefined;
      return box?.phase === undefined ? [] : [[box.id, box] as const];
    }),
  );
  const own = boxes.map(({ was }) => (was === undefined ? undefined : kept.get(was)?.phase));
  const loads = [
    ...boxes.map(({ model }, i) =>
      own[i] === undefined ? onePhaseKw(models[model]?.spec, 1) : null,
    ),
    ...lines.map(({ model, panels }) => {
      const spec = models[model]?.spec;
      const units = spec === undefined || !isSmall(spec) ? 0 : unitsUnder(spec, panels);
      return onePhaseKw(spec, units);
    }),
  ];
  const stands = before && sunOn({ ...before, boxes: [...kept.values()], strings: stays });
  return phasesShared(loads, stands).map((phase, i) => own[i] ?? phase);
}

/** One device: the same item with the same facts, so what a person typed for it stays. */
export const sameModel = (a: Omit<InverterModel, 'id'>, b: Omit<InverterModel, 'id'>): boolean =>
  a.item === b.item &&
  a.brand === b.brand &&
  a.model === b.model &&
  JSON.stringify([a.spec, a.filledIn]) === JSON.stringify([b.spec, b.filledIn]);

/** The models with an id each: the one it had, else the lowest number that is free. */
function modelsNamed(
  models: readonly Omit<InverterModel, 'id'>[],
  before: readonly InverterModel[],
): readonly InverterModel[] | null {
  if (models.length > WIRING_MODELS_MAX) return null;
  const used = new Set<ModelId>();
  const held = models.map((model) => {
    const same = before.find((each) => !used.has(each.id) && sameModel(each, model));
    if (same !== undefined) used.add(same.id);
    return same?.id;
  });
  let next = 1;
  const named: InverterModel[] = [];
  for (const [i, model] of models.entries()) {
    let id = held[i] ?? modelIdOf(next);
    while (held[i] === undefined && id !== null && used.has(id)) id = modelIdOf(++next);
    if (id === null) return null;
    used.add(id);
    named.push({ ...model, id });
  }
  return named;
}

/** The boxes with a name each: the one it had, else the next one never given. */
function boxesNamed(
  offer: TakenOffer,
  models: readonly InverterModel[],
  phases: readonly (WiringPhase | undefined)[],
  last: number,
): { readonly boxes: readonly WiredBox[]; readonly last: number } | null {
  if (offer.boxes.length > WIRING_BOXES_MAX) return null;
  const boxes: WiredBox[] = [];
  let given = last;
  for (const [i, { model: at, was, place, setBy }] of offer.boxes.entries()) {
    const id = was ?? boxIdOf(++given);
    const model = models[at]?.id;
    if (id === null || model === undefined) return null;
    const phase = phases[i];
    boxes.push({ id, model, ...(phase === undefined ? {} : { phase }), place, setBy });
  }
  return { boxes, last: given };
}

/** The new strings with those that stay, each at its own place: it keeps its number and its colour. */
function withStays(
  fresh: readonly WiredString[],
  stays: readonly WiredString[],
  before: StudioWiring | undefined,
): readonly WiredString[] {
  const nthOf = new Map(before?.strings.map(({ id }, i) => [id, i]));
  const strings = [...fresh];
  const byNth = [...stays].sort((a, b) => (nthOf.get(a.id) ?? 0) - (nthOf.get(b.id) ?? 0));
  for (const stay of byNth) strings.splice(nthOf.get(stay.id) ?? 0, 0, stay);
  return strings;
}

/** The new strings in the order a person reads them, inverter by inverter and input by input, then the lines. */
function stringsNamed(
  offer: TakenOffer,
  { boxes, models, phases }: Named,
  rows: RowsRead,
  last: number,
): { readonly strings: readonly WiredString[]; readonly last: number } | null {
  let given = last;
  const strings: WiredString[] = [];
  const add = (to: WiredString['to'], on: readonly PanelAt[]): boolean => {
    const id: StringId | null = stringIdOf(++given);
    if (id !== null) strings.push({ id, to, runs: runsOfPanels(on, rows), setBy: 'system' });
    return id !== null;
  };
  for (const { box, input, panels } of offer.strings) {
    const to = boxes[box]?.id;
    if (to === undefined || !add({ box: to, input }, panels)) return null;
  }
  const places = new Map(boxes.map(({ id }, i) => [id, i]));
  const at = ({ to }: WiredString) => (endsOnBox(to) ? (places.get(to.box) ?? 0) : 0);
  const input = ({ to }: WiredString) => (endsOnBox(to) ? to.input : 0);
  strings.sort((a, b) => at(a) - at(b) || input(a) - input(b));
  for (const [i, { model, panels }] of offer.lines.entries()) {
    const line = models[model]?.id;
    const phase = phases[boxes.length + i];
    const to = line && { line, ...(phase === undefined ? {} : { phase }) };
    if (to === undefined || !add(to, panels)) return null;
  }
  return { strings, last: given };
}

/** The boxes and the models of an offer with their names, and the phase of each box, then of each line. */
interface Named {
  readonly boxes: readonly WiredBox[];
  readonly models: readonly InverterModel[];
  readonly phases: readonly (WiringPhase | undefined)[];
}

/** The wiring of a design once it is laid; `null` where the design holds no more of them. */
export function wiringTaken(
  { panels, wiring: before }: Pick<StudioDocument, 'panels' | 'wiring'>,
  offer: TakenOffer,
): StudioWiring | null {
  const count = offer.strings.length + offer.lines.length + offer.stays.length;
  const models =
    count > WIRING_STRINGS_MAX ? null : modelsNamed(offer.models, before?.models ?? []);
  if (models === null) return null;
  const phases = phasesOf(offer, before);
  const named = boxesNamed(offer, models, phases, before?.lastBox ?? 0);
  if (named === null) return null;
  const { boxes, last: lastBox } = named;
  const rows = rowsRead(panels?.rows ?? []);
  const fresh = stringsNamed(offer, { boxes, models, phases }, rows, before?.lastString ?? 0);
  if (fresh === null) return null;
  const taken: StudioWiring = {
    ...before,
    ...(before?.meter === undefined && offer.meter !== null ? { meter: offer.meter } : {}),
    maker: WIRING_MAKER,
    grid: offer.offGrid ? 'none' : 'meter',
    ...{ models, boxes, lastBox },
    strings: withStays(fresh.strings, offer.stays, before),
    lastString: fresh.last,
    air: offer.air,
  };
  // What stays lets go of its phase too, where the site has only one.
  return offer.offGrid || offer.phases !== 3 ? onOneWire(taken) : taken;
}
