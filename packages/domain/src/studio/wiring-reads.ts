import type { StudioDocument } from './document';
import { filledCells } from './panel-rows';
import {
  endsOnBox,
  type InverterModel,
  type StudioWiring,
  type WiredBox,
  type WiredString,
} from './wiring';
import type { StringId } from './wiring-ids';
import {
  type BoxFacts,
  type InverterInput,
  mostOnBox,
  panelShortAmpsOf,
  type WiringRules,
  worksAt,
} from './wiring-lengths';
import { acKwOf } from './wiring-phases';
import { type PanelAt, panelKey, panelsOfRuns } from './wiring-runs';
import { type StringRead, stringFaultsOf, stringVoltsOf } from './wiring-string-reads';
import { boxOf, inputKey, kwOf, panelsOn, type WiringWork, wiringWorkOf } from './wiring-work';

/**
 * A design's wiring as a person reads it: each string and each inverter by its number, with
 * its kW and the one thing about it that matters most.
 */

/** An input of an inverter, with the numbers of the strings on it. */
export interface InputRead {
  readonly input: InverterInput;
  readonly strings: readonly number[];
}

export interface BoxLoad {
  readonly box: WiredBox;
  /** From 1: what a person reads on its picture. */
  readonly nth: number;
  readonly model: InverterModel;
  /** `null` for one whose datasheet is not that of a string inverter. */
  readonly spec: BoxFacts | null;
  readonly inputs: readonly InputRead[];
  readonly strings: readonly number[];
  readonly panels: number;
  readonly panelKw: number;
  /** Its panels' kW in percent of its own; `null` while its kW is not known. */
  readonly percent: number | null;
  /** More panel kW than its datasheet allows. */
  readonly over: boolean;
}

export interface WiringRead {
  readonly strings: readonly StringRead[];
  readonly boxes: readonly BoxLoad[];
  /** The panels on no string that nobody chose to leave out. */
  readonly free: readonly PanelAt[];
  readonly leftOut: readonly PanelAt[];
  /** All panels of the design, and their kW; and the kW of the inverters, small ones too. */
  readonly panels: number;
  readonly panelKw: number;
  readonly acKw: number;
}

const PERCENT = 100;
const HAIR = 1e-9;
/** The panels that stand on no string, and those a person chose to leave out. */
function panelsOff({ panels, wiring }: StudioDocument, strings: readonly StringRead[]) {
  const on = new Set(strings.flatMap((string) => string.panels.map(panelKey)));
  const leftOut = panelsOfRuns(wiring?.leftOut ?? []).filter((panel) => !on.has(panelKey(panel)));
  const out = new Set(leftOut.map(panelKey));
  const free = (panels?.rows ?? []).flatMap((row) =>
    filledCells(row)
      .map((cell): PanelAt => ({ row: row.id, cell }))
      .filter((panel) => !on.has(panelKey(panel)) && !out.has(panelKey(panel))),
  );
  return { free, leftOut };
}

function boxLoad(
  work: WiringWork,
  box: WiredBox,
  nth: number,
  strings: readonly StringRead[],
): BoxLoad | null {
  const model = work.wiring.models.find(({ id }) => id === box.model);
  if (model === undefined) return null;
  const found = boxOf(work, box.id);
  const mine = strings.filter((each) => each.box === nth);
  const panelKw = mine.reduce((sum, { panels }) => sum + kwOf(work, panels), 0);
  const acKw = found?.spec.acKw ?? null;
  return {
    ...{ box, nth, model, panelKw },
    spec: found?.spec ?? null,
    inputs: (found?.inputs ?? []).map((input, i) => ({
      input,
      strings: mine.filter((each) => each.input === i).map((each) => each.nth),
    })),
    strings: mine.map((each) => each.nth),
    panels: mine.reduce((sum, { panels }) => sum + panels.length, 0),
    percent: acKw === null || acKw <= 0 ? null : Math.round((panelKw * PERCENT) / acKw + HAIR),
    over: found !== null && panelKw > mostOnBox(found.spec, work.rules).sheetKw + HAIR,
  };
}

