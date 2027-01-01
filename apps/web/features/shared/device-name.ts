'use client';
import type { NamedDevice } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useCallback } from 'react';

/** "Chrome on Windows", as a person knows their own devices. */
export function useDeviceName(): (device: NamedDevice) => string {
  const t = useT();
  return useCallback(
    ({ browser, system }: NamedDevice) => {
      if (browser !== null && system !== null) return t('me.deviceOn', { browser, system });
      return browser ?? system ?? t('me.deviceUnknown');
    },
    [t],
  );
}
