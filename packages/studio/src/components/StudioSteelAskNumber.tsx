'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { MeasurementSystem, NumberTyped } from '@raylinea/domain';
import { sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { IconButton, ShellGlyph, Slider, type SliderTick, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { type Marks, TypedRange } from './StudioSteelLengthBox';
import { StudioTypedBox } from './StudioTypedBox';

/**
 * One number a question of the steel asks (slider first): the slider with − and +, and the small
 * keyboard beside its value to type it instead, with what may be typed said under the box. Each
 * release, each Enter, is one Undo step. A number in mm or m², as its name says; a length in the
 * design's units, shown and typed alike; the start a question stands on is ticked on the track.
 */
export function StudioSteelAskNumber({
  name,
  value,
  min,
  max,
  step,
  unit,
  length,
  digits,
  precision,
  mark,
  ticks,
  disabled = false,
  shownAs,
  typeIt,
  slideIt,
  marks,
  onLive,
  onSet,
}: {
  name: TranslatedText;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Shown after the figure, never translated: m, mm. */
  unit: string;
  /** A length in metres, shown and typed as the design shows lengths: metres, or feet and inches. */
  length?: MeasurementSystem;
  /** Places after the point the figure shows. */
  digits: number;
  /** Places after the point the box keeps: 0 for a count. */
  precision?: number;
  /** The start the steel stands on until a person sets it. */
  mark?: number;
  ticks?: readonly SliderTick[];
  disabled?: boolean;
  /** The figure in words of its own ("1 in 100"); else the figure and its unit. */
  shownAs?: (value: number) => string;
  typeIt: TranslatedText;
  slideIt: TranslatedText;
  /** The typed box's words: *Done* beside it while the phone's keyboard is up, and its range. */
  marks: Marks;
  /** The value as the slider moves, before it is let go; `null` once it is (the 3D follows it). */
  onLive?: (value: number | null) => void;
  onSet: (value: number) => void;
}) {
  const t = useTranslate();
  const format = useFormat();
  const [typing, setTyping] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const shown = held ?? value;
  const figure = (each: number) => `${each.toFixed(digits)} ${unit}`.trim();
  const text =
    shownAs ??
    (length === undefined ? figure : (metres: number) => format.steelLength(metres, length));
  const typed: NumberTyped =
    length === undefined
      ? { of: 'figure', ...{ value, min, max, step, unit }, back: (each) => each }
      : { of: 'length', metres: value, ...{ min, max }, units: length };
  return (
    <fieldset
      className="hg-steel-ask-number"
      aria-label={name}
      disabled={disabled}
      data-typing={typing}
    >
      <span className="hg-steel-ask-head">
        <span>{name}</span>
        <b>{text(shown)}</b>
        <IconButton
          label={typing ? slideIt : typeIt}
          variant="ghost"
          pressed={typing}
          onClick={() => setTyping((now) => !now)}
        >
          <ShellGlyph name="keyboard" size="md" />
        </IconButton>
      </span>
      {typing ? (
        // The slider keeps − and +, so the box has room for every digit.
        <div>
          <StudioTypedBox
            {...{ name, typed, marks, precision, onSet }}
            steppers={false}
            focus={1}
            onClose={() => setTyping(false)}
          />
          {typed.of === 'length' ? null : (
            <TypedRange range={[figure(min), figure(max)]} marks={marks} />
          )}
        </div>
      ) : (
        <Slider
          value={shown}
          min={min}
          max={max}
          step={step}
          label={name}
          labelSpokenOnly
          format={text}
          words={sliderWords(t)}
          disabled={disabled}
          {...(mark === undefined ? {} : { mark })}
          {...(ticks === undefined ? {} : { ticks, nudge: 'step' as const })}
          onInput={(each) => {
            setHeld(each);
            onLive?.(each);
          }}
          onCommit={onSet}
          onEnd={() => {
            setHeld(null);
            onLive?.(null);
          }}
        />
      )}
    </fieldset>
  );
}
