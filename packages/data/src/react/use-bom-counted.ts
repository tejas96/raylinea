'use client';
import type { Bom, CountedStep, StudioDocument } from '@raylinea/domain';
import { bomOf } from '@raylinea/domain/studio-kernel';
import { useCallback, useDeferredValue, useMemo } from 'react';
import type { ResultReads } from './result-notes-of';
import type { WiringCounted } from './wiring-counted';

/**
 * The steps done far enough that a line the BOM no longer has is gone. A wiring with no string yet is not,
 * though its boxes are counted: its cables wait for their strings.
 */
function stepsDone({ structure, wiring }: ResultReads): ReadonlySet<CountedStep> {
  const strung = wiring.kind === 'made' && wiring.value.wired.wiring.strings.length > 0;
  return new Set([
    ...(structure.kind === 'made' ? (['structure'] as const) : []),
    ...(strung ? (['wiring'] as const) : []),
  ]);
}

/** The BOM of the design as it stands, counted behind the window that opens. */
export function useBomCounted(
  open: boolean,
  document: StudioDocument | null,
  reads: ResultReads,
): {
  readonly bom: Bom | null;
  /** Counts it at once, whether the window is open or not. */
  readonly count: () => Bom | null;
  readonly coming: boolean;
  readonly done: ReadonlySet<CountedStep>;
  readonly wired: WiringCounted['wired'] | null;
} {
  // The window stands first; the count comes a moment after it.
  const counts = useDeferredValue(open);
  const { structure: steel, wiring } = reads;
  const count = useCallback(() => {
    const waits = steel.kind === 'making' || wiring.kind === 'making';
    if (document === null || waits) return null;
    const made = steel.kind === 'made' ? steel.value : null;
    return bomOf({
      document,
      steel: made?.steel ?? null,
      walks: made?.walks ?? [],
      screw: made?.screw ?? null,
      wired: wiring.kind === 'made' ? wiring.value.wired : null,
    });
  }, [document, steel, wiring]);
  const bom = useMemo(() => (counts ? count() : null), [counts, count]);
  const coming =
    (steel.kind === 'made' && steel.coming) || (wiring.kind === 'made' && wiring.coming);
  const done = useMemo(() => stepsDone({ structure: steel, wiring }), [steel, wiring]);
  return { bom, count, coming, done, wired: wiring.kind === 'made' ? wiring.value.wired : null };
}
