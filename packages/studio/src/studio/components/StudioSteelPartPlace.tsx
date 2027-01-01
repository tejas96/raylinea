'use client';
import type { SteadyStudio, SteelBayAsk } from '@raylinea/data/react';
import type { LegOutSaid, MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';
import { useLegHeld } from '../hooks/steel-leg-held';

type PlaceStudio = Pick<SteadyStudio, 'steel' | 'canUndo' | 'moves' | 'units'>;

/**
 * Legs to place: one line at the foot while a faint copy follows the finger
 * along a row and snaps to a free place, never on a drain or a tank. One tap drops it; *Undo* takes it
 * back; × stops placing.
 */
export function StudioSteelPartPlace({
  studio,
  words,
  footRef,
}: {
  studio: PlaceStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const { ghost } = useLegHeld();
  const { placing } = studio.steel.legs;
  if (placing === null) return null;
  const { place, apart, between } = words.steel.hand;
  const length = (metres: number) => format.steelLength(metres, studio.units);
  // The copy's distances to the lines either side, as it moves (`M25`).
  const near = (() => {
    if (ghost === null) return null;
    const { prevM, nextM } = ghost;
    if (prevM !== null && nextM !== null) return apart(length(prevM), length(nextM));
    const one = prevM ?? nextM;
    return one === null ? null : between(length(one));
  })();
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-pill hg-steel-said"
      data-part="steel-place"
      aria-live="polite"
    >
      <ShellGlyph name={placing.copy ? 'copy' : 'post-plus'} size="md" tone="current" />
      <span className="hg-steel-picked-said hg-steel-said-line">
        <b>{placing.copy ? place.copy : place.add}</b>
        {near === null ? null : <small>{near}</small>}
      </span>
      <span className="hg-steel-said-acts">
        <IconButton
          label={words.undo}
          variant="ghost"
          disabled={!studio.canUndo}
          onClick={studio.moves.undo}
        >
          <ShellGlyph name="undo" size="md" />
        </IconButton>
        <IconButton label={words.closeCard} variant="ghost" onClick={studio.steel.moves.close}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </span>
    </section>
  );
}

/** A card with what the step says of a leg and its acts: one of them closes it, so it has no ×. */
function OutCard({
  title,
  line,
  acts,
  footRef,
}: {
  title: string;
  line: string;
  acts: ReactNode;
  footRef: Ref<HTMLElement> | null;
}) {
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="steel-leg-out"
      data-wide="true"
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            <span className="hg-panels-line">{line}</span>
          </span>
        </div>
        <div className="hg-panels-foot">
          <span className="hg-panels-acts">{acts}</span>
        </div>
      </div>
    </section>
  );
}

/** A leg that may not be taken out: why it stays, and *Done*. */
export function StudioSteelPartOut({
  said,
  studio,
  words,
  footRef,
}: {
  said: LegOutSaid;
  studio: PlaceStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const { out } = words.steel.hand;
  return (
    <OutCard
      title={out.stays}
      line={out.why(said.why)}
      footRef={footRef}
      acts={
        <Button variant="primary" size="md" onClick={studio.steel.moves.close}>
          {words.steel.done}
        </Button>
      }
    />
  );
}

/**
 * A leg taken out that left a bay past the rule: the bay and the rule-book line it
 * passes, with *Leave it so* and a blue *Put the legs back*. The change waits unsaved for the answer;
 * Undo puts the question away and Redo asks it again.
 */
export function StudioSteelBayAsk({
  ask,
  units,
  words,
  footRef,
}: {
  ask: SteelBayAsk;
  units: MeasurementSystem;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const { out } = words.steel.hand;
  const length = (metres: number) => format.steelLength(metres, units);
  const { rule } = ask;
  return (
    <OutCard
      title={out.title(length(ask.bayM))}
      line={rule.rule === 'sag_rod' ? out.sagRod(length(rule.ruleM)) : out.span(length(rule.ruleM))}
      footRef={footRef}
      acts={
        <>
          <Button variant="ghost" size="md" onClick={ask.leave}>
            {out.leave}
          </Button>
          <Button variant="primary" size="md" onClick={ask.back}>
            {out.back}
          </Button>
        </>
      }
    />
  );
}
