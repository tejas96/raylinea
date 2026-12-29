'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { PaperAsk, PaperOut } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import { useEffect, useRef, useState } from 'react';
import { sharesFiles } from '../../../lib/share-file';
import { inPhoneWebView } from '../../../lib/web-view-host';
import { useFilesLeave } from '../hooks/use-phone-files';
import { Working } from './StudioSteelTile';

/** Where the last press stands. Empty it still stands there: a screen reader says what comes into a place it knows. */
export function PaperSaid<Ask extends Pick<PaperAsk, 'use'>>({
  out,
  rest = null,
  words,
  onAgain,
}: {
  out: PaperOut<Ask>;
  /** What there is to say, and to try again, while no press is out. */
  rest?: { readonly words: TranslatedText; readonly onAgain: (() => void) | null } | null;
  words: StudioCanvasWords;
  onAgain: (ask: Ask) => void;
}) {
  const { papers } = words.bom;
  const place = useRef<HTMLParagraphElement>(null);
  const [stands, setStands] = useState(false);
  useEffect(() => setStands(true), []);
  /** The button goes with its press: the focus stays here, and not on the page under it. */
  const tryAgain = (again: () => void) => (
    <Button
      variant="ghost"
      size="md"
      onClick={() => {
        place.current?.focus();
        again();
      }}
    >
      {words.tryAgain}
    </Button>
  );
  return (
    <p ref={place} className="hg-paper-said" role="status" tabIndex={-1}>
      {out.kind === 'idle' && rest !== null && stands ? (
        <>
          {rest.words}
          {rest.onAgain === null ? null : tryAgain(rest.onAgain)}
        </>
      ) : null}
      {out.kind === 'making' ? (
        <>
          <Working now />
          {papers.making(out.ask.use)}
        </>
      ) : null}
      {out.kind === 'made' ? papers.ready : null}
      {out.kind === 'failed' ? (
        <>
          {papers.trouble(out.why, out.ask.use)}
          {tryAgain(() => onAgain(out.ask))}
        </>
      ) : null}
    </p>
  );
}

/** *Save PDF* and *Send* of a paper. */
export function PaperFileActs({
  out,
  off = null,
  words,
  onTake,
}: {
  /** Where the last press for this paper stands: a press while one is out does nothing. */
  out: PaperOut<Pick<PaperAsk, 'use'>>;
  /** Why its file cannot be asked for now; `null`: it can. */
  off?: TranslatedText | null;
  words: StudioCanvasWords;
  onTake: (use: 'save' | 'send') => void;
}) {
  const leaves = useFilesLeave();
  const said = words.bom.papers;
  if (!leaves) return <p>{said.onComputer}</p>;
  const going = out.kind === 'making' ? out.ask.use : null;
  const actOf = (use: 'save' | 'send') => ({
    size: 'md' as const,
    loading: going === use,
    disabled: off !== null || (going !== null && going !== use),
    disabledReason: off ?? undefined,
    onClick: () => onTake(use),
  });
  const sends = inPhoneWebView() || sharesFiles('application/pdf');
  return (
    <>
      <Button
        variant={sends ? 'secondary' : 'primary'}
        icon={<ShellGlyph name="download" size="md" />}
        {...actOf('save')}
      >
        {said.save}
      </Button>
      {sends ? (
        <Button variant="primary" icon={<ShellGlyph name="send" size="md" />} {...actOf('send')}>
          {said.send}
        </Button>
      ) : null}
    </>
  );
}
