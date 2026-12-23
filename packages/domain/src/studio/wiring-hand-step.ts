import type { StudioDocument } from './document';
import { endsOnBox, type StringOnLine, type StudioWiring, type WiredString } from './wiring';
import type { StringId } from './wiring-ids';
import type { StringSpan, WiringRules } from './wiring-lengths';
import { isSmall, mostOnLine } from './wiring-lines';
import { type PanelAt, panelKey } from './wiring-runs';
import { lengthOfWalk, spotsApart, withPanel } from './wiring-site';
import {
  inputFitOf,
  inputKey,
  panelsOn,
  stringSet,
  stringsAt,
  type WiringWork,
  wiringOfWork,
  wiringWorkOf,
} from './wiring-work';

/**
 * A string one panel longer or shorter by − and + (`T-M05-006`). The strings on its input step with it,
 * and the other strings of the roof take what it gives, or give what it takes, so each string stays in
 * one piece. Where none has room, the panel stands free.
 */

/** Strings that must be of one length: those on one input; a line of small inverters stands alone. */
export interface Pair {
  readonly strings: readonly WiredString[];
  readonly length: number;
  readonly span: PairSpan | null;
}
export type PairSpan = Pick<StringSpan, 'least' | 'most' | 'never'>;

export function pairOf(work: WiringWork, string: WiredString): Pair {
  const panels = panelsOn(work, string);
  if (!endsOnBox(string.to)) {
    const most = lineMost(work, string.to);
    return { strings: [string], length: panels.length, span: { least: 1, most, never: most } };
  }
  const strings = stringsAt(work, string.to);
  const [first] = panels;
  const fit = first === undefined ? null : inputFitOf(work, string.to, first);
  return { strings, length: panels.length, span: fit?.span ?? null };
}

/** The most panels on a line: all, while the datasheet does not say. */
function lineMost({ wiring }: WiringWork, { line }: StringOnLine): number {
  const spec = wiring.models.find(({ id }) => id === line)?.spec;
  const most = spec !== undefined && isSmall(spec) ? mostOnLine(spec) : null;
  return most ?? Number.POSITIVE_INFINITY;
}

/**
 * The other inputs whose panels may go on this string, those of its own inverter first; for a line of
 * small inverters the other lines of that model.
 */
export function pairsBeside(work: WiringWork, me: WiredString): readonly Pair[] {
  const [like] = panelsOn(work, me);
  const all = [...work.strings.values()];
  const from = all.indexOf(me);
  // The next string has it first, then the one after it, and round to the first.
  const round = [...all.slice(from + 1), ...all.slice(0, from)];
  const pairs = new Map<string, Pair>();
  for (const string of round) {
    const [first] = panelsOn(work, string);
    if (like === undefined || first === undefined || !sameSort(string.to, me.to)) continue;
    const key = keyOf(string);
    if (key === keyOf(me)) continue;
    if (!pairs.has(key) && work.site.alike(like, first)) pairs.set(key, pairOf(work, string));
  }
  const own = ({ strings: [one] }: Pair) =>
    one !== undefined && endsOnBox(one.to) && endsOnBox(me.to) && one.to.box === me.to.box ? 0 : 1;
  return [...pairs.values()].sort((a, b) => own(a) - own(b));
}

/** What a string shares its length with: its input, or nothing on a line. */
const keyOf = ({ id, to }: WiredString): string => (endsOnBox(to) ? inputKey(to) : id);

const sameSort = (a: WiredString['to'], b: WiredString['to']): boolean =>
  endsOnBox(a) ? endsOnBox(b) : !endsOnBox(b) && a.line === b.line;

/** How far a pair may go: it never leaves what fits for the sake of another string. */
const least = ({ span }: Pair): number => span?.least ?? 1;
const most = ({ span }: Pair): number => span?.most ?? Number.POSITIVE_INFINITY;

