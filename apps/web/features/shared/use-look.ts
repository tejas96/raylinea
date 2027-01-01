'use client';
import { useChangeProfile, useMe } from '@raylinea/data/react';
import { LOOKS, type Look } from '@raylinea/domain';
import { useMedia, useToast } from '@raylinea/ui';
import { keepLook } from '../../lib/keep';
import { useRefusal } from './refusal';

export interface LookChoice {
  readonly look: Look;
  /** What is on the screen now, also while it follows the device. */
  readonly isDark: boolean;
  /** At once on this screen, then kept for the person on every device. */
  readonly choose: (look: Look) => void;
}

export function useLook(): LookChoice {
  const me = useMe();
  const change = useChangeProfile();
  const say = useRefusal();
  const toast = useToast();
  const isDeviceDark = useMedia('(prefers-color-scheme: dark)');
  const saved = me.kind === 'ready' ? me.value?.person.look : undefined;
  const look = LOOKS.find((each) => each === saved) ?? 'device';
  const choose = async (next: Look): Promise<void> => {
    keepLook(next);
    const answer = await change.run({ look: next });
    if (answer.kind !== 'failed') return;
    keepLook(look);
    toast.say({ tone: 'danger', title: say(answer.error) });
  };
  return {
    look,
    isDark: look === 'dark' || (look === 'device' && isDeviceDark),
    choose: (next) => void choose(next),
  };
}
