'use client';
import type { SteelScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph } from '@raylinea/ui';
import type { Ref } from 'react';

/**
 * What changed while the Structure step was away: one note names the rows, with
 * *Show*, which lights them, and ×. It has an act, so on a phone it takes the foot by itself and the bar
 * comes back after it; on a laptop it stands under the step's name.
 */

type AwayStep = Pick<SteelScreen, 'here' | 'foot' | 'follow' | 'footOpen'>;

/** On a phone the note holds the foot by itself while the step rests. */
export const awayAtFoot = (steel: AwayStep, phone: boolean): boolean =>
  phone && steel.here && steel.foot === null && steel.follow.note !== null;

function AwayNote({
  steel,
  words,
  phone,
  footRef,
}: {
  steel: AwayStep;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const { note, moves } = steel.follow;
  if (note === null) return null;
  const said = words.steel.follow;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-steel-away"
      data-at={phone ? 'foot' : 'top'}
      role="status"
    >
      <ShellGlyph name="info" size="md" tone="current" />
      <span className="hg-steel-away-said">{said.away(note, phone)}</span>
      <Button variant="ghost" size="sm" onClick={moves.show}>
        {said.show}
      </Button>
      <IconButton label={words.closeCard} variant="ghost" onClick={moves.seen}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </section>
  );
}

/** The note under the step's name, on a laptop. */
export function StudioSteelAwayLine({
  steel,
  words,
  phone,
}: {
  steel: AwayStep;
  words: StudioCanvasWords;
  phone: boolean;
}) {
  if (phone || !steel.here || steel.footOpen || steel.foot !== null) return null;
  return <AwayNote steel={steel} words={words} phone={false} footRef={null} />;
}

/** The note at a phone's foot. */
export function StudioSteelAwayFoot({
  steel,
  words,
  footRef,
}: {
  steel: AwayStep;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  return <AwayNote steel={steel} words={words} phone footRef={footRef} />;
}
