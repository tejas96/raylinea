import type { TranslatedText } from '@raylinea/contracts';
import type { SteelApart, SteelSizeSaid } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { MarketFormat } from '@raylinea/ui';

/** How far a row's lines of legs stand apart: one length where all its bays are alike, else the least to the most. */
export function apartSaid(
  { fromM, toM }: SteelApart,
  words: StudioCanvasWords['steel']['marks'],
  length: (metres: number) => string,
): TranslatedText | string {
  const [from, to] = [length(fromM), length(toM)];
  return from === to ? from : words.apartRange(from, to);
}

/**
 * How a size on the steel reads: in the reader's units and words, joined over the
 * equal sizes of its row — and a free height over the equal ones of its roof. Steel lengths follow m
 * or ft; a section's size and a bolt stay as named.
 */
export function sizeSayOf(
  words: StudioCanvasWords['steel']['marks'],
  format: MarketFormat,
  units: MeasurementSystem,
  phone: boolean,
) {
  const length = (metres: number) => format.steelLength(metres, units);
  const kg = (value: number) => format.withUnit(value, 'kg');
  const times = (size: string, count: number) => (count > 1 ? words.times(size, count) : size);
  // Each size is written once for each count: every stop of the view lays the same sizes again.
  const written = new WeakMap<SteelSizeSaid, Map<number, string>>();
  const write = (said: SteelSizeSaid, count: number): string => {
    switch (said.kind) {
      case 'row':
        return words.row(
          said.legs,
          said.apart === null ? null : apartSaid(said.apart, words, length),
          phone,
        );
      case 'rails':
        return words.rails(said.rails, said.apartM === null ? null : length(said.apartM), phone);
      case 'brackets':
        return words.brackets(said.brackets);
      case 'seam_clamps':
        return words.seamClamps(said.clamps);
      case 'rail':
        return times(words.rail(said.part, said.section, length(said.m)), count);
      case 'length':
        return times(length(said.m), count);
      case 'free':
        return times(words.free(length(said.m)), count);
      case 'tilt':
        return words.tilt(format.number(Math.round(said.degrees)));
      case 'weight':
        return words.weight(kg(said.kg), count, said.on);
      case 'part':
        return words.named(said.part, said.section);
      case 'block':
        return words.block(said.mm.join(' × '), kg(said.kg));
      case 'bolts':
        return words.bolts(said.count, said.bolt);
      case 'clamp':
        return words.clamp(said.bolt);
    }
  };
  return (said: SteelSizeSaid, count: number): string => {
    const by = written.get(said) ?? new Map<number, string>();
    written.set(said, by);
    const known = by.get(count);
    if (known !== undefined) return known;
    const text = write(said, count);
    by.set(count, text);
    return text;
  };
}

/** Each side of a mark's words, in CSS pixels: what the placing rule adds to the text's width. */
const SIDE_PX = 8;

/** A mark's room as the page draws it, in the marks' own type, and the type it was read in. */
export interface MarkMeasure {
  readonly type: string;
  /** A mark's width, so a Hindi or a Marathi mark takes its true room. */
  readonly widthOf: (text: string) => number;
  /** A mark's height where the marks' layer sets one (`line-height`: field mode's larger marks), else `null`. */
  readonly tall: number | null;
}

/**
 * A mark's room read from the marks' own type (`font` and `line-height` on the marks' layer): read
 * again only when that type changed (field mode turned on or off), else the one read before.
 */
export function markMeasureOf(layer: HTMLElement | null, was: MarkMeasure | null): MarkMeasure {
  const style = layer === null ? null : getComputedStyle(layer);
  const context = document.createElement('canvas').getContext('2d');
  if (style === null || context === null) {
    return was ?? { type: '', widthOf: (text) => text.length * SIDE_PX + 2 * SIDE_PX, tall: null };
  }
  const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const type = `${font} / ${style.lineHeight}`;
  if (was?.type === type) return was;
  context.font = font;
  const known = new Map<string, number>();
  const tall = Number.parseFloat(style.lineHeight);
  return {
    type,
    widthOf: (text) => {
      const width = known.get(text) ?? Math.ceil(context.measureText(text).width) + 2 * SIDE_PX;
      known.set(text, width);
      return width;
    },
    tall: Number.isFinite(tall) ? tall : null,
  };
}
