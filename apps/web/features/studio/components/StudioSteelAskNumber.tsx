'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { MeasurementSystem } from '@raylinea/domain';
import { numberFieldWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  IconButton,
  NumberField,
  ShellGlyph,
  Slider,
  type SliderTick,
  useFormat,
} from '@raylinea/ui';
import { useState } from 'react';
import {
  keepFocusInBox,
  type Marks,
  SteelAskLengthBox,
  TypedDone,
  TypedRange,
} from './StudioSteelLengthBox';

/**
 * The box a question's number is typed in, with *Done* beside it while the phone's keyboard is up and
 * the range under it: a length in the design's units, else the whole figure and its unit (the slider
 * keeps − and +, so the box has room for every digit).
 */
function AskTyped({
  name,
  value,
  min,
  max,
  step,
  unit,
  length,
  precision,
  marks,
  figure,
  onSet,
  onClose,
}: {
  name: TranslatedText;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  length: MeasurementSystem | undefined;
  precision: number | undefined;
  marks: Marks;
  /** The figure as the box holds it, with its unit: the range is said in it. */
  figure: (value: number) => string;
  onSet: (value: number) => void;
  onClose: () => void;
}) {
  const t = useTranslate();
  if (length !== undefined) {
    return (
      <div>
        <SteelAskLengthBox
          {...{ name, min, max, marks, onSet, onClose }}
          metres={value}
          units={length}
        />
      </div>
    );
  }
  return (
    <div>
      <fieldset
        className="hg-steel-number-typed"
        onMouseDown={keepFocusInBox}
        onKeyDown={(event) => {
          // The box takes its typing back on Esc; then the slider, never the whole sheet.
          if (event.key !== 'Escape') return;
          event.preventDefault();
          onClose();
        }}
      >
        <NumberField
          label={name}
          labelSpokenOnly
          value={value}
          min={min}
          max={max}
          step={step}
          unit={unit}
          steppers={false}
          density="functional"
          words={numberFieldWords(t)}
          focusRequest={1}
          {...(precision === undefined ? {} : { precision })}
          onCommit={onSet}
        />
        <TypedDone
          label={marks.done}
          onDone={() => {
            // Leaving the box sets what was typed, as the field does on its own blur; then the slider.
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
            onClose();
          }}
        />
      </fieldset>
      <TypedRange range={[figure(min), figure(max)]} marks={marks} />
    </div>
  );
}

/**
 * One number a question of the steel asks (slider first): the slider with − and +,
 * and the small keyboard beside its value to type it instead. Each release, each Enter, is one Undo
 * step. A number in mm or m², as its name says; a length in the design's units, shown and typed alike;
 * the start a question stands on is ticked on the track.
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
        <AskTyped
          {...{ name, value, min, max, step, unit, length, precision, marks, figure, onSet }}
          onClose={() => setTyping(false)}
        />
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
          {...(ticks === undefined ? {} : { ticks })}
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
