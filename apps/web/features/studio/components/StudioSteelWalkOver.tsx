'use client';
import type { SteelWalkAsk } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button } from '@raylinea/ui';
import type { Ref } from 'react';
import { SteelAskCard, SteelAskSaid } from './StudioSteelLost';

/**
 * A panel laid over a walkway asks first (`T-M05-005`), in the step where it was laid,
 * at its foot, alone: *Move the walkway* off the new glass, or *Keep the panel* and take out the
 * walkway's stretch under it; × puts the panels back. The change shows and is not saved before the
 * answer, and the two are one Undo. An answer that could not change the walkway keeps the question,
 * and says so.
 */
export function StudioSteelWalkOver({
  ask,
  words,
  footRef,
}: {
  ask: SteelWalkAsk;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const said = words.steel.ask.walk;
  return (
    <SteelAskCard
      title={said.title(ask.numbers)}
      part="steel-walk-over"
      said={
        <SteelAskSaid
          glyph="walkway"
          line={said.why}
          lines={[
            ...(ask.failed ? [said.failed] : []),
            ...(ask.stuck === 0 ? [] : [said.stuck(ask.stuck)]),
          ]}
        />
      }
      {...{ words, footRef }}
      onClose={ask.back}
    >
      <Button variant="ghost" size="md" onClick={() => ask.answer(false)}>
        {said.keep}
      </Button>
      <Button variant="primary" size="md" onClick={() => ask.answer(true)}>
        {said.move}
      </Button>
    </SteelAskCard>
  );
}
