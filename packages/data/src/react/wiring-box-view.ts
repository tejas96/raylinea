import {
  type BoxId,
  type BoxLoad,
  endsOnBox,
  placeHasUse,
  placesFor,
  type StringOnBox,
  stringMadeAt,
  type WiringRules,
} from '@raylinea/domain';
import type { WiringCounted } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringWorks } from './use-wiring-works';
import { chipsOf, faultOfBox } from './wiring-bar-view';
import { faultsShown } from './wiring-fault-shown';
import { typedIn } from './wiring-number-view';
import { inverterNamed } from './wiring-offer-view';
import type {
  BoxCardView,
  BoxesNote,
  BoxesView,
  BoxTile,
  InputView,
  PlaceView,
  StopsLeft,
} from './wiring-parts-shown';

/** Up to so many inverters stand as pictures with − and +; from the next on one number says them. */
export const BOX_PICTURES_MOST = 8;
const PERCENT = 100;

/** The inputs of an inverter, each free place on one a + where something could come. */
function inputsOf(works: WiringWorks, load: BoxLoad, rules: WiringRules): readonly InputView[] {
  const { document, wiring, read } = works;
  return load.inputs.map(({ input, strings }, i): InputView => {
    const to: StringOnBox = { box: load.box.id, input: i };
    const open =
      strings.length < input.strings && placeHasUse(document, wiring, to, read.free, rules);
    return { input: i + 1, strings: chipsOf(read, strings), open: open ? to : null };
  });
}

/** The card of one inverter; `null` where it is not there. */
export function boxCardOf(works: WiringWorks, id: BoxId, rules: WiringRules): BoxCardView | null {
  const { read, faults } = works;
  const load = read.boxes.find(({ box }) => box.id === id);
  if (load === undefined) return null;
  const count = read.boxes.length;
  return {
    ...{ box: id, nth: count > 1 ? load.nth : null, name: inverterNamed(load.model) },
    ...{ panels: load.panels, panelKw: load.panelKw, count },
    inputs: inputsOf(works, load, rules),
    fault: faultOfBox(faults, load.nth),
  };
}

const stopsOf = (count: number): StopsLeft | null =>
  count < 2 ? null : count === 2 ? 'half' : 'others';

/** What the last press of − or + did beside the number itself; else what is wrong with one of them. */
function noteOf(
  works: WiringWorks,
  counted: WiringCounted | null,
  models: readonly InverterOffered[],
): BoxesNote | null {
  const named = (key: string | null | undefined) => {
    const model = models.find((one) => one.key === key);
    return model === undefined ? null : { key: model.key, name: inverterNamed(model) };
  };
  if (counted !== null) {
    if (!counted.answer.ok) return { kind: 'refused', why: counted.answer.why };
    const [to, from] = [named(counted.swapped?.to), named(counted.swapped?.from)];
    if (to !== null && from !== null) {
      return { kind: 'swapped', to: to.name, from: from.name, keep: from.key };
    }
  }
  // What puts panels at risk speaks before what would only be cheaper.
  const fault = faultsShown(works).find((each) => BOX_FAULTS.has(each.fault.kind));
  if (fault !== undefined) return { kind: 'fault', fault };
  const better = named(counted?.better);
  return better === null ? null : { kind: 'better', to: better.name, key: better.key };
}
const BOX_FAULTS: ReadonlySet<string> = new Set(['over_panels', 'full', 'empty', 'big']);

/** The card of all inverters, with − and +. */
export function boxesViewOf(
  works: WiringWorks,
  rules: WiringRules,
  counted: {
    /** What a share over the inverters that stand says: the most this roof feeds. */
    readonly now: WiringCounted | null;
    /** The last press of − or +, while its wiring is the one that stands. */
    readonly last: WiringCounted | null;
    readonly working: boolean;
  },
  models: readonly InverterOffered[],
): BoxesView {
  const { read, wiring, faults } = works;
  const count = read.boxes.length;
  const most = counted.now?.most ?? null;
  const [model] = wiring.models;
  const one = wiring.models.length === 1 && model !== undefined ? inverterNamed(model) : null;
  const kw = one?.kw ?? (count === 0 ? 0 : read.acKw / count);
  const band = rules.bandPercent;
  const slides = count > BOX_PICTURES_MOST && band !== null && kw > 0;
  const boxes = read.boxes.map(
    (load): BoxTile => ({
      ...{ box: load.box.id, nth: load.nth, kw: load.spec?.acKw ?? null, panels: load.panels },
      strings: chipsOf(read, load.strings),
      fault: faultOfBox(faults, load.nth),
    }),
  );
  return {
    ...{ name: one, boxes, panelKw: read.panelKw, acKw: read.acKw, stops: stopsOf(count) },
    less: count > 1,
    more: most === null || count < most ? true : { most, least: counted.now?.least ?? 0 },
    slider: slides
      ? {
          from: Math.max(1, Math.ceil((read.panelKw * PERCENT) / (kw * band.to))),
          to: Math.max(count, Math.floor((read.panelKw * PERCENT) / (kw * band.from))),
          typed: typedIn(count, [1, Math.max(count, most ?? count)], ''),
        }
      : null,
    working: counted.working,
    note: noteOf(works, counted.last, models),
  };
}

/** A free place of an input: every string that could come to it, and the panels that wait for one. */
export function placeViewOf(
  { document, wiring, read }: WiringWorks,
  to: StringOnBox,
  rules: WiringRules,
): PlaceView | null {
  const load = read.boxes.find(({ box }) => box.id === to.box);
  if (load === undefined) return null;
  const strings = placesFor(document, wiring, to, rules).flatMap(({ string, panels, refused }) => {
    const mine = read.strings.find((each) => each.string.id === string);
    const [chip] = mine === undefined ? [] : chipsOf(read, [mine.nth]);
    if (mine === undefined || chip === undefined) return [];
    const from = mine.string.to;
    const now = endsOnBox(from) && from.box === to.box ? from.input + 1 : null;
    return [{ ...chip, now, after: panels, refused }];
  });
  const fresh = stringMadeAt(document, wiring, to, read.free, rules)?.panels ?? null;
  const box = read.boxes.length > 1 ? load.nth : null;
  return { box, input: to.input + 1, to, strings, fresh };
}
