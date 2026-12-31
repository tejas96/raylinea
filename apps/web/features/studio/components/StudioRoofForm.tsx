'use client';
import type { RoofPaper } from '@raylinea/contracts';
import {
  type RoofHouse,
  type RoofPaperAsk,
  type RoofPaperWritten,
  type SignedPaper,
  useSignedPaper,
  useStableMoves,
} from '@raylinea/data/react';
import { PAPER_TEXT_MAX, SIGNER_TEXT_MAX } from '@raylinea/domain';
import { Input, Pressable, Textarea } from '@raylinea/ui';
import { useState } from 'react';
import { orNull, wroteBefore } from '../approval-said';
import type { KnownFacts } from './approval-facts';
import { ApprovalHead, ApprovalNote } from './StudioApprovalParts';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';
import { roofTakeOf, signedWordOf } from './StudioRoofPaper';
import { SignedPaperField } from './StudioSignedPaperField';
import { Working } from './StudioSteelTile';

/** What the design says of the building: nobody types it here. */
function HouseFactsList({ house: { said }, facts }: { house: RoofHouse; facts: KnownFacts }) {
  const { roofPapers } = facts.result;
  const { words } = facts.said;
  const { roof } = words.approval;
  return (
    <section className="hg-roof-facts" aria-label={roof.filled}>
      <h3>{roof.filled}</h3>
      <dl>
        <div>
          <dt>{roof.house}</dt>
          <dd>{roofPapers.shown?.place}</dd>
        </div>
      </dl>
      {said.groups.map(({ title, facts: rows }) => (
        <div key={title}>
          {title === null ? null : <h4>{title}</h4>}
          <dl>
            {rows.map(({ name, says, warns }) => (
              <div key={name} data-tone={warns ? 'warning' : undefined}>
                <dt>{name}</dt>
                <dd>{says}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      {roofPapers.shown?.coming ? (
        <p className="hg-approval-wait" role="status">
          <Working now />
          {words.drawings.coming}
        </p>
      ) : null}
      <p>{said.notes.join(' ')}</p>
    </section>
  );
}

/** What a person writes in the form; the app writes none of it for them, and offers none. */
type Fields = Readonly<Record<'words' | 'name' | 'licence' | 'qualification', string>>;

const NOTHING_SAID = { name: null, licence: null, qualification: null } as const;

const writtenOf = (
  { words, name, licence, qualification }: Fields,
  signedFileId: string | null,
): RoofPaperWritten => ({
  words: orNull(words),
  signer: { name: orNull(name), qualification: orNull(qualification), licence: orNull(licence) },
  signedFileId,
});

/** Who says it: the last certificate's engineer, then who signed the steel, then what this person wrote before. */
function signerOf(last: RoofPaper | null, { known, shown }: KnownFacts) {
  return (
    last?.signer ??
    known.signs.steel.line?.signer ??
    wroteBefore(known.signs, shown.me) ?? { ...NOTHING_SAID, name: shown.me.name }
  );
}

/** The certificate that was signed by hand: said to be added once it is kept, and not before. */
function signedOf({
  picked,
  kept,
  making,
  keep,
}: {
  readonly picked: SignedPaper;
  /** The file of the certificate that stands. */
  readonly kept: string | null;
  readonly making: boolean;
  readonly keep: (signedFileId: string | null) => void;
}): SignedPaper {
  const isKept = kept !== null && (picked.picked === null || picked.fileId === kept);
  const isLoose = picked.fileId !== null && !isKept;
  return {
    ...picked,
    fileId: isKept ? kept : null,
    uploading: picked.uploading || (isLoose && making),
    uploadFailed: picked.uploadFailed || (isLoose && !making),
    retryUpload: () => (isLoose ? keep(picked.fileId) : picked.retryUpload()),
    drop: () => {
      picked.drop();
      if (isKept) keep(null);
    },
  };
}

/** The parts of the form that are of the roof as it stands now: one that changed begins them again. */
function FormOfNow({
  house,
  facts,
  stands,
  values,
  write,
  keep,
}: {
  house: RoofHouse;
  facts: KnownFacts;
  /** What was said of the roof as it stands now; `null`: nothing yet. */
  stands: RoofPaper | null;
  values: Fields;
  write: (typed: Partial<Fields>) => void;
  keep: (mark: string, signedFileId: string | null) => void;
}) {
  const { shown, result, said } = facts;
  const { roof, form } = said.words.approval;
  const { out, moves } = result.roofPapers;
  const { mark } = house.said;
  const kept = stands?.signedFileId ?? null;
  const making = out.kind === 'making';
  const keepNow = (signedFileId: string | null) => keep(mark, signedFileId);
  const picked = useSignedPaper(shown.designId, keepNow);
  const signed = signedOf({ picked, kept, making, keep: keepNow });
  const signedFileId = picked.fileId ?? kept;
  const held = signedFileId !== null || making;
  const take = roofTakeOf(facts);
  const press = (use: 'look' | 'save' | 'send') => {
    const of = { house, written: writtenOf(values, signedFileId) };
    take(use === 'look' ? { use, of, keep: false } : { use, of });
  };
  const again = (ask: RoofPaperAsk) => {
    if (ask.use !== 'look' || !ask.keep) press(ask.use);
    // What was signed of the roof as it was is not kept for it as it is.
    else if (ask.of.house.said.mark === mark) keepNow(ask.of.written.signedFileId);
    else moves.close();
  };
  const fieldOf = (name: keyof Fields) => ({
    label: name === 'words' ? roof.words : form[name],
    ...{ value: values[name], disabled: held },
    onChange: (typed: string) => write({ [name]: typed }),
  });
  const { newest } = house;
  return (
    <>
      <div className="hg-side-body">
        {house.changed && newest !== null ? (
          <ApprovalNote glyph="alert-triangle" tone="warning">
            {roof.changed(newest.issue.version)}{' '}
            <Pressable className="hg-studio-link" onPress={() => moves.see(newest)}>
              {roof.see}
            </Pressable>
          </ApprovalNote>
        ) : null}
        <HouseFactsList {...{ house, facts }} />
        <Textarea {...fieldOf('words')} placeholder={roof.hint} maxLength={PAPER_TEXT_MAX} />
        <div className="hg-approval-pair">
          <Input {...fieldOf('name')} maxLength={SIGNER_TEXT_MAX} />
          <Input {...fieldOf('licence')} maxLength={SIGNER_TEXT_MAX} />
          <Input {...fieldOf('qualification')} maxLength={SIGNER_TEXT_MAX} />
        </div>
        <SignedPaperField
          paper={signed}
          label={kept === null ? roof.addSigned : roof.signedOne}
          words={form}
          off={making}
        />
        {signedFileId === null ? null : <p>{roof.takeOut}</p>}
        <Pressable
          className="hg-studio-link"
          disabled={making || picked.uploading}
          onPress={() => press('look')}
        >
          {said.words.bom.papers.look}
        </Pressable>
      </div>
      <div className="hg-side-foot">
        <PaperSaid
          {...{ out, words: said.words }}
          rest={{ words: roof.never, onAgain: null }}
          onAgain={again}
        />
        {out.kind === 'failed' && out.why === 'newer' && newest !== null ? (
          <Pressable className="hg-studio-link" onPress={() => moves.see(newest)}>
            {roof.see}
          </Pressable>
        ) : null}
        <div className="hg-side-acts">
          <PaperFileActs
            {...{ out, words: said.words }}
            off={picked.uploading ? form.addingPaper : null}
            saveWord={signedWordOf({ signedFileId }, facts)}
            onTake={press}
          />
        </div>
      </div>
    </>
  );
}

/**
 * The form of a building's certificate: what the design says, and the engineer's own words. What stays empty is an
 * empty place on the paper. What a person typed stays when the design changes under it; what was said before, of the
 * roof as it was, does not.
 */
function Form({ house, facts }: { house: RoofHouse; facts: KnownFacts }) {
  const { roofPapers } = facts.result;
  const { mark } = house.said;
  const last = roofPapers.shown?.stands ?? null;
  const stands = last?.mark === mark ? last : null;
  const [typed, setTyped] = useState<Partial<Fields>>({});
  const [signer] = useState(() => signerOf(last, facts));
  const values: Fields = {
    words: stands?.words ?? '',
    name: signer.name ?? '',
    licence: signer.licence ?? '',
    qualification: signer.qualification ?? '',
    ...typed,
  };
  const { keep } = useStableMoves({
    // A signed certificate is kept as it comes, and as it is taken out: the form may be closed right after.
    keep: (of: string, signedFileId: string | null) => {
      if (of !== mark) return;
      const written = writtenOf(values, signedFileId);
      roofTakeOf(facts)({ use: 'look', keep: true, of: { house, written } });
    },
  });
  const write = (part: Partial<Fields>) => setTyped((was) => ({ ...was, ...part }));
  return <FormOfNow key={mark} {...{ house, facts, stands, values, write, keep }} />;
}

/** The page of a roof certificate, in the place of the list it was opened from. */
export function RoofForm({ facts, onBack }: { facts: KnownFacts; onBack: () => void }) {
  const { result, said, roofs } = facts;
  const { words } = said;
  const { roof, reading } = words.approval;
  const open = result.roofPapers.shown?.open ?? null;
  const house = roofs.houses?.find(({ roofIds }) => open !== null && roofIds.includes(open));
  if (house !== undefined) {
    return (
      <>
        <ApprovalHead {...{ facts, title: roof.titleOf(house.place), onBack }} />
        <Form key={house.roof} {...{ house, facts }} />
      </>
    );
  }
  const working = roofs.houses === null && !roofs.failed;
  return (
    <>
      <ApprovalHead {...{ facts, title: roof.title, onBack }} />
      <div className="hg-side-body">
        {working ? (
          <p className="hg-approval-wait" role="status">
            <Working now />
            {reading}
          </p>
        ) : (
          <p role="status">{roof.noDrawing}</p>
        )}
      </div>
    </>
  );
}
