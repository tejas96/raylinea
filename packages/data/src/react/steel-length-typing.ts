import {
  feetAndInches,
  kmhOf,
  LENGTH_STEP,
  landClassAt,
  landNamesOf,
  lengthTypedOf,
  type MeasurementSystem,
  msOfKmh,
  type SteelMarketFacts,
  type SteelRange,
} from '@raylinea/domain';
import type { SteelLengthView } from './steel-sizes-view';

/**
 * How a person types a length of the studio: the box's words for a length,
 * what the box reads — metres, or in feet `6 9`, `6'9` and `6.75` alike, a comma a point — and the
 * step of − and +: 5 cm, or an inch.
 */
export interface SteelLengthTyping {
  /** Feet are on: the box takes ′ and ″, and holds no unit of its own. */
  readonly feet: boolean;
  readonly step: number;
  readonly text: (metres: number) => string;
  readonly read: (text: string) => number | null;
}

const CENTIMETRE_DIGITS = 2;

/** The typing of a length in the reader's units. */
export function steelLengthTypingOf(units: MeasurementSystem): SteelLengthTyping {
  const feet = units === 'imperial';
  return {
    feet,
    step: LENGTH_STEP[units],
    text: (metres) => {
      if (!feet) return metres.toFixed(CENTIMETRE_DIGITS);
      const { feet: whole, inches } = feetAndInches(metres);
      return `${whole}′ ${inches}″`;
    },
    read: (text) => lengthTypedOf(text, units),
  };
}

/**
 * A length as a sheet holds it: one range for the slider, the box and the range said while typing — the
 * usual stretch, widened to hold the length now, inside what a reader takes. Nothing typed goes past the
 * slider's ends.
 */
export function steelLengthIn(
  metres: number,
  hand: boolean,
  reader: SteelRange,
  usual: SteelRange,
): SteelLengthView {
  return {
    metres,
    hand,
    min: Math.max(reader.min, Math.min(usual.min, metres)),
    max: Math.min(reader.max, Math.max(usual.max, metres)),
  };
}

/** The market's class a frame's land names, by the class's own name; `null` where it names none of them. */
export const steelLandPicked = (
  ground: string | null,
  land: NonNullable<SteelMarketFacts['land']>,
): string | null => {
  const at = landClassAt(ground, landNamesOf({ land }));
  return at === null ? null : (land.classes[at]?.short ?? null);
};

/** A frame's wind as its line and its field say it, in whole km/h, and as typed back into m/s. */
export const steelWindTyping = { shown: kmhOf, read: msOfKmh } as const;
