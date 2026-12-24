'use client';
import {
  BOM_LEFT_STEP,
  COUNTED_STEPS,
  type CountedStep,
  type StepInHand,
  type StudioDocument,
} from '@raylinea/domain';
import { bomOf } from '@raylinea/domain/studio-kernel';
import { useDeferredValue, useMemo, useState } from 'react';
import { designSizeOf } from './design-size-of';
import type { BomShown, CustomerLook, ResultNote, ResultScreen } from './result-screen-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { SteelCounted } from './steel-read-of';
import type { StepRead } from './step-read';
import type { PanelSuns } from './use-panel-suns';
import type { SunYieldRead } from './use-sun-yield';
import type { WiringCounted } from './wiring-counted';

interface Reads extends Readonly<Record<CountedStep, StepRead<unknown>>> {
  readonly structure: StepRead<SteelCounted>;
  readonly wiring: StepRead<WiringCounted>;
}

/** What each step before says of itself, the most serious first: panels that no longer fit, faults, a step that failed, one not done, panels left over. */
function notesOf(reads: Reads, unfit: number): readonly ResultNote[] {
  const wired = reads.wiring.kind === 'made' ? reads.wiring.value : null;
  const failed = COUNTED_STEPS.flatMap((step): ResultNote[] => {
    const read: StepRead<unknown> = reads[step];
    return read.kind === 'failed' ? [{ kind: 'failed', step, retry: read.retry }] : [];
  });
  const notDone = COUNTED_STEPS.flatMap((step): ResultNote[] =>
    reads[step].kind === 'none' ? [{ kind: 'not_done', step }] : [],
  );
  const of = (kind: 'faults' | 'free', count: number): readonly ResultNote[] =>
    count > 0 ? [{ kind, step: 'wiring', count }] : [];
  return [
    ...(unfit > 0 ? [{ kind: 'unfit', step: 'panels', count: unfit } as const] : []),
    ...of('faults', wired?.red ?? 0),
    ...failed,
    ...notDone,
    ...of('free', wired?.free ?? 0),
  ];
}

/** The BOM as its window shows it, counted behind the window that opens. */
function useBomShown(
  open: boolean,
  document: StudioDocument | null,
  reads: Reads,
  notes: readonly ResultNote[],
): BomShown | null {
  // The window stands first; the count comes a moment after it.
  const counts = useDeferredValue(open);
  const { structure: steel, wiring } = reads;
  const bom = useMemo(() => {
    const waits = steel.kind === 'making' || wiring.kind === 'making';
    if (!counts || document === null || waits) return null;
    const made = steel.kind === 'made' ? steel.value : null;
    return bomOf({
      document,
      steel: made?.steel ?? null,
      walks: made?.walks ?? [],
      screw: made?.screw ?? null,
      wired: wiring.kind === 'made' ? wiring.value.wired : null,
    });
  }, [counts, document, steel, wiring]);
  const coming =
    (steel.kind === 'made' && steel.coming) || (wiring.kind === 'made' && wiring.coming);
  return useMemo(() => {
    if (!open) return null;
    const left = COUNTED_STEPS.flatMap((step): ResultNote[] => {
      const own = bom?.left.filter(({ kind }) => BOM_LEFT_STEP[kind] === step) ?? [];
      return own.length === 0 ? [] : [{ kind: 'left', step, left: own }];
    });
    return { bom, coming, notes: [...notes, ...left] };
  }, [open, bom, coming, notes]);
}

/**
 * The Result step as the studio holds it: the size of the design, the BOM counted from what the steps
 * before worked out, and what the customer sees. No act of it changes the design.
 */
export function useStudioResult(
  input: Reads & {
    readonly step: StepInHand;
    readonly document: StudioDocument | null;
    readonly suns: PanelSuns;
    readonly sun: SunYieldRead;
    /** The panels that no longer fit where they stand. */
    readonly unfit: number;
    readonly customer: CustomerLook;
    readonly toStep: (step: StepInHand) => boolean;
  },
): ResultScreen {
  const { step, document, suns, sun, structure, wiring, unfit, customer } = input;
  const here = step === 'result';
  const [bomOpen, setBomOpen] = useState(false);
  const size = useMemo(() => designSizeOf(document, suns, sun), [document, suns, sun]);
  const has = size.panels > 0;
  const notes = useMemo(
    () => (here && has ? notesOf({ structure, wiring }, unfit) : []),
    [here, has, structure, wiring, unfit],
  );
  const list = useBomShown(here && has && bomOpen, document, { structure, wiring }, notes);
  const footOpen = customer.open || list !== null;
  const moves = useStableMoves<ResultScreen['moves']>({
    openBom: () => setBomOpen(true),
    closeBom: () => setBomOpen(false),
    toStep: (next) => void input.toStep(next),
    leave: () => setBomOpen(false),
    back: () => {
      if (customer.open) customer.close();
      else setBomOpen(false);
      return footOpen;
    },
  });
  return useSameFields<ResultScreen>({
    ...{ here, size, note: notes[0] ?? null, list, customer, footOpen, moves },
  });
}
