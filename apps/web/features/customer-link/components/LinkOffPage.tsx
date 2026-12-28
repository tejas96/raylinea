'use client';
import type { CustomerPage } from '@raylinea/contracts';
import { customerBusyWords, customerOffWords, customerProposalWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, EmptyScene, ShellGlyph, Text, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { CustomerFrame } from './CustomerFrame';
import { PersonCard } from './PersonCard';

/**
 * The page of a link that cannot serve: what happened, what to do, and a
 * person with a number — never a blank page, and nothing about the proposal or the customer.
 */
export function LinkOffPage({ page, onRetry }: { page: CustomerPage; onRetry: () => void }) {
  const t = useTranslate();
  const format = useFormat();
  const { company, person } = page;
  const reason = page.off?.reason ?? 'ended';
  const facts = { companyName: company.name, personName: person?.name ?? null };
  const words = customerOffWords(t, facts, reason);
  const contact = customerProposalWords(t, {
    ...facts,
    customerName: null,
    customerSegment: null,
    personPhone: person === null ? null : format.phone(person.phoneE164),
  }).person;
  return (
    <CustomerFrame
      company={company}
      centred
      main={
        <div className="hg-cust-off">
          <EmptyScene name={reason === 'busy' ? 'filter' : 'search'} />
          <Text variant="h1">{words.title}</Text>
          <Text color="secondary">{words.line}</Text>
          {words.retry === null ? null : (
            <Button variant="secondary" icon={<ShellGlyph name="retry" />} onClick={onRetry}>
              {words.retry}
            </Button>
          )}
          {person === null ? null : (
            <PersonCard
              name={person.name}
              phoneE164={person.phoneE164}
              role={contact.contact}
              callLabel={contact.call(person.name)}
            />
          )}
        </div>
      }
    />
  );
}

/** A calm page that names no company: this address told the page of none. */
export function NamelessPage({
  scene,
  title,
  line,
  children,
}: {
  scene: 'filter' | 'search';
  title: string;
  line: string;
  children?: ReactNode;
}) {
  return (
    <CustomerFrame
      company={null}
      centred
      main={
        <div className="hg-cust-off">
          <EmptyScene name={scene} />
          <Text variant="h1">{title}</Text>
          <Text color="secondary">{line}</Text>
          {children}
        </div>
      }
    />
  );
}

/** Too many visits across every link: the page never learned whose address this is. */
export function LinkBusyPage({ onRetry }: { onRetry: () => void }) {
  const words = customerBusyWords(useTranslate());
  return (
    <NamelessPage scene="filter" title={words.title} line={words.line}>
      <Button variant="secondary" icon={<ShellGlyph name="retry" />} onClick={onRetry}>
        {words.retry}
      </Button>
    </NamelessPage>
  );
}
