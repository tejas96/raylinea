'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { StudioGapBox } from './StudioGapBox';

/** A thing's gap to a side, typed (frames 7 and 10): the thing moves until it is that. */
export function StudioObjectLength({
  studio,
  words,
}: {
  studio: SteadyStudio;
  words: StudioCanvasWords;
}) {
  const { state, moves } = studio.objects;
  const open = state.panel === 'length' ? state.length : null;
  if (open === null) return null;
  return (
    <StudioGapBox
      key={open.side}
      metres={open.metres}
      title={words.objectGapTitle}
      close={words.objectGapClose}
      studio={studio}
      words={words}
      onSet={moves.setLength}
      onClose={moves.closePanel}
    />
  );
}

/** How far the row in hand stands from what is beside it, typed. */
export function StudioRowDistance({
  studio,
  words,
}: {
  studio: SteadyStudio;
  words: StudioCanvasWords;
}) {
  const { row, rowMoves } = studio.panels;
  const open = row?.typing ?? null;
  if (open === null) return null;
  return (
    <StudioGapBox
      key={open.side}
      metres={open.metres}
      title={words.panel.rowDistanceTitle}
      close={words.panel.rowDistanceClose}
      studio={studio}
      words={words}
      onSet={(metres) => {
        // A row says itself what stops it, on its own card.
        rowMoves.setSide(metres);
        return null;
      }}
      onClose={() => rowMoves.openSide(null)}
    />
  );
}
