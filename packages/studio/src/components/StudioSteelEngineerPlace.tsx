'use client';
import type { EngineerScreen, PlaceFact } from '@raylinea/data/react';
import { WEATHER_CYCLONE_REACH_KM } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph, useFormat } from '@raylinea/ui';
import { EngineerGroup, EngineerLine, lookOf } from './StudioSteelEngineerLines';
import { codeWindFigures } from './weather-units';

/** The quake zones where loose weights can slide: IS 1893's two highest. */
const HIGH_ZONES: ReadonlySet<string> = new Set(['IV', 'V']);

/** A fact of the place in words, by its name while still read or not known here, else what it is. */
function factOf<Value>(
  fact: PlaceFact<Value>,
  said: StudioCanvasWords['steel']['follow']['engineer'],
  name: string,
  known: (value: Value) => string,
): string {
  if (fact.kind === 'coming') return said.comingNamed(name);
  return fact.kind === 'unknown' ? said.unknownNamed(name) : known(fact.value);
}

/**
 * The facts of the place: the code's wind, its edge strip, cyclones, the storms, the sea beside the
 * zinc, a factory, the land round the house, the quake zone.
 * A fact still asked reads as not read yet, never as not known; where the weather could not be read
 * the group says so first, with *Try again*.
 */
export function EngineerPlace({
  engineer,
  words,
}: {
  engineer: EngineerScreen;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const said = words.steel.follow.engineer;
  const { codeWind, cyclones, sea, quake, factory, land, storms } = engineer.place;
  // Loose weights can slide where the zone is high (IS 1893's IV and V): the list says so with its method.
  const high =
    engineer.weights && quake.kind === 'known'
      ? quake.value.zones.map(({ zone }) => zone).filter((zone) => HIGH_ZONES.has(zone))
      : [];
  const loose = high.length > 0;
  const read = (fact: PlaceFact<unknown>) => {
    if (fact.kind === 'coming') return said.coming;
    return fact.said === null
      ? said.notKnownHere
      : said.factFrom(fact.said.source, format.date(fact.said.at));
  };
  /** A code's fact: the code by name and year, who printed its table, and the day it was read. */
  const codeFrom = (code: string, from: { source: string; at: string } | null) =>
    from === null ? code : said.codeFrom(code, from.source, format.date(from.at));
  const km = (value: number) => format.withUnit(Math.round(value), 'km');
  const zinc = engineer.zincUm === null ? said.notKnown : format.withUnit(engineer.zincUm, 'µm');
  const nearest = cyclones.value?.nearest ?? null;
  const retry = engineer.weatherRetry;
  // Each fact by the name the weather's own list gives it, so none stands unnamed while not known.
  const named = words.weather.all;
  const { strip } = engineer;
  const look = lookOf(engineer);
  return (
    <EngineerGroup head={said.group.place}>
      {retry === null ? null : (
        <li className="hg-steel-engineer-line" role="alert">
          <ShellGlyph name="cloud-off" size="md" tone="current" />
          <span className="hg-steel-more-said">
            <b>{said.weatherFailed}</b>
          </span>
          <Button variant="ghost" size="sm" onClick={retry}>
            {words.steel.retry}
          </Button>
        </li>
      )}
      <EngineerLine
        glyph="wind"
        fact={factOf(codeWind, said, words.weather.codeWind.name, (wind) =>
          words.weather.codeWind.sentence(codeWindFigures(format, wind)),
        )}
        from={
          codeWind.kind === 'known' ? codeFrom(codeWind.value.code, codeWind.said) : read(codeWind)
        }
        onLook={look}
      />
      {strip === null ? null : (
        <EngineerLine
          glyph="box-select"
          fact={said.strip(strip.inStrip, strip.panels)}
          from={strip.source}
          onLook={look}
        />
      )}
      <EngineerLine
        glyph="tornado"
        fact={factOf(cyclones, said, named.cyclones(km(WEATHER_CYCLONE_REACH_KM)), (value) =>
          said.cyclones(value.count),
        )}
        from={
          nearest === null
            ? read(cyclones)
            : said.nearest(nearest.name ?? said.notKnown, km(nearest.km), format.date(nearest.day))
        }
        onLook={look}
      />
      <EngineerLine
        glyph="waves"
        fact={factOf(sea, said, named.sea, (value) => said.sea(km(value.km), zinc, value.far))}
        from={read(sea)}
        onLook={look}
      />
      <EngineerLine
        glyph="building"
        fact={said.factory(factory)}
        from={said.factoryFrom}
        onLook={look}
      />
      {land === null ? null : (
        <EngineerLine
          glyph="map"
          fact={said.land(land.terrain, land.hill)}
          from={said.landFrom(land.code)}
          onLook={look}
        />
      )}
      <EngineerLine
        glyph="activity"
        fact={factOf(quake, said, named.quakeZone, ({ zones }) => {
          const [only, ...others] = zones;
          if (only !== undefined && others.length === 0) return said.quake(only.zone, loose);
          const shares = zones.map((one) =>
            named.zoneShare(one.zone, format.withUnit(one.share, '%')),
          );
          return said.quakeShares(shares.join(', '), loose ? high.join(', ') : null);
        })}
        from={
          quake.kind === 'known'
            ? said.quakeFrom(codeFrom(quake.value.code, quake.said), loose)
            : read(quake)
        }
        onLook={look}
      />
      {storms === null ? null : (
        <EngineerLine
          glyph={storms.kind === 'storms' ? 'tornado' : 'wind'}
          fact={said.storms(storms.kind)}
          from={said.stormsFrom(storms.kind)}
          onLook={look}
        />
      )}
    </EngineerGroup>
  );
}
