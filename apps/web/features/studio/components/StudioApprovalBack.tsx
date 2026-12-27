'use client';
import { SIGN_NOTE_MAX } from '@raylinea/domain';
import { Button, IconButton, Pressable, Select, ShellGlyph, Textarea } from '@raylinea/ui';
import { useRef, useState } from 'react';
import { aboutSaid } from '../approval-said';
import type { KnownFacts } from './approval-facts';
import { ApprovalFoot } from './StudioApprovalParts';

/** The thing on the house that the note is about; `named`: its name, `null` for none yet. */
function ThingRow({ facts, named }: { facts: KnownFacts; named: string | null }) {
  const { shown, result, said } = facts;
  const { picking } = shown;
  const { back } = said.words.approval;
  const { moves } = result.approval;
  return (
    <div className="hg-approval-file" data-picking={picking}>
      <Pressable
        className="hg-approval-row"
        onPress={picking ? moves.stopPicking : moves.startPicking}
      >
        <ShellGlyph name="pin" size="md" tone="current" />
        <span className="hg-approval-said">
          <b>{picking ? back.tap : (named ?? back.pick)}</b>
          <small>{picking ? back.stop : named === null ? back.pickWhy : back.pickAnother}</small>
        </span>
      </Pressable>
      {named === null || picking ? null : (
        <IconButton label={back.drop} variant="ghost" onClick={moves.dropAbout}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      )}
    </div>
  );
}

/** The design goes back to who draws it: what must change, on which thing, and who gets it. */
export function ApprovalBack({ facts }: { facts: KnownFacts }) {
  const { shown, known, result, said } = facts;
  const { about, picking, sending } = shown;
  const { fixers } = known;
  const { words } = said;
  const { back, sendBack } = words.approval;
  const { moves } = result.approval;
  const [note, setNote] = useState('');
  const [asked, setAsked] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const to = fixers.find(({ userId }) => userId === picked) ?? fixers[0];
  const named = about === null ? null : aboutSaid(about.what, said);
  const missing = note.trim() === '';
  const written = useRef<HTMLDivElement>(null);
  const send = () => {
    setAsked(true);
    if (missing) written.current?.querySelector('textarea')?.focus();
    if (missing || to === undefined) return;
    moves.sendBack({
      ...{ note: note.trim(), sentTo: to.userId },
      point:
        about === null || named === null
          ? null
          : { title: named, step: about.step, things: [...about.things] },
    });
  };
  return (
    <>
      <div ref={written} className="hg-approval-body">
        <Textarea
          label={back.must}
          value={note}
          onChange={setNote}
          rows={3}
          maxLength={SIGN_NOTE_MAX}
          {...(asked && missing ? { error: back.mustNeeded } : {})}
        />
        <ThingRow {...{ facts, named }} />
        {to === undefined ? null : (
          <Select
            label={back.who}
            placeholder={back.who}
            closeLabel={words.closeCard}
            value={to.userId}
            options={fixers.map(({ userId, name }) => ({ value: userId, label: name }))}
            onChange={setPicked}
          />
        )}
      </div>
      <ApprovalFoot
        facts={facts}
        hint={to === undefined ? back.nobody : about === null ? back.foot : back.footAt}
      >
        <Button
          variant="primary"
          size="md"
          icon={<ShellGlyph name="send" size="md" tone="current" />}
          loading={sending.kind === 'sending'}
          disabled={to === undefined || picking}
          onClick={send}
        >
          {sendBack}
        </Button>
      </ApprovalFoot>
    </>
  );
}
