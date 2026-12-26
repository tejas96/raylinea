import { IN_MARKET, type MarketCode } from '../market/code';
import type { DistrictTable, QuakeZoneShare, StationRecords, WindBand } from './district-table';
import { IN_QUAKE_ZONES } from './quake-zones-in';
import { IN_STATION_RECORDS } from './station-records-in';
import { IN_WIND_BANDS } from './wind-bands-in';

/**
 * One district table of a market's code facts, with who wrote it, the day it was read and its
 * version: the edition it was read from and that day, so an engineer's list names which it used and
 * a re-read or a new edition is a new version.
 */
export interface CodeFactTable<T> {
  readonly districts: DistrictTable<T>;
  /** Who printed the table, as a fact names its source: `BMTPC`, `IMD`. */
  readonly source: string;
  /** `YYYY-MM-DD`. */
  readonly readOn: string;
  /** `<edition>/read-<readOn>`: `is875-2015/bmtpc-2018/read-2026-12-16`. */
  readonly version: string;
}

/**
 * The code facts a market holds by district: the code's wind and its earthquake zones, and the
 * weather office's all-time records. They sit beside the market's pack, not in it — some 12,000
 * lines of district rows would ride in every read of the pack — so each table carries its own
 * version.
 */
export interface CodeFactTables {
  readonly wind: CodeFactTable<readonly WindBand[]> & {
    readonly code: string;
    /** The return period of the code's wind, in years. */
    readonly years: number;
  };
  readonly quake: CodeFactTable<readonly QuakeZoneShare[]> & { readonly code: string };
  readonly records: CodeFactTable<StationRecords>;
}

function tableOf<T>(
  districts: DistrictTable<T>,
  source: string,
  edition: string,
  readOn: string,
): CodeFactTable<T> {
  return { districts, source, readOn, version: `${edition}/read-${readOn}` };
}

const IN_CODE_FACTS: CodeFactTables = {
  wind: {
    ...tableOf(IN_WIND_BANDS, 'BMTPC', 'is875-2015/bmtpc-2018', '2026-12-16'),
    code: 'IS 875 Part 3: 2015',
    years: 50,
  },
  quake: {
    // The 2025 code (zone VI) was withdrawn on 3 March 2026, so the 2016 code stands.
    ...tableOf(IN_QUAKE_ZONES, 'BMTPC', 'is1893-2016/bmtpc-2018', '2026-12-16'),
    code: 'IS 1893 (Part 1): 2016',
  },
  records: tableOf(IN_STATION_RECORDS, 'IMD', 'imd-extremes', '2026-12-15'),
};

/**
 * The code facts of a market, or `null` for one that holds none yet: its code's wind and earthquake
 * zone are then not known, and never borrowed from another market.
 */
export function codeFactTablesOf(market: MarketCode): CodeFactTables | null {
  return market === IN_MARKET ? IN_CODE_FACTS : null;
}
