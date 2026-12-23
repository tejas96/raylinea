'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  enterSetsLength,
  objectGapSlide,
  objectGapTyped,
  type SteadyStudio,
} from '@raylinea/data/react';
import { numberFieldWords, type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  Button,
  IconButton,
  NumberField,
  ShellGlyph,
  Slider,
  useDesktopShell,
  useFormat,
} from '@raylinea/ui';
import { type KeyboardEvent, useState } from 'react';
import { keyFieldOf } from '../hooks/key-field';
import { digitOnSlider } from './slider-digit';

/**
 * The studio's box that types how far something stands from a side (frames 7 and 10, S25), opened by a tap on its length: its head with the value, the small switch to a box
 * to type and ×, the slider first with − and +, then Set. Set or Enter moves it until its gap is that
 * length, one Undo step; × or Esc keeps the old gap.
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
  onSet: (metres: number) => void;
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
  const text = (value: number) => format.roofLength(value, units, false);
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    // Enter on × or the switch is that button's own.
    if (event.key === 'Enter' && enterSetsLength(keyFieldOf(event.target))) {
      event.preventDefault();
      onSet(gap);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    // A digit typed on the slider: the person wants to type. The box opens.
    if (!typing && digitOnSlider(event) !== null) studio.moves.chooseNumberEntry('box');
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
        <NumberField
          label={title}
          labelSpokenOnly
          value={typed.value}
          min={typed.min}
          max={typed.max}
          step={typed.step}
          unit={typed.unit}
          density="functional"
          words={numberFieldWords(t)}
          focusRequest={1}
          commits="as-typed"
          onCommit={(value) => setGap(typed.back(value))}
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
      <div className="hg-length-box-row hg-studio-object-gap-row">
        <Button
          variant="primary"
          size="md"
          onClick={() => onSet(gap)}
          icon={<ShellGlyph name="check" size="sm" />}
        >
          {words.setLength}
        </Button>
      </div>
    </form>
  );
}
