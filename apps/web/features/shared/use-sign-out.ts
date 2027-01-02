'use client';
import { useSignOut as useSignOutCall } from '@raylinea/data/react';
import { dropAllTyped } from '../../lib/typed';
import { useSayFailure } from './use-say-failure';

/**
 * Out, on this device or on all. The gate of the page then opens the door, and whoever signs in next
 * starts at the start. Answers whether it worked.
 */
export function useSignOut() {
  const isDone = useSayFailure();
  const call = useSignOutCall();
  const out = async (everywhere: boolean): Promise<boolean> => {
    const isOut = isDone(await call.run({ everywhere }));
    if (isOut) dropAllTyped();
    return isOut;
  };
  return {
    pending: call.pending,
    signOut: () => out(false),
    signOutEverywhere: () => out(true),
  };
}