/**
 * The new lengths of every pair once `mine` is `length` long: the others take or give, the next first.
 * `null` where they cannot, all panels kept on strings.
 */
export function lengthsWith(
  work: WiringWork,
  mine: Pair,
  others: readonly Pair[],
  length: number,
): Map<Pair, number> | null {
  const next = new Map<Pair, number>([[mine, length]]);
  const held = mine.strings.reduce((sum, string) => sum + panelsOn(work, string).length, 0);
  let over = held - length * mine.strings.length;
  for (const pair of others) {
    if (over === 0) break;
    const count = pair.strings.length;
    const by = Math.trunc(over / count);
    const now = Math.min(most(pair), Math.max(least(pair), pair.length + by));
    // A pair out of its span already is never pushed further out.
    const step = by === 0 || (now - pair.length) * by <= 0 ? 0 : now - pair.length;
    if (step === 0) continue;
    next.set(pair, pair.length + step);
    over -= step * count;
  }
  return over === 0 ? next : null;
}

/** The panels of some strings laid end to end and cut at new lengths: each string stays in one piece. */
function cutAlong(
  work: WiringWork,
  strings: readonly WiredString[],
  lengthOf: (string: WiredString) => number,
): ReadonlyMap<StringId, readonly PanelAt[]> {
  const all = strings.flatMap((string) => panelsOn(work, string));
  const next = new Map<StringId, readonly PanelAt[]>();
  let at = 0;
  for (const string of strings) {
    const length = lengthOf(string);
    next.set(string.id, all.slice(at, at + length));
    at += length;
  }
  return next;
}

/** The strings at new lengths, by the panel nearest to each that is short: for strings apart from each other. */
function givenAcross(
  work: WiringWork,
  strings: readonly WiredString[],
  lengthOf: (string: WiredString) => number,
): ReadonlyMap<StringId, readonly PanelAt[]> {
  const next = new Map(strings.map((string) => [string.id, panelsOn(work, string)]));
  const spare: PanelAt[] = [];
  for (const string of strings) {
    const list = next.get(string.id) ?? [];
    const length = lengthOf(string);
    if (list.length > length) {
      spare.push(...list.slice(length));
      next.set(string.id, list.slice(0, length));
    }
  }
  for (const string of strings) {
    let list = next.get(string.id) ?? [];
    while (list.length < lengthOf(string) && spare.length > 0) {
      const ends = [list[0], list.at(-1)].flatMap((end) => end ?? []);
      const farOf = (panel: PanelAt) =>
        Math.min(...ends.map((end) => spotsApart(work.site, end, panel)));
      const best = spare.reduce((a, b) => (farOf(b) < farOf(a) ? b : a));
      spare.splice(spare.indexOf(best), 1);
      list = withPanel(list, best, work.site);
    }
    next.set(string.id, list);
  }
  return next;
}

/** The strings at their new lengths, by the way that needs the least cable. */
export function relaid(work: WiringWork, lengths: ReadonlyMap<Pair, number>): void {
  const lengthOf = new Map(
    [...lengths].flatMap(([{ strings }, length]) => strings.map(({ id }) => [id, length] as const)),
  );
  const changed = [...work.strings.values()].filter(({ id }) => lengthOf.has(id));
  const wanted = ({ id }: WiredString) => lengthOf.get(id) ?? 0;
  const ways = [cutAlong(work, changed, wanted), givenAcross(work, changed, wanted)];
  const cableOf = (way: ReadonlyMap<StringId, readonly PanelAt[]>) =>
    [...way.values()].reduce((sum, list) => sum + lengthOfWalk(list, work.site), 0);
  const [best] = ways.map((way) => ({ way, m: cableOf(way) })).sort((a, b) => a.m - b.m);
  for (const string of changed) stringSet(work, string, best?.way.get(string.id) ?? []);
}

