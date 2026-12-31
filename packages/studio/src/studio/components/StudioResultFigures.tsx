'use client';
import type { DesignSize, YearSaid } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { Working } from './StudioSteelTile';

type ResultWords = StudioCanvasWords['result'];

/** One figure of the design: large, with its words under it. `quiet`: there is no figure, and the words say why. */
function Figure({
  value,
  quiet = false,
  coming = false,
  children,
}: {
  value: ReactNode;
  quiet?: boolean;
  coming?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="hg-result-figure" data-quiet={quiet} aria-busy={coming}>
      <b>{value}</b>
      <span>
        {children}
        {coming ? <Working /> : null}
      </span>
    </span>
  );
}

/** Why the year has no figure, where a person can only wait for it or read it. */
const whyOf = (kind: 'unknown' | 'offline', words: ResultWords) =>
  kind === 'offline' ? words.offline : words.unknown;

/**
 * What the design gives in a year, or why that is not said: never a zero. A known one leads to where it comes
 * from (`onOpen`).
 */
export function YearFigure({
  year,
  words,
  onOpen,
}: {
  year: YearSaid;
  words: StudioCanvasWords;
  onOpen?: (() => void) | undefined;
}) {
  const format = useFormat();
  const { result } = words;
  switch (year.kind) {
    case 'known': {
      const figure = (
        <Figure value={format.number(year.kwh)} coming={year.coming}>
          {result.year}
          {onOpen === undefined ? null : <ShellGlyph name="chevron-right" size="sm" />}
        </Figure>
      );
      if (onOpen === undefined) return figure;
      return (
        <Pressable
          className="hg-result-open"
          accessibilityLabel={words.energy.open(result.yearOf(format.number(year.kwh)))}
          onPress={onOpen}
        >
          {figure}
        </Pressable>
      );
    }
    case 'coming':
      return (
        <Figure value={<span className="hg-panel-bone" />} coming>
          {result.coming}
        </Figure>
      );
    case 'failed':
      return (
        <span className="hg-result-figure" data-quiet role="status">
          <span>{result.yearFailed}</span>
          <Button variant="ghost" size="sm" onClick={year.retry}>
            {words.tryAgain}
          </Button>
        </span>
      );
    default:
      return (
        <Figure value="–" quiet>
          {whyOf(year.kind, result)}
        </Figure>
      );
  }
}

/** How big the design is: its power over its panels. */
function SizeFigure({ size, words }: { size: DesignSize; words: ResultWords }) {
  const format = useFormat();
  return <Figure value={format.withUnit(size.kwp, 'kWp')}>{words.panels(size.panels)}</Figure>;
}

/** The two figures of the first screen; the year opens where it comes from. */
export function DesignFigures({
  size,
  words,
  onYear,
}: {
  size: DesignSize;
  words: StudioCanvasWords;
  onYear?: (() => void) | undefined;
}) {
  return (
    <span className="hg-result-figures" data-opener="year">
      <SizeFigure size={size} words={words.result} />
      <YearFigure year={size.year} words={words} onOpen={onYear} />
    </span>
  );
}

/**
 * The same two in front of a customer, where the year says "about", and is left out while it is not known:
 * a customer never reads what went wrong.
 */
export function CustomerFigures({ size, words }: { size: DesignSize; words: ResultWords }) {
  const format = useFormat();
  const { year } = size;
  return (
    <span className="hg-result-figures">
      <SizeFigure size={size} words={words} />
      {year.kind === 'known' ? (
        <Figure value={words.customer.about(format.number(year.kwh))}>{words.year}</Figure>
      ) : null}
    </span>
  );
}
