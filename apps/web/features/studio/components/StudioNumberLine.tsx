'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { NumberEntry, RoofNumberTyped } from '@raylinea/domain';
import { numberFieldWords, type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { IconButton, NumberField, ShellGlyph, Slider } from '@raylinea/ui';
import { useState } from 'react';
import { boxOnDigit } from './slider-digit';

/** How the person sets numbers in the studio, one pick for them all: on the slider, or typed. */
export interface NumberEntryPick {
  readonly entry: NumberEntry;
  readonly choose: (entry: NumberEntry) => void;
}

/**
 * One number of a card, in one row: its name, its value large, the slider first
 * with − and +, and the small switch that turns it into a box to type and back. A slide is held, and
 * kept once on release.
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
  typed: RoofNumberTyped;
  entry: NumberEntryPick;
  /** The switch's spoken name: to the slider, or to the box. */
  words: Pick<StudioCanvasWords, 'slideIt' | 'typeIt'>;
  onSlide: (value: number) => void;
  onKeep: () => void;
  onSet: (value: number) => void;
}) {
  const t = useTranslate();
  const typing = entry.entry === 'box';
  const [asked, setAsked] = useState<{ readonly times: number; readonly digit: string | null }>({
    times: 0,
    digit: null,
  });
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
              {...(asked.times === 0 ? {} : { focusRequest: asked.times })}
              {...(asked.digit === null ? {} : { startDraft: asked.digit })}
              onCommit={(value) => onSet(typed.back(value))}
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
            />
          )}
        </fieldset>
      </div>
    </div>
  );
}
