import type { TranslatedText } from '@raylinea/contracts';
import type { LegEnd, SteelPartName, SteelRowNumber } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { type PartForm, steelPartWord } from './studio-steel-parts';

type T = Translator['t'];

/**
 * The sizes on the steel and a picked part: each mark one short line with its number in
 * it. A part is called by its one name from Parts (`steelPartWord`). A section's name
 * (C 70 × 40 × 15 × 2.0), a bolt's (M12), mm and kg are never translated; never a word that says
 * strong, safe, enough or passed.
 */
const MARK = {
  row: /*i18n*/ { id: '{legs, plural, one {# leg} other {# legs}}, {apart} apart' },
  apartRange: /*i18n*/ { id: '{from} to {to}' },
  rowShort: /*i18n*/ { id: '{apart} apart' },
  rowLegs: /*i18n*/ { id: '{legs, plural, one {# leg} other {# legs}}' },
  rails: /*i18n*/ {
    id: '{rails, plural, one {# rail} other {# rails}}, supports {apart} apart',
  },
  railsShort: /*i18n*/ { id: 'supports {apart} apart' },
  railsAlone: /*i18n*/ { id: '{rails, plural, one {# rail} other {# rails}}' },
  brackets: /*i18n*/ { id: '{brackets, plural, one {# bracket} other {# brackets}}' },
  seamClamps: /*i18n*/ { id: '{count, plural, one {# seam clamp} other {# seam clamps}}' },
  rail: /*i18n*/ { id: '{part} {section}, {length}' },
  free: /*i18n*/ { id: '{length} free' },
  times: /*i18n*/ { id: '{size} × {count}' },
  tilt: /*i18n*/ { id: '{degrees}°' },
  named: /*i18n*/ { id: '{part} {section}' },
  block: /*i18n*/ { id: 'Block {size}, its own {kg}' },
  bolts: /*i18n*/ { id: '{count, plural, one {# bolt {bolt}} other {# bolts {bolt}}}' },
  clamp: /*i18n*/ { id: 'Clamp, {bolt}' },
  change: /*i18n*/ { id: '{size}: change it' },
  show: /*i18n*/ { id: '{size}: show the part' },
} as const;

/** The weight on one, and on each of several, of what a table stands on. */
const WEIGHT_ON = {
  block: {
    one: /*i18n*/ { id: '{kg} on this block' },
    each: /*i18n*/ { id: '{kg} on each of {count} blocks' },
  },
  foot: {
    one: /*i18n*/ { id: '{kg} on this foot' },
    each: /*i18n*/ { id: '{kg} on each of {count} feet' },
  },
  support: {
    one: /*i18n*/ { id: '{kg} on this support' },
    each: /*i18n*/ { id: '{kg} on each of {count} supports' },
  },
} as const;

const LEG_AT: Readonly<Record<LegEnd, { id: string }>> = {
  front: /*i18n*/ { id: 'Front leg' },
  middle: /*i18n*/ { id: 'Middle leg' },
  back: /*i18n*/ { id: 'Back leg' },
  top: /*i18n*/ { id: 'Top leg' },
};
/** A small part a size names: its foot, its bolts (a joint's, so many), a clamp; by its part's name. */
const SPOT: Readonly<Record<string, readonly [SteelPartName, PartForm]>> = {
  block: ['block', 'one'],
  plate: ['plate', 'one'],
  cap: ['cap', 'one'],
  mat: ['mat', 'one'],
  bolt: ['bolt', 'other'],
  leg_cleat: ['leg_cleat', 'one'],
  anchor: ['anchor', 'one'],
  mid: ['mid_clamp', 'one'],
  end: ['end_clamp', 'one'],
};
const OTHER = {
  part: /*i18n*/ { id: 'Part' },
  partSaid: /*i18n*/ { id: '{section}, {length}' },
} as const;

/** A row's two numbers by one name each, on its mark and on its row's sheet alike. */
export const STEEL_ROW_NUMBER: Readonly<Record<SteelRowNumber, { id: string }>> = {
  span: /*i18n*/ { id: 'Legs apart, at most' },
  end: /*i18n*/ { id: 'Panels past the last leg' },
};
const TYPED = {
  panels: /*i18n*/ {
    id: '{count, plural, one {# panel in this row} other {# panels in this row}}',
  },
  range: /*i18n*/ { id: 'From {min} to {max}. Enter sets it, Esc takes it back.' },
  rangeShort: /*i18n*/ { id: '{min} to {max}' },
  auto: /*i18n*/ { id: 'Back to automatic' },
  notLength: /*i18n*/ { id: 'Type a length from {min} to {max}' },
  done: /*i18n*/ { id: 'Done' },
  feet: /*i18n*/ { id: 'Feet mark' },
  inches: /*i18n*/ { id: 'Inches mark' },
} as const;

