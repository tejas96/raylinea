'use client';
import type { StepInHand } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { CustomerLook, CustomerStands } from './result-screen-view';
import { useHouseCamera } from './use-house-camera';

/** The customer's view as one step holds it, before anyone counts what it would show wrong. */
export interface CustomerShown {
  readonly stands: CustomerStands | null;
  /** The person was asked, and wants to show the design as it is. */
  readonly anyway: boolean;
  readonly to: (stands: CustomerStands | null, anyway?: boolean) => void;
  /** The proposal's pictures are of what the customer sees too, while they are taken. */
  readonly house: ReturnType<typeof useHouseCamera>;
}

/** What the customer sees, open over the step it was opened from: another step in hand closes it. */
export function useCustomerLook(step: StepInHand): CustomerShown {
  const [on, setOn] = useState<{
    readonly step: StepInHand;
    readonly stands: CustomerStands;
    readonly anyway: boolean;
  } | null>(null);
  if (on !== null && on.step !== step) setOn(null);
  const stands = on?.step === step ? on.stands : null;
  const anyway = on?.step === step && on.anyway;
  const house = useHouseCamera(step === 'result');
  return useMemo(
    () => ({
      ...{ stands, anyway, house },
      to: (next, asked = false) =>
        setOn(next === null ? null : { step, stands: next, anyway: asked }),
    }),
    [stands, anyway, house, step],
  );
}

/**
 * The view with its question: panels that no longer fit would hang in the air before the customer. Once all
 * of them fit there is nothing to ask, and the question is over: it does not come back with a Redo. A count
 * that comes in while the view is open asks then.
 */
export function customerLookOf(
  { stands, anyway, to }: CustomerShown,
  /** The panels that no longer fit where they stand. */
  unfit: number,
  toPanels: () => void,
): CustomerLook {
  const over = stands === 'asks' && unfit === 0;
  const late = stands === 'open' && !anyway && unfit > 0;
  if (over) to(null);
  else if (late) to('asks');
  return {
    stands: over ? null : late ? 'asks' : stands,
    unfit,
    show: () => to(unfit > 0 ? 'asks' : 'open'),
    showAnyway: () => to('open', true),
    repair: toPanels,
    close: () => to(null),
  };
}
