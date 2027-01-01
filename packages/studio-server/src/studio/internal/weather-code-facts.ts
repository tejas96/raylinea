import type { WeatherFact } from '@raylinea/contracts';
import type { AreaRef } from '@raylinea/domain';
import { type CodeFactTables, districtFactOf } from '@raylinea/domain/server';
import { unknownBy } from './weather-facts';

/** What holds the code's facts of a market that has none yet: its pack, once written. */
const NO_CODE_SOURCE = 'Market pack';

/**
 * The code's facts of the district, from the market's own tables alone: `needsDistrict` where the
 * site has none set, `null` where the table holds no row for it, or the market holds no code facts
 * (then `version` is `null` too). No market's pack holds a worst hour yet: the weather office
 * would.
 */
export function codeFacts(
  tables: CodeFactTables | null,
  area: AreaRef | null,
  today: string,
): WeatherFact[] {
  if (tables === null) {
    const none = { value: null, ...unknownBy(NO_CODE_SOURCE, today), version: null };
    return [
      { key: 'code_wind', ...none },
      { key: 'quake_zone', ...none },
      { key: 'rain_hour', value: null, ...unknownBy(NO_CODE_SOURCE, today) },
    ];
  }
  const { wind, quake } = tables;
  const hour: WeatherFact = {
    key: 'rain_hour',
    value: null,
    ...unknownBy(tables.records.source, today),
  };
  const saidOf = (table: CodeFactTables['wind' | 'quake'], known: boolean) => ({
    source: table.source,
    at: known ? table.readOn : today,
    oneSource: known,
    version: table.version,
  });
  if (area?.district == null) {
    const needsDistrict = { needsDistrict: true } as const;
    return [
      { key: 'code_wind', value: needsDistrict, ...saidOf(wind, true) },
      { key: 'quake_zone', value: needsDistrict, ...saidOf(quake, true) },
      hour,
    ];
  }
  const bands = districtFactOf(wind.districts, area);
  const zones = districtFactOf(quake.districts, area);
  return [
    {
      key: 'code_wind',
      value:
        bands === null
          ? null
          : {
              bands: bands.map((band) => ({ ms: [...band.ms], share: band.share })),
              code: wind.code,
              years: wind.years,
            },
      ...saidOf(wind, bands !== null),
    },
    {
      key: 'quake_zone',
      value:
        zones === null ? null : { zones: zones.map((zone) => ({ ...zone })), code: quake.code },
      ...saidOf(quake, zones !== null),
    },
    hour,
  ];
}
