import type { StudioDocument } from './document';
import type { StringOnBox, StudioWiring, WiredString } from './wiring';
import { byPerson } from './wiring-hand-step';
import type { StringId } from './wiring-ids';
import { mostOnBox, type WiringRules } from './wiring-lengths';
import { type PanelAt, panelKey } from './wiring-runs';
import { alikeOf, spotsApart, withPanel } from './wiring-site';
import {
  boxOf,
  inputFitOf,
  inputKey,
  kwOf,
  panelsOn,
  stringAdded,
  stringMoved,
  stringSet,
  stringsAt,
  type WiringWork,
  wiringOfWork,
  wiringWorkOf,
} from './wiring-work';

/** A string on another input, a new string on a free place, and panels put on a string by finger (`T-M05-006`). */

/** Why a string may not go to a place. */
export type PlaceRefusal =
  /** The place is taken, or its input carries no more. */
  | { readonly why: 'full' }
  /** The string there faces another way, tilts another way or is of another panel. */
  | { readonly why: 'other_way' | 'other_panel' }
  /** The string there has this many panels. */
  | { readonly why: 'other_length'; readonly length: number }
  | { readonly why: 'too_long' | 'too_short' }
  /** More panel kW than the inverter takes. */
  | { readonly why: 'too_many' };

/** A string that may go to a place, or why not, and how many panels that inverter would then have. */
export interface PlaceFor {
  readonly string: StringId;
  readonly panels: number;
  readonly refused: PlaceRefusal | null;
}

const HAIR = 1e-9;

/** The strings of an inverter. */
const stringsOnBox = (work: WiringWork, { box }: StringOnBox): readonly WiredString[] =>
  (boxOf(work, box)?.inputs ?? []).flatMap((_, input) => stringsAt(work, { box, input }));

/** Why `panels` may not be a string at a place, beside the strings that stand there. */
export function refusedAt(
  work: WiringWork,
  to: StringOnBox,
  panels: readonly PanelAt[],
  me: StringId | null,
): PlaceRefusal | null {
  const [like] = panels;
  const fit = like === undefined ? null : inputFitOf(work, to, like);
  const spec = boxOf(work, to.box)?.spec;
  if (like === undefined || fit === null || spec === undefined) return { why: 'full' };
  const there = stringsAt(work, to).filter(({ id }) => id !== me);
  if (there.length >= fit.room) return { why: 'full' };
  const [twin] = there;
  const twins = twin === undefined ? [] : panelsOn(work, twin);
  if (twins[0] !== undefined && !work.site.alike(twins[0], like)) {
    const same = work.site.kind(twins[0]) === work.site.kind(like);
    return { why: same ? 'other_way' : 'other_panel' };
  }
  if (twin !== undefined && twins.length !== panels.length) {
    return { why: 'other_length', length: twins.length };
  }
  if (panels.length > fit.span.never) return { why: 'too_long' };
  if (panels.length < fit.span.least) return { why: 'too_short' };
  const others = stringsOnBox(work, to).filter(({ id }) => id !== me);
  const kw = others.reduce((sum, string) => sum + kwOf(work, panelsOn(work, string)), 0);
  const over = kw + kwOf(work, panels) > mostOnBox(spec, work.rules).sheetKw + HAIR;
  return over ? { why: 'too_many' } : null;
}

/** Every string that could stand at a place, with why one may not; those that would gain nothing are left out. */
export function placesFor(
  document: StudioDocument,
  wiring: StudioWiring,
  to: StringOnBox,
  rules: WiringRules,
): readonly PlaceFor[] {
  const work = wiringWorkOf(document, wiring, rules);
  const count = (strings: readonly WiredString[]) =>
    strings.reduce((sum, string) => sum + panelsOn(work, string).length, 0);
  const now = count(stringsOnBox(work, to));
  return wiring.strings.flatMap((string): PlaceFor[] => {
    if (!('box' in string.to)) return [];
    const here = string.to.box === to.box;
    if (here && string.to.input === to.input) return [];
    // Alone on its input of the same inverter it would gain nothing by a move.
    if (here && stringsAt(work, string.to).length < 2) return [];
    const panels = panelsOn(work, string);
    return [
      {
        string: string.id,
        panels: now + (here ? 0 : panels.length),
        refused: refusedAt(work, to, panels, string.id),
      },
    ];
  });
}

/** The wiring with a string on another place; it is a person's own from then on. */
export function stringTaken(
  document: StudioDocument,
  wiring: StudioWiring,
  id: StringId,
  to: StringOnBox,
  rules: WiringRules,
): StudioWiring | null {
  const work = wiringWorkOf(document, wiring, rules);
  const string = work.strings.get(id);
  if (string === undefined || refusedAt(work, to, panelsOn(work, string), id) !== null) return null;
  stringMoved(work, string, to);
  byPerson(work, id);
  return wiringOfWork(work);
}

/** The free panels in groups that may share a string, the biggest first. */
const groupsOfFree = ({ site }: WiringWork, free: readonly PanelAt[]) =>
  [...alikeOf(site, free)].sort((a, b) => b.length - a.length);

