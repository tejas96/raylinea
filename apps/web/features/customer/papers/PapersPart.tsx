'use client';
import { usePapers } from '@raylinea/data/react';
import { Button, ReadFrame, Text } from '@raylinea/ui';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';
import { PaperLine } from './PaperLine';

/** What the company needs on paper of this customer: what is missing, what came, and what somebody looked at. */
export function PapersPart() {
  const t = useT();
  const { customer, open } = useCustomerPage();
  const read = usePapers(customer.id);
  return (
    <section className="flex max-w-prose flex-col gap-(--sp-6)">
      <div className="flex flex-wrap items-center justify-between gap-(--sp-4)">
        <Text color="secondary">{t('customer.papersWhat')}</Text>
        {customer.mayChange ? (
          <Button variant="secondary" onClick={() => open('askPapers')}>
            {t('customer.askPapers')}
          </Button>
        ) : null}
      </div>
      <ReadFrame read={read} failed={t('customer.failed')} isNone={() => false} empty={null}>
        {(papers) => (
          <ul aria-label={t('customer.papers')} className="flex flex-col">
            {(papers ?? []).map((paper) => (
              <PaperLine key={`${paper.type}:${paper.name ?? ''}`} paper={paper} />
            ))}
          </ul>
        )}
      </ReadFrame>
    </section>
  );
}
