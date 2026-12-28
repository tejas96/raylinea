import { Slider as SliderPrimitive } from '@animate-ui/react/primitives/base-ui/slider';
import { type ReactNode, type RefObject, useRef } from 'react';
import { cn } from './cn';
import { type TrackPressMoves, useTrackPress } from './use-track-press';

/** Half the knob (`size-5`), in pixels: the rail runs this far past the knob's middle at either end. */
export const KNOB_HALF_PX = 10;

/** One knob, by its place in the list: its spoken name, what it says, and its input, which takes the focus. */
export interface SliderKnob {
  readonly name?: string;
  readonly said: string;
  readonly input?: RefObject<HTMLInputElement | null>;
}

export interface SliderBaseProps extends TrackPressMoves {
  /** One place, or a pair in order. */
  value: number | readonly number[];
  min: number;
  max: number;
  step: number;
  disabled: boolean;
  /** One for each place in `value`. */
  knobs: readonly SliderKnob[];
  /** An arrow key, or a reader's own way to move it. */
  onKey: (value: number | readonly number[], knob: number, by: 'key' | 'reader') => void;
  /** The keys let go, or the focus gone. */
  onRest: () => void;
  /** Marks on the rail, each placed by its share of the knob's way, which ends half a knob before the rail. */
  marks?: ReactNode;
  className?: string;
}

/** A key's leap (Page Up, Shift with an arrow): a tenth of the way, on a step. */
const leapOf = (min: number, max: number, step: number) =>
  Math.max(step, Math.round((max - min) / 10 / step) * step);

/**
 * Base UI's slider: Animate UI glides the knob to a press and stretches it while it is held. The keys
 * and what is spoken are Base UI's; the pointer is read by `useTrackPress`.
 */
export function SliderBase({
  value,
  min,
  max,
  step,
  disabled,
  knobs,
  onKey,
  onRest,
  onTake,
  onKeep,
  onDrop,
  marks,
  className,
}: SliderBaseProps) {
  const rail = useRef<HTMLDivElement>(null);
  // With one place to stand on, Base UI draws no knob: it gets a step more, and nobody can move it.
  const still = max <= min;
  const off = disabled || still;
  const { area, pressing, handlers } = useTrackPress(rail, off, { onTake, onKeep, onDrop });
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={value}
      min={min}
      max={still ? min + step : max}
      step={step}
      largeStep={leapOf(min, max, step)}
      disabled={off}
      onValueChange={(next, { reason, activeThumbIndex }) => {
        if (reason === 'keyboard') onKey(next, activeThumbIndex, 'key');
        if (reason === 'input-change') onKey(next, activeThumbIndex, 'reader');
      }}
      className={cn('min-w-0', className)}
    >
      <SliderPrimitive.Control
        data-slot="slider-control"
        data-pressing={pressing}
        className="group/slider h-touch cursor-pointer touch-pan-y off:cursor-not-allowed"
        onPointerDown={(event) => event.preventBaseUIHandler()}
      >
        <div ref={area} className="h-full px-2.5" {...handlers}>
          <SliderPrimitive.Track ref={rail} className="flex h-full items-center">
            <span
              data-slot="slider-rail"
              className="absolute -inset-x-2.5 h-1.5 rounded-full bg-input field:ring-1 field:ring-foreground"
            />
            <SliderPrimitive.Indicator
              data-slot="slider-fill"
              className="-ms-2.5 box-content h-1.5! rounded-full bg-primary ps-2.5 transition-[width] group-data-[pressing=true]/slider:transition-none off:bg-disabled"
            />
            {marks}
            {knobs.map(({ name, said, input }, index) => (
              <SliderPrimitive.Thumb
                // biome-ignore lint/suspicious/noArrayIndexKey: a knob is its place in the pair
                key={index}
                index={index}
                data-slot="slider-thumb"
                inputRef={input}
                aria-label={name}
                aria-valuetext={said}
                onKeyUp={onRest}
                onBlur={onRest}
                className="size-5 rounded-full bg-card shadow-md inset-ring-2 inset-ring-primary transition-[inset-inline-start,box-shadow] group-data-[pressing=true]/slider:transition-[box-shadow] hover:ring-4 hover:ring-ring/25 has-focus-visible:ring-4 has-focus-visible:ring-ring/40 data-pressed:ring-4 data-pressed:ring-ring/25 off:inset-ring-disabled off:shadow-none"
              />
            ))}
          </SliderPrimitive.Track>
        </div>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}
