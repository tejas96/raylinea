'use client';
import type { CustomerPage } from '@raylinea/contracts';
import type { CustomerProposalWords } from '@raylinea/i18n';
import { theme } from '@raylinea/theme';
import { AfterHint, LottieMoment, StatusChip, Text, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { PageCard, PageNote } from './CustomerFrame';

type Proposal = NonNullable<CustomerPage['proposal']>;

/**
 * What the customer answered, on the page at once: an Accept says when, what was accepted
 * and the three next steps, and that nothing is paid now; a Decline says so and names the person; a
 * change request shows its words and that a new version will appear at this same address.
 */
export function AnswerNote({
  proposal,
  payable,
  words,
  noteRef,
}: {
  proposal: Proposal;
  /** The version's payable as the page prints it. */
  payable: string;
  words: CustomerProposalWords;
  /** The note's focus handle: where focus lands once the answer's sheet has gone. */
  noteRef: Ref<HTMLDivElement>;
}) {
  const format = useFormat();
  const { answer, advance, document } = proposal;
  if (answer === null) return null;
  const when = words.when(format.date(answer.at), format.clockAt(answer.at));
  if (answer.kind === 'accept') {
    return (
      <PageNote
        tone="success"
        title={words.answer.acceptedTitle}
        noteRef={noteRef}
        moment={<LottieMoment name="celebrate" size={theme.spacing['sp-24']} />}
      >
        <Text color="secondary">
          {words.answer.acceptedMeta(when, document.version ?? 1, payable)}
        </Text>
        <ol className="hg-cust-steps">
          {words.answer.steps(advance === null ? null : format.moneyPlain(advance)).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </PageNote>
    );
  }
  if (answer.kind === 'decline') {
    return (
      <PageNote tone="neutral" title={words.answer.declinedTitle} noteRef={noteRef}>
        <Text color="secondary">{words.answer.declinedLine(when)}</Text>
      </PageNote>
    );
  }
  return (
    <PageNote tone="info" title={words.answer.changeTitle} noteRef={noteRef}>
      {answer.words === null ? null : (
        <p className="hg-cust-said">{words.answer.changeWords(answer.words)}</p>
      )}
      <Text color="secondary">{words.answer.changeLine}</Text>
    </PageNote>
  );
}

/** The call the customer asked for, and when it will come. */
export function CallNote({
  proposal,
  words,
}: {
  proposal: Proposal;
  words: CustomerProposalWords;
}) {
  const format = useFormat();
  const call = proposal.callRequest;
  if (call === null) return null;
  const when = words.when(format.date(call.dueAt), format.clockAt(call.dueAt));
  return (
    <PageNote tone="info" title={words.answer.callTitle}>
      <Text color="secondary">{words.answer.callLine(when)}</Text>
    </PageNote>
  );
}

/**
 * Every question this link received, in every phase: acknowledged, never
 * answered here — the reply is a call, and the page promises no time for it.
 */
export function QuestionsCard({
  questions,
  words,
}: {
  questions: NonNullable<CustomerPage['questions']>;
  words: CustomerProposalWords;
}) {
  if (questions.length === 0) return null;
  return (
    <PageCard title={words.cards.questions}>
      <ul className="hg-cust-asked">
        {questions.map((question) => (
          <li key={question.id}>
            <span>{words.question.asked(question.text)}</span>
            <StatusChip
              tone={question.state === 'received' ? 'success' : 'neutral'}
              label={question.state === 'received' ? words.question.received : words.question.sent}
              density="functional"
            />
          </li>
        ))}
      </ul>
      <AfterHint glyph="info">{words.question.willCall}</AfterHint>
    </PageCard>
  );
}
