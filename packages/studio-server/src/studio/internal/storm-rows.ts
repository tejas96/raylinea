import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import type { StormFile } from '@raylinea/contracts/workflows';
import { cellOf, longitudeOnEarth } from './weather-cells';
import { askOf } from './weather-source';

const IBTRACS =
  'https://www.ncei.noaa.gov/data/international-best-track-archive-for-climate-stewardship-ibtracs/v04r01/access/csv';
/** 145 MB: a slow line is given this long. */
const FILE_TIMEOUT_MS = 900_000;
/** Points a batch, which the admin repository writes in statements of 5,000. */
const BATCH = 10_000;
/** The names IBTrACS gives a storm no agency named. */
const NO_NAME = new Set(['NOT_NAMED', 'UNNAMED', '']);

/** One storm point as the load writes it: the agency's wind in knots, and the point's cell. */
export interface StormRow {
  readonly stormId: string;
  readonly name: string | null;
  readonly at: Date;
  readonly latitude: number;
  readonly longitude: number;
  readonly windKt: number | null;
  readonly agency: string | null;
  readonly basin: string;
  readonly cell: number;
}

/** The columns a storm point is read from. */
const COLUMNS = [
  'SID',
  'NAME',
  'BASIN',
  'ISO_TIME',
  'TRACK_TYPE',
  'LAT',
  'LON',
  'WMO_WIND',
  'WMO_AGENCY',
  'USA_WIND',
  'USA_AGENCY',
] as const;
type Column = (typeof COLUMNS)[number];

/**
 * A file's columns by name: IBTrACS adds columns over the years, so none is read by place. A column
 * the file lacks fails the load, so a renamed one never reads as rows with nothing in them.
 */
function columnsOf(header: string): (row: readonly string[], name: Column) => string {
  const at = new Map(header.split(',').map((name, index) => [name.trim(), index]));
  const missing = COLUMNS.filter((name) => !at.has(name));
  if (missing.length > 0) throw new Error(`IBTrACS's file has no ${missing.join(', ')} column`);
  return (row, name) => (row[at.get(name) ?? -1] ?? '').trim();
}

/**
 * Whether a track is kept: each storm's main one, and that of a storm still provisional, as IBTrACS
 * marks its newest storms (`PROVISIONAL`, `US-PROVISIONAL`) until its agencies settle them; never a
 * spur, a second agency's guess beside the main track.
 */
function trackKept(type: string): boolean {
  const kind = type.toLowerCase();
  return kind === 'main' || (kind.includes('provisional') && !kind.includes('spur'));
}

const knots = (text: string) => {
  const value = Number(text);
  return text !== '' && Number.isFinite(value) && value > 0 ? Math.round(value) : null;
};

/**
 * One row of the file as a storm point; `null` for a spur track or a row with no place or hour. The
 * wind is the responsible agency's where it gave one, else the United States', and the row names
 * whose.
 */
function pointOf(row: readonly string[], column: ReturnType<typeof columnsOf>): StormRow | null {
  if (!trackKept(column(row, 'TRACK_TYPE'))) return null;
  const latitude = Number.parseFloat(column(row, 'LAT'));
  const longitude = longitudeOnEarth(Number.parseFloat(column(row, 'LON')));
  const at = new Date(`${column(row, 'ISO_TIME').replace(' ', 'T')}Z`);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Number.isNaN(at.getTime())) {
    return null;
  }
  const agencyWind = knots(column(row, 'WMO_WIND'));
  const usWind = knots(column(row, 'USA_WIND'));
  // The United States' wind with its office left blank is still the United States'.
  const whose =
    agencyWind !== null
      ? column(row, 'WMO_AGENCY')
      : usWind !== null
        ? column(row, 'USA_AGENCY') || 'usa'
        : '';
  const name = column(row, 'NAME');
  return {
    stormId: column(row, 'SID'),
    name: NO_NAME.has(name) ? null : name,
    at,
    latitude,
    longitude,
    windKt: agencyWind ?? usWind,
    agency: whose === '' ? null : whose,
    basin: column(row, 'BASIN'),
    cell: cellOf({ latitude, longitude }, 'storm'),
  };
}

/**
 * The points of one IBTrACS file (`ibtracs.<file>.list.v04r01.csv`), main and provisional tracks
 * alone, in batches. The file's second line, its units, is skipped.
 */
export async function* stormRows(file: StormFile): AsyncGenerator<StormRow[]> {
  const answer = await askOf(`${IBTRACS}/ibtracs.${file}.list.v04r01.csv`, FILE_TIMEOUT_MS);
  if (answer.body === null) throw new Error('IBTrACS answered with no body');
  const lines = createInterface({ input: Readable.fromWeb(answer.body), crlfDelay: Infinity });
  let column: ReturnType<typeof columnsOf> | null = null;
  let units = true;
  let batch = new Map<string, StormRow>();
  for await (const line of lines) {
    if (column === null) {
      column = columnsOf(line);
    } else if (units) {
      units = false;
    } else {
      const point = pointOf(line.split(','), column);
      if (point !== null) batch.set(`${point.stormId}|${point.at.toISOString()}`, point);
    }
    if (batch.size >= BATCH) {
      yield [...batch.values()];
      batch = new Map();
    }
  }
  if (batch.size > 0) yield [...batch.values()];
}
