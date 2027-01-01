'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { SunFigure } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { LoadingBars, Pressable, useFormat } from '@raylinea/ui';
import { useState } from 'react';

const PER_CENT = 100;

interface KeyFacts {
  readonly studio: SteadyStudio;
  readonly words: StudioCanvasWords;
}

/** A Sunlight figure as the key, the pins and a roof's sheet say it: kWh/kWp, else the share. */
export function useSunWords(words: StudioCanvasWords) {
  const format = useFormat();
  const share = (sun: SunFigure) =>
    words.sitePercent(format.number(Math.round(sun.share * PER_CENT)));
  return {
    /** The figure alone: the unit is said once, by the key. */
    bare: (sun: SunFigure) => (sun.kind === 'kwh' ? format.number(sun.kwh) : share(sun)),
    /** The figure with its unit, where the unit is said. */
    said: (sun: SunFigure) =>
      sun.kind === 'kwh' ? words.lidarSunKwh(format.number(sun.kwh)) : share(sun),
    /** A roof's sheet: the figure with its unit and the share it keeps. */
    withShare: (sun: SunFigure) =>
      sun.kind === 'kwh' ? words.lidarSunKwhShare(format.number(sun.kwh), share(sun)) : share(sun),
  };
}

/** Heights: the colours between the low and the high, in the design's length unit. */
function HeightsKey({ studio, words }: KeyFacts) {
  const format = useFormat();
  const { key } = studio.site;
  if (key === null) return null;
  const low = format.roofHeight(key.lowM, studio.units);
  const high = format.roofHeight(key.highM, studio.units);
  return (
    <span
      className="hg-studio-glass hg-studio-key hg-lidar-key"
      data-sun="false"
      role="img"
      aria-label={`${words.lidarKeyHeights}: ${low} – ${high}`}
    >
      <span>{low}</span>
      <span className="hg-studio-key-bar" />
      <span>{high}</span>
    </span>
  );
}

/**
 * Sunlight (the LiDAR board, frames 3 and 4; L5, L21): the colours from the roofs' low to the
 * place's full sun, in one unit. Until every roof cell is in, the unit and a loading mark. A tap
 * says once, for the whole view, what the number means and whose data it is (the owner's pick 3 A).
 */
function SunKey({ studio, words }: KeyFacts) {
  const [open, setOpen] = useState(false);
  const sun = useSunWords(words);
  const { sunlightEnds: ends, sunlightComing, sunlightByPvgis } = studio.site;
  if (ends === null && !sunlightComing) return null;
  const low = ends === null ? null : sun.bare(ends.low);
  const high = ends === null ? null : sun.said(ends.high);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape closes the words its button opened; the button keeps the focus
    <span
      className="hg-lidar-key-holder"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        event.stopPropagation();
        setOpen(false);
      }}
    >
      <Pressable
        className="hg-lidar-key-press"
        accessibilityLabel={
          low === null || high === null
            ? words.lidarKeySun
            : `${words.lidarKeySun}: ${low} – ${high}`
        }
        accessibilityState={{ expanded: open, busy: ends === null }}
        ripple="none"
        onPress={() => setOpen(!open)}
      >
        <span className="hg-studio-glass hg-studio-key hg-lidar-key" data-sun="true" aria-hidden>
          {low === null || high === null ? (
            <>
              <span className="hg-studio-key-bar" />
              <LoadingBars bars={['text']} inBusyRegion />
            </>
          ) : (
            <>
              <span>{low}</span>
              <span className="hg-studio-key-bar" />
              <span>{high}</span>
            </>
          )}
        </span>
      </Pressable>
      {open ? (
        <span className="hg-studio-glass hg-lidar-key-says" role="status">
          <span>{words.lidarSunKeySays}</span>
          {sunlightByPvgis ? (
            <span className="hg-lidar-key-credit">{words.siteCredit('pvgis')}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}

/** The look's key under the switch: none in Photo, where no colour needs one. */
export function LidarKey({ studio, words }: KeyFacts) {
  const { look } = studio.lidar.view;
  if (look === 'heights') return <HeightsKey studio={studio} words={words} />;
  if (look === 'sunlight') return <SunKey studio={studio} words={words} />;
  return null;
}
