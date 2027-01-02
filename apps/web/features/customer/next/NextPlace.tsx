'use client';
import type { Lead } from '@raylinea/contracts';
import { useKnownMe, useLeadActs } from '@raylinea/data/react';
import { NEXT_STEPS } from '@raylinea/domain';
import { NextStep } from '@raylinea/ui';
import { useDealNames, useNextWords, useSayFailure } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useReach } from '../use-reach';
import { useT } from '../words';
import { stepActs } from './step-acts';

/** The one thing to do now for this sale, with its button. */
export function NextPlace({ lead }: { readonly lead: Lead }) {
  const t = useT();
  const page = useCustomerPage();
  const reach = useReach();
  const wordsOf = useNextWords();
  const names = useDealNames();
  const sayFailure = useSayFailure();
  const me = useKnownMe()?.member?.id;
  const { give, move } = useLeadActs();
  const due = lead.next.step.startsWith('visit') ? lead.visit : lead.followUp;
  const { sentence, why } = wordsOf(lead.next, {
    name: lead.customer.name,
    hasPhone: lead.channels.includes('call'),
    note: lead.next.step === 'lost' ? lostWhy(lead, names.lostReason) : due?.note,
    who: due?.assignee.name,
  });
  const step = NEXT_STEPS.find((each) => each === lead.next.step);
  if (lead.isDeleted) return <NextStep sentence={t('customer.isDeletedNow')} />;
  const buttons =
    step === undefined
      ? {}
      : stepActs[step]({
          ...{ t, lead, page, reach },
          isOut: give.pending || move.pending,
          takeIt: () => {
            if (me !== undefined) void give.run({ ids: [lead.id], ownerId: me }).then(sayFailure);
          },
          revive: () => {
            const stages = names.boardById(lead.boardId)?.stages ?? [];
            // Where they stood by what was done, not where the company's first column happens to be.
            const meaning = lead.reachedAt === null ? 'new' : 'contacted';
            const first =
              stages.find((stage) => stage.meaning === meaning) ??
              stages.find((stage) => stage.phase !== 'closed');
            if (first !== undefined)
              void move.run({ id: lead.id, stageId: first.id }).then(sayFailure);
          },
        });
  return <NextStep sentence={sentence} note={why} {...buttons} />;
}

function lostWhy({ lostReason, lostNote }: Lead, nameOf: (key: string) => string): string | null {
  if (lostReason === null) return lostNote;
  return lostNote === null ? nameOf(lostReason) : `${nameOf(lostReason)}. ${lostNote}`;
}
