'use client';
import type { EntitlementBlocked } from '@raylinea/contracts';
import { useSyncExternalStore } from 'react';
import { useDataLayer } from './context';

export interface BlockedSave {
  /** What the billing gate refused, until the person closes the denial; `null` when nothing is. */
  readonly blocked: EntitlementBlocked | null;
  dismiss(): void;
}

/** The latest save the billing gate refused, for the one denial an app draws. */
export function useBlockedSave(): BlockedSave {
  const { blocked } = useDataLayer();
  const refusal = useSyncExternalStore(blocked.subscribe, blocked.getSnapshot, blocked.getSnapshot);
  return { blocked: refusal?.blocked ?? null, dismiss: blocked.dismiss };
}
