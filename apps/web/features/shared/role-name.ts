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

/** What a record is called in a list. A ready role that the company gave no name has only its key there. */
export function useRecordName(): (record: {
  readonly kind: string;
  readonly label: string | null;
}) => string | null {
  const nameOf = useRoleName();
  return useCallback(
    ({ kind, label }) =>
      kind === 'role' && label !== null ? nameOf({ name: null, preset: label }) : label,
    [nameOf],
  );
}
