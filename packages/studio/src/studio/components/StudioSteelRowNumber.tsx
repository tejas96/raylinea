'use client';
import { type StudioScreen, steelLengthTypingOf } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { Ref } from 'react';
import { StudioSteelNumber } from './StudioSteelNumber';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';

type NumberStudio = Pick<StudioScreen, 'steel' | 'units' | 'moves' | 'canUndo' | 'editing'>;

/**
 * A row's own number, opened by a tap on its mark: its legs apart at most, or
 * how far its panels pass the last leg. A sheet that changes the steel has no ×: each change stands at
 * once, *Undo* takes it back, *Done* closes. With the phone's keyboard up it shrinks to the box alone.
 */
export function StudioSteelRowNumber({
  studio,
  words,
  footRef,
}: {
  studio: NumberStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const { number, moves } = studio.steel;
  if (number === null) return null;
  const { marks } = words.steel;
  const name = marks.number(number.number);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-number"
      aria-label={name}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{marks.panels(number.panels)}</span>
          </span>
        </div>
        <StudioSteelNumber
          name={name}
          length={number}
          units={studio.units}
          typing={steelLengthTypingOf(studio.units)}
          words={{ slideIt: words.slideIt, typeIt: words.typeIt, marks }}
          onSet={moves.setNumber}
          onAuto={() => moves.setNumber(null)}
        />
        <StudioSteelPartFoot
          canUndo={studio.canUndo}
          words={words}
          onUndo={studio.moves.undo}
          onDone={moves.close}
        />
      </div>
    </section>
  );
}
