'use client';
import {
  WEATHER_CHIPS,
  type WeatherChip,
  type WeatherScreen,
  type WindShown,
} from '@raylinea/data/react';
import { type StudioWeatherWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  IconButton,
  Pressable,
  ShellGlyph,
  type ShellGlyphName,
  Slider,
  useFormat,
} from '@raylinea/ui';
import { type RefObject, useEffect, useId, useRef, useState } from 'react';
import { type FootUndo, StudioFootUndo } from './StudioFootUndo';
import type { WeatherCaption } from './weather-said';

/** One glyph a chip, each with one meaning (drop = rain, the dashed box = the edge strip). */
const CHIP_GLYPH: Readonly<Record<WeatherChip, ShellGlyphName>> = {
  wind: 'wind',
  storms: 'tornado',
  edges: 'box-select',
  rain: 'droplet',
  heat: 'thermometer',
  snow: 'snowflake',
  all: 'list-bullet',
};

/** Grey chips while the first answer is out: as many as fit a phone, all of them on a laptop. */
const WAITING_CHIPS = { phone: 4, laptop: WEATHER_CHIPS.length } as const;

/**
 * Each end of the chips says whether chips lie past it (`data-before`, `data-after`), so a phone fades
 * that end alone: a chip scrolled past the Undo beside the row fades out, never a hard cut, and the
 * first chip at rest stands whole. Marked on the node as it scrolls, never a render; again once the
 * chips take the waiting bones' places.
 */
function useChipEnds(row: RefObject<HTMLElement | null>, waiting: boolean) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the chips coming in for the bones widen the row's content
  useEffect(() => {
    const node = row.current;
    if (node === null) return;
    const mark = () => {
      const from = Math.abs(node.scrollLeft);
      node.dataset.before = String(from > 1);
      node.dataset.after = String(from + node.clientWidth < node.scrollWidth - 1);
    };
    mark();
    node.addEventListener('scroll', mark, { passive: true });
    const sized = new ResizeObserver(mark);
    sized.observe(node);
    return () => {
      node.removeEventListener('scroll', mark);
      sized.disconnect();
    };
  }, [row, waiting]);
}

/**
 * The chips, × first in the same corner on a phone and a laptop, and on a phone Undo beside it; both
 * stand still while a phone scrolls the chips sideways, keeping the chip shown in sight.
 */
