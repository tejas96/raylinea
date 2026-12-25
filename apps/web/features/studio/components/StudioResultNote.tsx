'use client';
import type { ResultNote, ResultScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';

/** The step a note speaks of, as its glyph. */
const STEP_GLYPH: Readonly<Record<ResultNote['step'], ShellGlyphName>> = {
  panels: 'solar-panel',
  structure: 'hammer',
  wiring: 'cable',
};

/** Facts of the design: a step not done, a part left out, no meter. Anything else is wrong, and is put right. */
const FACTS: ReadonlySet<ResultNote['kind']> = new Set(['not_done', 'left', 'no_meter']);
const toneOf = ({ kind }: ResultNote) => (FACTS.has(kind) ? 'info' : 'warning');

/** What a note says: its title, and the lines after it. A part left out has its lines alone. */
function saidOf(note: ResultNote, words: StudioCanvasWords) {
  const { note: said } = words.result;
  switch (note.kind) {
    case 'unfit':
      return { title: said.unfit(note.count), lines: [said.counted(note.count)] };
    case 'hold':
      return { title: said.hold(note.count), lines: [] };
    case 'to_check':
      return { title: said.toCheck(note.count, note.step), lines: [] };
    case 'faults':
      return { title: said.faults(note.count, note.step), lines: [] };
    case 'failed':
      return { title: said.failed(note.step), lines: [] };
    case 'no_meter':
      return { title: said.noMeter, lines: [] };
    case 'not_done':
      return {
        title: said.notDone(note.step, note.also),
        lines: [said.missing(note.step)],
      };
    case 'free':
      return { title: words.wiring.bar.free(note.count), lines: [] };
    case 'left':
      return { title: null, lines: note.left.map(words.bom.left) };
  }
}

interface NoteFacts {
  readonly note: ResultNote;
  readonly words: StudioCanvasWords;
  readonly moves: Pick<ResultScreen['moves'], 'toStep'>;
}

/** The one line over the first screen: a press on it goes to the step it speaks of. */
export function ResultFirstNote({ note, words, moves }: NoteFacts) {
  const { title } = saidOf(note, words);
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
      <Pressable className="hg-result-note-go" onPress={() => moves.toStep(note.step)}>
        {said}
        <ShellGlyph name="chevron-right" size="sm" tone="current" />
      </Pressable>
    </span>
  );
}

/** A note over the BOM: what the list has not, why, and the button to where it is put right. */
export function ResultBomNote({ note, words, moves }: NoteFacts) {
  const { title, lines } = saidOf(note, words);
  return (
    <div className="hg-result-note" data-tone={toneOf(note)} role="status">
      <ShellGlyph name={STEP_GLYPH[note.step]} size="md" tone="current" />
      <span className="hg-result-note-said" data-lines={lines.length > 1}>
        {title === null ? null : <b>{title}</b>}{' '}
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
      {note.kind === 'failed' ? (
        <Button variant="primary" size="md" onClick={note.retry}>
          {words.tryAgain}
        </Button>
      ) : (
        <Button variant="primary" size="md" onClick={() => moves.toStep(note.step)}>
          {words.result.goTo(note.step)}
        </Button>
      )}
    </div>
  );
}
