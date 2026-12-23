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
  type StringSpan,
  type WiringRules,
} from './wiring-lengths';
import { type PanelAt, panelKey, panelsOfRuns } from './wiring-runs';
import { SAME_WAY_DEG, turnBetween, type WiringSite, wayOfPanel } from './wiring-site';
import {
  boxOf,
  inputFitOf,
  inputKey,
  kwOf,
  panelsOn,
  type WiringWork,
  wiringWorkOf,
} from './wiring-work';

/**
 * A design's wiring as a person reads it (`T-M05-006`): each string and each inverter by its number, with
 * its kW and the one thing about it that matters most.
 */

/** What is wrong with a string, the worst first. Those before `two_ways` hold *Next*; the others only warn. */
export const STRING_FAULTS = [
  /** The inverter breaks on a cold dawn. */
  'breaks',
  /** More volts than the panel or the country allows. */
  'over_limit',
  /** It stops on a hot day. */
  'stops',
  /** Panels of two models. */
  'two_models',
  /** Another length, or another panel, than the strings on its input. */
  'unequal',
  /** More strings on its input than that carries. */
  'input_full',
  /** Panels that look, or tilt, two ways: the weaker side sets the string. */
  'two_ways',
  /** The strings on its input look, or tilt, another way than it does. */
  'other_way',
  /** The inverter waits on a cold dawn. */
  'waits',
  /** The input takes less current than the panels give: a little power is lost at noon. */
  'clips',
] as const;
export type StringFault = (typeof STRING_FAULTS)[number];

const RED: ReadonlySet<StringFault> = new Set(
  STRING_FAULTS.slice(0, STRING_FAULTS.indexOf('two_ways')),
);
export const stringHolds = (fault: StringFault | null): boolean => fault !== null && RED.has(fault);

export interface StringRead {
  readonly string: WiredString;
  /** What a person reads it as: its place in the list, from 1. */
  readonly nth: number;
  /** In the order the current walks them. */
  readonly panels: readonly PanelAt[];
  /** Its inverter's place in the list, from 1; `null` on a line of small inverters. */
  readonly box: number | null;
  /** Its input, from 0. */
  readonly input: number;
  /** How many panels it may have; `null` while a datasheet does not say. */
  readonly span: StringSpan | null;
  /** The strings on its input by their numbers, its own with them. */
  readonly twins: readonly number[];
  readonly faults: readonly StringFault[];
}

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
  /** All panels of the design, and their kW; and the inverters' kW. */
  readonly panels: number;
  readonly panelKw: number;
  readonly acKw: number;
}

const PERCENT = 100;
const HAIR = 1e-9;
/** Less than this over what an input takes is lost only in the few brightest minutes of a year. */
const CLIPS_FROM = 1.05;

const wayAt = ({ row }: WiringSite, { row: id, cell }: PanelAt): number => {
  const found = row(id);
  return found === undefined ? 0 : wayOfPanel(found, cell);
};

/** Whether all panels are of one model, and whether all lie one way. */
function sameAll({ site }: WiringWork, panels: readonly PanelAt[]) {
  const [first] = panels;
  if (first === undefined) return { model: true, way: true };
  const model = panels.every((panel) => site.kind(panel)?.id === site.kind(first)?.id);
  const tiltOf = (panel: PanelAt) => site.row(panel.row)?.tilt.degrees ?? 0;
  const way = panels.every(
    (panel) =>
      turnBetween(wayAt(site, panel), wayAt(site, first)) <= SAME_WAY_DEG &&
      Math.abs(tiltOf(panel) - tiltOf(first)) <= SAME_WAY_DEG,
  );
  return { model, way };
}

function faultsOf(
  work: WiringWork,
  string: WiredString,
  twins: readonly WiredString[],
): Pick<StringRead, 'span' | 'faults'> {
  const panels = panelsOn(work, string);
  const [first] = panels;
  if (first === undefined || !endsOnBox(string.to)) return { span: null, faults: [] };
  const fit = inputFitOf(work, string.to, first);
  const input = boxOf(work, string.to.box)?.inputs[string.to.input];
  const kind = work.site.kind(first)?.spec;
  const same = sameAll(work, panels);
  const count = panels.length;
  const span = fit?.span ?? null;
  const amps = (kind?.impA ?? 0) * twins.length;
  const likes = twins.flatMap((twin) => panelsOn(work, twin).slice(0, 1));
  const beside = sameAll(work, [first, ...likes]);
  const is: Record<StringFault, boolean> = {
    breaks: span !== null && count > span.breaks,
    over_limit: span !== null && count > span.never && count <= span.breaks,
    stops: span !== null && count < span.least,
    two_models: !same.model,
    unequal: !beside.model || twins.some((twin) => panelsOn(work, twin).length !== count),
    input_full: fit !== null && twins.length > fit.room,
    two_ways: same.model && !same.way,
    other_way: same.model && same.way && !beside.way,
    waits: span !== null && count > span.most && count <= span.never,
    clips: input !== undefined && amps > input.maxA * CLIPS_FROM,
  };
  return { span, faults: STRING_FAULTS.filter((fault) => is[fault]) };
}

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
      ...faultsOf(work, string, twins),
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
    acKw: boxes.reduce((sum, { spec }) => sum + (spec?.acKw ?? 0), 0),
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

/** The volts of a string at the coldest dawn and on the hottest day; `null` while no datasheet says. */
export const stringVoltsOf = ({ span, panels }: Pick<StringRead, 'span' | 'panels'>) =>
  span === null
    ? null
    : { coldV: span.volts.coldV * panels.length, hotV: span.volts.hotV * panels.length };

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
    const first = read.strings[nth - 1]?.panels[0];
    const spec = kinds.get(rows.get(first?.row ?? '') ?? '');
    if (spec === undefined) continue;
    workA += spec.impA ?? 0;
    shortA += panelShortAmpsOf(spec, rules) ?? 0;
  }
  return { workA, shortA };
}
