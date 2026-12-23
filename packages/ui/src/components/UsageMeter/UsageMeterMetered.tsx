import type { CSSProperties, ReactNode, RefObject } from 'react';
import { classNames } from '../../primitives/class-names';
import type { UsageMeterProps } from './UsageMeter.types';
import { UsageMeterHead } from './UsageMeterHead';
import { UsageMeterTrack } from './UsageMeterTrack';
import { meteredReading, type UsageMeterMeteredFacts } from './usage-meter-model';

export interface UsageMeterMeteredProps
  extends UsageMeterMeteredFacts,
    Pick<UsageMeterProps, 'form' | 'glyph'> {
  /** Whether the meter says its status sentence; off where the screen says it already. */
  statusLine: boolean;
  frame: RefObject<HTMLElement | null>;
  trackHeight: string;
  provenance: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * The reporting meter: figure over denominator, the re-scaling track, the persistent
 * provenance line, and one status sentence carrying the whole billing situation in words.
 */
export function UsageMeterMetered({
  frame,
  words,
  label,
  value,
  limit,
  unit,
  period,
  bundleName,
  billing,
  thresholdPercent,
  graceDaysLeft,
  statusLine,
  note,
  trackHeight,
  format,
  provenance,
  className,
  style,
  form,
  glyph,
}: UsageMeterMeteredProps) {
  const { scale, line, trackName, valueText } = meteredReading({
    words,
    label,
    value,
    limit,
    unit,
    period,
    bundleName,
    billing,
    thresholdPercent,
    graceDaysLeft,
    format,
  });

  return (
    <section
      ref={frame}
      tabIndex={-1}
      className={classNames('hg-usage-meter', 'hg-focus-target', className)}
      data-form={form}
      style={style}
    >
      <UsageMeterHead label={label} form={form} glyph={glyph}>
        <strong>{format(value)}</strong>
        <span className="hg-usage-meter-unit"> {words.ofLimit(format(limit), unit)}</span>
      </UsageMeterHead>

      <UsageMeterTrack
        scale={scale}
        height={trackHeight}
        accessibilityLabel={trackName}
        valueText={valueText}
        value={value}
        thresholdTitle={words.threshold(thresholdPercent)}
      />

      {/* Period, tier and bundle are the three things the rule requires beside the number, and they
          render as one persistent line rather than three loose spans. */}
      {provenance}

      {statusLine && line !== null ? (
        <p className="hg-usage-meter-status" data-tone={line.tone}>
          {line.words}
        </p>
      ) : null}
      {note !== undefined ? <p className="hg-usage-meter-note">{note}</p> : null}
    </section>
  );
}
