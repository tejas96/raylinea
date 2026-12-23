import type { StudioDocument } from './document';
import type { StringOnBox, WiredString } from './wiring';
import { type EqualCut, equalCutOf, type WiringRules } from './wiring-lengths';
import { levelled } from './wiring-level';
import type { PanelAt } from './wiring-runs';
import {
  cutByUs,
  type InputFit,
  inputFitOf,
  inputKey,
  panelsOn,
  stringAdded,
  stringSet,
  stringsAt,
  type WiringWork,
  wiringOfWork,
  wiringWorkOf,
} from './wiring-work';

/**
 * Strings cut again (`T-M05-006`): only those of an input whose panels changed, and as little as it
 * takes. The strings on one input stay equal: the ones that are longer give from an end, the ones that
 * are shorter take the nearest panel, and what is left over stays on no string. A string a person made
 * is never cut; nor is one whose optimisers have their own length, nor a line of small inverters.
 */

/** The strings of an input: the app's own, which may be cut, and those that stay as they are. */
interface InputNow {
  readonly ours: readonly WiredString[];
  readonly stay: readonly WiredString[];
}

function inputNow(work: WiringWork, to: StringOnBox): InputNow {
  const all = stringsAt(work, to);
  const ours = all.filter((string) => cutByUs(work, string));
  return { ours, stay: all.filter((string) => !ours.includes(string)) };
}

/**
 * How `count` panels of the app's strings are cut on an input that may hold `most` strings. Beside a
 * string that stays they are as long as it is, or are left as they are.
 */
function cutOn(
  work: WiringWork,
  { ours, stay }: InputNow,
  fit: InputFit,
  count: number,
  most: number,
): EqualCut | null {
  const now = ours.length;
  if (stay.length === 0) {
    const length = Math.max(0, ...ours.map((string) => panelsOn(work, string).length));
    return equalCutOf(count, fit.span, Math.min(fit.room, most), { strings: now, length });
  }
  const lengths = new Set(stay.map((string) => panelsOn(work, string).length));
  const [length = 0] = lengths;
  const { least, never } = fit.span;
  // A person's string may be of a length that would not start, or be too many volts: ours never follow it.
  const right = lengths.size === 1 && length >= least && length <= never;
  return right && now > 0 && count >= now * length ? { strings: now, length } : null;
}

/** Panels that would go on an input, and the most strings it may then have: those it has, unless told. */
export interface InputMore {
  readonly panels: readonly PanelAt[];
  readonly most?: number;
}

/** An input's strings of the app as they would be cut with more panels; `null` where they would not be. */
function cutWith(work: WiringWork, to: StringOnBox, more: InputMore) {
  const now = inputNow(work, to);
  const lists = now.ours.map((string) => panelsOn(work, string));
  const count = lists.reduce((sum, list) => sum + list.length, 0);
  const [like] = [...lists.flat(), ...more.panels];
  const fit = like === undefined ? null : inputFitOf(work, to, like);
  if (fit === null) return null;
  const most = more.most ?? now.ours.length;
  const cut = cutOn(work, now, fit, count + more.panels.length, most);
  return cut === null ? null : { now, lists, count, cut };
}

/** How many more panels an input's strings would hold with these there; 0 where none would. */
export function inputGain(work: WiringWork, to: StringOnBox, more: InputMore): number {
  const found = cutWith(work, to, more);
  return found === null ? 0 : Math.max(0, found.cut.strings * found.cut.length - found.count);
}

/**
 * An input's strings of the app cut again, equal, with more panels where some are told. The panels that
 * are over come back; `null` where no cut is right, and nothing changes.
 */
export function inputCut(
  work: WiringWork,
  to: StringOnBox,
  more: InputMore = { panels: [] },
): readonly PanelAt[] | null {
  const found = cutWith(work, to, more);
  if (found === null) return null;
  const { now, lists, cut } = found;
  // The shortest strings give way first; the last of them where two are as short.
  const order = now.ours
    .map((string, i) => ({ string, list: lists[i] ?? [], i }))
    .sort((a, b) => b.list.length - a.list.length || a.i - b.i);
  const kept = order.slice(0, cut.strings).sort((a, b) => a.i - b.i);
  const gone = order.slice(cut.strings);
  const added = Array.from({ length: cut.strings - kept.length }, () => stringAdded(work, to));
  const strings = [...kept.map(({ string }) => string), ...added.flatMap((one) => one ?? [])];
  const { lists: next, spare } = levelled(
    {
      lists: strings.map((_, i) => kept[i]?.list ?? []),
      spare: [...gone.flatMap(({ list }) => list), ...more.panels],
    },
    cut.length,
    work.site,
  );
  for (const { string } of gone) stringSet(work, string, []);
  for (const [i, string] of strings.entries()) stringSet(work, string, next[i] ?? []);
  return spare;
}

/**
 * The design with the strings of these inputs cut again, equal on each: their panels changed. A panel
 * that is over stays on no string.
 */
export function wiringRecut(
  document: StudioDocument,
  inputs: readonly StringOnBox[],
  rules: WiringRules,
): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined || inputs.length === 0) return document;
  const work = wiringWorkOf(document, wiring, rules);
  const seen = new Map(inputs.map((to) => [inputKey(to), to]));
  for (const to of seen.values()) inputCut(work, to);
  return { ...document, wiring: wiringOfWork(work) };
}
