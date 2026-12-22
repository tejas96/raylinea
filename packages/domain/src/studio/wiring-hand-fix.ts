import type { StudioDocument } from './document';
import { endsOnBox, type StringOnBox, type StudioWiring, type WiredString } from './wiring';
import { byPerson, lengthsWith, type Pair, pairOf, pairsBeside, relaid } from './wiring-hand-step';
import type { StringId } from './wiring-ids';
import { freeInputsOf } from './wiring-join';
import type { WiringRules } from './wiring-lengths';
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
 * other one on its input. The other strings take what is over, or give what is short; else a string that
 * is too long becomes two; else its last panels stand free, and the button says so.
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
function lengthsNear({ span }: Pair, now: number): readonly number[] {
  if (span === null || span.most < span.least) return [];
  return Array.from({ length: span.most - span.least + 1 }, (_, i) => span.least + i).sort(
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

/** A string and the ones on its input put right; `null` where nothing the studio knows would do it. */
export function stringFixed(
  document: StudioDocument,
  wiring: StudioWiring,
  id: StringId,
  rules: WiringRules,
): StringFixed | null {
  const work = wiringWorkOf(document, wiring, rules);
  const me = work.strings.get(id);
  if (me === undefined || !endsOnBox(me.to)) return null;
  const mine = pairOf(work, me);
  const strings = mine.strings.length;
  const held = mine.strings.reduce((sum, string) => sum + panelsOn(work, string).length, 0);
  const lengths = lengthsNear(mine, held / strings);
  const [nearest] = lengths;
  if (nearest === undefined) return null;
  const others = pairsBeside(work, me);
  for (const length of lengths) {
    const next = lengthsWith(work, mine, others, length);
    if (next === null) continue;
    relaid(work, next);
    byPerson(work, id);
    return { fix: { to: 'length', length, strings, off: 0 }, wiring: wiringOfWork(work) };
  }
  if (strings === 1 && held > nearest) {
    const parts = inParts(work, me, me.to);
    if (parts !== null) return { fix: { to: 'parts', lengths: parts }, wiring: wiringOfWork(work) };
  }
  // The panels of the shorter one set what all of them can be.
  const shortest = Math.min(...mine.strings.map((string) => panelsOn(work, string).length));
  const length = Math.min(shortest, mine.span?.most ?? shortest);
  if (length < (mine.span?.least ?? 1)) return null;
  const cut = (string: WiredString): readonly PanelAt[] => panelsOn(work, string).slice(0, length);
  for (const string of mine.strings) stringSet(work, string, cut(string));
  byPerson(work, id);
  const off = held - length * strings;
  return { fix: { to: 'length', length, strings, off }, wiring: wiringOfWork(work) };
}
