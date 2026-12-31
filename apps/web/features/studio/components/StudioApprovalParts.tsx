'use client';
import type { SignAsk, TranslatedText } from '@raylinea/contracts';
import type { SignShown, SignsUnread, SignTrouble } from '@raylinea/data/react';
import { DESIGN_SIGN_KINDS, type DesignSignKind } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { type ReactNode, useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { useFilesLeave } from '../hooks/use-phone-files';
import { useSignedPaperSave } from '../hooks/use-signed-paper-save';
import type { ApprovalFacts, KnownFacts } from './approval-facts';
import { ResultPageHead, ResultTabsHead } from './StudioResultTabs';
import { Working } from './StudioSteelTile';

export const SIGN_GLYPH: Readonly<Record<DesignSignKind, ShellGlyphName>> = {
  steel: 'hammer',
  electric: 'bolt',
};

/** The head of a page: the window's tabs, or on a page of its own its title and the way back; and ×. */
export function ApprovalHead({
  facts: { result, said },
  title = null,
  onBack = null,
}: {
  facts: ApprovalFacts;
  title?: string | null;
  onBack?: (() => void) | null;
}) {
  const { words } = said;
  if (title === null) {
    return <ResultTabsHead at="approval" title={words.approval.tab} {...{ words, result }} />;
  }
  const back = onBack && { label: words.approval.toList, go: onBack };
  return <ResultPageHead {...{ title, back, words }} onClose={result.moves.closeBom} />;
}

/** Something is still read, or could not be: a person never takes that for "not signed". */
export function SignsNotRead({
  unread,
  words,
  again,
}: {
  unread: SignsUnread | null;
  words: Pick<StudioCanvasWords['approval'], 'reading' | 'unread' | 'unreadOffline'>;
  again: TranslatedText;
}) {
  if (unread === null || unread === 'coming') {
    return (
      <p className="hg-approval-wait" role="status">
        <Working now />
        {words.reading}
      </p>
    );
  }
  return (
    <div className="hg-approval-empty" role="status">
      <p>{unread.offline ? words.unreadOffline : words.unread}</p>
      <Button variant="secondary" size="md" onClick={unread.retry}>
        {again}
      </Button>
    </div>
  );
}

/** The foot of a page: what went wrong or what the acts mean, and the acts. */
export function ApprovalFoot({
  facts: { shown, said },
  hint,
  children,
}: {
  facts: ApprovalFacts;
  hint: string | null;
  children?: ReactNode;
}) {
  const { sending } = shown;
  const trouble: SignTrouble | null = sending.kind === 'failed' ? sending.why : null;
  return (
    <div className="hg-side-foot">
      <p role="status" data-tone={trouble === null ? undefined : 'danger'}>
        {trouble === null ? hint : said.words.approval.trouble(trouble)}
      </p>
      {children === undefined ? null : <div className="hg-side-acts">{children}</div>}
    </div>
  );
}

/** Where a sign stands, in the few words of its card. */
function standOf(
  { state, empty }: SignShown,
  { left, coming }: { readonly left: number; readonly coming: boolean },
  { approval }: StudioCanvasWords,
): string {
  if (empty) return approval.nothing;
  if (state === 'approved') return approval.signed;
  if (state === 'outdated') return approval.old;
  if (left > 0) return approval.toCheck(left);
  return coming ? approval.notSigned : approval.ready;
}

/** Steel or electric: the sign in hand. */
export function SignPicks({ facts }: { facts: KnownFacts }) {
  const { shown, known, result, said } = facts;
  const { approval } = said.words;
  const row = useRef<HTMLDivElement>(null);
  const picks = DESIGN_SIGN_KINDS.map((kind) => () => result.approval.moves.pick(kind));
  const walk = radioWalk(row, picks);
  return (
    <div ref={row} className="hg-approval-picks" role="radiogroup" aria-label={approval.whichSign}>
      {DESIGN_SIGN_KINDS.map((kind, at) => (
        <Pressable
          key={kind}
          className="hg-approval-pick"
          accessibilityRole="radio"
          accessibilityState={{ checked: kind === shown.kind }}
          focusGroup={{ tabbable: kind === shown.kind, onKey: walk(at) }}
          onPress={() => result.approval.moves.pick(kind)}
        >
          <ShellGlyph name={SIGN_GLYPH[kind]} size="md" tone="current" />
          <span>
            <b>{approval.kind(kind)}</b>
            <small>{standOf(known.signs[kind], shown.lists[kind], said.words)}</small>
          </span>
        </Pressable>
      ))}
    </div>
  );
}

/** One line in a tone: blue tells, amber warns. */
export function ApprovalNote({
  glyph,
  tone,
  children,
}: {
  glyph: ShellGlyphName;
  tone: 'info' | 'warning' | 'danger';
  children: ReactNode;
}) {
  return (
    <div className="hg-result-note hg-approval-note" data-tone={tone}>
      <ShellGlyph name={glyph} size="md" tone="current" />
      <span className="hg-result-note-said">{children}</span>
    </div>
  );
}

/** The paper an engineer from outside signed; a press saves it. A phone app too old to save files has no link. */
function PaperLink({ fileId, words }: { fileId: string; words: StudioCanvasWords }) {
  const { save, failed } = useSignedPaperSave(fileId);
  const { approval } = words;
  if (!useFilesLeave()) return null;
  return (
    <span className="hg-approval-paper">
      <Pressable className="hg-studio-link" onPress={save}>
        {approval.seePaper}
      </Pressable>
      <span role="alert">{failed ? approval.paperNotOpened : null}</span>
    </span>
  );
}

/** A sign that counts: whose it is, what they wrote of themself, and for which version. */
export function SignedCard({
  sign: { kind, line },
  facts: { shown, result, said },
}: {
  sign: SignShown;
  facts: ApprovalFacts;
}) {
  const { words, format } = said;
  const { approval } = words;
  const signer = line?.signer ?? null;
  if (line === null || signer === null) return null;
  const { name, qualification, licence, day, outside } = signer;
  const more = approval.signer(qualification, licence);
  return (
    <section className="hg-approval-card" aria-label={approval.kind(kind)}>
      <span className="hg-approval-card-head">
        <ShellGlyph name={SIGN_GLYPH[kind]} size="md" tone="current" />
        <b>{approval.kind(kind)}</b>
        <span data-tone="success">
          <ShellGlyph name="check" size="sm" tone="current" />
          {approval.signed}
        </span>
      </span>
      <span className="hg-approval-name">{name}</span>
      {more === null ? null : <small>{more}</small>}
      <small>{approval.on(format.date(day), line.version)}</small>
      {outside ? <small>{approval.enteredBy(line.by.name)}</small> : null}
      {line.papers === undefined ? null : (
        <ul className="hg-approval-codes" aria-label={approval.covers}>
          {line.papers.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
      )}
      <span className="hg-approval-card-acts">
        {line.paperFileId === null ? null : <PaperLink fileId={line.paperFileId} words={words} />}
        {shown.maySign ? (
          <Button
            variant="ghost"
            size="md"
            disabled={shown.sending.kind === 'sending'}
            onClick={() => result.approval.moves.takeBack(kind)}
          >
            {approval.takeBack}
          </Button>
        ) : null}
      </span>
    </section>
  );
}

/** A sign for an older version: what is not as it was, and that the older version still has its sign. */
export function OldSign({
  sign: { kind, line, changes, comesBack },
  facts,
}: {
  sign: SignShown;
  facts: ApprovalFacts;
}) {
  const { shown, said } = facts;
  const { approval } = said.words;
  if (line === null) return null;
  const count = changes.reduce((sum, change) => sum + change.count, 0);
  return (
    <>
      <ApprovalNote glyph="alert-triangle" tone="warning">
        {approval.line.old(kind, line.version, count)}
      </ApprovalNote>
      <ul className="hg-approval-changes">
        {changes.map(({ part, how, count: many }) => (
          <li key={`${part}|${how}`}>
            <b>{approval.part(part)}</b>
            <span>{approval.how(part, how, many)}</span>
          </li>
        ))}
      </ul>
      {shown.mayEdit && comesBack ? <p>{approval.backToWhy(line.version)}</p> : null}
    </>
  );
}

/** What a person wrote to the reader: an engineer who sent it back, or the one who asks for a sign. */
export function WrittenNote({
  of,
  facts,
}: {
  of: Pick<SignAsk, 'note' | 'by' | 'at'> | null;
  facts: ApprovalFacts;
}) {
  const { words, format } = facts.said;
  if (of === null || of.note === null) return null;
  return (
    <figure className="hg-approval-word">
      <p>{words.approval.inMarks(of.note)}</p>
      <figcaption>{words.approval.by(of.by.name, format.date(of.at))}</figcaption>
    </figure>
  );
}
