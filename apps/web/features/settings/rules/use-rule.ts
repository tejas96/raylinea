'use client';
import type { LeadRules } from '@raylinea/contracts';
import { useLeadSetUpActs } from '@raylinea/data/react';
import { useToast } from '@raylinea/ui';
import { useSayFailure } from '../../shared';
import { useT } from './words';

type Change = Omit<
  Parameters<ReturnType<typeof useLeadSetUpActs>['changeRules']['run']>[0],
  'version'
>;

/** One rule, saved as it is chosen. */
export function useRule({ version }: LeadRules): (change: Change) => void {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const { changeRules } = useLeadSetUpActs();
  return (change) =>
    void changeRules.run({ version, ...change }).then((answer) => {
      if (sayFailure(answer) && answer.kind === 'done') {
        toast.say({ id: 'rule', tone: 'success', title: t('save.saved') });
      }
    });
}
