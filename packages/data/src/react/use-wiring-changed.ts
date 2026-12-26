'use client';
import { panelsInRuns, type StudioWiring } from '@raylinea/domain';
import { useMemo, useState } from 'react';

/** The strings that followed the panels while another step was in hand. */
export interface WiringChanged {
  /** The ones that stand with other panels than before, by their place in the list, from 1. */
  readonly strings: readonly number[];
  /** The panels on each of them now; `null` where they differ, and where a string is gone. */
  readonly panels: number | null;
  /** How many went: no panel is left of them. */
  readonly gone: number;
  /** Small inverters alone stand: they are lines, and not strings. */
  readonly lines: boolean;
}

const lengthsOf = (wiring: StudioWiring): ReadonlyMap<string, number> =>
  new Map(wiring.strings.map(({ id, runs }) => [id, panelsInRuns(runs)]));

/** The wirings looked at in the step, with this one. */
const lookedAt = (
  before: readonly StudioWiring[],
  wiring: StudioWiring | null,
): readonly StudioWiring[] =>
  wiring === null || before.includes(wiring) ? before : [...before, wiring];

function changedOf(before: StudioWiring, now: StudioWiring): WiringChanged | null {
  if (before === now) return null;
  const [was, is] = [lengthsOf(before), lengthsOf(now)];
  const changed = now.strings.flatMap(({ id }, i) =>
    was.get(id) === is.get(id) ? [] : [{ nth: i + 1, panels: is.get(id) ?? 0 }],
  );
  const gone = [...was.keys()].filter((id) => !is.has(id)).length;
  if (changed.length + gone === 0) return null;
  const [first] = changed;
  const same = first !== undefined && changed.every(({ panels }) => panels === first.panels);
  return {
    strings: changed.map(({ nth }) => nth),
    panels: same && gone === 0 ? first.panels : null,
    gone,
    lines: now.boxes.length === 0,
  };
}

/**
 * What the wiring was as the step was left, against what it is on the next visit: said until *OK*, or a change
 * here. A wiring already looked at here is no news: an Undo in another step brings it back as it was.
 */
export function useWiringChanged(
  here: boolean,
  wiring: StudioWiring | null,
  /** A change is held for a question: its strings have not changed before the answer. */
  asking: boolean,
): {
  readonly changed: WiringChanged | null;
  /** No string was left as the step was opened: the panels were laid anew, and a new wiring is offered. */
  readonly bare: boolean;
  readonly seen: () => void;
} {
  const [at, setAt] = useState({ here, left: wiring, came: wiring, looked: lookedAt([], wiring) });
  const leave = { here, left: wiring, came: wiring, looked: lookedAt(at.looked, wiring) };
  // Known once the design is open; from then on what stood as the step was left.
  if (at.left === null && wiring !== null) setAt(leave);
  else if (at.here !== here) setAt(here ? { ...at, here, came: wiring } : leave);
  const { left, came, looked } = at;
  // Away from the step it counts on; in it, a change by hand here ends what was said.
  const changed = useMemo(
    () =>
      wiring !== null &&
      left !== null &&
      !asking &&
      (!here || came === wiring) &&
      looked.every((one) => changedOf(one, wiring) !== null)
        ? changedOf(left, wiring)
        : null,
    [here, wiring, left, came, looked, asking],
  );
  const bare = here && wiring !== null && came === wiring && wiring.strings.length === 0;
  return { changed, bare, seen: () => setAt(leave) };
}
