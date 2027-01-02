'use client';
import { useSignOut as useSignOutCall } from '@raylinea/data/react';
import { useToast } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { dropAllTyped } from '../../lib/typed';
import { useRefusal } from './refusal';

/** Out, on this device or on all. Whoever signs in next starts at the start, and not on this page. */
export function useSignOut() {
  const say = useRefusal();
  const toast = useToast();
  const { replace } = useRouter();
  const call = useSignOutCall();
  const out = async (everywhere: boolean): Promise<void> => {
    const answer = await call.run({ everywhere });
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind !== 'done') return;
    dropAllTyped();
    replace('/sign-in');
  };
  return {
    pending: call.pending,
    signOut: () => void out(false),
    signOutEverywhere: () => void out(true),
  };
}
