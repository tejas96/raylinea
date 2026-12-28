'use client';
import type { DesignSignKind } from '@raylinea/domain';
import { useCallback, useMemo, useState } from 'react';
import type { LinesRead } from './approval-lines';
import type { SignListShown } from './approval-view';

type Ticks = Readonly<Record<DesignSignKind, ReadonlySet<string>>>;
const NO_TICKS: Ticks = { steel: new Set(), electric: new Set() };

const listOf = ({ lines, coming }: LinesRead, ticks: ReadonlySet<string>): SignListShown => {
  const shown = lines.map((line) => ({ ...line, ticked: ticks.has(line.key) }));
  return { lines: shown, left: shown.filter(({ ticked }) => !ticked).length, coming };
};

/**
 * What the engineer ticked of each sign, as long as the design stays open. A tick is of the line as it was read:
 * a value that changed since is another line, which nobody ticked.
 */
export function useSignLists(steel: LinesRead, electric: LinesRead) {
  const [ticks, setTicks] = useState(NO_TICKS);
  const lists = useMemo(
    () => ({
      steel: listOf(steel, ticks.steel),
      electric: listOf(electric, ticks.electric),
    }),
    [steel, electric, ticks],
  );
  const tick = useCallback(
    (kind: DesignSignKind, key: string) =>
      setTicks((was) => {
        const next = new Set(was[kind]);
        if (!next.delete(key)) next.add(key);
        return { ...was, [kind]: next };
      }),
    [],
  );
  /** A sign was given or sent back: the next one starts with nothing ticked. */
  const clear = useCallback(
    (kind: DesignSignKind) => setTicks((was) => ({ ...was, [kind]: NO_TICKS[kind] })),
    [],
  );
  return { lists, tick, clear };
}
