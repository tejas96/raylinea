'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ObjectsPreview, SteadyStudio } from '@raylinea/data/react';
import { OBJECT_ROWS_GAP_MAX_M, OBJECT_ROWS_MAX } from '@raylinea/domain';
import { type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, IconButton, ShellGlyph, Slider, useFormat } from '@raylinea/ui';
import { lidarShown } from './StudioLidar';
import { StudioObjectBar } from './StudioObjectBar';

/**
 * The Objects step's foot: the picked thing's small bar, or the slim pill of the job
 * in hand — a kind to place, Mirror's tap, Best spot's glass copy, or Rows' numbers — each with its
 * one act and ×.
 */
export function objectsPillOf(studio: SteadyStudio, words: StudioCanvasWords) {
  const { objects } = studio;
  const editable = studio.editing.kind === 'editor';
  const { state, preview } = objects;
  if (editable) {
    if (preview.job === 'rows') return <RowsPill {...{ studio, preview, words }} />;
    if (preview.job !== null) return jobPill(objects.moves, preview, words);
  }
  // The picked thing's bar stands beside it (`objectBarBeside`); the foot keeps the kind waiting.
  if (state.job === null) return null;
  return (
    <StudioObjectBar
      objects={objects}
      units={studio.units}
      editable={editable}
      lidar={lidarShown(studio)}
      words={words}
    />
  );
}

/**
 * The picked thing's bar stands beside it on the map (owner 2026-12-05: its controls open next to
 * it): a thing picked with no job in hand and no Rows open. A note about the found thing picked —
 * checked one by one, a roof part, a bump a tap named — holds the foot with its own acts (frames
 * 3, 5 and 8): the thing's bar steps aside for it.
 */
export function objectBarBeside(studio: Pick<SteadyStudio, 'objects' | 'editing'>): boolean {
  const { objects } = studio;
  const { state } = objects;
  if (objects.picked === null || state.job !== null) return false;
  if (studio.editing.kind === 'editor' && state.panel === 'rows') return false;
  return objects.note === null || !NOTES_ON_THE_PICKED.has(objects.note.kind);
}

/** The notes that speak about the found thing picked, and carry its acts. */
const NOTES_ON_THE_PICKED: ReadonlySet<string> = new Set(['checking', 'roof_part', 'bump']);

type PreviewOf<Job> = Extract<ObjectsPreview, { readonly job: Job }>;

/** What Mirror asks for, or why it refused the tap, in the line that asked for it; why Best spot moves nothing. */
function jobLine(preview: PreviewOf<'mirror' | 'best'>, words: StudioCanvasWords) {
  if (preview.job === 'best') return words.objectsBestNone(preview.note ?? 'here');
  return preview.note === null ? words.objectsMirrorTap : words.objectsMirrorRefused(preview.note);
}

/** Mirror's and Best spot's slim pill: what to tap, or Place / Move it here, and ×. */
function jobPill(
  moves: SteadyStudio['objects']['moves'],
  preview: PreviewOf<'mirror' | 'best'>,
  words: StudioCanvasWords,
) {
  return (
    <span className="hg-studio-object-bar">
      {preview.canPlace ? (
        <Button variant="primary" size="sm" onClick={moves.placePreview}>
          {preview.job === 'mirror' ? words.objectsPlace : words.objectsMoveHere}
        </Button>
      ) : (
        <span className="hg-studio-object-bar-name" role="status">
          {jobLine(preview, words)}
        </span>
      )}
      <IconButton label={words.objectClose} onClick={moves.stop}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </span>
  );
}

/** Rows (frame 12): how many across and down, and the gap; the copies show as glass meanwhile. */
function RowsPill({
  studio,
  preview,
  words,
}: {
  studio: SteadyStudio;
  preview: PreviewOf<'rows'>;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const t = useTranslate();
  const { rows, moves } = studio.objects;
  const { decrease: less, increase: more } = sliderWords(t);
  const count = (label: TranslatedText, value: number, set: (value: number) => void) => (
    <span className="hg-studio-object-count">
      <span className="hg-studio-object-bar-name">{label}</span>
      <IconButton label={less(label)} disabled={value <= 1} onClick={() => set(value - 1)}>
        <ShellGlyph name="minus" size="md" />
      </IconButton>
      <span className="hg-studio-object-count-value">{format.number(value)}</span>
      <IconButton
        label={more(label)}
        disabled={value >= OBJECT_ROWS_MAX}
        onClick={() => set(value + 1)}
      >
        <ShellGlyph name="plus" size="md" />
      </IconButton>
    </span>
  );
  // What Place adds: the glass copies, never a spot a thing of its kind already holds.
  const copies = preview.things.length;
  const { note } = preview;
  const line =
    note === null ? null : words.objectRowsNote(note.kind, 'count' in note ? note.count : 0);
  return (
    <span className="hg-studio-object-bar" data-rows>
      {count(words.objectRowsAcross, rows.across, (across) => moves.setRows({ ...rows, across }))}
      {count(words.objectRowsDown, rows.down, (down) => moves.setRows({ ...rows, down }))}
      <span className="hg-studio-object-gap">
        <Slider
          value={rows.gapM}
          min={0}
          max={OBJECT_ROWS_GAP_MAX_M}
          step={0.1}
          label={words.objectRowsGap}
          format={(value) => format.roofHeight(value, studio.units)}
          words={sliderWords(t)}
          onInput={(gapM) => moves.setRows({ ...rows, gapM })}
        />
      </span>
      {line === null ? null : (
        <span className="hg-studio-object-rows-note" role="status">
          {line}
        </span>
      )}
      <Button variant="primary" size="sm" disabled={!preview.canPlace} onClick={moves.placeRows}>
        {words.objectRowsPlace(copies)}
      </Button>
      <IconButton label={words.objectClose} onClick={moves.closePanel}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </span>
  );
}
