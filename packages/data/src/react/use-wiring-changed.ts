'use client';
import { panelsInRuns, type StudioWiring } from '@raylinea/domain';
import { useMemo, useState } from 'react';

/** The strings that followed the panels while another step was in hand (`T-M05-006`, `E05`). */
export interface WiringChanged {
  /** The ones that stand with other panels than before, by their place in the list, from 1. */
  readonly strings: readonly number[];
  /** The panels on each of them now; `null` where they differ. */
  readonly panels: number | null;
  /** All that changed, the ones that went with their panels too. */
  readonly count: number;
}

const lengthsOf = (wiring: StudioWiring): ReadonlyMap<string, number> =>
  new Map(wiring.strings.map(({ id, runs }) => [id, panelsInRuns(runs)]));

function changedOf(before: StudioWiring, now: StudioWiring): WiringChanged | null {
  if (before === now) return null;
  const [was, is] = [lengthsOf(before), lengthsOf(now)];
  const changed = now.strings.flatMap(({ id }, i) =>
    was.get(id) === is.get(id) ? [] : [{ nth: i + 1, panels: is.get(id) ?? 0 }],
  );
  const gone = [...was.keys()].filter((id) => !is.has(id)).length;
  const count = changed.length + gone;
  if (count === 0) return null;
  const [first] = changed;
  const same = first !== undefined && changed.every(({ panels }) => panels === first.panels);
  return {
    strings: changed.map(({ nth }) => nth),
    panels: same && gone === 0 ? first.panels : null,
    count,
  };
}

/** What the wiring was as the step was left, against what it is on the next visit: said until *Got it*, or a change here. */
export function useWiringChanged(
  here: boolean,
  wiring: StudioWiring | null,
): { readonly changed: WiringChanged | null; readonly seen: () => void } {
  const [at, setAt] = useState({ here, left: wiring, came: wiring });
  // Known once the design is open; from then on what stood as the step was left.
  if (at.left === null && wiring !== null) setAt({ here, left: wiring, came: wiring });
  else if (at.here !== here) setAt({ here, left: here ? at.left : wiring, came: wiring });
  const { left, came } = at;
  const changed = useMemo(
    () =>
      here && wiring !== null && left !== null && came === wiring ? changedOf(left, wiring) : null,
    [here, wiring, left, came],
  );
  return { changed, seen: () => setAt({ here, left: wiring, came: wiring }) };
}
