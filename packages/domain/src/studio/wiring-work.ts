import type { StudioDocument } from './document';
import {
  endsOnBox,
  type OptimiserFacts,
  type StringOnBox,
  type StudioWiring,
  WIRING_STRINGS_MAX,
  type WiredString,
} from './wiring';
import { type BoxId, type StringId, stringIdOf } from './wiring-ids';
import {
  type BoxFacts,
  type InverterInput,
  inverterInputsOf,
  type StringSpan,
  stringSpanOf,
  stringsOnInput,
  type WiringRules,
} from './wiring-lengths';
import { type PanelAt, panelKey, panelsOfRuns, runsOfPanels, stringWith } from './wiring-runs';
import { type WiringSite, wiringSiteOf } from './wiring-site';

/**
 * The strings of a design while one change of them is worked out (`T-M05-006`): what each holds, and
 * what an input takes. It is made anew for each change and is never kept: `wiringOfWork` writes it back.
 */

/** An inverter of the design as its datasheet says it. */
export interface BoxRead {
  readonly spec: BoxFacts;
  readonly inputs: readonly InverterInput[];
}

/** The strings of a design while a change of them is worked out. */
export interface WiringWork {
  readonly wiring: StudioWiring;
  readonly rules: WiringRules;
  readonly site: WiringSite;
  /** In the order of the list: a string that changes keeps its place, so its number and its colour. */
  readonly strings: Map<StringId, WiredString>;
  /** The strings of each input: a change asks this for every input there is, once for each panel. */
  readonly byInput: Map<string, Set<StringId>>;
  /** The strings that hold a panel of each row. */
  readonly byRow: Map<string, Set<StringId>>;
  /** The inverters read so far, by id; `null` for one whose datasheet is not there. */
  readonly boxes: Map<BoxId, BoxRead | null>;
  /** The panels of the strings read so far, by string. */
  readonly panels: Map<StringId, readonly PanelAt[]>;
  /** Panels whose optimiser sets its string's length by a rule of its own. */
  readonly ownRule: ReadonlySet<string>;
  lastString: number;
}

/** Whether the optimisers of a design set their strings' length themselves. */
function ownRuleOf({ optimisers }: StudioWiring): ReadonlySet<string> {
  if (optimisers === undefined) return new Set();
  const { fixedV, minInString, maxInString } = optimisers.spec;
  const own = [fixedV, minInString, maxInString].some((fact) => fact != null);
  return new Set(own ? panelsOfRuns(optimisers.under).map(panelKey) : []);
}

/** How many panels a string may have by the rule of its optimisers: their datasheet's, not the panels' volts. */
function spanByRule(
  { fixedV, minInString, maxInString, maxStringKw }: OptimiserFacts,
  watt: number | null,
  span: StringSpan,
): StringSpan {
  const byKw =
    maxStringKw == null || watt === null || watt <= 0
      ? Number.POSITIVE_INFINITY
      : Math.floor((maxStringKw * W_PER_KW) / watt);
  const most = Math.min(maxInString ?? (fixedV == null ? span.most : byKw), byKw);
  return {
    ...{ ...span, least: minInString ?? span.least, most, never: most, breaks: most },
    ...(fixedV == null ? {} : { heldV: fixedV }),
  };
}

const W_PER_KW = 1000;
/** Some panels' kW together. */
export const kwOf = ({ site }: Pick<WiringWork, 'site'>, panels: readonly PanelAt[]): number =>
  panels.reduce((sum, panel) => sum + (site.kind(panel)?.spec.watt ?? 0), 0) / W_PER_KW;

export const inputKey = ({ box, input }: StringOnBox): string => `${box}|${input}`;

export function wiringWorkOf(
  document: StudioDocument,
  wiring: StudioWiring,
  rules: WiringRules,
): WiringWork {
  const work: WiringWork = {
    wiring,
    rules,
    site: wiringSiteOf(document),
    strings: new Map(),
    byInput: new Map(),
    byRow: new Map(),
    boxes: new Map(),
    panels: new Map(),
    ownRule: ownRuleOf(wiring),
    lastString: wiring.lastString,
  };
  for (const string of wiring.strings) held(work, string);
  return work;
}

/** Adds a string to those kept under a key. */
function listed(lists: Map<string, Set<StringId>>, key: string, id: StringId): void {
  const at = lists.get(key);
  if (at === undefined) lists.set(key, new Set([id]));
  else at.add(id);
}

/** Puts a string in the work, or in the place of the one with its id, on the input it names. */
function held(work: WiringWork, string: WiredString): void {
  dropped(work, string.id);
  work.strings.set(string.id, string);
  for (const { row } of string.runs) listed(work.byRow, row, string.id);
  if (endsOnBox(string.to)) listed(work.byInput, inputKey(string.to), string.id);
}

/** Takes a string off its input and its rows; its place in the list stays until it is deleted. */
function dropped({ strings, byInput, byRow }: WiringWork, id: StringId): void {
  const string = strings.get(id);
  if (string === undefined) return;
  for (const { row } of string.runs) byRow.get(row)?.delete(id);
  if (endsOnBox(string.to)) byInput.get(inputKey(string.to))?.delete(id);
}

