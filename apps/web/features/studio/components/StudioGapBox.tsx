'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  enterSetsLength,
  type GapStop,
  objectGapSlide,
  objectGapTyped,
  type SteadyStudio,
  steelLengthTypingOf,
} from '@raylinea/data/react';
import { type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, IconButton, ShellGlyph, Slider, useDesktopShell, useFormat } from '@raylinea/ui';
import { type KeyboardEvent, useState } from 'react';
import { keyFieldOf } from '../hooks/key-field';
import { LengthBox, useLengthDraft } from './StudioSteelLengthBox';
import { boxOnDigit } from './slider-digit';

/**
 * The studio's box that types how far something stands from a side (frames 7 and 10, S25), opened by a
 * tap on its length: its head with the value, the small switch to a box to type and ×, the slider first
 * with − and +, then Set. Set or Enter moves it until its gap is that length, one Undo step; × or Esc
 * keeps the old gap. A gap there is no room for moves nothing, and the box says why.
 */
export function StudioGapBox({
  metres,
  title,
  close,
  studio,
  words,
  onSet,
  onClose,
}: {
  metres: number;
  title: TranslatedText;
  /** ×'s spoken name. */
  close: TranslatedText;
  studio: Pick<SteadyStudio, 'units' | 'numberEntry' | 'moves'>;
  words: StudioCanvasWords;
  /** Moves it; what stops it comes back, and the box stays open. */
  onSet: (metres: number) => GapStop | null;
  onClose: () => void;
}) {
  const t = useTranslate();
  const format = useFormat();
  const desktop = useDesktopShell() === true;
  // The gap held here until it is set: nothing else shows it.
  const [gap, setGap] = useState(metres);
  const { units } = studio;
  const slide = objectGapSlide(metres);
  const typing = studio.numberEntry === 'box' || gap > slide.max;
  const typed = objectGapTyped(gap, units);
  const lengths = steelLengthTypingOf(units);
  const box = useLengthDraft(gap, typed, lengths, setGap);
  const text = (value: number) => format.roofLength(value, units, false);
  // What stopped the gap last set: said until another is in hand.
  const [stop, setStop] = useState<(GapStop & { readonly at: number }) | null>(null);
  const stopped = stop !== null && box.now === stop.at ? stop : null;
  const { marks } = words.steel;
  const range = [text(typed.min), text(typed.max)] as const;
  const set = () => {
    const at = typing ? box.now : gap;
    // A text that is no length inside the range says so under its box.
    if (!box.keep() || at === null) return;
    const past = onSet(at);
    setStop(past === null ? null : { ...past, at });
  };
  const onDigit = boxOnDigit(typing, (digit) => {
    box.type(digit);
    studio.moves.chooseNumberEntry('box');
  });
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    // Enter on × or the switch is that button's own.
    if (event.key === 'Enter' && enterSetsLength(keyFieldOf(event.target))) {
      event.preventDefault();
      set();
      return;
    }
    // The box had the Esc: it took its typing back, or with nothing typed closed this one itself.
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      onClose();
      return;
    }
    // A digit typed on the slider: the person wants to type. The box opens with it.
    onDigit(event);
  };
  return (
    <form
      className="hg-studio-glass hg-length-box"
      aria-label={title}
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={onKeyDown}
    >
      <div className="hg-length-box-head">
        <span className="hg-length-box-title">
          <span className="hg-length-box-label">{title}</span>
          <span className="hg-length-box-value">{text(gap)}</span>
        </span>
        <IconButton
          label={typing ? words.slideLength : words.typeLength}
          variant="ghost"
          pressed={typing}
          disabled={gap > slide.max}
          onClick={() => studio.moves.chooseNumberEntry(typing ? 'slider' : 'box')}
        >
          <ShellGlyph name="keyboard" size="md" />
        </IconButton>
        <IconButton label={close} variant="ghost" onClick={onClose}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      {typing ? (
        <LengthBox
          {...{ name: title, metres: gap, range, typing: lengths, box, marks, onClose }}
          focus={1}
          onDone={set}
        />
      ) : (
        <Slider
          value={gap}
          min={slide.min}
          max={slide.max}
          step={slide.step}
          mark={metres}
          label={title}
          labelSpokenOnly
          focusRequest={desktop ? 1 : undefined}
          format={text}
          words={sliderWords(t)}
          onInput={setGap}
        />
      )}
      {stopped === null ? null : (
        <span className="hg-size-refusal" role="alert">
          <ShellGlyph name="alert-circle" size="sm" />
          <span>{words.objectGapStop(stopped.mostM === null ? null : text(stopped.mostM))}</span>
        </span>
      )}
      <div className="hg-length-box-row hg-studio-object-gap-row">
        <Button
          variant="primary"
          size="md"
          onClick={set}
          icon={<ShellGlyph name="check" size="sm" />}
        >
          {words.setLength}
        </Button>
      </div>
    </form>
  );
}
