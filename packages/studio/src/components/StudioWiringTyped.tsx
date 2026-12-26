'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { NumberTyped } from '@raylinea/domain';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { StudioTypedBox } from './StudioTypedBox';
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
  why = null,
  precision,
  children,
  onSet,
}: {
  facts: WiringFacts;
  name: TranslatedText;
  /** The value as it reads now, in its unit; it moves with the slider. */
  shown: string;
  typed: NumberTyped;
  /** Why a number past its ends is refused, said after the ends. */
  why?: TranslatedText | null;
  /** Places after the point the box keeps: 0 for a count. */
  precision?: number;
  children: ReactNode;
  onSet: (value: number) => void;
}) {
  const { studio, words } = facts;
  const boxed = studio.numberEntry === 'box';
  // Each turn to typing gives the box the focus; one opened by a digit starts with that digit.
  const [started, setStarted] = useState<{ times: number; digit: string | null }>({
    times: 0,
    digit: null,
  });
  // Back on the slider the ask is over: the next box to open starts with no old digit.
  if (!boxed && started.times !== 0) setStarted({ times: 0, digit: null });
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
        <StudioTypedBox
          {...{ name, typed, why, precision, onSet }}
          marks={words.steel.marks}
          focus={started.times}
          start={started.digit}
          onClose={() => studio.moves.chooseNumberEntry('slider')}
        />
      ) : (
        children
      )}
    </fieldset>
  );
}