/** The free panel that joins a string best: the nearest to its − end; none where no other is like it. */
function freeNear(
  { site }: WiringWork,
  panels: readonly PanelAt[],
  free: readonly PanelAt[],
): PanelAt | undefined {
  const last = panels.at(-1);
  if (last === undefined) return undefined;
  const [next] = free
    .filter((panel) => site.alike(last, panel))
    .sort((a, b) => spotsApart(site, last, a) - spotsApart(site, last, b));
  return next;
}

/** Marks a string as a person's own: the studio never cuts it again by itself. */
export const byPerson = (work: WiringWork, id: StringId): void => {
  const string = work.strings.get(id);
  if (string !== undefined) work.strings.set(id, { ...string, setBy: 'person' });
};

/** Each string of a pair `length` long by free panels alone; `false`, and none changed, where they are too few. */
export function fedTo(
  work: WiringWork,
  { strings }: Pair,
  length: number,
  free: readonly PanelAt[],
): boolean {
  const spare = [...free];
  const fed: (readonly PanelAt[])[] = [];
  for (const string of strings) {
    let list = panelsOn(work, string);
    while (list.length < length) {
      const next = freeNear(work, list, spare);
      if (next === undefined) return false;
      spare.splice(spare.indexOf(next), 1);
      list = withPanel(list, next, work.site);
    }
    fed.push(list);
  }
  for (const [i, string] of strings.entries()) stringSet(work, string, fed[i] ?? []);
  return true;
}

/** The panels on the longest string of a pair: one of them may be shorter by a panel taken off. */
export const longestOf = (work: WiringWork, { strings }: Pair): number =>
  Math.max(...strings.map((string) => panelsOn(work, string).length));

/** A pair that gives a panel to the strings beside it, or takes one of theirs; `false` where none has one. */
function sharedBeside(work: WiringWork, me: WiredString, mine: Pair, by: 1 | -1): boolean {
  const others = pairsBeside(work, me);
  const length = mine.length + by;
  const lengths =
    lengthsWith(work, mine, others, length) ??
    lengthsWith(work, mine, others, length + by * STEP_MORE);
  if (lengths !== null) relaid(work, lengths);
  else if (by > 0) return false;
  // None has room: the panel at its − end stands free.
  else for (const s of mine.strings) stringSet(work, s, panelsOn(work, s).slice(0, length));
  return true;
}
/** Where one panel cannot be shared equally by a pair, two of them can. */
const STEP_MORE = 1;

/**
 * The wiring once a string is `by` panels longer; `null` where it cannot be: it would be longer than it
 * ever may, or shorter than it starts. `free` are the panels on no string.
 */
export function stringStepped(
  document: StudioDocument,
  wiring: StudioWiring,
  id: StringId,
  by: 1 | -1,
  free: readonly PanelAt[],
  rules: WiringRules,
): StudioWiring | null {
  const work = wiringWorkOf(document, wiring, rules);
  const me = work.strings.get(id);
  if (me === undefined) return null;
  const mine = pairOf(work, me);
  const length = mine.length + by;
  const top = mine.span?.never ?? Number.POSITIVE_INFINITY;
  // Past an end only a step back towards it is let through.
  if ((by > 0 && length > top) || (by < 0 && length < least(mine))) return null;
  const feeds = by > 0 && longestOf(work, mine) <= length;
  const done = (feeds && fedTo(work, mine, length, free)) || sharedBeside(work, me, mine, by);
  if (!done) return null;
  byPerson(work, id);
  return wiringOfWork(work);
}
/** The panels that are on another string than before, or on another place of none: they flash once. */
export function panelsMoved(
  before: ReadonlyMap<StringId, readonly PanelAt[]>,
  after: ReadonlyMap<StringId, readonly PanelAt[]>,
): readonly PanelAt[] {
  const was = new Map(
    [...before].flatMap(([id, panels]) => panels.map((panel) => [panelKey(panel), id] as const)),
  );
  return [...after].flatMap(([id, panels]) =>
    panels.filter((panel) => was.get(panelKey(panel)) !== id),
  );
}
