import type { PanelFacts } from './panels';
import { endsOnBox, type FactPath, type StringOnLine, type WiredString } from './wiring';
import { type InverterInput, panelShortAmpsOf, type StringSpan, worksAt } from './wiring-lengths';
import {
  isSmall,
  mostOnLine,
  type SmallFit,
  smallFirst,
  smallFitOf,
  unitsUnder,
} from './wiring-lines';
import type { PanelAt } from './wiring-runs';
import { SAME_WAY_DEG, turnBetween, type WiringSite, wayOfPanel } from './wiring-site';
import { boxOf, type InputFit, inputFitOf, panelsOn, type WiringWork } from './wiring-work';

/**
 * One string of a wiring as a person reads it, or one line of small inverters: how long it
 * may be, and what is wrong with it.
 */

/** What holds *Next*, the worst first. */
const RED_FAULTS = [
  /** The inverter breaks on a cold dawn. */
  'breaks',
  /** More volts than the panel or the country allows. */
  'over_limit',
  /** One string gives more in a short circuit than its input stands. */
  'short_over',
  /** It stops on a hot day. */
  'stops',
  /** Panels of two models. */
  'two_models',
  /** Another length, or another panel, than the strings on its input. */
  'unequal',
  /** More strings on its input than that carries. */
  'input_full',
  /** More small inverters on its line than the datasheet allows. */
  'line_full',
  /** A panel of it does not work on that small inverter. */
  'small_no_fit',
] as const;

/** What only warns, the heaviest first. */
const SOFT_FAULTS = [
  /** The inverter waits on a cold dawn. */
  'waits',
  /** The input takes less current than the panels give: a little power is lost at noon. */
  'clips',
  /** Panels that look, or tilt, two ways: the weaker side sets the string. */
  'two_ways',
  /** The strings on its input look, or tilt, another way than it does. */
  'other_way',
] as const;

/** What is wrong with a string, the worst first: the red ones, then those that only warn. */
export const STRING_FAULTS = [...RED_FAULTS, ...SOFT_FAULTS] as const;
export type StringFault = (typeof STRING_FAULTS)[number];
export type RedStringFault = (typeof RED_FAULTS)[number];

const RED: ReadonlySet<StringFault> = new Set(RED_FAULTS);
export const stringHolds = (fault: StringFault | null): fault is RedStringFault =>
  fault !== null && RED.has(fault);

export interface LineRead {
  readonly units: number;
  /** `null` while the datasheet does not say. */
  readonly most: number | null;
  /** What all of them give together, in kW. */
  readonly acKw: number;
  /** The panel on it to look at first (`smallFirst`); `null` while a panel's datasheet does not say. */
  readonly top: SmallFit | null;
}

export interface ShortOver {
  readonly givesA: number;
  readonly takesA: number;
  /** The fact of the inverter's datasheet that says `takesA`. */
  readonly limit: FactPath;
  /** The inverter's datasheet gives no `takesA`: it is worked out. */
  readonly guessed: boolean;
}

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
  /** How many panels it may have; `null` on a line, and while a datasheet does not say. */
  readonly span: StringSpan | null;
  /** Of a line of small inverters: how many stand on it, and the most panels it takes. */
  readonly line: LineRead | null;
  /** Where one string alone is too much for its input in a short circuit: what it gives, and what that takes. */
  readonly short: ShortOver | null;
  /** The strings on its input by their numbers, its own with them. */
  readonly twins: readonly number[];
  readonly faults: readonly StringFault[];
}

/** The current walks a string from its first panel to its last, and leaves at the plus end; a person may swap the two. */
export const plusIsFirst = ({ string }: Pick<StringRead, 'string'>): boolean =>
  string.flip === true;

/** Less than this over what an input takes is lost only in the few brightest minutes of a year. */
const CLIPS_FROM = 1.05;

/** The volts of a string at the coldest dawn and on the hottest day; `null` while no datasheet says. */
export const stringVoltsOf = ({ span, panels }: Pick<StringRead, 'span' | 'panels'>) =>
  span === null
    ? null
    : span.heldV !== undefined
      ? { coldV: span.heldV, hotV: span.heldV }
      : { coldV: span.volts.coldV * panels.length, hotV: span.volts.hotV * panels.length };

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

