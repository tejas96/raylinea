import type { PinoLogger } from 'nestjs-pino';
import { z } from 'zod';
import type { GeocodedPlace, Geocoder, PlaceQuestion, Point } from './geocoder';

/** Somebody waits with the next letter: a slow answer is none. */
const WAIT_MS = 4_000;
/** After a failure the service is left in peace, and nobody waits for it in vain. */
const REST_MS = 60_000;
const KEPT_MS = 86_400_000;
const KEPT_MOST = 2_000;
const MOST = 6;
const LANGUAGES = new Set(['de', 'en', 'fr']);
const DIGITS = 4;

const text = z.string().optional();
const answerSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]).rest(z.number()) }),
      properties: z.object({
        type: text,
        name: text,
        housenumber: text,
        street: text,
        locality: text,
        district: text,
        city: text,
        county: text,
        state: text,
        postcode: text,
        countrycode: text,
      }),
    }),
  ),
});
type Feature = z.infer<typeof answerSchema>['features'][number];

/** Photon, an open service over OpenStreetMap. It is told what is typed and nothing of who asks. */
export class PhotonGeocoder implements Geocoder {
  readonly isSet = true;
  readonly credit = '© OpenStreetMap';
  private readonly kept = new Map<string, { at: number; places: readonly GeocodedPlace[] }>();
  private restsUntil = 0;

  constructor(
    private readonly url: string,
    private readonly logger: PinoLogger,
  ) {}

  search(typed: string, near: Point | null, question: PlaceQuestion) {
    const { countryCode } = question;
    return this.ask('/api', question, {
      q: typed.toLowerCase(),
      limit: String(MOST),
      // A town is near enough to put the near ones first, and more answers are kept.
      ...(near === null ? {} : { lat: near.latitude.toFixed(1), lon: near.longitude.toFixed(1) }),
      ...(countryCode === null ? {} : { countrycode: countryCode }),
    });
  }

  at({ latitude, longitude }: Point, question: PlaceQuestion) {
    return this.ask('/reverse', question, {
      lat: latitude.toFixed(DIGITS),
      lon: longitude.toFixed(DIGITS),
      limit: '1',
    });
  }

  private async ask(
    path: string,
    { countryCode, language }: PlaceQuestion,
    sent: Readonly<Record<string, string>>,
  ): Promise<readonly GeocodedPlace[] | null> {
    const query = new URLSearchParams({ ...sent, lang: LANGUAGES.has(language) ? language : 'en' });
    const key = `${path}?${query}`;
    const now = Date.now();
    const before = this.kept.get(key);
    if (before !== undefined && now - before.at < KEPT_MS) return before.places;
    if (now < this.restsUntil) return null;
    try {
      // biome-ignore lint/style/noRestrictedGlobals: an outside service, which packages/data does not know
      const answer = await fetch(new URL(key, this.url), {
        headers: { accept: 'application/json', 'user-agent': 'address-search/1.0' },
        signal: AbortSignal.timeout(WAIT_MS),
      });
      if (!answer.ok) throw new Error(`answered ${answer.status}`);
      const places = answerSchema
        .parse(await answer.json())
        .features.filter(
          ({ properties }) =>
            countryCode === null || (properties.countrycode ?? countryCode) === countryCode,
        )
        .map(placeIn);
      this.keep(key, { at: now, places });
      return places;
    } catch (error) {
      this.restsUntil = now + REST_MS;
      // Without what was typed: it is somebody's address.
      this.logger.warn({ reason: String(error) }, 'the address service does not answer');
      return null;
    }
  }

  private keep(key: string, answer: { at: number; places: readonly GeocodedPlace[] }): void {
    this.kept.delete(key);
    this.kept.set(key, answer);
    const [oldest] = this.kept.keys();
    if (this.kept.size > KEPT_MOST && oldest !== undefined) this.kept.delete(oldest);
  }
}

function placeIn({ geometry, properties }: Feature): GeocodedPlace {
  const [longitude, latitude] = geometry.coordinates;
  const { type, name, housenumber, street, locality, district, city, county, state, postcode } =
    properties;
  const own = type === 'street' ? { street: name } : {};
  const town = type === 'city' ? { city: name } : {};
  return {
    latitude,
    longitude,
    isHouse: type === 'house' || housenumber !== undefined,
    place: {
      ...(type === 'house' || type === 'other' ? { name } : {}),
      houseNumber: housenumber,
      street,
      quarter:
        district ?? locality ?? (type === 'district' || type === 'locality' ? name : undefined),
      city: city ?? county,
      district: county,
      county,
      region: state,
      postCode: postcode,
      ...own,
      ...town,
    },
  };
}
