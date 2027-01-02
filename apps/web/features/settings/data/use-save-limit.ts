'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { useChangeCompany } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { useToast } from '@raylinea/ui';
import { useRefusal } from '../../shared';

type Limit = { readonly deviceLimit: number | null } | { readonly logDays: number };

/** One choice, saved as it is made. */
export function useSaveLimit({ version }: CompanyProfile): (limit: Limit) => Promise<void> {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const change = useChangeCompany();
  return async (limit) => {
    const answer = await change.run({ version, ...limit });
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done') toast.say({ tone: 'success', title: t('save.saved') });
  };
}
