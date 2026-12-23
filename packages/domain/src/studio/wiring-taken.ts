import type { StudioDocument } from './document';
import {
  endsOnBox,
  type InverterModel,
  type StudioWiring,
  WIRING_BOXES_MAX,
  WIRING_MAKER,
  WIRING_MODELS_MAX,
  WIRING_PHASES,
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
import { type PanelAt, rowsRead, runsOfPanels } from './wiring-runs';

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

/** An inverter as it was laid: `was` where it stands in the design already, and keeps its name. */
export interface TakenBox {
  /** Its place in `models`. */
  readonly model: number;
  readonly was?: BoxId;
  readonly place: WirePlace;
  readonly setBy: WiredBox['setBy'];
}

export interface TakenOffer {
  readonly boxes: readonly TakenBox[];
  readonly models: readonly Omit<InverterModel, 'id'>[];
  readonly strings: readonly LaidString[];
  /** The strings of the wiring before that stay as they are, on boxes that stay. */
  readonly stays: readonly WiredString[];
  readonly air: WiringAir;
  /** Where the studio guesses the meter, while nobody told. */
  readonly meter: WirePlace | null;
  /** What the site's meter has. */
  readonly phases: 1 | 3;
}

/** The phase of each 1-phase box on a 3-phase meter: the one that carries the least so far. */
export function phasesShared(
  loads: readonly (number | null)[],
): readonly (WiringPhase | undefined)[] {
  const on = new Map<WiringPhase, number>(WIRING_PHASES.map((phase) => [phase, 0]));
  return loads.map((kw) => {
    if (kw === null) return undefined;
    const [least] = [...on].sort(([a, x], [b, y]) => x - y || a - b);
    if (least === undefined) return undefined;
    on.set(least[0], least[1] + kw);
    return least[0];
  });
}

const phasesOf = ({ boxes, models, phases }: TakenOffer) =>
  phasesShared(
    boxes.map(({ model }) => {
      const spec = models[model]?.spec;
      return phases === 3 && spec?.kind === 'inverter' && spec.phases === 1
        ? (spec.acKw ?? 0)
        : null;
    }),
  );

/** One device: the same item with the same facts, so what a person typed for it stays. */
const sameModel = (a: Omit<InverterModel, 'id'>, b: Omit<InverterModel, 'id'>): boolean =>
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
  last: number,
): { readonly boxes: readonly WiredBox[]; readonly last: number } | null {
  if (offer.boxes.length > WIRING_BOXES_MAX) return null;
  const phases = phasesOf(offer);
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

/** The wiring of a design once it is laid; `null` where the design holds no more of them. */
export function wiringTaken(
  { panels, wiring: before }: Pick<StudioDocument, 'panels' | 'wiring'>,
  offer: TakenOffer,
): StudioWiring | null {
  const models = modelsNamed(offer.models, before?.models ?? []);
  const named = models === null ? null : boxesNamed(offer, models, before?.lastBox ?? 0);
  if (models === null || named === null) return null;
  const { boxes, last: lastBox } = named;
  if (offer.strings.length + offer.stays.length > WIRING_STRINGS_MAX) return null;
  const rows = rowsRead(panels?.rows ?? []);
  let lastString = before?.lastString ?? 0;
  const laid: WiredString[] = [];
  for (const { box, input, panels: on } of offer.strings) {
    const id: StringId | null = stringIdOf(++lastString);
    const to = boxes[box]?.id;
    if (id === null || to === undefined) return null;
    laid.push({ id, to: { box: to, input }, runs: runsOfPanels(on, rows), setBy: 'system' });
  }
  // A person reads the strings inverter by inverter, input by input.
  const places = new Map(boxes.map(({ id }, i) => [id, i]));
  const at = ({ to }: WiredString) => (endsOnBox(to) ? (places.get(to.box) ?? 0) : 0);
  const input = ({ to }: WiredString) => (endsOnBox(to) ? to.input : 0);
  const fresh = laid.sort((a, b) => at(a) - at(b) || input(a) - input(b));
  const strings = withStays(fresh, offer.stays, before);
  return {
    ...before,
    ...(before?.meter === undefined && offer.meter !== null ? { meter: offer.meter } : {}),
    maker: WIRING_MAKER,
    grid: before?.grid ?? 'meter',
    ...{ models, boxes, strings, lastString, lastBox },
    air: offer.air,
  };
}