/** The free panels a new string at a place would have: like its twin's, else of the biggest group that can. */
function newString(
  work: WiringWork,
  to: StringOnBox,
  free: readonly PanelAt[],
): readonly PanelAt[] | null {
  const [twin] = stringsAt(work, to);
  const twins = twin === undefined ? null : panelsOn(work, twin);
  const [like] = twins ?? [];
  const groups =
    like === undefined
      ? groupsOfFree(work, free)
      : [free.filter((panel) => work.site.alike(like, panel))];
  for (const alike of groups) {
    const made = stringOfAlike(work, to, alike, twins?.length ?? null);
    if (made !== null) return made;
  }
  return null;
}

/** A string of some free panels that are alike, as long as its twin, else as long as fits well. */
function stringOfAlike(
  work: WiringWork,
  to: StringOnBox,
  alike: readonly PanelAt[],
  twinsLong: number | null,
): readonly PanelAt[] | null {
  const spec = boxOf(work, to.box)?.spec;
  const [like] = alike;
  if (spec === undefined || like === undefined) return null;
  const fit = inputFitOf(work, to, like);
  if (fit === null) return null;
  const { sheetKw } = mostOnBox(spec, work.rules);
  const kw = stringsOnBox(work, to).reduce((sum, s) => sum + kwOf(work, panelsOn(work, s)), 0);
  const each = kwOf(work, [like]);
  const room = each > 0 ? Math.floor((sheetKw - kw) / each + HAIR) : alike.length;
  const count = twinsLong ?? Math.min(fit.span.most, alike.length, room);
  if (count > alike.length || count > room || count < fit.span.least) return null;
  // One beside the other, from the first free one on.
  const left = [...alike];
  const walk: PanelAt[] = left.splice(0, 1);
  while (walk.length < count) {
    const last = walk.at(-1) ?? like;
    const next = left.reduce((a, b) =>
      spotsApart(work.site, last, b) < spotsApart(work.site, last, a) ? b : a,
    );
    left.splice(left.indexOf(next), 1);
    walk.push(next);
  }
  return refusedAt(work, to, walk, null) === null ? walk : null;
}

/** The wiring with a new string of free panels at a place, and how many it has; `null` where none can be. */
export function stringMadeAt(
  document: StudioDocument,
  wiring: StudioWiring,
  to: StringOnBox,
  free: readonly PanelAt[],
  rules: WiringRules,
): { readonly wiring: StudioWiring; readonly panels: number } | null {
  const work = wiringWorkOf(document, wiring, rules);
  const panels = newString(work, to, free);
  const string = panels === null ? null : stringAdded(work, to);
  if (panels === null || string === null) return null;
  stringSet(work, string, panels);
  byPerson(work, string.id);
  return { wiring: wiringOfWork(work), panels: panels.length };
}

/** Whether something could stand at a place: a string of another one, or a new one of free panels. */
export const placeHasUse = (
  document: StudioDocument,
  wiring: StudioWiring,
  to: StringOnBox,
  free: readonly PanelAt[],
  rules: WiringRules,
): boolean =>
  stringMadeAt(document, wiring, to, free, rules) !== null ||
  placesFor(document, wiring, to, rules).some(({ refused }) => refused === null);

/**
 * The wiring once a finger went over some panels with a string in hand: each joins it where it needs the
 * least cable, and leaves the string it was on; or each goes off it. A string left with none goes.
 */
export function stringPainted(
  document: StudioDocument,
  wiring: StudioWiring,
  id: StringId,
  panels: readonly PanelAt[],
  on: boolean,
  rules: WiringRules,
): StudioWiring {
  const work = wiringWorkOf(document, wiring, rules);
  const touched = new Set(panels.map(panelKey));
  const rest = (list: readonly PanelAt[]) => list.filter((panel) => !touched.has(panelKey(panel)));
  const me = work.strings.get(id);
  if (me === undefined) return wiring;
  if (!on) stringSet(work, me, rest(panelsOn(work, me)));
  else {
    const held = new Set(panelsOn(work, me).map(panelKey));
    const from = [...work.strings.values()].filter(
      (string) => string.id !== id && panelsOn(work, string).some((p) => touched.has(panelKey(p))),
    );
    for (const string of from) stringSet(work, string, rest(panelsOn(work, string)));
    let list = panelsOn(work, me);
    for (const panel of panels) {
      if (!held.has(panelKey(panel))) list = withPanel(list, panel, work.site);
    }
    stringSet(work, me, list);
  }
  byPerson(work, id);
  const next = wiringOfWork(work);
  const { leftOut } = next;
  if (!on || leftOut === undefined) return next;
  // A panel that is on a string again is no longer left out.
  return { ...next, leftOut: leftOut.flatMap((run) => runWithout(run, touched)) };
}

/** A stretch of panels without some of them, as shorter stretches. */
function runWithout(
  run: NonNullable<StudioWiring['leftOut']>[number],
  gone: ReadonlySet<string>,
): NonNullable<StudioWiring['leftOut']> {
  const step = run.to < run.from ? -1 : 1;
  const kept: { row: string; from: number; to: number }[] = [];
  let open = false;
  for (let cell = run.from; cell !== run.to + step; cell += step) {
    if (gone.has(panelKey({ row: run.row, cell }))) {
      open = false;
      continue;
    }
    const last = kept.at(-1);
    if (open && last !== undefined) last.to = cell;
    else kept.push({ row: run.row, from: cell, to: cell });
    open = true;
  }
  return kept;
}

/** The input a place stands on, as a key. */
export const placeKey = inputKey;
