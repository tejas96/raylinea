'use client';
import type { SteelViewMoves, SteelWalkView } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { SteelViewPill } from './StudioSteelViewPill';

/**
 * The walk under the panels: one line at the top says the free height to the
 * lowest steel, or what the subsidy asks, and how to walk; the foot holds *× Back* and, on a walk-under
 * row under that height, *Raise this row* by the gap — one Undo step, through the Panels step's own act.
 */
export function StudioSteelWalk({
  walk,
  moves,
  words,
  units,
  phone,
  editable,
  onBack,
  footRef,
}: {
  walk: SteelWalkView;
  moves: SteelViewMoves;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
  editable: boolean;
  onBack: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const own = words.steel.views.walk;
  const length = (metres: number | null) =>
    metres === null ? null : format.steelLength(metres, units);
  const said = own.said(length(walk.freeM), length(walk.askedM), phone);
  const raise = editable && walk.raiseM !== null ? walk.raiseM : null;
  return (
    <>
      <p className="hg-studio-glass hg-steel-walk-said" role="status">
        <ShellGlyph name="info" size="md" tone="current" />
        <span>{said}</span>
      </p>
      <SteelViewPill
        part="steel-walk"
        title={null}
        acts={
          raise === null ? null : (
            <Button variant="primary" size="md" onClick={moves.raise}>
              {own.raise(format.steelLength(raise, units))}
            </Button>
          )
        }
        {...{ words, onBack, footRef }}
      />
    </>
  );
}
