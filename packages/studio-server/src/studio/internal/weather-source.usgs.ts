import { WEATHER_QUAKE_REACH_KM } from '@raylinea/domain';
import { z } from 'zod';
import {
  askOf,
  dayOf,
  type KeptAnswer,
  pastPlace,
  type WeatherPlace,
  type WeatherSource,
} from './weather-source';

const FDSN = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
/** Quakes from this strength up: a smaller one does not bear on a frame. */
const MIN_MAGNITUDE = 5;
/** The strongest kept for a place: the view shows five of those within reach of the exact pin. */
const KEPT = 20;

const answerSchema = z.object({
  features: z.array(
    z.object({
      properties: z.object({ mag: z.number().nullable(), time: z.number() }),
      geometry: z.object({ coordinates: z.array(z.number()).min(2) }),
    }),
  ),
});

/** USGS's catalogue of past quakes (FDSN event service): the strongest within reach since 1900. */
export class UsgsWeather implements WeatherSource {
  readonly name = 'usgs';

  async ask(place: WeatherPlace): Promise<KeptAnswer> {
    const query = new URLSearchParams({
      format: 'geojson',
      latitude: place.latitude.toFixed(1),
      longitude: place.longitude.toFixed(1),
      maxradiuskm: String(pastPlace(WEATHER_QUAKE_REACH_KM)),
      minmagnitude: String(MIN_MAGNITUDE),
      starttime: '1900-01-01',
      orderby: 'magnitude',
      limit: String(KEPT),
    });
    const answer = answerSchema.parse(await (await askOf(`${FDSN}?${query}`)).json());
    const value = answer.features.flatMap(({ properties, geometry }) => {
      const [longitude = 0, latitude = 0] = geometry.coordinates;
      if (properties.mag === null) return [];
      const day = dayOf(new Date(properties.time));
      return [{ mag: properties.mag, day, latitude, longitude }];
    });
    return { fact: 'quakes', value };
  }
}
