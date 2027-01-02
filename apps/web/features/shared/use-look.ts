'use client';
import { useChangeProfile, useMe } from '@raylinea/data/react';
import { LOOKS, type Look } from '@raylinea/domain';
import { useMedia } from '@raylinea/ui';
import { useSayFailure } from './use-say-failure';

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
  const sayFailure = useSayFailure();
  const isDeviceDark = useMedia('(prefers-color-scheme: dark)');
  const saved = me.kind === 'ready' ? me.value?.person.look : undefined;
  const look = LOOKS.find((each) => each === saved) ?? 'device';
  return {
    look,
    isDark: look === 'dark' || (look === 'device' && isDeviceDark),
    choose: (next) => void change.run({ look: next }).then(sayFailure),
  };
}
