'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { NumberEntry, NumberTyped } from '@raylinea/domain';
import { type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { IconButton, ShellGlyph, Slider } from '@raylinea/ui';
import { useState } from 'react';
import { StudioTypedBox } from './StudioTypedBox';
import { boxOnDigit } from './slider-digit';

/** How the person sets numbers in the studio, one pick for them all: on the slider, or typed. */
export interface NumberEntryPick {
  readonly entry: NumberEntry;
  readonly choose: (entry: NumberEntry) => void;
}

/**
 * One number of a card, in one row: its name, its value large, the slider first
 * with − and +, and the small switch that turns it into a box to type and back. A slide is held, and
 * kept once on release. A value past the slider's ends is typed: the slider would cut it to an end.
 */
export function StudioNumberLine({
  name,
  text,
  slide,
  typed,
  entry,
  words,
  onSlide,
  onKeep,
  onEnd,
  onSet,
}: {
  name: TranslatedText;
  text: (value: number) => string;
  slide: {
    readonly value: number;
    readonly min: number;
    readonly max: number;
    readonly step: number;
  };
  typed: NumberTyped;
  entry: NumberEntryPick;
  /** The switch's spoken name: to the slider, or to the box. */
  words: Pick<StudioCanvasWords, 'slideIt' | 'typeIt' | 'steel'>;
  onSlide: (value: number) => void;
  onKeep: () => void;
  /** The slide is over, kept or not. */
  onEnd?: () => void;
  onSet: (value: number) => void;
}) {
  const t = useTranslate();
  const outside = slide.value < slide.min || slide.value > slide.max;
  const typing = entry.entry === 'box' || outside;
  const [asked, setAsked] = useState<{ readonly times: number; readonly digit: string | null }>({
    times: 0,
    digit: null,
  });
  // Back on the slider the ask is over: the next box to open starts with no old digit and no focus of its own.
  if (!typing && asked.times !== 0) setAsked({ times: 0, digit: null });
  const type = (digit: string | null) => {
    // Turned to typing here, this box takes the focus: the others of the card only turn.
    setAsked(({ times }) => ({ times: times + 1, digit }));
    entry.choose('box');
  };
  return (
    <div className="hg-sheet-row" data-open="true">
      <div className="hg-sheet-row-head">
        <span className="hg-sheet-row-label">{name}</span>
        <span className="hg-sheet-row-value">
          <span className="hg-sheet-number-value">{text(slide.value)}</span>
          <IconButton
            label={typing ? words.slideIt(name) : words.typeIt(name)}
            variant="ghost"
            pressed={typing}
            disabled={outside}
            onClick={() => (typing ? entry.choose('slider') : type(null))}
          >
            <ShellGlyph name="keyboard" size="md" />
          </IconButton>
        </span>
      </div>
      <div className="hg-sheet-row-body">
        <fieldset
          className="hg-sheet-number"
          aria-label={name}
          onKeyDown={boxOnDigit(typing, (digit) => type(digit))}
        >
          {typing ? (
            <StudioTypedBox
              {...{ name, typed, onSet }}
              marks={words.steel.marks}
              focus={asked.times}
              start={asked.digit}
              onClose={outside ? null : () => entry.choose('slider')}
            />
          ) : (
            <Slider
              value={slide.value}
              min={slide.min}
              max={slide.max}
              step={slide.step}
              label={name}
              labelSpokenOnly
              format={text}
              words={sliderWords(t)}
              onInput={onSlide}
              onCommit={onKeep}
              onEnd={onEnd}
            />
          )}
        </fieldset>
      </div>
    </div>
  );
}
