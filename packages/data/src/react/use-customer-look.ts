'use client';
import type { StepInHand } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { CustomerLook } from './result-screen-view';

/** What the customer sees, open over the step it was opened from: another step in hand closes it. */
export function useCustomerLook(step: StepInHand): CustomerLook {
  const [on, setOn] = useState<StepInHand | null>(null);
  if (on !== null && on !== step) setOn(null);
  const open = on === step;
  return useMemo(() => ({ open, show: () => setOn(step), close: () => setOn(null) }), [open, step]);
}
