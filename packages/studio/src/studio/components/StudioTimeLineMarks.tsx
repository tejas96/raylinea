'use client';
import type { RoofShadeDrawn, SunShade } from '@raylinea/domain';
import { memo } from 'react';

/**
 * What is drawn on the time strip's day line (`StudioTimeStrip`): the dawn and the dusk at its
 * ends, and the roof's shade along it.
 */

/** The day line in the layers' own units: first light at 0, last light at 1, and as high. */
const LINE = 1;

/**
 * The roof's shade on the day line: dim where all of the roof is in shade, half as dim where only
 * part of it is, the line's own bright where it has sun. A stretch that runs to sunrise or sunset
 * dims the line's rounded end too.
 */
export const ShadeOnLine = memo(function ShadeOnLine({ part, whole, partOnly }: RoofShadeDrawn) {
  if (part.length === 0) return null;
  /** Which shade reaches an end of the line, the deeper first. */
  const reaches = (at: (shade: readonly SunShade[]) => boolean) => {
    if (at(whole)) return 'whole';
    return at(part) ? 'part' : undefined;
  };
  const rect = (stretch: SunShade, tone: 'part' | 'whole') => (
    <rect
      key={`${tone}:${stretch.fromShare}`}
      className={tone === 'part' ? 'hg-time-shade-part' : undefined}
      x={stretch.fromShare * LINE}
      width={(stretch.toShare - stretch.fromShare) * LINE}
      height={LINE}
    />
  );
  return (
    <span
      className="hg-time-shades"
      data-from-rise={reaches((shade) => shade[0]?.fromShare === 0)}
      data-to-set={reaches((shade) => shade[shade.length - 1]?.toShare === 1)}
    >
      <svg viewBox={`0 0 ${LINE} ${LINE}`} preserveAspectRatio="none" aria-hidden="true">
        {partOnly.map((stretch) => rect(stretch, 'part'))}
        {whole.map((stretch) => rect(stretch, 'whole'))}
      </svg>
    </span>
  );
});

/**
 * The dawn and the dusk on the day line: the line runs from first light to last
 * light, and the stretches before sunrise and after sunset are the night's dark, with a thin mark
 * where the sun rises and where it sets. A line with no sunrise (the midnight sun) has none.
 */
export const TwilightOnLine = memo(function TwilightOnLine({
  rise,
  set,
  dark,
}: {
  /** Sunrise and sunset as shares of the line; `null` where the day has none. */
  rise: number | null;
  set: number | null;
  /** A polar night's twilight: the sun never rises, so the whole line is the dusk's. */
  dark: boolean;
}) {
  if (dark) {
    return (
      <span className="hg-time-shades hg-time-twilight" data-from-rise="dusk" data-to-set="dusk">
        <svg viewBox={`0 0 ${LINE} ${LINE}`} preserveAspectRatio="none" aria-hidden="true">
          <rect width={LINE} height={LINE} />
        </svg>
      </span>
    );
  }
  if (rise === null && set === null) return null;
  const MARK = 0.004;
  return (
    <span
      className="hg-time-shades hg-time-twilight"
      data-from-rise={rise === null ? undefined : 'dusk'}
      data-to-set={set === null ? undefined : 'dusk'}
    >
      <svg viewBox={`0 0 ${LINE} ${LINE}`} preserveAspectRatio="none" aria-hidden="true">
        {rise === null ? null : <rect width={rise * LINE} height={LINE} />}
        {set === null ? null : <rect x={set * LINE} width={(1 - set) * LINE} height={LINE} />}
        {rise === null ? null : (
          <rect className="hg-time-twilight-mark" x={rise * LINE} width={MARK} height={LINE} />
        )}
        {set === null ? null : (
          <rect
            className="hg-time-twilight-mark"
            x={set * LINE - MARK}
            width={MARK}
            height={LINE}
          />
        )}
      </svg>
    </span>
  );
});
