'use client';
import type { WeatherScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import type { FootUndo } from './StudioFootUndo';
import { StudioPanelsNotice } from './StudioPanelsNotice';
import { StudioWeatherFacts } from './StudioWeatherFacts';
import { WeatherChips, WeatherSay, WindLine } from './StudioWeatherParts';
import { weatherCaptionOf } from './weather-said';

/**
 * The weather here, at the foot of the Structure step: a dark caption over
 * the roof and one chip a fact, × first; All facts as one list. While the first answer is out, grey
 * lines and grey chips wait in their shape (`W10`); with the api out of reach, one line and *Try
 * again* (`W09`). The steel never waits for it.
 */
export function StudioWeather({
  weather,
  words,
  phone,
  units,
  footRef,
  undo,
  onSite,
}: {
  weather: WeatherScreen;
  words: StudioCanvasWords;
  phone: boolean;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
  /** The step's Undo, at a phone's foot while the weather stands there; `null` elsewhere. */
  undo: FootUndo | null;
  /** Site details, where the district is set; `null` for a reader who may not change it. */
  onSite: (() => void) | null;
}) {
  const format = useFormat();
  const said = words.weather;
  const { moves, read } = weather;
  if (read.kind === 'failed') {
    return (
      <StudioPanelsNotice
        title={said.failed}
        lines={[said.failedWhy]}
        words={words}
        footRef={footRef}
        onClose={moves.close}
        act={
          <Button variant="primary" size="md" onClick={read.retry}>
            {said.retry}
          </Button>
        }
      />
    );
  }
  if (weather.on === 'all' && read.kind === 'ready') {
    return (
      <StudioWeatherFacts
        weather={weather}
        asOf={read.value}
        words={said}
        units={units}
        footRef={footRef}
        toWay={(way) => said.wind.from(way)}
        undo={undo}
        canvas={words}
      />
    );
  }
  const caption =
    read.kind === 'ready' ? weatherCaptionOf({ words: said, format, units }, weather) : null;
  const wind =
    weather.on === 'wind' && weather.wind !== null && !weather.wind.loose ? weather.wind : null;
  return (
    <section
      ref={footRef}
      className="hg-weather"
      data-part="weather"
      data-phone={phone}
      aria-label={words.steel.place.weather}
    >
      {caption === null ? (
        <WeatherSay
          caption={{
            title: '',
            lines: [],
            source: null,
            said: null,
            coming: true,
            toSite: false,
            retry: false,
          }}
          words={said}
          onSite={null}
          onRetry={null}
        />
      ) : (
        // A new fact starts closed: its day shows again only on a tap.
        <WeatherSay
          key={caption.title}
          caption={caption}
          words={said}
          onSite={onSite}
          onRetry={weather.failed}
        />
      )}
      {wind === null ? null : (
        <WindLine
          wind={wind}
          playing={weather.playing}
          words={said}
          onSide={moves.side}
          onPlay={moves.play}
        />
      )}
      <WeatherChips
        weather={read.kind === 'ready' ? weather : null}
        words={said}
        phone={phone}
        undo={undo}
        onClose={moves.close}
      />
    </section>
  );
}
