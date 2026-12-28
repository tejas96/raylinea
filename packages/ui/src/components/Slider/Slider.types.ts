import type { TranslatedText } from '@raylinea/contracts';

/** The steppers' spoken names, in the reader's language. */
export interface SliderWords {
  /** The minus's name — the slider's `label` in it, or the bare value's when it has none. */
  decrease: (name?: TranslatedText) => TranslatedText;
  /** The plus's name, the same way. */
  increase: (name?: TranslatedText) => TranslatedText;
}

/** A named point on the track: a roof's floor, G, G+1… */
export interface SliderTick {
  readonly value: number;
  /** Its word under the track; without one the tick is a mark only, so many ticks never crowd. */
  readonly label?: TranslatedText;
}

/** What − and + move by where the track has ticks. */
export type SliderNudge = 'tick' | 'step';

export interface SliderProps {
  value?: number;
  /**
   * Live signal — fires continuously during a drag. **Wire this to the preview**, and open the
   * editor holding this slider with no backdrop, so the geometry behind it actually repaints while
   * the drag happens.
   */
  onInput?: (value: number) => void;
  /**
   * Commit signal — fires ONCE when a slide that moved the value ends: a drag or a tap let go, a key
   * let go, a focus leaving, − or +. Wire this to state and undo. A slide that moved nothing (a key
   * or a focus passing through, a tap on the value it shows) commits nothing, nor does a touch the
   * system took back for a scroll.
   */
  onCommit?: (value: number) => void;
  /**
   * End signal — fires ONCE after every slide that sent `onInput`: after its `onCommit`, or alone
   * when the system took the touch back, which first hands `onInput` the value the slide began
   * from. A caller that shows `onInput`'s live value apart from the value it gives lets it go
   * here, so it never outlives the slide.
   */
  onEnd?: () => void;
  min?: number;
  max?: number;
  step?: number;
  label?: TranslatedText;
  /** The label is spoken, not shown, nor the value beside it: the caller draws both in its own head. */
  labelSpokenOnly?: boolean;
  /** The steppers' names — `sliderWords(t)`. */
  words: SliderWords;
  /**
   * The system's own value, marked on the track (*Values*): the picture's length, the
   * storey height — a tick a person can slide back to. Outside the ends, no mark.
   */
  mark?: number;
  /**
   * Named points on the track, each a tick with its word under the track (a roof's
   * floors). With them, − and + step from one to the next unless `nudge` says otherwise; a drag
   * still sets any value.
   */
  ticks?: readonly SliderTick[];
  /**
   * What − and + move by on a track with ticks: to the next `tick` (the default), or by one `step`
   * — a count whose ticks only mark its limits (how many panels).
   */
  nudge?: SliderNudge;
  /** The value as it is written and spoken: its figure and its unit. */
  format?: (value: number) => string;
  /** Minus and plus buttons either side, each a press target. On by default. */
  steppers?: boolean;
  disabled?: boolean;
  /**
   * Each new number moves focus onto the slider, so its keys answer at once: a card opened for a
   * new value. Leave it unset and the slider never takes focus on its own.
   */
  focusRequest?: number;
}