export function WeatherChips({
  weather,
  words,
  phone,
  undo,
  onClose,
}: {
  /** `null`: the first answer is still out, and grey chips wait in their places. */
  weather: WeatherScreen | null;
  words: StudioWeatherWords;
  phone: boolean;
  undo: FootUndo | null;
  /** × while the first answer is out, when there is no view yet to close it with. */
  onClose: () => void;
}) {
  const row = useRef<HTMLFieldSetElement>(null);
  const on = weather?.on ?? null;
  // The chip shown is the one pressed: the primitive says so as `aria-pressed`.
  useEffect(() => {
    if (on === null) return;
    row.current
      ?.querySelector<HTMLElement>('.hg-weather-chip[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [on]);
  useChipEnds(row, weather === null);
  return (
    <div className="hg-weather-row">
      <span className="hg-weather-x">
        <IconButton label={words.close} variant="ghost" onClick={onClose}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </span>
      {/* A drain set by a tap on Rain is undone where the thumb is. */}
      {undo === null ? null : (
        <span className="hg-weather-x">
          <StudioFootUndo undo={undo} alone />
        </span>
      )}
      <fieldset className="hg-weather-chips" ref={row} aria-label={words.chips}>
        {weather === null
          ? Array.from({ length: phone ? WAITING_CHIPS.phone : WAITING_CHIPS.laptop }, (_, i) => (
              <span key={WEATHER_CHIPS[i]} className="hg-weather-chip-bone" aria-hidden="true" />
            ))
          : WEATHER_CHIPS.map((chip) => (
              // `Pressable` takes no `data-*` or `aria-*` of its own: the chip shown is its selected
              // state, and a chip with nothing here rests by its class.
              <Pressable
                key={chip}
                className={
                  weather.resting.includes(chip)
                    ? 'hg-weather-chip hg-weather-rests'
                    : 'hg-weather-chip'
                }
                accessibilityState={{ selected: chip === weather.on }}
                onPress={() => weather.moves.pick(chip)}
              >
                <ShellGlyph name={CHIP_GLYPH[chip]} size="sm" tone="current" />
                <span>{words.chip[chip]}</span>
              </Pressable>
            ))}
      </fieldset>
    </div>
  );
}

/**
 * The dark caption over the roof: one title, a short line or two, where it comes from. A tap on the
 * title shows the day the fact was read, and whether one source alone holds it. While the fact is still
 * asked, grey lines wait in its shape; where an ask again failed before it came, *Try again*.
 */
export function WeatherSay({
  caption,
  words,
  onSite,
  onRetry,
}: {
  caption: WeatherCaption;
  words: StudioWeatherWords;
  /** Site details, where the district is set; `null` for a reader who may not change it. */
  onSite: (() => void) | null;
  /** Asks the weather again; `null` while no ask failed. */
  onRetry: (() => void) | null;
}) {
  const format = useFormat();
  const [open, setOpen] = useState(false);
  const said = caption.said;
  const dayId = useId();
  if (caption.coming) {
    return (
      <div className="hg-weather-say" aria-busy="true">
        <b className="hg-weather-title" role="status">
          {words.getting}
        </b>
        <span className="hg-weather-bone" data-long="true" />
        <span className="hg-weather-bone" />
      </div>
    );
  }
  return (
    <div className="hg-weather-say" aria-live="polite">
      {said === null ? (
        <b className="hg-weather-title">{caption.title}</b>
      ) : (
        <Pressable
          className="hg-weather-title"
          accessibilityLabel={words.showSource(caption.title)}
          aria-expanded={open}
          aria-controls={dayId}
          onPress={() => setOpen((was) => !was)}
        >
          {caption.title}
        </Pressable>
      )}
      {caption.lines.map((line) => (
        <span key={line} className="hg-weather-line">
          {line}
        </span>
      ))}
      {caption.source === null ? null : <small>{caption.source}</small>}
      {open && said !== null ? (
        <small id={dayId} className="hg-weather-day">
          {[words.asOf(format.date(said.at)), ...(said.oneSource ? [words.oneSource] : [])].join(
            '. ',
          )}
        </small>
      ) : null}
      {caption.toSite && onSite !== null ? (
        <Pressable className="hg-weather-link" onPress={onSite}>
          {words.storm.toSite}
        </Pressable>
      ) : null}
      {caption.retry && onRetry !== null ? (
        <Pressable className="hg-weather-link" onPress={onRetry}>
          {words.retry}
        </Pressable>
      ) : null}
    </div>
  );
}

/**
 * The wind's compass line (`W01`): pull it, or press Play, and the arrows on the roof turn from side to
 * side; the caption says how often and how fast the wind comes from each. North stands at both ends.
 */
export function WindLine({
  wind,
  playing,
  words,
  onSide,
  onPlay,
}: {
  wind: WindShown;
  playing: boolean;
  words: StudioWeatherWords;
  onSide: (side: number) => void;
  onPlay: () => void;
}) {
  const t = useTranslate();
  const sides = wind.sides.length;
  const quarter = sides / words.wind.letters.length;
  const ticks = [...words.wind.letters, words.wind.letters[0]].map((label, i) => ({
    value: i * quarter,
    label,
  }));
  return (
    <div className="hg-weather-compass">
      <IconButton
        label={playing ? words.wind.stop : words.wind.play}
        variant="ghost"
        onClick={onPlay}
      >
        <ShellGlyph name={playing ? 'pause' : 'play'} size="md" />
      </IconButton>
      <span className="hg-weather-track">
        <Slider
          value={wind.side}
          min={0}
          max={sides}
          step={1}
          ticks={ticks}
          nudge="step"
          steppers={false}
          label={words.wind.side}
          labelSpokenOnly
          format={() => words.wind.from(wind.way)}
          words={sliderWords(t)}
          onInput={(value) => onSide(value % sides)}
          onCommit={(value) => onSide(value % sides)}
        />
      </span>
    </div>
  );
}
