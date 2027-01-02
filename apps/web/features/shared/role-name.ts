'use client';
import type { RoleName } from '@raylinea/contracts';
import { ROLE_PRESETS } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { useCallback } from 'react';

/** A role's name: the company's own, or the reader's word for a ready one. */
export function useRoleName(): (role: Pick<RoleName, 'name' | 'preset'>) => string {
  const t = useT();
  return useCallback(
    ({ name, preset }: Pick<RoleName, 'name' | 'preset'>) => {
      const ready = ROLE_PRESETS.find((each) => each === preset);
      return name ?? (ready === undefined ? preset : t(`role.${ready}`));
    },
    [t],
  );
}
