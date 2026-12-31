'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { FIGURE_SLOT } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';

interface MeasureFacts {
  readonly studio: Pick<StudioScreen, 'measure' | 'units'>;
  readonly words: StudioCanvasWords;
}

/**
 * Measure's slim pill at the foot (owner 2026-12-11, board B): ×, the one reading — a path's
 * length, a closed shape's area with its perimeter, or a height with its flat run — and Undo and
 * Clear. On a phone it holds the foot alone; on a wide screen the tools stay beside it.
 */
export function StudioMeasurePill({
  studio,
  words,
  footRef,
}: Omit<MeasureFacts, 'studio'> & {
  /** The whole studio: the figures move with a drag (`MeasureDrawn`). */
  readonly studio: Pick<StudioScreen, 'measure' | 'measureDrawn' | 'units'>;
  readonly footRef: Ref<HTMLDivElement> | null;
}) {
  const format = useFormat();
  const { measure, units } = studio;
  if (!measure.on) return null;
  const { count, moves } = measure;
  const { figures } = studio.measureDrawn;
  const length = (m: number) => format.roofLength(m, units, false);
  const reading =
    figures.rise !== null
      ? {
          line: words.measureHeight,
          figure: length(figures.rise.riseM),
          more: words.measureFlat(length(figures.rise.flatM)),
        }
      : figures.areaM2 !== null && figures.perimeterM !== null
        ? {
            line: words.measureArea,
            figure: format.area(figures.areaM2, units),
            more: words.measureAround(length(figures.perimeterM)),
          }
        : count >= 2
          ? { line: words.measureLength, figure: length(figures.lengthM), more: null }
          : null;
  const [before = '', after = ''] = reading === null ? [] : reading.line.split(FIGURE_SLOT);
  return (
    <div ref={footRef} className="hg-studio-glass hg-studio-bar hg-measure-pill" data-kind="pill">
      <span className="hg-studio-bar-acts">
        <IconButton label={words.measureClose} onClick={moves.stop}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
        <span className="hg-measure-read" aria-live="polite">
          {reading === null ? null : (
            <>
              <span className="hg-measure-word">
                {before}
                <span className="hg-measure-figure-main">{reading.figure}</span>
                {after}
              </span>
              {reading.more === null ? null : (
                <span className="hg-measure-more">{reading.more}</span>
              )}
            </>
          )}
        </span>
        <IconButton label={words.measureUndo} onClick={moves.undo} disabled={count === 0}>
          <ShellGlyph name="undo" size="md" />
        </IconButton>
        <IconButton label={words.measureClear} onClick={moves.clear} disabled={count === 0}>
          <ShellGlyph name="trash" size="md" />
        </IconButton>
      </span>
    </div>
  );
}

/** What to tap next, said once under the head, where the pencil's hint is. */
export function MeasureHint({ studio, words }: MeasureFacts) {
  return studio.measure.on ? (
    <p className="hg-studio-glass hg-studio-hint" role="status">
      {words.measureHint(studio.measure.hint)}
    </p>
  ) : null;
}
