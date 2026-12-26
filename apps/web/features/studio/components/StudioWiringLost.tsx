'use client';
import type { SteelStringsAsk } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import type { Ref } from 'react';
import { SteelAskCard } from './StudioSteelLost';
import { StringDot, WiringRow } from './StudioWiringParts';

/**
 * The question a change of the panels asks before it breaks strings a person made by hand (`E41`): in the
 * step where the change was made, at its foot, alone. The roof shows the strings as they stand, and in red
 * the panels that would go; nothing is saved until the answer.
 */
export function StudioWiringLost({
  ask,
  words,
  footRef,
}: {
  ask: SteelStringsAsk;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const said = words.wiring.lost;
  const { lost, legs, rows, leave, back } = ask;
  return (
    <SteelAskCard
      title={said.title(rows)}
      part="wiring-lost"
      said={
        <ul className="hg-wiring-list">
          {lost.map(({ string, nth, panels, now }) => (
            <WiringRow
              key={string}
              lead={<StringDot nth={nth} size="lg" />}
              title={said.byHand(nth)}
              line={said.line(panels, now)}
            />
          ))}
          {legs === null ? null : (
            <WiringRow
              lead={<ShellGlyph name="layers" size="md" tone="current" />}
              title={said.legs(legs.legLines)}
              line={said.legsGo}
            />
          )}
        </ul>
      }
      hint={said.undo}
      {...{ words, footRef }}
      onClose={back}
    >
      <Button variant="secondary" size="md" onClick={back}>
        {said.keep(rows)}
      </Button>
      <Button variant="primary" size="md" onClick={leave}>
        {said.goOn(rows)}
      </Button>
    </SteelAskCard>
  );
}
