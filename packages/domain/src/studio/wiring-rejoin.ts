import type { StudioDocument } from './document';
import { endsOnBox, type StringOnBox, type WiredString } from './wiring';
import { panelsJoined, takes } from './wiring-join';
import type { WiringRules } from './wiring-lengths';
import { inputCut, inputGain } from './wiring-recut';
import type { PanelAt } from './wiring-runs';
import { alikeOf } from './wiring-site';
import {
  cutByUs,
  inputFitOf,
  inputKey,
  panelsOn,
  stringBack,
  stringSet,
  stringsAt,
  type WiringWork,
  wiringOfWork,
  wiringWorkOf,
} from './wiring-work';

/**
 * Strings of the app that no cut of their own input makes right any more (`T-M05-006`): half a roof went,
 * and six panels are left of a string that starts with eight. Two halves make one good string, on the
 * input of one of them; else a half is taken apart, and its panels go where new ones would
 * (`wiring-join.ts`). Where no string takes any of them it stays as it was, and the step says what is wrong.
 */

const lengthOf = (work: WiringWork, string: WiredString): number => panelsOn(work, string).length;

/** The app's strings of an input that are too short to start. */
function shortOn(work: WiringWork, to: StringOnBox): readonly WiredString[] {
  const ours = stringsAt(work, to).filter((string) => cutByUs(work, string));
  const [like] = ours.flatMap((string) => panelsOn(work, string).slice(0, 1));
  const fit = like === undefined ? null : inputFitOf(work, to, like);
  if (fit === null) return [];
  return ours.filter((string) => lengthOf(work, string) < fit.span.least);
}

/** The short strings but those of one input that may share a string with `like`, each as it is by now. */
function othersLike(
  work: WiringWork,
  short: readonly WiredString[],
  here: readonly WiredString[],
  like: PanelAt,
): readonly WiredString[] {
  const mine = new Set(here.map(({ id }) => id));
  return short.flatMap(({ id }) => {
    // An input before this one may have changed it, or taken it.
    const string = mine.has(id) ? undefined : work.strings.get(id);
    const [first] = string === undefined ? [] : panelsOn(work, string);
    return string !== undefined && first !== undefined && work.site.alike(like, first)
      ? [string]
      : [];
  });
}

/** The panels of the other short strings, and those that are over so far, put on one input; what is over then. */
function putOn(
  work: WiringWork,
  to: StringOnBox,
  short: readonly WiredString[],
  over: readonly PanelAt[],
): readonly PanelAt[] {
  const here = shortOn(work, to);
  const [like] = here.flatMap((string) => panelsOn(work, string).slice(0, 1));
  if (like === undefined) return over;
  const others = othersLike(work, short, here, like);
  const mayJoin = over.filter((panel) => work.site.alike(like, panel));
  const panels = [...others.flatMap((string) => panelsOn(work, string)), ...mayJoin];
  const more = { panels, most: inputFitOf(work, to, like)?.room ?? 0 };
  const gain = panels.length === 0 ? 0 : inputGain(work, to, more);
  if (gain === 0) return over;
  const order = [...work.strings.keys()];
  // Off their own strings first: on one inverter with this input they would count twice.
  for (const string of others) stringSet(work, string, []);
  if (!takes(work, to.box, like, gain, true)) {
    for (const string of others) stringBack(work, string, order);
    return over;
  }
  const apart = over.filter((panel) => !mayJoin.includes(panel));
  return [...apart, ...(inputCut(work, to, more) ?? panels)];
}

/** The panels of the short strings put together on their own inputs, one after the other; those that are over. */
function putTogether(work: WiringWork, short: readonly WiredString[]): readonly PanelAt[] {
  const inputs = new Map(
    short.flatMap(({ to }) => (endsOnBox(to) ? [[inputKey(to), to] as const] : [])),
  );
  return [...inputs.values()].reduce<readonly PanelAt[]>(
    (over, to) => putOn(work, to, short, over),
    [],
  );
}

/**
 * The app's strings of some inputs that are too short to start, made into good ones where that can be. One
 * that starts stays as it is, though it is not as long as the one beside it: the step says so.
 */
export function inputsRejoined(work: WiringWork, inputs: Iterable<StringOnBox>): void {
  const asked = [...inputs];
  const order = [...work.strings.keys()];
  const shortNow = () => asked.flatMap((to) => shortOn(work, to));
  for (const panels of alikeOf(work.site, putTogether(work, shortNow())))
    panelsJoined(work, panels);
  for (const { id } of shortNow()) {
    const string = work.strings.get(id);
    // The panels of one before it may have made it whole.
    if (string === undefined || !shortNow().includes(string)) continue;
    const panels = panelsOn(work, string);
    stringSet(work, string, []);
    if (panelsJoined(work, panels) === panels.length) stringBack(work, string, order);
  }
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
  inputsRejoined(work, seen.values());
  return { ...document, wiring: wiringOfWork(work) };
}
