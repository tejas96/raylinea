import type { StudioDocument } from './document';
import {
  endsOnBox,
  type StringOnBox,
  type StringOnLine,
  type StudioWiring,
  type WiredString,
} from './wiring';
import {
  byPerson,
  fedTo,
  lengthsWith,
  longestOf,
  type Pair,
  type PairSpan,
  pairOf,
  pairsBeside,
  relaid,
} from './wiring-hand-step';
import type { StringId } from './wiring-ids';
import { freeInputsOf } from './wiring-join';
import type { WiringRules } from './wiring-lengths';
import { leastPhase, sunOn } from './wiring-phases';
import type { PanelAt } from './wiring-runs';
import {
  inputFitOf,
  panelsOn,
  stringAdded,
  stringSet,
  type WiringWork,
  wiringOfWork,
  wiringWorkOf,
} from './wiring-work';

/**
 * The one tap that puts a string right (`T-M05-006`): it is too long, too short, or not as long as the
 * other one on its input. Free panels fill what is short first; else the other strings take what is over, or
 * give what is short; else a string that is too long becomes two; else its last panels stand free, and the
 * button says how many.
 */

export type StringFix =
  /** Every string on the input gets this many panels; `off` of them then stand on no string. */
  | {
      readonly to: 'length';
      readonly length: number;
      readonly strings: number;
      readonly off: number;
    }
  /** The string becomes several, of these lengths. */
  | { readonly to: 'parts'; readonly lengths: readonly number[] };

export interface StringFixed {
  readonly fix: StringFix;
  readonly wiring: StudioWiring;
}

/** The lengths a pair may have, the nearest to what it has now first. */
function lengthsNear({ least, most }: PairSpan, now: number): readonly number[] {
  return Array.from({ length: most - least + 1 }, (_, i) => least + i).sort(
    (a, b) => Math.abs(a - now) - Math.abs(b - now) || b - a,
  );
}

/** A string that is too long as several, each on an input of its own beside it; `null` where none is free. */
function inParts(work: WiringWork, me: WiredString, to: StringOnBox): readonly number[] | null {
  const panels = panelsOn(work, me);
  const [first] = panels;
  const inputs = [to, ...freeInputsOf(work, to.box)];
  for (let parts = 2; parts <= inputs.length; parts++) {
    const each = Math.floor(panels.length / parts);
    const more = panels.length % parts;
    const lengths = Array.from({ length: parts }, (_, i) => each + (i < more ? 1 : 0));
    const fits = lengths.every((length, i) => {
      const input = inputs[i];
      const fit =
        first === undefined || input === undefined ? null : inputFitOf(work, input, first);
      return fit !== null && fit.room > 0 && length >= fit.span.least && length <= fit.span.most;
    });
    if (!fits) continue;
    let at = lengths[0] ?? 0;
    for (const [i, length] of lengths.slice(1).entries()) {
      const added = stringAdded(work, inputs[i + 1] ?? to);
      if (added === null) return null;
      stringSet(work, added, panels.slice(at, at + length));
      at += length;
    }
    stringSet(work, me, panels.slice(0, lengths[0]));
    return lengths;
  }
  return null;
}

/** The strings of one input at one length, all their panels kept or some more: by free panels, else by the others. */
function madeEven(
  work: WiringWork,
  me: WiredString,
  mine: Pair & { readonly span: PairSpan },
  free: readonly PanelAt[],
): number | null {
  const { least, most } = mine.span;
  const full = Math.max(longestOf(work, mine), least);
  if (full <= most && fedTo(work, mine, full, free)) return full;
  const others = pairsBeside(work, me);
  for (const length of lengthsNear(mine.span, heldOn(work, mine) / mine.strings.length)) {
    const next = lengthsWith(work, mine, others, length);
    if (next === null) continue;
    relaid(work, next);
    return length;
  }
  return null;
}

/** All panels on the strings of one input. */
const heldOn = (work: WiringWork, { strings }: Pair): number =>
  strings.reduce((sum, string) => sum + panelsOn(work, string).length, 0);

/** Every string of one input as long as the shortest: what is over stands free. `null` where that is too short. */
function cutShort(work: WiringWork, { strings }: Pair, { least, most }: PairSpan): number | null {
  const shortest = Math.min(...strings.map((string) => panelsOn(work, string).length));
  const length = Math.min(shortest, most);
  if (length < least) return null;
  for (const string of strings) {
    stringSet(work, string, panelsOn(work, string).slice(0, length));
  }
  return length;
}

/** The same line's end, on the phase that gets the least sun power as the work stands. */
const onLeast = (work: WiringWork, to: StringOnLine): StringOnLine =>
  to.phase === undefined ? to : { ...to, phase: leastPhase(sunOn(wiringOfWork(work))) };

/**
 * A line with too many small inverters: the lines beside it take what is over, else a new line does.
 * `null` where it has no more than it takes.
 */
function lineFixed(
  work: WiringWork,
  me: WiredString,
  to: StringOnLine,
  mine: Pair,
): StringFixed | null {
  const most = mine.span?.most ?? mine.length;
  if (mine.length <= most) return null;
  const next = lengthsWith(work, mine, pairsBeside(work, me), most);
  if (next !== null) {
    relaid(work, next);
    byPerson(work, me.id);
    return {
      fix: { to: 'length', length: most, strings: 1, off: 0 },
      wiring: wiringOfWork(work),
    };
  }
  const panels = panelsOn(work, me);
  const lengths: number[] = [];
  for (let at = 0; at < panels.length; at += most) {
    const line = panels.slice(at, at + most);
    const id = at === 0 ? me : stringAdded(work, onLeast(work, to));
    if (id === null) return null;
    stringSet(work, id, line);
    lengths.push(line.length);
  }
  return { fix: { to: 'parts', lengths }, wiring: wiringOfWork(work) };
}

/**
 * A string and the ones on its input put right; `null` where another length does not do it: its panels look
 * two ways, or its input carries too many strings.
 */
export function stringFixed(
  document: StudioDocument,
  wiring: StudioWiring,
  id: StringId,
  free: readonly PanelAt[],
  rules: WiringRules,
): StringFixed | null {
  const work = wiringWorkOf(document, wiring, rules);
  const me = work.strings.get(id);
  if (me === undefined) return null;
  const mine = pairOf(work, me);
  if (!endsOnBox(me.to)) return lineFixed(work, me, me.to, mine);
  const { span } = mine;
  if (span === null || span.most < span.least) return null;
  const same = mine.strings.every((string) => panelsOn(work, string).length === mine.length);
  if (same && mine.length >= span.least && mine.length <= span.most) return null;
  const strings = mine.strings.length;
  const held = heldOn(work, mine);
  const even = madeEven(work, me, { ...mine, span }, free);
  if (even !== null) {
    byPerson(work, id);
    return { fix: { to: 'length', length: even, strings, off: 0 }, wiring: wiringOfWork(work) };
  }
  if (strings === 1 && held > span.most) {
    const parts = inParts(work, me, me.to);
    if (parts !== null) return { fix: { to: 'parts', lengths: parts }, wiring: wiringOfWork(work) };
  }
  const length = cutShort(work, mine, span);
  if (length === null) return null;
  byPerson(work, id);
  const off = held - length * strings;
  return { fix: { to: 'length', length, strings, off }, wiring: wiringOfWork(work) };
}
