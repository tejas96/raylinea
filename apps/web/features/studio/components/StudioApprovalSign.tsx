'use client';
import { type SignedPaper, useSignedPaper } from '@raylinea/data/react';
import { SIGN_TICKS_MAX, SIGNER_TEXT_MAX } from '@raylinea/domain';
import { datePickerWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  Button,
  DatePicker,
  IconButton,
  Input,
  Pressable,
  SegmentedControl,
  ShellGlyph,
} from '@raylinea/ui';
import { useState } from 'react';
import { pickSignedPaper } from '../../../lib/pick-file';
import { signLineSaid, tickOf } from '../approval-said';
import { drawnWaitOf, useDrawnSheets } from '../hooks/use-drawn-sheets';
import type { KnownFacts } from './approval-facts';
import { ApprovalFoot } from './StudioApprovalParts';
import { SignPapers } from './StudioSignPapers';
import { Working } from './StudioSteelTile';

type FormWords = StudioCanvasWords['approval']['form'];

function paperLine(paper: SignedPaper, words: FormWords): string {
  if (paper.refused !== null) {
    return paper.refused === 'too-large' ? words.paperTooLarge : words.paperNotTaken;
  }
  if (paper.uploading) return words.addingPaper;
  if (paper.uploadFailed) return words.paperNotAdded;
  return paper.fileId === null ? words.paperKinds : words.paperAdded;
}

/** The paper an engineer from outside signed: a PDF, or a photo of it. */
function PaperField({ paper, words }: { paper: SignedPaper; words: FormWords }) {
  const wrong = paper.refused !== null || paper.uploadFailed;
  return (
    <div className="hg-approval-file">
      <Pressable
        className="hg-approval-row"
        disabled={paper.uploading}
        onPress={() => pickSignedPaper(paper)}
      >
        <ShellGlyph
          name={paper.fileId === null ? 'document' : 'circle-check'}
          size="md"
          tone="secondary"
        />
        <span className="hg-approval-said">
          <b>{paper.picked ?? words.addPaper}</b>
          <small role="status" data-tone={wrong ? 'danger' : undefined}>
            {paperLine(paper, words)}
          </small>
        </span>
        {paper.uploading ? <Working now /> : null}
      </Pressable>
      {paper.picked === null ? null : (
        <IconButton label={words.dropPaper} variant="ghost" onClick={paper.drop}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      )}
    </div>
  );
}

const orNull = (typed: string): string | null => (typed.trim() === '' ? null : typed.trim());

/** What this person wrote of themself on a sign of the design before. */
function wroteBefore({ known: { signs }, shown: { me } }: KnownFacts) {
  return Object.values(signs)
    .flatMap(({ line }) => (line?.by.userId === me.userId ? [line.signer] : []))
    .find((signer) => signer !== null && !signer.outside);
}

/** The sign itself: who checked the design, and the day; the app never signs for a person. */
export function ApprovalSign({ facts }: { facts: KnownFacts }) {
  const t = useTranslate();
  const { shown, result, said } = facts;
  const { kind, lists, me, today, sending } = shown;
  const { signing } = result.drawings;
  const drawn = useDrawnSheets(signing);
  const { words } = said;
  const { approval } = words;
  const wait = drawnWaitOf(signing?.coming ?? true, drawn, words.drawings);
  const { form } = approval;
  const [before] = useState(() => wroteBefore(facts));
  const [outside, setOutside] = useState(false);
  const [name, setName] = useState(me.name);
  const [qualification, setQualification] = useState(before?.qualification ?? '');
  const [licence, setLicence] = useState(before?.licence ?? '');
  const [day, setDay] = useState(today);
  /** So many tries with no name: each one leads to its field. */
  const [refused, setRefused] = useState(0);
  const paper = useSignedPaper(shown.designId);
  const { lines, left, coming } = lists[kind];
  const missing = name.trim() === '';
  // A paper picked and not stored would be left out of the sign without a word.
  const waits = outside && paper.picked !== null && paper.fileId === null;
  // Nobody signs papers that they could not look at, or that lack what the signed ones will say.
  const whole = signing !== null && signing.placeAgain === null;
  const seen = whole && (drawn.sheets?.length ?? 0) > 0 && wait === null;
  const toWho = (who: string) => {
    const other = who === 'outside';
    setOutside(other);
    setName(other ? '' : me.name);
    setQualification(other ? '' : (before?.qualification ?? ''));
    setLicence(other ? '' : (before?.licence ?? ''));
    setRefused(0);
  };
  const send = () => {
    if (missing) {
      setRefused(refused + 1);
      return;
    }
    result.approval.moves.sign(
      {
        ...{ name: name.trim(), qualification: orNull(qualification), licence: orNull(licence) },
        ...{ day, outside, paperFileId: outside ? paper.fileId : null },
      },
      lines.slice(0, SIGN_TICKS_MAX).map((line) => tickOf(signLineSaid(line.said, said))),
    );
  };
  return (
    <>
      <div className="hg-side-body">
        <SegmentedControl
          fill
          label={form.who}
          value={outside ? 'outside' : 'me'}
          options={[
            { value: 'me', label: form.me },
            { value: 'outside', label: form.outside },
          ]}
          onChange={toWho}
        />
        <div className="hg-approval-pair">
          <Input
            label={form.name}
            value={name}
            onChange={setName}
            maxLength={SIGNER_TEXT_MAX}
            {...(refused > 0 && { focusRequest: refused })}
            {...(refused > 0 && missing ? { error: form.nameNeeded } : {})}
          />
          <Input
            label={form.qualification}
            value={qualification}
            onChange={setQualification}
            maxLength={SIGNER_TEXT_MAX}
          />
          <Input
            label={form.licence}
            value={licence}
            onChange={setLicence}
            maxLength={SIGNER_TEXT_MAX}
          />
          <DatePicker
            label={form.day}
            words={datePickerWords(t)}
            value={day}
            max={today}
            onChange={(to) => {
              if (typeof to === 'string') setDay(to);
            }}
          />
        </div>
        {signing === null ? null : (
          <SignPapers {...{ signing, drawn, wait, words }} moves={result.drawings.moves} />
        )}
        {outside ? <PaperField paper={paper} words={form} /> : null}
        <p className="hg-approval-statement">
          <ShellGlyph name="pencil" size="md" tone="current" />
          {approval.statement(kind)}
        </p>
      </div>
      <ApprovalFoot facts={facts} hint={left > 0 ? approval.left(left) : approval.later(kind)}>
        <Button
          variant="primary"
          size="md"
          loading={sending.kind === 'sending'}
          disabled={left > 0 || coming || waits || !seen}
          onClick={send}
        >
          {approval.sign(kind)}
        </Button>
      </ApprovalFoot>
    </>
  );
}
