'use client';
import type { WeatherScreen } from '@raylinea/data/react';
import { packWords, type StudioWeatherWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { Pressable } from '@raylinea/ui';

/** On a hill: yes, no, or not known (the fact not said). */
const HILL = [true, false, null] as const;

/**
 * The land round the house, asked once on All facts (`W08`, plan §5 `SteelLand`): its class
 * of the market's wind code, each by the code's own name and what it looks like, and whether the house
 * stands on a hill; each may be said as not known. Kept for the engineer's list, and the land a company
 * frame's signed limit compares (`E20`). The app works out no wind factor from it. Not asked where the
 * market's pack names no classes.
 */
export function StudioWeatherLand({
  weather,
  words,
}: {
  weather: WeatherScreen;
  words: StudioWeatherWords;
}) {
  const { locale } = useI18n();
  const { land, editable, moves } = weather;
  if (land === null || (!editable && land.terrain === null && land.hill === null)) return null;
  return (
    <>
      <fieldset className="hg-weather-ask">
        <legend>{words.all.land(land.code)}</legend>
        <span className="hg-weather-ask-acts" data-list="true">
          {land.classes.map((one) => (
            <Pressable
              key={one.short}
              className="hg-weather-answer"
              accessibilityState={{ selected: land.terrain === one.short }}
              disabled={!editable}
              onPress={() => moves.land({ terrain: one.short })}
            >
              <b>{one.short}</b>
              <span>{packWords(one.label, locale)}</span>
            </Pressable>
          ))}
          <Pressable
            className="hg-weather-answer"
            accessibilityState={{ selected: land.terrain === null }}
            disabled={!editable}
            onPress={() => moves.land({ terrain: undefined })}
          >
            {words.all.notKnown}
          </Pressable>
        </span>
      </fieldset>
      <fieldset className="hg-weather-ask">
        <legend>{words.all.hill}</legend>
        <span className="hg-weather-ask-acts">
          {HILL.map((hill) => (
            <Pressable
              key={String(hill)}
              className="hg-weather-answer"
              accessibilityState={{ selected: land.hill === hill }}
              disabled={!editable}
              onPress={() => moves.land({ hill: hill ?? undefined })}
            >
              {hill === null ? words.all.notKnown : hill ? words.all.yes : words.all.no}
            </Pressable>
          ))}
        </span>
        {land.terrain === null && land.hill === null ? null : <small>{words.all.kept}</small>}
      </fieldset>
    </>
  );
}
