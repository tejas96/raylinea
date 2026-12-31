'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ResultNote, ResultScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useWiringFigures } from '../hooks/use-wiring-figures';
import { resultNoteSaid } from '../result-note-said';

/** The step a note speaks of, as its glyph. */
const STEP_GLYPH: Readonly<Record<ResultNote['step'], ShellGlyphName>> = {
  panels: 'solar-panel',
  structure: 'hammer',
  wiring: 'cable',
};

/** Facts of the design: a step not done, a part left out, no meter. Anything else is wrong, and is put right. */
const FACTS: ReadonlySet<ResultNote['kind']> = new Set(['not_done', 'left', 'no_meter']);
const toneOf = ({ kind }: ResultNote) => (FACTS.has(kind) ? 'info' : 'warning');

interface NoteFacts {
  readonly note: ResultNote;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
  readonly moves: Pick<ResultScreen['moves'], 'toNote'>;
}

/** The one line over the first screen: a press on it goes to where it is put right. */
export function ResultFirstNote({ note, words, units, moves }: NoteFacts) {
  const [title] = resultNoteSaid(note, words, useWiringFigures(units)).titles;
  const said = (
    <>
      <ShellGlyph name={STEP_GLYPH[note.step]} size="md" tone="current" />
      <span className="hg-result-note-said">{title}</span>
    </>
  );
  const look = { className: 'hg-result-note', 'data-tone': toneOf(note) };
  if (note.kind === 'failed') {
    return (
      <span {...look} role="status">
        {said}
        <Button variant="ghost" size="md" onClick={note.retry}>
          {words.tryAgain}
        </Button>
      </span>
    );
  }
  return (
    <span {...look}>
      <Pressable className="hg-result-note-go" onPress={() => moves.toNote(note)}>
        {said}
        <ShellGlyph name="chevron-right" size="sm" tone="current" />
      </Pressable>
    </span>
  );
}

/** What of the design could not be read, in one line over what is made of it. */
export function ResultUnreadNote({
  said,
  again,
  onAgain,
}: {
  said: TranslatedText;
  /** `null`: nothing to press. */
  again: TranslatedText | null;
  onAgain: () => void;
}) {
  return (
    <span className="hg-result-note" data-tone="warning" role="status">
      <ShellGlyph name="alert-triangle" size="md" tone="current" />
      <span className="hg-result-note-said">{said}</span>
      {again === null ? null : (
        <Button variant="ghost" size="md" onClick={onAgain}>
          {again}
        </Button>
      )}
    </span>
  );
}

/** A note over the BOM: what the list has not, why, and the button to where it is put right. */
export function ResultBomNote({ note, words, units, moves }: NoteFacts) {
  const { titles, lines } = resultNoteSaid(note, words, useWiringFigures(units));
  return (
    <div className="hg-result-note" data-tone={toneOf(note)} role="status">
      <ShellGlyph name={STEP_GLYPH[note.step]} size="md" tone="current" />
      <span className="hg-result-note-said" data-lines={titles.length > 1 || lines.length > 1}>
        {titles.map((title) => (
          <b key={title}>{title}</b>
        ))}{' '}
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
      {note.kind === 'failed' ? (
        <Button variant="primary" size="md" onClick={note.retry}>
          {words.tryAgain}
        </Button>
      ) : (
        <Button variant="primary" size="md" onClick={() => moves.toNote(note)}>
          {words.result.goTo(note.step)}
        </Button>
      )}
    </div>
  );
}
