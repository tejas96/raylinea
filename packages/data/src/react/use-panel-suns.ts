'use client';
import {
  type PanelAt,
  type PanelKind,
  type PanelRow,
  type StudioDocument,
  sharedCurrentsOf,
} from '@raylinea/domain';
import type { PlacedRowSun } from '@raylinea/domain/studio-kernel';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SiteReaderContext } from './site-readers';
import type { PanelGround } from './use-panel-design';

/**
 * The sun of the rows as they stand, worked out off the page's thread each time a row,
 * a thing, a roof or a string changes. The last one stays until the new one is in, so a number on the screen
 * changes once and never goes away in between.
 */
export interface PanelSuns {
  /** By the row's id; `null` before the first answer. */
  readonly byRow: ReadonlyMap<string, PlacedRowSun> | null;
  /** The rows have changed since `byRow` was worked out. */
  readonly coming: boolean;
  readonly failed: boolean;
  /** Asks again, after it failed. */
  readonly again: () => void;
}

type Strings = readonly (readonly PanelAt[])[];

/**
 * The panels that one current goes through (`sharedCurrentsOf`). `held`: the strings change under a
 * person's finger and no kWh is on the screen, so those of before stand until that step is left.
 */
export function useSharedCurrents(document: StudioDocument | null, held: boolean): Strings {
  const strings = document?.wiring?.strings;
  const optimisers = document?.wiring?.optimisers;
  const now = useMemo(
    () => (strings === undefined ? NO_STRINGS : sharedCurrentsOf({ strings, optimisers })),
    [strings, optimisers],
  );
  const [kept, setKept] = useState(now);
  if (!held && kept !== now) setKept(now);
  return held ? kept : now;
}

const NO_STRINGS: Strings = [];

type SunsState = Pick<PanelSuns, 'byRow' | 'coming' | 'failed'>;
const NOTHING: SunsState = { byRow: null, coming: false, failed: false };
let wish = 0;

/** One ask for the whole studio: a newer one passes by the one that waits, so two askers would starve each other. */
export function usePanelSuns(
  ground: PanelGround | null,
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  strings: Strings,
): PanelSuns {
  const { panels: reader } = useContext(SiteReaderContext);
  const [suns, setSuns] = useState<SunsState>(NOTHING);
  const [tries, setTries] = useState(0);
  const asked = useRef(0);
  // What the last ask read: a step taken in hand again asks nothing that is answered, or on its way.
  const last = useRef<readonly unknown[]>([]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new try asks again
  useEffect(() => {
    if (ground === null) return;
    const reads = [reader, ground, rows, kinds, strings];
    if (reads.every((each, i) => each === last.current[i])) return;
    last.current = reads;
    asked.current += 1;
    const ask = asked.current;
    if (rows.length === 0) {
      setSuns(NOTHING);
      return;
    }
    wish += 1;
    setSuns((was) => ({ ...was, coming: true, failed: false }));
    void reader.suns({ ...ground, wish, rows, kinds, strings }).then((found) => {
      // A newer ask has its own answer on the way.
      if (asked.current !== ask) return;
      if (found === null) last.current = [];
      setSuns((was) =>
        found === null
          ? { ...was, coming: false, failed: true }
          : { byRow: new Map(found.map((each) => [each.row, each])), coming: false, failed: false },
      );
    });
  }, [reader, ground, rows, kinds, strings, tries]);
  return useMemo(() => ({ ...suns, again: () => setTries((now) => now + 1) }), [suns]);
}