type ReadOfString = Pick<StringRead, 'span' | 'line' | 'short' | 'faults'>;
const UNREAD: ReadOfString = { span: null, line: null, short: null, faults: [] };

/** A line of small inverters: each panel works alone, so only their number and their model count. */
function lineOf(
  { site, wiring, rules }: WiringWork,
  { line }: StringOnLine,
  panels: readonly PanelAt[],
): ReadOfString {
  const spec = wiring.models.find(({ id }) => id === line)?.spec;
  if (spec === undefined || !isSmall(spec)) return UNREAD;
  const most = mostOnLine(spec);
  const units = unitsUnder(spec, panels);
  // One of each model in each row: a long line is not weighed panel by panel.
  const unlike = [...new Map(panels.map((panel) => [panel.row, panel])).values()];
  const fits = unlike.flatMap((panel) => {
    const [kind, row] = [site.kind(panel)?.spec, site.row(panel.row)];
    if (kind === undefined || row === undefined) return [];
    return [smallFitOf(spec, kind, row.hold, wiring.air, rules)];
  });
  const top = smallFirst(fits.flatMap((fit) => fit ?? []));
  const faults: StringFault[] = [];
  if (most !== null && panels.length > most) faults.push('line_full');
  if (fits.some((fit) => fit?.over !== null)) faults.push('small_no_fit');
  const acKw = ((spec.ratedAcW ?? 0) * units) / W_PER_KW;
  return { ...UNREAD, line: { units, most, acKw, top }, faults };
}
const W_PER_KW = 1000;

/** One string alone is too much for its input in a short circuit; `null` where one may stand there. */
function shortOverOf(
  { rules }: WiringWork,
  fit: InputFit | null,
  input: InverterInput | undefined,
  kind: PanelFacts | undefined,
): ShortOver | null {
  // The fuse rule leaves one string at least, so no room at all is the short circuit's doing.
  if (fit?.room !== 0 || input === undefined || kind === undefined) return null;
  const givesA = panelShortAmpsOf(kind, rules);
  const { shortCircuitA: takesA, limit, guessed } = input;
  return givesA === null ? null : { givesA, takesA, limit, guessed };
}

/** What a string may be, and what is wrong with it. */
export function stringFaultsOf(
  work: WiringWork,
  string: WiredString,
  twins: readonly WiredString[],
): ReadOfString {
  const panels = panelsOn(work, string);
  const [first] = panels;
  if (!endsOnBox(string.to)) return lineOf(work, string.to, panels);
  if (first === undefined) return UNREAD;
  const fit = inputFitOf(work, string.to, first);
  const input = boxOf(work, string.to.box)?.inputs[string.to.input];
  const kind = work.site.kind(first)?.spec;
  const same = sameAll(work, panels);
  const count = panels.length;
  const span = fit?.span ?? null;
  const at = kind === undefined || span === null ? null : worksAt(kind, span, count);
  const amps = (at?.amps ?? kind?.impA ?? 0) * twins.length;
  const likes = twins.flatMap((twin) => panelsOn(work, twin).slice(0, 1));
  const beside = sameAll(work, [first, ...likes]);
  const short = shortOverOf(work, fit, input, kind);
  const is: Record<StringFault, boolean> = {
    breaks: span !== null && count > span.breaks,
    over_limit: span !== null && count > span.never && count <= span.breaks,
    short_over: short !== null,
    stops: span !== null && count < span.least,
    two_models: !same.model,
    unequal: !beside.model || twins.some((twin) => panelsOn(work, twin).length !== count),
    input_full: fit !== null && short === null && twins.length > fit.room,
    line_full: false,
    small_no_fit: false,
    two_ways: same.model && !same.way,
    other_way: same.model && same.way && !beside.way,
    waits: span !== null && count > span.most && count <= span.never,
    clips: input !== undefined && short === null && amps > input.maxA * CLIPS_FROM,
  };
  return { span, line: null, short, faults: STRING_FAULTS.filter((fault) => is[fault]) };
}
