'use client';
import type { WeatherScreen } from '@raylinea/data/react';
import type { MeasurementSystem, WindWay } from '@raylinea/domain';
import type { StudioCanvasWords, StudioWeatherWords } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { type Ref, useId, useState } from 'react';
import type { FootUndo } from './StudioFootUndo';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';
import { StudioWeatherLand } from './StudioWeatherLand';
import { type FactRow, rowsOf } from './weather-fact-rows';

/**
 * No Undo at the foot on a laptop, whose tools hold it, nor for a reader who may not change the steel:
 * there is nothing to press.
 */
const standsNot = () => {};

/** One fact: a tap shows the day it was read, and whether one source alone holds it. */
function Fact({ fact, words }: { fact: FactRow; words: StudioWeatherWords }) {
  const format = useFormat();
  const [open, setOpen] = useState(false);
  const dayId = useId();
  const { said } = fact;
  const day =
    said === null
      ? null
      : [words.asOf(format.date(said.at)), ...(said.oneSource ? [words.oneSource] : [])].join('. ');
  return (
    <Pressable
      className="hg-weather-fact"
      disabled={said === null}
      aria-expanded={said === null ? undefined : open}
      aria-controls={dayId}
      onPress={() => setOpen((was) => !was)}
    >
      <ShellGlyph name={fact.glyph} size="md" tone="current" />
      <span className="hg-weather-fact-said">
        <span>{fact.name}</span>
        {fact.under === null ? null : <small>{fact.under}</small>}
        {open && day !== null ? <small id={dayId}>{day}</small> : null}
      </span>
      {fact.coming ? <span className="hg-panel-bone" data-short="true" /> : <b>{fact.value}</b>}
    </Pressable>
  );
}

/**
 * All the facts of the place in one list (`W08`), each with its number, its source and its day, and the
 * questions the weather asks — a factory near the house, the land round it — kept for the engineer's
 * list, which *Engineer's list* at its foot opens. × goes back to the chips, in the same corner as the chips' ×. On a
 * phone the step's Undo stands first at its foot, as it does in the bar it stands in place of. An ask
 * again that failed stands first, with *Try again*; the facts it did not bring read as not read yet.
 */
export function StudioWeatherFacts({
  weather,
  asOf,
  words,
  units,
  toWay,
  footRef,
  undo,
  canvas,
}: {
  weather: WeatherScreen;
  /** The day of the answer. */
  asOf: string;
  words: StudioWeatherWords;
  units: MeasurementSystem;
  /** A wind's side in words. */
  toWay: (way: WindWay) => string;
  footRef: Ref<HTMLElement> | null;
  undo: FootUndo | null;
  canvas: StudioCanvasWords;
}) {
  const format = useFormat();
  const say = { words, format, units };
  const { factory, editable, moves } = weather;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-weather-facts"
      data-part="weather-facts"
      aria-label={words.all.title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{words.all.title}</span>
            <span className="hg-panels-line">{words.all.sub(format.date(asOf))}</span>
          </span>
          <IconButton label={words.closeFacts} variant="ghost" onClick={moves.close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-weather-facts-body">
          <div className="hg-weather-fact-list">
            {weather.failed === null ? null : (
              <div className="hg-weather-fact" role="alert">
                <ShellGlyph name="cloud-off" size="md" tone="current" />
                <span className="hg-weather-fact-said">
                  <span>{words.failed}</span>
                  <small>{words.failedWhy}</small>
                </span>
                <Button variant="ghost" size="sm" onClick={weather.failed}>
                  {words.retry}
                </Button>
              </div>
            )}
            {rowsOf(say, weather, toWay).map((fact) => (
              <Fact key={fact.key} fact={fact} words={words} />
            ))}
          </div>
          {editable || factory !== null ? (
            <fieldset className="hg-weather-ask">
              <legend>{words.all.factory}</legend>
              <span className="hg-weather-ask-acts">
                {[true, false].map((yes) => (
                  <Pressable
                    key={String(yes)}
                    className="hg-weather-answer"
                    accessibilityState={{ selected: factory === yes }}
                    disabled={!editable}
                    onPress={() => moves.factory(yes)}
                  >
                    {yes ? words.all.yes : words.all.no}
                  </Pressable>
                ))}
              </span>
              {factory === null ? null : <small>{words.all.kept}</small>}
            </fieldset>
          ) : null}
          <StudioWeatherLand weather={weather} words={words} />
        </div>
        <StudioSteelPartFoot
          words={canvas}
          {...(undo === null
            ? { undo: false, canUndo: false, onUndo: standsNot }
            : { canUndo: undo.can, onUndo: undo.onPress })}
          onDone={null}
          extra={
            <Button variant="primary" size="md" onClick={moves.engineer}>
              {words.all.engineer}
            </Button>
          }
        />
      </div>
    </section>
  );
}
