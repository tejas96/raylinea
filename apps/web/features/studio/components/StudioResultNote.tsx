'use client';
import type { ResultNote, ResultScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useWiringFigures } from '../hooks/use-wiring-figures';

/** The step a note speaks of, as its glyph. */
const STEP_GLYPH: Readonly<Record<ResultNote['step'], ShellGlyphName>> = {
  panels: 'solar-panel',
  structure: 'hammer',
  wiring: 'cable',
};

/** Facts of the design: a step not done, a part left out, no meter. Anything else is wrong, and is put right. */
const FACTS: ReadonlySet<ResultNote['kind']> = new Set(['not_done', 'left', 'no_meter']);
const toneOf = ({ kind }: ResultNote) => (FACTS.has(kind) ? 'info' : 'warning');

interface NoteSaid {
  readonly titles: readonly string[];
  readonly lines: readonly string[];
}

/** The warnings of the site: one alone says why too; of several the titles are enough. */
function siteSaid(
  { faults }: Extract<ResultNote, { kind: 'site' }>,
  words: StudioCanvasWords,
  say: WiringFigures,
): NoteSaid {
  const each = faults.map((fault) => words.wiring.fault.said(fault, 1, say));
  const why = each.length === 1 ? each.flatMap(({ line }) => line ?? []) : [];
  return { titles: each.map(({ title }) => title), lines: why };
}

/** What a note says: its title, and the lines after it. A part left out has its lines alone. */
function saidOf(note: ResultNote, words: StudioCanvasWords, say: WiringFigures): NoteSaid {
  const { note: said } = words.result;
  switch (note.kind) {
    case 'unfit':
      return { titles: [said.unfit(note.count)], lines: [said.counted(note.count)] };
    case 'hold':
      return { titles: [said.hold(note.count)], lines: [] };
    case 'to_check':
      return { titles: [said.toCheck(note.count, note.step)], lines: [] };
    case 'faults':
      return { titles: [said.faults(note.count, note.step)], lines: [] };
    case 'failed':
      return { titles: [said.failed(note.step)], lines: [] };
    case 'no_meter':
      return { titles: [said.noMeter], lines: [] };
    case 'not_done':
      return {
        titles: [said.notDone(note.step, note.also)],
        lines: [said.missing(note.step)],
      };
    case 'free':
      return { titles: [words.wiring.bar.free(note.count)], lines: [] };
    case 'site':
      return siteSaid(note, words, say);
    case 'left':
      return { titles: [], lines: note.left.map(words.bom.left) };
  }
}

interface NoteFacts {
  readonly note: ResultNote;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
  readonly moves: Pick<ResultScreen['moves'], 'toStep'>;
}

/** The one line over the first screen: a press on it goes to the step it speaks of. */
export function ResultFirstNote({ note, words, units, moves }: NoteFacts) {
  const [title] = saidOf(note, words, useWiringFigures(units)).titles;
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
export function ResultBomNote({ note, words, units, moves }: NoteFacts) {
  const { titles, lines } = saidOf(note, words, useWiringFigures(units));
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
        <Button variant="primary" size="md" onClick={() => moves.toStep(note.step)}>
          {words.result.goTo(note.step)}
        </Button>
      )}
    </div>
  );
}
