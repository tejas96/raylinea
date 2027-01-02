'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Text } from '@raylinea/ui';
import type { FormEvent, ReactNode } from 'react';
import { PageTitle } from '../shared';

interface DoorPageProps {
  readonly title: TranslatedText;
  readonly lead?: ReactNode;
  readonly children?: ReactNode;
  /** With it the page is one form, and Enter in any field sends it. */
  readonly onSend?: () => void;
  /** Under the form: the other way in. */
  readonly other?: ReactNode;
}

/** One page of the door: a big line, at most one sentence, one short form. */
export function DoorPage({ title, lead, children, onSend, other }: DoorPageProps) {
  const send = (event: FormEvent) => {
    event.preventDefault();
    onSend?.();
  };
  const body = <div className="flex flex-col gap-(--sp-4)">{children}</div>;
  return (
    <div className="flex flex-col gap-(--sp-6)">
      <PageTitle of={title} />
      <div className="flex flex-col gap-(--sp-2)">
        <Text variant="display" as="h1">
          {title}
        </Text>
        {lead === undefined ? null : <Text color="secondary">{lead}</Text>}
      </div>
      {onSend === undefined ? (
        body
      ) : (
        // Sent before the page is alive, a form goes out by itself: `post` keeps a password off the address.
        <form noValidate method="post" onSubmit={send}>
          {body}
        </form>
      )}
      {other === undefined ? null : (
        <Text color="secondary" as="div">
          {other}
        </Text>
      )}
    </div>
  );
}
