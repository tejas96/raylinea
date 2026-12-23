'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { RoofNumberTyped } from '@raylinea/domain';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { IconButton, NumberField, ShellGlyph } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import type { WiringFacts } from './StudioWiringCard';
import { boxOnDigit } from './slider-digit';

/**
 * One number of the Wiring step (`E63`): its value large, its slider with − and + as `children`, and the small
 * keyboard that turns it into a box to type. A digit typed on the slider opens the box with it.
 */
export function WiringTyped({
  facts,
  name,
  shown,
  typed,
  children,
  onSet,
}: {
  facts: WiringFacts;
  name: TranslatedText;
  /** The value as it reads now, in its unit; it moves with the slider. */
  shown: string;
  typed: RoofNumberTyped;
  children: ReactNode;
  onSet: (value: number) => void;
}) {
  const t = useTranslate();
  const { studio, words } = facts;
  const boxed = studio.numberEntry === 'box';
  // Each turn to typing gives the box the focus; one opened by a digit starts with that digit.
  const [started, setStarted] = useState<{ times: number; digit: string | null }>({
    times: 0,
    digit: null,
  });
  const open = (digit: string | null) => {
    studio.moves.chooseNumberEntry('box');
    setStarted(({ times }) => ({ times: times + 1, digit }));
  };
  return (
    <fieldset className="hg-wiring-number" aria-label={name} onKeyDown={boxOnDigit(boxed, open)}>
      <div className="hg-wiring-number-head">
        <span className="hg-wiring-number-value">{shown}</span>
        <IconButton
          label={boxed ? words.slideIt(name) : words.typeIt(name)}
          variant="ghost"
          pressed={boxed}
          onClick={() => (boxed ? studio.moves.chooseNumberEntry('slider') : open(null))}
        >
          <ShellGlyph name="keyboard" size="md" />
        </IconButton>
      </div>
      {boxed ? (
        <NumberField
          label={name}
          labelSpokenOnly
          value={typed.value}
          min={typed.min}
          max={typed.max}
          step={typed.step}
          unit={typed.unit}
          density="functional"
          words={numberFieldWords(t)}
          {...(started.times === 0 ? {} : { focusRequest: started.times })}
          {...(started.digit === null ? {} : { startDraft: started.digit })}
          onCommit={(value) => onSet(typed.back(value))}
        />
      ) : (
        children
      )}
    </fieldset>
  );
}
