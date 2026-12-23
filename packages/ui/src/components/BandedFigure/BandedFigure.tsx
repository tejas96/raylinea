import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider';
import { renderProvenance } from '../Provenance';
import { BAND_TONES, BandChip } from './BandChip';
import { bandedReading } from './BandedFigure.logic';
import type { BandedFigureProps } from './BandedFigure.types';
import { resolveBand } from './BandedFigure.types';
import { BandedLine } from './BandedLine';

interface WebBandedFigureProps extends BandedFigureProps {
  className?: string;
  style?: CSSProperties;
}

function RemedyGlyph() {
  return (
    <span className="hg-banded-remedy-glyph">
      <ShellGlyph name="arrow-right" size="dense" tone="current" />
    </span>
  );
}

/**
 * A figure and the named band it lands in. The band is a word, then a mark, then a tint,
 * and the remedy belongs to the band rather than to the screen — a fault says what to do about it
 * in its own block, never in a banner elsewhere.
 */
export function BandedFigure({
  label,
  value,
  unit,
  bands,
  band,
  remedy,
  bound,
  variant = 'card',
  provenance,
  note,
  compact = false,
  money = false,
  ariaLabel,
  children,
  className,
  style,
}: WebBandedFigureProps) {
  const {
    resolved,
    shown,
    move,
    readOut: accessibilityLabel,
  } = bandedReading(
    { label, value, unit, bands, band, remedy, compact, money, ariaLabel },
    useFormat(),
  );
  const tone = resolved?.tone ?? 'neutral';
  const big = variant === 'box';

  if (variant === 'line') {
    return (
      <BandedLine
        label={label}
        shown={shown}
        unit={unit}
        band={resolved}
        move={move}
        accessibilityLabel={accessibilityLabel}
        className={className}
        style={style}
      />
    );
  }

  return (
    <section
      aria-label={accessibilityLabel}
      className={classNames('hg-banded', className)}
      data-variant={variant}
      data-tone={tone}
      style={style}
    >
      {big ? <span aria-hidden="true" className="hg-banded-edge" /> : null}
      <div className="hg-banded-head">
        <span className="hg-banded-label hg-overline">{label}</span>
      </div>
      <div className="hg-banded-figure-row">
        <div className="hg-banded-figure">
          <span className="hg-banded-value">{shown}</span>
          {unit !== undefined ? <span className="hg-banded-unit">{unit}</span> : null}
        </div>
        {resolved !== null ? <BandChip band={resolved} size={big ? 14 : 13} /> : null}
      </div>
      {bound !== undefined ? <p className="hg-banded-bound">{bound}</p> : null}
      {move !== undefined && move !== null ? (
        <p className="hg-banded-remedy">
          <RemedyGlyph />
          <span>{move}</span>
        </p>
      ) : null}
      {renderProvenance(provenance, { size: 12 })}
      {note !== undefined ? <p className="hg-banded-note">{note}</p> : null}
      {children}
    </section>
  );
}

BandedFigure.resolve = resolveBand;
BandedFigure.Chip = BandChip;
BandedFigure.tones = BAND_TONES;
