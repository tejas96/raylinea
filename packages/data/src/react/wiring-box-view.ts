import {
  BIT_BIG_PERCENT,
  type BoxId,
  type BoxLoad,
  endsOnBox,
  houseHoldersOf,
  placeHasUse,
  placesFor,
  type StringOnBox,
  stringMadeAt,
  type WiringRules,
  type WiringSupply,
} from '@raylinea/domain';
import type { WiringCounted } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringWorks } from './use-wiring-works';
import { chipsOf, faultOfBox } from './wiring-bar-view';
import { boardlessOf, boardRowsOf } from './wiring-boards-view';
import { faultsShown } from './wiring-fault-shown';
import { inverterNamed, oneModelOf } from './wiring-inverter-name';
import { typedIn } from './wiring-number-view';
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
export function boxCardOf(
  works: WiringWorks,
  id: BoxId,
  { rules, supply }: { readonly rules: WiringRules; readonly supply: WiringSupply },
): BoxCardView | null {
  const { read, faults } = works;
  const load = read.boxes.find(({ box }) => box.id === id);
  if (load === undefined) return null;
  const count = read.boxes.length;
  return {
    ...{ box: id, nth: count > 1 ? load.nth : null, name: inverterNamed(load.model) },
    ...{ panels: load.panels, panelKw: load.panelKw, count },
    phase: supply.phases === 3 ? (load.box.phase ?? null) : null,
    inputs: inputsOf(works, load, rules),
    fault: faultOfBox(faults, load.nth),
  };
}

/**
 * Two that carry as many panels each leave half; else only the other one is sure to work on. In a house that
 * no line comes to an inverter works on only beside one that holds it up.
 */
function stopsOf(count: number, { read, wiring }: WiringWorks): StopsLeft | null {
  if (count < 2) return null;
  const { boxes } = read;
  if (wiring.grid === 'none') {
    const holders = houseHoldersOf(wiring, read);
    const [first, ...more] = boxes.filter(({ box }) => holders.has(box.id));
    const allHold = holders.has('ac') || more.length + 1 === boxes.length;
    if (first !== undefined && more.length === 0 && !allHold) return { only: first.nth };
    if (!allHold) return null;
  }
  if (count > 2) return 'others';
  const panels = boxes.map((box) => box.panels);
  return Math.min(...panels) >= Math.max(...panels) * EVEN_SHARE ? 'half' : 'other';
}
const EVEN_SHARE = 0.9;

/** What the last press of − or + did beside the number itself; else what is wrong with one of them. */
function noteOf(
  works: WiringWorks,
  counted: WiringCounted | 'failed' | 'same' | null,
  models: readonly InverterOffered[],
): BoxesNote | null {
  const named = (key: string | null | undefined) => {
    const model = models.find((one) => one.key === key);
    return model === undefined ? null : { key: model.key, name: inverterNamed(model) };
  };
  if (typeof counted === 'string') return { kind: counted };
  if (counted !== null && !counted.answer.ok) return { kind: 'refused', why: counted.answer.why };
  // What cannot be speaks first, then what the site does not allow, then what would only be cheaper.
  const faults = faultsShown(works).filter((each) => BOX_FAULTS.has(each.fault.kind));
  const [worst] = faults;
  if (worst !== undefined && (worst.tone === 'red' || SITE_FAULTS.has(worst.fault.kind))) {
    return { kind: 'fault', fault: worst };
  }
  if (counted !== null) {
    const [to, from] = [named(counted.swapped?.to), named(counted.swapped?.from)];
    if (to !== null && from !== null) {
      return { kind: 'swapped', to: to.name, from: from.name, keep: from.key };
    }
  }
  if (worst !== undefined) return { kind: 'fault', fault: worst };
  const better = named(counted?.better);
  return better === null ? null : { kind: 'better', to: better.name, key: better.key };
}
const SITE_FAULTS: ReadonlySet<string> = new Set(['one_phase_meter', 'over_load']);
const BOX_FAULTS: ReadonlySet<string> = new Set([
  ...SITE_FAULTS,
  ...['three_phase', 'one_phase', 'other_volts', 'phase_gap'],
  ...['gone', 'blocked', 'indoors'],
  'over_panels',
  'free',
  'full',
  'empty',
  'big',
  'too_big',
]);

/** The card of all inverters, with − and +. */
export function boxesViewOf(
  works: WiringWorks,
  rules: WiringRules,
  counted: {
    /** What a share over so many inverters says: the most this roof feeds. */
    readonly now: WiringCounted | null;
    /** The last press of − or +, while its wiring is the one that stands. */
    readonly last: WiringCounted | 'failed' | 'same' | null;
    readonly working: boolean;
    /** The number pressed last, while its share is worked out. */
    readonly aim: number | null;
  },
  models: readonly InverterOffered[],
): BoxesView {
  const { read, wiring, faults } = works;
  // The number changes with the press; its inverters follow.
  const boxesIn = read.boxes.length;
  const count = counted.aim ?? boxesIn;
  const most = counted.now?.most ?? null;
  const one = oneModelOf(wiring);
  const acKw = read.boxes.reduce((sum, { spec }) => sum + (spec?.acKw ?? 0), 0);
  const kw = one?.kw ?? (boxesIn === 0 ? 0 : acKw / boxesIn);
  // What small inverters carry beside these stays with them.
  const beside = read.strings.reduce(
    (sum, { line, panels }) => (line === null ? sum : sum + panels.length),
    0,
  );
  const panelKw = read.panels === 0 ? 0 : read.panelKw * (1 - beside / read.panels);
  const band = rules.bandPercent;
  const slides = boxesIn > BOX_PICTURES_MOST && band !== null && kw > 0;
  const boxes = read.boxes.map(
    (load): BoxTile => ({
      ...{ box: load.box.id, nth: load.nth, kw: load.spec?.acKw ?? null, panels: load.panels },
      strings: chipsOf(read, load.strings),
      fault: faultOfBox(faults, load.nth),
    }),
  );
  return {
    ...{ name: one, count, boxes, acKw, stops: stopsOf(count, works) },
    panelKw: read.boxes.reduce((sum, load) => sum + load.panelKw, 0),
    less: count > 1,
    more: most === null || count < most ? true : { most, least: counted.now?.least ?? 0 },
    slider: slides
      ? {
          from: Math.min(count, Math.max(1, Math.ceil((panelKw * PERCENT) / (kw * band.to)))),
          // Past the end that is worth its money, + still goes on; never past the most this roof feeds.
          to: Math.max(
            count,
            Math.min(
              most ?? Number.POSITIVE_INFINITY,
              Math.max(count + 1, Math.floor((panelKw * PERCENT) / (kw * BIT_BIG_PERCENT))),
            ),
          ),
          typed: typedIn(count, [1, Math.max(count, most ?? count)], ''),
        }
      : null,
    working: counted.working,
    note: noteOf(works, counted.last, models),
    boards:
      boxesIn > BOX_PICTURES_MOST
        ? { rows: boardRowsOf(works, rules), boardless: boardlessOf(works, rules) }
        : null,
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
