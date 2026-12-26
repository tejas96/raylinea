'use client';
import { type OwnFrameShown, steelWindTyping } from '@raylinea/data/react';
import type { LimitLine, MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type MarketFormat, useFormat } from '@raylinea/ui';
import { speed } from './weather-units';

/**
 * A company frame's signed limits beside this roof's own facts: two numbers side by
 * side on each line, and only the one that goes past stands orange. A limit its source names not is
 * said so; a fact not known here is said so too, never guessed.
 */

/**
 * A number of a limit's own kind, in the reader's format: a length as the steel's own, in m or ft; the
 * house's height in metres to a tenth, or in feet as the steel's.
 */
function figureOf(
  key: LimitLine['key'],
  value: number,
  format: MarketFormat,
  units: MeasurementSystem,
): string {
  switch (key) {
    case 'tiltDeg':
      return format.roofSlope(value, units);
    case 'windMs':
      return speed({ format }, steelWindTyping.shown(value));
    case 'houseM':
      return units === 'metric'
        ? format.withUnit(value, 'm', { maximumFractionDigits: 1 })
        : format.steelLength(value, units);
    default:
      return format.steelLength(value, units);
  }
}

/** The two sides of one line: what was signed or named, and this roof's fact. */
function sidesOf(
  line: LimitLine,
  /** Someone signed the frame; else its limits are only named. */
  signed: boolean,
  words: StudioCanvasWords,
  format: MarketFormat,
  units: MeasurementSystem,
): { readonly signed: string; readonly here: string } {
  const said = words.steel.follow.frames;
  if (line.key === 'edgeStrip') {
    return {
      signed: signed ? said.strip(line.signed) : said.stripNamed(line.signed),
      here: line.here === null ? said.notKnown : said.panels(line.here),
    };
  }
  if (line.key === 'ground') {
    return {
      signed: line.signed === null ? said.upTo(null) : line.signed,
      here: line.here ?? said.notKnown,
    };
  }
  const figure = (value: number) => figureOf(line.key, value, format, units);
  return {
    signed: said.upTo(line.signed === null ? null : figure(line.signed)),
    here: line.here === null ? said.notKnown : figure(line.here),
  };
}

export function StudioSteelFrameLimits({
  frame,
  words,
  units,
}: {
  frame: OwnFrameShown;
  words: StudioCanvasWords;
  units: MeasurementSystem;
}) {
  const format = useFormat();
  const said = words.steel.follow.frames;
  return (
    <table className="hg-steel-limits">
      <thead>
        <tr>
          <td />
          <th scope="col">{said.headLimits(frame.signed !== null)}</th>
          <th scope="col">{said.headHere}</th>
        </tr>
      </thead>
      <tbody>
        {frame.lines.map((line) => {
          const sides = sidesOf(line, frame.signed !== null, words, format, units);
          return (
            <tr key={line.key}>
              <th scope="row">{said.limit(line.key)}</th>
              <td>{sides.signed}</td>
              <td data-past={line.past}>{sides.here}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
