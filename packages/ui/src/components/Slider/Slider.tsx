import type { TranslatedText } from '@raylinea/contracts';
import { useT } from '@raylinea/i18n/react';
import { useRef } from 'react';
import { useFocusRequest } from '../../primitives/use-focus-request';
import { Button } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import { SliderBase } from '../../shadcn/slider';
import { stepNames } from '../../utils/step-names';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { SliderProps } from './Slider.types';
import { SliderTicks } from './SliderTicks';
import { clampToRange, placeOf, stepped, stepperOff, ticksOnTrack, valueAt } from './slider-math';
import { useSlide } from './use-slide';

/**
 * A number on a track, with − and + beside it. A slide reports live through `onInput`, is kept once
 * through `onCommit` and ends through `onEnd` (`useSlide`), so one drag is one Undo step. A slide that
 * moved nothing keeps nothing: a slider the keyboard only passes through never saves its value snapped
 * to the step.
 */
export function Slider({
  value = 0,
  onInput,
  onCommit,
  onEnd,
  min = 0,
  max = 100,
  step = 1,
  label,
  labelSpokenOnly = false,
  mark,
  ticks,
  nudge = 'tick',
  format,
  steppers = true,
  disabled = false,
  focusRequest,
}: SliderProps) {
  const names = stepNames(useT(), label);
  const input = useRef<HTMLInputElement>(null);
  useFocusRequest(input, focusRequest);
  const slide = useSlide({ value, onInput, onCommit, onEnd });
  const shown = format === undefined ? String(slide.shown) : format(slide.shown);
  const live = (next: number) => slide.live(clampToRange(next, min, max, step));

  const nextOf = (direction: -1 | 1) => stepped(value, direction, { ticks, nudge, min, max, step });
  const stepper = (direction: -1 | 1) => {
    const next = nextOf(direction);
    return {
      off: next === null || stepperOff(direction, value, min, max, disabled),
      onPress: () => {
        if (next === null) return;
        live(next);
        slide.keep();
      },
    };
  };
  const onTrack = ticksOnTrack(ticks, min, max);
  const named = onTrack.filter(({ tick }) => tick.label !== undefined);
  const marked = mark === undefined ? null : placeOf(mark, min, max);

  return (
    <div data-slot="slider-field" className="min-w-0">
      {label === undefined || labelSpokenOnly ? null : (
        <div data-slot="slider-head" className="mb-1.5 flex items-baseline justify-between gap-3">
          <span data-slot="slider-label" className="text-sm font-medium text-muted-foreground">
            {label}
          </span>
          <span
            data-slot="slider-value"
            data-disabled={disabled ? '' : undefined}
            className="text-sm font-medium text-foreground tabular-nums off:text-disabled"
          >
            {shown}
          </span>
        </div>
      )}
      <div
        data-slot="slider-row"
        className={cn(
          'grid items-center gap-x-2.5',
          steppers ? 'grid-cols-[auto_minmax(0,1fr)_auto]' : 'grid-cols-1',
        )}
      >
        {steppers ? <Stepper {...stepper(-1)} glyph="minus" label={names.less} /> : null}
        <SliderBase
          value={slide.shown}
          {...{ min, max, step, disabled }}
          knobs={[{ name: label, said: shown, input }]}
          onKey={(next, _knob, by) => {
            live(Number(next));
            if (by === 'reader') slide.keep();
          }}
          onRest={slide.keep}
          onTake={(share, _from, first) => {
            if (first) input.current?.focus({ preventScroll: true });
            live(valueAt(share, { min, max, step }));
          }}
          onKeep={slide.keep}
          onDrop={slide.drop}
          marks={
            <>
              {marked === null ? null : (
                <span
                  data-slot="slider-mark"
                  className="absolute h-4 w-0.5 -translate-x-1/2 rtl:translate-x-1/2 rounded-full bg-muted-foreground"
                  style={{ insetInlineStart: `${marked}%` }}
                />
              )}
              {onTrack.map(({ tick, percent }) => (
                <span
                  key={tick.value}
                  data-slot="slider-tick"
                  className="absolute h-2 w-px -translate-x-1/2 rtl:translate-x-1/2 bg-placeholder"
                  style={{ insetInlineStart: `${percent}%` }}
                />
              ))}
            </>
          }
        />
        {steppers ? <Stepper {...stepper(1)} glyph="plus" label={names.more} /> : null}
        {named.length === 0 ? null : <SliderTicks named={named} beside={steppers} />}
      </div>
    </div>
  );
}

/** − or + beside the track. At its end it is off and keeps the focus. */
function Stepper({
  off,
  glyph,
  label,
  onPress,
}: {
  off: boolean;
  glyph: ShellGlyphName;
  label: TranslatedText;
  onPress: () => void;
}) {
  return (
    <Button
      data-slot="slider-step"
      variant="control"
      size="icon"
      aria-label={label}
      aria-disabled={off ? true : undefined}
      onClick={off ? undefined : onPress}
    >
      <ShellGlyph name={glyph} size="sm" tone="current" />
    </Button>
  );
}
