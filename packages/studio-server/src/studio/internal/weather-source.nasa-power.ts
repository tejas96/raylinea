import { WEATHER_ROSE_SIDES } from '@raylinea/domain';
import { z } from 'zod';
import { askOf, type KeptAnswer, type WeatherPlace, type WeatherSource } from './weather-source';

const ROSE = 'https://power.larc.nasa.gov/api/application/windrose/point';
/** Ten whole years: two halves of them agree on 95 to 99 of 100 hours, so more adds nothing. */
const YEARS = 10;
const SIDE_DEG = 22.5;
const FILL = -999;

/** One side; the rose also holds an `ALL` entry of another shape, which is not read. */
const sideSchema = z.object({ WD_PCT: z.number(), WD_AVG: z.number() }).partial();
const answerSchema = z.object({
  properties: z.object({ parameter: z.object({ WR10M: z.record(z.string(), sideSchema) }) }),
});

/**
 * NASA POWER's wind rose (MERRA-2, about 50 km): where the wind comes from, 16 sides, over the last
 * ten whole years — one ask, 9 KB. A model, so it gives the usual wind only, never a worst gust. A
 * rose missing a side is no answer: it is asked again later, never kept as one.
 */
export class NasaPowerWeather implements WeatherSource {
  readonly name = 'nasa_power';

  async ask(place: WeatherPlace, now: Date): Promise<KeptAnswer> {
    const lastYear = now.getUTCFullYear() - 1;
    const query = new URLSearchParams({
      latitude: place.latitude.toFixed(1),
      longitude: place.longitude.toFixed(1),
      start: `${lastYear - YEARS + 1}0101`,
      end: `${lastYear}1231`,
      format: 'JSON',
    });
    const answer = answerSchema.parse(await (await askOf(`${ROSE}?${query}`)).json());
    const rose = answer.properties.parameter.WR10M;
    const sides = Array.from({ length: WEATHER_ROSE_SIDES }, (_, at) => {
      const side = rose[(at * SIDE_DEG).toFixed(1)];
      const share = side?.WD_PCT;
      const meanMs = side?.WD_AVG;
      return share === undefined || meanMs === undefined || share === FILL || meanMs === FILL
        ? null
        : { deg: at * SIDE_DEG, share, meanMs };
    });
    const known = sides.filter((side) => side !== null);
    if (known.length < WEATHER_ROSE_SIDES) {
      throw new Error(
        `NASA POWER's wind rose holds ${known.length} of ${WEATHER_ROSE_SIDES} sides here`,
      );
    }
    return { fact: 'wind_rose', value: { sides: known } };
  }
}
