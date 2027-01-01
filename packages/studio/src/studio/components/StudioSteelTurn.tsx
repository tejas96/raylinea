'use client';
import type { SteelCardView, SteelMoves } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, useFormat } from '@raylinea/ui';

/**
 * Rail-less on upright panels: the panels now and, once the Panels step's own layout
 * has worked it out, the same rows turned — "now 56 panels, 32.8 kWp; turned 52 panels, 30.4 kWp" — before the
 * one yes turns them. A layout that could not be worked out says so, with *Try again*.
 */
export function StudioSteelTurn({
  card,
  moves,
  words,
}: {
  card: SteelCardView;
  moves: Pick<SteelMoves, 'turnAgain'>;
  words: StudioCanvasWords['steel'];
}) {
  const format = useFormat();
  const { turn } = card;
  if (turn === null) return null;
  // Sizes come shown as the Panels step shows them: one decimal, in the reader's format.
  const kwp = (value: number | null) => (value === null ? '' : format.withUnit(value, 'kWp'));
  const panels = words.roofs.linePanels;
  const { turned } = turn;
  const said =
    turned === null || turned === 'coming'
      ? null
      : turned === 'failed'
        ? false
        : { panels: panels(turned.panels), kwp: kwp(turned.kwp) };
  return (
    <p className="hg-steel-turn" aria-busy={said === null}>
      {words.rails.turn(panels(turn.panels), kwp(turn.kwp), said)}
      {said === false ? (
        <Button variant="ghost" size="sm" onClick={moves.turnAgain}>
          {words.retry}
        </Button>
      ) : null}
    </p>
  );
}
