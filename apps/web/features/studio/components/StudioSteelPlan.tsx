'use client';
import type { SteelPlanView, SteelViewMoves } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import type { Ref } from 'react';
import { SteelViewPill } from './StudioSteelViewPill';

/**
 * The leg plan's foot: which row the 3D looks straight down on and the corner its
 * tape starts from, the other rows one at a time, and *× Back*. Where no two walls meet near a row, it
 * asks for two taps on the roof instead: the tape's start, then its way. A roof whose steel has no legs is
 * named: it is not in this plan. Nothing is printed here.
 */
export function StudioSteelPlan({
  plan,
  moves,
  words,
  onBack,
  footRef,
}: {
  plan: SteelPlanView;
  moves: SteelViewMoves;
  words: StudioCanvasWords;
  onBack: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const own = words.steel.views.plan;
  const row = plan.row + 1;
  const title =
    plan.corner === null
      ? own.rowTaps(row, plan.tapped !== null)
      : own.row(row, plan.corner.letter);
  const many = plan.of > 1;
  const [roof, ...others] = plan.legless;
  const line =
    roof === undefined
      ? null
      : others.length > 0
        ? own.leglessMany(plan.legless.length)
        : own.legless(words.steel.roofs.roofName(roof));
  return (
    <SteelViewPill
      part="steel-plan"
      title={
        <span className="hg-steel-plan-title">
          <ShellGlyph name="dots-square" size="md" tone="current" />
          <span aria-live="polite">{title}</span>
        </span>
      }
      line={line}
      acts={
        many ? (
          <span className="hg-steel-plan-rows">
            <IconButton label={own.before} variant="ghost" onClick={() => moves.planStep(-1)}>
              <ShellGlyph name="chevron-left" size="md" />
            </IconButton>
            <IconButton label={own.next} variant="ghost" onClick={() => moves.planStep(1)}>
              <ShellGlyph name="chevron-right" size="md" />
            </IconButton>
          </span>
        ) : null
      }
      {...{ words, onBack, footRef }}
    />
  );
}
