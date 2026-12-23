import type { Coordinate } from '@raylinea/domain';
import { BaseClient, BaseResponse, fromCustomClient } from 'geotiff';
import { type HeightAt, siteGrid, siteGridCorner } from './weather-heights';
import {
  askOf,
  isNotFound,
  type KeptAnswer,
  type Place,
  SourceRefused,
  type WeatherSource,
} from './weather-source';

/**
 * The Copernicus height map (GLO-30, ESA, on AWS's open data; free and keyless): one file a degree of
 * the earth, in degrees, so the reader of Google's UTM maps (`geotiff-read.ts`) refuses it. Each file is
 * read through its smaller copy of `COPY_ROWS` rows, a point each 120 m, which is one block: no more is
 * asked than which degree of the earth we want, never where in it.
 */
const TILES = 'https://copernicus-dem-30m.s3.amazonaws.com';
const COPY_ROWS = 900;
const DEGREE_DIGITS = { latitude: 2, longitude: 3 } as const;

const degreeName = (degree: number, positive: string, negative: string, digits: number): string =>
  `${degree < 0 ? negative : positive}${String(Math.abs(degree)).padStart(digits, '0')}_00`;

/** The file of the degree a point lies in, named by its south-west corner. */
function tileAddress({ latitude, longitude }: Coordinate): string {
  const north = degreeName(Math.floor(latitude), 'N', 'S', DEGREE_DIGITS.latitude);
  const east = degreeName(Math.floor(longitude), 'E', 'W', DEGREE_DIGITS.longitude);
  const name = `Copernicus_DSM_COG_10_${north}_${east}_DEM`;
  return `${TILES}/${name}/${name}.tif`;
}

/** An answer as the map's reader takes it. */
class TileAnswer extends BaseResponse {
  constructor(private readonly answer: Response) {
    super();
  }
  override get ok() {
    return this.answer.ok;
  }
  override get status() {
    return this.answer.status;
  }
  override getHeader(name: string) {
    return this.answer.headers.get(name) ?? undefined;
  }
  override getData() {
    return this.answer.arrayBuffer();
  }
}

/** The map's reader asks for parts of a file the way every other weather source is asked. */
class TileClient extends BaseClient {
  /** Why the file did not answer: the reader's own error does not say it. */
  refused: SourceRefused | null = null;

  override async request(options: RequestInit = {}) {
    try {
      const headers = Object.fromEntries(new Headers(options.headers).entries());
      return new TileAnswer(await askOf(this.url, undefined, headers));
    } catch (error) {
      if (error instanceof SourceRefused) this.refused = error;
      throw error;
    }
  }
}

/** The heights of one degree of the earth; `null` where the map has no file: the open sea, or a land it leaves out. */
async function tileRead(address: string): Promise<((at: Coordinate) => number | null) | null> {
  const client = new TileClient(address);
  try {
    const tiff = await fromCustomClient(client);
    const whole = await tiff.getImage();
    const [west = 0, north = 0] = whole.getOrigin();
    for (let copy = 0; copy < (await tiff.getImageCount()); copy += 1) {
      const image = await tiff.getImage(copy);
      const [rows, cols] = [image.getHeight(), image.getWidth()];
      if (rows > COPY_ROWS) continue;
      const [heights] = (await image.readRasters()) as unknown as ArrayLike<number>[];
      const cell = (degrees: number, count: number) =>
        Math.min(count - 1, Math.max(0, Math.floor(degrees * count)));
      return ({ latitude, longitude }) =>
        heights?.[cell(north - latitude, rows) * cols + cell(longitude - west, cols)] ?? null;
    }
    throw new Error(`no copy of ${COPY_ROWS} rows in ${address}`);
  } catch (error) {
    if (isNotFound(client.refused)) return null;
    throw client.refused ?? error;
  }
}

/** Heights in whole metres, each file read once however many points lie in it. */
async function heightsAt(points: readonly Coordinate[]): Promise<readonly (number | null)[]> {
  const tiles = new Map<string, Awaited<ReturnType<typeof tileRead>>>();
  for (const address of new Set(points.map(tileAddress))) {
    tiles.set(address, await tileRead(address));
  }
  return points.map((point) => {
    const tile = tiles.get(tileAddress(point)) ?? null;
    const metres = tile === null ? null : tile(point);
    return metres === null || !Number.isFinite(metres) ? null : Math.round(metres);
  });
}

/**
 * How high a place stands, a point each 100 m, and how high each weather station does whose air is
 * carried to it (`T-M05-006`): one map for both, so a shift of the whole map is in both and cancels out.
 */
export class CopernicusHeights implements WeatherSource {
  readonly name = 'copernicus';

  async ask(place: Place, _now: Date, stations: readonly Coordinate[]): Promise<KeptAnswer> {
    const corner = siteGridCorner(place);
    const steps = Array.from({ length: siteGrid.side }, (_, i) => i * siteGrid.stepDeg);
    const grid = steps.flatMap((south) =>
      steps.map((east) => ({
        latitude: corner.latitude - south,
        longitude: corner.longitude + east,
      })),
    );
    const metres = await heightsAt([...grid, ...stations]);
    const at: HeightAt[] = stations.map(({ latitude, longitude }, i) => ({
      latitude,
      longitude,
      m: metres[grid.length + i] ?? null,
    }));
    return { fact: 'heights', value: { grid: metres.slice(0, grid.length), stations: at } };
  }
}