/**
 * A string's panels, in the order the current walks them. A saved string may name a panel that stands no
 * more, from an app that did not know of strings when it changed the row: that one is read as not there.
 */
export function panelsOn(work: WiringWork, string: WiredString): readonly PanelAt[] {
  const held = work.panels.get(string.id);
  if (held !== undefined) return held;
  const panels = panelsOfRuns(string.runs).filter(work.site.stands);
  work.panels.set(string.id, panels);
  return panels;
}

/** A string with these panels; none leaves its input free. */
export function stringSet(work: WiringWork, string: WiredString, panels: readonly PanelAt[]): void {
  if (panels.length === 0) {
    dropped(work, string.id);
    work.strings.delete(string.id);
    work.panels.delete(string.id);
    return;
  }
  // The same input: only its panels change, so the order of the strings there stays.
  for (const { row } of work.strings.get(string.id)?.runs ?? [])
    work.byRow.get(row)?.delete(string.id);
  const runs = runsOfPanels(panels, work.site);
  for (const { row } of runs) listed(work.byRow, row, string.id);
  work.strings.set(string.id, stringWith(string, runs));
  work.panels.set(string.id, panels);
}

/** A string that was taken apart, as it was and in its old place of the list (`order`). */
export function stringBack(
  work: WiringWork,
  string: WiredString,
  order: readonly StringId[],
): void {
  held(work, string);
  const at = new Map(order.map((id, i) => [id, i]));
  const placeOf = (id: StringId) => at.get(id) ?? order.length;
  const all = [...work.strings].sort(([a], [b]) => placeOf(a) - placeOf(b));
  work.strings.clear();
  for (const [id, one] of all) work.strings.set(id, one);
}

/** A string moved to another input, with its panels. */
export const stringMoved = (work: WiringWork, string: WiredString, to: StringOnBox): void =>
  held(work, { ...string, to });

/** A new string of the app's on an input, with no panel yet; `null` where the design holds no more. */
export function stringAdded(work: WiringWork, to: WiredString['to']): WiredString | null {
  const id = stringIdOf(work.lastString + 1);
  if (id === null || work.strings.size >= WIRING_STRINGS_MAX) return null;
  work.lastString += 1;
  const string: WiredString = { id, to, runs: [], setBy: 'system' };
  // Put in now, so it keeps its place in the list; its panels come next (`stringSet`).
  held(work, string);
  return string;
}

/** The wiring with its strings as the work left them. */
export const wiringOfWork = ({ wiring, strings, lastString }: WiringWork): StudioWiring => ({
  ...wiring,
  strings: [...strings.values()],
  lastString,
});

const stringsOf = ({ strings }: WiringWork, ids: ReadonlySet<StringId> | undefined) =>
  [...(ids ?? [])].flatMap((id) => strings.get(id) ?? []);

export const stringsAt = (work: WiringWork, to: StringOnBox): readonly WiredString[] =>
  stringsOf(work, work.byInput.get(inputKey(to)));

/** The strings that hold a panel of a row. */
export const stringsIn = (work: WiringWork, row: string): readonly WiredString[] =>
  stringsOf(work, work.byRow.get(row));

/** The studio cuts this string by itself: a person did not make it, and no part of it has its own rule. */
export const cutByUs = (work: WiringWork, string: WiredString): boolean =>
  string.setBy === 'system' &&
  endsOnBox(string.to) &&
  (work.ownRule.size === 0 ||
    panelsOn(work, string).every((panel) => !work.ownRule.has(panelKey(panel))));

/** An inverter's datasheet and its inputs; `null` for one that is not there, or is a small one. */
export function boxOf({ wiring, rules, boxes }: WiringWork, id: BoxId): BoxRead | null {
  const known = boxes.get(id);
  if (known !== undefined) return known;
  const model = wiring.boxes.find((box) => box.id === id)?.model;
  const spec = wiring.models.find((each) => each.id === model)?.spec;
  const read = spec?.kind === 'inverter' ? { spec, inputs: inverterInputsOf(spec, rules) } : null;
  boxes.set(id, read);
  return read;
}

/** What an input takes of one panel model: how long a string may be, and how many there may be. */
export interface InputFit {
  readonly span: StringSpan;
  readonly room: number;
}

/** What input `to` takes of the panels like this one; `null` while a datasheet does not say. */
export function inputFitOf(work: WiringWork, to: StringOnBox, panel: PanelAt): InputFit | null {
  const found = boxOf(work, to.box);
  const kind = work.site.kind(panel);
  const row = work.site.row(panel.row);
  if (found === null || kind === undefined || row === undefined) return null;
  const input = found.inputs[to.input];
  const span = stringSpanOf(kind.spec, row.hold, found.spec, work.wiring.air, work.rules);
  if (input === undefined || span === null) return null;
  const { optimisers } = work.wiring;
  const own = optimisers !== undefined && work.ownRule.has(panelKey(panel));
  return {
    span: own ? spanByRule(optimisers.spec, kind.spec.watt, span) : span,
    room: stringsOnInput(input, kind.spec, work.rules),
  };
}
