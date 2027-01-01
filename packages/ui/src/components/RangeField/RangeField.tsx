import { useId, useRef } from 'react';
import { FIELD_LABEL, FieldNote } from '../../shadcn/field';
import { SliderBase } from '../../shadcn/slider';
import { NumberField } from '../NumberField/NumberField';
import { clampToRange, valueAt } from '../Slider/slider-math';
import { useSlide } from '../Slider/use-slide';
import type { RangeEnd, RangeFieldProps } from './RangeField.types';

type Knob = 0 | 1;

export function RangeField(props: RangeFieldProps) {
  const { label, low, high, min, max, step, unit, hint, disabled = false, words } = props;
  const id = useId();
  const { held, ...knobs } = useRangeKnobs(props);
  const box = (end: RangeEnd, sliding: number | null) => (
    <NumberField
      label={end.label}
      value={sliding ?? end.value}
      error={end.error}
      focusRequest={end.focusRequest}
      onCommit={end.onCommit}
      onClear={end.onClear}
      {...{ words, unit, disabled }}
      commits="as-typed"
      steppers={false}
      density="functional"
    />
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset draws a box and a legend of its own
    <div
      role="group"
      aria-labelledby={id}
      aria-describedby={hint === undefined ? undefined : `${id}-note`}
      className="min-w-0"
    >
      <span id={id} className={FIELD_LABEL}>
        {label}
      </span>
      <SliderBase
        {...{ min, max, step, disabled }}
        {...knobs}
        // With neither end given, nothing is chosen yet.
        className={
          low.value === undefined && high.value === undefined
            ? '**:data-[slot=slider-fill]:bg-transparent'
            : undefined
        }
      />
      <div className="mt-1.5 grid grid-cols-2 items-start gap-3">
        {box(low, held.low)}
        {box(high, held.high)}
      </div>
      {hint === undefined ? null : <FieldNote id={`${id}-note`}>{hint}</FieldNote>}
    </div>
  );
}

/**
 * The two knobs, in their order along the track: with the ends typed the wrong way round the first
 * knob is the high end's, so each stays with its own figure.
 */
function useRangeKnobs({ label, low, high, min, max, step, unit }: RangeFieldProps) {
  const place = (value: number) => clampToRange(value, min, max, step);
  const at = { low: place(low.value ?? min), high: place(high.value ?? max) };
  const turned = at.low > at.high;
  const [first, second] = turned ? [high, low] : [low, high];
  const slides = [
    useSlide({ value: Math.min(at.low, at.high), onCommit: first.onCommit }),
    useSlide({ value: Math.max(at.low, at.high), onCommit: second.onCommit }),
  ] as const;
  const inputs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)] as const;
  const inHand = useRef<Knob | null>(null);
  const [from, to] = [slides[0].shown, slides[1].shown];

  /** The knob nearest the press. Two on one spot: the way they are pulled says which. */
  const grab = (press: number, next: number): Knob | null => {
    if (from !== to) return Math.abs(press - from) <= Math.abs(press - to) ? 0 : 1;
    if (next === from) return null;
    return next < from ? 0 : 1;
  };
  /** A knob stops at the other and never passes it: the one in the hand stays the one in the hand. */
  const move = (knob: Knob, next: number) =>
    slides[knob].live(knob === 0 ? Math.min(next, to) : Math.max(next, from));
  const each = (act: 'keep' | 'drop') => () => {
    for (const slide of slides) slide[act]();
  };
  const spoken = (value: number) => (unit === undefined ? String(value) : `${value} ${unit}`);

  return {
    /** What each end's box shows while its knob moves. */
    held: turned
      ? { low: slides[1].held, high: slides[0].held }
      : { low: slides[0].held, high: slides[1].held },
    value: [from, to],
    knobs: [
      { name: `${label}, ${first.label}`, said: spoken(from), input: inputs[0] },
      { name: `${label}, ${second.label}`, said: spoken(to), input: inputs[1] },
    ],
    onTake: (share: number, press: number, isFirst: boolean) => {
      const next = valueAt(share, { min, max, step });
      if (isFirst) inHand.current = null;
      if (inHand.current === null) {
        inHand.current = grab(valueAt(press, { min, max, step }), next);
        if (inHand.current === null) return;
        inputs[inHand.current].current?.focus({ preventScroll: true });
      }
      move(inHand.current, next);
    },
    onKeep: each('keep'),
    onDrop: each('drop'),
    onKey: (next: number | readonly number[], knob: number, by: 'key' | 'reader') => {
      const asked = Array.isArray(next) ? next[knob] : next;
      if (typeof asked !== 'number' || (knob !== 0 && knob !== 1)) return;
      move(knob, asked);
      if (by === 'reader') slides[knob].keep();
    },
    onRest: each('keep'),
  };
}