/** The words of the sizes on the steel, one group of the Structure step's (`studioSteelWords`). */
export function studioSteelSizesWords(t: T) {
  const partOf = (part: string | null, end: LegEnd | null): TranslatedText => {
    if (part === 'leg' && end !== null) return t(LEG_AT[end]);
    return (part === null ? null : steelPartWord(t, part, 'one')) ?? t(OTHER.part);
  };
  return {
    /** "2.00 m to 2.40 m": how far a row's legs stand apart where its bays differ. */
    apartRange: (from: string, to: string) => t(MARK.apartRange, { from, to }),
    /** From far: "6 legs, 1.96 m apart"; on a phone "1.96 m apart". `apart` already in its unit. */
    row: (legs: number, apart: string | null, short: boolean): TranslatedText => {
      if (apart === null) return t(MARK.rowLegs, { legs });
      return short ? t(MARK.rowShort, { apart }) : t(MARK.row, { legs, apart });
    },
    /** From far, on a roof's own feet: "6 rails, supports 1.20 m apart"; on a phone its supports alone. */
    rails: (rails: number, apart: string | null, short: boolean): TranslatedText => {
      if (apart === null) return t(MARK.railsAlone, { rails });
      return short ? t(MARK.railsShort, { apart }) : t(MARK.rails, { rails, apart });
    },
    brackets: (brackets: number) => t(MARK.brackets, { brackets }),
    seamClamps: (count: number) => t(MARK.seamClamps, { count }),
    /** "Rail □ 40 × 40 × 2.0, 5.20 m": `length` already in its unit. */
    rail: (part: string, section: string, length: string) =>
      t(MARK.rail, { part: partOf(part, null), section, length }),
    free: (length: string) => t(MARK.free, { length }),
    /** "0.82 m × 4": equal sizes of one row, counted over the whole row. */
    times: (size: string, count: number) => t(MARK.times, { size, count }),
    tilt: (degrees: string) => t(MARK.tilt, { degrees }),
    /** "36 kg on each of 2 blocks"; `kg` already in its unit. */
    weight: (kg: string, count: number, on: keyof typeof WEIGHT_ON): TranslatedText =>
      count > 1 ? t(WEIGHT_ON[on].each, { kg, count }) : t(WEIGHT_ON[on].one, { kg }),
    /** "Leg C 70 × 40 × 15 × 2.0". */
    named: (part: string, section: string) => t(MARK.named, { part: partOf(part, null), section }),
    block: (size: string, kg: string) => t(MARK.block, { size, kg }),
    bolts: (count: number, bolt: string) => t(MARK.bolts, { count, bolt }),
    clamp: (bolt: string) => t(MARK.clamp, { bolt }),
    /** What a mark says to a screen reader: what a press on it does. */
    change: (size: string) => t(MARK.change, { size }),
    show: (size: string) => t(MARK.show, { size }),
    /** A picked part's name: "Front leg", "Purlin", "Block". */
    part: partOf,
    spot: (spot: string | null): TranslatedText => {
      const own = spot === null ? undefined : SPOT[spot];
      return (own === undefined ? null : steelPartWord(t, ...own)) ?? t(OTHER.part);
    },
    /** "C 70 × 40 × 15 × 2.0, 0.55 m". */
    partSaid: (section: string, length: string) => t(OTHER.partSaid, { section, length }),
    number: (number: SteelRowNumber) => t(STEEL_ROW_NUMBER[number]),
    panels: (count: number) => t(TYPED.panels, { count }),
    range: (min: string, max: string, short: boolean) =>
      t(short ? TYPED.rangeShort : TYPED.range, { min, max }),
    auto: t(TYPED.auto),
    notLength: (min: string, max: string) => t(TYPED.notLength, { min, max }),
    /** Beside the box while the phone's keyboard is up: keeps what was typed, and the keyboard goes. */
    done: t(TYPED.done),
    feet: t(TYPED.feet),
    inches: t(TYPED.inches),
  };
}
