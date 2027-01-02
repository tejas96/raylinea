'use client';
import type { RoleName, TimelineEvent } from '@raylinea/contracts';
import { ALL_NUMBER_KINDS, ROLE_PRESETS } from '@raylinea/domain';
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

interface NamedRecord {
  readonly kind: string;
  readonly label: string | null;
}

/**
 * What a record is called in a list. A ready role that the company gave no name has only its key there, and
 * the numbers of one kind of paper have the company's: `facts` of the event say which kind.
 */
export function useRecordName(): (
  record: NamedRecord,
  facts?: TimelineEvent['facts'],
) => string | null {
  const t = useT();
  const nameOf = useRoleName();
  return useCallback(
    ({ kind, label }, facts) => {
      const series = ALL_NUMBER_KINDS.find((each) => each === facts?.numberKind);
      if (series !== undefined) return t(`numberKind.${series}`);
      return kind === 'role' && label !== null ? nameOf({ name: null, preset: label }) : label;
    },
    [t, nameOf],
  );
}
