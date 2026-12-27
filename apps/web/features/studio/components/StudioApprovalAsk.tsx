'use client';
import { SIGN_NOTE_MAX } from '@raylinea/domain';
import { Button, Select, ShellGlyph, Textarea } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import type { KnownFacts } from './approval-facts';
import { ApprovalFoot, ApprovalNote } from './StudioApprovalParts';

/** An ask for a sign: who signs, and a note. `children` stands over it, and tells where the signs stand. */
export function ApprovalAsk({ facts, children }: { facts: KnownFacts; children?: ReactNode }) {
  const { shown, known, result, said } = facts;
  const { signers, ask, signs } = known;
  const { words, format } = said;
  const { ask: own, form } = words.approval;
  const { line, state } = signs[shown.kind];
  // An answer goes to the engineer who sent it back; else to the one asked last.
  const first = state === 'returned' ? line?.by.userId : ask?.to.userId;
  const [picked, setPicked] = useState<string | null>(first ?? null);
  const [note, setNote] = useState('');
  const to = signers.find(({ userId }) => userId === picked) ?? signers[0];
  return (
    <>
      <div className="hg-approval-body">
        <ApprovalNote glyph="document" tone="info">
          <b>{own.proposal}</b> {own.before}
        </ApprovalNote>
        {children}
        {ask === null ? null : <p>{own.asked(ask.to.name, format.date(ask.at))}</p>}
        {to === undefined ? (
          <p>{own.nobody}</p>
        ) : (
          <>
            <Select
              label={form.who}
              placeholder={own.pickOne}
              closeLabel={words.closeCard}
              value={to.userId}
              options={signers.map(({ userId, name }) => ({ value: userId, label: name }))}
              onChange={setPicked}
            />
            <Textarea
              label={own.note}
              placeholder={words.approval.ask.optional}
              value={note}
              onChange={setNote}
              rows={2}
              maxLength={SIGN_NOTE_MAX}
            />
          </>
        )}
      </div>
      <ApprovalFoot facts={facts} hint={to === undefined ? null : own.foot}>
        <Button
          variant="primary"
          size="md"
          icon={<ShellGlyph name="send" size="md" tone="current" />}
          loading={shown.sending.kind === 'sending'}
          disabled={to === undefined}
          onClick={() => {
            if (to === undefined) return;
            result.approval.moves.ask(to.userId, note.trim() === '' ? null : note.trim());
          }}
        >
          {own.send}
        </Button>
      </ApprovalFoot>
    </>
  );
}