/** The wiring of a design as a person reads it. */
export function wiringReadOf(
  document: StudioDocument,
  wiring: StudioWiring,
  rules: WiringRules,
): WiringRead {
  const work = wiringWorkOf(document, wiring, rules);
  const places = new Map(wiring.boxes.map(({ id }, i) => [id, i + 1]));
  const onInput = new Map<string, WiredString[]>();
  const nthOf = new Map<StringId, number>(wiring.strings.map(({ id }, i) => [id, i + 1]));
  for (const string of wiring.strings) {
    if (!endsOnBox(string.to)) continue;
    const key = inputKey(string.to);
    const held = onInput.get(key);
    if (held === undefined) onInput.set(key, [string]);
    else held.push(string);
  }
  const strings = wiring.strings.map((string, i): StringRead => {
    const { to } = string;
    const twins = endsOnBox(to) ? (onInput.get(inputKey(to)) ?? []) : [string];
    return {
      ...{ string, nth: i + 1, panels: panelsOn(work, string) },
      box: endsOnBox(to) ? (places.get(to.box) ?? null) : null,
      input: endsOnBox(to) ? to.input : 0,
      twins: twins.flatMap(({ id }) => nthOf.get(id) ?? []),
      ...stringFaultsOf(work, string, twins),
    };
  });
  const { free, leftOut } = panelsOff(document, strings);
  const boxes = wiring.boxes.flatMap((box, i) => boxLoad(work, box, i + 1, strings) ?? []);
  const all = (document.panels?.rows ?? []).flatMap((row) =>
    filledCells(row).map((cell): PanelAt => ({ row: row.id, cell })),
  );
  return {
    ...{ strings, boxes, free, leftOut },
    panels: all.length,
    panelKw: kwOf(work, all),
    acKw: acKwOf(wiring),
  };
}

/**
 * The same wiring read while a thing of it is carried or a cable is pulled: its strings, its models and which
 * inverters it has are as they were, so only where the inverters stand is new. A site of 10,000 panels is
 * read once for the whole way. `null`: more than that changed, and it is read afresh.
 */
export function wiringReadCarried(
  read: WiringRead,
  from: StudioWiring,
  to: StudioWiring,
): WiringRead | null {
  const same = READ_OF.every((key) => from[key] === to[key]);
  const boxes = read.boxes.flatMap((load) => {
    const box = to.boxes[load.nth - 1];
    const alike = box?.id === load.box.id && box.model === load.box.model;
    return alike ? [{ ...load, box }] : [];
  });
  const all = boxes.length === read.boxes.length && from.boxes.length === to.boxes.length;
  return same && all ? { ...read, boxes } : null;
}

/** What a reading is made of, the inverters aside. */
const READ_OF = ['strings', 'models', 'optimisers', 'leftOut', 'air'] as const;

/** What an input carries: at work, and in a short circuit. */
export function inputAmpsOf(
  document: StudioDocument,
  read: Pick<WiringRead, 'strings'>,
  strings: readonly number[],
  rules: WiringRules,
): { readonly workA: number; readonly shortA: number } {
  const kinds = new Map((document.panels?.kinds ?? []).map(({ id, spec }) => [id, spec]));
  const rows = new Map((document.panels?.rows ?? []).map(({ id, kind }) => [id, kind]));
  let [workA, shortA] = [0, 0];
  for (const nth of strings) {
    const string = read.strings[nth - 1];
    const first = string?.panels[0];
    const spec = kinds.get(rows.get(first?.row ?? '') ?? '');
    if (spec === undefined) continue;
    const span = string?.span ?? null;
    const at = span === null ? null : worksAt(spec, span, string?.panels.length ?? 0);
    workA += at?.amps ?? spec.impA ?? 0;
    shortA += panelShortAmpsOf(spec, rules) ?? 0;
  }
  return { workA, shortA };
}

/** A string's volts and what its inverter takes; `null`: a datasheet does not say them, or it ends on no inverter. */
export function stringLimitsOf({ boxes }: Pick<WiringRead, 'boxes'>, string: StringRead) {
  const volts = stringVoltsOf(string);
  const spec = string.box === null ? null : (boxes[string.box - 1]?.spec ?? null);
  if (volts === null || spec?.mppt == null || spec.maxDcV == null) return null;
  const toV = Math.min(spec.maxDcV, string.span?.stopV ?? spec.maxDcV);
  return {
    ...{ nth: string.nth, volts, fromV: spec.mppt.minV, toV },
    worksV: string.span?.worksV ?? toV,
  };
}
